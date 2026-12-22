import { z } from 'zod';
import { sanitizeText } from '../middleware/securityGuard';

export class ZodValidationHttpError extends Error {
  public readonly statusCode: number;
  public readonly issues: Array<{ path: string; message: string }>;
  public readonly isPriceTamper: boolean;

  constructor(
    statusCode: number,
    message: string,
    issues: Array<{ path: string; message: string }> = [],
    isPriceTamper = false
  ) {
    super(message);
    this.name = 'ZodValidationHttpError';
    this.statusCode = statusCode;
    this.issues = issues;
    this.isPriceTamper = isPriceTamper;
  }
}

const PRICE_SENSITIVE_PATHS = new Set([
  'price',
  'totalAmount',
  'planAmount',
  'subtotal',
  'taxAmount',
  'quantity',
  'variants',
  'addons'
]);

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;

const safeHexColorSchema = z
  .string()
  .trim()
  .refine(val => val === '' || HEX_COLOR_REGEX.test(val), {
    message: 'Color must be a valid hex code (e.g., #1E3D2F or #D97706).'
  });

const safeUrlOrAssetSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    val => {
      if (!val) return true;
      const lower = val.toLowerCase();
      if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/html')) {
        return false;
      }
      return (
        val.startsWith('https://') ||
        val.startsWith('http://') ||
        val.startsWith('/') ||
        lower.startsWith('data:image/')
      );
    },
    { message: 'URL must use https://, http://, a relative asset path (/), or a valid data:image URI.' }
  );

const sanitizedStr = (maxLen: number) =>
  z.string().transform(v => sanitizeText(v, maxLen));

const safeIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9._-]+$/, 'Identifier contains invalid characters.');

const finitePriceSchema = z
  .number({ message: 'Price must be a valid number.' })
  .finite('Price must be a finite number.')
  .min(0, 'Price cannot be negative.')
  .max(1_000_000, 'Price exceeds maximum permissible menu item limit (1,000,000).');

// =========================================================================
// MENU, CATEGORY & DISH PRICE VALIDATION SCHEMAS
// =========================================================================

export const dishVariantSchema = z.object({
  id: sanitizedStr(64).optional(),
  name: sanitizedStr(80).optional(),
  label: sanitizedStr(80).optional(),
  price: finitePriceSchema
});

export const dishAddonSchema = z.object({
  id: sanitizedStr(64).optional(),
  name: sanitizedStr(80),
  price: z
    .number({ message: 'Addon price must be a valid number.' })
    .finite()
    .min(0, 'Addon price cannot be negative.')
    .max(100_000, 'Addon price exceeds limit.')
});

export const dishUpsertSchema = z
  .object({
    id: safeIdSchema.optional(),
    dishId: safeIdSchema.optional(),
    name: sanitizedStr(140).refine(v => v.length >= 1, 'Dish name cannot be empty.').optional(),
    hindiName: sanitizedStr(140).optional(),
    description: sanitizedStr(600).optional(),
    category: sanitizedStr(100).optional(),
    subcategory: sanitizedStr(100).optional(),
    price: finitePriceSchema.optional(),
    originalPrice: finitePriceSchema.optional(),
    image: safeUrlOrAssetSchema.optional(),
    imageUrl: safeUrlOrAssetSchema.optional(),
    isAvailable: z.boolean().optional(),
    inStock: z.boolean().optional(),
    isActive: z.boolean().optional(),
    isBestseller: z.boolean().optional(),
    isChefSpecial: z.boolean().optional(),
    isVeg: z.boolean().optional(),
    isJain: z.boolean().optional(),
    isVegan: z.boolean().optional(),
    isGlutenFree: z.boolean().optional(),
    spiceLevel: z.union([sanitizedStr(32), z.number().min(0).max(5)]).optional(),
    dietary: sanitizedStr(64).optional(),
    dietaryTags: z.array(sanitizedStr(40)).max(15).optional(),
    allergens: z.array(sanitizedStr(40)).max(15).optional(),
    prepTime: z.union([sanitizedStr(32), z.number().int().min(0).max(300)]).optional(),
    calories: z.union([sanitizedStr(32), z.number().int().min(0).max(10000)]).optional(),
    stockCount: z.number().int().min(0).max(100_000).nullable().optional(),
    lowStockThreshold: z.number().int().min(0).max(10_000).optional(),
    variants: z.array(dishVariantSchema).max(20).optional(),
    addons: z.array(dishAddonSchema).max(30).optional(),
    tenantId: safeIdSchema.optional(),
    restaurantId: safeIdSchema.optional()
  })
  .refine(
    data => Boolean(data.id) || (typeof data.name === 'string' && data.name.length > 0),
    { message: 'Dish name is required when creating a new dish.', path: ['name'] }
  );

export const dishStockPatchSchema = z
  .object({
    isAvailable: z.boolean().optional(),
    inStock: z.boolean().optional(),
    stockCount: z.number().int().min(0).max(100_000).optional()
  })
  .strict();

export const categoryUpsertSchema = z.object({
  id: safeIdSchema.optional(),
  name: sanitizedStr(100).refine(v => v.length >= 1, 'Category name is required.').optional(),
  hindiName: sanitizedStr(100).optional(),
  description: sanitizedStr(400).optional(),
  subcategories: z.array(sanitizedStr(80)).max(40).optional(),
  displayOrder: z.number().int().min(0).max(1000).optional(),
  isAvailable: z.boolean().optional(),
  isActive: z.boolean().optional(),
  image: safeUrlOrAssetSchema.optional()
});

// =========================================================================
// ORDERS & OFFLINE BATCH SYNC SCHEMAS
// =========================================================================

export const orderItemSchema = z.object({
  id: sanitizedStr(128).optional(),
  dishId: sanitizedStr(128).optional(),
  name: sanitizedStr(140).refine(v => v.length >= 1, 'Order item name cannot be empty.'),
  price: finitePriceSchema,
  quantity: z
    .number({ message: 'Quantity must be an integer.' })
    .int('Quantity must be a whole number.')
    .min(1, 'Minimum quantity is 1.')
    .max(99, 'Maximum quantity per line item is 99.'),
  dietary: sanitizedStr(40).optional(),
  spiceLevel: sanitizedStr(32).optional(),
  notes: sanitizedStr(200).optional()
});

export const orderCreateSchema = z.object({
  id: sanitizedStr(80).optional(),
  orderId: sanitizedStr(80).optional(),
  tenantId: safeIdSchema.optional(),
  userId: safeIdSchema.optional(),
  tableNumber: z.union([sanitizedStr(20), z.number().int().min(0).max(9999)]).optional(),
  customerName: sanitizedStr(120).optional(),
  customerPhone: sanitizedStr(32).optional(),
  phone: sanitizedStr(32).optional(),
  userEmail: z
    .string()
    .trim()
    .max(160)
    .refine(v => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid customer email format.')
    .optional(),
  orderType: z.enum(['dine-in', 'takeaway', 'office_box', 'office-box', 'delivery', 'pickup']).optional(),
  items: z.array(orderItemSchema).max(100).default([]),
  itemsSummary: sanitizedStr(1000).optional(),
  totalAmount: z
    .number({ message: 'totalAmount must be a valid number.' })
    .finite('totalAmount must be finite.')
    .min(0, 'totalAmount cannot be negative.')
    .max(10_000_000, 'totalAmount exceeds maximum permissible order limit.')
    .optional(),
  address: sanitizedStr(260).optional(),
  paymentMethod: sanitizedStr(64).optional(),
  notes: sanitizedStr(400).optional(),
  serviceCallType: z.enum(['water', 'cutlery', 'bill', 'waiter']).optional(),
  isOfflineSync: z.boolean().optional(),
  offlineId: sanitizedStr(80).optional(),
  idempotencyKey: sanitizedStr(96).optional(),
  createdAt: sanitizedStr(64).optional()
});

export const orderStatusPatchSchema = z
  .object({
    status: z.enum(['received', 'pending', 'preparing', 'ready', 'served', 'dispatched', 'completed', 'cancelled'])
  })
  .strict();

export const orderBatchSyncSchema = z
  .object({
    orders: z.array(orderCreateSchema).min(1, 'Non-empty orders array required.').max(100, 'Maximum 100 orders per sync batch.')
  })
  .strict();

// =========================================================================
// WEBSITE CONFIGURATION & RESTAURANT TENANT SCHEMAS
// =========================================================================

export const websiteConfigSchema = z
  .object({
    restaurantName: sanitizedStr(120).optional(),
    restaurantTagline: sanitizedStr(200).optional(),
    enableTableQrScanner: z.boolean().optional(),
    gatewayTitle: sanitizedStr(140).optional(),
    gatewaySubtitle: sanitizedStr(300).optional(),
    dietaryModel: z
      .enum(['pure-veg', 'non-veg', 'veg-nonveg', 'vegan', 'jain-friendly', 'halal', 'custom'])
      .optional(),
    dietaryBadgeLabel: sanitizedStr(80).optional(),
    dietaryTagline: sanitizedStr(180).optional(),
    cuisineTypes: z.array(sanitizedStr(60)).max(25).optional(),
    restaurantType: sanitizedStr(80).optional(),
    currencySymbol: sanitizedStr(10).optional(),
    currencyCode: sanitizedStr(10).optional(),
    primaryColor: safeHexColorSchema.optional(),
    secondaryColor: safeHexColorSchema.optional(),
    accentGoldColor: safeHexColorSchema.optional(),
    restaurantLogo: safeUrlOrAssetSchema.optional(),
    fssaiNumber: sanitizedStr(40).optional(),
    branchName: sanitizedStr(100).optional(),
    taxNote: sanitizedStr(140).optional(),
    heroBadge: sanitizedStr(100).optional(),
    heroTagline: sanitizedStr(180).optional(),
    heroTitle: sanitizedStr(180).optional(),
    heroSubtitle: sanitizedStr(240).optional(),
    heroDescription: sanitizedStr(800).optional(),
    heroImages: z.array(safeUrlOrAssetSchema).max(15).optional(),
    founderTitle: sanitizedStr(120).optional(),
    founderName: sanitizedStr(120).optional(),
    founderQuote: sanitizedStr(500).optional(),
    founderImage: safeUrlOrAssetSchema.optional(),
    announcementText: sanitizedStr(400).optional(),
    announcementActive: z.boolean().optional(),
    restaurantAddress: sanitizedStr(260).optional(),
    operatingHours: sanitizedStr(120).optional(),
    showAyurvedicRecommender: z.boolean().optional(),
    ayurvedicHeadingColor: safeHexColorSchema.optional(),
    ayurvedicTextColor: safeHexColorSchema.optional(),
    ayurvedicAccentColor: safeHexColorSchema.optional(),
    ayurvedicCustomBgColor: safeHexColorSchema.optional(),
    showAyurvedaWisdomBanner: z.boolean().optional(),
    wisdomBannerHeadingColor: safeHexColorSchema.optional(),
    wisdomBannerTextColor: safeHexColorSchema.optional(),
    wisdomBannerAccentColor: safeHexColorSchema.optional(),
    wisdomBannerCustomBgColor: safeHexColorSchema.optional(),
    showOfficeBoxTeaser: z.boolean().optional(),
    officeBoxTeaserImage: safeUrlOrAssetSchema.optional()
  })
  .passthrough();

export const FLOOR_SECTION_SCHEMA = z.object({
  id: sanitizedStr(64),
  name: sanitizedStr(80),
  description: sanitizedStr(200).optional(),
  tables: z.array(sanitizedStr(32)).max(200)
});

export const CUSTOM_ROLE_PANEL_SCHEMA = z.object({
  id: sanitizedStr(64),
  name: sanitizedStr(80),
  roleType: sanitizedStr(40).optional(),
  passcode: sanitizedStr(12).optional(),
  description: sanitizedStr(240).optional(),
  allowedFeatures: z.array(sanitizedStr(64)).max(30)
});

export const tenantCreateSchema = z.object({
  id: safeIdSchema.optional(),
  slug: sanitizedStr(64).optional(),
  name: sanitizedStr(120).refine(v => v.length >= 2, 'Restaurant name must be at least 2 characters.'),
  tagline: sanitizedStr(200).optional(),
  status: z.enum(['active', 'suspended', 'trial']).optional(),
  plan: z.enum(['starter', 'pro', 'enterprise']).optional(),
  billingCycle: z.enum(['monthly', 'annual']).optional(),
  paymentStatus: z.enum(['paid', 'unpaid', 'trial', 'comped']).optional(),
  planAmount: z.number().finite().min(0).max(10_000_000).optional(),
  tableCount: z.number().int().min(1, 'Minimum 1 dining table.').max(500, 'Maximum 500 dining tables.').optional(),
  ownerName: sanitizedStr(120).optional(),
  ownerEmail: z.string().trim().email('Valid owner email is required.').max(160).optional(),
  ownerUid: sanitizedStr(128).optional(),
  phone: sanitizedStr(32).optional(),
  whatsappNumber: sanitizedStr(32).optional(),
  isVerified: z.boolean().optional(),
  isOwnerVerified: z.boolean().optional(),
  verificationMethod: sanitizedStr(40).optional(),
  approvalStatus: z.enum(['approved', 'pending_review', 'flagged']).optional(),
  orderWorkflow: z.enum(['view_only', 'whatsapp', 'live_kds']).optional(),
  fssaiNumber: sanitizedStr(40).optional(),
  gstin: sanitizedStr(40).optional(),
  operatingHours: sanitizedStr(120).optional(),
  address: sanitizedStr(260).optional(),
  subdomain: sanitizedStr(253).optional(),
  customDomain: sanitizedStr(253).optional(),
  domainStatus: z.enum(['subdomain_active', 'pending_dns', 'verified', 'error']).optional(),
  websiteConfig: websiteConfigSchema.optional(),
  floors: z.array(FLOOR_SECTION_SCHEMA).max(25).optional(),
  customRoles: z.array(CUSTOM_ROLE_PANEL_SCHEMA).max(20).optional(),
  featureEntitlements: z.record(z.string(), z.unknown()).optional(),
  categories: z.array(categoryUpsertSchema).max(100).optional(),
  dishes: z.array(dishUpsertSchema).max(1000).optional(),
  trialEndsAt: sanitizedStr(64).optional(),
  capacityProfileId: z.enum(['bistro-50', 'dining-250', 'multi-floor-600', 'flagship-1000']).optional(),
  concurrentUsersLimit: z.number().int().min(1).max(2000).optional(),
  allocatedRpmQuota: z.number().int().min(60).max(100000).optional(),
  capacityAddonAmount: z.number().finite().min(0).max(1_000_000).optional()
});

/**
 * Restaurant Owner / Management Team Update Schema:
 * Allows website design, contact details, menu, floors, and custom domain edits ONLY.
 * Strictly forbids SaaS billing & platform privilege escalation keys.
 */
export const TENANT_OWNER_FORBIDDEN_FIELDS = new Set([
  'plan',
  'planAmount',
  'paymentStatus',
  'billingCycle',
  'renewalDate',
  'trialEndsAt',
  'concurrentUsersLimit',
  'allocatedRpmQuota',
  'capacityAddonAmount',
  'capacityProfileId',
  'status',
  'isVerified',
  'isOwnerVerified',
  'approvalStatus',
  'featureEntitlements',
  'purchasedAddonIds',
  'addonPriceOverrides',
  'featureOverrides',
  'suspendedAt',
  'suspendedReason',
  'verifiedAt',
  'ownerVerifiedAt'
]);

export const tenantOwnerUpdateSchema = z
  .object({
    name: sanitizedStr(120).refine(v => v.length >= 2, 'Restaurant name must be at least 2 characters.').optional(),
    tagline: sanitizedStr(200).optional(),
    slug: sanitizedStr(64).optional(),
    phone: sanitizedStr(32).optional(),
    whatsappNumber: sanitizedStr(32).optional(),
    address: sanitizedStr(260).optional(),
    operatingHours: sanitizedStr(120).optional(),
    fssaiNumber: sanitizedStr(40).optional(),
    gstin: sanitizedStr(40).optional(),
    tableCount: z.number().int('tableCount must be a whole number.').min(1, 'Minimum 1 table.').max(500, 'Maximum 500 tables.').optional(),
    orderWorkflow: z.enum(['view_only', 'whatsapp', 'live_kds']).optional(),
    websiteConfig: websiteConfigSchema.optional(),
    floors: z.array(FLOOR_SECTION_SCHEMA).max(25).optional(),
    customRoles: z.array(CUSTOM_ROLE_PANEL_SCHEMA).max(20).optional(),
    categories: z.array(categoryUpsertSchema).max(100).optional(),
    dishes: z.array(dishUpsertSchema).max(1000).optional(),
    customDomain: sanitizedStr(253).optional()
  })
  .strict();

/**
 * Super Admin Governance Update Schema:
 * Strictly scoped to SaaS subscription, verification, suspension, domain routing, and notes.
 * Super Admin CANNOT modify restaurant websiteConfig, menu items, categories, or floor setups.
 */
export const TENANT_WEBSITE_CONTENT_FIELDS = new Set([
  'websiteConfig',
  'dishes',
  'categories',
  'floors',
  'customRoles',
  'orderWorkflow',
  'name',
  'tagline',
  'phone',
  'whatsappNumber',
  'address',
  'operatingHours',
  'fssaiNumber',
  'gstin',
  'tableCount'
]);

export const tenantGovernanceUpdateSchema = z
  .object({
    plan: z.enum(['starter', 'pro', 'enterprise']).optional(),
    billingCycle: z.enum(['monthly', 'annual']).optional(),
    paymentStatus: z.enum(['paid', 'unpaid', 'trial', 'comped']).optional(),
    planAmount: z
      .number({ message: 'planAmount must be a number.' })
      .finite()
      .min(0, 'planAmount cannot be negative.')
      .max(10_000_000, 'planAmount exceeds SaaS tier maximum.')
      .optional(),
    renewalDate: sanitizedStr(64).optional(),
    trialEndsAt: sanitizedStr(64).optional(),
    capacityProfileId: z.enum(['bistro-50', 'dining-250', 'multi-floor-600', 'flagship-1000']).optional(),
    concurrentUsersLimit: z.number().int().min(1).max(2000).optional(),
    allocatedRpmQuota: z.number().int().min(60).max(100000).optional(),
    capacityAddonAmount: z.number().finite().min(0).max(1_000_000).optional(),
    status: z.enum(['active', 'suspended', 'trial']).optional(),
    isVerified: z.boolean().optional(),
    isOwnerVerified: z.boolean().optional(),
    approvalStatus: z.enum(['approved', 'pending_review', 'flagged']).optional(),
    verifiedAt: sanitizedStr(64).optional(),
    ownerVerifiedAt: sanitizedStr(64).optional(),
    approvedAt: sanitizedStr(64).optional(),
    suspendedAt: sanitizedStr(64).optional(),
    suspendedReason: sanitizedStr(300).optional(),
    featureEntitlements: z.record(z.string(), z.unknown()).optional(),
    purchasedAddonIds: z.array(sanitizedStr(80)).max(60).optional(),
    addonPriceOverrides: z.record(z.string(), finitePriceSchema).optional(),
    featureOverrides: z.record(z.string(), z.boolean()).optional(),
    internalNotes: sanitizedStr(2000).optional(),
    healthStatus: z.enum(['healthy', 'at_risk', 'dormant']).optional(),
    supportLead: sanitizedStr(120).optional(),
    customDomain: sanitizedStr(253).optional(),
    domainStatus: z.enum(['subdomain_active', 'pending_dns', 'verified', 'error']).optional(),
    domainVerifiedAt: sanitizedStr(64).optional(),
    dnsRecords: z
      .object({
        cnameHost: sanitizedStr(128),
        cnameTarget: sanitizedStr(253),
        txtHost: sanitizedStr(128),
        txtValue: sanitizedStr(256)
      })
      .optional()
  })
  .strict();

// =========================================================================
// SAAS PLANS, PAID ADD-ONS & PER-TENANT ENTITLEMENT SCHEMAS
// =========================================================================

export const FEATURE_KEY_ENUM = z.enum([
  'qrScanner',
  'ayurvedicRecommender',
  'ayurvedaWisdomBanner',
  'officeBoxService',
  'liveOrderTracker',
  'languageToggle',
  'cartOrdering',
  'customBrandingTheme',
  'printDailyThaliSheet',
  'dietaryFilters',
  'regionalMap',
  'customizeThali',
  'tableOccupancy',
  'revenueAnalytics',
  'menuScheduling',
  'serviceBell',
  'onlinePayments',
  'tableReservations',
  'loyaltyRewards',
  'automatedEdgeSsl',
]);

export const planConfigUpdateSchema = z
  .object({
    name: sanitizedStr(100).optional(),
    subtitle: sanitizedStr(240).optional(),
    monthlyPrice: finitePriceSchema.optional(),
    annualPrice: finitePriceSchema.optional(),
    tableLimit: z.number().int().min(1).max(1000).optional(),
    includedFeatures: z.record(FEATURE_KEY_ENUM, z.boolean()).optional(),
    syncExistingTenants: z.boolean().optional(),
  })
  .strict();

export const addonUpsertSchema = z
  .object({
    id: safeIdSchema.optional(),
    featureKey: FEATURE_KEY_ENUM,
    name: sanitizedStr(120).refine(v => v.length >= 2, 'Add-on name must be at least 2 characters.'),
    description: sanitizedStr(360).optional(),
    amount: z
      .number({ message: 'amount must be a valid number.' })
      .finite('amount must be finite.')
      .min(0, 'Add-on price cannot be negative.')
      .max(1_000_000, 'Add-on price exceeds maximum limit.'),
    billingType: z.enum(['monthly', 'one_time', 'per_table']).default('monthly'),
    isActive: z.boolean().optional(),
  })
  .strict();

export const tenantEntitlementsAssignSchema = z
  .object({
    plan: z.enum(['starter', 'pro', 'enterprise']).optional(),
    billingCycle: z.enum(['monthly', 'annual']).optional(),
    paymentStatus: z.enum(['paid', 'unpaid', 'trial', 'comped']).optional(),
    tableCount: z.number().int().min(1).max(500).optional(),
    concurrentUsersLimit: z.number().int().min(1).max(2000).optional(),
    capacityAddonAmount: z.number().finite().min(0).max(1_000_000).optional(),
    purchasedAddonIds: z.array(sanitizedStr(80)).max(60).optional(),
    addonPriceOverrides: z.record(z.string(), finitePriceSchema).optional(),
    featureOverrides: z.record(FEATURE_KEY_ENUM, z.boolean().nullable()).optional(),
  })
  .strict();

// =========================================================================
// DOMAIN, RESERVATION, STAFF & AUTH VALIDATION SCHEMAS
// =========================================================================

export const platformDomainUpdateSchema = z
  .object({
    platformBaseDomain: z.string().trim().min(3, 'Platform domain is too short.').max(253)
  })
  .strict();

export const customDomainBindSchema = z
  .object({
    tenantId: safeIdSchema,
    domain: z.string().trim().min(3, 'Domain is required.').max(253)
  })
  .strict();

export const customDomainVerifySchema = z
  .object({
    tenantId: safeIdSchema
  })
  .strict();

export const reservationCreateSchema = z.object({
  id: safeIdSchema.optional(),
  tenantId: safeIdSchema.optional(),
  name: sanitizedStr(120).refine(v => v.length >= 1, 'Guest name is required.'),
  phone: sanitizedStr(32).refine(v => v.length >= 4, 'Valid contact phone is required.'),
  email: z.string().trim().max(160).optional(),
  guests: z.number().int().min(1, 'At least 1 guest required.').max(100, 'Maximum 100 guests per reservation.'),
  date: sanitizedStr(32),
  time: sanitizedStr(32),
  seatingArea: sanitizedStr(80).optional(),
  assignedTable: sanitizedStr(32).optional(),
  dietaryPreferences: sanitizedStr(200).optional(),
  specialOccasion: sanitizedStr(160).optional(),
  status: z.enum(['confirmed', 'waitlisted', 'seated', 'completed', 'cancelled']).optional(),
  createdAt: sanitizedStr(64).optional()
});

export const reservationStatusSchema = z
  .object({
    status: z.enum(['confirmed', 'waitlisted', 'seated', 'completed', 'cancelled']).optional(),
    assignedTable: sanitizedStr(32).optional(),
    tenantId: safeIdSchema.optional()
  })
  .strict();

export const staffMemberUpsertSchema = z.object({
  id: safeIdSchema.optional(),
  memberId: sanitizedStr(40).optional(),
  name: sanitizedStr(120).optional(),
  email: z.string().trim().email('Valid staff email is required.').max(160).optional(),
  role: z.enum(['manager', 'kitchen', 'dispatch', 'cashier', 'owner', 'waiter']).optional(),
  panelUrl: sanitizedStr(120).optional(),
  pin: z.string().trim().min(4).max(8).regex(/^\d+$/, 'Staff PIN must contain digits only.').optional(),
  password: z.string().trim().min(6, 'Password must be at least 6 characters.').max(128).optional(),
  status: z.enum(['active', 'suspended']).optional()
});

export const authRegisterSchema = z.object({
  email: z.string().trim().email('Valid email address is required.').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  name: sanitizedStr(120).optional(),
  role: z.enum(['owner', 'manager', 'kitchen', 'dispatch', 'cashier', 'waiter', 'user', 'super-admin']).optional(),
  phone: sanitizedStr(32).optional(),
  tenantId: safeIdSchema.optional(),
  pin: z.string().trim().min(4).max(8).optional()
});

export const authLoginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or Member ID is required.').max(160),
  password: z.string().min(1, 'Password is required.').max(128)
});

export const credentialCreateSchema = z.object({
  title: sanitizedStr(120).optional(),
  role: z.enum(['super-admin', 'owner', 'manager', 'kitchen', 'dispatch', 'cashier', 'waiter', 'user']),
  memberId: sanitizedStr(40).optional(),
  email: z.string().trim().email().max(160).optional(),
  password: z.string().trim().min(6).max(128).optional(),
  pin: z.string().trim().min(4).max(8).optional(),
  name: sanitizedStr(120).optional(),
  tenantId: safeIdSchema.optional(),
  description: sanitizedStr(400).optional(),
  authType: z.enum(['without_gmail', 'with_gmail', 'both']).optional(),
  creatorNote: sanitizedStr(300).optional()
});

export const credentialStatusSchema = z
  .object({
    status: z.enum(['active', 'deactivated'])
  })
  .strict();

export const auditLogCreateSchema = z.object({
  id: sanitizedStr(100).optional(),
  timestamp: sanitizedStr(64).optional(),
  tenantId: safeIdSchema,
  tenantName: sanitizedStr(120).optional(),
  actorName: sanitizedStr(120).optional(),
  actorEmail: sanitizedStr(160).optional(),
  actorRole: sanitizedStr(40).optional(),
  actionType: sanitizedStr(80),
  actionTitle: sanitizedStr(160).optional(),
  targetEntity: sanitizedStr(160).optional(),
  entityId: sanitizedStr(128).optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  summary: sanitizedStr(900).optional(),
  previousValue: z.unknown().optional(),
  newValue: z.unknown().optional(),
  metadata: z.record(z.string(), z.unknown()).optional()
});

export const tableOccupancyUpdateSchema = z
  .object({
    tableNumber: sanitizedStr(40).refine(v => v.length >= 1, 'Table number is required.'),
    floorId: sanitizedStr(80).optional(),
    floorName: sanitizedStr(100).optional(),
    status: z.enum(['empty', 'seated', 'awaiting_bill', 'inactive', 'closed']).optional(),
    isActive: z.boolean().optional(),
    guestCount: z.number().int().min(0).max(50).optional(),
    guestName: sanitizedStr(120).optional(),
    activeOrderId: sanitizedStr(128).optional(),
    billAmount: z.number().finite().min(0).max(1_000_000).optional(),
    notes: sanitizedStr(300).optional(),
    seatedAt: sanitizedStr(64).optional(),
    billRequestedAt: sanitizedStr(64).optional(),
    updatedBy: sanitizedStr(120).optional()
  })
  .strict();

export const v2PaymentCaptureSchema = z
  .object({
    tenantId: safeIdSchema,
    orderId: safeIdSchema,
    gateway: z.enum(['razorpay', 'stripe', 'upi']),
    amount: z.number().finite().positive('Payment amount must be greater than zero.').max(10_000_000),
    currency: z.enum(['INR', 'USD', 'EUR', 'GBP']).default('INR'),
    customerName: sanitizedStr(120).optional(),
    customerPhone: sanitizedStr(32).optional(),
    loyaltyDiscountApplied: z.number().finite().min(0).max(1_000_000).optional(),
    upiTransactionRef: sanitizedStr(80).optional(),
  })
  .strict();

export const loyaltyMemberUpsertSchema = z
  .object({
    id: safeIdSchema.optional(),
    phone: sanitizedStr(32).refine(v => v.length >= 4, 'Phone number is required.'),
    name: sanitizedStr(120).optional(),
    email: z.string().trim().max(160).optional(),
    pointsBalance: z.number().int().min(0).max(1_000_000).optional(),
    lifetimeEarned: z.number().int().min(0).max(10_000_000).optional(),
    lifetimeRedeemed: z.number().int().min(0).max(10_000_000).optional(),
    visitCount: z.number().int().min(1).max(100_000).optional(),
    totalSpent: z.number().finite().min(0).max(100_000_000).optional(),
    tier: z.enum(['Bronze', 'Silver', 'Gold', 'Royal']).optional(),
  });

export const supportTicketCreateSchema = z
  .object({
    tenantId: safeIdSchema,
    tenantName: sanitizedStr(120),
    ownerEmail: z.string().trim().email('Valid email is required.').max(160),
    subject: sanitizedStr(180).refine(v => v.length >= 3, 'Subject must be at least 3 characters.'),
    category: z.enum(['billing', 'domain_ssl', 'menu_sync', 'payments', 'technical', 'other']).default('technical'),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    message: sanitizedStr(2000).refine(v => v.length >= 5, 'Message must be at least 5 characters.'),
  })
  .strict();

export const supportTicketPatchSchema = z
  .object({
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']).optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
    resolutionNote: sanitizedStr(1000).optional(),
  })
  .strict();

// =========================================================================
// CENTRALIZED VALIDATION EXECUTOR
// =========================================================================

export function validateWithSchema<T>(
  schema: z.ZodType<T>,
  payload: unknown,
  options?: { isPriceEndpoint?: boolean }
): T {
  const result = schema.safeParse(payload);
  if (result.success) {
    return result.data;
  }

  const issues = result.error.issues.map(issue => ({
    path: issue.path.length > 0 ? issue.path.join('.') : 'body',
    message: issue.message
  }));

  const isPriceTamper =
    Boolean(options?.isPriceEndpoint) &&
    issues.some(i => i.path.split('.').some(seg => PRICE_SENSITIVE_PATHS.has(seg)));

  const first = issues[0];
  const readable = first ? `${first.path}: ${first.message}` : 'Schema validation failed.';
  const statusCode = isPriceTamper ? 422 : 400;

  throw new ZodValidationHttpError(
    statusCode,
    isPriceTamper ? `Price validation rejected (${readable})` : `Validation error (${readable})`,
    issues,
    isPriceTamper
  );
}
