import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { round2, num } from '../lib/format';
import { sha256 } from '../lib/files';
import { savePasskeyHash, deleteAudit, logActivity } from '../lib/db';
import { accountList } from '../lib/ledger';
import { isExpired } from '../lib/audit';
import { useAuth } from './AuthContext';
import { makeCan } from '../lib/access';
import { memberKey } from '../lib/saas';
import { WA_DEFAULTS } from '../lib/share';
import { accessoryStock, accLines, cleanSerial, lineQty } from '../lib/accessories';
import { shopDoc, shopCol } from '../lib/tenant';

/**
 * Private (hidden) cash bills are OFF in MobileShopBill: every bill counts in Sales, stock, payables,
 * cash, reports and GST, for everyone who can see the shop. Hiding turnover from the books (and GST)
 * is a legal risk for shops and for us as the provider, and it could not be made truly private in
 * the browser anyway. Bills saved as private earlier (CS-…) simply show like any other bill.
 */
export const PRIVATE_SALES = false;

const COLLECTIONS = ['parties', 'devices', 'purchases', 'sales', 'returns', 'repairs', 'payments', 'expenses', 'banks', 'audits', 'team', 'accessories', 'stockAdjustments'];

export const DEFAULT_SETTINGS = {
  shopName: 'My Mobile Shop', // each shop sets its own name in Settings
  tagline: 'Mobile Sales & Service',
  address: '',
  phone: '',
  email: '',
  gstin: '',
  logo: '',
  invoicePrefix: 'INV-',
  cashInvoicePrefix: 'CS-',
  purchasePrefix: 'PUR-',
  saleReturnPrefix: 'CN-', // credit note (sales return)
  cashReturnPrefix: 'CR-', // private sales returns
  purchaseReturnPrefix: 'DN-', // debit note (purchase return)
  defaultTax: 0,
  gstEnabled: false,
  gstRate: 18,
  gstOn: 'all', // GST is charged on every bill (tax depends on the sale, not on how the customer pays)
  gstInclusive: true, // selling price already includes GST
  hsnDefault: '8517',
  staffPerms: { deleteRecords: false, viewProfit: false, reports: false, banks: true, editSettings: false }, // see lib/team.js
  defaultWarranty: '',
  invoiceTerms:
    '1. Goods once sold will not be taken back.\n2. Warranty as per manufacturer / shop policy.\n3. Used devices are sold in as-is condition after inspection by the customer.',
  invoiceFooter: 'Thank you for shopping with us!',
  cashOpening: 0,
  snPrefix: 'G-',
  snNext: 1,
  labelWidth: 50,
  labelHeight: 25,
  labelShowBattery: true,
  labelShowWarranty: true,
  labelTitlePt: 9,
  labelCodePt: 8,
  labelInfoPt: 10,
  autoPrintLabels: false,
  ...WA_DEFAULTS, // WhatsApp message wording
};

const DataContext = createContext(null);

const emptyRaw = () => Object.fromEntries(COLLECTIONS.map((c) => [c, []]));

export function DataProvider({ children }) {
  const [raw, setRaw] = useState(emptyRaw);
  const [loaded, setLoaded] = useState(() => new Set());
  const [settingsDoc, setSettingsDoc] = useState(null);
  const [secure, setSecure] = useState(undefined);
  const [error, setError] = useState(null);
  const [unlocked, setUnlocked] = useState(false); // memory only: a reload locks again

  // live listeners for every collection
  useEffect(() => {
    const onErr = (e) => setError(e);
    const markLoaded = (name) => setLoaded((prev) => (prev.has(name) ? prev : new Set(prev).add(name)));
    const unsubs = COLLECTIONS.map((name) =>
      onSnapshot(
        shopCol(name),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setRaw((prev) => ({ ...prev, [name]: rows }));
          markLoaded(name);
        },
        (e) => {
          // a part of the shop this person may not open (per-person access): treat it as empty
          if (e?.code === 'permission-denied' && name !== 'team') {
            setRaw((prev) => ({ ...prev, [name]: [] }));
            markLoaded(name);
          } else onErr(e);
        },
      ),
    );
    unsubs.push(
      onSnapshot(shopDoc('settings', 'shop'), (s) => setSettingsDoc(s.exists() ? s.data() : {}), onErr),
      onSnapshot(shopDoc('settings', 'secure'), (s) => setSecure(s.exists() ? s.data() : {}), onErr),
    );
    return () => unsubs.forEach((u) => u());
  }, []);

  const settings = useMemo(() => ({ ...DEFAULT_SETTINGS, ...(settingsDoc || {}) }), [settingsDoc]);

  // Stock audits are kept 15 days: expired ones vanish at once and are deleted from Firestore
  // by whichever signed-in device sees them first (checked again every hour while open).
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 3600000);
    return () => clearInterval(t);
  }, []);
  const purging = useRef(new Set());
  useEffect(() => {
    const now = Date.now();
    for (const a of raw.audits) {
      if (isExpired(a, now) && !purging.current.has(a.id)) {
        purging.current.add(a.id);
        deleteAudit(a.id).catch(() => purging.current.delete(a.id));
      }
    }
  }, [raw.audits, clock]);

  const showAll = !PRIVATE_SALES || unlocked; // true = nothing is hidden
  const base = useMemo(() => (showAll ? raw : applyPrivacy(raw)), [raw, showAll]);
  const data = useMemo(() => {
    const d = withSettlement(base);
    return { ...d, accStock: accessoryStock(d), audits: raw.audits.filter((a) => !isExpired(a, clock)) };
  }, [base, raw.audits, clock]);
  // "what if": the bills as they would stand with extra payments (payment preview)
  const settleWith = useCallback((extra) => withSettlement({ ...base, payments: [...base.payments, ...extra] }), [base]);

  const accounts = useMemo(() => accountList(data.banks, settings), [data.banks, settings]);
  // true accessory stock (private sales included) - every save checks against this
  const rawAccStock = useMemo(() => (showAll ? data.accStock : accessoryStock(raw)), [showAll, data.accStock, raw]);

  const hasPasskey = Boolean(secure?.passkeyHash);

  const unlock = useCallback(
    async (pass) => {
      const hash = await sha256(`ibell:${pass}`);
      if (hash !== secure?.passkeyHash) return false;
      setUnlocked(true);
      return true;
    },
    [secure],
  );

  const setPasskey = useCallback(async (pass) => {
    await savePasskeyHash(await sha256(`ibell:${pass}`));
    setUnlocked(true);
  }, []);

  // ---- who am I: role + permissions (also enforced by firestore.rules)
  const { user } = useAuth();
  const myEmail = memberKey(user); // e-mail, or mobile number for OTP sign-ins
  const meDoc = raw.team.find((m) => m.id === myEmail);
  const teamLoaded = loaded.has('team');
  // the shop's owner is put on the team at sign-up (lib/saas.js createShop)
  const role = meDoc?.role || 'staff';
  const access = meDoc?.access;
  // can('sales.add'), can('payments.delete') … - owners can do everything (see lib/access.js).
  // Nothing is allowed until this person's own team record has loaded, so someone with limited
  // access never sees the full menu for a moment (the database enforces the same either way).
  const meKnown = teamLoaded && Boolean(meDoc);
  const can = useMemo(
    () => (meKnown ? makeCan({ role, access, staffPerms: settings.staffPerms }) : () => false),
    [meKnown, role, access, settings.staffPerms],
  );

  // one "signed in" entry per browser session
  useEffect(() => {
    if (!user || !teamLoaded) return;
    const key = `ibell-login-${user.uid}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* storage blocked - log anyway */
    }
    logActivity({ action: 'login', entity: 'session', note: navigator.userAgent.includes('Mobile') ? 'Phone' : 'Computer' });
  }, [user, teamLoaded]);

  const value = {
    ...data,
    raw,
    rawAccStock,
    settleWith,
    settings,
    accounts,
    me: { email: myEmail, name: meDoc?.name || user?.displayName || myEmail.split('@')[0], role, isOwner: role === 'owner', custom: role !== 'owner' && Array.isArray(access), preset: meDoc?.preset || '', known: meKnown },
    can,
    ready: loaded.size === COLLECTIONS.length && settingsDoc !== null,
    error,
    privacy: {
      enabled: PRIVATE_SALES, // false: no private bills, no passkey, no hidden view
      unlocked: showAll,
      hasPasskey,
      passkeyLoaded: secure !== undefined,
      unlock,
      lock: () => setUnlocked(false),
      setPasskey,
    },
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);

/** "paid" on purchases and "received" on sales always come from the linked payments,
 *  so a payment recorded later (Payments page) settles the bill automatically.
 *  Returns (credit / debit notes) and their refunds settle the bill too:
 *    due = total − returned − (received − refunded) */
function withSettlement(d) {
  const paid = new Map();
  const refunded = new Map();
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + num(v));
  for (const p of d.payments) {
    if (p.refId && (p.refType === 'purchase' || p.refType === 'sale')) add(paid, p.refId, p.amount);
    else if (p.billId && (p.refType === 'saleReturn' || p.refType === 'purchaseReturn')) add(refunded, p.billId, p.amount);
  }
  const returned = new Map();
  const returnCount = new Map();
  for (const x of d.returns) {
    add(returned, x.billId, x.total);
    add(returnCount, x.billId, (x.items?.length || 0) + accLines(x).reduce((s, l) => s + lineQty(l), 0)); // phones + accessory pieces
  }
  const extra = (id) => ({ returned: round2(returned.get(id) || 0), refunded: round2(refunded.get(id) || 0), returnedCount: returnCount.get(id) || 0 });

  const purchases = d.purchases.map((p) => {
    const x = extra(p.id);
    const direct = paid.get(p.id) || 0;
    const pd = round2(Math.min(direct, Math.max(num(p.total), 0)));
    return { ...p, ...x, paid: pd, overpaid: round2(Math.max(0, direct - pd)), due: round2(num(p.total) - x.returned - pd + x.refunded) };
  });
  const sales = d.sales.map((s) => {
    const x = extra(s.id);
    const rc = round2(paid.get(s.id) || 0);
    return { ...s, ...x, received: rc, due: round2(num(s.total) - x.returned - rc + x.refunded) };
  });

  // Return credit: a bill that was paid and then had phones returned (not all refunded) leaves the
  // party in credit. As with Tally (Agst Ref), Zoho ("apply credits") and ERPNext (allocate credit note),
  // that credit settles the same party's other open bills, oldest first; only what is left stays on
  // the returned bill as "refund owed" / "supplier owes you".
  //   source bill: creditUsed (moved to other bills) · target bill: credit (return credit adjusted)
  const applyCredit = (bills) => {
    const byParty = new Map();
    for (const b of bills) if (b.partyId) byParty.set(b.partyId, [...(byParty.get(b.partyId) || []), b]);
    for (const list of byParty.values()) {
      const order = list.sort((a, b) => (a.date || '').localeCompare(b.date || '') || tsOf(a) - tsOf(b));
      const sources = order.filter((b) => b.due < -0.004);
      if (!sources.length) continue;
      for (const t of order) {
        for (const s of sources) {
          if (t.due <= 0.004) break;
          if (s.due >= -0.004) continue;
          const adj = round2(Math.min(-s.due, t.due));
          s.due = round2(s.due + adj);
          s.creditUsed = round2((s.creditUsed || 0) + adj);
          t.due = round2(t.due - adj);
          t.credit = round2((t.credit || 0) + adj);
        }
      }
    }
  };
  applyCredit(purchases);
  applyCredit(sales);

  // Advances: money paid / received "on account" (no bill chosen) settles the party's oldest open
  // bills first - after any opening balance it must clear - like Tally's "advance adjusted".
  // Paid out → purchases; received → sales. What is left stays as the party's advance.
  const pool = new Map(); // `${partyId}|out` / `${partyId}|in` → amount still free
  for (const p of d.payments) {
    if (!p.partyId || (p.refType && p.refType !== 'manual') || (p.direction !== 'in' && p.direction !== 'out')) continue;
    add(pool, `${p.partyId}|${p.direction}`, p.amount);
  }
  for (const p of purchases) if (p.overpaid > 0) add(pool, `${p.partyId}|out`, p.overpaid); // paid more than the bill
  for (const party of d.parties) {
    const ob = num(party.openingBalance); // > 0 they owed us · < 0 we owed them
    if (ob < 0) add(pool, `${party.id}|out`, ob); // our payments clear the old debt first
    if (ob > 0) add(pool, `${party.id}|in`, -ob); // their payments clear their old debt first
  }
  const settle = (bills, dir) => {
    const order = [...bills].sort((a, b) => (a.date || '').localeCompare(b.date || '') || tsOf(a) - tsOf(b));
    for (const b of order) {
      const key = `${b.partyId}|${dir}`;
      const free = pool.get(key) || 0;
      if (!b.partyId || free <= 0.004 || b.due <= 0.004) continue;
      const adj = round2(Math.min(free, b.due));
      pool.set(key, free - adj);
      b.advance = adj;
      b.due = round2(b.due - adj);
    }
  };
  settle(purchases, 'out');
  settle(sales, 'in');
  const advances = new Map(); // partyId → { out: paid to them, not yet used · in: received, not yet used }
  for (const [key, v] of pool) {
    if (v <= 0.004) continue;
    const [id, dir] = key.split('|');
    advances.set(id, { out: 0, in: 0, ...advances.get(id), [dir]: round2(v) });
  }
  return { ...d, purchases, sales, advances };
}

const tsOf = (x) => (x.createdAt?.toMillis ? x.createdAt.toMillis() : 0);

/**
 * Private (cash) sales: while locked, every trace of a privately sold device disappears -
 * the sale, its payment, the device, its repairs, and its line in the purchase it came from.
 */
function applyPrivacy(raw) {
  const hiddenDevices = new Set(raw.devices.filter((d) => d.hidden).map((d) => d.id));
  const hiddenPurchases = new Set();
  const hiddenShare = new Map(); // purchaseId → amount of hidden device / accessory lines
  const purchases = [];
  const { accCut, accessories } = hideAccessories(raw);

  for (const p of raw.purchases) {
    const items = p.items || [];
    const visible = items.filter((i) => !hiddenDevices.has(i.deviceId));
    const cut = accCut.get(p.id); // accessory pieces that were sold privately come off this purchase
    if (visible.length === items.length && !cut) {
      purchases.push(p);
      continue;
    }
    const acc = cut ? cut.lines : accLines(p);
    if (visible.length === 0 && acc.length === 0) {
      hiddenPurchases.add(p.id);
      continue;
    }
    const hiddenAmt = round2(items.filter((i) => hiddenDevices.has(i.deviceId)).reduce((s, i) => s + num(i.price), 0) + (cut?.amount || 0));
    const total = round2(num(p.total) - hiddenAmt);
    hiddenShare.set(p.id, hiddenAmt);
    purchases.push({ ...p, items: visible, accessories: acc, subtotal: round2(num(p.subtotal) - hiddenAmt), total, paid: Math.min(num(p.paid), total) });
  }

  const hiddenRepairs = new Set(raw.repairs.filter((r) => hiddenDevices.has(r.deviceId) || r.hidden).map((r) => r.id));

  // Payments made against a partly hidden purchase shrink by the hidden share,
  // otherwise the supplier would look over-paid by exactly the hidden device's price.
  const payments = [];
  for (const p of raw.payments) {
    if (p.hidden) continue;
    if (p.refType === 'purchase' && hiddenPurchases.has(p.refId)) continue;
    if (p.refType === 'repair' && hiddenRepairs.has(p.refId)) continue;
    const share = p.refType === 'purchase' ? hiddenShare.get(p.refId) : 0;
    if (share > 0) {
      const cut = Math.min(share, num(p.amount));
      hiddenShare.set(p.refId, share - cut);
      if (num(p.amount) - cut > 0.004) payments.push({ ...p, amount: round2(num(p.amount) - cut) });
      continue;
    }
    payments.push(p);
  }

  // A fully hidden purchase would leave a hole in the purchase numbers (PUR-0002, PUR-0003 with no
  // PUR-0001). While locked, each later number moves down by the hidden purchases before it, so the
  // series reads without gaps. Gaps from purchases that were really deleted are left as they are.
  const showNo = gaplessNumbers(raw.purchases.filter((p) => hiddenPurchases.has(p.id)).map((p) => p.purchaseNo));
  const purchaseNo = new Map(purchases.map((p) => [p.id, showNo(p.purchaseNo)]));

  return {
    ...raw,
    accessories,
    devices: raw.devices
      .filter((d) => !d.hidden)
      .map((d) => (purchaseNo.has(d.purchaseId) ? { ...d, purchaseNo: purchaseNo.get(d.purchaseId) } : d)),
    sales: raw.sales.filter((s) => !s.hidden),
    returns: raw.returns
      .filter((x) => !x.hidden)
      .map((x) => (x.kind === 'purchase' && purchaseNo.has(x.billId) ? { ...x, billNo: purchaseNo.get(x.billId) } : x)),
    purchases: purchases.map((p) => ({ ...p, purchaseNo: purchaseNo.get(p.id) })),
    repairs: raw.repairs.filter((r) => !hiddenRepairs.has(r.id)),
    payments: payments.map((p) => (p.refType === 'purchase' && purchaseNo.has(p.refId) ? { ...p, refNo: purchaseNo.get(p.refId) } : p)),
  };
}

/**
 * Accessories sold on private bills (net of private returns) vanish while locked the same way a
 * privately sold phone does: the pieces come off the purchases they were bought on (the serial's
 * own purchase; for counted items the newest purchases first), then off the opening stock.
 * Returns accCut: Map(purchaseId → { lines, amount removed }) and the accessories list with the
 * opening stock reduced where needed.
 */
function hideAccessories(raw) {
  const qty = new Map(); // accessoryId → pieces sold privately
  const serials = new Map(); // SERIAL → count (sold − returned) on private bills
  const take = (doc, sign) => {
    for (const l of accLines(doc)) {
      qty.set(l.accessoryId, (qty.get(l.accessoryId) || 0) + sign * lineQty(l));
      for (const s of l.serials || []) serials.set(cleanSerial(s), (serials.get(cleanSerial(s)) || 0) + sign);
    }
  };
  for (const s of raw.sales) if (s.hidden) take(s, 1);
  for (const x of raw.returns) if (x.hidden && x.kind === 'sale') take(x, -1);
  const accCut = new Map();
  if (![...qty.values()].some((v) => v > 0)) return { accCut, accessories: raw.accessories };

  // working copy of every purchase accessory line, oldest purchase first (old stock goes first,
  // so a purchase just entered always shows what was entered)
  const work = new Map();
  const order = [...raw.purchases].filter((p) => accLines(p).length).sort((a, b) => (a.date || '').localeCompare(b.date || '') || tsOf(a) - tsOf(b));
  for (const p of order) work.set(p.id, { lines: accLines(p).map((l) => ({ ...l, serials: [...(l.serials || [])] })), amount: 0 });
  const cutLine = (pid, l, n, serial) => {
    const w = work.get(pid);
    const rate = num(l.rate);
    l.qty = lineQty(l) - n;
    l.amount = round2(num(l.amount) - rate * n);
    if (serial) l.serials = l.serials.filter((s) => cleanSerial(s) !== serial);
    w.amount = round2(w.amount + rate * n);
    w.touched = true;
  };
  const openingCut = new Map(); // accessoryId → { qty, serials:Set }

  for (const [accId, n0] of qty) {
    let n = n0;
    if (n <= 0) continue;
    // serials first: off the very purchase line that brought them in
    for (const [k, c] of serials) {
      if (c <= 0 || n <= 0) continue;
      let done = false;
      for (const p of order) {
        const l = work.get(p.id).lines.find((x) => x.accessoryId === accId && x.serials.some((s) => cleanSerial(s) === k));
        if (l) { cutLine(p.id, l, 1, k); done = true; break; }
      }
      if (!done) {
        const o = openingCut.get(accId) || { qty: 0, serials: new Set() };
        const a = raw.accessories.find((x) => x.id === accId);
        if (!(a?.openingSerials || []).some((s) => cleanSerial(s) === k)) continue; // not this item's serial
        o.qty += 1;
        o.serials.add(k);
        openingCut.set(accId, o);
      }
      serials.set(k, 0);
      n -= 1;
    }
    // counted pieces: the opening stock first, then the oldest purchases
    const acc = raw.accessories.find((x) => x.id === accId);
    if (n > 0 && acc?.track !== 'serial') {
      const o = openingCut.get(accId) || { qty: 0, serials: new Set() };
      const k = Math.min(n, Math.max(0, Math.round(num(acc?.openingQty)) - o.qty));
      if (k > 0) {
        o.qty += k;
        openingCut.set(accId, o);
        n -= k;
      }
    }
    for (const p of order) {
      if (n <= 0) break;
      for (const l of work.get(p.id).lines) {
        if (n <= 0) break;
        if (l.accessoryId !== accId || l.serials.length) continue;
        const k = Math.min(n, lineQty(l));
        if (k > 0) { cutLine(p.id, l, k); n -= k; }
      }
    }
  }
  for (const [pid, w] of work) if (w.touched) accCut.set(pid, { lines: w.lines.filter((l) => lineQty(l) > 0), amount: w.amount });
  const accessories = raw.accessories.map((a) => {
    const o = openingCut.get(a.id);
    if (!o) return a;
    return {
      ...a,
      openingQty: Math.max(0, Math.round(num(a.openingQty)) - o.qty),
      openingSerials: (a.openingSerials || []).filter((s) => !o.serials.has(cleanSerial(s))),
    };
  });
  return { accCut, accessories };
}

/** Returns a function that renumbers e.g. PUR-0005 → PUR-0004 when one hidden number sits below it. */
function gaplessNumbers(hiddenNos) {
  const split = (no) => {
    const m = /^(.*?)(\d+)$/.exec(no || '');
    return m ? { prefix: m[1], n: Number(m[2]), width: m[2].length } : null;
  };
  const hidden = {};
  for (const no of hiddenNos) {
    const s = split(no);
    if (s) (hidden[s.prefix] ||= []).push(s.n);
  }
  return (no) => {
    const s = split(no);
    if (!s || !hidden[s.prefix]) return no;
    const below = hidden[s.prefix].filter((n) => n < s.n).length;
    return below ? `${s.prefix}${String(s.n - below).padStart(s.width, '0')}` : no;
  };
}
