import express from 'express';
import { fileURLToPath } from 'node:url';

const REQUIRED = ['topic', 'difficulty', 'question', 'candidateAnswer'];

export function createApp(evaluate) {
  const app = express();
  app.use(express.json({ limit: '32kb' }));
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));

  app.post('/interview/evaluate', async (req, res) => {
    const body = req.body ?? {};
    const fields = Object.hasOwn(body, 'referenceAnswer') ? [...REQUIRED, 'referenceAnswer'] : REQUIRED;
    const input = {};
    for (const field of fields) {
      if (typeof body[field] !== 'string' || !body[field].trim()) {
        return res.status(400).json({ error: `${field} must be a non-blank string.` });
      }
      input[field] = body[field].trim();
    }

    try {
      const response = await evaluate(input);
      return res.json({ response });
    } catch (error) {
      const status = Number(error?.status);
      console.warn('Evaluation failed:', status >= 400 && status <= 599 ? `provider HTTP ${status}` : 'model or output error');
      return res.status(502).json({ error: 'Unable to evaluate the answer. Try again.' });
    }
  });

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = [400, 413, 415].includes(error.status) ? error.status : 500;
    return res.status(status).json({ error: status === 400 ? 'Invalid JSON body.' : 'Unable to process request.' });
  });

  return app;
}
