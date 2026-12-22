import express from "express";

const TIMEOUT_MS = 60_000;
const MAX_PROMPT = 1000;

export function createApp(agent) {
  const app = express();
  app.use(express.json({ limit: "10kb" }));

  app.post("/helpdesk/chat", async (req, res) => {
    const prompt = req.body?.prompt;
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > MAX_PROMPT) {
      return res.status(400).json({ error: `prompt must be a non-empty string (max ${MAX_PROMPT} characters)` });
    }

    try {
      const result = await agent.invoke(
        { messages: [{ role: "user", content: prompt.trim() }] },
        { signal: AbortSignal.timeout(TIMEOUT_MS) },
      );

      const answer = result.messages.at(-1)?.text?.trim();
      if (!answer) return res.status(502).json({ error: "The AI service returned an empty answer" });

      return res.json({ response: answer });
    } catch (err) {
      console.error("Helpdesk request failed:", err.message);
      return res.status(502).json({ error: "AI service failed. Please try again." });
    }
  });

  app.use((req, res) => res.status(404).json({ error: "Route not found. Use POST /helpdesk/chat" }));

  app.use((err, req, res, next) => {
    res.status(err.status ?? 500).json({ error: err.status ? "Invalid JSON request body" : "Internal server error" });
  });

  return app;
}
