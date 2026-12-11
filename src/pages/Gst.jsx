import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Landmark, Receipt, Banknote, Undo2, Settings as SettingsIcon } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PageHeader } from '../components/Layout';
import { Empty, Kpi } from '../components/ui';
import { DateRange, ExportButtons, defaultRange } from '../components/Filters';
import Pager from '../components/Pager';
import { usePaged } from '../lib/usePaged';
import { stateName, validGstin } from '../lib/gst';
import { money, num, round2, fmtDate, inRange, monthKey, fmtMonth, byDateDesc } from '../lib/format';
import { accLines, lineQty } from '../lib/accessories';

/** Normalises old and new bills to the same GST numbers. */
const gstOf = (s) => {
  const tax = num(s.tax);
  // margin-scheme bills: GST is charged on the margin, so that is their taxable value
  const taxable = s.gstTaxable ?? s.taxable ?? round2(num(s.total) - tax);
  const igst = num(s.igst);
  const cgst = s.cgst ?? (igst ? 0 : round2(tax / 2));
  const sgst = s.sgst ?? (igst ? 0 : round2(tax - cgst));
  return { taxable, tax, cgst, sgst, igst };
};

/** A credit note's taxable value (margin-scheme notes carry their own GST value). */
const noteTaxable = (x) => num(x.gstTaxable ?? x.taxable);

export default function Gst() {
  const { sales, settings, returns, purchases } = useData();
  const navigate = useNavigate();
  const [range, setRange] = useState(defaultRange);

  const r = useMemo(() => {
    const inPeriod = sales.filter((s) => inRange(s.date, range.from, range.to));
    const taxed = inPeriod.filter((s) => num(s.tax) > 0).sort(byDateDesc);
    const untaxed = inPeriod.filter((s) => !(num(s.tax) > 0));
    // returns of bills without GST, dated in the period, take their value off "Bills without GST" (#31)
    const untaxedBack = returns.filter((x) => x.kind === 'sale' && !(num(x.tax) > 0) && inRange(x.date, range.from, range.to));
    // credit notes (sales returns of GST bills) reduce output tax in the month they are issued
    const notes = returns.filter((x) => x.kind === 'sale' && num(x.tax) > 0 && inRange(x.date, range.from, range.to)).sort(byDateDesc);
    const cn = (k) => round2(notes.reduce((t, x) => t + (k === 'taxable' ? noteTaxable(x) : num(x[k])), 0));
    const sum = (k) => round2(taxed.reduce((t, s) => t + gstOf(s)[k], 0) - cn(k));
    const months = new Map();
    for (const s of taxed) {
      const g = gstOf(s);
      const m = months.get(monthKey(s.date)) || { n: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0, total: 0 };
      m.n += 1;
      m.taxable += g.taxable;
      m.cgst += g.cgst;
      m.sgst += g.sgst;
      m.igst += g.igst;
      m.tax += g.tax;
      m.total += num(s.total);
      months.set(monthKey(s.date), m);
    }
    for (const x of notes) {
      const m = months.get(monthKey(x.date)) || { n: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0, total: 0 };
      m.cn = (m.cn || 0) + 1;
      m.taxable -= noteTaxable(x);
      m.cgst -= num(x.cgst);
      m.sgst -= num(x.sgst);
      m.igst -= num(x.igst);
      m.tax -= num(x.tax);
      m.total -= num(x.total);
      months.set(monthKey(x.date), m);
    }
    const hsn = new Map();
    for (const s of taxed) {
      const g = gstOf(s);
      const lines = s.items.length || 1;
      s.items.forEach((it) => {
        const code = it.hsn || settings.hsnDefault || '8517';
        const h = hsn.get(code) || { qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        // per-line values when saved; otherwise split the bill evenly
        const lt = it.gstTaxable ?? it.taxable ?? g.taxable / lines;
        const share = g.taxable ? lt / g.taxable : 1 / lines;
        h.qty += 1;
        h.taxable += lt;
        h.cgst += g.cgst * share;
        h.sgst += g.sgst * share;
        h.igst += g.igst * share;
        hsn.set(code, h);
      });
      // accessories: one HSN row per code, quantity = pieces
      for (const l of accLines(s)) {
        const code = l.hsn || settings.hsnDefault || '8517';
        const h = hsn.get(code) || { qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        const share = g.taxable ? num(l.taxable) / g.taxable : 0;
        h.qty += lineQty(l);
        h.taxable += num(l.taxable);
        h.cgst += g.cgst * share;
        h.sgst += g.sgst * share;
        h.igst += g.igst * share;
        hsn.set(code, h);
      }
    }
    for (const x of notes) {
      for (const l of accLines(x)) {
        const code = l.hsn || settings.hsnDefault || '8517';
        const h = hsn.get(code) || { qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        const share = noteTaxable(x) ? num(l.taxable) / noteTaxable(x) : 0;
        h.qty -= lineQty(l);
        h.taxable -= num(l.taxable);
        h.cgst -= num(x.cgst) * share;
        h.sgst -= num(x.sgst) * share;
        h.igst -= num(x.igst) * share;
        hsn.set(code, h);
      }
      for (const it of x.items) {
        const code = it.hsn || settings.hsnDefault || '8517';
        const h = hsn.get(code) || { qty: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0 };
        const itTaxable = num(it.gstTaxable ?? it.taxable);
        const share = noteTaxable(x) ? itTaxable / noteTaxable(x) : 1 / x.items.length;
        h.qty -= 1;
        h.taxable -= itTaxable;
        h.cgst -= num(x.cgst) * share;
        h.sgst -= num(x.sgst) * share;
        h.igst -= num(x.igst) * share;
        hsn.set(code, h);
      }
    }
    // input GST (ITC) from suppliers' tax invoices, less what debit notes reversed (#28)
    const buys = purchases.filter((p) => p.gstBill && num(p.inputTax) > 0 && inRange(p.date, range.from, range.to)).sort(byDateDesc);
    const debits = returns.filter((x) => x.kind === 'purchase' && num(x.inputTax) > 0 && inRange(x.date, range.from, range.to)).sort(byDateDesc);
    const itcOf = (k) => round2(buys.reduce((t, p) => t + num(p[k]), 0) - debits.reduce((t, x) => t + num(x[k]), 0));
    const itc = { taxable: itcOf('inputTaxable'), tax: itcOf('inputTax'), cgst: itcOf('inputCgst'), sgst: itcOf('inputSgst'), igst: itcOf('inputIgst') };
    return {
      buys,
      debits,
      itc,
      marginTax: round2(taxed.reduce((t, s) => t + num(s.marginTax), 0)),
      marginBills: taxed.filter((s) => s.marginScheme).length,
      taxed,
      untaxedCount: untaxed.length,
      untaxedTotal: round2(untaxed.reduce((t, s) => t + num(s.total), 0) - untaxedBack.reduce((t, x) => t + num(x.total), 0)),
      untaxedReturns: untaxedBack.length,
      taxable: sum('taxable'),
      cgst: sum('cgst'),
      sgst: sum('sgst'),
      igst: sum('igst'),
      tax: sum('tax'),
      b2b: taxed.filter((s) => validGstin(s.customerGstin)).length,
      inv: Object.fromEntries(['taxable', 'cgst', 'sgst', 'igst', 'tax'].map((k) => [k, round2(taxed.reduce((t, s) => t + gstOf(s)[k], 0))])),
      notes,
      cnTax: cn('tax'),
      cnTotal: cn('total'),
      months: [...months.entries()].sort().reverse(),
      hsn: [...hsn.entries()],
    };
  }, [sales, returns, purchases, range, settings.hsnDefault]);

  const pg = usePaged(r.taxed, {
    resetOn: [range],
    sort: [
      (s) => s.date,
      (s) => s.invoiceNo,
      (s) => s.customerName,
      (s) => s.customerGstin || null,
      (s) => gstOf(s).taxable,
      (s) => gstOf(s).cgst,
      (s) => gstOf(s).sgst,
      (s) => gstOf(s).igst,
      (s) => num(s.total),
    ],
  });

  const period = `${range.from ? fmtDate(range.from) : 'Beginning'} to ${range.to ? fmtDate(range.to) : 'Today'}`;

  const registerSpec = () => ({
    settings,
    title: 'GST Sales Register',
    filename: `gst-register-${range.from || 'all'}-${range.to || 'all'}`,
    landscape: true,
    meta: [
      ['Period', period],
      ['GSTIN', settings.gstin || '-'],
    ],
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Invoice', key: 'no' },
      { header: 'Customer', key: 'cust' },
      { header: 'Customer GSTIN', key: 'gstin' },
      { header: 'Type', key: 'type' },
      { header: 'Place of supply', key: 'pos' },
      { header: 'Taxable', key: 'taxable', money: true },
      { header: 'CGST', key: 'cgst', money: true },
      { header: 'SGST', key: 'sgst', money: true },
      { header: 'IGST', key: 'igst', money: true },
      { header: 'Invoice total', key: 'total', money: true },
    ],
    rows: r.taxed.map((s) => {
      const g = gstOf(s);
      return {
        date: fmtDate(s.date),
        no: s.invoiceNo,
        cust: s.customerName,
        gstin: s.customerGstin || '',
        type: validGstin(s.customerGstin) ? 'B2B' : 'B2C',
        pos: s.placeOfSupply ? `${s.placeOfSupply}-${stateName(s.placeOfSupply)}` : '',
        taxable: g.taxable,
        cgst: g.cgst,
        sgst: g.sgst,
        igst: g.igst,
        total: s.total,
      };
    }),
    // the register lists invoices only, so its total is before credit notes
    foot: { date: 'Total', ...['taxable', 'cgst', 'sgst', 'igst'].reduce((o, k) => ({ ...o, [k]: round2(r.taxed.reduce((t, s) => t + gstOf(s)[k], 0)) }), {}), total: r.taxed.reduce((t, s) => t + num(s.total), 0) },
  });

  const notesSpec = () => ({
    settings,
    title: 'Credit Notes (Sales Returns)',
    filename: `gst-credit-notes-${range.from || 'all'}-${range.to || 'all'}`,
    landscape: true,
    meta: [
      ['Period', period],
      ['GSTIN', settings.gstin || '-'],
    ],
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Note no.', key: 'no' },
      { header: 'Against invoice', key: 'inv' },
      { header: 'Invoice date', key: 'invDate' },
      { header: 'Customer', key: 'cust' },
      { header: 'Customer GSTIN', key: 'gstin' },
      { header: 'Type', key: 'type' },
      { header: 'Taxable', key: 'taxable', money: true },
      { header: 'CGST', key: 'cgst', money: true },
      { header: 'SGST', key: 'sgst', money: true },
      { header: 'IGST', key: 'igst', money: true },
      { header: 'Note value', key: 'total', money: true },
    ],
    rows: r.notes.map((x) => ({
      date: fmtDate(x.date),
      no: x.returnNo,
      inv: x.billNo,
      invDate: fmtDate(x.billDate),
      cust: x.partyName,
      gstin: x.customerGstin || '',
      type: validGstin(x.customerGstin) ? 'CDNR (B2B)' : 'CDNUR (B2C)',
      taxable: noteTaxable(x),
      cgst: x.cgst,
      sgst: x.sgst,
      igst: x.igst,
      total: x.total,
    })),
    foot: {
      date: 'Total',
      ...['taxable', 'cgst', 'sgst', 'igst'].reduce((o, k) => ({ ...o, [k]: round2(r.notes.reduce((t, x) => t + (k === 'taxable' ? noteTaxable(x) : num(x[k])), 0)) }), {}),
      total: r.cnTotal,
    },
  });

  const itcSpec = () => ({
    settings,
    title: 'Input GST (Purchase Register)',
    filename: `gst-input-${range.from || 'all'}-${range.to || 'all'}`,
    landscape: true,
    meta: [
      ['Period', period],
      ['GSTIN', settings.gstin || '-'],
    ],
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Purchase / note', key: 'no' },
      { header: 'Supplier bill no.', key: 'bill' },
      { header: 'Supplier', key: 'party' },
      { header: 'Supplier GSTIN', key: 'gstin' },
      { header: 'Taxable', key: 'taxable', money: true },
      { header: 'CGST', key: 'cgst', money: true },
      { header: 'SGST', key: 'sgst', money: true },
      { header: 'IGST', key: 'igst', money: true },
      { header: 'Total', key: 'total', money: true },
    ],
    rows: [
      ...r.buys.map((p) => ({ date: fmtDate(p.date), no: p.purchaseNo, bill: p.supplierBillNo || '', party: p.partyName, gstin: p.supplierGstin || '', taxable: num(p.inputTaxable), cgst: num(p.inputCgst), sgst: num(p.inputSgst), igst: num(p.inputIgst), total: num(p.total) })),
      ...r.debits.map((x) => ({ date: fmtDate(x.date), no: `${x.returnNo} (debit note)`, bill: x.billNo || '', party: x.partyName, gstin: purchases.find((p) => p.id === x.billId)?.supplierGstin || '', taxable: -num(x.inputTaxable), cgst: -num(x.inputCgst), sgst: -num(x.inputSgst), igst: -num(x.inputIgst), total: -num(x.total) })),
    ],
    foot: { date: 'Net input GST', taxable: r.itc.taxable, cgst: r.itc.cgst, sgst: r.itc.sgst, igst: r.itc.igst },
  });

  const hsnSpec = () => ({
    settings,
    title: 'HSN Summary',
    filename: `gst-hsn-${range.from || 'all'}-${range.to || 'all'}`,
    meta: [['Period', period]],
    columns: [
      { header: 'HSN', key: 'hsn' },
      { header: 'Qty', key: 'qty' },
      { header: 'Taxable', key: 'taxable', money: true },
      { header: 'CGST', key: 'cgst', money: true },
      { header: 'SGST', key: 'sgst', money: true },
      { header: 'IGST', key: 'igst', money: true },
    ],
    rows: r.hsn.map(([code, h]) => ({ hsn: code, qty: h.qty, taxable: round2(h.taxable), cgst: round2(h.cgst), sgst: round2(h.sgst), igst: round2(h.igst) })),
  });

  if (!settings.gstEnabled && !r.taxed.length) {
    return (
      <div className="page">
        <PageHeader title="GST Report" subtitle="Tax invoices for your GST return" />
        <div className="card">
          <Empty icon={Landmark} title="GST is turned off">
            Turn it on in Settings → Billing. Once it is on, GST is charged on every bill - cash, UPI, card, bank or cheque.
          </Empty>
          <div style={{ textAlign: 'center', paddingBottom: 24 }}>
            <Link className="btn btn-primary" to="/settings?tab=billing"><SettingsIcon size={16} /> GST settings</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        title="GST Report"
        subtitle={`${period} · GST on every bill`}
        actions={<ExportButtons build={registerSpec} />}
      />
      <div className="stack">
        <div className="card" style={{ padding: 12 }}>
          <DateRange value={range} onChange={setRange} />
        </div>

        <div className="kpis">
          {r.itc.tax !== 0 ? (
            <>
              <Kpi
                inverse
                icon={Landmark}
                label={r.tax - r.itc.tax >= 0 ? 'Net GST to pay' : 'Input credit left over'}
                value={money(Math.abs(round2(r.tax - r.itc.tax)))}
                sub={`Output ${money(r.tax)} − input ${money(r.itc.tax)}`}
              />
              <Kpi icon={Landmark} label={r.notes.length ? 'Output GST (after credit notes)' : 'Output GST'} value={money(r.tax)} sub={r.igst ? `CGST ${money(r.cgst)} · SGST ${money(r.sgst)} · IGST ${money(r.igst)}` : `CGST ${money(r.cgst)} · SGST ${money(r.sgst)}`} />
              <Kpi icon={Receipt} label="Input GST (ITC)" value={money(r.itc.tax)} sub={`${r.buys.length} purchase(s)${r.debits.length ? ` − ${r.debits.length} debit note(s)` : ''}`} />
            </>
          ) : (
            <Kpi inverse icon={Landmark} label={r.notes.length ? 'Net GST payable' : 'GST payable'} value={money(r.tax)} sub={r.igst ? `CGST ${money(r.cgst)} · SGST ${money(r.sgst)} · IGST ${money(r.igst)}` : `CGST ${money(r.cgst)} · SGST ${money(r.sgst)}`} />
          )}
          <Kpi icon={Receipt} label={r.notes.length ? 'Net taxable value' : 'Taxable value'} value={money(r.taxable)} sub={`${r.taxed.length} invoice(s) with GST · ${r.b2b} B2B${r.marginBills ? ` · ${r.marginBills} margin scheme (GST ${money(r.marginTax)})` : ''}`} />
          <Kpi icon={Banknote} label="Bills without GST" value={money(r.untaxedTotal)} sub={`${r.untaxedCount} bill(s)${r.untaxedReturns ? ` − ${r.untaxedReturns} return(s)` : ''} · no GST charged`} />
          {r.notes.length > 0 && <Kpi icon={Undo2} label="Credit notes" value={money(r.cnTax)} sub={`GST reversed on ${r.notes.length} sales return(s)`} />}
        </div>

        <div className="grid grid-2">
          <section className="card card-lg">
            <div className="card-head"><h2>Month-wise</h2></div>
            {r.months.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Month</th><th className="num">Invoices</th><th className="num">Credit notes</th><th className="num">Net taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th></tr></thead>
                  <tbody>
                    {r.months.map(([k, m]) => (
                      <tr key={k}>
                        <td className="cell-main">{fmtMonth(k)}</td>
                        <td className="num">{m.n}</td>
                        <td className="num">{m.cn || '—'}</td>
                        <td className="num">{money(m.taxable)}</td>
                        <td className="num">{money(m.cgst)}</td>
                        <td className="num">{money(m.sgst)}</td>
                        <td className="num">{money(m.igst)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small" style={{ margin: 0 }}>No tax invoices in this period.</p>
            )}
          </section>
          <section className="card card-lg">
            <div className="card-head">
              <h2>HSN summary</h2>
              <div className="row" style={{ gap: 8 }}><ExportButtons build={hsnSpec} small /></div>
            </div>
            {r.hsn.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>HSN</th><th className="num">Qty</th><th className="num">Taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th></tr></thead>
                  <tbody>
                    {r.hsn.map(([code, h]) => (
                      <tr key={code}>
                        <td className="cell-main mono">{code}</td>
                        <td className="num">{h.qty}</td>
                        <td className="num">{money(h.taxable)}</td>
                        <td className="num">{money(h.cgst)}</td>
                        <td className="num">{money(h.sgst)}</td>
                        <td className="num">{money(h.igst)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="muted small" style={{ margin: 0 }}>No tax invoices in this period.</p>
            )}
          </section>
        </div>

        {r.notes.length > 0 && (
          <section className="card card-lg">
            <div className="card-head">
              <h2>Credit notes (sales returns)</h2>
              <div className="row" style={{ gap: 8 }}><ExportButtons build={notesSpec} small /></div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th><th>Note</th><th>Against</th><th>Customer</th>
                    <th className="num">Taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th><th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {r.notes.map((x) => (
                    <tr key={x.id} className="clickable" onClick={() => navigate(`/returns/${x.id}`)}>
                      <td className="tnum">{fmtDate(x.date)}</td>
                      <td className="cell-main">{x.returnNo}</td>
                      <td>{x.billNo}<div className="cell-sub">{fmtDate(x.billDate)}</div></td>
                      <td>{x.partyName}<div className="cell-sub mono">{x.customerGstin || 'B2C'}</div></td>
                      <td className="num">− {money(x.taxable)}</td>
                      <td className="num">− {money(x.cgst)}</td>
                      <td className="num">− {money(x.sgst)}</td>
                      <td className="num">− {money(x.igst)}</td>
                      <td className="num cell-main">− {money(x.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="card card-lg">
          <div className="card-head"><h2>Tax invoices</h2></div>
          {r.taxed.length ? (
            <>
              <div className="table-wrap">
                <table className="table" {...pg.tableProps}>
                  <thead>
                    <tr>
                      <th>Date</th><th>Invoice</th><th>Customer</th><th>GSTIN</th>
                      <th className="num">Taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th><th className="num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pg.rows.map((s) => {
                      const g = gstOf(s);
                      return (
                        <tr key={s.id} className="clickable" onClick={() => navigate(`/sales/${s.id}`)}>
                          <td className="tnum">{fmtDate(s.date)}</td>
                          <td className="cell-main">{s.invoiceNo}</td>
                          <td>{s.customerName}<div className="cell-sub">{s.mode}</div></td>
                          <td className="mono small">{s.customerGstin || <span className="muted">B2C</span>}</td>
                          <td className="num">{money(g.taxable)}</td>
                          <td className="num">{money(g.cgst)}</td>
                          <td className="num">{money(g.sgst)}</td>
                          <td className="num">{money(g.igst)}</td>
                          <td className="num cell-main">{money(s.total)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={4}>Total</td>
                      <td className="num">{money(r.inv.taxable)}</td>
                      <td className="num">{money(r.inv.cgst)}</td>
                      <td className="num">{money(r.inv.sgst)}</td>
                      <td className="num">{money(r.inv.igst)}</td>
                      <td className="num">{money(r.taxed.reduce((t, s) => t + num(s.total), 0))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <Pager {...pg.pager} />
            </>
          ) : (
            <Empty icon={Receipt} title="No tax invoices in this period" />
          )}
        </section>

        {(r.buys.length > 0 || r.debits.length > 0) && (
          <section className="card card-lg">
            <div className="card-head">
              <h2>Input GST (purchases with a GST bill)</h2>
              <div className="row" style={{ gap: 8 }}><ExportButtons build={itcSpec} small /></div>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th><th>Purchase</th><th>Supplier</th><th>GSTIN</th>
                    <th className="num">Taxable</th><th className="num">CGST</th><th className="num">SGST</th><th className="num">IGST</th><th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {r.buys.map((p) => (
                    <tr key={p.id} className="clickable" onClick={() => navigate(`/purchases/${p.id}`)}>
                      <td className="tnum">{fmtDate(p.date)}</td>
                      <td className="cell-main">{p.purchaseNo}{p.supplierBillNo && <div className="cell-sub">Bill {p.supplierBillNo}</div>}</td>
                      <td>{p.partyName}</td>
                      <td className="mono small">{p.supplierGstin}</td>
                      <td className="num">{money(p.inputTaxable)}</td>
                      <td className="num">{money(p.inputCgst)}</td>
                      <td className="num">{money(p.inputSgst)}</td>
                      <td className="num">{money(p.inputIgst)}</td>
                      <td className="num">{money(p.total)}</td>
                    </tr>
                  ))}
                  {r.debits.map((x) => (
                    <tr key={x.id} className="clickable" onClick={() => navigate(`/returns/${x.id}`)}>
                      <td className="tnum">{fmtDate(x.date)}</td>
                      <td className="cell-main">{x.returnNo}<div className="cell-sub">Debit note · {x.billNo}</div></td>
                      <td>{x.partyName}</td>
                      <td className="mono small">{purchases.find((p) => p.id === x.billId)?.supplierGstin || ''}</td>
                      <td className="num">− {money(x.inputTaxable)}</td>
                      <td className="num">− {money(x.inputCgst)}</td>
                      <td className="num">− {money(x.inputSgst)}</td>
                      <td className="num">− {money(x.inputIgst)}</td>
                      <td className="num">− {money(x.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4}>Net input GST</td>
                    <td className="num">{money(r.itc.taxable)}</td>
                    <td className="num">{money(r.itc.cgst)}</td>
                    <td className="num">{money(r.itc.sgst)}</td>
                    <td className="num">{money(r.itc.igst)}</td>
                    <td className="num">{money(r.itc.tax)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="xs muted" style={{ margin: '10px 0 0' }}>Net GST to pay = output GST − input GST. The GST portal sets IGST, CGST and SGST off in its own order, so check the final figure there.</p>
          </section>
        )}
      </div>
    </div>
  );
}
