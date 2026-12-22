import express from "express";

const TIMEOUT_MS = 60_000;
const MAX_PROMPT = 1000;

const isValidGrant = (grant) =>
  grant !== null &&
  typeof grant === "object" &&
  typeof grant.category === "string" &&
  grant.category.trim().length > 0 &&
  Number.isFinite(grant.amount) &&
  grant.amount > 0;

export function createApp(agent) {
  const app = express();
  app.use(express.json({ limit: "10kb" }));

  app.post("/expenses/chat", async (req, res) => {
    const { prompt, authorizeExpense } = req.body ?? {};

    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > MAX_PROMPT) {
      return res.status(400).json({ error: `prompt must be a non-empty string (max ${MAX_PROMPT} characters)` });
    }
    if (authorizeExpense !== undefined && !isValidGrant(authorizeExpense)) {
      return res.status(400).json({ error: "authorizeExpense needs a category and a positive number amount" });
    }

    // A fresh, single-use permission for this request only.
    const grant = authorizeExpense && {
      category: authorizeExpense.category,
      amount: authorizeExpense.amount,
      used: false,
    };

    try {
      const result = await agent.invoke(
        { messages: [{ role: "user", content: prompt.trim() }] },
        { configurable: { grant }, signal: AbortSignal.timeout(TIMEOUT_MS) },
      );

      const answer = result.messages.at(-1)?.text?.trim();
      if (!answer) return res.status(502).json({ error: "The AI service returned an empty answer" });

      return res.json({ response: answer });
    } catch (err) {
      console.error("Expense request failed:", err.message);
      // An expense may have been saved before a later step failed; say so to avoid a duplicate retry.
      const saved = grant?.used ? " Your expense WAS saved, so do not send it again." : "";
      return res.status(502).json({ error: `AI service failed.${saved}` });
    }
  });

  app.use((req, res) => res.status(404).json({ error: "Route not found. Use POST /expenses/chat" }));

  app.use((err, req, res, next) => {
    res.status(err.status ?? 500).json({ error: err.status ? "Invalid JSON request body" : "Internal server error" });
  });

  return app;
}
