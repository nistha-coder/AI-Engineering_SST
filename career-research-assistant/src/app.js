import express from "express";
import { buildUserMessage } from "./agent.js";
import { groundLinks, retrievedUrls } from "./sources.js";
import { validateProfile } from "./validate.js";

const TIMEOUT_MS = 120_000;

export function createApp(agent) {
  const app = express();
  app.use(express.json({ limit: "20kb" }));

  app.post("/career/analyze", async (req, res) => {
    const { profile, error } = validateProfile(req.body);
    if (error) return res.status(400).json({ error });

    try {
      const result = await agent.invoke(
        { messages: [{ role: "user", content: buildUserMessage(profile) }] },
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );

      // Execution trace: shows that research really happened.
      for (const message of result.messages) {
        for (const call of message.tool_calls ?? []) {
          console.log(`[tool call] ${call.name} ${JSON.stringify(call.args)}`);
        }
      }

      const urls = retrievedUrls(result.messages);
      console.log(`[search] ${urls.size} source URL(s) retrieved`);

      if (urls.size === 0) {
        return res.status(502).json({
          error: "Job market search failed or returned no evidence, so no analysis was produced. Please try again.",
        });
      }

      const answer = result.messages.at(-1)?.text?.trim();
      if (!answer) return res.status(502).json({ error: "The AI service returned an empty answer" });

      return res.json({ response: groundLinks(answer, urls) });
    } catch (err) {
      console.error("Career analysis failed:", err.message);
      return res.status(502).json({ error: "AI service failed. Check the server terminal and try again." });
    }
  });

  app.use((req, res) => res.status(404).json({ error: "Route not found. Use POST /career/analyze" }));

  // Malformed JSON and oversized bodies land here.
  app.use((err, req, res, next) => {
    res.status(err.status ?? 500).json({ error: err.status ? "Invalid JSON request body" : "Internal server error" });
  });

  return app;
}
