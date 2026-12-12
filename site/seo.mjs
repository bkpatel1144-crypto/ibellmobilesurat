// Search data for the MobileShopBill site: the phrases each page is written for (schema.org `keywords`),
// the main menu (SiteNavigationElement), topics the business knows, and guide <-> feature links.
// Keep phrases real: things a shop owner would type into Google. One page per intent, no stuffing.

export const KNOWS_ABOUT = [
  'Mobile shop billing', 'IMEI number tracking', 'GST invoicing in India', 'HSN 8517 mobile phones',
  'Second-hand mobile phone trading', 'Refurbished phones', 'Mobile accessories retail', 'Mobile repair business',
  'Laptop and computer shops', 'Consumer electronics retail', 'Inventory management', 'Point of sale software',
  'Small business accounting', 'Barcode labels',
];

// Main menu, also published as SiteNavigationElement so search engines see the site's key sections.
export const NAV = [
  ['Features', '/features'], ['IMEI billing', '/imei-billing-software'], ['Used phone purchase', '/second-hand-mobile-purchase'],
  ['GST billing', '/gst-billing-software-for-mobile-shop'], ['Stock & audit', '/mobile-shop-stock-management'],
  ['Accessories shops', '/mobile-accessories-billing'], ['Repair shops', '/mobile-repair-shop-software'],
  ['Accounts & reports', '/mobile-shop-accounting-software'], ['Staff access & roles', '/staff-roles-and-permissions'], ['Solutions', '/solutions'],
  ['Laptop & computer shops', '/laptop-shop-billing-software'], ['Electronics shops', '/electronics-shop-billing-software'],
  ['Pricing', '/pricing'], ['Guides', '/guides'], ['Download the app', '/download'], ['About', '/about'], ['Contact', '/contact'],
];

export const KEYWORDS = {
  '/': ['mobile shop billing software', 'mobile shop software', 'IMEI billing software', 'mobile shop billing app', 'secure billing software for mobile shop', 'mobile shop management software', 'mobile store POS India', 'GST billing software for mobile shop', 'mobile inventory software', 'second hand mobile billing software', 'accessories shop billing', 'laptop shop billing software', 'electronics shop billing software'],
  '/features': ['mobile shop software features', 'IMEI billing', 'used phone purchase register', 'GST bill for mobile', 'mobile stock audit', 'mobile shop accounts'],
  '/solutions': ['billing software for gadget shops', 'mobile shop software', 'accessories shop software', 'repair shop software', 'laptop shop software', 'electronics shop software', 'mobile wholesale software'],
  '/pricing': ['mobile shop billing software price', 'mobile shop software price', 'billing software price India', 'GST billing software price'],
  '/download': ['mobile shop billing app download', 'billing app for Android', 'billing software for Windows PC', 'mobile shop app for iPhone', 'install billing app', 'billing app for laptop'],
  '/guides': ['mobile shop business guide', 'mobile shop tips', 'used phone buying guide', 'GST on mobile phones', 'mobile shop stock tips'],
  '/about': ['MobileShopBill', 'mobile shop billing software company', 'made in India billing software'],
  '/contact': ['MobileShopBill support', 'mobile shop billing software help'],
  '/privacy': ['MobileShopBill privacy policy', 'cookie policy', 'shop data privacy'],
  '/terms': ['MobileShopBill terms of service', 'billing software terms'],
  '/hi': ['मोबाइल शॉप बिलिंग सॉफ्टवेयर', 'मोबाइल दुकान बिल ऐप', 'IMEI बिलिंग सॉफ्टवेयर', 'मोबाइल शॉप GST बिल', 'मोबाइल स्टॉक सॉफ्टवेयर', 'पुराने फोन की खरीद', 'सुरक्षित बिलिंग ऐप'],
  '/gu': ['મોબાઇલ શોપ બિલિંગ સોફ્ટવેર', 'મોબાઇલ દુકાન બિલ એપ', 'IMEI બિલિંગ', 'મોબાઇલ શોપ GST બિલ', 'મોબાઇલ સ્ટોક સોફ્ટવેર', 'જૂના ફોનની ખરીદી', 'સુરક્ષિત બિલિંગ એપ'],
  // features
  '/imei-billing-software': ['IMEI billing software', 'IMEI barcode billing', 'mobile bill with IMEI number', 'IMEI scanner billing app', 'IMEI tracking software', 'mobile sale bill'],
  '/second-hand-mobile-purchase': ['second hand mobile purchase software', 'used mobile purchase bill', 'used phone seller ID proof', 'old mobile purchase register', 'second hand mobile shop software', 'used phone KYC'],
  '/gst-billing-software-for-mobile-shop': ['GST billing software for mobile shop', 'mobile GST invoice', 'HSN 8517 GST bill', 'GST invoice with IMEI', 'CGST SGST IGST mobile bill', 'mobile shop GST report'],
  '/mobile-shop-stock-management': ['mobile shop stock management', 'mobile inventory software', 'IMEI stock register', 'mobile stock audit', 'phone inventory app', 'barcode labels for mobiles'],
  '/mobile-accessories-billing': ['mobile accessories billing software', 'accessories shop billing', 'mobile accessories shop software', 'accessories stock app', 'charger earphone cover stock'],
  '/mobile-repair-shop-software': ['mobile repair shop software', 'phone repair cost tracking', 'mobile refurbish cost', 'repair shop billing app', 'mobile service centre software'],
  '/mobile-shop-accounting-software': ['mobile shop accounting software', 'mobile shop profit report', 'party ledger app', 'sales register and purchase register', 'mobile shop khata app', 'cash and bank book'],
  '/staff-roles-and-permissions': ['billing software with staff permissions', 'staff roles in billing software', 'give CA access to billing software', 'user rights in billing software', 'employee access control for shop', 'mobile shop staff login'],
  // solutions
  '/secure-billing-software-for-mobile-shop': ['secure billing software for mobile shop', 'safe mobile shop software', 'secure IMEI billing app', 'secure GST billing software India', 'mobile shop data security'],
  '/refurbished-mobile-shop-software': ['refurbished mobile shop software', 'used phone dealer software', 'second hand mobile business software', 'refurbished phone inventory', 'pre-owned mobile billing'],
  '/mobile-wholesale-billing-software': ['mobile wholesale billing software', 'mobile distributor software', 'mobile dealer billing software', 'bulk IMEI billing', 'mobile wholesale stock'],
  '/laptop-shop-billing-software': ['laptop shop billing software', 'computer shop billing software', 'laptop serial number inventory', 'computer shop inventory software', 'used laptop shop software', 'tablet shop billing'],
  '/electronics-shop-billing-software': ['electronics shop billing software', 'electronics store POS India', 'serial number billing software', 'gadget shop billing software', 'smartwatch earbuds shop software', 'electronics inventory software'],
  // guides
  '/guides/check-used-phone-before-buying': ['how to check used phone before buying', 'second hand phone checklist', 'stolen phone check IMEI', 'used phone ID proof'],
  '/guides/gst-on-mobile-phones': ['GST on mobile phones', 'GST rate on mobile', 'HSN code for mobile phone', 'GST on mobile accessories', 'GST on second hand mobile'],
  '/guides/mobile-shop-stock-management-tips': ['mobile shop stock management tips', 'mobile inventory tips', 'IMEI stock audit', 'dead stock mobile shop'],
  '/guides/mobile-shop-bill-format': ['mobile shop bill format', 'mobile bill format with IMEI', 'mobile GST invoice format', 'mobile sale bill format'],
  '/guides/what-is-imei-number': ['what is IMEI number', 'how to find IMEI number', 'IMEI check', 'IMEI meaning', 'dual SIM IMEI'],
  '/guides/how-to-start-mobile-shop-business': ['how to start mobile shop business', 'mobile shop business plan India', 'mobile shop investment', 'mobile shop licence GST'],
  '/guides/used-phone-pricing': ['used phone price', 'second hand mobile price calculation', 'how to price used phones', 'used phone resale margin'],
  '/guides/mobile-accessories-business-tips': ['mobile accessories business', 'mobile accessories shop profit', 'accessories wholesale buying tips', 'accessories stock tips'],
  '/guides/laptop-serial-number-stock': ['laptop serial number stock', 'laptop inventory by serial number', 'computer shop stock management', 'laptop warranty tracking'],
  '/guides/best-billing-software-for-mobile-shop': ['best billing software for mobile shop', 'mobile shop software comparison', 'which billing software for mobile shop', 'mobile shop POS India'],
  '/guides/excel-vs-billing-software': ['Excel vs billing software', 'mobile shop Excel stock sheet', 'billing software vs Excel', 'switch from Excel to billing app'],
  '/guides/mobile-repair-shop-business-tips': ['mobile repair shop business', 'mobile repair shop tips', 'phone repair business profit', 'mobile repair shop India'],
  '/guides/mobile-shop-stock-register-format': ['mobile shop stock register format', 'IMEI stock register format', 'mobile stock register Excel', 'stock register for mobile shop'],
};

// Guide -> the feature / solution pages it relates to (shown as "Related" and linked both ways).
export const GUIDE_LINKS = {
  'check-used-phone-before-buying': ['second-hand-mobile-purchase', 'refurbished-mobile-shop-software', 'imei-billing-software'],
  'gst-on-mobile-phones': ['gst-billing-software-for-mobile-shop', 'mobile-shop-accounting-software', 'mobile-accessories-billing'],
  'mobile-shop-stock-management-tips': ['mobile-shop-stock-management', 'imei-billing-software', 'mobile-accessories-billing'],
  'mobile-shop-bill-format': ['imei-billing-software', 'gst-billing-software-for-mobile-shop', 'secure-billing-software-for-mobile-shop'],
  'what-is-imei-number': ['imei-billing-software', 'mobile-shop-stock-management', 'second-hand-mobile-purchase'],
  'how-to-start-mobile-shop-business': ['secure-billing-software-for-mobile-shop', 'gst-billing-software-for-mobile-shop', 'mobile-accessories-billing'],
  'used-phone-pricing': ['refurbished-mobile-shop-software', 'second-hand-mobile-purchase', 'mobile-repair-shop-software'],
  'mobile-accessories-business-tips': ['mobile-accessories-billing', 'mobile-shop-stock-management', 'electronics-shop-billing-software'],
  'laptop-serial-number-stock': ['laptop-shop-billing-software', 'electronics-shop-billing-software', 'mobile-shop-stock-management'],
  'best-billing-software-for-mobile-shop': ['secure-billing-software-for-mobile-shop', 'imei-billing-software', 'mobile-shop-accounting-software'],
  'excel-vs-billing-software': ['mobile-shop-accounting-software', 'mobile-shop-stock-management', 'secure-billing-software-for-mobile-shop'],
  'mobile-repair-shop-business-tips': ['mobile-repair-shop-software', 'refurbished-mobile-shop-software', 'second-hand-mobile-purchase'],
  'mobile-shop-stock-register-format': ['mobile-shop-stock-management', 'mobile-shop-accounting-software', 'imei-billing-software'],
};
