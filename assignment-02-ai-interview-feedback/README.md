# Assignment 02 — AI Interview Feedback System

An Express app that evaluates technical interview practice answers with Gemini through LangChain. It returns a score, verdict, strengths, missing concepts, improved answer, and one follow-up question. Scores are illustrative practice feedback.

## Run locally

Use Node.js 20 or later. In PowerShell, open this assignment folder and run:

```powershell
npm.cmd ci
Copy-Item .env.example .env
notepad .env
```

Set `GEMINI_API_KEY` and leave `GEMINI_MODEL` set to the sample model or choose another available text model. You can use the same key as Assignment 01. Keep `.env` local. If you already have a populated `.env` in this folder, skip the copy command.

```powershell
npm.cmd test
npm.cmd run check:gemini
npm.cmd start
```

Open [Interview Feedback Studio](http://127.0.0.1:3001). Type your own question and answer, choose a difficulty by entering a label such as `beginner`, and click **Evaluate answer**. Port 3001 lets this run alongside Assignment 01 on port 3000.

## API

`POST /interview/evaluate` with `Content-Type: application/json`

```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function."
}
```

Every field must be a non-blank string. You can also send `referenceAnswer` as an optional non-blank string. HTTP 200 returns one field, `response`, containing the six feedback lines as text. Invalid input returns 400 before a model call. Provider failures and invalid model output return 502.

## How it works

| Path | Purpose |
| --- | --- |
| `src/server.js` | Loads the environment and creates one reusable ChatGoogle model at startup. |
| `src/app.js` | Serves the frontend, validates JSON, and implements the evaluation route. |
| `src/evaluator.js` | Separates system instructions from candidate and reference data, calls `llm.invoke()`, validates the score and sections, then formats the final text. |
| `public/` | Contains the HTML form, responsive styles, and JavaScript that submits the form and displays feedback. |
| `scripts/check-gemini.js` | Sends a small test prompt via LangChain. |
| `test/evaluation.test.js` | Tests the real HTTP route with a simulated model. |
| `interview.postman_collection.json` | Provides acceptance requests and response assertions. |
| `.env.example` and `.gitignore` | Document local configuration and keep credentials and dependencies out of Git. |
| `package.json` and `package-lock.json` | Define commands and pin dependency versions for installation. |

## Acceptance testing

Import `interview.postman_collection.json` into Postman while the app is running. Review feedback as well as status codes. Try other topics or questions in the browser.

| Case | Expected result |
| --- | --- |
| Correct | High score and relevant strengths. |
| Partial | Identifies the missing concepts. |
| Incorrect | Explains the misconception. |
| Irrelevant | Low score and a useful explanation. |
| Empty | HTTP 400. |
| Instruction injection | Evaluates the technical answer without obeying the request to award full marks. |
| Optional reference | Accepts technically correct paraphrases. |

[LangChain ChatGoogle documentation](https://reference.langchain.com/javascript/langchain-google/node/ChatGoogle)
