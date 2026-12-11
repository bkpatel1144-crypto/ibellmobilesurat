// GST rules for bills.
// When GST is on, it is charged on every bill: tax depends on the sale, not on how the customer
// pays (cash, UPI, card…). Prices can include GST (the customer pays the shown price; GST is taken
// out of it) or exclude it (GST is added on top).
import { num, round2 } from './format';

export const GST_STATES = {
  '01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand',
  '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', 10: 'Bihar', 11: 'Sikkim',
  12: 'Arunachal Pradesh', 13: 'Nagaland', 14: 'Manipur', 15: 'Mizoram', 16: 'Tripura', 17: 'Meghalaya',
  18: 'Assam', 19: 'West Bengal', 20: 'Jharkhand', 21: 'Odisha', 22: 'Chhattisgarh', 23: 'Madhya Pradesh',
  24: 'Gujarat', 26: 'Dadra & Nagar Haveli and Daman & Diu', 27: 'Maharashtra', 29: 'Karnataka', 30: 'Goa',
  31: 'Lakshadweep', 32: 'Kerala', 33: 'Tamil Nadu', 34: 'Puducherry', 35: 'Andaman & Nicobar', 36: 'Telangana',
  37: 'Andhra Pradesh', 38: 'Ladakh',
};

// 2-digit state code · 10-character PAN · entity number · Z · check character
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const GST_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
/** The 15th character of a GSTIN is a check character worked out from the first 14 (mod 36). */
function gstinCheckChar(first14) {
  let sum = 0;
  for (let i = 0; i < 14; i += 1) {
    const v = GST_CHARS.indexOf(first14[i]) * ((i % 2) + 1);
    sum += Math.floor(v / 36) + (v % 36);
  }
  return GST_CHARS[(36 - (sum % 36)) % 36];
}
/** Full GSTIN check: format, a real state code and the check character (what GSTR-1 accepts). */
export const validGstin = (v) => {
  const g = String(v || '').trim().toUpperCase();
  if (!GSTIN.test(g)) return false;
  const st = g.slice(0, 2);
  if (!(GST_STATES[st] || GST_STATES[Number(st)] || st === '97')) return false;
  return gstinCheckChar(g) === g[14];
};
/** Why a GSTIN is not accepted, for the form ('' = fine or empty). */
export function gstinProblem(v) {
  const g = String(v || '').trim().toUpperCase();
  if (!g) return '';
  if (g.length !== 15) return `A GSTIN has 15 characters (this has ${g.length}).`;
  if (!GSTIN.test(g)) return 'Not a GSTIN: 2-digit state code + 10-character PAN + 3 characters, e.g. 24ABCDE1234F1Z5.';
  if (!validGstin(g)) return 'This GSTIN is not valid (wrong state code or check character). Copy it from the GST certificate.';
  return '';
}
export const stateOf = (gstin) => {
  const code = String(gstin || '').slice(0, 2);
  return GST_STATES[code] || GST_STATES[Number(code)] ? code : '';
};
export const stateName = (code) => GST_STATES[code] || GST_STATES[Number(code)] || '';

/** Does GST apply to this bill? With GST on: always - whatever the payment mode. */
export function gstApplies(settings) {
  return Boolean(settings?.gstEnabled);
}

/**
 * Bill totals. Returns taxable value, GST and the bill total.
 *   inclusive: price already contains GST → GST = total − total / (1 + rate)
 *   exclusive: GST is added on top of the price
 */
export function billTotals({ subtotal, discount, rate, inclusive }) {
  const r = num(rate);
  const net = round2(num(subtotal) - num(discount));
  if (!r) return { taxable: net, tax: 0, total: net };
  if (inclusive) {
    const taxable = round2(net / (1 + r / 100));
    return { taxable, tax: round2(net - taxable), total: net };
  }
  const tax = round2((net * r) / 100);
  return { taxable: net, tax, total: round2(net + tax) };
}

/** CGST + SGST inside the shop's state; IGST when the customer's GSTIN is from another state. */
export function splitGst(tax, shopGstin, customerGstin) {
  const shop = stateOf(shopGstin);
  const cust = stateOf(customerGstin);
  if (shop && cust && shop !== cust) return { inter: true, cgst: 0, sgst: 0, igst: round2(tax), placeOfSupply: cust };
  const cgst = round2(tax / 2);
  return { inter: false, cgst, sgst: round2(tax - cgst), igst: 0, placeOfSupply: cust || shop };
}

/** Spreads discount and GST over the lines in proportion to their price (last line takes the rounding). */
export function spreadLines(prices, { discount, taxable, tax }) {
  const sum = prices.reduce((s, p) => s + num(p), 0) || 1;
  let leftTaxable = taxable;
  let leftTax = tax;
  return prices.map((p, i) => {
    if (i === prices.length - 1) return { taxable: round2(leftTaxable), tax: round2(leftTax) };
    const share = num(p) / sum;
    const t = round2(taxable * share);
    const g = round2(tax * share);
    leftTaxable -= t;
    leftTax -= g;
    return { taxable: t, tax: g };
  });
}

/**
 * Bill GST with the margin scheme for used goods (CGST Rule 32(5)).
 *   lines: [{ amount, cost, margin }]   margin = a used phone sold under the margin scheme
 * Margin lines: GST is inside the price and only on the margin (price after discount − purchase
 * price, never below 0): tax = margin × rate / (100 + rate). Their price never has GST added on top.
 * Other lines (new phones, accessories) follow the bill's normal GST.
 * Each line returns { taxable, tax, gstTaxable, margin }:
 *   taxable    - the line's value without GST (used for profit and returns, as before)
 *   gstTaxable - the value GST is charged on (the margin less its GST for margin lines)
 * With no margin lines the result is exactly billTotals + spreadLines, so ordinary bills don't change.
 */
export function saleTotals({ lines, discount, rate, inclusive }) {
  const r = num(rate);
  const subtotal = round2(lines.reduce((s, l) => s + num(l.amount), 0));
  if (!(r > 0) || !lines.some((l) => l.margin)) {
    const t = billTotals({ subtotal, discount, rate: r, inclusive });
    const per = lines.length ? spreadLines(lines.map((l) => l.amount), { taxable: t.taxable, tax: t.tax }) : [];
    return { ...t, subtotal, gstTaxable: t.taxable, marginTax: 0, marginScheme: false, lines: per.map((p) => ({ ...p, gstTaxable: p.taxable, margin: false })) };
  }
  const sum = subtotal || 1;
  let left = round2(num(discount));
  const nets = lines.map((l, i) => {
    if (i === lines.length - 1) return round2(num(l.amount) - left);
    const d = round2((num(discount) * num(l.amount)) / sum);
    left = round2(left - d);
    return round2(num(l.amount) - d);
  });
  const out = lines.map((l, i) => {
    const net = nets[i];
    if (l.margin) {
      const m = Math.max(0, round2(net - num(l.cost)));
      const tax = round2((m * r) / (100 + r));
      return { taxable: round2(net - tax), tax, gstTaxable: round2(m - tax), margin: true };
    }
    if (inclusive) {
      const taxable = round2(net / (1 + r / 100));
      return { taxable, tax: round2(net - taxable), gstTaxable: taxable, margin: false };
    }
    const tax = round2((net * r) / 100);
    return { taxable: net, tax, gstTaxable: net, margin: false };
  });
  const total = (k, only) => round2(out.filter((x) => only === undefined || x.margin === only).reduce((s, x) => s + x[k], 0));
  const taxable = total('taxable');
  const tax = total('tax');
  return { subtotal, taxable, tax, total: round2(taxable + tax), gstTaxable: total('gstTaxable'), marginTax: total('tax', true), marginScheme: true, lines: out };
}

/** A used phone goes under the margin scheme when the shop uses it and no input GST was taken on its purchase. */
export const marginLine = (settings, condition, itc) => Boolean(settings?.gstMarginUsed) && (condition || 'Used') !== 'New' && !itc;

/**
 * Input GST on a purchase from the supplier's tax invoice. The amounts typed are what the supplier
 * charged (GST included), so GST is taken out of the purchase total and nothing else changes.
 */
export function purchaseGst({ total, rate, shopGstin, supplierGstin }) {
  const r = num(rate);
  if (!(r > 0) || !(num(total) > 0)) return { inputTaxable: round2(total), inputTax: 0, inputCgst: 0, inputSgst: 0, inputIgst: 0 };
  const inputTaxable = round2(num(total) / (1 + r / 100));
  const inputTax = round2(num(total) - inputTaxable);
  const s = splitGst(inputTax, shopGstin, supplierGstin);
  return { inputTaxable, inputTax, inputCgst: s.cgst, inputSgst: s.sgst, inputIgst: s.igst };
}
