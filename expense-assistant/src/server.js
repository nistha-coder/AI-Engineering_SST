import "dotenv/config";
import { GeminiModel } from "./model.js";
import { createExpenseAgent } from "./agent.js";
import { createApp } from "./app.js";
import { expenses, monthlyBudget } from "./data.js";
import { createExpenseTools } from "./tools.js";

if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.startsWith("your_")) {
  console.error("Missing GEMINI_API_KEY. Copy .env.example to .env and add your key.");
  process.exit(1);
}

const model = new GeminiModel({
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  apiKey: process.env.GEMINI_API_KEY,
  temperature: 0,
  maxOutputTokens: 2048,
});

// Work on a copy so the starter data is never changed.
const items = expenses.map((expense) => ({ ...expense }));
const agent = createExpenseAgent({ model, tools: createExpenseTools(items, monthlyBudget) });
const PORT = process.env.PORT || 3002;

createApp(agent).listen(PORT, (error) => {
  if (error) {
    console.error(`Could not start on port ${PORT}: ${error.message}`);
    process.exit(1);
  }
  console.log(`Expense Assistant running on http://localhost:${PORT}`);
});
