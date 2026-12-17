import type { Transaction } from "./ledger";
import { convertCents, type Rates } from "./rates";

// Receiving-currency units per 1 sending-currency unit, or null if a currency is unknown.
export function marketRate(send: string, receive: string, rates: Rates) {
  const s = rates[send];
  const r = rates[receive];
  return s && r ? r / s : null;
}

// Fees plus the gap to the market rate, in the sending currency's cents.
export const costCents = (amountCents: number, receivedCents: number, rate: number) =>
  Math.round(amountCents - receivedCents / rate);

// Null when no market rate was saved with the transfer.
export function remitCost(t: Transaction) {
  const r = t.remit;
  if (!r?.marketRate) return null;
  return costCents(t.amountCents, r.receivedCents, r.marketRate);
}

// Totals in the display currency. Pass the original (unconverted) transactions.
export function remitSummary(items: Transaction[], display: string, rates: Rates) {
  const out = { count: 0, sent: 0, fees: 0, cost: 0, costBase: 0, unknown: 0 };
  for (const t of items) {
    if (!t.remit) continue;
    const from = t.currency ?? display;
    const sent = convertCents(t.amountCents, from, display, rates);
    out.count += 1;
    out.sent += sent;
    out.fees += convertCents(t.remit.feeCents, from, display, rates);
    const cost = remitCost(t);
    if (cost === null) {
      out.unknown += 1;
    } else {
      out.cost += convertCents(cost, from, display, rates);
      out.costBase += sent;
    }
  }
  return out;
}