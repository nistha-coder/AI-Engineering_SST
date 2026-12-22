# AI Career Research Assistant (Assignment 03)

## Setup

Needs Node.js 20 or newer (`node -v`). Open a terminal inside the `career-research-assistant` folder.

```bash
npm install
cp .env.example .env        # macOS / Linux / Git Bash
copy .env.example .env      # Windows (cmd or PowerShell)
```

Open `.env` and fill in `GEMINI_API_KEY` and `TAVILY_API_KEY`. Never commit `.env`.

## Run

```bash
npm test          # offline tests, no API keys needed
npm start         # server on http://localhost:3000
```

Keep the server running and, in a **second terminal** in the same folder:

```bash
npm run requests  # sends the acceptance tests, saves replies to responses.md
```

## Single request

`POST /career/analyze`

macOS / Linux / Git Bash:

```bash
curl -X POST http://localhost:3000/career/analyze -H "Content-Type: application/json" -d '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}'
```

Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/career/analyze -ContentType "application/json" -Body '{"targetRole":"Backend Developer","currentSkills":["JavaScript","Node.js","Express","MongoDB"],"experienceLevel":"Fresher","location":"India"}' | Format-List
```

Postman: method POST, the URL above, Body > raw > JSON.

## Fields

| Field | Rule |
| --- | --- |
| targetRole, experienceLevel, location | Required non-empty strings |
| currentSkills | Required array of strings; `[]` means beginner |
| weeksAvailable | Optional (bonus), whole number 1-24, default 4 |

## Test the search-failure case

Stop the server (Ctrl+C), then:

```bash
npm run start:search-failure
```

Send any valid request. You should get HTTP 502 with a "search failed" message. Restart with `npm start` afterwards.

## How it works

`src/agent.js` builds a `createAgent()` agent with Tavily Search. The server prints every tool call (`[tool call] tavily_search ...`), which is your proof of tool execution. If no search returned results, no analysis is sent. Links the search did not return are removed from the answer.

This checks that links are real, not that each page supports the claim next to it, so open a few and verify.

## Status codes

| Code | Meaning |
| --- | --- |
| 200 | `{"response": "..."}` |
| 400 | Invalid input |
| 502 | Search failed, AI failed or empty answer |

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Missing ... API_KEY` | `.env` is missing or a key is empty |
| `EADDRINUSE` | Port is busy: change `PORT` in `.env` |
| 502 on every request | Read the server terminal: usually a wrong key, a rate limit (wait a minute) or a model name your key cannot use (change `GEMINI_MODEL`) |
| PowerShell blocks `npm` | Use `npm.cmd` instead, or use Command Prompt |
