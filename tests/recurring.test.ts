import { describe, expect, it } from "vitest";
import type { Recurrence } from "../shared/ledger";
import { occurrenceDates, runRecurring } from "../shared/recurring";

const rule = (over: Partial<Recurrence> = {}): Recurrence => ({
  id: "r1",
  kind: "expense",
  amountCents: 1000,
  currency: "PHP",
  categoryId: "home",
  note: "Rent",
  frequency: "monthly",
  startDate: "2026-01-31",
  ...over,
});

describe("occurrenceDates", () => {
  it("clamps monthly dates to the end of shorter months", () => {
    expect(occurrenceDates(rule(), "2026-04-30")).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
      "2026-04-30",
    ]);
  });
  it("rolls over the year", () => {
    expect(occurrenceDates(rule({ startDate: "2026-11-15" }), "2027-01-15")).toEqual([
      "2026-11-15",
      "2026-12-15",
      "2027-01-15",
    ]);
  });
  it("handles weekly and every 2 weeks", () => {
    expect(
      occurrenceDates(rule({ frequency: "weekly", startDate: "2026-10-01" }), "2026-10-15"),
    ).toEqual(["2026-10-01", "2026-10-08", "2026-10-15"]);
    expect(
      occurrenceDates(rule({ frequency: "biweekly", startDate: "2026-10-01" }), "2026-10-31"),
    ).toEqual(["2026-10-01", "2026-10-15", "2026-10-29"]);
  });
  it("ignores future start dates", () => {
    expect(occurrenceDates(rule({ startDate: "2026-12-01" }), "2026-11-30")).toEqual([]);
  });
});

describe("runRecurring", () => {
  it("creates missing entries once and remembers how far it ran", () => {
    const first = runRecurring([rule({ startDate: "2026-09-15" })], "2026-11-20", "now");
    expect(first.created.map((t) => t.date)).toEqual(["2026-09-15", "2026-10-15", "2026-11-15"]);
    expect(first.created[0]).toMatchObject({ id: "rec-r1-2026-09-15", recurringId: "r1" });
    expect(first.rules[0].lastRun).toBe("2026-11-15");
    expect(runRecurring(first.rules, "2026-11-20", "now").created).toEqual([]);
    expect(
      runRecurring(first.rules, "2026-12-16", "now").created.map((t) => t.date),
    ).toEqual(["2026-12-15"]);
  });
});