import { describe, expect, it } from "vitest";
import type { Transaction } from "../shared/ledger";
import { marketRate, remitCost, remitSummary } from "../shared/remit";

const remit = (over: Partial<Transaction> = {}): Transaction => ({
  id: "t1",
  kind: "expense",
  amountCents: 101000,
  categoryId: "send-home",
  note: "",
  date: "2026-03-05",
  updatedAt: "2026-03-05T00:00:00.000Z",
  currency: "QAR",
  remit: { receivedCents: 1580000, receiveCurrency: "PHP", feeCents: 1000, marketRate: 16 },
  ...over,
});
const noRate = { receivedCents: 1580000, receiveCurrency: "PHP", feeCents: 0 };

describe("marketRate", () => {
  it("derives the rate through USD", () => {
    const rates = { USD: 1, QAR: 3.64, PHP: 58 };
    expect(marketRate("QAR", "PHP", rates)).toBeCloseTo(15.934, 2);
    expect(marketRate("QAR", "XXX", rates)).toBeNull();
  });
});

describe("remitCost", () => {
  it("is the fee plus the gap to the market rate, in the sending currency", () => {
    expect(remitCost(remit())).toBe(2250);
  });
  it("is null without a saved market rate", () => {
    expect(remitCost(remit({ remit: noRate }))).toBeNull();
  });
});

describe("remitSummary", () => {
  it("totals transfers and skips cost when the market rate is unknown", () => {
    const rates = { USD: 1, QAR: 1, PHP: 16 };
    const out = remitSummary([remit(), remit({ id: "t2", remit: noRate })], "QAR", rates);
    expect(out).toEqual({ count: 2, sent: 202000, fees: 1000, cost: 2250, costBase: 101000, unknown: 1 });
  });
});