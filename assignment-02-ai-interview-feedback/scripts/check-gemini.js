import 'dotenv/config';
import { createGeminiModel } from '../src/evaluator.js';

try {
  const reply = await createGeminiModel().invoke('Reply with the word READY.');
  if (!reply.text?.trim()) throw new Error('Empty reply');
  console.log('Gemini returned a reply through LangChain.');
} catch {
  console.error('Gemini check failed. Verify your API key, model, and network connection.');
  process.exitCode = 1;
}
