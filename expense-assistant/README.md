# AI Smart Expense Assistant (Assignment 05)

## Setup

Needs Node.js 20 or newer (`node -v`). Open a terminal inside the `expense-assistant` folder.

```bash
npm install
cp .env.example .env        # macOS / Linux / Git Bash
copy .env.example .env      # Windows (cmd or PowerShell)
```

Open `.env` and fill in `GEMINI_API_KEY`. No Tavily key is needed. Never commit `.env`.

## Run

```bash
npm test          # offline tests, no API key needed
npm start         # server on http://localhost:3002
```

In a **second terminal** in the same folder:

```bash
npm run requests  # sends the acceptance tests, saves replies to responses.md
```

Restart the server before re-running, because the script adds one expense.

## Single request

`POST /expenses/chat`

macOS / Linux / Git Bash:

```bash
curl -X POST http://localhost:3002/expenses/chat -H "Content-Type: application/json" -d '{"prompt":"Where am I spending the most money and how much budget is left?"}'
```

Windows PowerShell:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3002/expenses/chat -ContentType "application/json" -Body '{"prompt":"Where am I spending the most money and how much budget is left?"}' | Format-List
```

Postman: method POST, the URL above, Body > raw > JSON.

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| get_total_expenses | `{}` | Total spent |
| get_category_expenses | `{ category }` | Category total, or not found |
| get_expense_breakdown | `{}` | Totals by category, highest first |
| get_budget_status | `{ proposedAmount? }` | Budget, spent, remaining; optionally whether a purchase fits |
| add_expense (bonus) | `{ category, amount }` | Saved expense, only if authorized |

`proposedAmount` is an optional extension so that "Can I spend another 8,000?" is calculated in JavaScript.

## Bonus: adding an expense

A prompt alone never changes data. The request must also carry a matching authorization:

```json
{"prompt":"Add a food expense of INR 200","authorizeExpense":{"category":"food","amount":200}}
```

The code checks that category and amount match, and allows one write per request. Changes are held in memory and reset when the server restarts. This demonstrates explicit confirmation; it is not user login or authentication.

## Code layout

`src/expenses.js` does all calculations, `src/tools.js` wraps them as tools, `src/agent.js` registers them with `createAgent()`, and `src/model.js` adjusts the Gemini request for tools without arguments. The server prints a `[tool]` line for each execution.

## Status codes

200 `{"response": "..."}`, 400 invalid input, 502 AI failed or empty answer.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `Missing ... API_KEY` | `.env` is missing or a key is empty |
| `EADDRINUSE` | Port is busy: change `PORT` in `.env` |
| 502 on every request | Read the server terminal: usually a wrong key, a rate limit (wait a minute) or a model name your key cannot use (change `GEMINI_MODEL`) |
| PowerShell blocks `npm` | Use `npm.cmd` instead, or use Command Prompt |
