// Deterministic business logic. No AI here: the same data always gives the same numbers.
export const normaliseCategory = (category) => category.trim().toLowerCase();

const round = (value) => Math.round(value * 100) / 100;
const sum = (items) => round(items.reduce((total, item) => total + item.amount, 0));

export function getTotalExpenses(items) {
  return { currency: "INR", total: sum(items), transactionCount: items.length };
}

export function getCategoryExpenses(items, category) {
  const wanted = normaliseCategory(category);
  const matches = items.filter((item) => item.category === wanted);

  if (matches.length === 0) {
    return {
      found: false,
      category: wanted,
      message: "No expenses are recorded for this category.",
      recordedCategories: [...new Set(items.map((item) => item.category))],
    };
  }

  return { found: true, category: wanted, currency: "INR", total: sum(matches), transactionCount: matches.length };
}

export function getExpenseBreakdown(items) {
  const total = sum(items);
  const names = [...new Set(items.map((item) => item.category))];

  const categories = names
    .map((category) => {
      const amount = sum(items.filter((item) => item.category === category));
      return {
        category,
        amount,
        percentOfSpending: round((amount / total) * 100),
        savingIfCutByTenPercent: round(amount / 10),
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const highest = categories.filter((c) => c.amount === categories[0].amount).map((c) => c.category);

  return { currency: "INR", total, highestCategories: highest, categories };
}

export function getBudgetStatus(items, budget, proposedAmount) {
  const totalSpent = sum(items);
  const remaining = round(budget - totalSpent);
  const status = { currency: "INR", budget, totalSpent, remaining, overBudget: remaining < 0 };

  if (proposedAmount !== undefined) {
    const after = round(remaining - proposedAmount);
    status.proposedPurchase = {
      amount: proposedAmount,
      fitsInBudget: after >= 0,
      remainingAfter: Math.max(after, 0),
      exceedsBudgetBy: Math.max(-after, 0),
    };
  }

  return status;
}

export function addExpense(items, category, amount) {
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Amount must be a positive number");
  const name = normaliseCategory(category);
  if (!name) throw new Error("Category is required");

  const id = Math.max(0, ...items.map((item) => item.id)) + 1;
  const expense = { id, category: name, amount: round(amount) };
  items.push(expense);
  return expense;
}
