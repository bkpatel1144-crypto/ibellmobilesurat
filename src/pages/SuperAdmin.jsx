import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Search, ShieldCheck, LogOut, RefreshCw, Store, Users, Ban, CheckCircle2, Smartphone, Monitor, Tablet, MapPin, Download, Activity as ActivityIcon, LayoutDashboard, UserX, Cookie,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Kpi, Segmented, useConfirm, Modal, Field } from '../components/ui';
import {
  listShops, shopCounts, lastSale, updateShopAdmin, isSuperAdmin, listUsers, listDevices, listEvents, listAllActivity, shopDetail,
  listBlockedDevices, listBlockedUsers, blockDevice, unblockDevice, blockUser, unblockUser,
} from '../lib/saas';
import { fmtDate, money } from '../lib/format';
import { deviceId as myDeviceId } from '../lib/track';

const when = (t) => (t?.toDate ? t.toDate() : t?.seconds ? new Date(t.seconds * 1000) : null);
const ms = (t) => when(t)?.getTime() || 0;
const ago = (t) => {
  const d = when(t);
  if (!d) return '—';
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  const days = Math.floor(m / 1440);
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
const stamp = (t) => (when(t) ? when(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
const mapLink = (loc) => (loc?.lat != null ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}` : '');
const DevIcon = ({ type, size = 14 }) => (type === 'phone' ? <Smartphone size={size} /> : type === 'tablet' ? <Tablet size={size} /> : <Monitor size={size} />);
const devName = (d) => [d.model || '', d.os ? `${d.os}${d.osVersion ? ' ' + d.osVersion.split('.')[0] : ''}` : ''].filter(Boolean).join(' · ') || d.type || 'Device';

function count(list, f) {
  const m = new Map();
  for (const x of list) {
    const k = f(x) || 'Unknown';
    m.set(k, (m.get(k) || 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function Bars({ data, max }) {
  const top = max || Math.max(1, ...data.map((d) => d[1]));
  return (
    <div className="admin-bars">
      {data.map(([k, v]) => (
        <div key={k} className="admin-bar">
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{k}</span>
          <span><i style={{ width: `${Math.max(3, (v / top) * 100)}%` }} /></span>
          <span>{v}</span>
        </div>
      ))}
      {!data.length && <p className="muted small">Nothing yet.</p>}
    </div>
  );
}

/** Asks for a reason, then blocks a device or an account. */
function BlockDialog({ target, onClose, onDone }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  if (!target) return null;
  const go = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onDone(note.trim());
      onClose();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal open onClose={onClose} title={target.title} subtitle={target.sub}>
      <form className="stack" onSubmit={go}>
        <Field label="Reason (shown to them)"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. misuse, unpaid, fraud check" autoFocus /></Field>
        <p className="small muted" style={{ margin: 0 }}>{target.kind === 'device' ? 'Anyone using this phone / computer is locked out at once, whatever account they use.' : 'This person cannot open MobileShopBill on any device. The rules on the server also refuse their data.'}</p>
        <div className="modal-foot" style={{ marginTop: 0 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" disabled={busy}><Ban size={14} /> {busy ? 'Blocking…' : 'Block'}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Super admin: every shop, person, device and event in MobileShopBill, with suspend and block. */
export default function SuperAdmin() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const [confirmDialog, confirm] = useConfirm();
  const [tab, setTab] = useState('overview');
  const [shops, setShops] = useState(null);
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [devices, setDevices] = useState([]);
  const [bDev, setBDev] = useState({});
  const [bUser, setBUser] = useState({});
  const [events, setEvents] = useState(null);
  const [activity, setActivity] = useState(null);
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');
  const [feed, setFeed] = useState('business');
  const [shopFilter, setShopFilter] = useState('');
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [blockTarget, setBlockTarget] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const [s, u, d, bd, bu] = await Promise.all([listShops(), listUsers(), listDevices(), listBlockedDevices(), listBlockedUsers()]);
      setShops(s);
      setUsers(u);
      setDevices(d);
      setBDev(Object.fromEntries(bd.map((x) => [x.id, x])));
      setBUser(Object.fromEntries(bu.map((x) => [x.id, x])));
      for (let i = 0; i < s.length; i += 5) {
        const part = await Promise.all(s.slice(i, i + 5).map(async (x) => [x.id, { ...(await shopCounts(x.id)), lastBill: await lastSale(x.id) }]));
        setStats((p) => ({ ...p, ...Object.fromEntries(part) }));
      }
    } catch (e) {
      setError(e.message);
    }
  }, []);

  const loadFeeds = useCallback(async () => {
    setEvents(null);
    setActivity(null);
    const [ev, ac] = await Promise.all([listEvents(600).catch((e) => (setError(e.message), [])), listAllActivity(600).catch((e) => (setError(e.message), []))]);
    setEvents(ev);
    setActivity(ac);
  }, []);

  useEffect(() => {
    load();
    loadFeeds();
  }, [load, loadFeeds]);

  const shopName = useMemo(() => Object.fromEntries((shops || []).map((s) => [s.id, s.name])), [shops]);
  const userName = useMemo(() => Object.fromEntries(users.map((u) => [u.id, u.name])), [users]);
  const devByUser = useMemo(() => {
    const m = {};
    for (const d of devices) (m[d.uid] ||= []).push(d);
    return m;
  }, [devices]);

  if (!isSuperAdmin(user)) {
    return (
      <div className="auth-page">
        <div className="auth-card glass--large page" style={{ textAlign: 'center' }}>
          <h2>Not allowed</h2>
          <p className="muted">This page is only for MobileShopBill super admins.</p>
          <a className="btn" href="/app/">Back to the app</a>
        </div>
      </div>
    );
  }

  const s = q.trim().toLowerCase();
  const has = (...v) => !s || v.some((x) => String(x || '').toLowerCase().includes(s));
  const day = Date.now() - 86400000;
  const week = Date.now() - 7 * 86400000;

  /* ---------- actions */
  const toggleShop = async (x) => {
    const off = x.status !== 'suspended';
    const ok = await confirm({
      title: `${off ? 'Suspend' : 'Activate'} ${x.name}?`,
      message: off ? 'Everyone in this shop is locked out until you activate it again. Their data is kept.' : 'The shop and its team can sign in and work again.',
      confirmText: off ? 'Suspend shop' : 'Activate shop',
      danger: off,
    });
    if (!ok) return;
    try {
      await updateShopAdmin(x.id, { status: off ? 'suspended' : 'active' });
      setShops((list) => list.map((y) => (y.id === x.id ? { ...y, status: off ? 'suspended' : 'active' } : y)));
      toast(`${x.name} ${off ? 'suspended' : 'activated'}`);
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const askBlockDevice = (d) => {
    if (d.deviceId === myDeviceId()) return toast('This is the device you are using now.', 'error');
    setBlockTarget({
      kind: 'device',
      title: 'Block this device?',
      sub: `${devName(d)} · ${d.browser || ''} · last used by ${d.name || d.key}`,
      run: async (note) => {
        await blockDevice(d.deviceId, { note, label: `${devName(d)} / ${d.key || ''}` });
        setBDev((p) => ({ ...p, [d.deviceId]: { note } }));
        toast('Device blocked');
      },
    });
  };
  const doUnblockDevice = async (id) => {
    await unblockDevice(id);
    setBDev((p) => {
      const n = { ...p };
      delete n[id];
      return n;
    });
    toast('Device unblocked');
  };
  const askBlockUser = (u) => {
    if (isSuperAdmin({ email: u.email, emailVerified: true })) return toast('A super admin cannot be blocked here.', 'error');
    setBlockTarget({
      kind: 'account',
      title: `Block ${u.name || u.email || u.phone}?`,
      sub: [u.email, u.phone, shopName[u.shopId]].filter(Boolean).join(' · '),
      run: async (note) => {
        await blockUser(u.id, { note, label: u.email || u.phone || '' });
        setBUser((p) => ({ ...p, [u.id]: { note } }));
        toast('Account blocked');
      },
    });
  };
  const doUnblockUser = async (uid) => {
    await unblockUser(uid);
    setBUser((p) => {
      const n = { ...p };
      delete n[uid];
      return n;
    });
    toast('Account unblocked');
  };

  const openShop = async (x) => {
    setDetail({ shop: x, loading: true });
    const d = await shopDetail(x.id);
    setDetail({ shop: x, ...d });
  };

  /* ---------- numbers */
  const total = shops?.length || 0;
  const active7 = (shops || []).filter((x) => ms(x.lastActiveAt) >= week).length;
  const new7 = (shops || []).filter((x) => ms(x.createdAt) >= week).length;
  const suspended = (shops || []).filter((x) => x.status === 'suspended').length;
  const devToday = devices.filter((d) => ms(d.lastSeenAt) >= day).length;
  const installed = devices.filter((d) => d.standalone).length;
  const withLoc = devices.filter((d) => d.location).length;
  const signups = (() => {
    const out = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      out.push([d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), (shops || []).filter((x) => when(x.createdAt)?.toISOString().slice(0, 10) === key).length]);
    }
    return out;
  })();

  /* ---------- rows */
  const shopRows = (shops || [])
    .filter((x) => show === 'all' || (show === 'suspended' ? x.status === 'suspended' : show === 'active7' ? ms(x.lastActiveAt) >= week : x.status !== 'suspended'))
    .filter((x) => has(x.name, x.ownerName, x.ownerEmail, x.phone, x.city, x.id));
  const userRows = users
    .filter((u) => show !== 'blocked' || bUser[u.id])
    .filter((u) => has(u.name, u.email, u.phone, shopName[u.shopId], u.id))
    .sort((a, b) => ms(b.lastSeenAt) - ms(a.lastSeenAt));
  const devRows = devices
    .filter((d) => show === 'all' || (show === 'blocked' ? bDev[d.deviceId] : show === 'installed' ? d.standalone : d.type === show))
    .filter((d) => has(d.name, d.key, d.model, d.os, d.browser, d.shopName, shopName[d.shopId], d.deviceId));
  const actRows = (activity || []).filter((a) => (!shopFilter || a.shopId === shopFilter) && has(a.by, a.action, a.entity, a.refNo, a.note, shopName[a.shopId]));
  const evRows = (events || []).filter((e) => (!shopFilter || e.shopId === shopFilter) && has(e.type, e.key, e.path, shopName[e.shopId], e.deviceId));

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'shops', label: `Shops (${total})` },
    { value: 'users', label: `Users (${users.length})` },
    { value: 'devices', label: `Devices (${devices.length})` },
    { value: 'activity', label: 'Activity' },
  ];
  const filters = {
    shops: [{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'active7', label: 'Used this week' }, { value: 'suspended', label: 'Suspended' }],
    users: [{ value: 'all', label: 'All' }, { value: 'blocked', label: 'Blocked' }],
    devices: [{ value: 'all', label: 'All' }, { value: 'phone', label: 'Phones' }, { value: 'tablet', label: 'Tablets' }, { value: 'computer', label: 'Computers' }, { value: 'installed', label: 'App installed' }, { value: 'blocked', label: 'Blocked' }],
  };

  return (
    <div className="admin-page">
      <header className="admin-top">
        <img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="MobileShopBill" height="40" />
        <span className="chip solid"><ShieldCheck size={12} /> Super admin</span>
        <div className="row" style={{ marginLeft: 'auto', gap: 8 }}>
          <span className="small muted hide-sm">{user.email}</span>
          <button type="button" className="btn btn-sm" onClick={() => { setShops(null); setStats({}); load(); loadFeeds(); }}><RefreshCw size={14} /> Refresh</button>
          <a className="btn btn-sm" href="/app/">Open app</a>
          <button type="button" className="btn btn-sm btn-ghost" onClick={logout}><LogOut size={14} /> Sign out</button>
        </div>
      </header>

      <div className="admin-tabs">
        <Segmented label="Section" value={tab} onChange={(v) => { setTab(v); setShow('all'); setQ(''); }} options={tabs} />
      </div>
      {error && <div className="form-error">{error}</div>}

      {tab === 'overview' && (
        <>
          <div className="kpis">
            <Kpi inverse icon={Store} label="Shops" value={total} sub={`${new7} new this week · ${suspended} suspended`} />
            <Kpi icon={Users} label="People" value={users.length} sub={`${active7} shops active this week`} />
            <Kpi icon={LayoutDashboard} label="Devices" value={devices.length} sub={`${devToday} used today`} />
            <Kpi icon={Download} label="App installed" value={installed} sub={devices.length ? `${Math.round((installed / devices.length) * 100)}% of devices` : '—'} />
            <Kpi icon={MapPin} label="Location shared" value={withLoc} sub={devices.length ? `${Math.round((withLoc / devices.length) * 100)}% of devices` : '—'} />
            <Kpi icon={Ban} label="Blocked" value={Object.keys(bDev).length + Object.keys(bUser).length} sub={`${Object.keys(bDev).length} devices · ${Object.keys(bUser).length} accounts`} />
          </div>
          <div className="admin-grid">
            <section className="card card-lg"><h3 style={{ marginBottom: 12 }}>New shops, last 14 days</h3><Bars data={signups} /></section>
            <section className="card card-lg"><h3 style={{ marginBottom: 12 }}>Device type</h3><Bars data={count(devices, (d) => d.type)} /><h3 style={{ margin: '18px 0 12px' }}>Operating system</h3><Bars data={count(devices, (d) => d.os).slice(0, 6)} /></section>
            <section className="card card-lg"><h3 style={{ marginBottom: 12 }}>Browser</h3><Bars data={count(devices, (d) => d.browser).slice(0, 6)} /><h3 style={{ margin: '18px 0 12px' }}><Cookie size={14} /> Cookie choice</h3><Bars data={count(devices, (d) => d.consent)} /></section>
            <section className="card card-lg"><h3 style={{ marginBottom: 12 }}>Most used shops (bills)</h3><Bars data={(shops || []).map((x) => [x.name, stats[x.id]?.sales || 0]).sort((a, b) => b[1] - a[1]).slice(0, 8)} /></section>
            <section className="card card-lg"><h3 style={{ marginBottom: 12 }}>App events (latest {events?.length || 0})</h3><Bars data={count(events || [], (e) => e.type).slice(0, 8)} /></section>
            <section className="card card-lg"><h3 style={{ marginBottom: 12 }}>Shop actions (latest {activity?.length || 0})</h3><Bars data={count(activity || [], (a) => `${a.action} ${a.entity}`).slice(0, 8)} /></section>
          </div>
        </>
      )}

      {tab !== 'overview' && (
        <section className="card card-lg">
          <div className="toolbar">
            <div className="input-group">
              <Search size={16} />
              <input className="input" placeholder="Search name, e-mail, mobile, shop, device…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
            </div>
            {filters[tab] && <Segmented label="Show" value={show} onChange={setShow} options={filters[tab]} />}
            {tab === 'activity' && (
              <>
                <Segmented label="Feed" value={feed} onChange={setFeed} options={[{ value: 'business', label: 'Shop actions' }, { value: 'events', label: 'App events' }]} />
                <select className="select" style={{ width: 220 }} value={shopFilter} onChange={(e) => setShopFilter(e.target.value)} aria-label="Shop">
                  <option value="">All shops</option>
                  {(shops || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </>
            )}
          </div>

          {!shops ? (
            <div className="skeleton" style={{ height: 200 }} />
          ) : (
            <div className="table-wrap">
              {tab === 'shops' && (
                <table className="table">
                  <thead><tr><th>Shop</th><th>Owner</th><th>Signed up</th><th>Last active</th><th className="num">Bills</th><th className="num">Purchases</th><th className="num">Items</th><th className="num">Team</th><th>Location</th><th>Status</th><th className="actions">Actions</th></tr></thead>
                  <tbody>
                    {shopRows.map((x) => {
                      const st = stats[x.id];
                      return (
                        <tr key={x.id} className="clickable" onClick={() => openShop(x)}>
                          <td><div className="cell-main">{x.name}</div><div className="cell-sub mono">{[x.city, x.id].filter(Boolean).join(' · ')}</div></td>
                          <td><div>{x.ownerName || '—'}</div><div className="cell-sub">{[x.ownerEmail, x.phone].filter(Boolean).join(' · ')}</div></td>
                          <td className="small">{when(x.createdAt) ? fmtDate(when(x.createdAt).toISOString().slice(0, 10)) : '—'}</td>
                          <td className="small">{ago(x.lastActiveAt)}{st?.lastBill && <div className="cell-sub">last bill {fmtDate(st.lastBill)}</div>}</td>
                          <td className="num">{st ? st.sales ?? '—' : '…'}</td>
                          <td className="num">{st ? st.purchases ?? '—' : '…'}</td>
                          <td className="num">{st ? st.devices ?? '—' : '…'}</td>
                          <td className="num">{st ? st.team ?? '—' : '…'}</td>
                          <td className="small">{x.location ? <a href={mapLink(x.location)} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}><MapPin size={12} /> Map</a> : '—'}</td>
                          <td>{x.status === 'suspended' ? <span className="chip urgent">Suspended</span> : <span className="chip success">Active</span>}</td>
                          <td className="actions">
                            <button type="button" className={`btn btn-sm ${x.status === 'suspended' ? '' : 'btn-danger'}`} onClick={(e) => { e.stopPropagation(); toggleShop(x); }}>
                              {x.status === 'suspended' ? <><CheckCircle2 size={14} /> Activate</> : <><Ban size={14} /> Suspend</>}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {!shopRows.length && <tr><td colSpan={11} className="muted">No shops match.</td></tr>}
                  </tbody>
                </table>
              )}

              {tab === 'users' && (
                <table className="table">
                  <thead><tr><th>Person</th><th>Sign-in</th><th>Shop</th><th>Last seen</th><th className="num">Devices</th><th>Status</th><th className="actions">Actions</th></tr></thead>
                  <tbody>
                    {userRows.map((u) => (
                      <tr key={u.id} className={bUser[u.id] ? 'is-blocked' : ''}>
                        <td><div className="cell-main">{u.name || '—'}</div><div className="cell-sub mono">{u.id}</div></td>
                        <td className="small">{u.email || u.phone || '—'}{u.email && u.phone && <div className="cell-sub">{u.phone}</div>}</td>
                        <td className="small">{shopName[u.shopId] || (u.shopId ? u.shopId : '—')}</td>
                        <td className="small">{ago(u.lastSeenAt)}</td>
                        <td className="num">{devByUser[u.id]?.length || 0}</td>
                        <td>{bUser[u.id] ? <span className="chip urgent">Blocked</span> : <span className="chip success">OK</span>}</td>
                        <td className="actions">
                          {bUser[u.id] ? (
                            <button type="button" className="btn btn-sm" onClick={() => doUnblockUser(u.id)}><CheckCircle2 size={14} /> Unblock</button>
                          ) : (
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => askBlockUser(u)}><UserX size={14} /> Block</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!userRows.length && <tr><td colSpan={7} className="muted">No people match.</td></tr>}
                  </tbody>
                </table>
              )}

              {tab === 'devices' && (
                <table className="table">
                  <thead><tr><th>Device</th><th>Browser</th><th>Person</th><th>Shop</th><th>First seen</th><th>Last seen</th><th className="num">Opens</th><th>App</th><th>Location</th><th>Cookies</th><th className="actions">Actions</th></tr></thead>
                  <tbody>
                    {devRows.map((d) => {
                      const blocked = bDev[d.deviceId];
                      return (
                        <tr key={d.id} className={blocked ? 'is-blocked' : ''}>
                          <td><div className="cell-main"><DevIcon type={d.type} /> {devName(d)}</div><div className="cell-sub mono" title={d.ua}>{d.deviceId?.slice(0, 13)} · {d.screen} · {d.tz}</div></td>
                          <td className="small">{d.browser} {d.browserVersion}</td>
                          <td className="small">{d.name || userName[d.uid] || '—'}<div className="cell-sub">{d.key}</div></td>
                          <td className="small">{d.shopName || shopName[d.shopId] || '—'}</td>
                          <td className="small">{stamp(d.firstSeenAt)}</td>
                          <td className="small">{ago(d.lastSeenAt)}</td>
                          <td className="num">{d.sessions || 0}</td>
                          <td className="small">{d.standalone ? <span className="chip success">Installed</span> : 'Browser'}</td>
                          <td className="small">{d.location ? <a href={mapLink(d.location)} target="_blank" rel="noreferrer"><MapPin size={12} /> ±{d.location.accuracy} m</a> : d.locationStatus || '—'}</td>
                          <td className="small">{d.consent || '—'}</td>
                          <td className="actions">
                            {blocked ? (
                              <button type="button" className="btn btn-sm" onClick={() => doUnblockDevice(d.deviceId)}><CheckCircle2 size={14} /> Unblock</button>
                            ) : (
                              <button type="button" className="btn btn-sm btn-danger" onClick={() => askBlockDevice(d)}><Ban size={14} /> Block</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {!devRows.length && <tr><td colSpan={11} className="muted">No devices match.</td></tr>}
                  </tbody>
                </table>
              )}

              {tab === 'activity' && feed === 'business' && (
                !activity ? <div className="skeleton" style={{ height: 200 }} /> : (
                  <table className="table">
                    <thead><tr><th>When</th><th>Shop</th><th>By</th><th>Action</th><th>Ref</th><th className="num">Amount</th><th>Note</th></tr></thead>
                    <tbody>
                      {actRows.map((a) => (
                        <tr key={`${a.shopId}/${a.id}`}>
                          <td className="small">{stamp(a.at)}</td>
                          <td className="small">{shopName[a.shopId] || a.shopId}</td>
                          <td className="small">{a.by}</td>
                          <td><span className="chip">{a.action}</span> {a.entity}{a.hidden && <span className="chip" style={{ marginLeft: 6 }}>private</span>}</td>
                          <td className="small mono">{a.refNo || ''}</td>
                          <td className="num">{a.amount != null ? money(a.amount) : ''}</td>
                          <td className="small">{a.note}</td>
                        </tr>
                      ))}
                      {!actRows.length && <tr><td colSpan={7} className="muted">No activity.</td></tr>}
                    </tbody>
                  </table>
                )
              )}

              {tab === 'activity' && feed === 'events' && (
                !events ? <div className="skeleton" style={{ height: 200 }} /> : (
                  <table className="table">
                    <thead><tr><th>When</th><th>Event</th><th>Person</th><th>Shop</th><th>Device</th><th>Details</th></tr></thead>
                    <tbody>
                      {evRows.map((e) => {
                        const dev = devices.find((d) => d.deviceId === e.deviceId && d.uid === e.uid);
                        const det = e.type === 'pages' ? (e.data?.pages || []).map((p) => p.p).join(' → ') : Object.entries(e.data || {}).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ');
                        return (
                          <tr key={e.id}>
                            <td className="small">{stamp(e.at)}</td>
                            <td><span className="chip">{e.type}</span></td>
                            <td className="small">{e.key}</td>
                            <td className="small">{shopName[e.shopId] || e.shopId || '—'}</td>
                            <td className="small">{dev ? <><DevIcon type={dev.type} /> {devName(dev)}</> : e.deviceId?.slice(0, 8)}</td>
                            <td className="small" style={{ maxWidth: 420 }}>{det || e.path}</td>
                          </tr>
                        );
                      })}
                      {!evRows.length && <tr><td colSpan={6} className="muted">No events.</td></tr>}
                    </tbody>
                  </table>
                )
              )}
            </div>
          )}
        </section>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.shop?.name} subtitle={detail?.shop?.id} size="lg">
        {detail && (
          <div className="admin-drawer">
            <div className="admin-kv">
              <div><span>Owner</span>{detail.shop.ownerName || '—'}</div>
              <div><span>E-mail</span>{detail.shop.ownerEmail || '—'}</div>
              <div><span>Mobile</span>{detail.shop.phone || '—'}</div>
              <div><span>City</span>{detail.shop.city || '—'}</div>
              <div><span>Signed up</span>{stamp(detail.shop.createdAt)}</div>
              <div><span>Last active</span>{ago(detail.shop.lastActiveAt)}</div>
              <div><span>Plan / status</span>{detail.shop.plan} · {detail.shop.status}</div>
              <div><span>Location</span>{detail.shop.location ? <a href={mapLink(detail.shop.location)} target="_blank" rel="noreferrer">Open map</a> : '—'}</div>
            </div>
            {detail.loading ? <div className="skeleton" style={{ height: 120 }} /> : (
              <>
                <div>
                  <h3 style={{ marginBottom: 8 }}><Users size={14} /> Team ({detail.team.length})</h3>
                  <div className="table-wrap"><table className="table"><tbody>
                    {detail.team.map((m) => <tr key={m.id}><td>{m.name || '—'}</td><td className="small">{m.id}</td><td><span className="chip">{m.role}</span></td><td className="small">{m.active ? 'active' : 'off'}</td></tr>)}
                  </tbody></table></div>
                </div>
                <div>
                  <h3 style={{ marginBottom: 8 }}><Smartphone size={14} /> Devices ({detail.devices.length})</h3>
                  <div className="table-wrap"><table className="table"><tbody>
                    {detail.devices.map((d) => (
                      <tr key={d.id} className={bDev[d.deviceId] ? 'is-blocked' : ''}>
                        <td><DevIcon type={d.type} /> {devName(d)}</td><td className="small">{d.browser}</td><td className="small">{d.key}</td><td className="small">{ago(d.lastSeenAt)}</td>
                        <td className="small">{d.location ? <a href={mapLink(d.location)} target="_blank" rel="noreferrer">Map</a> : ''}</td>
                        <td className="actions">{bDev[d.deviceId] ? <button type="button" className="btn btn-sm" onClick={() => doUnblockDevice(d.deviceId)}>Unblock</button> : <button type="button" className="btn btn-sm btn-danger" onClick={() => askBlockDevice(d)}>Block</button>}</td>
                      </tr>
                    ))}
                  </tbody></table></div>
                </div>
                <div>
                  <h3 style={{ marginBottom: 8 }}><ActivityIcon size={14} /> Latest activity</h3>
                  <div className="table-wrap" style={{ maxHeight: 320, overflow: 'auto' }}><table className="table"><tbody>
                    {detail.activity.map((a) => <tr key={a.id}><td className="small">{stamp(a.at)}</td><td className="small">{a.by}</td><td>{a.action} {a.entity}</td><td className="small mono">{a.refNo}</td><td className="num">{a.amount != null ? money(a.amount) : ''}</td></tr>)}
                    {!detail.activity.length && <tr><td className="muted">No activity yet.</td></tr>}
                  </tbody></table></div>
                </div>
              </>
            )}
            <div className="modal-foot" style={{ marginTop: 0 }}>
              <button type="button" className={`btn ${detail.shop.status === 'suspended' ? '' : 'btn-danger'}`} onClick={() => toggleShop(detail.shop).then(() => setDetail(null))}>
                {detail.shop.status === 'suspended' ? 'Activate shop' : 'Suspend shop'}
              </button>
            </div>
          </div>
        )}
      </Modal>
      <BlockDialog target={blockTarget} onClose={() => setBlockTarget(null)} onDone={(note) => blockTarget.run(note)} />
      {confirmDialog}
    </div>
  );
}
