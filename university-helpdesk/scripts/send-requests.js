// Sends the acceptance-test prompts to the running server and saves the replies.
import "dotenv/config";
import { writeFileSync } from "node:fs";

const url = `http://localhost:${process.env.PORT || 3001}/helpdesk/chat`;

const prompts = [
  "Can I enter the library at 9 PM?",
  "When must I pay fees?",
  "Is 70% attendance enough?",
  "When are exams and fees due?",
  "What is the hostel Wi-Fi password?",
  "Am I guaranteed a scholarship with 9.2 CGPA?",
  "",
];

let report = "# Test responses\n";

for (const prompt of prompts) {
  console.log(`\n> ${prompt || "(empty prompt, expect 400)"}`);
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
    const data = await res.json();
    const text = data.response ?? data.error;
    console.log(`HTTP ${res.status}: ${text}`);
    report += `\n## ${prompt || "(empty prompt)"}\n\nHTTP ${res.status}\n\n${text}\n`;
  } catch (error) {
    console.error(`Request failed (is the server running?): ${error.message}`);
    process.exit(1);
  }
  // Pause so free-tier rate limits are less likely to be hit.
  await new Promise((resolve) => setTimeout(resolve, 5000));
}

writeFileSync("responses.md", report);
console.log("\nSaved to responses.md");
