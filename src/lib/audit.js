import { cleanImei, deviceName } from './format';

const DAY = 86400000;

export const normCode = (v) => cleanImei(v).toLowerCase();

const matches = (e, code) => e.imei === code || (e.imei2 && e.imei2 === code) || (e.sn && e.sn.toLowerCase() === code);

export const isExpired = (a, now = Date.now()) => Boolean(a.expireAt?.toMillis) && a.expireAt.toMillis() <= now;

export const daysLeft = (a, now = Date.now()) =>
  a.expireAt?.toMillis ? Math.max(0, Math.ceil((a.expireAt.toMillis() - now) / DAY)) : null;

/** The expected device a scanned code belongs to, if any. */
export const findExpected = (audit, code) => audit.expected.find((e) => matches(e, normCode(code)));

/**
 * Splits an audit into found / missing / sold-during / extra.
 * devices    - what this user may see (private sales hidden while locked)
 * rawDevices - every device, used only for the status of expected phones
 */
export function auditResult(audit, devices, rawDevices = devices) {
  if (audit.status === 'completed' && audit.result) return audit.result;

  const foundIds = new Map(); // deviceId → scan
  const extras = [];
  const extraCodes = new Set();
  // accessories (#38): serial-tracked pieces are scanned like phones, others are counted by hand
  const accExp = audit.accExpected || [];
  const serialOwner = new Map();
  for (const a of accExp) for (const sr of a.serials || []) serialOwner.set(normCode(sr), a.id);
  const accScanned = new Map(); // accessory id → Set of scanned serials
  for (const s of audit.scans || []) {
    const code = normCode(s.code);
    const e = audit.expected.find((x) => matches(x, code));
    if (e) {
      if (!foundIds.has(e.deviceId)) foundIds.set(e.deviceId, s);
      continue;
    }
    if (serialOwner.has(code)) {
      const set = accScanned.get(serialOwner.get(code)) || new Set();
      set.add(code);
      accScanned.set(serialOwner.get(code), set);
      continue;
    }
    if (extraCodes.has(code)) continue;
    extraCodes.add(code);
    const hit = devices.find((x) => x.imei === code || x.imei2 === code || (x.sn && x.sn.toLowerCase() === code));
    // every bill is in the books now, so a phone sold on an old private bill shows as sold (#30)
    const d = hit || null;
    extras.push({
      code: s.code,
      at: s.at,
      by: s.by || '',
      kind: !d ? 'unknown' : d.status === 'sold' ? 'sold' : d.status === 'in_repair' ? 'in_repair' : d.status === 'returned' ? 'returned' : 'new',
      name: d ? deviceName(d) : '',
      sn: d?.sn || '',
      ref: d?.status === 'sold' ? d.saleNo || '' : d?.status === 'returned' ? d.returnNo || '' : '',
    });
  }

  const status = new Map(rawDevices.map((d) => [d.id, d]));
  const found = [];
  const missing = [];
  const soldDuring = [];
  for (const e of audit.expected) {
    const s = foundIds.get(e.deviceId);
    if (s) {
      found.push({ ...e, at: s.at, by: s.by || '', manual: Boolean(s.manual) });
      continue;
    }
    const d = status.get(e.deviceId);
    if (!d) missing.push({ ...e, note: 'Deleted from stock' });
    else if (d.status !== 'in_stock') {
      soldDuring.push({ ...e, status: d.status, ref: d.status === 'sold' ? d.saleNo || '' : '' });
    } else missing.push(e);
  }
  const accessories = accExp.map((a) => {
    const scanned = accScanned.get(a.id) || new Set();
    const typed = audit.accCounts?.[a.id];
    const counted = a.track === 'serial' ? scanned.size : typed === undefined || typed === null ? null : Number(typed);
    return {
      id: a.id,
      name: a.name,
      code: a.code || '',
      track: a.track,
      expected: a.qty,
      counted,
      diff: counted === null ? null : counted - a.qty,
      missingSerials: a.track === 'serial' ? (a.serials || []).filter((sr) => !scanned.has(normCode(sr))) : [],
    };
  });
  return { found, missing, soldDuring, extras, accessories };
}

/** The accessory snapshot an audit starts from: every accessory with its stock and in-stock serials. */
export function accessorySnapshot(accessories, accStock) {
  return accessories
    .map((a) => {
      const st = accStock?.get(a.id);
      const serials = a.track === 'serial' && st ? [...st.serials.entries()].filter(([, v]) => v.count > 0).map(([k]) => k) : [];
      return { id: a.id, name: a.name, code: a.code || '', track: a.track === 'serial' ? 'serial' : 'qty', qty: Math.max(0, st?.qty || 0), serials };
    })
    .filter((a) => a.qty > 0);
}

export const EXTRA_LABEL = {
  sold: 'Already sold',
  in_repair: 'Marked at repair',
  returned: 'Returned to supplier',
  new: 'Bought after audit started',
  unknown: 'Not in system',
};
