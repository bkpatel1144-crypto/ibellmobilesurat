// Builds the static MobileShopBill marketing site into dist-msb/ (next to the app in dist-msb/app).
//   node site/build.mjs [outDir]
// Plain HTML pages so search engines read everything without running JavaScript.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG, FEATURES, HOME, GUIDES as BASE_GUIDES, ABOUT, PRIVACY, TERMS } from './content.mjs';
import { SOLUTIONS, DOWNLOAD, MORE_GUIDES, LANG } from './content-more.mjs';
import { KEYWORDS, NAV, KNOWS_ABOUT, GUIDE_LINKS } from './seo.mjs';

const GUIDES = [...BASE_GUIDES, ...MORE_GUIDES];

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const OUT = path.resolve(root, process.argv[2] || 'dist-msb');
const { site: SITE, app: APP, name: NAME } = CONFIG;
const pages = []; // for the sitemap

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (s) => s.replace(/\{\{email\}\}/g, CONFIG.email);
const url = (p) => (p === '/' ? `${SITE}/` : `${SITE}${p}`);

const iconCache = {};
function icon(name, cls = 'ic') {
  if (!iconCache[name]) {
    const src = fs.readFileSync(path.join(root, 'node_modules/lucide-react/dist/esm/icons', `${name}.mjs`), 'utf8');
    const nodes = [...src.matchAll(/\[\s*"(\w+)",\s*\{([^}]*)\}\s*\]/g)].map(([, tag, attrs]) => {
      const a = [...attrs.matchAll(/(\w+): "([^"]*)"/g)].filter(([, k]) => k !== 'key').map(([, k, v]) => `${k}="${v}"`).join(' ');
      return `<${tag} ${a}/>`;
    });
    iconCache[name] = nodes.join('');
  }
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${iconCache[name]}</svg>`;
}

const SHOT_SIZE = { mobile: [780, 1599], desktop: [1600, 1000] };
const ALT = {
  dashboard: 'MobileShopBill dashboard showing today’s sales, month profit, stock and dues',
  'new-sale': 'New sale screen with IMEI barcode scan and Scan many',
  stock: 'IMEI-wise stock list with condition, supplier, cost and status',
  sales: 'Sales list with bills, customers and payment status',
  purchases: 'Purchases of new and used phones from suppliers',
  analysis: 'Profit analysis with net sales, gross profit, expenses and charts',
  accessories: 'Accessories stock tracked by quantity and serial number',
  parties: 'Party ledger with customer and supplier balances',
  invoice: 'Bill with IMEI, warranty, cost and margin for a used phone',
  'mobile-dashboard': 'MobileShopBill on a phone',
  'team-access': 'Access settings for a staff member with View, Add, Edit and Delete boxes for each part of the shop',
  'staff-access': 'Dashboard of a CA who can only see sales and purchases',
  'payments-access': 'Payments page of an employee who can only add and delete payments',
};
function img(name, { eager = false } = {}) {
  const [w, h] = name.startsWith('mobile-') ? SHOT_SIZE.mobile : SHOT_SIZE.desktop;
  return `<img src="/assets/shots/${name}.webp" width="${w}" height="${h}" alt="${esc(ALT[name] || '')}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
const frame = (name, opts = {}) => `<div class="shot${opts.cls ? ' ' + opts.cls : ''}"><div class="shot-bar"><i></i><i></i><i></i></div>${img(name, opts)}${opts.phone ? `<div class="phone">${img(opts.phone)}</div>` : ''}</div>`;

// ---------------------------------------------------------------- layout
const HOME_ALTS = [['en-IN', '/'], ['hi-IN', '/hi'], ['gu-IN', '/gu'], ['x-default', '/']];
// Each page publishes one connected @graph: WebSite + Organization + app + this WebPage, and the page's own
// parts (breadcrumb, FAQ, list, article, how-to) linked to it by @id so search engines read them as one page.
const PART_ID = { BreadcrumbList: 'crumbs', FAQPage: 'faq', ItemList: 'list', Article: 'article', HowTo: 'howto' };
const NAV_LD = {
  '@type': 'ItemList', '@id': `${SITE}/#nav`, name: 'Main menu',
  itemListElement: NAV.map(([name, p], i) => ({ '@type': 'SiteNavigationElement', position: i + 1, name, url: url(p) })),
};
function head({ title, description, path: p, type = 'website', ld = [], noindex = false, lang = 'en-IN', alternates = null, image = 'dashboard', pageType = 'WebPage', page: extra = {} }) {
  const id = (k) => `${url(p)}#${k}`;
  const parts = ld.map((x) => (PART_ID[x['@type']] ? { '@id': id(PART_ID[x['@type']]), ...x } : x));
  const has = (t) => parts.some((x) => x['@type'] === t);
  const shotSize = image.startsWith('mobile-') ? SHOT_SIZE.mobile : SHOT_SIZE.desktop;
  const page = {
    '@type': pageType, '@id': id('page'), url: url(p), name: title, description, inLanguage: lang,
    isPartOf: { '@id': `${SITE}/#web` }, about: { '@id': `${SITE}/#app` }, publisher: { '@id': `${SITE}/#org` },
    primaryImageOfPage: { '@type': 'ImageObject', url: `${SITE}/assets/shots/${image}.webp`, width: shotSize[0], height: shotSize[1] },
    datePublished: CONFIG.launched, dateModified: CONFIG.updated,
    ...(KEYWORDS[p] ? { keywords: KEYWORDS[p].join(', ') } : {}),
    ...(has('BreadcrumbList') ? { breadcrumb: { '@id': id('crumbs') } } : {}),
    ...(has('Article') ? { mainEntity: { '@id': id('article') } } : has('ItemList') ? { mainEntity: { '@id': id('list') } } : {}),
    ...(has('FAQPage') || has('HowTo') ? { hasPart: [...(has('FAQPage') ? [{ '@id': id('faq') }] : []), ...(has('HowTo') ? [{ '@id': id('howto') }] : [])] } : {}),
    significantLink: NAV.slice(0, 6).map(([, l]) => url(l)),
    ...extra,
  };
  const nodes = noindex ? [] : [WEBSITE, NAV_LD, ...parts.map((x) => (x['@type'] === 'FAQPage' || x['@type'] === 'HowTo' ? { ...x, isPartOf: { '@id': id('page') } } : x)), page];
  const graph = nodes.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes })}</script>` : '';
  const alts = (alternates || [[lang, p]]).map(([l, ap]) => `<link rel="alternate" hreflang="${l}" href="${url(ap)}">`).join('\n');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">\n<link rel="canonical" href="${url(p)}">\n${alts}`}
<link rel="preload" as="image" href="/assets/shots/${image}.webp" fetchpriority="high">
<meta name="theme-color" content="#0b1a4a">
<link rel="icon" type="image/png" href="/brand/favicon-64.png">
<link rel="apple-touch-icon" href="/brand/apple-touch-icon.png">
<link rel="manifest" href="/app/manifest.webmanifest">
<meta name="application-name" content="${NAME}">
<meta name="apple-mobile-web-app-title" content="ShopBill">
<meta name="format-detection" content="telephone=no">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="${lang.replace('-', '_')}">
<meta property="og:image:alt" content="${NAME}: smart billing and IMEI stock software for mobile shops">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url(p)}">
<meta property="og:image" content="${SITE}/assets/og-cover.jpg">
<meta property="og:image:secure_url" content="${SITE}/assets/og-cover.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/assets/og-cover.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/site.css?v=${Date.now().toString(36)}">
${graph}
</head>`;
}

function header(active) {
  const menu = FEATURES.map((f) => `<a href="/${f.slug}">${icon(f.icon)}<span><b>${esc(f.menu)}</b><span>${esc(f.short)}</span></span></a>`).join('');
  const cur = (k) => (active === k ? ' aria-current="page"' : '');
  return `<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top" id="top">
  <div class="wrap">
    <a class="brand" href="/" aria-label="${NAME} home"><img src="/brand/logo-360.png" alt="${NAME}" width="360" height="90"></a>
    <nav class="nav" aria-label="Main">
      <details><summary${active === 'features' ? ' aria-current="page"' : ''}>Features</summary><div class="menu">${menu}<a href="/features">${icon('layout-grid')}<span><b>All features</b><span>Everything in one place</span></span></a></div></details>
      <details><summary${active === 'solutions' ? ' aria-current="page"' : ''}>Solutions</summary><div class="menu">${SOLUTIONS.map((x) => `<a href="/${x.slug}">${icon(x.icon)}<span><b>${esc(x.menu)}</b><span>${esc(x.short)}</span></span></a>`).join('')}<a href="/mobile-accessories-billing">${icon('headphones')}<span><b>Accessories shops</b><span>Quantity & serial stock</span></span></a><a href="/mobile-repair-shop-software">${icon('wrench')}<span><b>Repair shops</b><span>Repair costs & history</span></span></a><a href="/solutions">${icon('layout-grid')}<span><b>All solutions</b><span>Who MobileShopBill is for</span></span></a></div></details>
      <a href="/pricing"${cur('pricing')}>Pricing</a>
      <a href="/guides"${cur('guides')}>Guides</a>
      <a href="/download"${cur('download')}>Download</a>
    </nav>
    <div class="actions">
      <a class="btn btn-ghost signin" href="${APP}">Sign in</a>
      <a class="btn btn-dark" href="${APP}">Get started</a>
      <button class="btn burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="top">${icon('menu')}</button>
    </div>
  </div>
</header>
<main id="main">`;
}

function footer() {
  const col = (t, links) => `<div><h4>${t}</h4><ul>${links.map(([h, l]) => `<li><a href="${h}">${esc(l)}</a></li>`).join('')}</ul></div>`;
  return `</main>
<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="about"><img src="/brand/logo-360.png" alt="${NAME}" width="360" height="90" loading="lazy"><p>Billing, IMEI / serial stock and accounts software for mobile, accessories, repair, laptop and electronics shops. Your data is fully secure.</p><p class="langs"><a href="/" hreflang="en-IN">English</a> · <a href="/hi" hreflang="hi-IN" lang="hi">हिन्दी</a> · <a href="/gu" hreflang="gu-IN" lang="gu">ગુજરાતી</a></p></div>
      ${col('Features', [['/features', 'All features'], ...FEATURES.map((f) => [`/${f.slug}`, f.menu])])}
      ${col('Solutions', [['/solutions', 'All solutions'], ...SOLUTIONS.map((x) => [`/${x.slug}`, x.menu]), ['/download', 'Download the app']])}
      ${col('Guides', [['/guides', 'All guides'], ...GUIDES.slice(0, 8).map((g) => [`/guides/${g.slug}`, g.h1.split(':')[0]])])}
      ${col('Company', [['/about', 'About'], ['/pricing', 'Pricing'], ['/contact', 'Contact'], ['/privacy', 'Privacy & cookies'], ['/terms', 'Terms'], [APP, 'Sign in']])}
    </div>
    <div class="foot-bottom"><span>© ${new Date().getFullYear()} ${NAME}. Made in India for mobile shops.</span><span><button type="button" class="linkish" data-cookie-settings>Cookie settings</button> · <a href="mailto:${CONFIG.email}">${CONFIG.email}</a></span></div>
    <div class="foot-mark" aria-hidden="true"><canvas></canvas></div>
  </div>
</footer>
<div class="cookie" id="cookie" role="dialog" aria-label="Cookie choices" hidden>
  <div class="cookie-ic">${icon('cookie')}</div>
  <div class="cookie-text"><b>We use cookies</b><p>Necessary cookies keep the site and your account working. With your OK we also use analytics cookies to see which pages help shop owners. <a href="/privacy#cookies">Privacy &amp; cookies</a></p></div>
  <div class="cookie-actions"><button type="button" class="btn" data-consent="necessary">Only necessary</button><button type="button" class="btn btn-dark" data-consent="all">Accept all</button></div>
</div>
<script>
(function(){
  var K='msb.consent',GA='${CONFIG.ga}',box=document.getElementById('cookie');
  function get(){try{var v=JSON.parse(localStorage.getItem(K)||'null');return v&&typeof v.analytics==='boolean'?v:null}catch(e){return null}}
  function ga(){if(!GA||window.__ga)return;window.__ga=1;window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',GA,{anonymize_ip:true});var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id='+GA;document.head.appendChild(s)}
  function save(all){var v={analytics:all,at:new Date().toISOString(),v:1};try{localStorage.setItem(K,JSON.stringify(v))}catch(e){}document.cookie='msb_consent='+(all?'all':'necessary')+'; path=/; max-age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');box.hidden=true;if(all)ga()}
  var c=get();if(!c)box.hidden=false;else if(c.analytics)ga();
  box.addEventListener('click',function(e){var b=e.target.closest('[data-consent]');if(b)save(b.getAttribute('data-consent')==='all')});
  document.querySelectorAll('[data-cookie-settings]').forEach(function(b){b.addEventListener('click',function(){box.hidden=false})});
})();
</script>
<script>
(function(){
  var t=document.getElementById('top'),b=t.querySelector('.burger');
  var on=function(){t.classList.toggle('scrolled',scrollY>8)};on();addEventListener('scroll',on,{passive:true});
  b.addEventListener('click',function(){var o=t.classList.toggle('open');b.setAttribute('aria-expanded',o)});
  document.addEventListener('click',function(e){t.querySelectorAll('details[open]').forEach(function(d){if(!d.contains(e.target))d.removeAttribute('open')})});
  // cursor follower: only with a mouse (hover + fine pointer), never on phones/tablets, off for reduced motion
  if(matchMedia('(hover: hover) and (pointer: fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    var ring=document.createElement('div'),glow=document.createElement('div'),x=0,y=0,rx=0,ry=0,gx=0,gy=0,raf=0,seen=0;
    ring.className='cursor-ring away';glow.className='cursor-glow away';ring.setAttribute('aria-hidden','true');glow.setAttribute('aria-hidden','true');
    document.body.appendChild(glow);document.body.appendChild(ring);
    var tick=function(){rx+=(x-rx)*.22;ry+=(y-ry)*.22;gx+=(x-gx)*.08;gy+=(y-gy)*.08;
      ring.style.transform='translate3d('+rx+'px,'+ry+'px,0)';glow.style.transform='translate3d('+gx+'px,'+gy+'px,0)';
      raf=Math.abs(x-rx)+Math.abs(y-ry)+Math.abs(x-gx)+Math.abs(y-gy)>.4?requestAnimationFrame(tick):0};
    addEventListener('mousemove',function(e){x=e.clientX;y=e.clientY;if(!seen){seen=1;rx=gx=x;ry=gy=y}
      ring.classList.remove('away');glow.classList.remove('away');
      ring.classList.toggle('hover',!!(e.target.closest&&e.target.closest('a,button,summary,[role=button],input,select,textarea,label')));
      if(!raf)raf=requestAnimationFrame(tick)},{passive:true});
    document.documentElement.addEventListener('mouseleave',function(){ring.classList.add('away');glow.classList.add('away')});
    addEventListener('mousedown',function(){ring.classList.add('down')});addEventListener('mouseup',function(){ring.classList.remove('down')});
  }
  // footer wordmark: dot-matrix letters that fade out downwards; dots near the pointer turn navy / blue
  var fm=document.querySelector('.foot-mark canvas');
  if(fm&&fm.getContext){(function(){
    var box=fm.parentNode,ctx=fm.getContext('2d'),base=document.createElement('canvas'),bctx=base.getContext('2d'),WORD='mobileshopbill',
      B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],W=0,H=0,c=4,g=3,cols=0,rows=0,mask=null,dpr=1,
      tx=0,ty=0,px=0,py=0,ts=0,ps=0,R=160,raf=0,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    var th=function(i,j){return (B[(j&3)*4+(i&3)]+.5)/16};
    var font=function(n){return '700 '+n+'px Inter, ui-sans-serif, system-ui, sans-serif'};
    var build=function(){
      W=box.clientWidth;if(!W)return;
      var m=document.createElement('canvas').getContext('2d');m.font=font(100);if('letterSpacing' in m)m.letterSpacing='-4px';
      var f=100*W/m.measureText(WORD).width;
      H=Math.round(f*.66);box.style.height=H+'px';
      c=W<640?2.5:Math.max(3,Math.round(W/320));g=c-Math.max(.8,c*.18);cols=Math.ceil(W/c);rows=Math.ceil(H/c);R=Math.max(90,Math.min(220,W*.13));
      var sm=document.createElement('canvas');sm.width=cols;sm.height=rows;var sc=sm.getContext('2d');
      sc.font=font(f/c);if('letterSpacing' in sc)sc.letterSpacing=(-.04*f/c)+'px';sc.fillStyle='#000';sc.fillText(WORD,0,f*.745/c);
      var d=sc.getImageData(0,0,cols,rows).data;mask=new Uint8Array(cols*rows);
      for(var k=0;k<cols*rows;k++)mask[k]=d[k*4+3]>120?1:0;
      dpr=Math.min(2,window.devicePixelRatio||1);
      fm.width=base.width=Math.round(W*dpr);fm.height=base.height=Math.round(H*dpr);
      bctx.setTransform(dpr,0,0,dpr,0,0);bctx.clearRect(0,0,W,H);bctx.fillStyle=W<640?'#c9ced8':'#dcdfe6';
      for(var j=0;j<rows;j++){var t=j/rows,v=t<.5?1:1-(t-.5)/.5*.9;
        for(var i=0;i<cols;i++)if(mask[j*cols+i]&&v>th(i,j))bctx.fillRect(i*c,j*c,g,g)}
      draw();
    };
    var draw=function(){
      raf=0;px+=(tx-px)*.2;py+=(ty-py)*.2;ps+=(ts-ps)*.12;
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,fm.width,fm.height);ctx.drawImage(base,0,0);
      if(ps>.01&&mask){ctx.setTransform(dpr,0,0,dpr,0,0);
        var i0=Math.max(0,Math.floor((px-R)/c)),i1=Math.min(cols-1,Math.ceil((px+R)/c)),j0=Math.max(0,Math.floor((py-R)/c)),j1=Math.min(rows-1,Math.ceil((py+R)/c));
        for(var j=j0;j<=j1;j++)for(var i=i0;i<=i1;i++){if(!mask[j*cols+i])continue;
          var dx=i*c+c/2-px,dy=j*c+c/2-py,k=(1-Math.sqrt(dx*dx+dy*dy)/R)*ps;
          if(k<=0||k*1.3<th(i,j))continue;
          ctx.fillStyle=k>.55?'#0b1a4a':k>.28?'#1d5bff':'#8fb3ff';ctx.fillRect(i*c,j*c,g,g)}}
      if(Math.abs(tx-px)+Math.abs(ty-py)>.3||Math.abs(ts-ps)>.005)raf=requestAnimationFrame(draw);
    };
    var kick=function(){if(!raf)raf=requestAnimationFrame(draw)};
    if(!still){
      addEventListener('pointermove',function(e){var r=fm.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,
        near=x>-R&&x<r.width+R&&y>-R&&y<r.height+R;
        if(near){if(ps<.02){px=x;py=y}tx=x;ty=y;ts=1}else ts=0;
        if(near||ps>.01)kick()},{passive:true});
      document.documentElement.addEventListener('mouseleave',function(){ts=0;kick()});
    }
    var ready=document.fonts&&document.fonts.load?document.fonts.load(font(100)).catch(function(){}):Promise.resolve();
    ready.then(build);
    var rt=0;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(build,150)});
  })()}
  if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px'});document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)})}else{document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')})}
})();
</script>
</body>
</html>
`;
}

function write(p, html, { priority = '0.7', sitemap = true, alternates = null } = {}) {
  const file = p === '/' ? 'index.html' : p === '/404' ? '404.html' : `${p.slice(1)}.html`;
  const full = path.join(OUT, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, html);
  if (sitemap) pages.push({ loc: url(p), priority, alternates: alternates || (p === '/' ? HOME_ALTS : null) });
}

// ---------------------------------------------------------------- shared blocks
const ORG = {
  '@type': 'Organization', '@id': `${SITE}/#org`, name: NAME, alternateName: ['Mobile Shop Bill', 'MobileShopBill.com'], url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/brand/icon-512.png`, width: 512, height: 512 }, image: `${SITE}/assets/og-cover.jpg`, email: CONFIG.email,
  description: 'Billing, IMEI stock and accounts software for mobile phone, accessories, repair, laptop and electronics shops.',
  areaServed: { '@type': 'Country', name: 'India' }, foundingDate: '2026', knowsAbout: KNOWS_ABOUT, slogan: 'Billing & IMEI stock software made for mobile shops',
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: CONFIG.email, availableLanguage: ['English', 'Hindi', 'Gujarati'], areaServed: 'IN' },
  ...(CONFIG.sameAs.length ? { sameAs: CONFIG.sameAs } : {}),
};
const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#web`, url: `${SITE}/`, name: NAME, alternateName: ['Mobile Shop Bill', 'MobileShopBill.com'], description: 'Billing, IMEI stock and accounts software for mobile, accessories, repair, laptop and electronics shops in India.', publisher: { '@id': `${SITE}/#org` }, inLanguage: ['en-IN', 'hi-IN', 'gu-IN'] };
const APPLD = {
  '@type': ['SoftwareApplication', 'WebApplication'], '@id': `${SITE}/#app`, name: NAME, alternateName: 'MobileShopBill – Mobile Shop Billing Software', url: `${SITE}/`,
  applicationCategory: 'BusinessApplication', applicationSubCategory: 'Billing, POS and inventory software for mobile, accessories, repair, laptop and electronics shops',
  operatingSystem: 'Android, iOS, iPadOS, Windows, macOS, ChromeOS, Linux (web browser)', browserRequirements: 'Requires a modern browser (Chrome, Edge, Safari, Firefox)',
  availableOnDevice: ['Smartphone', 'Tablet', 'Desktop'], installUrl: `${SITE}/download`, downloadUrl: `${SITE}/app/`,
  inLanguage: 'en-IN', publisher: { '@id': `${SITE}/#org` }, image: `${SITE}/assets/shots/dashboard.webp`,
  screenshot: ['dashboard', 'new-sale', 'stock', 'analysis', 'invoice'].map((n) => `${SITE}/assets/shots/${n}.webp`),
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR', availability: 'https://schema.org/InStock', description: 'Launch plan: the full app with every feature, no card needed', url: `${SITE}/pricing` },
  audience: { '@type': 'BusinessAudience', audienceType: 'Mobile phone, accessories, repair, laptop and electronics shops' },
  featureList: [...FEATURES.map((f) => f.menu), 'Staff roles & activity log', 'Works offline', 'Installable app (PWA)', 'Excel & PDF exports'],
  keywords: KEYWORDS['/'].join(', '), countriesSupported: 'IN',
  permissions: 'Camera (optional, for barcode scanning); location (optional)', softwareHelp: { '@type': 'CreativeWork', url: `${SITE}/guides` },
};
// How-to: name + steps [[title, text | [sub-steps]]]. Sub-step lists become HowToSection.
const howToLd = (name, description, steps, extra = {}) => ({
  '@type': 'HowTo', name, description, ...extra,
  step: steps.map(([t, x], i) => (Array.isArray(x)
    ? { '@type': 'HowToSection', name: t, position: i + 1, itemListElement: x.map((li, j) => ({ '@type': 'HowToStep', position: j + 1, text: li })) }
    : { '@type': 'HowToStep', position: i + 1, name: t, text: x })),
});
const words = (html) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
const faqLd = (faq) => ({ '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const crumbsLd = (items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })) });
const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([n, p], i) => (i < items.length - 1 ? `<a href="${p}">${esc(n)}</a><span aria-hidden="true">/</span>` : `<span aria-current="page">${esc(n)}</span>`)).join('')}</nav>`;
const faqBlock = (faq, title = 'Questions shop owners ask') => `<section${''}><div class="wrap"><div class="sec-head reveal"><span class="eyebrow">FAQ</span><h2>${title}</h2></div><div class="faq reveal">${faq.map(([q, a], i) => `<details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><div>${esc(a)}</div></details>`).join('')}</div></div></section>`;
const band = (h = 'Start billing in your shop today', p = 'Sign in with Google or your mobile number, name your shop and make your first bill. No card needed, and your data stays fully secure.') =>
  `<section><div class="wrap"><div class="band reveal"><h2>${h}</h2><p>${p}</p><div class="cta"><a class="btn btn-lg btn-light" href="${APP}">Create your shop ${icon('arrow-right')}</a><a class="btn btn-lg btn-outline" href="/features">See all features</a></div></div></div></section>`;
// Security highlight (home page). Keep every claim true: HTTPS + Google Cloud encryption at rest,
// Firestore in asia-south1 (Mumbai), per-shop security rules, staff permissions, activity log, backup/export.
const SECURITY_POINTS = [
  ['lock-keyhole', 'Encrypted, always', 'Every bill, IMEI and payment travels over an encrypted connection and is stored encrypted.'],
  ['server', 'Stored in India', 'Your records live on Google Cloud (Firebase) servers in Mumbai, India.'],
  ['shield-check', 'Private to your shop', 'Security rules check every request. Only the people your shop adds can open your data.'],
  ['user-check', 'You control your staff', 'Give each person only what they need: view, add, edit or delete, area by area. Remove a person in one tap.'],
  ['file-clock', 'Every change recorded', 'The activity log shows who created, edited or deleted what, and when.'],
  ['database-backup', 'Backup anytime', 'Download a full backup or export to Excel and PDF whenever you like. Your data is yours.'],
];
const SECURITY = `<section id="security"><div class="wrap"><div class="secure reveal">
  <div class="secure-head"><span class="secure-badge">${icon('shield-check')}</span><span class="eyebrow">Security first</span><h2>Your data is <span class="hl">fully secure</span></h2><p>Your stock, customers and profit are your business secrets. MobileShopBill keeps them encrypted, private to your shop and always in your hands.</p></div>
  <div class="secure-grid">${SECURITY_POINTS.map(([ic, t, d]) => `<div class="secure-item"><span class="secure-ic">${icon(ic)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('')}</div>
</div></div></section>`;
const ticks = (list) => `<ul class="ticks">${list.map((t) => `<li>${icon('circle-check')}<span>${esc(t)}</span></li>`).join('')}</ul>`;
const featureCard = (f, { cls = 'span-2', peek = false, dark = false } = {}) =>
  `<a class="card ${cls}${dark ? ' dark' : ''} reveal" href="/${f.slug}"><span class="badge-ic">${icon(f.icon)}</span><h3>${esc(f.menu)}</h3><p>${esc(f.description.split('. ')[0])}.</p>${peek ? `<div class="peek">${img(f.shot)}</div>` : `<span class="more">Learn more ${icon('arrow-right')}</span>`}</a>`;
const tableBlock = (t) => `<section class="alt"><div class="wrap"><div class="sec-head reveal"><h2>${esc(t.title)}</h2></div><div class="prose table-wrap reveal"><table><thead><tr>${t.head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(([a, ...rest]) => `<tr><th scope="row">${esc(a)}</th>${rest.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div></section>`;
const rowsBlock = (rows) => rows.map((r, i) => `<div class="row${i % 2 ? ' flip' : ''} reveal"><div class="txt"><h2>${esc(r.title)}</h2><p>${esc(r.text)}</p>${ticks(r.ticks)}</div>${frame(r.shot)}</div>`).join('');
const F = Object.fromEntries([...FEATURES, ...SOLUTIONS].map((f) => [f.slug, f]));
const itemListLd = (items, name) => ({ '@type': 'ItemList', ...(name ? { name } : {}), numberOfItems: items.length, itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, url: url(p) })) });
// Guides that link to a feature / solution page (reverse of GUIDE_LINKS), for "Guides on this topic".
const GUIDES_FOR = {};
for (const [g, list] of Object.entries(GUIDE_LINKS)) for (const sl of list) (GUIDES_FOR[sl] ||= []).push(g);
const guideCards = (slug) => {
  const list = (GUIDES_FOR[slug] || []).map((s) => GUIDES.find((g) => g.slug === s)).filter(Boolean).slice(0, 3);
  return list.length ? `<section><div class="wrap"><div class="sec-head reveal"><span class="eyebrow">Guides</span><h2>Learn more about this</h2></div><div class="bento">${list.map((g) => `<a class="card span-2 half reveal" href="/guides/${g.slug}"><span class="badge-ic">${icon('book-open')}</span><h3>${esc(g.h1)}</h3><p>${esc(g.description)}</p><span class="more">${esc(g.read)} ${icon('arrow-right')}</span></a>`).join('')}</div></div></section>` : '';
};

// ---------------------------------------------------------------- home
{
  const [imei, used, gst, stock, acc, rep, accounts] = FEATURES;
  const html = head({ title: HOME.title, description: HOME.description, path: '/', ld: [ORG, APPLD, faqLd(HOME.faq), itemListLd([...FEATURES, ...SOLUTIONS].map((x) => [x.menu, `/${x.slug}`]), 'Features and solutions'), howToLd('How to start billing in your shop with MobileShopBill', 'Create your shop and make your first IMEI bill in about a minute.', [['Sign in', 'Use your Google account or your mobile number with an OTP.'], ['Create your shop', 'Enter your shop name, city and GSTIN (optional). Add your current phones as opening stock.'], ['Start billing', 'Scan an IMEI, take payment and share the bill on WhatsApp.']], { totalTime: 'PT2M', estimatedCost: { '@type': 'MonetaryAmount', currency: 'INR', value: '0' } })], alternates: HOME_ALTS, page: { mainEntity: { '@id': `${SITE}/#app` }, workTranslation: Object.values(LANG).map((L) => ({ '@id': `${url(L.path)}#page` })) } })
    + header('home') + `
<section class="hero">
  <div class="wrap">
    <div class="hero-in">
      <a class="pill pill-secure" href="#security"><em>${icon('shield-check')}Secure</em> Your data is fully secure, encrypted and private to your shop ${icon('chevron-right', 'ic')}</a>
      <h1>Billing &amp; IMEI stock software <span class="grad-text">made for mobile shops</span></h1>
      <p class="lead">Sell phones with one scan, buy used phones with ID proof, make GST bills and always know your real profit. Also for accessories, repair, laptop and electronics shops. On your phone and your shop computer.</p>
      <div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">Create your shop ${icon('arrow-right')}</a><a class="btn btn-lg" href="#features">See how it works</a></div>
      <div class="fine"><span class="ok">${icon('shield-check')}Data fully secure</span><span>${icon('circle-check')}Sign in with Google or mobile OTP</span><span>${icon('circle-check')}Nothing to install</span></div>
    </div>
    <div class="fade">${frame('dashboard', { eager: true, phone: 'mobile-dashboard' })}</div>
  </div>
</section>
<section style="padding-top:24px">
  <div class="wrap">
    <div class="facts reveal">
      <div class="fact-secure"><b>${icon('shield-check')}Secure</b><span>Your data, private to your shop</span></div>
      <div><b>1 scan</b><span>To bill a phone by IMEI</span></div>
      <div><b>Every IMEI</b><span>Traced from purchase to sale</span></div>
      <div><b>Phone + PC</b><span>Works in any browser</span></div>
    </div>
  </div>
</section>
<section style="padding-top:8px;padding-bottom:40px">
  <div class="wrap">
    <div class="sec-head reveal" style="margin-bottom:24px"><span class="eyebrow">Built for</span><h2 style="font-size:clamp(24px,3vw,32px)">Every shop that sells serial-numbered gadgets</h2></div>
    <div class="chips reveal">
      <a href="/imei-billing-software">${icon('smartphone')}Mobile shops</a>
      <a href="/refurbished-mobile-shop-software">${icon('refresh-ccw')}Used &amp; refurbished phones</a>
      <a href="/mobile-accessories-billing">${icon('headphones')}Accessories shops</a>
      <a href="/mobile-repair-shop-software">${icon('wrench')}Repair shops</a>
      <a href="/laptop-shop-billing-software">${icon('laptop')}Laptop &amp; computer shops</a>
      <a href="/electronics-shop-billing-software">${icon('tablet-smartphone')}Tablets &amp; electronics</a>
      <a href="/mobile-wholesale-billing-software">${icon('truck')}Wholesalers &amp; distributors</a>
    </div>
  </div>
</section>
${SECURITY}
<section id="features" class="alt">
  <div class="wrap">
    <div class="sec-head reveal"><span class="eyebrow">Everything in one app</span><h2>Built around how a mobile shop really works</h2><p>Not general billing software with phones squeezed in. Every screen is made for phones, IMEIs, dealers and walk-in sellers.</p></div>
    <div class="bento">
      ${featureCard(imei, { cls: 'span-4', peek: true })}
      ${featureCard(used, { cls: 'span-2', dark: true })}
      ${featureCard(gst, { cls: 'span-2 half' })}
      ${featureCard(stock, { cls: 'span-2 half' })}
      ${featureCard(acc, { cls: 'span-2 half' })}
      ${featureCard(rep, { cls: 'span-2 half' })}
      ${featureCard(accounts, { cls: 'span-2 half' })}
      <a class="card span-2 half reveal" href="/staff-roles-and-permissions"><span class="badge-ic">${icon('users')}</span><h3>Team &amp; roles</h3><p>Add staff by Gmail or mobile number and give each person only what they need: a CA sees bills, counter staff make bills, an employee adds payments.</p><span class="more">Learn more ${icon('arrow-right')}</span></a>
    </div>
  </div>
</section>
<section>
  <div class="wrap">
    ${rowsBlock([
      { title: 'Know every phone in your shop, by IMEI', text: 'Cost, condition, battery health and supplier for every handset in stock. Print barcode labels and audit the shelf by scanning.', ticks: ['Live stock value at cost', 'New / used / in repair / sold', 'Excel and PDF in one click'], shot: 'stock' },
      { title: 'See your real profit, every day', text: 'Profit uses the true cost of each phone, including repairs, then subtracts your expenses. No more guessing at the end of the month.', ticks: ['Net sales, gross and net profit', 'Brand-wise sales', 'Sales & purchase registers for your CA'], shot: 'analysis' },
      { title: 'Bills customers trust', text: 'Clean bills with IMEI, warranty and GST. Share on WhatsApp or print. Returns, part payments and dues are handled properly.', ticks: ['WhatsApp, print and PDF', 'Sale returns and credit notes', 'Customer ledger and dues'], shot: 'invoice' },
    ])}
  </div>
</section>
<section class="alt">
  <div class="wrap">
    <div class="sec-head reveal"><span class="eyebrow">Get started</span><h2>Your shop, ready in a minute</h2></div>
    <div class="steps">
      <div class="card step reveal"><h3>Sign in</h3><p>Use your Google account or your mobile number with an OTP. No password to remember.</p></div>
      <div class="card step reveal"><h3>Create your shop</h3><p>Enter your shop name, city and GSTIN (optional). Add your current phones as opening stock.</p></div>
      <div class="card step reveal"><h3>Start billing</h3><p>Scan an IMEI, take payment, share the bill on WhatsApp. Add staff whenever you like.</p></div>
    </div>
  </div>
</section>
${faqBlock(HOME.faq)}
<section class="alt">
  <div class="wrap">
    <div class="sec-head reveal"><span class="eyebrow">Guides</span><h2>Run a better mobile shop</h2></div>
    <div class="bento">${GUIDES.map((g) => `<a class="card span-2 half reveal" href="/guides/${g.slug}"><span class="badge-ic">${icon('book-open')}</span><h3>${esc(g.h1)}</h3><p>${esc(g.lead)}</p><span class="more">Read guide ${icon('arrow-right')}</span></a>`).join('')}</div>
  </div>
</section>
${band()}
` + footer();
  write('/', html, { priority: '1.0' });
}

// ---------------------------------------------------------------- feature pages
for (const f of FEATURES) {
  const trail = [['Home', '/'], ['Features', '/features'], [f.menu, `/${f.slug}`]];
  const html = head({ title: f.title, description: f.description, path: `/${f.slug}`, ld: [ORG, APPLD, crumbsLd(trail), faqLd(f.faq)], image: f.shot })
    + header('features') + `
<section class="phero">
  <div class="wrap">
    ${crumbs(trail)}
    <h1>${esc(f.h1)}</h1>
    <p class="lead">${esc(f.lead)}</p>
    <div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">Get started ${icon('arrow-right')}</a><a class="btn btn-lg" href="/pricing">Pricing</a></div>
    ${frame(f.shot, { eager: true })}
  </div>
</section>
<section><div class="wrap">${rowsBlock(f.rows)}</div></section>
${f.table ? tableBlock(f.table) : ''}
${faqBlock(f.faq, `${esc(f.menu)}: common questions`)}
<section class="alt"><div class="wrap"><div class="sec-head reveal"><span class="eyebrow">Related</span><h2>Works together with</h2></div><div class="bento">${f.related.map((s) => featureCard(F[s], { cls: 'span-2 half' })).join('')}</div></div></section>
${guideCards(f.slug)}
${band()}
` + footer();
  write(`/${f.slug}`, html, { priority: '0.9' });
}

// ---------------------------------------------------------------- features hub
{
  const trail = [['Home', '/'], ['Features', '/features']];
  const html = head({ title: 'Features – Mobile Shop Billing, IMEI Stock, GST & Accounts', description: 'All MobileShopBill features: IMEI billing, used-phone purchase with ID proof, GST bills, stock audit, accessories, repairs, party ledger and profit reports.', path: '/features', pageType: 'CollectionPage', ld: [ORG, APPLD, crumbsLd(trail), itemListLd(FEATURES.map((x) => [x.menu, `/${x.slug}`]), 'MobileShopBill features')] })
    + header('features') + `
<section class="phero"><div class="wrap">${crumbs(trail)}<h1>Everything a mobile shop needs, <span class="grad-text">in one app</span></h1><p class="lead">From buying a used phone at the counter to the month-end report for your CA.</p><div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">Create your shop ${icon('arrow-right')}</a></div></div></section>
<section style="padding-top:40px"><div class="wrap"><div class="bento">
${FEATURES.map((f, i) => featureCard(f, { cls: i < 2 ? 'span-3' : 'span-2 half', peek: i < 2 })).join('')}
<div class="card span-3 reveal"><span class="badge-ic">${icon('wifi-off')}</span><h3>Keeps working on a weak connection</h3><p>Records are kept on the device too, so a slow or dropped connection does not stop billing. Everything syncs when you are back online.</p></div>
<div class="card span-3 reveal"><span class="badge-ic">${icon('file-spreadsheet')}</span><h3>Excel &amp; PDF everywhere</h3><p>Sales and purchase registers, stock, ledgers and reports export to colour-coded Excel and print-ready PDF.</p></div>
</div></div></section>
${band()}
` + footer();
  write('/features', html, { priority: '0.9' });
}

// ---------------------------------------------------------------- solutions (who it is for)
for (const x of SOLUTIONS) {
  const trail = [['Home', '/'], ['Solutions', '/solutions'], [x.menu, `/${x.slug}`]];
  const html = head({ title: x.title, description: x.description, path: `/${x.slug}`, ld: [ORG, APPLD, crumbsLd(trail), faqLd(x.faq)], image: x.shot, page: { audience: { '@type': 'BusinessAudience', audienceType: x.menu, geographicArea: { '@type': 'Country', name: 'India' } } } })
    + header('solutions') + `
<section class="phero">
  <div class="wrap">
    ${crumbs(trail)}
    <h1>${esc(x.h1)}</h1>
    <p class="lead">${esc(x.lead)}</p>
    <div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">Get started ${icon('arrow-right')}</a><a class="btn btn-lg" href="/download">Get the app</a></div>
    ${frame(x.shot, { eager: true })}
  </div>
</section>
<section><div class="wrap"><div class="bento">${x.points.map(([t, list]) => `<div class="card span-2 half reveal"><h3 style="margin-top:0">${esc(t)}</h3>${ticks(list)}</div>`).join('')}</div></div></section>
${faqBlock(x.faq, 'Common questions')}
${guideCards(x.slug)}
${x.related ? `<section class="alt"><div class="wrap"><div class="sec-head reveal"><span class="eyebrow">Related</span><h2>Works together with</h2></div><div class="bento">${x.related.map((r) => featureCard(F[r], { cls: 'span-2 half' })).join('')}</div></div></section>` : ''}
${band()}
` + footer();
  write(`/${x.slug}`, html, { priority: '0.9' });
}
{
  const trail = [['Home', '/'], ['Solutions', '/solutions']];
  const list = [...SOLUTIONS, F['mobile-accessories-billing'], F['mobile-repair-shop-software'], F['second-hand-mobile-purchase']];
  const html = head({ title: 'Billing Software for Mobile, Accessories, Laptop & Electronics Shops', description: 'One app for every gadget shop: mobile shops, used-phone dealers, accessories, repair, laptop & computer, electronics shops and wholesalers.', path: '/solutions', pageType: 'CollectionPage', ld: [ORG, APPLD, crumbsLd(trail), itemListLd(list.map((x) => [x.menu, `/${x.slug}`]), 'Billing software by type of shop')] })
    + header('solutions') + `
<section class="phero"><div class="wrap">${crumbs(trail)}<h1>One app for <span class="grad-text">every gadget shop</span></h1><p class="lead">Phones by IMEI, laptops and electronics by serial number, accessories by quantity, all with GST bills, ledgers and real profit.</p><div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">Create your shop ${icon('arrow-right')}</a></div></div></section>
<section style="padding-top:40px"><div class="wrap"><div class="bento">${list.map((x) => featureCard(x, { cls: 'span-2 half' })).join('')}</div></div></section>
${band()}
` + footer();
  write('/solutions', html, { priority: '0.8' });
}

// ---------------------------------------------------------------- download / install
{
  const trail = [['Home', '/'], ['Download', '/download']];
  const html = head({ title: DOWNLOAD.title, description: DOWNLOAD.description, path: '/download', ld: [ORG, APPLD, crumbsLd(trail), faqLd(DOWNLOAD.faq), howToLd('How to install the MobileShopBill app', DOWNLOAD.description, DOWNLOAD.steps, { totalTime: 'PT1M', image: `${SITE}/assets/shots/mobile-dashboard.webp` })], image: 'mobile-dashboard' })
    + header('download') + `
<section class="phero"><div class="wrap">${crumbs(trail)}<h1>${esc(DOWNLOAD.h1)}</h1><p class="lead">${esc(DOWNLOAD.lead)}</p><div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">${icon('download')} Open &amp; install the app</a></div></div></section>
<section style="padding-top:32px"><div class="wrap"><div class="steps">${DOWNLOAD.steps.map(([t, list]) => `<div class="card reveal"><span class="badge-ic">${icon(/iPhone/.test(t) ? 'smartphone' : /Windows/.test(t) ? 'monitor' : 'tablet-smartphone')}</span><h3>${esc(t)}</h3><ol class="prose" style="padding-left:18px;margin:10px 0 0;font-size:15px">${list.map((li) => `<li>${esc(li)}</li>`).join('')}</ol></div>`).join('')}</div></div></section>
<section><div class="wrap"><div class="row reveal"><div class="txt"><h2>Works like an app, everywhere</h2><p>Your own icon on the home screen, full screen without the browser bar, fast start, and it keeps working when the network is weak. Updates arrive on their own.</p>${ticks(['Android, iPhone, iPad, Windows, Mac and Chromebook', 'Same shop on every device, always in sync', 'A few MB, not hundreds'])}</div><div class="shot" style="max-width:340px;margin:0 auto"><div class="shot-bar"><i></i><i></i><i></i></div>${img('mobile-dashboard')}</div></div></div></section>
${faqBlock(DOWNLOAD.faq, 'App questions')}
${band()}
` + footer();
  write('/download', html, { priority: '0.8' });
}

// ---------------------------------------------------------------- Hindi / Gujarati
for (const L of Object.values(LANG)) {
  const html = head({ title: L.title, description: L.description, path: L.path, lang: L.lang, alternates: HOME_ALTS, ld: [ORG, APPLD, faqLd(L.faq)], page: { translationOfWork: { '@id': `${url('/')}#page` } } })
    + header('home') + `
<section class="hero" lang="${L.lang.slice(0, 2)}">
  <div class="wrap">
    <div class="hero-in">
      <a class="pill pill-secure" href="/#security"><em>${icon('shield-check')}${esc(L.secure)}</em> ${esc(L.pill)}</a>
      <h1>${esc(L.h1)}</h1>
      <p class="lead">${esc(L.lead)}</p>
      <div class="cta"><a class="btn btn-lg btn-brand" href="${APP}">${esc(L.cta)} ${icon('arrow-right')}</a><a class="btn btn-lg" href="/">${esc(L.more)}</a></div>
      <div class="fine">${L.fine.map((t) => `<span>${icon('circle-check')}${esc(t)}</span>`).join('')}</div>
    </div>
    <div class="fade">${frame('dashboard', { eager: true, phone: 'mobile-dashboard' })}</div>
  </div>
</section>
<section class="alt" lang="${L.lang.slice(0, 2)}"><div class="wrap"><div class="sec-head reveal"><h2>${esc(L.featuresTitle)}</h2></div><div class="bento">${L.features.map(([t, d], i) => `<a class="card span-2 half reveal" href="/${FEATURES[[0, 1, 2, 3, 4, 6][i]].slug}"><span class="badge-ic">${icon(FEATURES[[0, 1, 2, 3, 4, 6][i]].icon)}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></a>`).join('')}</div></div></section>
<div lang="${L.lang.slice(0, 2)}">${faqBlock(L.faq, esc(L.faqTitle))}</div>
<section lang="${L.lang.slice(0, 2)}"><div class="wrap"><div class="band reveal"><h2>${esc(L.band)}</h2><div class="cta"><a class="btn btn-lg btn-light" href="${APP}">${esc(L.cta)} ${icon('arrow-right')}</a></div></div></div></section>
` + footer();
  write(L.path, html, { priority: '0.8', alternates: HOME_ALTS });
}

// ---------------------------------------------------------------- pricing
{
  const trail = [['Home', '/'], ['Pricing', '/pricing']];
  const faq = [
    ['What does the launch plan include?', 'Every feature, for every shop, at ₹0 a month during launch. No card, no trial timer.'],
    ['Will the price change later?', 'We may add paid plans later for bigger shops or extra features. If we do, you will hear from us well in advance, and you can always export all your data.'],
    ['Is my shop data secure?', 'Yes. Your data travels over an encrypted connection, is stored encrypted on Google Cloud servers in Mumbai, India, and only the people your shop adds can open it.'],
    ['Is there a limit on bills or phones?', 'No fixed limit during launch. We only step in if an account is misused.'],
    ['How many staff can I add?', 'Add the people who work in your shop. Each signs in with their own Gmail or mobile number.'],
  ];
  const html = head({ title: 'Pricing – Mobile Shop Billing Software Plans | MobileShopBill', description: 'MobileShopBill pricing: the launch plan includes IMEI billing, stock, GST bills, accessories, repairs, accounts, staff and exports at ₹0 a month. No card needed.', path: '/pricing', ld: [ORG, APPLD, crumbsLd(trail), faqLd(faq)] })
    + header('pricing') + `
<section class="phero"><div class="wrap">${crumbs(trail)}<h1>Simple, honest <span class="grad-text">pricing</span></h1><p class="lead">The full app for every mobile shop on the launch plan. No card, no trial timer, and your data stays fully secure.</p></div></section>
<section style="padding-top:32px"><div class="wrap"><div class="price-grid">
  <div class="card dark price reveal"><span class="eyebrow" style="color:#8fb3ff">Launch plan</span><h2 style="font-size:24px">Everything included</h2><div class="amt">₹0 <small>/ month</small></div><p>For new and used phone shops of any size.</p>
    ${ticks(['IMEI billing with barcode scan and Scan many', 'Used-phone purchase with seller ID proof', 'GST bills, GST report, sales & purchase registers', 'Stock, labels and stock audit', 'Accessories, repairs, returns', 'Party ledger, cash & bank, expenses, profit', 'Staff with roles and activity log'])}
    <div class="cta" style="justify-content:flex-start"><a class="btn btn-lg btn-light" style="background:#fff;color:var(--navy);border:0" href="${APP}">Create your shop ${icon('arrow-right')}</a></div></div>
  <div class="card price reveal"><span class="eyebrow">Good to know</span><h2 style="font-size:24px">Your data is fully secure</h2>
    ${ticks(['Encrypted connection and encrypted storage', 'Stored on Google Cloud servers in Mumbai, India', 'Each shop’s data is kept private to its team', 'Your data is yours: export to Excel / PDF anytime', 'Advance notice before any future paid plan'])}
  </div>
</div></div></section>
${faqBlock(faq, 'Pricing questions')}
${band()}
` + footer();
  write('/pricing', html, { priority: '0.8' });
}

// ---------------------------------------------------------------- guides
{
  const trail = [['Home', '/'], ['Guides', '/guides']];
  const html = head({ title: 'Guides for Mobile Shop Owners – Billing, GST, Stock & Used Phones', description: 'Practical guides for mobile shop owners: checking used phones before buying, GST on mobile phones, and stock management with IMEI tracking.', path: '/guides', pageType: 'CollectionPage', ld: [ORG, APPLD, crumbsLd(trail), itemListLd(GUIDES.map((g) => [g.h1, `/guides/${g.slug}`]), 'Guides for mobile shop owners')], page: { about: KNOWS_ABOUT.slice(0, 8).map((name) => ({ '@type': 'Thing', name })) } })
    + header('guides') + `
<section class="phero"><div class="wrap">${crumbs(trail)}<h1>Guides for mobile shop owners</h1><p class="lead">Practical, plain-language guides to run a safer and more profitable phone shop.</p></div></section>
<section style="padding-top:32px"><div class="wrap"><div class="bento">${GUIDES.map((g) => `<a class="card span-2 half reveal" href="/guides/${g.slug}"><span class="badge-ic">${icon('book-open')}</span><h3>${esc(g.h1)}</h3><p>${esc(g.description)}</p><span class="more">${esc(g.read)} ${icon('arrow-right')}</span></a>`).join('')}</div></div></section>
${band()}
` + footer();
  write('/guides', html, { priority: '0.7' });

  for (const g of GUIDES) {
    const p = `/guides/${g.slug}`;
    const t = [...trail, [g.h1.split(':')[0], p]];
    const body = fill(g.body);
    const article = {
      '@type': 'Article', headline: g.h1.slice(0, 110), description: g.description, articleSection: 'Guides', inLanguage: 'en-IN',
      datePublished: CONFIG.launched, dateModified: CONFIG.updated, wordCount: words(body), isAccessibleForFree: true,
      author: { '@type': 'Organization', '@id': `${SITE}/#org`, name: NAME, url: `${SITE}/` }, publisher: { '@id': `${SITE}/#org` },
      mainEntityOfPage: { '@id': `${url(p)}#page` }, isPartOf: { '@id': `${url('/guides')}#page` },
      image: [{ '@type': 'ImageObject', url: `${SITE}/assets/og-cover.jpg`, width: 1200, height: 630 }, { '@type': 'ImageObject', url: `${SITE}/assets/shots/dashboard.webp`, width: 1600, height: 1000 }],
      ...(KEYWORDS[p] ? { keywords: KEYWORDS[p].join(', '), about: KEYWORDS[p].slice(0, 2).map((name) => ({ '@type': 'Thing', name })) } : {}),
      mentions: [{ '@id': `${SITE}/#app` }, ...(GUIDE_LINKS[g.slug] || []).map((sl) => ({ '@type': 'WebPage', name: F[sl].menu, url: url(`/${sl}`) }))],
    };
    const html = head({ title: g.title, description: g.description, path: p, type: 'article', ld: [ORG, APPLD, crumbsLd(t), article] })
      + header('guides') + `
<section class="phero"><div class="wrap">${crumbs(t)}<h1>${esc(g.h1)}</h1><p class="lead">${esc(g.lead)}</p><p class="meta">${esc(g.read)} · Updated ${new Date(CONFIG.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div></section>
<section style="padding-top:24px"><div class="wrap"><article class="prose">${body}</article></div></section>
${GUIDE_LINKS[g.slug] ? `<section class="alt"><div class="wrap"><div class="sec-head reveal"><span class="eyebrow">In the app</span><h2>Do this in MobileShopBill</h2></div><div class="bento">${GUIDE_LINKS[g.slug].map((sl) => featureCard(F[sl], { cls: 'span-2 half' })).join('')}</div></div></section>` : ''}
${band('Keep clean records for every phone', 'MobileShopBill saves the IMEI, cost, seller ID and bill of every handset, kept fully secure for your shop.')}
` + footer();
    write(p, html, { priority: '0.6' });
  }
}

// ---------------------------------------------------------------- about, contact, legal
const simple = (key, p, meta, h1, lead, active) => {
  const t = [['Home', '/'], [h1.replace(/<[^>]+>/g, ''), p]];
  const html = head({ title: meta.title, description: meta.description, path: p, pageType: key === 'about' ? 'AboutPage' : 'WebPage', ld: key === 'about' ? [ORG, APPLD, crumbsLd(t)] : [ORG, crumbsLd(t)], page: key === 'about' ? { mainEntity: { '@id': `${SITE}/#org` } } : { about: { '@id': `${SITE}/#org` } } }) + header(active) + `
<section class="phero"><div class="wrap">${crumbs(t)}<h1>${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></section>
<section style="padding-top:24px"><div class="wrap"><article class="prose">${fill(meta.body)}</article></div></section>
${key === 'about' ? band() : ''}
` + footer();
  write(p, html, { priority: key === 'about' ? '0.6' : '0.3' });
};
simple('about', '/about', ABOUT, 'Built for <span class="grad-text">mobile shops</span>, only', 'Billing software that finally understands phones, IMEIs and the way a phone shop does business.', 'about');
simple('privacy', '/privacy', PRIVACY, 'Privacy Policy', `Last updated ${new Date(CONFIG.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, '');
simple('terms', '/terms', TERMS, 'Terms of Service', `Last updated ${new Date(CONFIG.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, '');

{
  const trail = [['Home', '/'], ['Contact', '/contact']];
  const html = head({ title: 'Contact MobileShopBill – Help with Mobile Shop Billing Software', description: 'Get help with MobileShopBill: e-mail support, getting started and questions about billing, IMEI stock and GST for your mobile shop.', path: '/contact', pageType: 'ContactPage', ld: [ORG, crumbsLd(trail)], page: { about: { '@id': `${SITE}/#org` }, mainEntity: { '@id': `${SITE}/#org` } } })
    + header('contact') + `
<section class="phero"><div class="wrap">${crumbs(trail)}<h1>We’re here to help</h1><p class="lead">Questions about setting up your shop, moving from another software or a feature you need? Write to us.</p></div></section>
<section style="padding-top:32px"><div class="wrap"><div class="contact">
  <a class="card reveal" href="mailto:${CONFIG.email}"><span class="badge-ic">${icon('mail')}</span><h3>E-mail support</h3><p>${CONFIG.email}<br>We usually reply within one working day.</p><span class="more">Write to us ${icon('arrow-right')}</span></a>
  <a class="card reveal" href="${APP}"><span class="badge-ic">${icon('store')}</span><h3>Start your shop</h3><p>Sign in with Google or mobile OTP and create your shop in under a minute.</p><span class="more">Create your shop ${icon('arrow-right')}</span></a>
  <a class="card reveal" href="/guides"><span class="badge-ic">${icon('book-open')}</span><h3>Guides</h3><p>Used-phone checks, GST basics and stock tips for mobile shops.</p><span class="more">Read guides ${icon('arrow-right')}</span></a>
</div></div></section>
` + footer();
  write('/contact', html, { priority: '0.5' });
}

// 404
write('/404', head({ title: `Page not found – ${NAME}`, description: 'This page does not exist.', path: '/404', noindex: true }) + header('') + `
<section class="phero" style="padding-bottom:96px"><div class="wrap"><h1>Page not found</h1><p class="lead">The page you are looking for has moved or never existed.</p><div class="cta"><a class="btn btn-lg btn-dark" href="/">Go to home</a><a class="btn btn-lg" href="${APP}">Open the app</a></div></div></section>
` + footer(), { sitemap: false });

// ---------------------------------------------------------------- assets, sitemap, robots, manifest
fs.rmSync(path.join(OUT, 'assets'), { recursive: true, force: true });
fs.cpSync(path.join(here, 'assets'), path.join(OUT, 'assets'), { recursive: true });
fs.cpSync(path.join(root, 'public/brand'), path.join(OUT, 'brand'), { recursive: true });
fs.rmSync(path.join(OUT, 'site.webmanifest'), { force: true });
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.map((x) => `  <url><loc>${x.loc}</loc><lastmod>${CONFIG.updated}</lastmod><priority>${x.priority}</priority>${(x.alternates || []).map(([l, ap]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${url(ap)}"/>`).join('')}</url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, `${CONFIG.indexNowKey}.txt`), CONFIG.indexNowKey);
console.log(`site: ${pages.length} pages + 404 → ${path.relative(root, OUT)}`);
