// Per-person access. An owner sets, for each staff member, which parts of the app they may
// view, add to, edit or delete from. Stored on team/{key}.access as a list like
// ['sales.view', 'sales.add', 'payments.view'] (+ team/{key}.preset for the label).
// firestore.rules checks the same list, so hiding a button is never the only protection.
//
// Staff without an `access` list ("standard staff") keep the older shop-wide switches
// (settings/shop.staffPerms): see legacyCan below - nothing changes for them.

export const ACTIONS = [
  { key: 'view', label: 'View' },
  { key: 'add', label: 'Add' },
  { key: 'edit', label: 'Edit' },
  { key: 'delete', label: 'Delete' },
];

export const MODULES = [
  { key: 'sales', label: 'Sales bills', desc: 'Sale bills, invoices and their payments.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'purchases', label: 'Purchases', desc: 'Purchase bills from suppliers and used-phone buying.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'returns', label: 'Returns', desc: 'Sales returns (credit notes) and returns to suppliers (debit notes).', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'stock', label: 'Phone stock', desc: 'Phones in stock, labels and the IMEI timeline. New stock comes in through Purchases.', actions: ['view', 'edit', 'delete'] },
  { key: 'accessories', label: 'Accessories', desc: 'Accessory items and stock adjustments.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'repairs', label: 'Repairs', desc: 'Send phones to repair, mark them repaired, repair costs.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'audit', label: 'Stock audit', desc: 'Count the shelf by scanning.', actions: ['view', 'add', 'delete'] },
  { key: 'parties', label: 'Parties', desc: 'Customers and suppliers, their ledgers and balances.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'payments', label: 'Payments', desc: 'Money received and paid, and transfers between accounts.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'expenses', label: 'Expenses', desc: 'Shop expenses like rent, salary and bills.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'banks', label: 'Bank & cash', desc: 'Bank accounts, balances and statements.', actions: ['view', 'add', 'edit', 'delete'] },
  { key: 'reports', label: 'Reports', desc: 'Analysis and GST report.', actions: ['view'] },
  { key: 'profit', label: 'Profit & cost', desc: 'Purchase cost, margins, profit and stock value.', actions: ['view'] },
  { key: 'activity', label: 'Activity log', desc: 'Who did what, and when.', actions: ['view'] },
  { key: 'settings', label: 'Shop settings', desc: 'Shop details, billing, GST and sticker settings.', actions: ['edit'] },
];

const ALL = MODULES.flatMap((m) => m.actions.map((a) => `${m.key}.${a}`));
const viewOnly = (keys) => keys.map((k) => `${k}.view`);

export const PRESETS = [
  {
    key: 'manager',
    label: 'Manager',
    desc: 'Everything except shop settings and the team.',
    access: ALL.filter((k) => k !== 'settings.edit'),
  },
  {
    key: 'counter',
    label: 'Counter sales',
    desc: 'Make sale bills and sales returns, take payments, add customers. No delete, no profit.',
    access: ['sales.view', 'sales.add', 'returns.view', 'returns.add', 'stock.view', 'accessories.view', 'repairs.view', 'parties.view', 'parties.add', 'payments.view', 'payments.add'],
  },
  {
    key: 'ca',
    label: 'CA – sales & purchases (view only)',
    desc: 'Can only see sale and purchase bills. Cannot change anything.',
    access: viewOnly(['sales', 'purchases']),
  },
  {
    key: 'accountant',
    label: 'Accountant (view everything)',
    desc: 'Can see all books, reports and profit. Cannot change anything.',
    access: ALL.filter((k) => k.endsWith('.view')),
  },
  {
    key: 'payments',
    label: 'Payments only',
    desc: 'Can only add and delete payments (and see the payment list).',
    access: ['payments.view', 'payments.add', 'payments.delete'],
  },
];

export const presetOf = (key) => PRESETS.find((p) => p.key === key) || null;

/** Clean an access list: only known keys, and anything you can add / edit / delete you can also view. */
export function normalizeAccess(list = []) {
  const known = new Set(ALL);
  const out = new Set(list.filter((k) => known.has(k)));
  for (const k of [...out]) {
    const [m, a] = k.split('.');
    if (a !== 'view' && known.has(`${m}.view`)) out.add(`${m}.view`);
  }
  return ALL.filter((k) => out.has(k)); // stable order
}

/** Which preset (if any) matches this exact list. */
export function matchPreset(list = []) {
  const s = normalizeAccess(list).join('|');
  return PRESETS.find((p) => normalizeAccess(p.access).join('|') === s)?.key || 'custom';
}

/** Short words for a list, e.g. "Sales: view, add · Payments: view". */
export function describeAccess(list = []) {
  const set = new Set(list);
  return MODULES.map((m) => {
    const acts = m.actions.filter((a) => set.has(`${m.key}.${a}`));
    return acts.length ? `${m.label}: ${acts.join(', ')}` : '';
  }).filter(Boolean);
}

// Old permission names still used by a few screens → new keys.
const ALIAS = { viewProfit: 'profit.view', banks: 'banks.view', reports: 'reports.view', editSettings: 'settings.edit' };

/**
 * Standard staff (no access list): the shop-wide switches, exactly as before.
 * Everyone could view and add / edit business records; delete needs deleteRecords;
 * reports, activity, banks / payments, profit and settings have their own switch.
 */
export function legacyCan(staffPerms, key) {
  const p = staffPerms || {};
  const [m, a] = key.split('.');
  if (m === 'profit') return Boolean(p.viewProfit);
  if (m === 'reports' || m === 'activity') return Boolean(p.reports);
  if (m === 'settings') return Boolean(p.editSettings);
  if (m === 'banks') return Boolean(p.banks) && (a !== 'delete' || Boolean(p.deleteRecords));
  if (m === 'payments' && a === 'view') return Boolean(p.banks); // the Payments page sat behind "Banks & payments"
  if (a === 'delete') return Boolean(p.deleteRecords);
  return true;
}

/**
 * The one permission check used by the app.
 * key: 'sales.add', 'payments.delete' … (or an old name such as 'viewProfit').
 */
export function makeCan({ role, access, staffPerms }) {
  if (role === 'owner') return () => true;
  const custom = Array.isArray(access) ? new Set(access) : null;
  return (key) => {
    const k = ALIAS[key] || key;
    if (!k.includes('.')) return false;
    return custom ? custom.has(k) : legacyCan(staffPerms, k);
  };
}
