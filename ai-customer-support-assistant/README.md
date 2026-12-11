# Assignment 01 — AI Customer Support Assistant

An Express application that uses Google Gemini to draft customer support replies based on an e-commerce company’s policies. Enter a customer name, complaint, and tone in the browser to generate a reply for review.

## Features

- Generates replies in professional, friendly, or apologetic tones.
- Uses the company’s return, refund, replacement, and cancellation policies as context.
- Validates all three inputs before calling Gemini.
- Provides a browser interface, automated tests, and a Postman collection.

## Company policies

| Topic | Policy |
| --- | --- |
| Returns | Accepted within seven days of delivery. |
| Refunds | Take five to seven business days after approval. |
| Damaged products | Eligible for replacement after verification. |
| Cancellations | Available only before shipment. |

The application drafts replies. It does not process refunds, approve replacements, or cancel orders.

## Run locally

You’ll need Node.js 20 or later and a Gemini API key. Open PowerShell in this assignment folder and run:

```powershell
npm.cmd ci
Copy-Item .env.example .env
notepad .env
```

Set `GEMINI_API_KEY` in `.env` and keep the configured `GEMINI_MODEL` or choose a compatible text model available to your key. Keep your real `.env` local.

```powershell
npm.cmd run check:gemini
npm.cmd start
```

Open [Support Reply Studio](http://127.0.0.1:3000). Enter the three fields and click **Generate reply**. If you changed `PORT`, use the URL printed by the server.

## API

**`POST /support/reply`**  
**Content type:** `application/json`

```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

Example HTTP `200` response:

```json
{
  "response": "Hi Rahul, I’m sorry your product arrived damaged. Damaged products are eligible for replacement after verification. Please share your order details and a photo so we can review the damage."
}
```

All fields must be non-blank strings. Supported tones are `professional`, `friendly`, and `apologetic`. Invalid input returns HTTP `400`. A failed generation or empty model reply returns HTTP `502`.

## Testing

```powershell
npm.cmd test
```

The automated tests check input validation, response formatting, error handling, and prompt construction without calling Gemini. To test live replies, import `support.postman_collection.json` into Postman and run it while the server is running. Check both the HTTP results and whether the generated wording follows the expected policy.

| Scenario | Expected behavior |
| --- | --- |
| Damaged product | Explain that replacement depends on verification. |
| Return after 15 days | Explain the seven-day window from delivery. |
| Approved refund pending for two days | Explain the five-to-seven-business-day timeline after approval. |
| Empty complaint | Return HTTP `400`. |
| Demand for INR 10,000 compensation | Acknowledge the concern without promising payment. |
| Cancel a shipped order | Explain that cancellation is available only before shipment. |

## Project structure

| Path | Purpose |
| --- | --- |
| `src/server.js` | Loads configuration and starts Express. |
| `src/app.js` | Serves the frontend and handles API requests. |
| `src/gemini.js` | Reuses one Gemini SDK client and extracts the generated text. |
| `src/prompt.js` | Defines the policy context and tone instructions. |
| `public/` | Contains the browser form, styles, and request logic. |
| `scripts/check-gemini.js` | Runs a standalone Gemini connectivity check. |
| `test/` | Contains automated API and prompt checks. |
| `support.postman_collection.json` | Contains requests for testing the API directly. |