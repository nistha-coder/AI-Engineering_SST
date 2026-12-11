import 'dotenv/config';
import { createApp } from './app.js';
import { createGeminiService } from './gemini.js';

const port = Number(process.env.PORT ?? 3000);

try {
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  const app = createApp(createGeminiService());
  const server = app.listen(port, '127.0.0.1', () => {
    console.log(`Support API listening at http://127.0.0.1:${port}`);
  });
  server.on('error', () => {
    console.error(`Unable to listen on port ${port}.`);
    process.exitCode = 1;
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
