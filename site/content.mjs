// MobileShopBill marketing site - all page content. Edit words here; site/build.mjs turns it into HTML.
// Keep claims true to what the app does. Contact details live in CONFIG.

export const CONFIG = {
  site: 'https://mobileshopbill.com',
  app: '/app',
  name: 'MobileShopBill',
  email: 'panchanibhumit@gmail.com',
  launched: '2026-12-10', // first public release (datePublished)
  updated: '2026-12-10',
  // Google Analytics 4 (loaded only after the visitor accepts analytics cookies)
  ga: 'G-CXGMGD848W',
  // IndexNow (Bing, Yandex, Seznam…): key file is written to the site root; run `npm run indexnow` after a deploy
  indexNowKey: '6f3c9b1e8a2d4c7f9e0b5a1d3c8e7f20',
  // add your social profiles here when you create them (helps Google connect the brand)
  sameAs: [],
};

// ---------------------------------------------------------------- feature pages (also the "Features" menu)
export const FEATURES = [
  {
    slug: 'imei-billing-software',
    icon: 'scan-line',
    menu: 'IMEI billing',
    short: 'Scan IMEI, bill in seconds',
    title: 'IMEI Billing Software for Mobile Shops – Scan & Bill in Seconds',
    description: 'Bill phones by scanning the IMEI or barcode. Every bill records IMEI 1, IMEI 2 and serial number, so you can trace any phone you ever sold, with your data kept fully secure.',
    h1: 'IMEI billing software that bills a phone in one scan',
    lead: 'Scan the IMEI or barcode, and the phone, its cost and its warranty land on the bill. Every handset you sell stays traceable by IMEI for years.',
    shot: 'new-sale',
    rows: [
      {
        title: 'One scan adds the phone to the bill',
        text: 'Point a barcode scanner (or type a few digits) at the box or the phone. MobileShopBill finds the exact handset in your stock by IMEI 1, IMEI 2 or serial number and adds it with its model, variant, colour and condition.',
        ticks: ['Works with any USB or Bluetooth barcode scanner', 'Finds dual-SIM phones by either IMEI', 'Stops you from selling a phone twice or one that is not in stock'],
        shot: 'new-sale',
      },
      {
        title: 'Selling five phones to one customer? Scan them all at once',
        text: '“Scan many” lets you scan phone after phone without touching the screen. Each IMEI is checked against stock as you go, then all of them land on one bill.',
        ticks: ['Built for dealers and bulk buyers', 'Duplicates and sold phones are flagged instantly', 'Phones and accessories on the same bill'],
        shot: 'sales',
      },
      {
        title: 'Every IMEI has a full history',
        text: 'The IMEI timeline shows the whole life of a handset in your shop: who you bought it from, what you paid, repairs, who you sold it to, returns and resale.',
        ticks: ['Answer warranty and police queries in seconds', 'See the profit on every single phone', 'Share the bill on WhatsApp or print it'],
        shot: 'invoice',
      },
    ],
    faq: [
      ['Do I need a barcode scanner?', 'No. A scanner makes billing faster, but you can also type the last few digits of the IMEI or search by model. On a phone, you can type or paste the IMEI.'],
      ['Can it handle dual-SIM phones with two IMEI numbers?', 'Yes. Each phone stores IMEI 1, IMEI 2 and the serial number, and a scan of either IMEI finds it.'],
      ['Can I bill accessories on the same bill?', 'Yes. Chargers, covers, glass and other accessories go on the same bill, either by quantity or by their own serial number.'],
    ],
    related: ['second-hand-mobile-purchase', 'mobile-shop-stock-management', 'gst-billing-software-for-mobile-shop'],
  },
  {
    slug: 'second-hand-mobile-purchase',
    icon: 'smartphone',
    menu: 'Used phone purchase',
    short: 'Buy old phones with ID proof',
    title: 'Second-Hand Mobile Purchase Software – Buy Used Phones with ID Proof',
    description: 'Record every used phone you buy with the seller’s ID proof, IMEI, battery health and price. Keep clean records for every second-hand mobile in your shop.',
    h1: 'Buy used phones the safe way, with records you can show',
    lead: 'Every second-hand phone you buy is saved with the seller’s details and ID proof, the IMEI, battery health and what you paid, so your shop is covered if questions come later.',
    shot: 'purchases',
    rows: [
      {
        title: 'Seller details and ID proof on every purchase',
        text: 'When someone walks in to sell a phone, take their name, mobile and an ID proof photo or PDF right on the purchase. It stays attached to that phone for good.',
        ticks: ['Photo or PDF of Aadhaar, licence or any ID', 'Seller’s name and mobile with every handset', 'Find who sold you a phone just from its IMEI'],
        shot: 'purchases',
      },
      {
        title: 'Condition, battery health and cost, per phone',
        text: 'Record used or new, battery health, colour, variant and the price you paid. Your stock then shows exactly what each phone cost, so you always know your margin.',
        ticks: ['Buy one phone or a full lot from a dealer', 'Automatic serial numbers and barcode labels', 'Part payments and dues to suppliers tracked'],
        shot: 'stock',
      },
      {
        title: 'Returns to the supplier, done right',
        text: 'Send a faulty phone back to the dealer and the stock, the supplier’s balance and your profit all update together. No manual adjustment.',
        ticks: ['Purchase returns in a few taps', 'Works even if you have not paid the supplier yet', 'Clear history for each IMEI'],
        shot: 'parties',
      },
    ],
    faq: [
      ['Why record ID proof when buying a used phone?', 'If a phone you bought later turns out to be lost or stolen, a record of who sold it to you, with their ID, protects your shop. Many local police stations ask second-hand phone dealers to keep such records.'],
      ['Can I buy many phones from one dealer in one entry?', 'Yes. A purchase can hold any number of phones and accessories, with one supplier bill number and one payment.'],
      ['Can I check whether a phone is blocked before buying?', 'Use the government’s Sanchar Saathi / CEIR service to check an IMEI before you buy, then save the phone in MobileShopBill with the seller’s ID. Our guide explains the steps.'],
    ],
    related: ['imei-billing-software', 'mobile-shop-stock-management', 'mobile-shop-accounting-software'],
  },
  {
    slug: 'gst-billing-software-for-mobile-shop',
    icon: 'receipt-indian-rupee',
    menu: 'GST billing',
    short: 'GST bills & GST report',
    title: 'GST Billing Software for Mobile Shops – GST Invoice with IMEI',
    description: 'Make GST invoices for mobiles and accessories with HSN, CGST/SGST or IGST, IMEI and warranty on the bill. Get a GST report and sales/purchase registers in Excel and PDF.',
    h1: 'GST billing made for mobile shops',
    lead: 'Proper tax invoices with HSN codes, CGST + SGST or IGST, the IMEI and warranty of each phone, and a GST report your accountant can use straight away.',
    shot: 'invoice',
    rows: [
      {
        title: 'GST invoice with IMEI and warranty',
        text: 'Turn on GST once in settings and every bill shows your GSTIN, the customer’s GSTIN for business buyers, HSN codes, taxable value and tax, with prices inclusive or exclusive of GST as you prefer.',
        ticks: ['CGST + SGST inside your state, IGST outside', 'HSN for phones and each accessory type', 'Amount in words, IMEI and warranty on the bill'],
        shot: 'invoice',
      },
      {
        title: 'Sales and purchase registers your CA will like',
        text: 'Download a proper sales register or purchase register in Excel or PDF for any date range: bill-wise and item-wise, with every IMEI, taxable value, tax and payment mode.',
        ticks: ['Colour-coded Excel with totals and filters', 'Clean PDF for printing and filing', 'Returns and credit notes shown correctly'],
        shot: 'sales',
      },
    ],
    faq: [
      ['What is the GST rate on mobile phones?', 'Mobile phones are taxed at 18% GST in India. Accessories can have different rates and HSN codes. Check current rates with your accountant. MobileShopBill lets you set the rate you need.'],
      ['Can I make bills without GST?', 'Yes. If your shop is not registered for GST, keep GST off and bills are made without tax.'],
      ['Does it file my GST return?', 'No. MobileShopBill gives you the GST report and registers; you or your accountant file the return on the GST portal.'],
    ],
    related: ['imei-billing-software', 'mobile-shop-accounting-software', 'mobile-accessories-billing'],
  },
  {
    slug: 'mobile-shop-stock-management',
    icon: 'boxes',
    menu: 'Stock & audit',
    short: 'Live stock, labels, audits',
    title: 'Mobile Shop Inventory & Stock Management Software – IMEI Stock Audit',
    description: 'Know exactly which phones are in your shop, what they cost and how long they have been sitting. Print barcode labels and run a stock audit by scanning IMEIs.',
    h1: 'Know every phone in your shop, by IMEI',
    lead: 'Live stock with cost, condition and supplier for every handset, plus barcode labels and a scan-based stock audit that shows what is missing in minutes.',
    shot: 'stock',
    rows: [
      {
        title: 'Live stock, phone by phone',
        text: 'See every phone in stock with its IMEI, condition, battery health, supplier and cost. Filter new or used, in repair, sold or returned, and export the list to Excel or PDF.',
        ticks: ['Stock value at cost, always up to date', 'Search by IMEI, model, supplier or serial', 'Sell straight from the stock list'],
        shot: 'stock',
      },
      {
        title: 'Stock audit by scanning',
        text: 'Start an audit and scan every phone on the shelf. MobileShopBill shows what is there, what is missing and what should not be there, so a full count takes minutes instead of hours.',
        ticks: ['Missing and extra phones listed by IMEI', 'Audit history kept for 15 days', 'Barcode labels for phones and accessories'],
        shot: 'dashboard',
      },
    ],
    faq: [
      ['Can I print barcode labels?', 'Yes. Select phones or accessories and print barcode labels with the serial number, model and price.'],
      ['Can I add my existing stock?', 'Yes. Add your current phones once as opening stock (or as a purchase) and MobileShopBill tracks them from then on.'],
    ],
    related: ['imei-billing-software', 'mobile-accessories-billing', 'second-hand-mobile-purchase'],
  },
  {
    slug: 'mobile-accessories-billing',
    icon: 'headphones',
    menu: 'Accessories',
    short: 'Chargers, covers, glass…',
    title: 'Mobile Accessories Shop Billing & Stock Software – Secure',
    description: 'Bill and track mobile accessories: tempered glass and covers by quantity, chargers and earbuds by serial number with warranty. Low-stock alerts and profit per item.',
    h1: 'Accessories, billed and tracked like phones',
    lead: 'Covers and tempered glass by quantity, chargers, earbuds and power banks by serial number with warranty, all on the same bill as the phone.',
    shot: 'accessories',
    rows: [
      {
        title: 'Quantity or serial number: your choice per item',
        text: 'Small items like glass and covers are tracked by quantity. Branded adapters, earbuds or smartwatches can be tracked by serial number with their own warranty, just like a phone.',
        ticks: ['Purchase accessories from suppliers like phones', 'Low-stock alerts per item', 'Returns and warranty per serial number'],
        shot: 'accessories',
      },
    ],
    faq: [
      ['Can I see profit on accessories separately?', 'Yes. Accessories have their own cost and selling price, and reports show accessory sales and profit next to phones.'],
    ],
    related: ['imei-billing-software', 'mobile-shop-stock-management', 'gst-billing-software-for-mobile-shop'],
  },
  {
    slug: 'mobile-repair-shop-software',
    icon: 'wrench',
    menu: 'Repairs',
    short: 'Repair jobs & costs',
    title: 'Mobile Repair Shop Software – Repair Costs, Parts & IMEI History',
    description: 'Send phones for repair, track what is out, and add the repair cost to the phone’s cost and your expenses automatically. Full repair history per IMEI.',
    h1: 'Repairs that never get lost',
    lead: 'Send a phone for repair, see what is out and with whom, and let the repair cost flow into the phone’s cost and your expenses on its own.',
    shot: 'dashboard',
    rows: [
      {
        title: 'Repair cost adds to the phone’s cost',
        text: 'When a phone comes back from repair, enter what you paid. MobileShopBill adds it to that handset’s cost, so the profit on the sale is true, and shows it in your expenses with its history.',
        ticks: ['See every phone that is in repair right now', 'Repair history on the IMEI timeline', 'Repair costs in expenses and reports'],
        shot: 'dashboard',
      },
    ],
    faq: [
      ['Is this a full service-centre job-sheet system?', 'MobileShopBill tracks repairs of phones in your own stock: what is out, the cost and the history. It is built for shops that buy, repair and resell phones.'],
    ],
    related: ['second-hand-mobile-purchase', 'mobile-shop-accounting-software', 'mobile-shop-stock-management'],
  },
  {
    slug: 'mobile-shop-accounting-software',
    icon: 'chart-column',
    menu: 'Accounts & reports',
    short: 'Ledger, dues, profit',
    title: 'Mobile Shop Accounting Software – Party Ledger, Dues & Profit Reports',
    description: 'Party ledger, customer and supplier dues, cash and bank accounts, expenses and real profit per phone. Sales and purchase registers in Excel and PDF.',
    h1: 'Your shop’s accounts, without the accountant’s headache',
    lead: 'Who owes you, whom you owe, cash and bank balances, expenses and the real profit on every phone, updated with every bill.',
    shot: 'analysis',
    rows: [
      {
        title: 'Party ledger and dues',
        text: 'Every customer and supplier has a ledger with bills, payments and returns. Take part payments and settle old dues without a separate khata.',
        ticks: ['To receive / to pay on the dashboard', 'Advance and part payments handled', 'Cash, bank and UPI accounts'],
        shot: 'parties',
      },
      {
        title: 'Real profit, not guesswork',
        text: 'Gross profit uses the actual cost of each handset, including repairs. Subtract expenses and you get net profit by day, month or any date range, plus brand-wise sales.',
        ticks: ['Analysis with charts by day and brand', 'Expenses by category', 'Excel and PDF exports'],
        shot: 'analysis',
      },
    ],
    faq: [
      ['Can my staff see profit?', 'Only if you allow it. Owners decide which reports, bank accounts and actions each staff member can use.'],
      ['Can I export my data?', 'Yes. Registers and lists export to Excel and PDF, and owners can download a full backup.'],
    ],
    related: ['gst-billing-software-for-mobile-shop', 'imei-billing-software', 'mobile-repair-shop-software'],
  },
  {
    slug: 'staff-roles-and-permissions',
    icon: 'user-check',
    menu: 'Staff access & roles',
    short: 'View, add, edit, delete per person',
    title: 'Staff Roles & Permissions for Mobile Shop Billing | MobileShopBill',
    description: 'Give each person only the access they need: a CA sees only sales and purchases, counter staff make bills, an employee only adds payments.',
    h1: 'Give every person exactly the access they need',
    lead: 'Your CA sees sale and purchase bills and nothing else. Your counter staff make bills but cannot delete them. An employee only records payments. You decide, person by person.',
    shot: 'staff-access',
    rows: [
      {
        title: 'View, add, edit and delete, for each part of the shop',
        text: 'Open Settings → Team → Access for any staff member and tick what they may do in each area: sales bills, purchases, returns, phone stock, accessories, repairs, stock audit, parties, payments, expenses and bank & cash. Profit, reports, the activity log and shop settings have their own boxes too.',
        ticks: ['Separate View, Add, Edit and Delete boxes', 'Ticking Add, Edit or Delete also turns on View', 'Change it any time; it applies at once, no new sign-in'],
        shot: 'team-access',
      },
      {
        title: 'They only see what you allowed',
        text: 'A person with limited access gets a shorter menu and a dashboard with only their parts of the shop. Buttons they may not use, like Edit, Delete or Receive payment, are not shown, and pages outside their access say so.',
        ticks: ['Menu and dashboard follow their access', 'No profit or purchase cost unless you allow it', 'Their name and access shown in the app'],
        shot: 'payments-access',
      },
      {
        title: 'Checked by the database, not only hidden on screen',
        text: 'Every add, edit and delete is checked by the database’s security rules against that person’s access. Bank accounts, expenses, stock audits and the activity log cannot even be read without permission. Every change is still written to the activity log with the person’s name.',
        ticks: ['Security rules check every save and delete', 'A person cannot change their own access', 'Only owners manage the team'],
        shot: 'sales',
      },
    ],
    table: {
      title: 'Ready-made access: pick one, then change any box',
      head: ['Ready-made access', 'Good for', 'What they can do'],
      rows: [
        ['CA – sales & purchases (view only)', 'Your CA or tax consultant', 'See sale and purchase bills. Cannot add, edit or delete anything.'],
        ['Counter sales', 'Counter staff', 'Make sale bills and sales returns, take payments, add customers. No delete, no profit.'],
        ['Payments only', 'An employee who collects or pays money', 'See the payment list, add payments and delete payments. Nothing else.'],
        ['Accountant (view everything)', 'Your accountant', 'See all books, reports and profit. Cannot change anything.'],
        ['Manager', 'A trusted manager', 'Everything except shop settings and the team.'],
        ['Standard staff', 'Shops that want one rule for all staff', 'View and add everywhere; shop-wide switches decide delete, profit, reports, banks and settings.'],
        ['Owner', 'You and partners', 'Everything, including the team and access.'],
      ],
    },
    faq: [
      ['Can I give my CA access to only sales and purchases?', 'Yes. Add your CA by Gmail or mobile number and choose “CA – sales & purchases (view only)”. They can open and read sale and purchase bills, but cannot add, edit or delete anything.'],
      ['Can an employee only add and delete payments?', 'Yes. Choose “Payments only”. They see the payment list and can add or delete a payment, and nothing else in the shop.'],
      ['Can I make my own combination?', 'Yes. Start from any ready-made access and tick or untick boxes. For example, sales view plus expenses add. It is saved as Custom for that person.'],
      ['What happens to staff I added before?', 'Nothing changes for them. They stay “Standard staff” and keep using the shop-wide switches until you give them their own access.'],
      ['Is it only hidden on screen?', 'No. Every add, edit and delete is checked by the database’s security rules against the person’s access, so a blocked action fails even outside the app.'],
      ['Can I see what my staff changed?', 'Yes. The activity log records who created, edited or deleted each bill, payment and record, and when.'],
    ],
    related: ['mobile-shop-accounting-software', 'imei-billing-software', 'gst-billing-software-for-mobile-shop'],
  },
];

// ---------------------------------------------------------------- home
export const HOME = {
  title: 'Mobile Shop Billing Software – IMEI, GST & Stock | MobileShopBill',
  description: 'Secure billing software for mobile shops: IMEI billing, used-phone purchase with ID, GST bills, accessories, repairs, ledger and profit, for phone & laptop shops.',
  faq: [
    ['What does it cost?', 'During launch every shop gets the full app on the launch plan, with no card needed. If we ever add paid plans, we will tell you well in advance, and your data stays yours.'],
    ['Does it work on mobile?', 'Yes. MobileShopBill runs in the browser on any Android phone, iPhone, tablet or computer. Nothing to install. Add it to your home screen for one-tap opening.'],
    ['How do I sign in?', 'With your Google account or your mobile number and an OTP. No passwords to remember.'],
    ['Can my staff use it?', 'Yes. Add staff by their Gmail or mobile number and give each person only what they need: view, add, edit or delete, area by area. For example, your CA sees only sales and purchases. Every change is in the activity log.'],
    ['Is my data safe?', 'Each shop’s data is kept separate and only people you add can open it. Data is stored on Google Cloud (Firebase) in India, and the app keeps working on a weak connection.'],
    ['Can I move from another software or a register?', 'Yes. Add your current stock once as opening stock, add your parties with their opening balance, and start billing the same day.'],
  ],
};

// ---------------------------------------------------------------- guides (organic search)
export const GUIDES = [
  {
    slug: 'check-used-phone-before-buying',
    title: 'How to Check a Used Phone Before Buying (IMEI & ID Proof)',
    h1: 'How to check a used phone before you buy it',
    description: 'A simple checklist for mobile shops buying second-hand phones: check the IMEI, verify it is not blocked, inspect the phone, take seller ID proof and keep records.',
    lead: 'A step-by-step checklist for mobile shops that buy second-hand phones from walk-in customers.',
    read: '6 min read',
    body: `
<p>Buying used phones is one of the best-margin parts of a mobile shop, and also the riskiest. One stolen phone can mean a police visit, a lost phone and lost money. A few minutes of checking on every purchase protects your shop.</p>
<h2>1. Match the IMEI on the phone, the box and the bill</h2>
<p>Dial <b>*#06#</b> on the phone to see its IMEI number(s). Dual-SIM phones show two. Compare them with the IMEI printed on the box and on the original bill, if the seller has them. If the numbers do not match, or the IMEI looks edited, do not buy.</p>
<h2>2. Check that the IMEI is not blocked</h2>
<p>India’s Department of Telecommunications runs the <b>Sanchar Saathi</b> portal (with the CEIR system) where lost or stolen phones are reported and blocked. Use its <i>Know Your Mobile</i> option on the website or app to check the IMEI before you pay. A blocked or blacklisted phone will not work on Indian networks and may be reported stolen.</p>
<div class="note">Services and SMS short-codes change from time to time. Always use the official Sanchar Saathi website or app for the latest way to check.</div>
<h2>3. Take the seller’s ID proof and mobile number</h2>
<p>Ask for a government photo ID (Aadhaar, driving licence, voter ID or passport) and take a clear photo of it. Note the seller’s name and mobile number. Many police stations ask second-hand phone dealers to keep these records, and they are your best protection if a phone is questioned later.</p>
<h2>4. Inspect the phone</h2>
<ul>
<li>Account locks: make sure the Google account or Apple ID is signed out and the phone has been reset.</li>
<li>Battery health (on iPhones: Settings → Battery → Battery Health).</li>
<li>Screen, touch, cameras, speakers, mic, charging port, Face ID / fingerprint, SIM and network.</li>
<li>Signs of opening or replaced parts.</li>
</ul>
<h2>5. Record the purchase properly</h2>
<p>Write down the IMEI(s), model, variant, colour, condition, battery health, price paid and date, with the seller’s ID attached. In <a href="/second-hand-mobile-purchase">MobileShopBill</a> this is one purchase entry: the ID proof stays attached to that IMEI, so you can find who sold you any phone in seconds.</p>
<h2>Quick checklist</h2>
<table><tr><th>Check</th><th>Why</th></tr>
<tr><td>IMEI matches phone, box and bill</td><td>Spots edited or swapped phones</td></tr>
<tr><td>IMEI not blocked on Sanchar Saathi</td><td>Avoids stolen or blacklisted phones</td></tr>
<tr><td>Seller ID proof and mobile</td><td>Your protection if questions come later</td></tr>
<tr><td>Account removed, phone reset</td><td>A locked phone cannot be resold</td></tr>
<tr><td>Purchase saved with IMEI</td><td>Clean records and true profit</td></tr></table>
`,
  },
  {
    slug: 'gst-on-mobile-phones',
    title: 'GST on Mobile Phones & Accessories: Guide for Shops',
    h1: 'GST on mobile phones and accessories: a simple guide for shops',
    description: 'Understand GST for a mobile shop: the GST rate on mobile phones, HSN codes, CGST/SGST vs IGST, what goes on a GST invoice, and records for second-hand phones.',
    lead: 'The basics of GST for a mobile shop in plain words. Use it to talk to your accountant, not as a replacement for one.',
    read: '5 min read',
    body: `
<div class="note">This guide is general information, not tax advice. GST rates and rules change. Confirm the current position with your chartered accountant or the official GST portal.</div>
<h2>GST rate on mobile phones</h2>
<p>Mobile phones are taxed at <b>18% GST</b> in India. Phones fall under HSN heading <b>8517</b>. Accessories have their own HSN codes and can have different rates; chargers and adapters, for example, are usually under 8504. Check each item type with your accountant once and set it in your software.</p>
<h2>CGST + SGST or IGST?</h2>
<ul>
<li><b>Sale within your state:</b> the tax is split equally into CGST and SGST (for 18%: 9% + 9%).</li>
<li><b>Sale to another state:</b> the full tax is IGST (18%).</li>
</ul>
<h2>What a GST invoice from a mobile shop should show</h2>
<ul>
<li>Your shop name, address and GSTIN; invoice number and date</li>
<li>Customer name; their GSTIN and address if they are a registered business</li>
<li>Each item with HSN, quantity, taxable value, tax rate and tax amount</li>
<li>For phones: model and IMEI (good practice for warranty and tracing)</li>
<li>Place of supply, totals and amount in words</li>
</ul>
<h2>Prices inclusive of GST</h2>
<p>Most shops quote phone prices inclusive of GST. If a phone sells for ₹11,800 inclusive at 18%, the taxable value is ₹10,000 and the GST is ₹1,800. Good billing software does this split for you on every line.</p>
<h2>Second-hand phones</h2>
<p>GST law has a special valuation rule for dealers in used goods (often called the “margin scheme”), where tax can be on the margin instead of the full price in certain conditions. Whether and how it applies to your shop depends on how you buy and sell, so decide this with your CA. Either way, keep a clean purchase record of every used phone: who sold it, the IMEI and the price.</p>
<h2>Reports to give your accountant</h2>
<p>A <b>sales register</b>, <b>purchase register</b> and <b>GST summary</b> for the month cover most of what your accountant needs for returns. MobileShopBill exports all three to Excel and PDF. See <a href="/gst-billing-software-for-mobile-shop">GST billing for mobile shops</a>.</p>
`,
  },
  {
    slug: 'mobile-shop-stock-management-tips',
    title: '7 Stock Management Tips for Mobile Shops (IMEI Tracking)',
    h1: '7 stock management tips for mobile shops',
    description: 'Practical stock tips for mobile phone shops: track by IMEI, record true cost, label everything, audit by scanning, watch old stock and keep accessories in check.',
    lead: 'Simple habits that stop missing phones, dead stock and guesswork about profit.',
    read: '5 min read',
    body: `
<p>In a mobile shop, a single missing phone can wipe out a week’s profit. These habits keep your stock honest without extra staff.</p>
<h2>1. Track every phone by IMEI, not by model</h2>
<p>“3 × iPhone 13” is not stock control. Each handset has its own cost, condition and story. Record every phone by its IMEI so you always know exactly which one was sold and which one is on the shelf.</p>
<h2>2. Record the true cost</h2>
<p>Add repair costs, transport or other charges to the phone’s cost. Otherwise a sale that looks profitable may not be.</p>
<h2>3. Label everything</h2>
<p>A barcode label with a short serial number on every phone and accessory makes billing and counting fast, and stops mix-ups between similar models.</p>
<h2>4. Audit by scanning, every week</h2>
<p>Scan every phone on the shelf and compare with what the system says you have. Done weekly, a missing phone is found while people still remember what happened.</p>
<h2>5. Watch ageing stock</h2>
<p>Used phones lose value every month. Check which phones have been in stock longest and price them to move before they become dead stock.</p>
<h2>6. Keep accessories in check</h2>
<p>Track small items by quantity and costly ones (branded chargers, earbuds, watches) by serial number. Set a low-stock level so fast sellers never run out.</p>
<h2>7. Make returns update everything</h2>
<p>A customer return or a phone sent back to the supplier must update stock, the party’s balance and your profit together. Doing this by hand is where most mistakes happen.</p>
<p>MobileShopBill does all of this out of the box. See <a href="/mobile-shop-stock-management">stock management</a> and <a href="/imei-billing-software">IMEI billing</a>.</p>
`,
  },
];

// ---------------------------------------------------------------- legal / about
export const ABOUT = {
  title: 'About MobileShopBill – Billing Software Built for Mobile Shops',
  description: 'MobileShopBill is billing and stock software built only for mobile phone shops: IMEI billing, used-phone purchase, GST, accessories and accounts in one simple app.',
  body: `
<p>MobileShopBill started inside a real mobile shop. General billing software did not understand phones: no IMEI, no used-phone purchase with ID proof, returns that broke the accounts, and profit that never matched reality.</p>
<p>So we built software for one kind of business only, the mobile phone shop. Every screen is designed around how a phone shop actually works: buying used phones from walk-in sellers, selling with a scan, accessories by the piece, repairs, dealers on credit and customers paying in parts.</p>
<h2>What we believe</h2>
<ul>
<li><b>Simple beats clever.</b> A new staff member should make a bill in the first five minutes.</li>
<li><b>Every phone is unique.</b> Stock, profit and history are tracked per IMEI.</li>
<li><b>Your data is yours.</b> Export everything to Excel or PDF, anytime.</li>
<li><b>Works everywhere.</b> On the shop computer, your phone at home, or a tablet at the counter.</li>
</ul>
<h2>Your data is fully secure</h2>
<p>Your data travels over an encrypted connection and is stored encrypted on Google Cloud servers in Mumbai, India. Only the people your shop adds can open it. <a href="/app">Create your shop</a> in under a minute.</p>
`,
};

export const PRIVACY = {
  title: 'Privacy Policy – MobileShopBill',
  description: 'How MobileShopBill collects, uses and protects the data of shops and their customers.',
  body: `
<p>This policy explains what information MobileShopBill (“we”, “us”) collects when you use the website mobileshopbill.com and the MobileShopBill app, and how we use and protect it.</p>
<h2>Information we collect</h2>
<ul>
<li><b>Account information:</b> your name, e-mail address or mobile number from Google sign-in or mobile OTP.</li>
<li><b>Shop information:</b> shop name, address, phone, GSTIN and similar details you enter.</li>
<li><b>Business records you enter:</b> bills, purchases, stock, IMEI numbers, parties (customers and suppliers), payments, expenses, ID proofs you upload and other data you save in the app.</li>
<li><b>Usage and device information:</b> sign-in times, device and browser details, screens opened (with your consent) and, if you allow it, approximate location. See “Cookies” and “Devices, location and security” below.</li>
</ul>
<h2>How we use it</h2>
<ul>
<li>To provide the app: store your records and show them to you and the team members you add.</li>
<li>To keep the service secure and prevent misuse.</li>
<li>To contact you about your account or important changes.</li>
</ul>
<p>We do not sell your data or your customers’ data, and we do not use your business records for advertising.</p>
<h2>Your customers’ data</h2>
<p>Records about your customers and suppliers (including any ID proofs) are entered by you and belong to your shop. You are responsible for collecting them lawfully and for telling your customers why you keep them. We store and process them only to provide the service to you.</p>
<h2>Where data is stored</h2>
<p>Data is stored with Google Cloud / Firebase. Each shop’s records are kept separate and can only be opened by the people that shop has added. MobileShopBill administrators can access shop data only to provide support, keep the service secure or meet legal obligations.</p>
<h2>Keeping and deleting data</h2>
<p>We keep your data while your account is active. You can export your records at any time. To delete your shop and its data, e-mail us from the owner’s account and we will delete it, except where the law requires us to keep something.</p>
<h2 id="cookies">Cookies and similar storage</h2>
<p>When you first visit, we ask you to choose <b>Accept all</b> or <b>Only necessary</b>. You can change your choice anytime with “Cookie settings” at the bottom of the website.</p>
<ul>
<li><b>Necessary (always on):</b> keep you signed in, remember your cookie choice (<code>msb_consent</code>), identify your device for account security (<code>msb_did</code>), and let the app work offline. Without these the service cannot work.</li>
<li><b>Analytics (only if you accept):</b> on the website, Google Analytics measures visits to improve our pages; in the app, we record which screens are opened to improve MobileShopBill.</li>
</ul>
<p>We do not use advertising cookies and do not sell data to advertisers.</p>
<h2>Devices, location and security</h2>
<ul>
<li><b>Device information:</b> when you sign in we record basic details of the device and browser (type, operating system, browser, screen size, language, time zone, whether the app is installed) and when it was used. We use this to protect accounts, spot misuse and support you.</li>
<li><b>Location (only with your permission):</b> the app may ask your browser for your location. If you allow it, we save an approximate position (about 10 metres to a few hundred metres) for your device and your shop, used for account security and to understand where our shops are. You can say no; the app works the same.</li>
<li><b>Security actions:</b> MobileShopBill administrators can see this information and may block a device or an account that misuses the service.</li>
</ul>
<h2>Contact</h2>
<p>Questions about privacy: <a href="mailto:{{email}}">{{email}}</a>.</p>
`,
};

export const TERMS = {
  title: 'Terms of Service – MobileShopBill',
  description: 'The terms for using MobileShopBill, the billing, IMEI stock and accounts software for mobile and electronics shops.',
  body: `
<p>These terms apply to your use of MobileShopBill (the website and the app). By creating a shop or using the app you agree to them.</p>
<h2>The service</h2>
<p>MobileShopBill is online software for mobile shops to record sales, purchases, stock, accounts and related information. There is currently no charge for using it. We may add paid plans in the future; if we do, we will give advance notice and you can choose whether to continue.</p>
<h2>Your account</h2>
<ul>
<li>You must give correct information and keep access to your Google account or mobile number secure.</li>
<li>The shop owner is responsible for the team members they add and the permissions they give.</li>
<li>You must be legally able to run your business and to enter into these terms.</li>
</ul>
<h2>Your data and responsibilities</h2>
<ul>
<li>You own the business data you enter. You give us permission to store and process it only to provide the service.</li>
<li>You are responsible for the accuracy of your bills, tax calculations and filings. MobileShopBill is a tool; it does not give tax or legal advice.</li>
<li>You must use the service lawfully, including when buying and selling second-hand phones and when collecting customers’ personal information.</li>
</ul>
<h2>Acceptable use</h2>
<p>Do not misuse the service: no attempts to access other shops’ data, to disrupt the service, or to use it for illegal trade. We may suspend shops that break these terms.</p>
<h2>Availability</h2>
<p>We work hard to keep MobileShopBill available and your data safe, but the service is provided “as is”. Please export important reports regularly. To the extent permitted by law, we are not liable for indirect losses or loss of profit arising from use of the service.</p>
<h2>Changes</h2>
<p>We may update these terms. If changes are significant, we will tell you in the app or by e-mail before they apply.</p>
<h2>Contact</h2>
<p><a href="mailto:{{email}}">{{email}}</a></p>
`,
};
