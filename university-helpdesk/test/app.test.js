// Offline tests: real Express, createAgent, ChatGoogle and tool; only Google's HTTP API is faked,
// so no API key or internet is needed. They check the wiring, not Gemini's wording.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { ChatGoogle } from "@langchain/google";
import { createHelpdeskAgent } from "../src/agent.js";
import { createApp } from "../src/app.js";
import { lookupUniversityInformation, universityTool } from "../src/tool.js";

const realFetch = globalThis.fetch;
let status = 200;

const reply = (parts) =>
  Response.json({ candidates: [{ content: { role: "model", parts }, finishReason: "STOP", index: 0 }] });

// The fake model asks for two topics, then repeats the tool results as its answer.
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (!url.includes("googleapis.com")) return realFetch(input, init);
  if (status !== 200) return Response.json({ error: { message: "bad" } }, { status });

  const body = JSON.parse(input instanceof Request ? await input.clone().text() : init.body);
  const results = body.contents.flatMap((c) => c.parts).filter((p) => p.functionResponse);
  return results.length
    ? reply([{ text: JSON.stringify(results) }])
    : reply(["fees", "examination"].map((topic) => ({ functionCall: { name: "get_university_information", args: { topic } } })));
};

const model = new ChatGoogle({ model: "gemini-3.5-flash-lite", apiKey: "test", maxRetries: 0 });
const server = createApp(createHelpdeskAgent(model)).listen(0);
const url = `http://localhost:${server.address().port}/helpdesk/chat`;
after(() => server.close());

const post = async (body) => {
  const res = await realFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  return { status: res.status, data: await res.json() };
};

test("lookup ignores case and spaces, and reports unknown topics", () => {
  assert.equal(lookupUniversityInformation("  FEES ").found, true);
  assert.equal(lookupUniversityInformation("hostel wifi").found, false);
});

test("tool rejects a non-string topic", async () => {
  await assert.rejects(universityTool.invoke({ topic: 42 }));
});

test("agent runs the tool for both topics and returns only text", async () => {
  const { status, data } = await post(JSON.stringify({ prompt: "When are exams and fees due?" }));
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data), ["response"]);
  assert.match(data.response, /December 5/);
  assert.match(data.response, /December 15/);
});

test("invalid input gives 400", async () => {
  for (const body of ["{}", '{"prompt":""}', '{"prompt":5}', "{bad json"]) {
    assert.equal((await post(body)).status, 400, body);
  }
});

test("upstream failure gives a generic 502", async () => {
  status = 400;
  const result = await post(JSON.stringify({ prompt: "When must I pay fees?" }));
  assert.equal(result.status, 502);
  assert.equal(result.data.error, "AI service failed. Please try again.");
});
