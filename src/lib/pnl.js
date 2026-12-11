// Profit & loss for a period - the ONE formula used by the Dashboard, Analysis and exports, so the
// same month always shows the same numbers everywhere.
//   gross profit = sales profit − profit of sales returns + gain/loss on purchase returns + stock adjustments
//   net profit   = gross profit − expenses
// Returns (credit / debit notes) count in the period they are made, like the GST notes.
// Records dated after `to` (or after today when no end is given) are never counted.
import { num, inRange, today } from './format';

const sum = (arr, f) => arr.reduce((t, x) => t + num(f(x)), 0);

export function periodDocs({ sales = [], purchases = [], expenses = [], returns = [], stockAdjustments = [] }, from, to) {
  const end = to && to < today() ? to : today();
  const inP = (x) => inRange(x.date || '', from, end);
  return {
    S: sales.filter(inP),
    P: purchases.filter(inP),
    E: expenses.filter(inP),
    SR: returns.filter((x) => x.kind === 'sale' && inP(x)),
    PR: returns.filter((x) => x.kind === 'purchase' && inP(x)),
    ADJ: stockAdjustments.filter(inP),
    end,
  };
}

export function periodPnl(data, from, to) {
  const d = periodDocs(data, from, to);
  const grossSales = sum(d.S, (s) => s.total);
  const salesReturns = sum(d.SR, (x) => x.total);
  const tax = sum(d.S, (s) => s.tax) - sum(d.SR, (x) => x.tax);
  const cogs = sum(d.S, (s) => s.cost) - sum(d.SR, (x) => x.cost);
  const prGain = sum(d.PR, (x) => x.profit); // + gain / − loss on stock sent back to the supplier
  const adjAmt = sum(d.ADJ, (x) => (num(x.qty) < 0 ? -num(x.value) : num(x.value))); // found (+) / damaged or lost (−), at cost
  const salesProfit = sum(d.S, (s) => s.profit) - sum(d.SR, (x) => x.profit);
  const gross = salesProfit + prGain + adjAmt;
  const exp = sum(d.E, (e) => e.amount);
  return {
    ...d,
    grossSales,
    salesReturns,
    revenue: grossSales - salesReturns,
    tax,
    cogs,
    prGain,
    adjAmt,
    salesProfit,
    gross,
    exp,
    net: gross - exp,
  };
}
