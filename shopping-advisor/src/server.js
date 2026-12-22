import "dotenv/config";
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { createShoppingAgent } from "./agent.js";
import { createApp } from "./app.js";

const missing = ["GEMINI_API_KEY", "TAVILY_API_KEY"].filter(
  (name) => !process.env[name] || process.env[name].startsWith("your_"),
);
if (missing.length) {
  console.error(`Missing ${missing.join(" and ")}. Copy .env.example to .env and add your keys.`);
  process.exit(1);
}

const model = new ChatGoogle({
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0.2,
  maxOutputTokens: 4096,
});

const searchTool = new TavilySearch({
  tavilyApiKey: process.env.TAVILY_API_KEY,
  maxResults: 5,
  topic: "general",
  searchDepth: "basic",
});

const PORT = process.env.PORT || 3003;

createApp(createShoppingAgent({ model, searchTool })).listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Shopping Advisor running on http://localhost:${PORT}`);
});
