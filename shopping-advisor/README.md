# AI Shopping Advisor and Market Comparison Agent (Assignment 06)

## Setup

Needs Node.js 20 or newer (`node -v`). Open a terminal inside the `shopping-advisor` folder.

```bash
npm install
cp .env.example .env        # macOS / Linux / Git Bash
copy .env.example .env      # Windows (cmd or PowerShell)
```

Open `.env` and fill in `GEMINI_API_KEY` and `TAVILY_API_KEY`. Never commit `.env`.

## Run

```bash
npm test          # offline tests, no API keys needed
npm start         # server on http://localhost:3003
```

In a **second terminal** in the same folder:

```bash
npm run requests  # sends the acceptance tests, saves replies to responses.md
```

## Single request

`POST /shopping/chat`

macOS / Linux / Git Bash:

```bash
curl -X POST http://localhost:3003/shopping/chat -H "Content-Type: application/json" -d '{"prompt":"I need a laptop within 60000 with at least 16GB RAM. What should I buy?"}'
```

Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3003/shopping/chat -ContentType "application/json" -Body '{"prompt":"I need a laptop within 60000 with at least 16GB RAM. What should I buy?"}' | Format-List
```

Postman: method POST, the URL above, Body > raw > JSON.

## Tools

| Tool | Input | Purpose |
| --- | --- | --- |
| search_product | `{ productName }` | Price, RAM and stock of one product |
| filter_products | `{ category, maxPrice?, minRamGB? }` | Matching products, including stock |
| check_stock | `{ productName }` | Availability |
| calculate_bundle (bonus) | `{ items: [{ productName, quantity }], budget? }` | Combined price, stock and budget check |
| tavily_search | `{ query }` | Online prices and specifications |

## Code layout

`src/catalogue.js` holds the business rules, `src/tools.js` wraps them, `src/agent.js` registers all tools with `createAgent()`, and `src/sources.js` removes links that the search did not return. The server prints a `[tool]` line for each call.

Link checking proves a URL came from the search, not that the page supports the price. Open the links and verify before submitting.

## Status codes

200 `{"response": "..."}`, 400 invalid input, 502 AI failed or empty answer. A failed web search still returns 200, with a note that the comparison is not confirmed.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Missing ... API_KEY` | `.env` is missing or a key is empty |
| `EADDRINUSE` | Port is busy: change `PORT` in `.env` |
| 502 on every request | Read the server terminal: usually a wrong key, a rate limit (wait a minute) or a model name your key cannot use (change `GEMINI_MODEL`) |
| PowerShell blocks `npm` | Use `npm.cmd` instead, or use Command Prompt |
