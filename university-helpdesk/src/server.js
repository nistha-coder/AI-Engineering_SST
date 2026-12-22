import "dotenv/config";
import { ChatGoogle } from "@langchain/google";
import { createHelpdeskAgent } from "./agent.js";
import { createApp } from "./app.js";

if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.startsWith("your_")) {
  console.error("Missing GEMINI_API_KEY. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const model = new ChatGoogle({
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0,
  maxOutputTokens: 2048,
});

const PORT = process.env.PORT || 3001;

createApp(createHelpdeskAgent(model)).listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`University Helpdesk running on http://localhost:${PORT}`);
});
