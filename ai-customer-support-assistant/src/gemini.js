import { setTimeout as delay } from 'node:timers/promises';
import { GoogleGenAI } from '@google/genai';
import { buildPrompt } from './prompt.js';

export function createGeminiService(env = process.env) {
  const apiKey = env.GEMINI_API_KEY?.trim();
  const model = env.GEMINI_MODEL?.trim();
  if (!apiKey || !model) {
    throw new Error('Set GEMINI_API_KEY and GEMINI_MODEL before starting.');
  }

  const client = new GoogleGenAI({ apiKey, vertexai: false });

  async function generate(contents, config = {}) {
    const request = {
      model,
      contents,
      config: { ...config, httpOptions: { timeout: 20_000 } },
    };
    let result;
    try {
      result = await client.models.generateContent(request);
    } catch (error) {
      if (![500, 502, 503, 504].includes(Number(error?.status))) throw error;
      await delay(750);
      result = await client.models.generateContent(request);
    }
    const text = result.text?.trim();
    if (!text) {
      const error = new Error('Gemini returned no reply text.');
      error.code = 'EMPTY_REPLY';
      throw error;
    }
    return text;
  }

  return {
    draftReply(input) {
      const { contents, systemInstruction } = buildPrompt(input);
      return generate(contents, { systemInstruction });
    },
    checkConnection() {
      return generate('Reply with the word READY.');
    },
  };
}
