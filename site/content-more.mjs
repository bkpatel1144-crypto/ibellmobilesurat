// MobileShopBill marketing site - "Solutions" (who it is for), more guides, Hindi / Gujarati pages.
// Keep every claim true to the app: devices are tracked by IMEI or any serial number, accessories by quantity or serial.

// ---------------------------------------------------------------- solutions (industry & intent pages)
export const SOLUTIONS = [
  {
    slug: 'secure-billing-software-for-mobile-shop',
    icon: 'shield-check',
    menu: 'Secure billing software',
    short: 'Your data, fully secure',
    title: 'Secure Billing Software for Mobile Shop – IMEI, GST & Stock',
    description: 'Secure billing software for mobile shops: encrypted, private to your shop and stored in India. IMEI billing, GST invoices, used-phone purchase, stock and profit.',
    h1: 'Secure billing software for mobile shops, with nothing held back',
    lead: 'Your bills, IMEIs, customer details and profit are business secrets. MobileShopBill keeps them encrypted, private to your shop and always yours to export.',
    shot: 'dashboard',
    points: [
      ['Your data is fully secure', ['Encrypted connection (HTTPS) and encrypted storage on Google Cloud', 'Stored on servers in Mumbai, India', 'Each shop’s data is kept separate; only the people you add can open it', 'You choose what each staff member can see and do', 'Every change is recorded in the activity log', 'Export or back up everything to Excel or PDF anytime']],
      ['Everything included', ['IMEI / serial billing with barcode scan', 'Used-phone purchase with seller ID proof', 'GST invoices, GST report, sales & purchase registers', 'Accessories by quantity or serial', 'Stock audit, labels, repairs, returns', 'Party ledger, cash & bank, expenses, profit', 'Staff logins with permissions']],
      
    ],
    faq: [
      ['Is there a limit on bills, phones or staff?', 'No fixed limit during launch. We only act if an account is misused.'],
      ['Do I need to download anything?', 'No. It runs in the browser on Android, iPhone, Windows and Mac. You can install it to the home screen like an app from inside the browser.'],
      ['How is my shop data kept secure?', 'Your data travels over an encrypted connection and is stored encrypted on Google Cloud (Firebase) servers in Mumbai, India. Security rules keep each shop’s data private to the people that shop adds, and you can export everything to Excel or PDF anytime.'],
    ],
  },
  {
    slug: 'refurbished-mobile-shop-software',
    icon: 'refresh-ccw',
    menu: 'Used & refurbished phones',
    short: 'Buy, repair, resell',
    title: 'Second-Hand & Refurbished Mobile Shop Software – Buy, Repair, Resell',
    description: 'For second-hand and refurbished phone shops: buy used phones with seller ID, track battery health and repairs per IMEI, and see real profit on every resale.',
    h1: 'Software for second-hand and refurbished phone shops',
    lead: 'Buying from walk-in sellers, repairing, and reselling with warranty: every step recorded against the phone’s IMEI, so your profit and your records are always clean.',
    shot: 'stock',
    points: [
      ['Buy safely', ['Seller name, mobile and ID proof photo/PDF on every purchase', 'Battery health, condition, colour and variant per phone', 'Find who sold you any phone from its IMEI']],
      ['Repair and resell', ['Send a phone for repair and add the cost to that phone', 'Sell with your own warranty printed on the bill', 'See the true margin on each handset after repairs']],
      ['Stay in control', ['Phones sitting longest in stock, so you can price them to move', 'Returns from customers and back to dealers update everything', 'IMEI timeline for police or warranty questions']],
    ],
    faq: [
      ['Can I record the seller’s ID proof?', 'Yes. Take a photo or attach a PDF of the seller’s ID on the purchase. It stays attached to that IMEI.'],
      ['Does it work for refurbished phones I buy in lots?', 'Yes. One purchase can hold many phones from one dealer, each with its own IMEI, condition and cost.'],
    ],
    related: ['second-hand-mobile-purchase', 'mobile-repair-shop-software', 'imei-billing-software'],
  },
  {
    slug: 'mobile-wholesale-billing-software',
    icon: 'truck',
    menu: 'Wholesalers & distributors',
    short: 'Bulk scan, dealer credit',
    title: 'Mobile Wholesale & Distributor Billing Software – Bulk IMEI Scan',
    description: 'Billing for mobile wholesalers and distributors: scan many IMEIs into one bill, give dealers credit, track part payments and ledgers, export GST registers.',
    h1: 'Billing for mobile wholesalers and distributors',
    lead: 'Sell twenty phones to a retailer in one bill without touching the screen between scans, give credit, and always know which dealer owes what.',
    shot: 'sales',
    points: [
      ['Bulk billing', ['“Scan many”: scan IMEI after IMEI into one bill', 'Duplicates and phones not in stock are flagged instantly', 'Phones and accessories on the same bill']],
      ['Dealer credit', ['Party ledger for every retailer and supplier', 'Part payments, advances and old dues', 'To receive / to pay on the dashboard']],
      ['Reports', ['Sales and purchase registers in Excel / PDF with every IMEI', 'GST report for your accountant', 'Brand-wise sales and profit']],
    ],
    faq: [
      ['Can several staff bill at the same time?', 'Yes. Each staff member signs in with their own Gmail or mobile number; everyone sees the same live stock.'],
      ['Can I give a retailer credit and take part payments?', 'Yes. Bills can be fully or partly unpaid, and payments can be received later against the party’s ledger.'],
    ],
    related: ['imei-billing-software', 'mobile-shop-accounting-software', 'gst-billing-software-for-mobile-shop'],
  },
  {
    slug: 'laptop-shop-billing-software',
    icon: 'laptop',
    menu: 'Laptop & computer shops',
    short: 'Serial-number stock',
    title: 'Laptop & Computer Shop Billing Software – Serial Number Stock & GST',
    description: 'Billing and stock for laptop & computer shops: every laptop by serial number, used laptops with seller ID, warranty, GST bills and profit per unit.',
    h1: 'Billing and stock for laptop and computer shops',
    lead: 'Every laptop, desktop and tablet tracked by its serial number, from the day you buy it to the day you sell it, with warranty, GST and real profit per unit.',
    shot: 'stock',
    points: [
      ['Serial-number stock', ['Add laptops, tablets and monitors by serial number (barcode scan works)', 'Brand, model, configuration and condition per unit', 'Live stock value at cost']],
      ['New and used', ['Buy used laptops with the seller’s ID proof', 'Add repair or upgrade costs to the unit', 'Sell with your own warranty on the bill']],
      ['Accessories and GST', ['Mice, keyboards, bags, chargers by quantity or serial', 'GST bills with HSN (laptops usually fall under 8471)', 'Sales & purchase registers in Excel / PDF']],
    ],
    faq: [
      ['Laptops do not have an IMEI. Does that matter?', 'No. The IMEI field accepts any serial number, so laptops, tablets and other electronics are tracked by their serial just like phones are by IMEI.'],
      ['Can I enter brands that are not phone brands?', 'Yes. Brand and model can be any text you type: Dell, HP, Lenovo, Apple, Asus or anything else.'],
    ],
    related: ['electronics-shop-billing-software', 'mobile-shop-stock-management', 'gst-billing-software-for-mobile-shop'],
  },
  {
    slug: 'electronics-shop-billing-software',
    icon: 'tablet-smartphone',
    menu: 'Electronics shops',
    short: 'Tablets, watches, audio…',
    title: 'Electronics Shop Billing Software – Serial Number, Warranty & GST',
    description: 'Billing for electronics shops selling tablets, laptops, smartwatches, earbuds and cameras: serial-number stock, warranty, GST bills, returns and profit.',
    h1: 'Billing for electronics shops that sell serial-numbered products',
    lead: 'Phones, tablets, laptops, smartwatches, earbuds, speakers, cameras and gaming consoles: track each unit by serial number and each small item by quantity.',
    shot: 'accessories',
    points: [
      ['Every unit traceable', ['Serial number or IMEI for every costly item', 'Warranty printed on the bill and kept per serial', 'Full history of each unit: bought, sold, returned']],
      ['Small items too', ['Cables, covers, glass and batteries by quantity', 'Low-stock alerts', 'Barcode labels']],
      ['Money', ['GST bills, registers and GST report', 'Customer and supplier ledgers', 'Profit per item and per brand']],
    ],
    faq: [
      ['Is it only for mobile phones?', 'It started with mobile shops, so phones get the most features, but any product with a serial number can be stocked, billed and traced the same way.'],
      ['Can I sell large appliances?', 'You can bill any item with a serial number. The app is designed for phone and gadget shops, so screens use words like “phone” and “IMEI / serial”.'],
    ],
    related: ['laptop-shop-billing-software', 'mobile-accessories-billing', 'imei-billing-software'],
  },
];

// ---------------------------------------------------------------- download / install
export const DOWNLOAD = {
  title: 'Download MobileShopBill App – Android, iPhone & Windows',
  description: 'Install the MobileShopBill billing app on Android, iPhone, iPad, Windows or Mac in seconds, straight from the browser. Small, secure, and keeps working on a weak connection.',
  h1: 'Get the MobileShopBill app',
  lead: 'No Play Store wait and no big download. Open MobileShopBill in your browser and install it to your home screen or desktop in two taps.',
  steps: [
    ['Android (Chrome)', ['Open mobileshopbill.com/app and sign in', 'Tap “Install app” when MobileShopBill offers it, or Chrome menu ⋮ → “Install app” / “Add to Home screen”']],
    ['iPhone & iPad (Safari)', ['Open mobileshopbill.com/app in Safari', 'Tap Share → “Add to Home Screen” → Add']],
    ['Windows & Mac (Chrome or Edge)', ['Open mobileshopbill.com/app', 'Click the install icon in the address bar, or menu → “Install MobileShopBill”']],
  ],
  faq: [
    ['Is it a real app?', 'It is a progressive web app (PWA): it gets its own icon, opens full screen without the browser bar, starts fast and keeps working on a weak connection. Updates arrive automatically.'],
    ['How much space does it take?', 'Very little, a few megabytes, because it does not bundle a whole browser like many apps do.'],
    ['Is there a Play Store version?', 'Not yet. Installing from the browser gives you the same app today.'],
  ],
};

// ---------------------------------------------------------------- more guides
export const MORE_GUIDES = [
  {
    slug: 'mobile-shop-bill-format',
    title: 'Mobile Shop Bill Format (GST & Non-GST) with Sample',
    h1: 'Mobile shop bill format: what to include (with sample)',
    description: 'A clear mobile shop bill format for GST and non-GST shops: shop details, IMEI, warranty, HSN, taxes, payment and terms, with a sample layout you can follow.',
    lead: 'What a proper bill from a mobile shop should show, for new phones, used phones and accessories.',
    read: '5 min read',
    body: `
<p>A good bill protects both you and your customer. It proves the sale, carries the warranty and lets you trace the phone later by its IMEI.</p>
<h2>Top of the bill</h2>
<ul><li>Shop name, address, mobile number and logo</li><li>GSTIN (if registered) and “Tax Invoice”; otherwise “Bill of Supply” / “Cash Memo”</li><li>Bill number (in a continuous series) and date</li></ul>
<h2>Customer</h2>
<ul><li>Name and mobile number</li><li>Address and GSTIN for business buyers (needed for them to claim tax credit)</li></ul>
<h2>Items</h2>
<table><tr><th>Column</th><th>Example</th></tr>
<tr><td>Description</td><td>Samsung Galaxy S23 8/256GB Green (Used)</td></tr>
<tr><td>IMEI / Serial</td><td>3540120082278xx / 3540120082357xx</td></tr>
<tr><td>HSN</td><td>8517 (phones), 8504 (chargers), 3926 (covers)…</td></tr>
<tr><td>Qty × Rate</td><td>1 × ₹36,500</td></tr>
<tr><td>Warranty</td><td>6 months shop warranty</td></tr>
<tr><td>Taxable value + GST</td><td>Shown per line or in the summary for a GST invoice</td></tr></table>
<h2>Totals and payment</h2>
<ul><li>Subtotal, discount, taxable value, CGST + SGST or IGST, round-off and grand total</li><li>Amount in words</li><li>Paid by (cash / UPI / card / bank), amount received and balance due</li></ul>
<h2>Terms that save arguments</h2>
<ul><li>Warranty terms (what is covered, physical / liquid damage excluded, etc.)</li><li>Return policy</li><li>For used phones: “sold in working condition as checked by the customer”</li></ul>
<div class="note">GST invoice rules are set by law and change from time to time. Confirm the exact requirements for your shop with your CA.</div>
<p>MobileShopBill prints all of this automatically, including IMEI and warranty, and shares the bill on WhatsApp. See <a href="/gst-billing-software-for-mobile-shop">GST billing for mobile shops</a>.</p>
`,
  },
  {
    slug: 'what-is-imei-number',
    title: 'What Is an IMEI Number? How to Find & Check It',
    h1: 'What is an IMEI number, and how to find and check it',
    description: 'IMEI explained for shop owners: what the 15 digits mean, how to find it (*#06#, box, settings), dual-SIM IMEIs, IMEI vs serial, and checking a blocked IMEI.',
    lead: 'Everything a phone shop needs to know about the 15-digit number that identifies every phone.',
    read: '5 min read',
    body: `
<p><b>IMEI</b> (International Mobile Equipment Identity) is a 15-digit number that identifies a mobile phone on cellular networks. Every phone has its own; dual-SIM phones usually have two.</p>
<h2>How to find the IMEI</h2>
<ul><li>Dial <b>*#06#</b>: the IMEI(s) appear on screen</li><li>Settings → About phone (Android) or Settings → General → About (iPhone)</li><li>The sticker on the box, and on some phones the SIM tray</li></ul>
<p>The IMEI on the screen should match the box and the bill. A mismatch is a warning sign when buying a used phone.</p>
<h2>What the digits mean</h2>
<ul><li>The first 8 digits are the <b>TAC</b> (Type Allocation Code): they identify the make and model</li><li>The next 6 digits are the unit’s own serial</li><li>The last digit is a check digit calculated from the others</li></ul>
<h2>IMEI vs serial number</h2>
<p>The IMEI identifies the phone on mobile networks. The manufacturer’s serial number is a separate code used for warranty. Tablets without SIM and laptops have only a serial number, which is why good shop software lets you track by IMEI <i>or</i> serial.</p>
<h2>How to check whether an IMEI is blocked</h2>
<p>In India, lost and stolen phones are reported on the Department of Telecommunications’ <b>Sanchar Saathi</b> portal (CEIR). Use its official website or app to check an IMEI before you buy a used phone.</p>
<h2>Why shops should record IMEIs</h2>
<ul><li>Trace any phone you sold, for warranty or police questions</li><li>Stop selling the same phone twice by mistake</li><li>Know the exact cost and profit of each handset</li></ul>
<p>MobileShopBill records IMEI 1, IMEI 2 and serial on every purchase and bill. See <a href="/imei-billing-software">IMEI billing</a> and our <a href="/guides/check-used-phone-before-buying">used-phone checklist</a>.</p>
`,
  },
  {
    slug: 'how-to-start-mobile-shop-business',
    title: 'How to Start a Mobile Shop Business in India (Checklist)',
    h1: 'How to start a mobile shop business in India',
    description: 'A practical checklist to start a mobile phone shop in India: choosing new or used phones, registrations (GST, shop licence), suppliers, accessories, billing and stock control.',
    lead: 'A practical, step-by-step checklist for opening a new or second-hand mobile shop.',
    read: '7 min read',
    body: `
<div class="note">Registrations and limits differ by state and change over time. Check the current rules with your CA or local municipal office.</div>
<h2>1. Decide what you will sell</h2>
<p>New phones, second-hand phones, accessories, repairs, or a mix. Used phones and accessories usually carry better margins than new phones; repairs bring repeat walk-ins. Most successful small shops combine two or three of these.</p>
<h2>2. Location</h2>
<p>Footfall matters more than size. Markets near colleges, bus stands and busy residential areas work well. Check nearby competition and rent against expected sales.</p>
<h2>3. Registrations</h2>
<ul><li><b>Shop & Establishment registration</b> under your state’s law (through the state labour department / local body)</li><li><b>Trade licence</b> from the municipal corporation, where required</li><li><b>GST registration</b>: required once turnover crosses the threshold for goods (₹40 lakh in most states, lower in some), and for some other cases. Many shops register early to claim input tax credit and to sell to businesses</li><li><b>Udyam (MSME) registration</b>: optional, no fee, and useful for loans and schemes</li><li>A current account in the shop’s name and a UPI QR</li></ul>
<h2>4. Suppliers</h2>
<p>Build relations with two or three distributors for new phones and accessories. For used phones, decide your buying process: checks, ID proof and price rules. Our <a href="/guides/check-used-phone-before-buying">used-phone checklist</a> helps.</p>
<h2>5. Accessories</h2>
<p>Tempered glass, covers, chargers, cables and earphones sell with almost every phone. Keep fast movers always in stock.</p>
<h2>6. Billing and stock from day one</h2>
<p>Start with proper bills and IMEI-wise stock from the first day. With <a href="/secure-billing-software-for-mobile-shop">secure billing software</a> it takes minutes and saves you from missing phones and guesswork later.</p>
<h2>7. Marketing</h2>
<ul><li>Create a Google Business Profile with photos and timings</li><li>WhatsApp your bills and offers to customers</li><li>Ask happy customers for Google reviews</li></ul>
`,
  },
  {
    slug: 'used-phone-pricing',
    title: 'How to Price Second-Hand Phones for Buying and Reselling',
    h1: 'How to price second-hand phones for buying and reselling',
    description: 'A simple method for mobile shops to decide buying and selling prices of used phones: market price, condition, battery health, repair cost, warranty and margin.',
    lead: 'A simple, repeatable way to decide what to pay for a used phone, and what to sell it for.',
    read: '5 min read',
    body: `
<h2>Start from the selling price, not the buying price</h2>
<p>First check what this exact model and variant sells for today in your area, in similar condition. Work backwards from that.</p>
<h2>Things that lower the value</h2>
<ul><li>Battery health (on iPhones, below about 85% many buyers ask for a discount)</li><li>Screen or body damage, replaced parts</li><li>Missing box, charger or bill</li><li>Older software support, or a model just replaced by a new launch</li></ul>
<h2>A simple formula</h2>
<p><b>Buying price = expected selling price − repair/parts cost − your warranty risk − your margin</b></p>
<p>Keep your target margin per price band (for example, a fixed amount for budget phones and a percentage for premium phones) and stick to it.</p>
<h2>Watch the days in stock</h2>
<p>Used phones lose value every month. A phone sitting for 60 days often earns less than one sold in a week at a slightly lower margin.</p>
<h2>Record the real cost</h2>
<p>Add repair costs to the phone so you see the true profit when it sells. MobileShopBill does this automatically and shows profit per handset. See <a href="/refurbished-mobile-shop-software">software for second-hand phone shops</a>.</p>
`,
  },
  {
    slug: 'mobile-accessories-business-tips',
    title: 'Mobile Accessories Shop: 8 Tips to Sell More',
    h1: 'Mobile accessories shop: 8 tips to sell more and track profit',
    description: 'Practical tips for mobile accessories shops: what to stock, bundling with phones, display, low-stock alerts, serial numbers for costly items, warranty and profit tracking.',
    lead: 'Accessories are small, but in many mobile shops they add a big share of the profit. Here is how to get more from them.',
    read: '5 min read',
    body: `
<h2>1. Stock the fast movers deep</h2><p>Tempered glass, covers, chargers and cables for the most sold models should never run out. Set a low-stock level per item.</p>
<h2>2. Bundle with every phone</h2><p>Offer glass + cover with every phone sale. Put accessories on the same bill so nothing is forgotten.</p>
<h2>3. Track costly items by serial number</h2><p>Branded adapters, earbuds, smartwatches and power banks should be tracked by serial with their warranty, just like phones.</p>
<h2>4. Track cheap items by quantity</h2><p>Covers and glass are best counted by quantity, not one by one.</p>
<h2>5. Know your margin per item</h2><p>Record purchase cost so reports show profit on accessories separately from phones.</p>
<h2>6. Display by phone model</h2><p>Customers look for “my phone’s cover”. Arrange by brand and model.</p>
<h2>7. Handle returns properly</h2><p>A returned charger must go back into stock, and its warranty claim must be traceable to its serial number.</p>
<h2>8. Count regularly</h2><p>Small items go missing easily. A quick weekly count catches problems early.</p>
<p>See <a href="/mobile-accessories-billing">accessories billing and stock</a> in MobileShopBill.</p>
`,
  },
  {
    slug: 'laptop-serial-number-stock',
    title: 'Laptop & Electronics Stock by Serial Number: How-To',
    h1: 'How to manage laptop and electronics stock by serial number',
    description: 'Why and how laptop, tablet and electronics shops should track every unit by serial number: purchase, labels, warranty, sale, returns and audits.',
    lead: 'For costly items, counting “5 × Dell Inspiron” is not enough. Here is how to track every unit.',
    read: '4 min read',
    body: `
<h2>Why serial numbers</h2>
<ul><li>Two laptops of the same model can have different costs, conditions and warranty dates</li><li>Warranty claims and returns are matched by serial number</li><li>Theft or mix-ups are spotted immediately</li></ul>
<h2>The process</h2>
<ol><li><b>At purchase:</b> scan or type the serial of each unit, with model, configuration, condition and cost</li><li><b>Label it:</b> print a barcode label with your own short code</li><li><b>At sale:</b> scan the serial so the exact unit goes on the bill with its warranty</li><li><b>Returns:</b> scan the serial to bring it back into stock (or send it back to the supplier)</li><li><b>Audit:</b> scan the shelf weekly and compare with the system</li></ol>
<p>MobileShopBill was built for phones (IMEI) but the same field takes any serial number, so it works for laptops, tablets and other electronics. See <a href="/laptop-shop-billing-software">laptop & computer shops</a>.</p>
`,
  },
  {
    slug: 'best-billing-software-for-mobile-shop',
    title: 'Best Billing Software for Mobile Shop: 2026 Checklist',
    h1: 'How to choose the best billing software for a mobile shop',
    description: 'A 2026 checklist to choose mobile shop billing software: IMEI tracking, used-phone purchase, GST, accessories, returns, staff permissions, mobile access, exports and price.',
    lead: 'General billing apps are made for every kind of business. Use this checklist to see whether one really fits a phone shop.',
    read: '6 min read',
    body: `
<p>Popular general-purpose billing apps in India (such as Vyapar, myBillBook or Marg) are built for many kinds of businesses. Whichever software you consider, including ours, check it against what a mobile shop needs every day.</p>
<h2>The checklist</h2>
<table><tr><th>Need</th><th>Question to ask</th></tr>
<tr><td>IMEI tracking</td><td>Is every phone a separate unit with IMEI 1, IMEI 2 and its own cost? Or is it just a quantity?</td></tr>
<tr><td>Scan billing</td><td>Can I scan an IMEI to bill? Several in a row?</td></tr>
<tr><td>Used-phone purchase</td><td>Can I record the seller and attach their ID proof?</td></tr>
<tr><td>Returns</td><td>Do sale and purchase returns update stock, ledger and profit together?</td></tr>
<tr><td>Accessories</td><td>Quantity for cheap items, serial number for costly ones?</td></tr>
<tr><td>GST</td><td>HSN, CGST/SGST/IGST, GST report, sales & purchase registers?</td></tr>
<tr><td>Profit</td><td>Is profit calculated from each phone’s real cost including repairs?</td></tr>
<tr><td>Staff</td><td>Separate logins and permissions? An activity log?</td></tr>
<tr><td>Access</td><td>Works on my phone at home as well as the shop computer?</td></tr>
<tr><td>Data</td><td>Can I export everything to Excel / PDF?</td></tr>
<tr><td>Price</td><td>What is locked behind a paid plan?</td></tr></table>
<h2>Try before you commit</h2>
<p>Enter a week of real purchases and sales. If anything feels forced, the software was not made for phone shops.</p>
<p>MobileShopBill was built for exactly this list, and it keeps <a href="/secure-billing-software-for-mobile-shop">your data fully secure</a>.</p>
`,
  },
  {
    slug: 'excel-vs-billing-software',
    title: 'Excel vs Billing Software for Mobile Shops',
    h1: 'Excel vs billing software for a mobile shop: when to switch',
    description: 'Is Excel enough for a mobile shop? Compare Excel and billing software for IMEI stock, bills, GST, dues and profit, and see the signs it is time to switch.',
    lead: 'Excel is a great start. Here is where it starts costing you money.',
    read: '4 min read',
    body: `
<h2>Where Excel works</h2><ul><li>A few phones a week, one person doing everything</li><li>Simple lists and monthly totals</li></ul>
<h2>Where it breaks</h2>
<ul><li><b>Stock goes wrong:</b> a sale typed in the bill but not removed from the stock sheet</li><li><b>No proper bills:</b> customers want a printed or WhatsApp bill with IMEI and warranty</li><li><b>Dues get lost:</b> part payments across sheets are hard to follow</li><li><b>Profit is a guess:</b> repairs and returns rarely make it into the calculation</li><li><b>Staff:</b> anyone can change anything, with no record</li><li><b>One computer:</b> you cannot check stock from home</li></ul>
<h2>Signs it is time to switch</h2>
<ul><li>More than 30 phones a month</li><li>More than one person billing</li><li>You buy used phones regularly</li><li>You have had a “missing phone” you could not explain</li></ul>
<p>Switching takes an afternoon: add current stock as opening stock and parties with their balances. MobileShopBill also exports back to Excel anytime. <a href="/app">Get started</a>.</p>
`,
  },
  {
    slug: 'mobile-repair-shop-business-tips',
    title: 'Mobile Repair Shop: Records, Pricing & Parts Stock',
    h1: 'Running a mobile repair shop: records, pricing and parts',
    description: 'Tips for mobile repair shops: what to record for every repair, pricing, parts stock, warranty on repairs, and selling accessories and used phones alongside.',
    lead: 'Good records turn a repair counter into a steady, trusted business.',
    read: '5 min read',
    body: `
<h2>Record every job</h2>
<ul><li>Customer name and mobile</li><li>Phone model and IMEI</li><li>Problem described by the customer and what you found</li><li>Estimate, advance taken and delivery date</li><li>Parts used and their cost</li></ul>
<h2>Price from parts + time + risk</h2>
<p>Repair price = parts cost + your time + a margin for risk (some parts fail early). Publish fixed prices for common jobs like screen and battery replacement per model.</p>
<h2>Parts stock</h2>
<p>Track costly parts (screens, batteries) by quantity per model and set low-stock levels for the most common ones.</p>
<h2>Warranty on repairs</h2>
<p>Write the warranty period and what it covers on the bill. Note the IMEI so a returning customer’s phone is easy to match.</p>
<h2>Sell alongside repairs</h2>
<p>Repair customers often buy glass, covers and chargers, and some sell or exchange old phones. MobileShopBill handles accessories billing, used-phone purchase and repair costs on your own stock. See <a href="/mobile-repair-shop-software">repairs</a>.</p>
`,
  },
  {
    slug: 'mobile-shop-stock-register-format',
    title: 'Mobile Shop Stock Register Format (IMEI-wise)',
    h1: 'Mobile shop stock register format (IMEI-wise)',
    description: 'The columns an IMEI-wise stock register for a mobile shop should have: purchase details, IMEI 1/2, condition, cost, sale details and profit, with a sample layout.',
    lead: 'The columns that make a phone stock register actually useful.',
    read: '3 min read',
    body: `
<h2>Columns to keep</h2>
<table><tr><th>Column</th><th>Why</th></tr>
<tr><td>Sr. / label code</td><td>Short code on the phone’s label</td></tr>
<tr><td>Purchase date, bill no., supplier / seller</td><td>Where it came from</td></tr>
<tr><td>Brand, model, variant, colour</td><td>What it is</td></tr>
<tr><td>IMEI 1, IMEI 2 / serial</td><td>Which exact unit</td></tr>
<tr><td>Condition, battery health</td><td>New / used details</td></tr>
<tr><td>Cost (incl. repairs)</td><td>True cost</td></tr>
<tr><td>Status</td><td>In stock / in repair / sold / returned</td></tr>
<tr><td>Sale date, bill no., customer, price</td><td>Where it went</td></tr>
<tr><td>Profit</td><td>Price − cost</td></tr></table>
<p>Keeping this by hand is slow and error-prone. MobileShopBill builds this register automatically from your purchases and sales and exports it to Excel and PDF. See <a href="/mobile-shop-stock-management">stock management</a>.</p>
`,
  },
];

// ---------------------------------------------------------------- Hindi / Gujarati home pages
export const LANG = {
  hi: {
    lang: 'hi-IN',
    path: '/hi',
    title: 'मोबाइल शॉप बिलिंग सॉफ्टवेयर (सुरक्षित) – IMEI, स्टॉक, GST',
    description: 'मोबाइल दुकान के लिए सुरक्षित बिलिंग सॉफ्टवेयर: IMEI स्कैन से बिल, पुराने फोन की खरीद ID के साथ, GST बिल, एक्सेसरीज़, उधारी खाता और मुनाफ़ा।',
    secure: 'सुरक्षित',
    pill: 'आपका डेटा पूरी तरह सुरक्षित, एन्क्रिप्टेड और सिर्फ़ आपकी शॉप के लिए',
    h1: 'मोबाइल शॉप के लिए बिलिंग और IMEI स्टॉक सॉफ्टवेयर',
    lead: 'एक स्कैन में फोन का बिल बनाइए, पुराने फोन बेचने वाले की ID के साथ खरीदिए, GST बिल बनाइए और रोज़ का असली मुनाफ़ा देखिए। एक्सेसरीज़, रिपेयर, लैपटॉप और इलेक्ट्रॉनिक्स शॉप के लिए भी।',
    cta: 'अपनी शॉप बनाइए',
    fine: ['कार्ड की ज़रूरत नहीं', 'Google या मोबाइल OTP से लॉगिन', 'कुछ इंस्टॉल नहीं करना'],
    featuresTitle: 'मोबाइल शॉप का हर काम, एक ऐप में',
    features: [
      ['IMEI बिलिंग', 'बारकोड या IMEI स्कैन करते ही फोन बिल में। एक साथ कई फोन स्कैन करें।'],
      ['पुराने फोन की खरीद', 'बेचने वाले का नाम, मोबाइल और ID प्रूफ हर फोन के साथ सुरक्षित।'],
      ['GST बिल', 'HSN, CGST/SGST या IGST के साथ टैक्स इनवॉइस, GST रिपोर्ट और रजिस्टर।'],
      ['स्टॉक और ऑडिट', 'हर फोन IMEI से, लेबल प्रिंट करें, स्कैन करके स्टॉक गिनें।'],
      ['एक्सेसरीज़', 'कवर और ग्लास गिनती से, चार्जर-ईयरबड्स सीरियल नंबर और वारंटी के साथ।'],
      ['उधारी और मुनाफ़ा', 'ग्राहक और सप्लायर का खाता, बकाया, खर्च और असली मुनाफ़ा।'],
    ],
    faqTitle: 'अक्सर पूछे जाने वाले सवाल',
    faq: [
      ['क्या मेरा डेटा सुरक्षित है?', 'हाँ। डेटा एन्क्रिप्टेड कनेक्शन से जाता है और मुंबई, भारत में Google Cloud सर्वर पर एन्क्रिप्टेड रखा जाता है। आपकी शॉप का डेटा सिर्फ़ वही लोग देख सकते हैं जिन्हें आप जोड़ते हैं।'],
      ['क्या यह मोबाइल पर चलता है?', 'हाँ। Android, iPhone, टैबलेट और कंप्यूटर के ब्राउज़र में चलता है और होम स्क्रीन पर ऐप की तरह इंस्टॉल भी कर सकते हैं।'],
      ['क्या मेरा स्टाफ भी इस्तेमाल कर सकता है?', 'हाँ। स्टाफ को उनके Gmail या मोबाइल नंबर से जोड़ें और तय करें कि कौन क्या कर सकता है।'],
    ],
    band: 'आज ही अपनी शॉप में बिलिंग शुरू करें',
    more: 'अंग्रेज़ी में पूरी जानकारी',
  },
  gu: {
    lang: 'gu-IN',
    path: '/gu',
    title: 'મોબાઇલ શોપ બિલિંગ સોફ્ટવેર (સુરક્ષિત) – IMEI, સ્ટોક, GST',
    description: 'મોબાઇલ દુકાન માટે સુરક્ષિત બિલિંગ સોફ્ટવેર: IMEI સ્કેનથી બિલ, જૂના ફોનની ખરીદી ID સાથે, GST બિલ, એક્સેસરીઝ, ઉધાર ખાતું અને નફો.',
    secure: 'સુરક્ષિત',
    pill: 'તમારો ડેટા સંપૂર્ણ સુરક્ષિત, એન્ક્રિપ્ટેડ અને ફક્ત તમારી શોપ માટે',
    h1: 'મોબાઇલ શોપ માટે બિલિંગ અને IMEI સ્ટોક સોફ્ટવેર',
    lead: 'એક સ્કેનમાં ફોનનું બિલ બનાવો, જૂના ફોન વેચનારના ID પ્રૂફ સાથે ખરીદો, GST બિલ બનાવો અને રોજનો સાચો નફો જુઓ. એક્સેસરીઝ, રિપેર, લેપટોપ અને ઇલેક્ટ્રોનિક્સ શોપ માટે પણ.',
    cta: 'તમારી શોપ બનાવો',
    fine: ['કાર્ડની જરૂર નથી', 'Google અથવા મોબાઇલ OTPથી લોગિન', 'કંઈ ઇન્સ્ટોલ કરવાનું નથી'],
    featuresTitle: 'મોબાઇલ શોપનું દરેક કામ, એક જ એપમાં',
    features: [
      ['IMEI બિલિંગ', 'બારકોડ કે IMEI સ્કેન કરતાં જ ફોન બિલમાં. એક સાથે ઘણા ફોન સ્કેન કરો.'],
      ['જૂના ફોનની ખરીદી', 'વેચનારનું નામ, મોબાઇલ અને ID પ્રૂફ દરેક ફોન સાથે સુરક્ષિત.'],
      ['GST બિલ', 'HSN, CGST/SGST કે IGST સાથે ટેક્સ ઇન્વૉઇસ, GST રિપોર્ટ અને રજિસ્ટર.'],
      ['સ્ટોક અને ઓડિટ', 'દરેક ફોન IMEIથી, લેબલ પ્રિન્ટ કરો, સ્કેન કરીને સ્ટોક ગણો.'],
      ['એક્સેસરીઝ', 'કવર અને ગ્લાસ ગણતરીથી, ચાર્જર-ઇયરબડ્સ સીરિયલ નંબર અને વોરંટી સાથે.'],
      ['ઉધાર અને નફો', 'ગ્રાહક અને સપ્લાયરનું ખાતું, બાકી રકમ, ખર્ચ અને સાચો નફો.'],
    ],
    faqTitle: 'વારંવાર પૂછાતા પ્રશ્નો',
    faq: [
      ['શું મારો ડેટા સુરક્ષિત છે?', 'હા. ડેટા એન્ક્રિપ્ટેડ કનેક્શનથી જાય છે અને મુંબઈ, ભારતમાં Google Cloud સર્વર પર એન્ક્રિપ્ટેડ રાખવામાં આવે છે. તમારી શોપનો ડેટા ફક્ત તમે ઉમેરેલા લોકો જ જોઈ શકે છે.'],
      ['શું આ મોબાઇલ પર ચાલે છે?', 'હા. Android, iPhone, ટેબ્લેટ અને કમ્પ્યુટરના બ્રાઉઝરમાં ચાલે છે અને હોમ સ્ક્રીન પર એપની જેમ ઇન્સ્ટોલ પણ કરી શકો છો.'],
      ['શું મારો સ્ટાફ પણ વાપરી શકે?', 'હા. સ્ટાફને તેમના Gmail કે મોબાઇલ નંબરથી ઉમેરો અને નક્કી કરો કે કોણ શું કરી શકે.'],
    ],
    band: 'આજે જ તમારી શોપમાં બિલિંગ શરૂ કરો',
    more: 'અંગ્રેજીમાં પૂરી માહિતી',
  },
};
