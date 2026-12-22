export type AdminFeatureKey = 
  | 'live-orders'
  | 'completed-orders'
  | 'menu-catalog'
  | 'table-dispatch'
  | 'table-occupancy'
  | 'qr-codes'
  | 'sales-analytics'
  | 'content-cms'
  | 'welcome-studio'
  | 'storefront-gateway'
  | 'office-box'
  | 'staff-roster'
  | 'restaurant-profile'
  | 'scalability-report'
  | 'figma-export'
  | 'reservations'
  | 'loyalty-rewards';

export interface AdminFeatureMeta {
  key: AdminFeatureKey;
  label: string;
  shortLabel?: string;
  category: 'daily-operations' | 'tables-qr' | 'analytics-insights' | 'storefront-marketing' | 'settings-config';
  categoryLabel: string;
  usageTier: 'daily-active' | 'regular' | 'occasional' | 'setup';
  description: string;
  iconName: string;
  badge?: string;
}

export const ADMIN_AVAILABLE_FEATURES: AdminFeatureMeta[] = [
  // 1. DAILY OPERATIONS (Most used during service)
  {
    key: 'live-orders',
    label: 'Live Orders & Kitchen Pipeline',
    shortLabel: 'Live Orders',
    category: 'daily-operations',
    categoryLabel: '⚡ Daily Operations',
    usageTier: 'daily-active',
    description: 'Real-time kitchen order tickets, WhatsApp notifications, prep status, and bill slips.',
    iconName: 'ClipboardList',
    badge: 'Live'
  },
  {
    key: 'completed-orders',
    label: 'Completed Orders & Performance',
    shortLabel: 'Completed Orders',
    category: 'daily-operations',
    categoryLabel: '⚡ Daily Operations',
    usageTier: 'daily-active',
    description: 'Chronological order history and fulfilment performance tracking, pulled directly from Firestore database.',
    iconName: 'CheckCircle2',
    badge: 'Firestore'
  },
  {
    key: 'menu-catalog',
    label: 'Menu Catalog & 86 Availability',
    shortLabel: 'Menu & 86 Toggles',
    category: 'daily-operations',
    categoryLabel: '⚡ Daily Operations',
    usageTier: 'daily-active',
    description: 'Instant 86 out-of-stock toggles, pricing, categories, subcategories, and spice levels.',
    iconName: 'Utensils'
  },
  {
    key: 'table-dispatch',
    label: 'Table Bookings & Seating Dispatch',
    shortLabel: 'Table Seating',
    category: 'daily-operations',
    categoryLabel: '⚡ Daily Operations',
    usageTier: 'daily-active',
    description: 'Dining floor seating occupancy, active table assignments, and guest reservations.',
    iconName: 'ChefHat'
  },
  {
    key: 'reservations',
    label: 'Table Reservations & Waitlist Desk (v2)',
    shortLabel: 'Reservations Desk',
    category: 'daily-operations',
    categoryLabel: '⚡ Daily Operations',
    usageTier: 'daily-active',
    description: 'Manage guest table reservations, automated waitlist queue, table assignments, and floor seating transitions.',
    iconName: 'CalendarCheck',
    badge: 'v2'
  },

  // 2. TABLES & QR CODES (High frequency / Setup)
  {
    key: 'table-occupancy',
    label: 'Table Occupancy & Active Controls',
    shortLabel: 'Table Occupancy',
    category: 'tables-qr',
    categoryLabel: '📱 QR & Dining Tables',
    usageTier: 'daily-active',
    description: 'Real-time Firestore table occupancy status and active/closed toggles that prevent new orders on closed tables.',
    iconName: 'ToggleRight',
    badge: 'Live'
  },
  {
    key: 'qr-codes',
    label: 'QR Code Generator & Table Standees',
    shortLabel: 'QR Code Generator',
    category: 'tables-qr',
    categoryLabel: '📱 QR & Dining Tables',
    usageTier: 'regular',
    description: 'Generate and download unique, brand-styled QR codes for specific dining tables or service areas.',
    iconName: 'QrCode'
  },

  // 3. ANALYTICS & REVENUE INSIGHTS (Daily / Weekly review)
  {
    key: 'sales-analytics',
    label: 'Sales Charts & Dish Analytics',
    shortLabel: 'Sales & Revenue',
    category: 'analytics-insights',
    categoryLabel: '📈 Insights & Revenue',
    usageTier: 'regular',
    description: 'Top selling dishes, category performance, live revenue tables, and ordering trends.',
    iconName: 'BarChart2'
  },

  // 4. STOREFRONT & MARKETING (Weekly / Monthly customizer)
  {
    key: 'content-cms',
    label: 'Content Management System (CMS)',
    shortLabel: 'CMS & Stories',
    category: 'storefront-marketing',
    categoryLabel: '🎨 Storefront & Marketing',
    usageTier: 'regular',
    description: 'Create, edit, and publish dynamic announcements, culinary stories, kitchen highlights, and diner FAQs across web & QR.',
    iconName: 'FileText',
    badge: 'CMS'
  },
  {
    key: 'welcome-studio',
    label: 'Welcome Page & Brand Studio',
    shortLabel: 'Welcome Page Studio',
    category: 'storefront-marketing',
    categoryLabel: '🎨 Storefront & Marketing',
    usageTier: 'regular',
    description: 'One centralized studio to upload logo, set restaurant name, and page-by-page customize every welcome section with live preview.',
    iconName: 'Sparkles',
    badge: 'Centralized'
  },
  {
    key: 'storefront-gateway',
    label: 'Storefront & Homepage Modules',
    shortLabel: 'Storefront Customizer',
    category: 'storefront-marketing',
    categoryLabel: '🎨 Storefront & Marketing',
    usageTier: 'occasional',
    description: 'Homepage highlight modules (Ayurvedic Harmonizer, Sacred Wisdom), portal cards & hero slides.',
    iconName: 'LayoutGrid'
  },
  {
    key: 'office-box',
    label: 'Office Box Thali Designer',
    shortLabel: 'Office Thalis',
    category: 'storefront-marketing',
    categoryLabel: '🎨 Storefront & Marketing',
    usageTier: 'occasional',
    description: 'Configure corporate thali meal subscription rules, packaging presets, and delivery tiers.',
    iconName: 'Package'
  },
  {
    key: 'loyalty-rewards',
    label: 'Guest Loyalty & Rewards CRM (v2)',
    shortLabel: 'Loyalty & Rewards',
    category: 'storefront-marketing',
    categoryLabel: '🎨 Storefront & Marketing',
    usageTier: 'regular',
    description: 'Configure diner reward earn/redeem rules, tier multipliers, and member points wallets.',
    iconName: 'Gift',
    badge: 'v2'
  },

  // 5. SETTINGS & BRAND IDENTITY (Occasional / Set Once)
  {
    key: 'staff-roster',
    label: 'Staff Roster & Google Whitelist',
    shortLabel: 'Staff & Panels',
    category: 'settings-config',
    categoryLabel: '⚙️ Settings & Identity',
    usageTier: 'setup',
    description: 'Manage staff member IDs, roles, authorized Google Gmail IDs, PINs, and separate panel slash URLs (/manager, /kitchen, /dispatch, /cashier).',
    iconName: 'Users',
    badge: 'Security'
  },
  {
    key: 'restaurant-profile',
    label: 'Brand Identity & Restaurant Settings',
    shortLabel: 'Brand Settings',
    category: 'settings-config',
    categoryLabel: '⚙️ Settings & Identity',
    usageTier: 'setup',
    description: 'Restaurant logo, phone, WhatsApp number, opening hours, theme colors, and dietary badges.',
    iconName: 'Building2'
  },
  {
    key: 'scalability-report',
    label: 'System Scalability & Firebase Limits Report',
    shortLabel: 'Scalability Report',
    category: 'analytics-insights',
    categoryLabel: '📈 Insights & Revenue',
    usageTier: 'regular',
    description: 'Visualizes concurrent diner capacity, server request quotas, token bucket limits, and load simulations based on current Firebase configuration.',
    iconName: 'Server',
    badge: 'Limits'
  },
  {
    key: 'figma-export',
    label: 'Figma Design System Exporter',
    shortLabel: 'Figma Exporter',
    category: 'storefront-marketing',
    categoryLabel: '🎨 Storefront & Marketing',
    usageTier: 'setup',
    description: 'Export and download complete frontend design tokens, vector HTML frames, and styling guides for Figma redesign.',
    iconName: 'Palette',
    badge: 'Figma'
  }
];

export interface CustomRolePanel {
  id: string;
  name: string;
  description: string;
  roleType: 'owner' | 'kitchen' | 'custom';
  isDefault?: boolean;
  passcode?: string; // Optional simple staff PIN for fast panel access
  assignedEmail?: string; // Assigned user/staff email address
  assignedEmails?: string[]; // Optional list of authorized email IDs
  allowedFeatures: AdminFeatureKey[];
  badgeColor?: string;
  createdAt: string;
}

export const DEFAULT_RESTAURANT_ROLES: CustomRolePanel[] = [
  {
    id: 'role-owner',
    name: 'Restaurant Owner / Manager',
    description: 'Full master access to live kitchen orders, menu items, table QR codes, revenue analytics, branding, and team roles.',
    roleType: 'owner',
    isDefault: true,
    passcode: '1234',
    assignedEmail: 'owner@sriharivansh.com',
    allowedFeatures: [
      'live-orders',
      'completed-orders',
      'menu-catalog',
      'table-dispatch',
      'table-occupancy',
      'qr-codes',
      'sales-analytics',
      'content-cms',
      'welcome-studio',
      'storefront-gateway',
      'office-box',
      'staff-roster',
      'restaurant-profile',
      'scalability-report',
      'reservations',
      'loyalty-rewards'
    ],
    badgeColor: 'bg-saffron text-white',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'role-kitchen',
    name: 'Kitchen & Order Operations',
    description: 'Distraction-free panel for kitchen chef & counter staff to manage live orders and table dispatch.',
    roleType: 'kitchen',
    isDefault: true,
    passcode: '0000',
    assignedEmail: 'kitchen@sriharivansh.com',
    allowedFeatures: [
      'live-orders',
      'completed-orders',
      'table-dispatch',
      'menu-catalog'
    ],
    badgeColor: 'bg-emerald-700 text-white',
    createdAt: '2026-01-01T00:00:00.000Z'
  }
];
