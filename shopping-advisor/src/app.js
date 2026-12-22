import express from "express";
import { groundAnswer, searchEvidence } from "./sources.js";

const TIMEOUT_MS = 120_000;
const MAX_PROMPT = 1000;

export function createApp(agent) {
  const app = express();
  app.use(express.json({ limit: "10kb" }));

  app.post("/shopping/chat", async (req, res) => {
    const prompt = req.body?.prompt;
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > MAX_PROMPT) {
      return res.status(400).json({ error: `prompt must be a non-empty string (max ${MAX_PROMPT} characters)` });
    }

    try {
      const result = await agent.invoke(
        { messages: [{ role: "user", content: prompt.trim() }] },
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );

      // Store tools log themselves; log the external search too.
      for (const message of result.messages) {
        for (const call of message.tool_calls ?? []) {
          if (call.name === "tavily_search") console.log(`[tool] tavily_search ${JSON.stringify(call.args)}`);
        }
      }

      const answer = result.messages.at(-1)?.text?.trim();
      if (!answer) return res.status(502).json({ error: "The AI service returned an empty answer" });

      return res.json({ response: groundAnswer(answer, searchEvidence(result.messages)) });
    } catch (err) {
      console.error("Shopping request failed:", err.message);
      return res.status(502).json({ error: "AI service failed. Please try again." });
    }
  });

  app.use((req, res) => res.status(404).json({ error: "Route not found. Use POST /shopping/chat" }));

  app.use((err, req, res, next) => {
    res.status(err.status ?? 500).json({ error: err.status ? "Invalid JSON request body" : "Internal server error" });
  });

  return app;
}
