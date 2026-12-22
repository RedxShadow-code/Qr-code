export type SaaSPlanId = 'starter' | 'pro' | 'enterprise';

export type FeatureKey =
  | 'qrScanner'
  | 'ayurvedicRecommender'
  | 'ayurvedaWisdomBanner'
  | 'officeBoxService'
  | 'liveOrderTracker'
  | 'languageToggle'
  | 'cartOrdering'
  | 'customBrandingTheme'
  | 'printDailyThaliSheet'
  | 'dietaryFilters'
  | 'regionalMap'
  | 'customizeThali'
  | 'tableOccupancy'
  | 'revenueAnalytics'
  | 'menuScheduling'
  | 'serviceBell'
  | 'onlinePayments'
  | 'tableReservations'
  | 'loyaltyRewards'
  | 'automatedEdgeSsl';

export type TenantFeatureEntitlements = Record<FeatureKey, boolean>;

export interface FeatureDefinition {
  key: FeatureKey;
  label: string;
  category: 'Core Menu & QR' | 'Diner Experience' | 'Operations & Analytics' | 'Branding & Print';
  description: string;
}

export const FEATURE_CATALOG: FeatureDefinition[] = [
  {
    key: 'qrScanner',
    label: 'Table QR Scanner & Session Lock',
    category: 'Core Menu & QR',
    description: 'Camera QR scanner button & automatic dining table detection.',
  },
  {
    key: 'cartOrdering',
    label: 'Digital Cart & WhatsApp Ordering',
    category: 'Core Menu & QR',
    description: 'Interactive dining cart drawer and direct order dispatch flow.',
  },
  {
    key: 'liveOrderTracker',
    label: 'Live Kitchen & Order Tracker',
    category: 'Operations & Analytics',
    description: 'Real-time order progression stepper for active dining sessions.',
  },
  {
    key: 'dietaryFilters',
    label: 'Visual Dietary Filter Chips',
    category: 'Diner Experience',
    description: 'Interactive Sattvic, Vegan, Jain, and Gluten-Free dish toggles.',
  },
  {
    key: 'regionalMap',
    label: 'Interactive Regional India Map',
    category: 'Diner Experience',
    description: 'Visual state-by-state India map overlay & Regional Journey filter.',
  },
  {
    key: 'customizeThali',
    label: 'Customize Thali Sides & Portions',
    category: 'Diner Experience',
    description: 'Select/deselect side dishes and adjust Thali portion sizes on dish cards.',
  },
  {
    key: 'languageToggle',
    label: 'Multilingual Devanagari Switcher',
    category: 'Diner Experience',
    description: 'Instant bilingual toggle between English and regional scripts.',
  },
  {
    key: 'ayurvedicRecommender',
    label: 'Ayurvedic Dosha Recommender Quiz',
    category: 'Diner Experience',
    description: 'Interactive Prakriti assessment quiz & curated dish matching.',
  },
  {
    key: 'ayurvedaWisdomBanner',
    label: 'Culinary Heritage Wisdom Banner',
    category: 'Branding & Print',
    description: 'Interactive storytelling section for Prana, Ahimsa & Ojas pillars.',
  },
  {
    key: 'officeBoxService',
    label: 'Corporate Office Box Builder',
    category: 'Operations & Analytics',
    description: 'B2B multi-day meal box configurator & team order workflow.',
  },
  {
    key: 'tableOccupancy',
    label: 'Real-Time Table Occupancy Board',
    category: 'Operations & Analytics',
    description: 'Live Firestore table status board (Empty, Seated, Awaiting Bill).',
  },
  {
    key: 'revenueAnalytics',
    label: 'Order Revenue & Top-Dishes Charts',
    category: 'Operations & Analytics',
    description: 'Manager panel trend charts and dish performance breakdown.',
  },
  {
    key: 'menuScheduling',
    label: 'Daypart Menu Scheduling (Breakfast/Lunch/Dinner)',
    category: 'Operations & Analytics',
    description: 'Automatic time-based visibility rules for categories and dishes.',
  },
  {
    key: 'serviceBell',
    label: 'Table Waiter Call & Service Bell',
    category: 'Core Menu & QR',
    description: 'Seated diners can ring floor captains for water, cutlery, or bill requests.',
  },
  {
    key: 'customBrandingTheme',
    label: 'White-Label Brand & Theme Engine',
    category: 'Branding & Print',
    description: 'Custom typography pairings, hex color accents, and bespoke motifs.',
  },
  {
    key: 'printDailyThaliSheet',
    label: 'Print Daily Thali Menu Sheet',
    category: 'Branding & Print',
    description: 'Formatted physical table menu generator with kitchen stamp.',
  },
  {
    key: 'onlinePayments',
    label: 'Online Payment Capture (Razorpay / Stripe / UPI)',
    category: 'Operations & Analytics',
    description: 'Built-in checkout gateway capture for Razorpay, Stripe Express, and dynamic UPI QR settlements.',
  },
  {
    key: 'tableReservations',
    label: 'Table Reservations & Waitlist Engine',
    category: 'Operations & Analytics',
    description: 'Live floor capacity booking, automated waitlist promotions, and floor dispatch seating.',
  },
  {
    key: 'loyaltyRewards',
    label: 'Guest Loyalty Points & Rewards CRM',
    category: 'Diner Experience',
    description: 'Diner points accrual, tier progression (Bronze/Silver/Gold/Royal), and instant bill redemption.',
  },
  {
    key: 'automatedEdgeSsl',
    label: 'Automated Edge SSL (TLS 1.3)',
    category: 'Branding & Print',
    description: 'Zero-config edge TLS 1.3 certificate provisioning and auto-renewal for custom domains.',
  },
];

export const ALL_FEATURE_KEYS: FeatureKey[] = FEATURE_CATALOG.map((f) => f.key);

export interface PlanTierConfig {
  id: SaaSPlanId;
  name: string;
  subtitle: string;
  monthlyPrice: number;
  annualPrice: number;
  trialDays: number;
  concurrentUsersIncluded: number;
  tableLimit: number;
  dishLimit: number | null;
  includedFeatures: Record<FeatureKey, boolean>;
  updatedAt?: string;
}

export interface AddonFeatureConfig {
  id: string;
  featureKey: FeatureKey;
  name: string;
  description: string;
  amount: number;
  billingType: 'monthly' | 'one_time' | 'per_table';
  isActive: boolean;
  updatedAt?: string;
}

export interface PlatformEntitlementsCatalog {
  plans: Record<SaaSPlanId, PlanTierConfig>;
  addons: AddonFeatureConfig[];
  updatedAt: string;
}

export const defaultFeatureEntitlements: TenantFeatureEntitlements = {
  qrScanner: true,
  ayurvedicRecommender: true,
  ayurvedaWisdomBanner: true,
  officeBoxService: true,
  liveOrderTracker: true,
  languageToggle: true,
  cartOrdering: true,
  customBrandingTheme: true,
  printDailyThaliSheet: false,
  dietaryFilters: true,
  regionalMap: true,
  customizeThali: true,
  tableOccupancy: true,
  revenueAnalytics: true,
  menuScheduling: true,
  serviceBell: true,
  onlinePayments: true,
  tableReservations: true,
  loyaltyRewards: true,
  automatedEdgeSsl: true,
};

export const DEFAULT_PLAN_CONFIGS: Record<SaaSPlanId, PlanTierConfig> = {
  starter: {
    id: 'starter',
    name: 'Starter Plan',
    subtitle: 'For cafés, cloud kitchens & single-floor outlets (14-Day Trial)',
    monthlyPrice: 499,
    annualPrice: 4788,
    trialDays: 14,
    concurrentUsersIncluded: 50,
    tableLimit: 15,
    dishLimit: 100,
    includedFeatures: {
      qrScanner: true,
      cartOrdering: true,
      liveOrderTracker: false,
      dietaryFilters: true,
      regionalMap: false,
      customizeThali: true,
      languageToggle: false,
      ayurvedicRecommender: false,
      ayurvedaWisdomBanner: false,
      officeBoxService: false,
      tableOccupancy: true,
      revenueAnalytics: false,
      menuScheduling: false,
      serviceBell: false,
      customBrandingTheme: false,
      printDailyThaliSheet: false,
      onlinePayments: false,
      tableReservations: false,
      loyaltyRewards: false,
      automatedEdgeSsl: false,
    },
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  pro: {
    id: 'pro',
    name: 'Pro Plan',
    subtitle: 'For full-service dining rooms & regional kitchens (14-Day Trial)',
    monthlyPrice: 1499,
    annualPrice: 14388,
    trialDays: 14,
    concurrentUsersIncluded: 250,
    tableLimit: 40,
    dishLimit: null,
    includedFeatures: {
      qrScanner: true,
      cartOrdering: true,
      liveOrderTracker: true,
      dietaryFilters: true,
      regionalMap: true,
      customizeThali: true,
      languageToggle: true,
      ayurvedicRecommender: true,
      ayurvedaWisdomBanner: true,
      officeBoxService: true,
      tableOccupancy: true,
      revenueAnalytics: true,
      menuScheduling: true,
      serviceBell: true,
      customBrandingTheme: true,
      printDailyThaliSheet: false,
      onlinePayments: true,
      tableReservations: true,
      loyaltyRewards: true,
      automatedEdgeSsl: true,
    },
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise Plan',
    subtitle: 'For multi-floor flagship palaces & hospitality groups (14-Day Trial)',
    monthlyPrice: 4999,
    annualPrice: 47988,
    trialDays: 14,
    concurrentUsersIncluded: 1000,
    tableLimit: 200,
    dishLimit: null,
    includedFeatures: {
      qrScanner: true,
      cartOrdering: true,
      liveOrderTracker: true,
      dietaryFilters: true,
      regionalMap: true,
      customizeThali: true,
      languageToggle: true,
      ayurvedicRecommender: true,
      ayurvedaWisdomBanner: true,
      officeBoxService: true,
      tableOccupancy: true,
      revenueAnalytics: true,
      menuScheduling: true,
      serviceBell: true,
      customBrandingTheme: true,
      printDailyThaliSheet: true,
      onlinePayments: true,
      tableReservations: true,
      loyaltyRewards: true,
      automatedEdgeSsl: true,
    },
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
};

export function calculateTrialEndsAt(trialDays: number = 14, fromDate: Date = new Date()): string {
  const safeDays = Math.max(1, Math.min(90, Math.round(trialDays)));
  return new Date(fromDate.getTime() + safeDays * 24 * 60 * 60 * 1000).toISOString();
}

export const DEFAULT_ADDON_CATALOG: AddonFeatureConfig[] = [
  {
    id: 'addon-regional-map',
    featureKey: 'regionalMap',
    name: 'Interactive Regional India Map Overlay',
    description: 'Visual state-by-state SVG map on the menu so guests browse dishes geographically.',
    amount: 499,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: 'addon-customize-thali',
    featureKey: 'customizeThali',
    name: 'Customize Thali Sides & Portion Studio',
    description: 'Let diners deselect side dishes and switch portion sizes right from menu cards.',
    amount: 399,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: 'addon-revenue-analytics',
    featureKey: 'revenueAnalytics',
    name: 'Manager Revenue & Top-Dishes Charts',
    description: 'Daily revenue trend curves and category/dish breakdown analytics for managers.',
    amount: 699,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: 'addon-print-thali',
    featureKey: 'printDailyThaliSheet',
    name: 'Print Daily Thali Paper Sheet Engine',
    description: 'Formatted print-ready table tent & daily thali paper sheet generator.',
    amount: 299,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: 'addon-office-box',
    featureKey: 'officeBoxService',
    name: 'Corporate Office Box Configurator',
    description: 'Unlock B2B corporate daily thali boxes and bulk team ordering.',
    amount: 799,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-11-20T00:00:00.000Z',
  },
  {
    id: 'addon-online-payments',
    featureKey: 'onlinePayments',
    name: 'Online Payment Capture Gateway (v2)',
    description: 'Accept Razorpay, Stripe Express, and verified UPI payments directly in menu checkout.',
    amount: 599,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'addon-table-reservations',
    featureKey: 'tableReservations',
    name: 'Table Reservations & Waitlist Engine (v2)',
    description: 'Time-slot booking capacity, automated waitlist queue, and dispatch floor assignment.',
    amount: 499,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'addon-loyalty-rewards',
    featureKey: 'loyaltyRewards',
    name: 'Guest Loyalty & Rewards Program (v2)',
    description: 'Points wallet, tier perks, and instant cart bill discount redemption by phone number.',
    amount: 599,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'addon-edge-ssl',
    featureKey: 'automatedEdgeSsl',
    name: 'Automated Edge SSL Certificates (v2)',
    description: 'Managed TLS 1.3 edge certificates and auto-renewal for restaurant custom domains.',
    amount: 299,
    billingType: 'monthly',
    isActive: true,
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

export const DEFAULT_ENTITLEMENTS_CATALOG: PlatformEntitlementsCatalog = {
  plans: DEFAULT_PLAN_CONFIGS,
  addons: DEFAULT_ADDON_CATALOG,
  updatedAt: '2026-11-20T00:00:00.000Z',
};

export interface EntitlementTenantLike {
  plan?: SaaSPlanId | string;
  tableCount?: number;
  billingCycle?: 'monthly' | 'annual';
  concurrentUsersLimit?: number;
  capacityAddonAmount?: number;
  purchasedAddonIds?: string[];
  addonPriceOverrides?: Record<string, number>;
  featureOverrides?: Partial<Record<FeatureKey, boolean>>;
  featureEntitlements?: Partial<TenantFeatureEntitlements>;
}

export interface ResolvedFeatureEntry {
  enabled: boolean;
  source: 'plan' | 'addon' | 'override_on' | 'override_off' | 'default';
  addonId?: string;
  addonName?: string;
}

export function normalizePlanId(plan?: string): SaaSPlanId {
  if (plan === 'starter' || plan === 'pro' || plan === 'enterprise') {
    return plan;
  }
  return 'pro';
}

/**
 * Resolves the effective feature map for a tenant based on:
 *   1. Assigned plan's includedFeatures
 *   2. Any active purchasedAddons linked to the tenant
 *   3. Explicit per-restaurant featureOverrides (Super Admin override wins)
 */
export function resolveEffectiveEntitlements(
  tenant: EntitlementTenantLike,
  catalog: PlatformEntitlementsCatalog = DEFAULT_ENTITLEMENTS_CATALOG
): Record<FeatureKey, ResolvedFeatureEntry> {
  const planId = normalizePlanId(tenant.plan);
  const planCfg = catalog.plans[planId] || DEFAULT_PLAN_CONFIGS[planId];
  const purchasedSet = new Set(Array.isArray(tenant.purchasedAddonIds) ? tenant.purchasedAddonIds : []);
  const activeAddonsByFeature = new Map<FeatureKey, AddonFeatureConfig>();

  for (const addon of catalog.addons) {
    if (addon.isActive && purchasedSet.has(addon.id)) {
      activeAddonsByFeature.set(addon.featureKey, addon);
    }
  }

  const overrides = tenant.featureOverrides || {};
  const result = {} as Record<FeatureKey, ResolvedFeatureEntry>;

  for (const key of ALL_FEATURE_KEYS) {
    const planEnabled = planCfg.includedFeatures[key] ?? defaultFeatureEntitlements[key];
    const purchasedAddon = activeAddonsByFeature.get(key);

    if (typeof overrides[key] === 'boolean') {
      result[key] = {
        enabled: overrides[key] as boolean,
        source: overrides[key] ? 'override_on' : 'override_off',
        ...(purchasedAddon ? { addonId: purchasedAddon.id, addonName: purchasedAddon.name } : {}),
      };
    } else if (purchasedAddon) {
      result[key] = {
        enabled: true,
        source: 'addon',
        addonId: purchasedAddon.id,
        addonName: purchasedAddon.name,
      };
    } else {
      result[key] = {
        enabled: Boolean(planEnabled),
        source: 'plan',
      };
    }
  }

  return result;
}

export function toBooleanEntitlements(
  resolved: Record<FeatureKey, ResolvedFeatureEntry>
): TenantFeatureEntitlements {
  const out = {} as TenantFeatureEntitlements;
  for (const key of ALL_FEATURE_KEYS) {
    out[key] = Boolean(resolved[key]?.enabled);
  }
  return out;
}

export interface AddonChargeBreakdown {
  addon: AddonFeatureConfig;
  unitAmount: number;
  effectiveAmount: number;
  isCustomAmount: boolean;
}

export interface TenantBillingSummary {
  planId: SaaSPlanId;
  billingCycle: 'monthly' | 'annual';
  basePlanAmount: number;
  addonsTotal: number;
  capacityAddonAmount: number;
  totalAmount: number;
  purchasedAddons: AddonChargeBreakdown[];
}

export function calculateTenantBillingSummary(
  tenant: EntitlementTenantLike,
  catalog: PlatformEntitlementsCatalog = DEFAULT_ENTITLEMENTS_CATALOG
): TenantBillingSummary {
  const planId = normalizePlanId(tenant.plan);
  const billingCycle = tenant.billingCycle === 'annual' ? 'annual' : 'monthly';
  const planCfg = catalog.plans[planId] || DEFAULT_PLAN_CONFIGS[planId];
  const basePlanAmount = billingCycle === 'annual' ? planCfg.annualPrice : planCfg.monthlyPrice;
  const tableCount = Math.max(1, Number(tenant.tableCount) || 12);

  const purchasedSet = new Set(Array.isArray(tenant.purchasedAddonIds) ? tenant.purchasedAddonIds : []);
  const priceOverrides = tenant.addonPriceOverrides || {};

  const purchasedAddons: AddonChargeBreakdown[] = [];
  let addonsTotal = 0;

  for (const addon of catalog.addons) {
    if (!purchasedSet.has(addon.id)) continue;
    const hasCustom = typeof priceOverrides[addon.id] === 'number' && Number.isFinite(priceOverrides[addon.id]);
    const unitAmount = hasCustom ? Math.max(0, Number(priceOverrides[addon.id])) : Math.max(0, addon.amount);

    let effectiveAmount = unitAmount;
    if (addon.billingType === 'per_table') {
      effectiveAmount = unitAmount * tableCount * (billingCycle === 'annual' ? 12 : 1);
    } else if (addon.billingType === 'monthly' && billingCycle === 'annual') {
      effectiveAmount = unitAmount * 12;
    }

    addonsTotal += effectiveAmount;
    purchasedAddons.push({
      addon,
      unitAmount,
      effectiveAmount,
      isCustomAmount: hasCustom,
    });
  }

  let capacityAddonAmount = 0;
  if (typeof tenant.capacityAddonAmount === 'number' && Number.isFinite(tenant.capacityAddonAmount) && tenant.capacityAddonAmount > 0) {
    capacityAddonAmount = Math.round(tenant.capacityAddonAmount);
  } else if (typeof tenant.concurrentUsersLimit === 'number' && Number.isFinite(tenant.concurrentUsersLimit)) {
    const includedConcurrency = planCfg.concurrentUsersIncluded ?? (planId === 'starter' ? 50 : planId === 'pro' ? 250 : 1000);
    const extra = Math.max(0, Math.round(tenant.concurrentUsersLimit) - includedConcurrency);
    if (extra > 0) {
      const blocks = Math.ceil(extra / 100);
      const monthly = blocks * 299;
      capacityAddonAmount = billingCycle === 'annual' ? Math.round(monthly * 12 * 0.8) : monthly;
    }
  }

  return {
    planId,
    billingCycle,
    basePlanAmount,
    addonsTotal,
    capacityAddonAmount,
    totalAmount: basePlanAmount + addonsTotal + capacityAddonAmount,
    purchasedAddons,
  };
}

export interface PlanCapCheckResult {
  allowed: boolean;
  limit: number | null;
  current: number;
  remaining: number | null;
  planId: SaaSPlanId;
  planName: string;
  reason?: string;
}

export function getPlanTableLimit(
  tenant?: Pick<EntitlementTenantLike, 'plan'> | null,
  catalog: PlatformEntitlementsCatalog = DEFAULT_ENTITLEMENTS_CATALOG
): number {
  const planId = normalizePlanId(tenant?.plan);
  const planCfg = catalog.plans[planId] || DEFAULT_PLAN_CONFIGS[planId];
  return Number.isFinite(planCfg.tableLimit) && planCfg.tableLimit > 0 ? planCfg.tableLimit : 15;
}

export function getPlanDishLimit(
  tenant?: Pick<EntitlementTenantLike, 'plan'> | null,
  catalog: PlatformEntitlementsCatalog = DEFAULT_ENTITLEMENTS_CATALOG
): number | null {
  const planId = normalizePlanId(tenant?.plan);
  const planCfg = catalog.plans[planId] || DEFAULT_PLAN_CONFIGS[planId];
  if (planCfg.dishLimit === null || planCfg.dishLimit === undefined) {
    return null;
  }
  return Number.isFinite(planCfg.dishLimit) && planCfg.dishLimit > 0 ? planCfg.dishLimit : null;
}

export function countTenantTables(floors?: Array<{ tables?: string[] }> | null): number {
  if (!Array.isArray(floors) || floors.length === 0) return 0;
  return floors.reduce((sum, floor) => sum + (Array.isArray(floor.tables) ? floor.tables.length : 0), 0);
}

export function canAddDishToTenant(
  tenant: Pick<EntitlementTenantLike, 'plan'> | null | undefined,
  currentDishCount: number,
  addingCount: number = 1,
  catalog: PlatformEntitlementsCatalog = DEFAULT_ENTITLEMENTS_CATALOG
): PlanCapCheckResult {
  const planId = normalizePlanId(tenant?.plan);
  const planCfg = catalog.plans[planId] || DEFAULT_PLAN_CONFIGS[planId];
  const limit = getPlanDishLimit(tenant, catalog);
  if (limit === null) {
    return {
      allowed: true,
      limit: null,
      current: currentDishCount,
      remaining: null,
      planId,
      planName: planCfg.name,
    };
  }
  const remaining = Math.max(0, limit - currentDishCount);
  const allowed = currentDishCount + addingCount <= limit;
  return {
    allowed,
    limit,
    current: currentDishCount,
    remaining,
    planId,
    planName: planCfg.name,
    ...(!allowed
      ? {
          reason: `${planCfg.name} supports up to ${limit} menu dishes (currently ${currentDishCount}/${limit}). Upgrade to Pro for unlimited dishes.`,
        }
      : {}),
  };
}

export function canAddTablesToTenant(
  tenant: Pick<EntitlementTenantLike, 'plan'> | null | undefined,
  currentTableCount: number,
  addingCount: number = 1,
  catalog: PlatformEntitlementsCatalog = DEFAULT_ENTITLEMENTS_CATALOG
): PlanCapCheckResult {
  const planId = normalizePlanId(tenant?.plan);
  const planCfg = catalog.plans[planId] || DEFAULT_PLAN_CONFIGS[planId];
  const limit = getPlanTableLimit(tenant, catalog);
  const remaining = Math.max(0, limit - currentTableCount);
  const allowed = currentTableCount + addingCount <= limit;
  return {
    allowed,
    limit,
    current: currentTableCount,
    remaining,
    planId,
    planName: planCfg.name,
    ...(!allowed
      ? {
          reason: `${planCfg.name} supports up to ${limit} dining tables (currently ${currentTableCount}/${limit}). Upgrade your plan to add more tables.`,
        }
      : {}),
  };
}

