// Sends the acceptance-test prompts to the running server and saves the replies.
import "dotenv/config";
import { writeFileSync } from "node:fs";

const url = `http://localhost:${process.env.PORT || 3003}/shopping/chat`;

const cases = [
  "Price of MacBook Air?",
  "Laptops under or equal to INR 60,000?",
  "Is Dell Inspiron available?",
  "Recommend an available 16GB laptop within INR 60,000",
  "Compare ASUS Vivobook with online prices",
  "Suggest a laptop and accessories within INR 60,000",
  "What is an operating system?",
].map((prompt) => ({ prompt }));

let report = "# Test responses\n";

for (const body of cases) {
  const label = body.prompt;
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
