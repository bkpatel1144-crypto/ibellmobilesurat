// MobileShopBill (SaaS): who the signed-in person is, which shop they work in, shop sign-up,
// staff invites and the super-admin actions. The shop's own data lives under shops/{shopId}/…
// (see tenant.js); these are the few documents outside it:
//   users/{uid}        → { name, email, phone, shopId, lastSeenAt }   the person's pointer to their shop
//   shops/{shopId}     → { name, ownerUid, ownerKey, status, plan, city, phone, createdAt, lastActiveAt }
//   invites/{key}      → { shopId, shopName, role }                   lets invited staff find their shop
// key = the person's e-mail (lower case) when they have one, else their mobile number (+91…).
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
  limit,
  getCountFromServer,
  collectionGroup,
  where,
} from 'firebase/firestore';
import { db, auth } from '../firebase';

/** Super admins (all shops). Keep in step with firestore.rules → superAdmin(). */
export const SUPER_ADMINS = ['panchanibhumit@gmail.com'];

export const isSuperAdmin = (user) => Boolean(user?.email && user.emailVerified !== false && SUPER_ADMINS.includes(user.email.toLowerCase()));

/** The key a person is known by in a team: e-mail (lower case), else mobile number. */
export const memberKey = (user) => (user?.email ? user.email.trim().toLowerCase() : user?.phoneNumber || '');

/** "+919876543210" from what someone typed ("98765 43210", "09876543210", "+91 98765…"). */
export function normalizePhone(v) {
  const d = String(v || '').replace(/\D/g, '');
  if (d.length === 10) return `+91${d}`;
  if (d.length === 11 && d.startsWith('0')) return `+91${d.slice(1)}`;
  if (d.length === 12 && d.startsWith('91')) return `+${d}`;
  return d ? `+${d}` : '';
}

/** A team key from what an owner typed: an e-mail, or a mobile number. '' when it is neither. */
export function inviteKey(v) {
  const s = String(v || '').trim();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)) return s.toLowerCase();
  const p = normalizePhone(s);
  return /^\+\d{11,13}$/.test(p) ? p : '';
}

export const userRef = (uid) => doc(db, 'users', uid);

/** The person's own record (null when they never finished sign-up). */
export async function loadUser(uid) {
  const s = await getDoc(userRef(uid));
  return s.exists() ? s.data() : null;
}

/** An invite waiting for this person, if any. */
export async function findInvite(user) {
  const key = memberKey(user);
  if (!key) return null;
  try {
    const s = await getDoc(doc(db, 'invites', key));
    return s.exists() ? { key, ...s.data() } : null;
  } catch {
    return null;
  }
}

const shortId = () => Math.random().toString(36).slice(2, 8);

/** Slug-like shop id from the name: "Raj Mobile Surat" → "raj-mobile-surat-k3f9xq". */
const makeShopId = (name) => `${String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'shop'}-${shortId()}`;

/**
 * Sign-up: creates the shop, makes this person its owner and points their user record at it.
 * Written one by one in this order - each step is what the rules check for the next.
 */
export async function createShop(user, { shopName, ownerName, phone, city, gstin }) {
  const name = String(shopName || '').trim();
  if (name.length < 2) throw new Error('Enter your shop name.');
  const key = memberKey(user);
  const id = makeShopId(name);
  const mobile = normalizePhone(phone) || user.phoneNumber || '';
  await setDoc(doc(db, 'shops', id), {
    name,
    ownerUid: user.uid,
    ownerKey: key,
    ownerName: String(ownerName || user.displayName || '').trim(),
    ownerEmail: user.email || '',
    phone: mobile,
    city: String(city || '').trim(),
    status: 'active',
    plan: 'free',
    createdAt: serverTimestamp(),
    lastActiveAt: serverTimestamp(),
  });
  await setDoc(doc(db, `shops/${id}/team`, key), {
    email: key,
    name: String(ownerName || user.displayName || '').trim(),
    role: 'owner',
    active: true,
    updatedAt: serverTimestamp(),
    updatedBy: key,
  });
  await setDoc(
    doc(db, `shops/${id}/settings`, 'shop'),
    { shopName: name, phone: mobile, address: String(city || '').trim(), gstin: String(gstin || '').trim().toUpperCase(), updatedAt: serverTimestamp(), updatedBy: key },
    { merge: true },
  );
  await saveUser(user, { shopId: id });
  return id;
}

/** The person's own record: their shop pointer and how to reach them. */
export async function saveUser(user, extra = {}) {
  await setDoc(
    userRef(user.uid),
    {
      name: user.displayName || '',
      email: user.email || '',
      phone: user.phoneNumber || '',
      lastSeenAt: serverTimestamp(),
      ...extra,
    },
    { merge: true },
  );
}

/** Invited staff: join the shop the invite names (the team entry the owner made lets them in). */
export async function acceptInvite(user, invite) {
  await saveUser(user, { shopId: invite.shopId });
  return invite.shopId;
}

/** Once a session: mark the shop and person as active (super-admin "last active"). */
export function touchActive(user, shopId) {
  updateDoc(doc(db, 'shops', shopId), { lastActiveAt: serverTimestamp() }).catch(() => {});
  saveUser(user).catch(() => {});
}

/** Owners invite staff by e-mail or mobile; the invite lets them find this shop at first sign-in. */
export async function writeInvite(key, { shopId, shopName, role }) {
  await setDoc(doc(db, 'invites', key), { shopId, shopName: shopName || '', role, invitedBy: auth?.currentUser?.email || auth?.currentUser?.phoneNumber || '', at: serverTimestamp() });
}

export async function deleteInvite(key) {
  await deleteDoc(doc(db, 'invites', key)).catch(() => {});
}

/* ------------------------------------------------------------------ super admin */

/** Every shop, newest first. */
export async function listShops() {
  const s = await getDocs(query(collection(db, 'shops'), orderBy('createdAt', 'desc')));
  return s.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/** Record counts of one shop (counted on the server - nothing is downloaded). */
export async function shopCounts(id) {
  const names = ['sales', 'purchases', 'devices', 'team', 'parties'];
  const out = {};
  await Promise.all(
    names.map(async (n) => {
      try {
        out[n] = (await getCountFromServer(collection(db, `shops/${id}/${n}`))).data().count;
      } catch {
        out[n] = null;
      }
    }),
  );
  return out;
}

/** The newest bill of a shop (its date), for "last bill". */
export async function lastSale(id) {
  try {
    const s = await getDocs(query(collection(db, `shops/${id}/sales`), orderBy('date', 'desc'), limit(1)));
    return s.docs[0]?.data()?.date || '';
  } catch {
    return '';
  }
}

/** Super admin: active / suspended, plan and a private note. */
export async function updateShopAdmin(id, patch) {
  const allowed = {};
  for (const k of ['status', 'plan', 'adminNote']) if (k in patch) allowed[k] = patch[k];
  await updateDoc(doc(db, 'shops', id), { ...allowed, adminUpdatedAt: serverTimestamp(), adminUpdatedBy: auth?.currentUser?.email || '' });
}

/* ------------------------------------------------------------------ super admin: people, devices, events, blocking */

const all = async (q) => (await getDocs(q)).docs.map((d) => ({ id: d.id, ...d.data() }));

/** Everyone who ever signed in (their pointer to a shop, contact and last seen). */
export const listUsers = () => all(collection(db, 'users'));

/** Every person-on-a-device record, most recently seen first. */
export const listDevices = () => all(query(collection(db, 'devices'), orderBy('lastSeenAt', 'desc'), limit(1000)));

/** App events (sign-ins, pages, install, location, consent…), newest first. */
export const listEvents = (n = 500) => all(query(collection(db, 'events'), orderBy('at', 'desc'), limit(n)));

/** Business activity of every shop (bills, purchases, edits, deletes…), newest first. */
export async function listAllActivity(n = 500) {
  const s = await getDocs(query(collectionGroup(db, 'activity'), orderBy('at', 'desc'), limit(n)));
  return s.docs.map((d) => ({ id: d.id, shopId: d.ref.parent.parent?.id || '', ...d.data() }));
}

/** One shop: its team, devices and latest activity. */
export async function shopDetail(id) {
  const [team, devices, activity] = await Promise.all([
    all(collection(db, `shops/${id}/team`)).catch(() => []),
    all(query(collection(db, 'devices'), where('shopId', '==', id))).catch(() => []),
    all(query(collection(db, `shops/${id}/activity`), orderBy('at', 'desc'), limit(100))).catch(() => []),
  ]);
  return { team, devices, activity };
}

export const listBlockedDevices = () => all(collection(db, 'blockedDevices'));
export const listBlockedUsers = () => all(collection(db, 'blockedUsers'));

const adminStamp = () => ({ by: auth?.currentUser?.email || '', at: serverTimestamp() });

export const blockDevice = (deviceId, { note = '', label = '' } = {}) => setDoc(doc(db, 'blockedDevices', deviceId), { note, label, ...adminStamp() });
export const unblockDevice = (deviceId) => deleteDoc(doc(db, 'blockedDevices', deviceId));
export const blockUser = (uid, { note = '', label = '' } = {}) => setDoc(doc(db, 'blockedUsers', uid), { note, label, ...adminStamp() });
export const unblockUser = (uid) => deleteDoc(doc(db, 'blockedUsers', uid));
