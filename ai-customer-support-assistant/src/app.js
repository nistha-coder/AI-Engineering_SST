import express from 'express';
import { fileURLToPath } from 'node:url';
import { TONES } from './prompt.js';

const REQUIRED_FIELDS = ['customerName', 'complaint', 'tone'];

export function createApp({ draftReply }) {
  const app = express();
  app.use(express.json());
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));

  app.post('/support/reply', async (req, res) => {
    const body = req.body ?? {};

    for (const field of REQUIRED_FIELDS) {
      if (typeof body[field] !== 'string' || !body[field].trim()) {
        return res.status(400).json({ error: `${field} must be a non-blank string.` });
      }
    }

    const customerName = body.customerName.trim();
    const complaint = body.complaint.trim();
    const tone = body.tone.trim();
    if (!Object.hasOwn(TONES, tone)) {
      return res.status(400).json({ error: 'tone must be professional, friendly, or apologetic.' });
    }

    try {
      const response = await draftReply({ customerName, complaint, tone });
      if (typeof response !== 'string' || !response.trim()) {
        throw new Error('No reply text.');
      }
      return res.json({ response: response.trim() });
    } catch (error) {
      const status = Number(error?.status);
      const reason = Number.isInteger(status) && status >= 400 && status <= 599
        ? `provider HTTP ${status}`
        : error?.code === 'EMPTY_REPLY' ? 'empty provider reply' : 'request failed without an HTTP status';
      console.warn(`Gemini generation failed: ${reason}.`);
      return res.status(502).json({ error: 'Unable to generate a support reply.' });
    }
  });

  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    if (error.status === 413 || error.status === 415) {
      return res.status(error.status).json({ error: 'Request body could not be processed.' });
    }
    return res.status(500).json({ error: 'Unexpected server error.' });
  });

  return app;
}
