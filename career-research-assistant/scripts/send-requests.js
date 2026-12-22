// Sends the acceptance-test requests to the running server and saves the replies.
import "dotenv/config";
import { writeFileSync } from "node:fs";

const url = `http://localhost:${process.env.PORT || 3000}/career/analyze`;
const base = { targetRole: "Backend Developer", currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"], experienceLevel: "Fresher", location: "India" };

const cases = [
  ["Backend role, Node.js skills", base],
  ["Frontend role, React skills", { ...base, targetRole: "Frontend Developer", currentSkills: ["HTML", "CSS", "JavaScript", "React"] }],
  ["AI Engineer, no AI skills", { ...base, targetRole: "AI Engineer", currentSkills: [] }],
  ["Different location", { ...base, location: "Germany" }],
  ["Bonus: 8 weeks", { ...base, weeksAvailable: 8 }],
  ["Missing target role (expect 400)", { ...base, targetRole: undefined }],
];

let report = "# Test responses\n";

for (const [name, body] of cases) {
  console.log(`\n=== ${name} ===`);
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    const text = data.response ?? data.error;
    console.log(`HTTP ${res.status}\n${text}`);
    report += `\n## ${name}\n\nRequest: \`${JSON.stringify(body)}\`\n\nHTTP ${res.status}\n\n${text}\n`;
  } catch (error) {
    console.error(`Request failed (is the server running?): ${error.message}`);
    process.exit(1);
  }
  // Pause so free-tier rate limits are less likely to be hit.
  await new Promise((resolve) => setTimeout(resolve, 8000));
}

writeFileSync("responses.md", report);
console.log("\nSaved to responses.md");
