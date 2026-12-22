// Offline tests: real Express, createAgent, ChatGoogle, TavilySearch and store tools; only the
// Google and Tavily HTTP calls are faked. They check rules and wiring, not Gemini's decisions.
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { createShoppingAgent } from "../src/agent.js";
import { createApp } from "../src/app.js";
import * as catalogue from "../src/catalogue.js";
import { calculateBundleTool, filterProductsTool } from "../src/tools.js";

const names = (result) => result.products.map((p) => p.name);

test("lookup and stock", () => {
  assert.equal(catalogue.searchProduct("  macbook  AIR ").product.price, 90000);
  assert.equal(catalogue.searchProduct("MacBook").product.name, "MacBook Air");
  assert.equal(catalogue.searchProduct("HP Pavilion").found, false);
  assert.equal(catalogue.checkStock("Dell Inspiron").status, "Out of stock");
});

test("filters: inclusive price, RAM, accessories", () => {
  assert.deepEqual(names(catalogue.filterProducts({ category: "Laptops", maxPrice: 60000 })), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
  assert.deepEqual(names(catalogue.filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 })), ["ASUS Vivobook", "Dell Inspiron"]);
  assert.equal(catalogue.filterProducts({ category: "laptop", minRamGB: 32 }).count, 0);
  assert.equal(catalogue.filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);
});

test("bundle totals, budget edge and stock", () => {
  const items = ["ASUS Vivobook", "Logitech Mouse", "Mechanical Keyboard"].map((productName) => ({ productName, quantity: 1 }));
  const bundle = catalogue.calculateBundle(items, 60000);
  assert.equal(bundle.total, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(catalogue.calculateBundle(items, 59999).overBudgetBy, 1);
  assert.equal(catalogue.calculateBundle([{ productName: "Dell Inspiron", quantity: 1 }]).allAvailable, false);
});

test("tools reject invalid arguments", async () => {
  await assert.rejects(filterProductsTool.invoke({ category: "laptop", maxPrice: -1 }));
  await assert.rejects(filterProductsTool.invoke({ category: "laptop", minRamGB: "16" }));
  await assert.rejects(calculateBundleTool.invoke({ items: [{ productName: "Logitech Mouse", quantity: 0 }] }));
});

const realFetch = globalThis.fetch;
const REAL_URL = "https://example.com/asus-vivobook";
let plan, finalText, searchWorks, searches;

const reply = (parts) =>
  Response.json({ candidates: [{ content: { role: "model", parts }, finishReason: "STOP", index: 0 }] });

globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url.includes("tavily.com")) {
    searches += 1;
    return searchWorks
      ? Response.json({ query: "q", results: [{ title: "Shop", url: REAL_URL, content: "Rs 54,000" }] })
      : Response.json({ detail: { error: "Unauthorized" } }, { status: 401 });
  }
  if (url.includes("googleapis.com")) {
    const body = JSON.parse(input instanceof Request ? await input.clone().text() : init.body);
    const done = body.contents.some((c) => c.parts.some((p) => p.functionResponse));
    return done || !plan.length
      ? reply([{ text: finalText }])
      : reply(plan.map(([name, args]) => ({ functionCall: { name, args } })));
  }
  return realFetch(input, init);
};

const agent = createShoppingAgent({
  model: new ChatGoogle({ model: "gemini-3.5-flash-lite", apiKey: "test", maxRetries: 0 }),
  searchTool: new TavilySearch({ tavilyApiKey: "test", maxResults: 5 }),
});
const server = createApp(agent).listen(0);
const url = `http://localhost:${server.address().port}/shopping/chat`;
after(() => server.close());

beforeEach(() => {
  plan = [["search_product", { productName: "ASUS Vivobook" }], ["tavily_search", { query: "ASUS Vivobook price India" }]];
  finalText = `Our store: 55,000. Found online: 54,000 ${REAL_URL}`;
  searchWorks = true;
  searches = 0;
});

const post = async (body) => {
  const res = await realFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

test("comparison uses both sources and returns only text", async () => {
  const { status, data } = await post({ prompt: "Compare ASUS Vivobook with online prices" });
  assert.equal(status, 200);
  assert.deepEqual(data, { response: finalText });
  assert.equal(searches, 1);
});

test("invented links are removed and real ones listed", async () => {
  finalText = "Cheaper at https://fake.example/deal today.";
  const { data } = await post({ prompt: "Compare" });
  assert.ok(!data.response.includes("fake.example"));
  assert.ok(data.response.includes(REAL_URL));
});

test("search failure is disclosed", async () => {
  searchWorks = false;
  finalText = "Our store: 55,000.";
  const { status, data } = await post({ prompt: "Compare" });
  assert.equal(status, 200);
  assert.match(data.response, /search failed/);
});

test("direct answer uses no search", async () => {
  plan = [];
  finalText = "An operating system manages hardware.";
  const { data } = await post({ prompt: "What is an operating system?" });
  assert.equal(data.response, finalText);
  assert.equal(searches, 0);
});

test("invalid input gives 400", async () => {
  for (const body of [{}, { prompt: "" }, { prompt: 1 }]) assert.equal((await post(body)).status, 400);
});
