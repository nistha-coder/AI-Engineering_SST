import { tool } from "@langchain/core/tools";
import { z } from "zod";
import * as logic from "./expenses.js";

const log = (name, input) => console.log(`[tool] ${name} ${JSON.stringify(input)}`);

// items is the in-memory expense list, so it resets when the server restarts.
export function createExpenseTools(items, budget) {
  const make = (name, description, schema, run) =>
    tool(
      async (input, config) => {
        log(name, input);
        return JSON.stringify(run(input, config));
      },
      { name, description, schema },
    );

  return [
    make(
      "get_total_expenses",
      "Get the total amount spent this month across all categories.",
      z.object({}),
      () => logic.getTotalExpenses(items),
    ),
    make(
      "get_category_expenses",
      "Get the amount spent in ONE category. Call once per category.",
      z.object({ category: z.string().min(1).describe("Spending category, for example food or rent") }),
      ({ category }) => logic.getCategoryExpenses(items, category),
    ),
    make(
      "get_expense_breakdown",
      "Get spending grouped by category, highest first. Use for the highest category, comparisons and saving suggestions.",
      z.object({}),
      () => logic.getExpenseBreakdown(items),
    ),
    make(
      "get_budget_status",
      "Get the monthly budget, total spent and remaining balance. To check a purchase the user is considering, pass proposedAmount.",
      z.object({
        proposedAmount: z.number().positive().optional().describe("Amount in INR of a purchase being considered"),
      }),
      ({ proposedAmount }) => logic.getBudgetStatus(items, budget, proposedAmount),
    ),
    make(
      "add_expense",
      "Record a new expense. Use only when the user asks to add or record one, never for a purchase they are only considering.",
      z.object({
        category: z.string().trim().min(1).max(30).describe("Spending category"),
        amount: z.number().positive().max(1_000_000_000).describe("Amount in INR"),
      }),
      ({ category, amount }, config) => {
        // Permission is checked here in code. The model cannot grant it to itself:
        // it comes from the authorizeExpense field of the HTTP request.
        const grant = config?.configurable?.grant;
        const allowed =
          grant &&
          !grant.used &&
          grant.amount === amount &&
          logic.normaliseCategory(grant.category) === logic.normaliseCategory(category);

        if (!allowed) {
          return {
            added: false,
            message: grant?.used
              ? "This authorization has already been used."
              : "Not added. The request needs an authorizeExpense field with the same category and amount.",
            requiredField: { authorizeExpense: { category: logic.normaliseCategory(category), amount } },
          };
        }

        grant.used = true;
        const expense = logic.addExpense(items, category, amount);
        return { added: true, expense, note: "Stored in memory only; it resets when the server restarts." };
      },
    ),
  ];
}
