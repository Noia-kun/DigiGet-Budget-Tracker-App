import type { Frequency, Recurrence, Transaction } from "./ledger";

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Weekly",
  biweekly: "Every 2 weeks",
  monthly: "Monthly",
};

const MAX_OCCURRENCES = 2000;
const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const parts = (date: string) => date.split("-").map(Number) as [number, number, number];
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

function addDays(date: string, days: number) {
  const [y, m, d] = parts(date);
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return fmt(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
}

// Every occurrence date from startDate through `through` (inclusive).
export function occurrenceDates(
  rule: Pick<Recurrence, "frequency" | "startDate">,
  through: string,
): string[] {
  const out: string[] = [];
  const [sy, sm, sd] = parts(rule.startDate);
  for (let k = 0; k < MAX_OCCURRENCES; k++) {
    let date: string;
    if (rule.frequency === "monthly") {
      const total = sm - 1 + k;
      const y = sy + Math.floor(total / 12);
      const m = (total % 12) + 1;
      date = fmt(y, m, Math.min(sd, daysInMonth(y, m)));
    } else {
      date = addDays(rule.startDate, k * (rule.frequency === "weekly" ? 7 : 14));
    }
    if (date > through) break;
    out.push(date);
  }
  return out;
}

// Entries now due for each rule (up to `today`), and the rules with lastRun advanced.
export function runRecurring(rules: Recurrence[], today: string, now: string) {
  const created: Transaction[] = [];
  const updated = rules.map((rule) => {
    const due = occurrenceDates(rule, today).filter(
      (date) => !rule.lastRun || date > rule.lastRun,
    );
    if (!due.length) return rule;
    for (const date of due) {
      created.push({
        id: `rec-${rule.id}-${date}`,
        kind: rule.kind,
        amountCents: rule.amountCents,
        categoryId: rule.categoryId,
        note: rule.note,
        date,
        currency: rule.currency,
        recurringId: rule.id,
        updatedAt: now,
      });
    }
    return { ...rule, lastRun: due[due.length - 1] };
  });
  return { created, rules: updated };
}