// MobileShopBill is multi-shop: every record lives under its own shop,
//   shops/{shopId}/{collection}/{id}
// Every read and write in the app goes through shopCol() / shopDoc() below, so a shop can only ever touch
// its own data (the Firestore rules enforce the same thing on the server).
import { collection, doc } from 'firebase/firestore';
import { db } from '../firebase';

let current = null;

/** The shop the signed-in user works in. Set once after sign-in (TenantContext). */
export const setShopId = (id) => {
  current = id || null;
};
export const shopId = () => current;

const base = () => {
  if (!current) throw new Error('No shop selected - sign in again.');
  return `shops/${current}`;
};

/** A collection of the current shop, e.g. shopCol('sales'). */
export const shopCol = (name) => collection(db, `${base()}/${name}`);

/** A document of the current shop, e.g. shopDoc('settings', 'shop'). */
export const shopDoc = (name, ...ids) => doc(db, `${base()}/${name}`, ...ids);
