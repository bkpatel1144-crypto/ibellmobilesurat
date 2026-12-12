import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, ShoppingCart, EyeOff } from 'lucide-react';
import { useData } from '../context/DataContext';
import { PageHeader } from '../components/Layout';
import { Empty, Segmented, useConfirm } from '../components/ui';
import { DocRowActions } from '../components/DocActions';
import { saleMessage } from '../lib/share';
import { useToast } from '../context/ToastContext';
import { deleteSale } from '../lib/db';
import { DateRange, ExportButtons, PRESETS, defaultRange } from '../components/Filters';
import Pager from '../components/Pager';
import { usePaged } from '../lib/usePaged';
import { money, num, fmtDate, inRange, byDateDesc, round2 } from '../lib/format';
import { settledByReturn } from '../lib/returns';
import { accMatches, billItemsText, billItemNames, billUnits, lineQty, accLines } from '../lib/accessories';

export default function Sales() {
  const data = useData();
  const { sales, settings, privacy, can } = data;
  const canDelete = can('sales.delete');
  const toast = useToast();
  const [confirmDialog, confirm] = useConfirm();
  const showProfit = can('viewProfit');
  const navigate = useNavigate();
  const [range, setRange] = useState(defaultRange);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');

  // what came back on credit notes, per bill: the list shows each bill net of its returns
  const back = useMemo(() => {
    const m = new Map();
    for (const r of data.returns) {
      if (r.kind !== 'sale') continue;
      const b = m.get(r.billId) || { total: 0, profit: 0 };
      b.total += num(r.total);
      b.profit += num(r.profit);
      m.set(r.billId, b);
    }
    return m;
  }, [data.returns]);
  const netTotal = (x) => round2(num(x.total) - (back.get(x.id)?.total || 0));
  const netProfit = (x) => round2(num(x.profit) - (back.get(x.id)?.profit || 0));

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return sales
      .filter((x) => inRange(x.date, range.from, range.to))
      .filter((x) => {
        const due = round2(num(x.due));
        if (status === 'due') return due > 0;
        if (status === 'paid') return due <= 0;
        if (status === 'private') return privacy.enabled && x.hidden;
        if (status === 'returned') return x.returnedCount > 0;
        return true;
      })
      .filter(
        (x) =>
          !s ||
          x.invoiceNo.toLowerCase().includes(s) ||
          (x.customerName || '').toLowerCase().includes(s) ||
          (x.customerPhone || '').includes(s) ||
          x.items.some((i) => i.imei.includes(s) || `${i.brand} ${i.model}`.toLowerCase().includes(s)) ||
          accMatches(x, s),
      )
      .sort(byDateDesc);
  }, [sales, range, q, status, privacy.enabled]);

  // totals net of returns; money still to come in and refunds still owed are kept apart (never netted)
  const tot = rows.reduce(
    (a, x) => ({
      gross: a.gross + num(x.total),
      total: a.total + netTotal(x),
      received: a.received + num(x.received) + num(x.advance) + num(x.credit),
      due: a.due + Math.max(0, round2(num(x.due))),
      refund: a.refund + Math.max(0, -round2(num(x.due))),
      returned: a.returned + num(x.returned),
      profit: a.profit + netProfit(x),
      devices: a.devices + billUnits(x),
    }),
    { gross: 0, total: 0, received: 0, profit: 0, devices: 0, due: 0, refund: 0, returned: 0 },
  );

  const pg = usePaged(rows, {
    resetOn: [range, q, status],
    sort: [
      (x) => x.date,
      (x) => x.invoiceNo,
      (x) => x.customerName,
      (x) => billItemsText(x),
      (x) => netTotal(x),
      ...(showProfit ? [(x) => netProfit(x)] : []),
      (x) => round2(num(x.due)),
    ],
  });

  const exportSpec = () => ({
    settings,
    title: 'Sales Register',
    filename: `sales-${range.from || 'all'}-${range.to || 'all'}`,
    meta: [['Period', `${fmtDate(range.from) || 'Start'} to ${fmtDate(range.to) || 'Today'}`]],
    landscape: true,
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Invoice', key: 'no' },
      { header: 'Customer', key: 'cust' },
      { header: 'Devices', key: 'devices' },
      { header: 'Mode', key: 'mode' },
      { header: 'Bill total', key: 'total', money: true },
      { header: 'Returned', key: 'returned', money: true },
      { header: 'Net', key: 'net', money: true },
      { header: 'Received', key: 'received', money: true },
      { header: 'Due', key: 'due', money: true },
      ...(showProfit ? [{ header: 'Profit', key: 'profit', money: true }] : []),
    ],
    rows: rows.map((x) => ({
      date: fmtDate(x.date),
      no: x.invoiceNo,
      cust: [x.customerName, x.customerPhone].filter(Boolean).join(' · '),
      devices: [...x.items.map((i) => `${i.brand} ${i.model} (${i.imei})`), ...accLines(x).map((l) => `${l.name} x${lineQty(l)}`)].join(', '),
      mode: x.mode,
      total: x.total,
      received: num(x.received) + num(x.advance) + num(x.credit),
      returned: x.returned || '',
      net: netTotal(x),
      due: round2(num(x.due)),
      profit: netProfit(x),
    })),
    foot: { date: 'Total', devices: `${tot.devices} items`, total: tot.gross, net: tot.total, received: tot.received, due: round2(tot.due - tot.refund), returned: tot.returned, profit: tot.profit },
  });

  // standard register: bill-wise + item-wise (every IMEI), as filtered on screen
  const register = async (kind) => {
    const [{ buildRegister }, mod] = await Promise.all([import('../lib/registers'), import('../lib/export')]);
    const reg = buildRegister('sale', rows, { returns: data.returns, devices: data.devices });
    const opts = {
      settings,
      period: `${range.from ? fmtDate(range.from) : 'Start'} to ${range.to ? fmtDate(range.to) : 'Today'}`,
      filter: [status !== 'all' && filters.find((f) => f.value === status)?.label, q.trim() && `"${q.trim()}"`].filter(Boolean).join(' · '),
      showProfit,
      filename: `sales-register-${range.from || 'all'}-${range.to || 'all'}`,
    };
    return kind === 'pdf' ? mod.registerPdf('sale', reg, opts) : mod.registerExcel('sale', reg, opts);
  };

  const remove = async (x) => {
    const ok = await confirm({
      title: `Delete ${x.invoiceNo}?`,
      message: 'The devices go back to stock and the payments for this bill are removed. This cannot be undone.',
      confirmText: 'Delete bill',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteSale(x, data.raw);
      toast(`${x.invoiceNo} deleted, devices back in stock`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const filters = [
    { value: 'all', label: 'All' },
    { value: 'due', label: 'Due' },
    { value: 'paid', label: 'Paid' },
    { value: 'returned', label: 'Returns' },
    ...(privacy.enabled && privacy.unlocked ? [{ value: 'private', label: 'Private' }] : []),
  ];

  return (
    <div className="page">
      <PageHeader
        title="Sales"
        subtitle={`${rows.length} bill(s) · ${tot.devices} item(s) · ${money(tot.total)}${tot.returned ? ` net of ${money(tot.returned)} returns` : ''}`}
        actions={
          can('sales.add') && (
            <Link to="/sales/new" className="btn btn-primary">
              <Plus size={16} /> New Sale
            </Link>
          )
        }
      />
      <section className="card card-lg">
        <div className="toolbar">
          <div className="input-group">
            <Search size={16} />
            <input className="input" placeholder="Search invoice, customer, IMEI…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <DateRange value={range} onChange={setRange} />
          <Segmented label="Payment status" value={status} onChange={setStatus} options={filters} />
          <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
            <ExportButtons build={exportSpec} onPdf={() => register('pdf')} onExcel={() => register('xlsx')} small />
          </div>
        </div>
        {rows.length ? (
          <>
          <div className="table-wrap">
            <table className="table" {...pg.tableProps}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th>Devices</th>
                  <th className="num" title="Bill total less returns">Net total</th>
                  {showProfit && <th className="num">Profit</th>}
                  <th className="num">Status</th>
                  <th className="actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pg.rows.map((x) => {
                  const due = round2(num(x.due));
                  return (
                    <tr key={x.id} className="clickable" onClick={() => navigate(`/sales/${x.id}`)}>
                      <td className="tnum">{fmtDate(x.date)}</td>
                      <td className="cell-main">
                        {x.invoiceNo} {privacy.enabled && x.hidden && <EyeOff size={13} aria-label="Private" />}
                      </td>
                      <td>
                        <div>{x.customerName}</div>
                        <div className="cell-sub">{x.customerPhone}</div>
                      </td>
                      <td className="small">
                        {billItemNames(x).slice(0, 2).join(', ')}
                        {billItemNames(x).length > 2 && <span className="muted"> +{billItemNames(x).length - 2}</span>}
                      </td>
                      <td className="num cell-main">
                        {money(netTotal(x))}
                        {back.has(x.id) && <div className="cell-sub">bill {money(x.total)} − returns {money(back.get(x.id).total)}</div>}
                      </td>
                      {showProfit && <td className="num">{money(netProfit(x))}</td>}
                      <td className="num">
                        <div className="row" style={{ gap: 4, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                          {x.returnedCount > 0 && <span className="chip plain" title={`${money(x.returned)} returned`}>{x.returnedCount >= billUnits(x) ? 'Returned' : `${x.returnedCount} returned`}</span>}
                          {due > 0 ? <span className="chip caution">Due {money(due)}</span> : due < -0.004 ? <span className="chip caution">Refund {money(-due)}</span> : <span className="chip success">{settledByReturn(x) ? 'Settled' : 'Paid'}</span>}
                        </div>
                      </td>
                      <td className="actions">
                        <DocRowActions
                          doc={{
                            title: `Bill ${x.invoiceNo}`,
                            build: async (output) => {
                              const { invoicePdf } = await import('../lib/export');
                              return invoicePdf(x, settings, { action: output === 'save' ? 'download' : output });
                            },
                            message: saleMessage(x, settings),
                            phone: x.customerPhone || data.parties.find((p) => p.id === x.partyId)?.phone,
                          }}
                          onEdit={can('sales.edit') ? () => navigate(`/sales/${x.id}?edit=1`) : null}
                          onDelete={canDelete ? () => remove(x) : null}
                          editLabel={`Edit ${x.invoiceNo}`}
                          deleteLabel={`Delete ${x.invoiceNo}`}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Total</td>
                  <td className="num">{money(tot.total)}</td>
                  {showProfit && <td className="num">{money(tot.profit)}</td>}
                  <td className="num">
                    {money(tot.due)} due
                    {tot.refund > 0.004 && <div className="cell-sub">{money(tot.refund)} refund owed</div>}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          <Pager {...pg.pager} />
          </>
        ) : (
          <Empty
            icon={ShoppingCart}
            title="No sales in this period"
            action={can('sales.add') && <Link to="/sales/new" className="btn btn-primary"><Plus size={16} /> New Sale</Link>}
          />
        )}
      </section>
      {confirmDialog}
    </div>
  );
}
