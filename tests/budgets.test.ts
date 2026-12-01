import { expect, it } from "vitest";
import { budgetRows } from "../shared/budgets";
import { DEFAULT_CATEGORIES, type Transaction } from "../shared/ledger";

const tx = (categoryId: string, amountCents: number): Transaction => ({
  id: `${categoryId}-${amountCents}`,
  kind: "expense",
  amountCents,
  categoryId,
  note: "",
  date: "2026-10-05",
  updatedAt: "2026-10-05T00:00:00.000Z",
  currency: "PHP",
});

it("compares spending with each category's monthly limit", () => {
  const categories = DEFAULT_CATEGORIES.map((c) =>
    c.id === "food"
      ? { ...c, budget: { cents: 100000, currency: "PHP" } }
      : c.id === "home"
        ? { ...c, budget: { cents: 36400, currency: "QAR" } }
        : c,
  );
  const rows = budgetRows(
    categories,
    [tx("food", 75000), tx("food", 30000), tx("home", 1000)],
    "PHP",
    { PHP: 58, QAR: 3.64, USD: 1 },
  );
  expect(rows.map((r) => r.category.id)).toEqual(["food", "home"]);
  expect(rows[0]).toMatchObject({ spent: 105000, limit: 100000 });
  expect(rows[1].limit).toBe(580000);
});