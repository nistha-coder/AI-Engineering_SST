import 'dotenv/config';
import { createApp } from './app.js';
import { createEvaluator, createGeminiModel } from './evaluator.js';

try {
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be between 1 and 65535.');
  const app = createApp(createEvaluator(createGeminiModel()));
  app.listen(port, '127.0.0.1', () => console.log(`Interview Feedback Studio at http://127.0.0.1:${port}`))
    .on('error', () => {
      console.error(`Unable to listen on port ${port}.`);
      process.exitCode = 1;
    });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
