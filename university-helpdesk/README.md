# AI University Helpdesk Agent (Assignment 04)

## Setup

Needs Node.js 20 or newer (`node -v`). Open a terminal inside the `university-helpdesk` folder.

```bash
npm install
cp .env.example .env        # macOS / Linux / Git Bash
copy .env.example .env      # Windows (cmd or PowerShell)
```

Open `.env` and fill in `GEMINI_API_KEY` (no Tavily key needed). Never commit `.env`.

## Run

```bash
npm test          # offline tests, no API keys needed
npm start         # server on http://localhost:3001
```

Keep the server running and, in a **second terminal** in the same folder:

```bash
npm run requests  # sends the acceptance tests, saves replies to responses.md
```

## Single request

`POST /helpdesk/chat`

macOS / Linux / Git Bash:

```bash
curl -X POST http://localhost:3001/helpdesk/chat -H "Content-Type: application/json" -d '{"prompt":"What happens if my attendance is 70%?"}'
```

Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3001/helpdesk/chat -ContentType "application/json" -Body '{"prompt":"What happens if my attendance is 70%?"}' | Format-List
```

Postman: method POST, the URL above, Body > raw > JSON.

## How it works

`src/data.js` holds the fictional data, `src/tool.js` wraps the lookup as `get_university_information` with a Zod schema, and `src/agent.js` registers it with `createAgent()`. The server prints a `[tool]` line each time the tool runs, which is your proof of tool execution.

To show the answer comes from the data, change the fee date in `src/data.js`, restart, and ask again.

## Status codes

| Code | Meaning |
| --- | --- |
| 200 | `{"response": "..."}` |
| 400 | Invalid input |
| 502 | AI failed or empty answer |

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Missing ... API_KEY` | `.env` is missing or a key is empty |
| `EADDRINUSE` | Port is busy: change `PORT` in `.env` |
| 502 on every request | Read the server terminal: usually a wrong key, a rate limit (wait a minute) or a model name your key cannot use (change `GEMINI_MODEL`) |
| PowerShell blocks `npm` | Use `npm.cmd` instead, or use Command Prompt |
