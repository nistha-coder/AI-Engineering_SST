// Offline tests: real Express, createAgent, ChatGoogle and TavilySearch; only the HTTP calls
// to Google and Tavily are faked, so no API keys or internet are needed.
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { createCareerAgent } from "../src/agent.js";
import { createApp } from "../src/app.js";

const realFetch = globalThis.fetch;
const REAL_URL = "https://example.com/jobs/backend";
let searchWorks, modelSearches, finalText, searches;

const reply = (parts) =>
  Response.json({ candidates: [{ content: { role: "model", parts }, finishReason: "STOP", index: 0 }] });

globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url.includes("tavily.com")) {
    searches += 1;
    return searchWorks
      ? Response.json({ query: "q", results: [{ title: "Job", url: REAL_URL, content: "Needs SQL" }] })
      : Response.json({ detail: { error: "Unauthorized" } }, { status: 401 });
  }
  if (url.includes("googleapis.com")) {
    const body = input instanceof Request ? await input.clone().text() : init.body;
    const searched = body.includes('"functionResponse"');
    return !searched && modelSearches
      ? reply([{ functionCall: { name: "tavily_search", args: { query: "backend fresher India" } } }])
      : reply([{ text: finalText }]);
  }
  return realFetch(input, init);
};

const agent = createCareerAgent({
  model: new ChatGoogle({ model: "gemini-3.5-flash-lite", apiKey: "test" }),
  searchTool: new TavilySearch({ tavilyApiKey: "test", maxResults: 5 }),
});
const server = createApp(agent).listen(0);
const url = `http://localhost:${server.address().port}/career/analyze`;
after(() => server.close());

beforeEach(() => {
  searchWorks = true;
  modelSearches = true;
  finalText = `Learn SQL ${REAL_URL}.`;
  searches = 0;
});

const profile = { targetRole: "Backend Developer", currentSkills: [], experienceLevel: "Fresher", location: "India" };
const post = async (body, raw) => {
  const res = await realFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: raw ?? JSON.stringify(body) });
  return { status: res.status, data: await res.json() };
};

test("returns a single response string after searching", async () => {
  const { status, data } = await post(profile);
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data), ["response"]);
  assert.equal(data.response, `Learn SQL ${REAL_URL}.`);
  assert.equal(searches, 1);
});

test("removes invented links and lists the retrieved ones", async () => {
  finalText = "See https://made-up.example/job for details.";
  const { data } = await post(profile);
  assert.ok(!data.response.includes("made-up.example"));
  assert.ok(data.response.includes(REAL_URL));
});

test("search failure gives a clear 502", async () => {
  searchWorks = false;
  const { status, data } = await post(profile);
  assert.equal(status, 502);
  assert.match(data.error, /search failed/i);
});

test("an answer written without searching is rejected", async () => {
  modelSearches = false;
  const { status } = await post(profile);
  assert.equal(status, 502);
});

test("empty model answer gives 502", async () => {
  finalText = "   ";
  assert.equal((await post(profile)).status, 502);
});

test("invalid input gives 400 without calling any service", async () => {
  const bad = [
    { ...profile, targetRole: undefined },
    { ...profile, location: "  " },
    { ...profile, experienceLevel: 3 },
    { ...profile, currentSkills: "Node.js" },
    { ...profile, currentSkills: [1] },
    { ...profile, weeksAvailable: 0 },
    { ...profile, weeksAvailable: "4" },
  ];
  for (const body of bad) assert.equal((await post(body)).status, 400, JSON.stringify(body));
  assert.equal((await post(null, "{bad json")).status, 400);
  assert.equal(searches, 0);
});
