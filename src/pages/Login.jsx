import { useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { Phone, KeyRound, ArrowLeft, ShieldCheck } from 'lucide-react';
import { auth, authSameOrigin } from '../firebase';
import { normalizePhone } from '../lib/saas';

const MESSAGES = {
  'auth/invalid-phone-number': 'Enter a valid 10-digit mobile number.',
  'auth/invalid-verification-code': 'Wrong OTP. Check the SMS and try again.',
  'auth/code-expired': 'This OTP has expired. Send a new one.',
  'auth/too-many-requests': 'Too many attempts. Try again in a few minutes.',
  'auth/network-request-failed': 'No internet connection.',
  'auth/popup-blocked': 'The Google window was blocked. Allow pop-ups for this site and try again.',
  'auth/unauthorized-domain': 'This website is not yet allowed for Google sign-in.',
  'auth/operation-not-allowed': 'This sign-in method is not switched on yet.',
  'auth/user-disabled': 'This account is disabled.',
};
const QUIET = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/redirect-cancelled-by-user']);

// iPhone / iPad and the installed app handle pop-ups badly: go to Google in the same tab instead.
// Only when sign-in runs on this site's own domain (see firebase.js), where the redirect is reliable.
const preferRedirect = () =>
  authSameOrigin &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true ||
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

const human = (err) => MESSAGES[err?.code] || err?.message || 'Something went wrong. Try again.';

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/**
 * Sign in or sign up - the same step: Google, or mobile number + OTP.
 * A new person is asked for their shop details right after (CreateShop).
 */
export default function Login() {
  const [mode, setMode] = useState('start'); // start · otp
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const confirmation = useRef(null);
  const verifier = useRef(null);
  const emulator = import.meta.env.VITE_USE_EMULATOR === 'true';

  // back from Google after a redirect sign-in: show any error (success is picked up by AuthContext)
  useEffect(() => {
    if (!auth || !authSameOrigin) return;
    getRedirectResult(auth).catch((err) => {
      if (!QUIET.has(err?.code)) setError(human(err));
    });
  }, []);

  useEffect(
    () => () => {
      verifier.current?.clear?.();
      verifier.current = null;
    },
    [],
  );

  const google = async () => {
    setError('');
    setBusy('google');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      if (preferRedirect()) {
        await signInWithRedirect(auth, provider); // leaves the page
        return;
      }
      try {
        await signInWithPopup(auth, provider);
      } catch (err) {
        if (err?.code === 'auth/popup-blocked' && authSameOrigin) {
          await signInWithRedirect(auth, provider);
          return;
        }
        throw err;
      }
    } catch (err) {
      if (!QUIET.has(err?.code)) setError(human(err));
    } finally {
      setBusy('');
    }
  };

  const sendOtp = async (e) => {
    e.preventDefault();
    setError('');
    const number = normalizePhone(phone);
    if (!/^\+91\d{10}$/.test(number)) return setError('Enter a valid 10-digit mobile number.');
    setBusy('otp');
    try {
      if (!verifier.current) verifier.current = new RecaptchaVerifier(auth, 'recaptcha-box', { size: 'invisible' });
      confirmation.current = await signInWithPhoneNumber(auth, number, verifier.current);
      setMode('otp');
      setCode('');
    } catch (err) {
      verifier.current?.clear?.();
      verifier.current = null;
      setError(human(err));
    } finally {
      setBusy('');
    }
  };

  const verify = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit OTP.');
    setBusy('verify');
    try {
      await confirmation.current.confirm(code.trim());
    } catch (err) {
      setError(human(err));
      setBusy('');
    }
  };

  // local testing only: e-mail + password accounts made in the emulator
  const emailLogin = async (e) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy('email');
    try {
      await signInWithEmailAndPassword(auth, String(f.get('email')), String(f.get('password')));
    } catch (err) {
      setError(human(err));
      setBusy('');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card glass--large page">
        <img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="MobileShopBill" className="auth-brand" width="280" height="70" />
        <p className="muted" style={{ textAlign: 'center', margin: '0 0 24px' }}>
          {mode === 'otp' ? `Enter the OTP sent to ${normalizePhone(phone)}` : 'Sign in or create your shop'}
        </p>

        {mode === 'start' && (
          <div className="stack">
            <button type="button" className="btn btn-google" onClick={google} disabled={Boolean(busy)}>
              <GoogleMark /> {busy === 'google' ? 'Opening Google…' : 'Continue with Google'}
            </button>
            <div className="auth-or"><span>or</span></div>
            <form className="stack" onSubmit={sendOtp}>
              <label className="field">
                <span>Mobile number</span>
                <div className="input-group">
                  <Phone size={16} />
                  <span className="muted small" style={{ position: 'absolute', left: 36, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>+91</span>
                  <input className="input" style={{ paddingLeft: 66 }} inputMode="numeric" autoComplete="tel-national" maxLength={14} placeholder="98765 43210" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d\s+]/g, ''))} aria-label="Mobile number" />
                </div>
              </label>
              <button className="btn btn-primary" disabled={Boolean(busy)}>{busy === 'otp' ? 'Sending OTP…' : 'Send OTP'}</button>
            </form>
          </div>
        )}

        {mode === 'otp' && (
          <form className="stack" onSubmit={verify}>
            <label className="field">
              <span>OTP</span>
              <div className="input-group">
                <KeyRound size={16} />
                <input className="input mono" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus aria-label="OTP" />
              </div>
            </label>
            <button className="btn btn-primary" disabled={Boolean(busy)}>{busy === 'verify' ? 'Checking…' : 'Verify & continue'}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setMode('start'); setError(''); }}>
              <ArrowLeft size={14} /> Change number
            </button>
          </form>
        )}

        {error && <div className="form-error" role="alert" style={{ marginTop: 12 }}>{error}</div>}
        <div id="recaptcha-box" />

        {emulator && mode === 'start' && (
          <form className="stack" onSubmit={emailLogin} style={{ marginTop: 20 }}>
            <div className="auth-or"><span>test login (emulator only)</span></div>
            <input className="input" name="email" type="email" placeholder="E-mail" aria-label="Test e-mail" />
            <input className="input" name="password" type="password" placeholder="Password" aria-label="Test password" />
            <button className="btn btn-sm" disabled={Boolean(busy)}>Test sign in</button>
          </form>
        )}

        <div className="auth-secure"><ShieldCheck size={15} aria-hidden="true" /> Your data is fully secure: encrypted and private to your shop</div>

        <p className="xs muted" style={{ textAlign: 'center', margin: '14px 0 0', lineHeight: 1.5 }}>
          By continuing you agree to the <a href="/terms">Terms</a> and <a href="/privacy">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
