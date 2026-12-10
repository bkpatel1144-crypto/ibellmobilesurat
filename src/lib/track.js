// MobileShopBill: cookie consent, this device's identity, sessions, app events and blocking.
// Shared with the marketing site (same origin): consent is stored once in localStorage + a cookie.
//
//   devices/{deviceId}__{uid}  → one record per person per browser/phone (security: always kept)
//   events/{auto}              → sign-ins, pages opened, install, location… (pages only with analytics consent)
//   blockedDevices/{deviceId}  → written by the super admin; this device is then locked out
//   blockedUsers/{uid}         → written by the super admin; the account is locked out (also enforced by the rules)
import { doc, getDoc, setDoc, addDoc, collection, onSnapshot, serverTimestamp, increment, Timestamp, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { memberKey } from './saas';

const EVENT_KEEP_DAYS = 180;
const KEY_CONSENT = 'msb.consent';
const KEY_DEVICE = 'msb.device';

/* ------------------------------------------------------------------ cookies & consent */

export function setCookie(name, value, days = 365) {
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${days * 86400}; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  } catch {
    /* ignore */
  }
}

/** { analytics: bool, at } once the person chose; null while they have not. */
export function getConsent() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY_CONSENT) || 'null');
    return v && typeof v.analytics === 'boolean' ? v : null;
  } catch {
    return null;
  }
}

export function saveConsent(analytics) {
  const v = { analytics: Boolean(analytics), at: new Date().toISOString(), v: 1 };
  try {
    localStorage.setItem(KEY_CONSENT, JSON.stringify(v));
  } catch {
    /* private mode */
  }
  setCookie('msb_consent', analytics ? 'all' : 'necessary');
  window.dispatchEvent(new CustomEvent('msb-consent', { detail: v }));
  return v;
}

const analyticsOk = () => Boolean(getConsent()?.analytics);

/* ------------------------------------------------------------------ this device */

export function deviceId() {
  let id = '';
  try {
    id = localStorage.getItem(KEY_DEVICE) || '';
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`).replace(/[^a-zA-Z0-9-]/g, '');
      localStorage.setItem(KEY_DEVICE, id);
    }
  } catch {
    id = id || 'no-storage';
  }
  setCookie('msb_did', id); // strictly necessary: security (device blocking)
  return id;
}

export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;

/** Browser, OS, phone / tablet / computer, screen, language and time zone. */
export async function deviceInfo() {
  const ua = navigator.userAgent || '';
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? (/iPad/.test(ua) || /Macintosh/.test(ua) ? 'iPadOS' : 'iOS') : /Windows/i.test(ua) ? 'Windows' : /CrOS/i.test(ua) ? 'ChromeOS' : /Mac OS X/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'Other';
  const browser = /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /Edg\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /CriOS|Chrome/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : 'Other';
  const short = Math.min(screen.width, screen.height);
  const type = /iPad|Tablet/i.test(ua) || os === 'iPadOS' || (os === 'Android' && !/Mobile/i.test(ua)) ? 'tablet' : /Mobi|iPhone|Android/i.test(ua) || short < 500 ? 'phone' : 'computer';
  let model = '';
  let osVersion = '';
  try {
    const hi = await navigator.userAgentData?.getHighEntropyValues?.(['model', 'platformVersion']);
    model = hi?.model || '';
    osVersion = hi?.platformVersion || '';
  } catch {
    /* not offered by this browser */
  }
  if (!model) model = (ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\))/) || [])[1] || (os === 'iOS' ? 'iPhone' : os === 'iPadOS' ? 'iPad' : '');
  if (model === 'K') model = '';
  // Windows reports an internal number: 13+ is Windows 11, below that Windows 10
  if (os === 'Windows' && osVersion) osVersion = Number(osVersion.split('.')[0]) >= 13 ? '11' : '10';
  if (os === 'Windows' && !osVersion) osVersion = /Windows NT 10/.test(ua) ? '10/11' : '';
  return {
    os,
    osVersion: osVersion || (ua.match(/(?:Android|OS) ([\d._]+)/) || [])[1]?.replace(/_/g, '.') || '',
    browser,
    browserVersion: (ua.match(/(?:Chrome|CriOS|Firefox|FxiOS|Version|Edg|SamsungBrowser|OPR)\/([\d]+)/) || [])[1] || '',
    type,
    model,
    screen: `${screen.width}×${screen.height}`,
    lang: navigator.language || '',
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
    standalone: isStandalone(),
    ua: ua.slice(0, 300),
  };
}

const devDoc = (uid) => doc(db, 'devices', `${deviceId()}__${uid}`);

/* ------------------------------------------------------------------ sessions & events */

let currentUser = null;
let currentShop = null;

/** Once per app open: this person on this device (kept for security, whatever the consent). */
export async function startSession(user) {
  currentUser = user;
  const did = deviceId();
  const info = await deviceInfo();
  const ref = devDoc(user.uid);
  let fresh = false;
  try {
    fresh = !(await getDoc(ref)).exists();
  } catch {
    fresh = false;
  }
  await setDoc(
    ref,
    {
      deviceId: did,
      uid: user.uid,
      key: memberKey(user),
      name: user.displayName || '',
      email: user.email || '',
      phone: user.phoneNumber || '',
      ...info,
      consent: getConsent()?.analytics ? 'all' : getConsent() ? 'necessary' : 'not asked',
      lastSeenAt: serverTimestamp(),
      sessions: increment(1),
      ...(fresh ? { firstSeenAt: serverTimestamp() } : {}),
    },
    { merge: true },
  ).catch(() => {});
  track('session_start', { fresh }, true);
  // the cookie choice is usually made before sign-in: record it once per choice
  const c = getConsent();
  try {
    if (c && localStorage.getItem('msb.consent.logged') !== c.at) {
      localStorage.setItem('msb.consent.logged', c.at);
      track('consent', { analytics: c.analytics }, true);
    }
  } catch {
    /* private mode */
  }
}

/** The shop this person is working in, on their device record and in later events. */
export function linkShop(user, shopId, shopName = '') {
  currentShop = shopId;
  setDoc(devDoc(user.uid), { shopId, shopName }, { merge: true }).catch(() => {});
}

/**
 * Records one app event for the super admin. Security events (sign-in, blocking, install,
 * location, consent) are always kept; everything else only with analytics consent.
 */
export function track(type, data = {}, essential = false) {
  if (!currentUser || (!essential && !analyticsOk())) return;
  const clean = {};
  for (const [k, v] of Object.entries(data || {})) {
    if (v === undefined) continue;
    clean[k] = typeof v === 'string' ? v.slice(0, 300) : v;
  }
  addDoc(collection(db, 'events'), {
    type,
    uid: currentUser.uid,
    key: memberKey(currentUser),
    shopId: currentShop || '',
    deviceId: deviceId(),
    path: location.pathname.slice(0, 200),
    data: clean,
    at: serverTimestamp(),
    expireAt: Timestamp.fromMillis(Date.now() + EVENT_KEEP_DAYS * 86400000),
  }).catch(() => {});
}

// Pages opened are gathered and sent as one record every 2 minutes (and when the app is hidden),
// so a busy shop does not write a record for every click.
let pageBuf = [];
let lastPath = '';
export function pageView(path) {
  if (!analyticsOk() || path === lastPath) return;
  lastPath = path;
  pageBuf.push({ p: path.slice(0, 120), t: Date.now() });
  if (pageBuf.length >= 40) flushPages();
}
export function flushPages() {
  if (!pageBuf.length) return;
  const pages = pageBuf;
  pageBuf = [];
  track('pages', { pages, count: pages.length });
}
if (typeof window !== 'undefined') {
  setInterval(flushPages, 120000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushPages());
}

/* ------------------------------------------------------------------ location */

/** Asks the browser for the location (the person sees the browser's own permission prompt). */
export function askLocation(user, shopId) {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve({ ok: false, reason: 'unsupported' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const loc = {
          lat: Math.round(pos.coords.latitude * 10000) / 10000,
          lng: Math.round(pos.coords.longitude * 10000) / 10000,
          accuracy: Math.round(pos.coords.accuracy || 0),
          at: Timestamp.now(),
        };
        await setDoc(devDoc(user.uid), { location: loc, locationStatus: 'granted' }, { merge: true }).catch(() => {});
        if (shopId) updateDoc(doc(db, 'shops', shopId), { location: loc }).catch(() => {}); // owners only - staff are skipped by the rules
        track('location', { status: 'granted', accuracy: loc.accuracy }, true);
        resolve({ ok: true, loc });
      },
      (err) => {
        const status = err.code === 1 ? 'denied' : 'unavailable';
        setDoc(devDoc(user.uid), { locationStatus: status }, { merge: true }).catch(() => {});
        track('location', { status }, true);
        resolve({ ok: false, reason: status });
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 },
    );
  });
}

/* ------------------------------------------------------------------ blocking */

/** Watches whether this device or this account has been blocked by the super admin. */
export function watchBlocks(user, onChange) {
  const state = { device: null, user: null };
  const emit = () => onChange(state.device || state.user ? { ...state } : null);
  const u1 = onSnapshot(
    doc(db, 'blockedDevices', deviceId()),
    (s) => {
      state.device = s.exists() ? { kind: 'device', ...s.data() } : null;
      emit();
    },
    () => {},
  );
  const u2 = onSnapshot(
    doc(db, 'blockedUsers', user.uid),
    (s) => {
      state.user = s.exists() ? { kind: 'account', ...s.data() } : null;
      emit();
    },
    () => {},
  );
  return () => {
    u1();
    u2();
  };
}
