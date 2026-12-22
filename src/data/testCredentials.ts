export interface TestCredential {
  id: string;
  title: string;
  category: 'Platform Admin' | 'Restaurant Management' | 'Kitchen & Floor' | 'Diner & Onboarding';
  role: 'super-admin' | 'owner' | 'manager' | 'kitchen' | 'dispatch' | 'cashier' | 'waiter' | 'user' | 'guest' | 'onboarding';
  memberId: string;
  email: string;
  password: string;
  pin: string;
  name: string;
  targetUrl: string;
  badge: string;
  badgeColor: string;
  description: string;
  capabilities: string[];
  tenantId?: string;
  restaurantType?: string;
}

export const TEST_CREDENTIALS: TestCredential[] = [
  {
    id: 'cred-owner-gungun',
    title: 'Platform Super Admin & Master Owner (Gungun Gupta)',
    category: 'Platform Admin',
    role: 'super-admin',
    memberId: 'ADM-000',
    email: 'officialgungungupta13@gmail.com',
    password: 'Admin@2026Master',
    pin: '9999',
    name: 'Gungun Gupta (Super Admin Platform Master)',
    targetUrl: '/super-admin',
    badge: 'Super Admin Master',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Platform Super Admin & Master Restaurant Testing Account for officialgungungupta13@gmail.com. Complete platform sovereignty, Figma Studio, tenant management, suspension controls, audit telemetry, and restaurant owner workspace.',
    capabilities: [
      'Universal Platform Super Admin Control Plane (/super-admin)',
      'Super Admin Figma & Vector Design Studio (Separate PNG/SVG downloads)',
      'Multi-tenant directory & instant suspension/activation controls',
      'Centralized audit logs & rate limiter telemetry',
      'Full Restaurant Owner Admin Panel access (/owner & /admin)',
      'Hierarchical Menu Builder (Category → Subcategory → Item)',
      'Real-time 86 Dish Availability stockout toggles'
    ],
    tenantId: 'sri-harivansh',
    restaurantType: 'Platform Super Admin'
  },
  {
    id: 'cred-owner-sattvic',
    title: 'Sattvic Pure Veg Restaurant Owner',
    category: 'Restaurant Management',
    role: 'owner',
    memberId: 'OWN-101',
    email: 'owner.sriharivansh@gmail.com',
    password: 'Owner@2026',
    pin: '1234',
    name: 'Sri Harivansh (Pure Veg Restaurant Owner)',
    targetUrl: '/owner',
    badge: 'Pure Veg Owner',
    badgeColor: 'bg-saffron/20 text-saffron border-saffron/40',
    description: 'Sattvic Pure Veg restaurant management. Hierarchical thali and regional dish builder, Vedic culinary philosophies, and Ahimsa dairy sourcing management.',
    capabilities: [
      'Hierarchical menu builder (Categories → Items)',
      'Instant 86 out-of-stock availability toggles',
      'Brand Themes, Wallpapers & Watermark picker',
      'Vector QR code standee designer & staff roster'
    ],
    tenantId: 'sri-harivansh',
    restaurantType: 'Fine Dining / Pure Veg'
  },
  {
    id: 'cred-owner-biryani',
    title: 'The Royal Biryani & Kebab Darbar Owner',
    category: 'Restaurant Management',
    role: 'owner',
    memberId: 'OWN-202',
    email: 'owner.biryani@sriharivansh.com',
    password: 'Owner@2026',
    pin: '1234',
    name: 'Ustad Farooq Qureshi (Biryani & Grill Owner)',
    targetUrl: '/owner',
    badge: 'Mughlai & Non-Veg Owner',
    badgeColor: 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40',
    description: 'Authentic Mughlai & Charcoal Tandoor restaurant owner. Slow dum pukht clay pot biryani catalog, tandoor kebab stations, and non-veg billing configurations.',
    capabilities: [
      'Halal certified meat & tandoor grill item management',
      'Clay pot dum biryani portion sizing & spice levels',
      'Charcoal live station order pacing coordination',
      'UPI QR checkout configured for royalbiryani@hdfcbank'
    ],
    tenantId: 'royal-biryani',
    restaurantType: 'Casual Dining / Mughlai'
  },
  {
    id: 'cred-owner-trattoria',
    title: 'Trattoria Bella Napoli Owner',
    category: 'Restaurant Management',
    role: 'owner',
    memberId: 'OWN-303',
    email: 'owner.trattoria@sriharivansh.com',
    password: 'Owner@2026',
    pin: '1234',
    name: 'Chef Marco Rossi (Woodfired Kitchen Owner)',
    targetUrl: '/owner',
    badge: 'Italian Bistro Owner',
    badgeColor: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    description: '48-hour fermented Neapolitan pizza, bronze-die handmade pasta, and vegan-friendly Italian antipasti menu management.',
    capabilities: [
      'Woodfired sourdough pizza & pasta modifier catalog',
      'Veg, Vegan & Non-Veg allergen customizer toggles',
      'Table QR standee & Indiranagar dining floor routing',
      'UPI & counter POS billing management'
    ],
    tenantId: 'trattoria-bella',
    restaurantType: 'Casual Dining / Italian'
  },
  {
    id: 'cred-super-admin',
    title: 'Super Admin Platform Master',
    category: 'Platform Admin',
    role: 'super-admin',
    memberId: 'ADM-001',
    email: 'admin@sriharivansh.com',
    password: 'Admin@2026Master',
    pin: '9999',
    name: 'Sri Harivansh (Platform Master)',
    targetUrl: '/super-admin',
    badge: 'Super Admin',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    description: 'Universal platform governance, multi-tenant directory, suspension/activation, global allotments, Theme & Wallpaper Studio, and audit telemetry.',
    capabilities: [
      'Multi-tenant directory & global allotments',
      'Tenant suspension & activation controls',
      'Developer Theme & Wallpaper Studio upload',
      'System-wide audit logs & rate limiter telemetry'
    ]
  },
  {
    id: 'cred-manager',
    title: 'Operations & Floor Manager',
    category: 'Restaurant Management',
    role: 'manager',
    memberId: 'MGR-701',
    email: 'ramesh.manager@gmail.com',
    password: 'Manager@2026',
    pin: '4321',
    name: 'Ramesh Sharma (Operations Manager)',
    targetUrl: '/manager',
    badge: 'Floor Manager',
    badgeColor: 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border-purple-500/40',
    description: 'Floor supervision, dining table assignment, live order tracking, 86 inventory stockout controls, and kitchen pacing coordination.',
    capabilities: [
      'Live floor grid & table occupancy monitoring',
      'Inventory threshold warnings & 86 toggles',
      'Service bell notifications & waiter dispatch',
      'Daily shift revenue & order performance metrics'
    ]
  },
  {
    id: 'cred-kitchen',
    title: 'Executive Head Chef (Kitchen KDS)',
    category: 'Kitchen & Floor',
    role: 'kitchen',
    memberId: 'KTC-402',
    email: 'govind.chef@gmail.com',
    password: 'Kitchen@2026',
    pin: '0000',
    name: 'Chef Govind Maharaj (Head Chef)',
    targetUrl: '/kitchen',
    badge: 'KDS Head Chef',
    badgeColor: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    description: 'Kitchen Display System terminal, real-time ticket preparation queue, cooking countdown timers, course pacing, and item bump-to-ready.',
    capabilities: [
      'Live order queue with preparation timer alerts',
      'One-tap bump tickets from Preparing to Ready',
      'Dietary alerts (Pure Jain, Sattvic, Gluten-Free)',
      'High-contrast kitchen display mode'
    ]
  },
  {
    id: 'cred-dispatch',
    title: 'Floor Captain & Order Dispatch',
    category: 'Kitchen & Floor',
    role: 'dispatch',
    memberId: 'CAP-301',
    email: 'suresh.captain@gmail.com',
    password: 'Captain@2026',
    pin: '2222',
    name: 'Suresh Verma (Floor Captain)',
    targetUrl: '/dispatch',
    badge: 'Dispatch Captain',
    badgeColor: 'bg-blue-500/20 text-blue-700 dark:text-blue-300 border-blue-500/40',
    description: 'Order fulfillment dispatch, table delivery runner assignments, takeaway packaging coordination, and pickup alerts.',
    capabilities: [
      'Order fulfillment queue & runner assignments',
      'Table delivery verification & status transition',
      'Packaging verification for takeaway/office box',
      'Service alert response'
    ]
  },
  {
    id: 'cred-cashier',
    title: 'Front Desk Billing Cashier (POS)',
    category: 'Restaurant Management',
    role: 'cashier',
    memberId: 'CSH-201',
    email: 'pooja.cashier@gmail.com',
    password: 'Cashier@2026',
    pin: '1111',
    name: 'Pooja Patel (Front Cashier)',
    targetUrl: '/cashier',
    badge: 'Front Cashier',
    badgeColor: 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/40',
    description: 'Counter Point-of-Sale terminal, bill settlement, split billing, cash/UPI receipt generation, and table clearance.',
    capabilities: [
      'Counter POS terminal & table bill generation',
      'Split bill calculation & tax breakdowns',
      'Cash and UPI digital settlement recording',
      'Table release and turnover management'
    ]
  },
  {
    id: 'cred-waiter',
    title: 'Floor Waiter / Service Attendant',
    category: 'Kitchen & Floor',
    role: 'waiter',
    memberId: 'SRV-505',
    email: 'waiter.arjun@gmail.com',
    password: 'Waiter@2026',
    pin: '5555',
    name: 'Arjun Kumar (Service Attendant)',
    targetUrl: '/menu?table=T-4',
    badge: 'Table Attendant',
    badgeColor: 'bg-amber-600/20 text-amber-800 dark:text-amber-300 border-amber-600/40',
    description: 'Table assistance, waiter-assisted ordering on behalf of diners, dietary recommendations, and table service call response.',
    capabilities: [
      'Assisted digital table ordering for guests',
      'Instant service bell notification response',
      'Special dietary recommendation assistance',
      'Water, cutlery & bill request fulfillment'
    ]
  },
  {
    id: 'cred-customer',
    title: 'VIP Registered Diner (Loyalty Member)',
    category: 'Diner & Onboarding',
    role: 'user',
    memberId: 'DNR-808',
    email: 'vip.diner@brajheritage.org',
    password: 'Diner@2026',
    pin: '7777',
    name: 'Radha Raman Das (VIP Member)',
    targetUrl: '/portal',
    badge: 'VIP Diner (100 Pts)',
    badgeColor: 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40',
    description: 'Registered customer account with 100+ Sattvic Loyalty Points, past order history, personalized dietary favorites, and order status tracking.',
    capabilities: [
      'Loyalty Points redemption & bonus rewards',
      'Reorder favorite sattvic dishes in 1 tap',
      'Personalized dietary preference persistence',
      'WhatsApp order receipt & tracking'
    ]
  },
  {
    id: 'cred-guest',
    title: 'Walk-In Table Guest (Zero-Login QR)',
    category: 'Diner & Onboarding',
    role: 'guest',
    memberId: 'GST-004',
    email: 'guest.table4@brajheritage.org',
    password: 'Guest@2026',
    pin: '1004',
    name: 'Guest Diner (Table T-4)',
    targetUrl: '/menu?table=T-4&tenant=sri-harivansh',
    badge: 'Table T-4 Guest',
    badgeColor: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-500/40',
    description: 'Frictionless, zero-login dining experience simulated via Table T-4 QR code deep link. Instant access to interactive menu and dietary tags.',
    capabilities: [
      'Zero-permission instant menu browsing',
      'Pure Veg, Jain, and Gluten-Free dietary filters',
      'Interactive cart with custom chef instructions',
      'One-tap Waiter Assistance call bell'
    ]
  },
  {
    id: 'cred-onboarding',
    title: 'Franchise Partner (New Merchant Onboarding)',
    category: 'Diner & Onboarding',
    role: 'onboarding',
    memberId: 'FRN-909',
    email: 'merchant.franchise@gmail.com',
    password: 'Merchant@2026',
    pin: '8888',
    name: 'Vikram Singhania (Franchisee Partner)',
    targetUrl: '/register',
    badge: 'New Merchant',
    badgeColor: 'bg-orange-500/20 text-orange-700 dark:text-orange-300 border-orange-500/40',
    description: 'Self-serve restaurant tenant onboarding experience. 4-step wizard for branch branding, table layout configuration, and menu seeding.',
    capabilities: [
      'Self-serve 4-step tenant registration wizard',
      'Dining floor & table count layout builder',
      'Franchise plan selection & feature activation',
      'Instant demo menu catalog auto-seeding'
    ]
  }
];

export function findTestCredentialByEmail(email: string): TestCredential | undefined {
  const clean = email.trim().toLowerCase();
  return TEST_CREDENTIALS.find(c => c.email.toLowerCase() === clean);
}

export function findTestCredentialByMemberId(memberId: string): TestCredential | undefined {
  const clean = memberId.trim().toUpperCase();
  return TEST_CREDENTIALS.find(c => c.memberId.toUpperCase() === clean);
}
