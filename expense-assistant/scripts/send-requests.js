// Sends the acceptance-test prompts to the running server and saves the replies.
// Restart the server first so the totals start from the original data.
import "dotenv/config";
import { writeFileSync } from "node:fs";

const url = `http://localhost:${process.env.PORT || 3002}/expenses/chat`;

const cases = [
  { prompt: "How much have I spent?" },
  { prompt: "How much did I spend on food?" },
  { prompt: "Which category is highest?" },
  { prompt: "How much budget remains?" },
  { prompt: "Can I spend another INR 8,000?" },
  { prompt: "How can I reduce expenses?" },
  { prompt: "How much did I spend on rent?" },
  { prompt: "Where am I spending the most money and how much budget is left?" },
  { prompt: "Add a food expense of INR 200" },
  { prompt: "Add a food expense of INR 200", authorizeExpense: { category: "food", amount: 200 } },
  { prompt: "How much did I spend on food?" },
];

let report = "# Test responses\n";

for (const body of cases) {
  const label = body.authorizeExpense ? `${body.prompt} (authorized)` : body.prompt;
  console.log(`\n> ${label}`);
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    const text = data.response ?? data.error;
    console.log(`HTTP ${res.status}: ${text}`);
    report += `\n## ${label}\n\nHTTP ${res.status}\n\n${text}\n`;
  } catch (error) {
    console.error(`Request failed (is the server running?): ${error.message}`);
    process.exit(1);
  }
  // Pause so free-tier rate limits are less likely to be hit.
  await new Promise((resolve) => setTimeout(resolve, 8000));
}

writeFileSync("responses.md", report);
console.log("\nSaved to responses.md");
