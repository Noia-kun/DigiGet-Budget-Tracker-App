import type { Category, Transaction } from "./ledger";
import { convertCents, type Rates } from "./rates";

export type BudgetRow = {
  category: Category;
  spent: number;
  limit: number;
  ratio: number;
};

// monthItems must already be converted to the display currency.
export function budgetRows(
  categories: Category[],
  monthItems: Transaction[],
  display: string,
  rates: Rates,
): BudgetRow[] {
  return categories
    .filter((c) => c.kind === "expense" && !c.archived && c.budget && c.budget.cents > 0)
    .map((category) => {
      const budget = category.budget!;
      const limit = convertCents(budget.cents, budget.currency, display, rates);
      const spent = monthItems
        .filter((t) => t.kind === "expense" && t.categoryId === category.id)
        .reduce((sum, t) => sum + t.amountCents, 0);
      return { category, spent, limit, ratio: limit ? spent / limit : 0 };
    })
    .sort((a, b) => b.ratio - a.ratio);
}