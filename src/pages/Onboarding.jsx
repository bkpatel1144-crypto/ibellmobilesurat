import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { Store, LogOut, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { Field } from '../components/ui';
import { setShopId } from '../lib/tenant';
import { linkShop, track } from '../lib/track';
import { loadUser, findInvite, createShop, acceptInvite, touchActive, isSuperAdmin, memberKey } from '../lib/saas';

function Shell({ children }) {
  const { logout, user } = useAuth();
  return (
    <div className="auth-page">
      <div className="auth-card glass--large page">
        <img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="MobileShopBill" className="auth-brand" width="280" height="70" />
        {children}
        <div className="row-between" style={{ marginTop: 20 }}>
          <span className="xs muted">{user?.email || user?.phoneNumber}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * After sign-in: find the person's shop (or an invite to one), or let them create a shop.
 * Renders children (the app) only once a shop is chosen and active.
 */
export default function ShopGate({ children, adminLink }) {
  const { user } = useAuth();
  const [state, setState] = useState({ phase: 'loading' });
  const superAdmin = isSuperAdmin(user);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const u = await loadUser(user.uid);
        if (u?.shopId) {
          let shop = null;
          try {
            const s = await getDoc(doc(db, 'shops', u.shopId));
            shop = s.exists() ? s.data() : null;
          } catch {
            shop = null; // no longer on that shop's team
          }
          if (!live) return;
          if (!shop) return setState({ phase: 'lost' });
          if (shop.status === 'suspended') return setState({ phase: 'suspended', shop });
          setShopId(u.shopId);
          touchActive(user, u.shopId);
          linkShop(user, u.shopId, shop.name);
          return setState({ phase: 'ready', shopId: u.shopId });
        }
        const invite = await findInvite(user);
        if (!live) return;
        setState(invite ? { phase: 'invite', invite } : { phase: 'create' });
      } catch (e) {
        if (live) setState({ phase: 'error', message: e.message });
      }
    })();
    return () => {
      live = false;
    };
  }, [user]);

  const enter = (id, how) => {
    setShopId(id);
    touchActive(user, id);
    linkShop(user, id);
    track(how === 'invite' ? 'joined_shop' : 'created_shop', { shopId: id }, true);
    setState({ phase: 'ready', shopId: id });
  };

  if (state.phase === 'ready') return children(state.shopId);

  if (state.phase === 'loading') {
    return (
      <div className="auth-page">
        <div className="skeleton" style={{ width: 64, height: 64, borderRadius: 20 }} />
      </div>
    );
  }

  const admin = superAdmin && adminLink && (
    <a className="btn btn-sm" href={adminLink} style={{ marginTop: 12 }}>
      <ShieldCheck size={14} /> Super admin
    </a>
  );

  if (state.phase === 'suspended') {
    return (
      <Shell>
        <div className="stack" style={{ textAlign: 'center' }}>
          <ShieldAlert size={32} style={{ margin: '0 auto' }} />
          <h2 style={{ fontSize: 18 }}>{state.shop.name} is paused</h2>
          <p className="muted small" style={{ margin: 0 }}>This shop's account is not active right now. Please contact MobileShopBill support.</p>
          {admin}
        </div>
      </Shell>
    );
  }

  if (state.phase === 'invite') {
    return (
      <Invite
        invite={state.invite}
        onJoin={async () => enter(await acceptInvite(user, state.invite), 'invite')}
        onOwn={() => setState({ phase: 'create' })}
        admin={admin}
      />
    );
  }

  if (state.phase === 'error') {
    return (
      <Shell>
        <p className="form-error">{state.message}</p>
        <button type="button" className="btn" onClick={() => window.location.reload()}>Try again</button>
      </Shell>
    );
  }

  return <CreateShop lost={state.phase === 'lost'} onDone={enter} admin={admin} />;
}

function Invite({ invite, onJoin, onOwn, admin }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Shell>
      <div className="stack" style={{ textAlign: 'center' }}>
        <Users size={30} style={{ margin: '0 auto' }} />
        <h2 style={{ fontSize: 18 }}>You're invited to {invite.shopName || 'a shop'}</h2>
        <p className="muted small" style={{ margin: 0 }}>Join as {invite.role === 'owner' ? 'an owner' : 'staff'} to start billing with the team.</p>
        {error && <div className="form-error">{error}</div>}
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onJoin();
            } catch (e) {
              setError(e.message);
              setBusy(false);
            }
          }}
        >
          {busy ? 'Joining…' : `Join ${invite.shopName || 'shop'}`}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onOwn}>No, create my own shop</button>
        {admin}
      </div>
    </Shell>
  );
}

function CreateShop({ lost, onDone, admin }) {
  const { user } = useAuth();
  const [f, setF] = useState({ shopName: '', ownerName: user.displayName || '', phone: user.phoneNumber ? user.phoneNumber.replace('+91', '') : '', city: '', gstin: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.shopName.trim().length < 2) return setError('Enter your shop name.');
    if (!f.ownerName.trim()) return setError('Enter your name.');
    setBusy(true);
    try {
      onDone(await createShop(user, f));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Shell>
      <form className="stack" onSubmit={submit}>
        <div style={{ textAlign: 'center' }}>
          <Store size={28} style={{ margin: '0 auto' }} />
          <h2 style={{ fontSize: 18, marginTop: 6 }}>Create your shop</h2>
          <p className="muted small" style={{ margin: '4px 0 0' }}>
            {lost ? 'You are no longer on your old shop’s team. Create your own shop, or ask the owner to add you again.' : 'Takes 30 seconds. Your data stays fully secure and private to your shop.'}
          </p>
        </div>
        <Field label="Shop name" required>
          <input className="input" value={f.shopName} onChange={set('shopName')} placeholder="e.g. Raj Mobile" autoFocus aria-label="Shop name" />
        </Field>
        <Field label="Your name" required>
          <input className="input" value={f.ownerName} onChange={set('ownerName')} aria-label="Your name" />
        </Field>
        <div className="form-grid">
          <Field label="Mobile">
            <input className="input" inputMode="tel" value={f.phone} onChange={set('phone')} placeholder="98765 43210" aria-label="Shop mobile" />
          </Field>
          <Field label="City">
            <input className="input" value={f.city} onChange={set('city')} placeholder="Surat" aria-label="City" />
          </Field>
        </div>
        <Field label="GSTIN (optional)">
          <input className="input mono" maxLength={15} value={f.gstin} onChange={(e) => setF({ ...f, gstin: e.target.value.toUpperCase() })} aria-label="GSTIN" />
        </Field>
        {error && <div className="form-error" role="alert">{error}</div>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating your shop…' : 'Create shop & start'}</button>
        <p className="xs muted" style={{ margin: 0, textAlign: 'center' }}>Signed in as {memberKey(user)}</p>
        {admin}
      </form>
    </Shell>
  );
}
