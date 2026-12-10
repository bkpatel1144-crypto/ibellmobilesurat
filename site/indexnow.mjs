// Tell Bing (and other IndexNow search engines) about every page right after a deploy:
//   npm run indexnow
// Google does not use IndexNow - for Google, submit the sitemap in Search Console once.
import fs from 'node:fs';
import { CONFIG } from './content.mjs';

const xml = fs.readFileSync(new URL('../dist-msb/sitemap.xml', import.meta.url), 'utf8');
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const host = new URL(CONFIG.site).host;
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: CONFIG.indexNowKey, keyLocation: `${CONFIG.site}/${CONFIG.indexNowKey}.txt`, urlList }),
});
console.log(`IndexNow: ${res.status} ${res.statusText} for ${urlList.length} URLs`);
