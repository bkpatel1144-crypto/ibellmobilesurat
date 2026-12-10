// Sales / Purchase register: the bills of a list (as filtered on screen) turned into
// bill-wise rows, item-wise rows (every phone with its IMEI, every accessory) and totals.
// Used by the Excel and PDF register exports in export.js.
import { num, round2 } from './format';
import { accLines, lineQty } from './accessories';
import { settledByReturn } from './returns';

const deviceNow = (d) => {
  if (!d) return '';
  if (d.status === 'sold') return `Sold${d.saleNo ? ` · ${d.saleNo}` : ''}`;
  if (d.status === 'returned') return `Returned${d.returnNo ? ` · ${d.returnNo}` : ''}`;
  if (d.status === 'in_repair') return 'At repair';
  return 'In stock';
};

/**
 * kind: 'sale' | 'purchase'
 * Returns { bills: [...], lines: [...], totals, modes }
 *   bill: { date, no, party, phone, gstin, supplierBill, mode, gstBill, subtotal, discount, other, taxable,
 *           cgst, sgst, igst, tax, total, returned, paid, due, status, cost, profit, phones, accPcs, lines }
 *   line: { date, no, party, type, item, condition, imei1, imei2, sn, hsn, battery, qty, rate, taxable, gst,
 *           amount, cost, profit, warranty, returned, now }
 */
export function buildRegister(kind, list, { returns = [], devices = [] } = {}) {
  const sale = kind === 'sale';
  const devMap = new Map(devices.map((d) => [d.id, d]));
  const backDevice = new Map(); // billId|deviceId → note no.
  const backAcc = new Map(); // billId|accessoryId → { qty, nos }
  for (const x of returns) {
    if (x.kind !== kind) continue;
    for (const i of x.items || []) backDevice.set(`${x.billId}|${i.deviceId}`, x.returnNo);
    for (const l of accLines(x)) {
      const k = `${x.billId}|${l.accessoryId}`;
      const cur = backAcc.get(k) || { qty: 0, nos: new Set() };
      cur.qty += lineQty(l);
      cur.nos.add(x.returnNo);
      backAcc.set(k, cur);
    }
  }

  const sorted = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || '') || String(sale ? a.invoiceNo : a.purchaseNo).localeCompare(String(sale ? b.invoiceNo : b.purchaseNo), undefined, { numeric: true }));
  const bills = [];
  const lines = [];
  const modes = new Map();

  for (const b of sorted) {
    const no = sale ? b.invoiceNo : b.purchaseNo;
    const party = (sale ? b.customerName : b.partyName) || '';
    const paid = round2((sale ? num(b.received) : num(b.paid)) + num(b.advance) + num(b.credit));
    const due = round2(num(b.due));
    const status = due > 0.004 ? 'Due' : due < -0.004 ? (sale ? 'Refund owed' : 'Supplier owes') : settledByReturn(b) ? 'Settled' : 'Paid';
    const mine = [];
    const base = { date: b.date, no, party };

    for (const it of b.items || []) {
      const d = devMap.get(it.deviceId);
      const taxable = sale ? num(it.taxable ?? it.price) : num(it.price);
      const gst = sale ? num(it.gst) : 0;
      const cost = sale ? num(it.cost) : null;
      mine.push({
        ...base,
        type: 'Phone',
        item: [it.brand, it.model, it.variant, it.color].filter(Boolean).join(' '),
        condition: it.condition || '',
        imei1: it.imei || '',
        imei2: it.imei2 || '',
        sn: it.sn || d?.sn || '',
        hsn: it.hsn || '',
        battery: it.battery ?? d?.battery ?? '',
        qty: 1,
        rate: num(it.price),
        taxable,
        gst,
        amount: round2(taxable + gst),
        cost,
        profit: sale ? round2(taxable - cost) : null,
        warranty: it.warranty || '',
        returned: backDevice.get(`${b.id}|${it.deviceId}`) || '',
        now: sale ? '' : deviceNow(d),
      });
    }
    for (const l of accLines(b)) {
      const taxable = sale ? num(l.taxable ?? l.amount) : num(l.amount);
      const gst = sale ? num(l.gst) : 0;
      const back = backAcc.get(`${b.id}|${l.accessoryId}`);
      mine.push({
        ...base,
        type: 'Accessory',
        item: l.name,
        condition: 'New',
        imei1: '',
        imei2: '',
        sn: (l.serials || []).join(', '),
        hsn: l.hsn || '',
        battery: '',
        qty: lineQty(l),
        rate: num(l.rate),
        taxable,
        gst,
        amount: round2(taxable + gst),
        cost: sale ? num(l.cost) : null,
        profit: sale ? round2(taxable - num(l.cost)) : null,
        warranty: l.warranty || '',
        returned: back ? `${back.qty} on ${[...back.nos].join(', ')}` : '',
        now: '',
      });
    }

    const tax = sale ? num(b.tax) : 0;
    const bill = {
      ...base,
      phone: sale ? b.customerPhone || '' : '',
      gstin: sale ? b.customerGstin || '' : '',
      supplierBill: sale ? '' : b.supplierBillNo || '',
      mode: b.mode || '',
      gstBill: tax > 0,
      subtotal: num(b.subtotal),
      discount: num(b.discount),
      other: sale ? 0 : num(b.otherCharges),
      taxable: sale ? num(b.taxable ?? num(b.total) - tax) : num(b.total),
      cgst: sale ? num(b.cgst) : 0,
      sgst: sale ? num(b.sgst) : 0,
      igst: sale ? num(b.igst) : 0,
      tax,
      total: num(b.total),
      returned: num(b.returned),
      paid,
      due,
      status,
      cost: sale ? num(b.cost) : null,
      profit: sale ? num(b.profit) : null,
      phones: (b.items || []).length,
      accPcs: accLines(b).reduce((t, l) => t + lineQty(l), 0),
      hidden: Boolean(b.hidden),
      lines: mine,
    };
    bills.push(bill);
    lines.push(...mine);
    const m = modes.get(bill.mode) || { mode: bill.mode || '—', bills: 0, amount: 0 };
    m.bills += 1;
    m.amount = round2(m.amount + bill.total);
    modes.set(bill.mode, m);
  }

  const sum = (k) => round2(bills.reduce((t, x) => t + num(x[k]), 0));
  const totals = {
    bills: bills.length,
    phones: bills.reduce((t, x) => t + x.phones, 0),
    accPcs: bills.reduce((t, x) => t + x.accPcs, 0),
    subtotal: sum('subtotal'),
    discount: sum('discount'),
    other: sum('other'),
    taxable: sum('taxable'),
    cgst: sum('cgst'),
    sgst: sum('sgst'),
    igst: sum('igst'),
    tax: sum('tax'),
    total: sum('total'),
    returned: sum('returned'),
    paid: sum('paid'),
    due: round2(bills.reduce((t, x) => t + Math.max(0, x.due), 0)),
    owedBack: round2(bills.reduce((t, x) => t + Math.max(0, -x.due), 0)),
    cost: sum('cost'),
    profit: sum('profit'),
    lineAmount: round2(lines.reduce((t, l) => t + l.amount, 0)),
  };
  return { kind, bills, lines, totals, modes: [...modes.values()].sort((a, b) => b.amount - a.amount) };
}
