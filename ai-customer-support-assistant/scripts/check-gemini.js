import 'dotenv/config';
import { createGeminiService } from '../src/gemini.js';

try {
  const service = createGeminiService();
  await service.checkConnection();
  console.log('Gemini returned a reply.');
} catch {
  console.error('Gemini check failed. Verify your API key, model, and network connection.');
  process.exitCode = 1;
}
