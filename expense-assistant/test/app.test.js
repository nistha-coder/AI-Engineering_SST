// Offline tests: real Express, createAgent, ChatGoogle and tools; only Google's HTTP API is faked,
// so no API key or internet is needed. They check calculations and wiring, not Gemini's wording.
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createExpenseAgent } from "../src/agent.js";
import { createApp } from "../src/app.js";
import { expenses, monthlyBudget } from "../src/data.js";
import * as logic from "../src/expenses.js";
import { GeminiModel } from "../src/model.js";
import { createExpenseTools } from "../src/tools.js";

test("totals match the reference table", () => {
  assert.equal(logic.getTotalExpenses(expenses).total, 13500);
  const breakdown = logic.getExpenseBreakdown(expenses);
  assert.deepEqual(
    Object.fromEntries(breakdown.categories.map((c) => [c.category, c.amount])),
    { shopping: 5500, food: 2200, entertainment: 2200, travel: 1800, utilities: 1800 },
  );
  assert.deepEqual(breakdown.highestCategories, ["shopping"]);
  assert.equal(logic.getBudgetStatus(expenses, monthlyBudget).remaining, 6500);
});

test("category lookup, proposed purchase and empty data", () => {
  assert.equal(logic.getCategoryExpenses(expenses, " Food ").total, 2200);
  assert.equal(logic.getCategoryExpenses(expenses, "rent").found, false);
  assert.equal(logic.getBudgetStatus(expenses, monthlyBudget, 8000).proposedPurchase.exceedsBudgetBy, 1500);
  assert.equal(logic.getBudgetStatus(expenses, 10000).overBudget, true);
  assert.equal(logic.getTotalExpenses([]).total, 0);
  assert.deepEqual(logic.getExpenseBreakdown([]).categories, []);
});

test("add_expense rejects bad amounts", async () => {
  const items = [];
  const add = createExpenseTools(items, monthlyBudget).at(-1);
  for (const amount of [0, -5, Infinity, "200"]) {
    await assert.rejects(add.invoke({ category: "food", amount }));
  }
  assert.equal(items.length, 0);
});

// Fake Gemini: requests the planned tool calls, then echoes the tool results.
const realFetch = globalThis.fetch;
let plan = [];
let declarations = [];
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.includes("googleapis.com")) return realFetch(input, init);

  const body = JSON.parse(input instanceof Request ? await input.clone().text() : init.body);
  declarations = body.tools[0].functionDeclarations;
  const results = body.contents.flatMap((c) => c.parts).filter((p) => p.functionResponse);
  const parts = results.length
    ? [{ text: JSON.stringify(results.map((r) => r.functionResponse.response)) }]
    : plan.map(([name, args]) => ({ functionCall: { name, args } }));
  return Response.json({ candidates: [{ content: { role: "model", parts }, finishReason: "STOP", index: 0 }] });
};

let items, server, url;
beforeEach(async () => {
  server?.close();
  items = expenses.map((e) => ({ ...e }));
  const model = new GeminiModel({ model: "gemini-3.5-flash-lite", apiKey: "test", maxRetries: 0 });
  server = createApp(createExpenseAgent({ model, tools: createExpenseTools(items, monthlyBudget) })).listen(0);
  url = `http://localhost:${server.address().port}/expenses/chat`;
});
after(() => server.close());

const post = async (body) => {
  const res = await realFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

test("combined question runs two tools and returns only text", async () => {
  plan = [["get_expense_breakdown", {}], ["get_budget_status", {}]];
  const { status, data } = await post({ prompt: "Highest category and budget left?" });
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data), ["response"]);
  assert.match(data.response, /shopping/);
  assert.match(data.response, /6500/);
});

test("add_expense writes nothing without matching authorization", async () => {
  plan = [["add_expense", { category: "food", amount: 200 }]];
  await post({ prompt: "Add food 200" });
  await post({ prompt: "Add food 200", authorizeExpense: { category: "food", amount: 20 } });
  await post({ prompt: "Add food 200", authorizeExpense: { category: "travel", amount: 200 } });
  assert.equal(items.length, 10);
});

test("one authorization adds exactly one expense", async () => {
  plan = [["add_expense", { category: "food", amount: 200 }], ["add_expense", { category: "food", amount: 200 }]];
  await post({ prompt: "Add food 200", authorizeExpense: { category: "Food", amount: 200 } });
  assert.equal(items.length, 11);
  assert.equal(logic.getCategoryExpenses(items, "food").total, 2400);
  assert.equal(expenses.length, 10);
});

test("no-argument tools are sent without an empty parameters object", async () => {
  plan = [["get_total_expenses", {}]];
  const { data } = await post({ prompt: "How much have I spent?" });
  assert.match(data.response, /13500/);
  assert.equal(declarations.length, 5);
  for (const { name, parameters } of declarations) {
    if (parameters) assert.ok(Object.keys(parameters.properties).length, name);
  }
});

test("invalid input gives 400", async () => {
  for (const body of [{}, { prompt: " " }, { prompt: 5 }, { prompt: "x", authorizeExpense: true }, { prompt: "x", authorizeExpense: { category: "food", amount: -1 } }]) {
    assert.equal((await post(body)).status, 400, JSON.stringify(body));
  }
});
