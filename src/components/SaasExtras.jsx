// MobileShopBill app extras: cookie consent banner, block screen + session tracking, location ask
// and the "install the app" prompt (PWA).
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Cookie, MapPin, Download, Ban, LogOut, Share, SquarePlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getConsent, saveConsent, startSession, watchBlocks, askLocation, track, pageView, isStandalone, deviceId } from '../lib/track';

const later = (key, days) => {
  try {
    localStorage.setItem(key, String(Date.now() + days * 86400000));
  } catch {
    /* ignore */
  }
};
const waiting = (key) => {
  try {
    return Number(localStorage.getItem(key) || 0) > Date.now();
  } catch {
    return false;
  }
};

/* ------------------------------------------------------------------ cookies */

export function CookieConsent() {
  const [open, setOpen] = useState(() => !getConsent());
  useEffect(() => {
    const on = () => setOpen(!getConsent());
    window.addEventListener('msb-consent', on);
    window.addEventListener('msb-cookie-settings', () => setOpen(true));
    return () => window.removeEventListener('msb-consent', on);
  }, []);
  if (!open) return null;
  const choose = (all) => {
    saveConsent(all);
    track('consent', { analytics: all }, true);
    setOpen(false);
  };
  return (
    <div className="cookie-bar" role="dialog" aria-live="polite" aria-label="Cookie choices">
      <div className="cookie-ic"><Cookie size={20} /></div>
      <div className="cookie-text">
        <b>We use cookies</b>
        <p>
          Necessary cookies keep you signed in and your account safe. With your OK we also record which screens you use, to improve MobileShopBill.{' '}
          <a href="/privacy#cookies">Privacy &amp; cookies</a>
        </p>
      </div>
      <div className="cookie-actions">
        <button type="button" className="btn btn-sm" onClick={() => choose(false)}>Only necessary</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={() => choose(true)}>Accept all</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ session & blocking */

/** Records this session, watches for a block by the super admin, and logs pages opened. */
export function SessionGuard({ children }) {
  const { user, logout } = useAuth();
  const [block, setBlock] = useState(null);
  useEffect(() => {
    startSession(user);
    return watchBlocks(user, (b) => {
      setBlock(b);
      if (b) track('blocked_open', { kind: b.device ? 'device' : 'account' }, true);
    });
  }, [user]);

  if (block) {
    const b = block.device || block.user;
    return (
      <div className="auth-page">
        <div className="auth-card glass--large page" style={{ textAlign: 'center' }}>
          <Ban size={34} style={{ margin: '0 auto 12px', color: 'var(--color-error)' }} />
          <h2 style={{ fontSize: 20 }}>{block.device ? 'This device is blocked' : 'This account is blocked'}</h2>
          <p className="muted small" style={{ margin: '10px 0 0' }}>
            MobileShopBill has blocked {block.device ? 'this phone / computer' : 'your account'}.{b?.note ? ` Reason: ${b.note}.` : ''} Please contact support@mobileshopbill.com.
          </p>
          <p className="xs muted mono" style={{ marginTop: 12 }}>Device ID: {deviceId()}</p>
          <button type="button" className="btn" style={{ marginTop: 16 }} onClick={logout}><LogOut size={14} /> Sign out</button>
        </div>
      </div>
    );
  }
  return children;
}

/** Inside the router: remembers which screens are opened (only with analytics consent). */
export function RouteTracker() {
  const loc = useLocation();
  useEffect(() => {
    pageView(loc.pathname);
  }, [loc.pathname]);
  return null;
}

/* ------------------------------------------------------------------ location */

export function LocationAsk({ shopId, onDone }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const onDone = () => doneRef.current?.();
    let live = true;
    (async () => {
      if (waiting('msb.loc.later') || !navigator.geolocation) return onDone?.();
      let state = 'prompt';
      try {
        state = (await navigator.permissions?.query({ name: 'geolocation' }))?.state || 'prompt';
      } catch {
        /* Safari */
      }
      if (!live) return;
      if (state === 'granted') {
        askLocation(user, shopId); // already allowed: refresh silently
        return onDone?.();
      }
      if (state === 'denied') return onDone?.();
      setTimeout(() => live && setOpen(true), 2500);
    })();
    return () => {
      live = false;
    };
  }, [user, shopId]);

  if (!open) return null;
  const close = () => {
    setOpen(false);
    doneRef.current?.();
  };
  const allow = async () => {
    setBusy(true);
    const r = await askLocation(user, shopId);
    setBusy(false);
    if (r.ok) {
      later('msb.loc.later', 30);
      return close();
    }
    setMsg(r.reason === 'denied' ? 'Location is blocked in your browser settings. You can allow it there later.' : 'Could not get the location right now.');
    later('msb.loc.later', 14);
    setTimeout(close, 2500);
  };
  return (
    <div className="pop-card" role="dialog" aria-label="Allow location">
      <button type="button" className="pop-x" aria-label="Not now" onClick={() => { later('msb.loc.later', 7); close(); }}><X size={16} /></button>
      <div className="pop-ic"><MapPin size={20} /></div>
      <b>Allow location?</b>
      <p>We save your shop’s area to keep your account secure (we can spot sign-ins from unusual places) and to show local help. You can say no.</p>
      {msg && <p className="form-error" style={{ margin: 0 }}>{msg}</p>}
      <div className="pop-actions">
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => { later('msb.loc.later', 7); close(); }}>Not now</button>
        <button type="button" className="btn btn-sm btn-primary" onClick={allow} disabled={busy}>{busy ? 'Asking…' : 'Allow location'}</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ install (PWA) */

const iOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export function InstallPrompt({ ready = true }) {
  const [evt, setEvt] = useState(() => window.__msbInstall || null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setEvt(window.__msbInstall || null);
    const done = () => {
      track('pwa_installed', {}, true);
      setOpen(false);
    };
    window.addEventListener('msb-installable', on);
    window.addEventListener('appinstalled', done);
    return () => {
      window.removeEventListener('msb-installable', on);
      window.removeEventListener('appinstalled', done);
    };
  }, []);

  useEffect(() => {
    if (!ready || isStandalone() || waiting('msb.install.later')) return undefined;
    if (!evt && !iOS()) return undefined;
    const t = setTimeout(() => setOpen(true), 6000);
    return () => clearTimeout(t);
  }, [ready, evt]);

  if (!open) return null;
  const close = (days = 7) => {
    later('msb.install.later', days);
    setOpen(false);
  };
  const install = async () => {
    if (!evt) return;
    evt.prompt();
    const r = await evt.userChoice.catch(() => null);
    track('pwa_prompt', { outcome: r?.outcome || 'unknown' }, true);
    window.__msbInstall = null;
    setEvt(null);
    close(r?.outcome === 'accepted' ? 3650 : 14);
  };
  return (
    <div className="pop-card pop-install" role="dialog" aria-label="Install the app">
      <button type="button" className="pop-x" aria-label="Close" onClick={() => close()}><X size={16} /></button>
      <img src={`${import.meta.env.BASE_URL}brand/icon-192.png`} alt="" width="52" height="52" className="pop-app-ic" />
      <b>Install MobileShopBill</b>
      <p>Open it from your home screen like an app: full screen, faster, and it keeps working on a weak connection.</p>
      {evt ? (
        <div className="pop-actions">
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => close()}>Later</button>
          <button type="button" className="btn btn-sm btn-primary" onClick={install}><Download size={14} /> Install app</button>
        </div>
      ) : (
        <ol className="pop-steps">
          <li>Tap <Share size={14} /> <b>Share</b> in Safari</li>
          <li>Choose <SquarePlus size={14} /> <b>Add to Home Screen</b></li>
        </ol>
      )}
    </div>
  );
}
