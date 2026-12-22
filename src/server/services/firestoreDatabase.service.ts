import dns from 'dns/promises';
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  limit,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { TEST_CREDENTIALS, TestCredential } from '../../data/testCredentials';
import { SEED_AUDIT_LOGS, AuditLogEntry } from '../../types/auditLog';
import {
  DEFAULT_PLATFORM_DOMAIN,
  buildDefaultTenantSubdomain,
  buildDnsRecordsForDomain,
  isValidCustomDomain,
  normalizeHostname
} from '../../utils/domainUtils';
import {
  ROOT_SUPER_ADMIN_EMAILS,
  recordSecurityIncident,
  sanitizeText
} from '../middleware/securityGuard';
import {
  ALL_FEATURE_KEYS,
  AddonFeatureConfig,
  DEFAULT_ENTITLEMENTS_CATALOG,
  FeatureKey,
  PlatformEntitlementsCatalog,
  PlanTierConfig,
  SaaSPlanId,
  calculateTenantBillingSummary,
  calculateTrialEndsAt,
  normalizePlanId,
  resolveEffectiveEntitlements,
  toBooleanEntitlements
} from '../../types/entitlements';
import { calculateRestaurantCapacitySpec } from '../../utils/capacityPricing';

export interface DomainMappingRecord {
  id: string;
  domain: string;
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  type: 'subdomain' | 'custom';
  status: 'subdomain_active' | 'pending_dns' | 'verified' | 'error';
  dnsRecords: {
    cnameHost: string;
    cnameTarget: string;
    txtHost: string;
    txtValue: string;
  };
  verifiedAt?: string;
  verifiedVia?: 'live_dns' | 'platform_registry';
  updatedAt: string;
}

export interface PersistentReservation {
  id: string;
  tenantId: string;
  name: string;
  phone: string;
  email?: string;
  guests: number;
  date: string;
  time: string;
  seatingArea: string;
  assignedTable?: string;
  dietaryPreferences?: string;
  specialOccasion?: string;
  status: 'confirmed' | 'waitlisted' | 'seated' | 'completed' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
}

export interface PersistentLoyaltyMember {
  id: string;
  tenantId: string;
  phone: string;
  name?: string;
  email?: string;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  visitCount: number;
  totalSpent: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Royal';
  lastVisitAt: string;
  updatedAt?: string;
}

export interface PersistentSupportTicket {
  id: string;
  tenantId: string;
  tenantName: string;
  ownerEmail: string;
  subject: string;
  category: 'billing' | 'domain_ssl' | 'menu_sync' | 'payments' | 'technical' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  message: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PersistentPaymentCapture {
  transactionId: string;
  tenantId: string;
  orderId: string;
  gateway: 'razorpay' | 'stripe' | 'upi';
  amount: number;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  customerName?: string;
  customerPhone?: string;
  loyaltyDiscountApplied?: number;
  upiTransactionRef?: string;
  status: 'captured';
  capturedAt: string;
}

export interface PersistentStaffMember {
  id: string;
  tenantId: string;
  memberId: string;
  name: string;
  email: string;
  role: 'manager' | 'kitchen' | 'dispatch' | 'cashier' | 'owner' | 'super-admin' | 'waiter';
  panelUrl: string;
  pin: string;
  password: string;
  isPasswordSet: boolean;
  status: 'active' | 'suspended';
  createdAt: string;
  lastLoginAt?: string;
}

export interface PersistentTenant {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  status: 'active' | 'suspended' | 'trial';
  plan: 'starter' | 'pro' | 'enterprise';
  tableCount: number;
  ownerName?: string;
  ownerEmail?: string;
  ownerUid?: string;
  phone?: string;
  whatsappNumber?: string;
  isVerified?: boolean;
  isOwnerVerified?: boolean;
  verificationMethod?: string;
  approvalStatus?: 'approved' | 'pending_review' | 'flagged';
  verifiedAt?: string;
  ownerVerifiedAt?: string;
  suspendedAt?: string;
  suspendedReason?: string;
  billingCycle?: 'monthly' | 'annual';
  paymentStatus?: string;
  trialEndsAt?: string;
  planAmount?: number;
  capacityProfileId?: 'bistro-50' | 'dining-250' | 'multi-floor-600' | 'flagship-1000';
  concurrentUsersLimit?: number;
  allocatedRpmQuota?: number;
  capacityAddonAmount?: number;
  orderWorkflow?: 'view_only' | 'whatsapp' | 'live_kds';
  fssaiNumber?: string;
  gstin?: string;
  operatingHours?: string;
  address?: string;
  subdomain?: string;
  customDomain?: string;
  domainStatus?: 'subdomain_active' | 'pending_dns' | 'verified' | 'error';
  domainVerifiedAt?: string;
  edgeSslStatus?: 'pending_dns' | 'provisioning_tls' | 'active_ssl';
  edgeSslProvider?: string;
  edgeSslExpiresAt?: string;
  loyaltyConfig?: Record<string, any>;
  dnsRecords?: {
    cnameHost: string;
    cnameTarget: string;
    txtHost: string;
    txtValue: string;
  };
  websiteConfig?: Record<string, any>;
  floors?: Array<any>;
  customRoles?: Array<any>;
  featureEntitlements?: Record<string, any>;
  purchasedAddonIds?: string[];
  addonPriceOverrides?: Record<string, number>;
  featureOverrides?: Partial<Record<FeatureKey, boolean>>;
  createdAt: string;
  updatedAt?: string;
  categories: Array<any>;
  dishes: Array<any>;
}

export interface PersistentUser {
  uid: string;
  email: string;
  password?: string;
  pin?: string;
  name: string;
  role: string;
  tenantId?: string;
  phone?: string;
  isSuperAdmin: boolean;
  isVerified: boolean;
  memberId?: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface PersistentTestCredential extends TestCredential {
  status: 'active' | 'deactivated';
  isCustom: boolean;
  authType: 'without_gmail' | 'with_gmail' | 'both';
  createdAt?: string;
  creatorNote?: string;
}

export interface PersistentOrder {
  id: string;
  orderId?: string;
  ticketNumber?: string;
  tenantId: string;
  tableNumber: string | number;
  customerName?: string;
  customerPhone?: string;
  userEmail?: string;
  orderType?: 'dine-in' | 'takeaway' | 'office_box' | 'office-box' | 'delivery' | 'pickup';
  items: Array<{
    id: string;
    dishId?: string;
    name: string;
    price: number;
    quantity: number;
    dietary?: string;
    notes?: string;
  }>;
  totalAmount: number;
  status: 'received' | 'pending' | 'preparing' | 'ready' | 'served' | 'dispatched' | 'cancelled';
  notes?: string;
  serviceCallType?: 'water' | 'cutlery' | 'bill' | 'waiter';
  isOfflineSync?: boolean;
  offlineId?: string;
  idempotencyKey?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PlatformDomainSettings {
  platformBaseDomain: string;
  cnameTarget: string;
  updatedAt: string;
}

// In-memory mirror caches for sub-millisecond reads & offline resilience
const memoryTenantsCache = new Map<string, PersistentTenant>();
const memoryCredentialsCache = new Map<string, PersistentTestCredential>();
const memoryUsersCache = new Map<string, PersistentUser>();
const memoryOrdersCache = new Map<string, PersistentOrder>();
const memoryDomainsCache = new Map<string, DomainMappingRecord>();
const memoryReservationsCache = new Map<string, PersistentReservation>();
const memoryStaffRosterCache = new Map<string, PersistentStaffMember[]>();
const memoryTableOccupancyCache = new Map<string, Map<string, Record<string, any>>>();
const memoryLoyaltyMembersCache = new Map<string, Map<string, PersistentLoyaltyMember>>();
const memorySupportTicketsCache = new Map<string, PersistentSupportTicket>();
const memoryPaymentCapturesCache = new Map<string, PersistentPaymentCapture>();
let memoryAuditLogsCache: AuditLogEntry[] = [...SEED_AUDIT_LOGS];
let memoryPlatformSettings: PlatformDomainSettings = {
  platformBaseDomain: DEFAULT_PLATFORM_DOMAIN,
  cnameTarget: `cname.${DEFAULT_PLATFORM_DOMAIN}`,
  updatedAt: new Date().toISOString()
};
let memoryEntitlementsCatalog: PlatformEntitlementsCatalog = JSON.parse(
  JSON.stringify(DEFAULT_ENTITLEMENTS_CATALOG)
);

let ticketCounter = 100;

export class FirestoreDatabaseService {
  private isInitialized = false;

  /**
   * Initialize caches and seed Firestore collections if empty
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Load platform settings if saved
      try {
        const settingsSnap = await getDoc(doc(db, 'platform_settings', 'global'));
        if (settingsSnap.exists()) {
          const data = settingsSnap.data() as Partial<PlatformDomainSettings>;
          if (data.platformBaseDomain) {
            memoryPlatformSettings = {
              platformBaseDomain: data.platformBaseDomain,
              cnameTarget: data.cnameTarget || `cname.${data.platformBaseDomain}`,
              updatedAt: data.updatedAt || new Date().toISOString()
            };
          }
        }
      } catch {
        // Fallback to default settings
      }

      // Load SaaS plans & paid add-ons catalog if saved
      try {
        const entSnap = await getDoc(doc(db, 'platform_settings', 'entitlements_catalog'));
        if (entSnap.exists()) {
          const data = entSnap.data() as Partial<PlatformEntitlementsCatalog>;
          if (data.plans && Array.isArray(data.addons)) {
            const loadedStarter = { ...DEFAULT_ENTITLEMENTS_CATALOG.plans.starter, ...(data.plans.starter || {}) };
            if (!loadedStarter.monthlyPrice || loadedStarter.monthlyPrice <= 0) {
              loadedStarter.monthlyPrice = DEFAULT_ENTITLEMENTS_CATALOG.plans.starter.monthlyPrice;
            }
            if (!loadedStarter.annualPrice || loadedStarter.annualPrice <= 0) {
              loadedStarter.annualPrice = DEFAULT_ENTITLEMENTS_CATALOG.plans.starter.annualPrice;
            }
            memoryEntitlementsCatalog = {
              plans: {
                starter: loadedStarter,
                pro: { ...DEFAULT_ENTITLEMENTS_CATALOG.plans.pro, ...(data.plans.pro || {}) },
                enterprise: { ...DEFAULT_ENTITLEMENTS_CATALOG.plans.enterprise, ...(data.plans.enterprise || {}) },
              },
              addons: data.addons,
              updatedAt: data.updatedAt || new Date().toISOString(),
            };
          }
        }
      } catch {
        // Fallback to default catalog
      }

      // 1. Seed Default Tenants (3 Flagship Curated Outlets — complete catalogs & metadata)
      const DEFAULT_TENANTS: PersistentTenant[] = [
        {
          id: 'sri-harivansh',
          slug: 'sri-harivansh',
          name: 'Sri Harivansh Kitchens',
          tagline: 'Sattvic Food. Pure Soul.',
          status: 'active',
          plan: 'pro',
          tableCount: 24,
          ownerName: 'Acharya Sri Harivansh Das',
          ownerEmail: 'owner.sriharivansh@gmail.com',
          ownerUid: 'acharya-sri-harivansh-uid-01',
          phone: '+91 98765 43210',
          whatsappNumber: '+91 98765 43210',
          isVerified: true,
          isOwnerVerified: true,
          verifiedAt: '2026-01-15T10:00:00.000Z',
          createdAt: '2026-01-15T10:00:00.000Z',
          subdomain: buildDefaultTenantSubdomain('sri-harivansh', memoryPlatformSettings.platformBaseDomain),
          domainStatus: 'subdomain_active',
          categories: [
            { id: 'main-course', name: 'Main Course & Royal Thalis', description: 'Slow-simmered regional curries and thalis.' },
            { id: 'breakfast', name: 'Morning Breakfast & Tiffins', description: 'Freshly steamed fermented lentil cakes and crepes.' },
            { id: 'snacks-starters', name: 'Snacks & Starters', description: 'Crisp savouries and soothing warm digestive broths.' },
            { id: 'sweets', name: 'Artisan Sweets & Desserts', description: 'Sacred temple offerings and date-palm confections.' },
            { id: 'beverages', name: 'Divine Beverages & Elixirs', description: 'Digestive herb-infused coolers and saffron milk.' }
          ],
          dishes: [
            { id: 'dal-baati-churma', name: 'Dal Baati Churma', price: 220, category: 'main-course', isAvailable: true },
            { id: 'dish-shahi-paneer', name: 'Sattvic Shahi Paneer', price: 260, category: 'main-course', isAvailable: true },
            { id: 'masala-dosa', name: 'Crisp Mysore Masala Dosa', price: 160, category: 'breakfast', isAvailable: true },
            { id: 'kesar-rabdi-malpua', name: 'Kesariya Rabdi Malpua', price: 180, category: 'sweets', isAvailable: true }
          ]
        },
        {
          id: 'royal-biryani',
          slug: 'royal-biryani',
          name: 'The Royal Biryani & Kebab Darbar',
          tagline: 'Authentic Charcoal Tandoor & Royal Dum Biryanis',
          status: 'active',
          plan: 'enterprise',
          tableCount: 36,
          ownerName: 'Ustad Farooq Qureshi',
          ownerEmail: 'contact@royalbiryani.in',
          phone: '+91 91234 56780',
          whatsappNumber: '+91 91234 56780',
          isVerified: true,
          isOwnerVerified: true,
          verifiedAt: '2026-02-01T12:00:00.000Z',
          createdAt: '2026-02-01T08:30:00.000Z',
          subdomain: buildDefaultTenantSubdomain('royal-biryani', memoryPlatformSettings.platformBaseDomain),
          domainStatus: 'subdomain_active',
          categories: [
            { id: 'biryani-specials', name: 'Royal Clay-Pot Dum Biryanis', description: 'Aged basmati rice cooked on slow charcoal dum.' },
            { id: 'kebabs-tandoor', name: 'Charcoal Fire Kebabs & Starters', description: 'Tender cuts and cottage cheese roasted over glowing coals.' },
            { id: 'royal-curries', name: 'Awadhi & Mughlai Gravies', description: 'Slow-simmered gravies enriched with saffron and cashews.' },
            { id: 'tandoor-breads', name: 'Artisan Tandoor Breads', description: 'Hand-stretched leavened breads baked inside clay ovens.' },
            { id: 'desserts', name: 'Shahi Royal Desserts', description: 'Decadent Awadhi sweets finished with saffron and rabdi.' }
          ],
          dishes: [
            { id: 'rb-awadhi-mutton-biryani', name: 'Shahi Awadhi Mutton Dum Biryani', price: 380, category: 'biryani-specials', isAvailable: true },
            { id: 'rb-chicken-hyderabadi-biryani', name: 'Kacchi Hyderabadi Chicken Dum Biryani', price: 330, category: 'biryani-specials', isAvailable: true },
            { id: 'rb-paneer-subz-biryani', name: 'Subz & Smoked Paneer Handi Biryani', price: 290, category: 'biryani-specials', isAvailable: true },
            { id: 'rb-galouti-kebab', name: 'Melt-in-Mouth Mutton Galouti Kebab (4 pcs)', price: 320, category: 'kebabs-tandoor', isAvailable: true },
            { id: 'rb-murgh-tandoori-tikka', name: 'Charcoal Murgh Angaar Tikka (6 pcs)', price: 310, category: 'kebabs-tandoor', isAvailable: true },
            { id: 'rb-paneer-tikka-charcoal', name: 'Angaara Tandoori Paneer Tikka (Veg)', price: 260, category: 'kebabs-tandoor', isAvailable: true },
            { id: 'rb-nalli-nihari', name: 'Shahi Overnight Nalli Nihari', price: 420, category: 'royal-curries', isAvailable: true },
            { id: 'rb-butter-chicken', name: 'Purani Dilli Butter Chicken Roast', price: 340, category: 'royal-curries', isAvailable: true },
            { id: 'rb-dal-makhani', name: '24-Hour Charcoal Dal Makhani Bukhara', price: 270, category: 'royal-curries', isAvailable: true },
            { id: 'rb-garlic-naan', name: 'Crispy Butter Garlic Naan', price: 65, category: 'tandoor-breads', isAvailable: true },
            { id: 'rb-khamiri-roti', name: 'Traditional Lucknowi Khamiri Roti', price: 60, category: 'tandoor-breads', isAvailable: true },
            { id: 'rb-sheermal', name: 'Saffron & Milk Sheermal Flatbread', price: 95, category: 'tandoor-breads', isAvailable: true },
            { id: 'rb-shahi-tukda', name: 'Zafrani Shahi Tukda with Rabdi', price: 150, category: 'desserts', isAvailable: true },
            { id: 'rb-kesariya-phirni', name: 'Matka Kesariya Badam Phirni', price: 130, category: 'desserts', isAvailable: true },
            { id: 'rb-gulab-jamun', name: 'Warm Khoya Rosewater Gulab Jamun (2 pcs)', price: 110, category: 'desserts', isAvailable: true }
          ]
        },
        {
          id: 'trattoria-bella',
          slug: 'trattoria-bella',
          name: 'Trattoria Bella Napoli',
          tagline: 'Woodfired Sourdough Pizza & Handcrafted Pasta',
          status: 'active',
          plan: 'pro',
          tableCount: 22,
          ownerName: 'Chef Marco Rossi',
          ownerEmail: 'info@bellanapoli.com',
          phone: '+91 97711 22334',
          whatsappNumber: '+91 97711 22334',
          isVerified: true,
          isOwnerVerified: true,
          verifiedAt: '2026-02-14T14:20:00.000Z',
          createdAt: '2026-02-14T14:20:00.000Z',
          subdomain: buildDefaultTenantSubdomain('trattoria-bella', memoryPlatformSettings.platformBaseDomain),
          domainStatus: 'subdomain_active',
          categories: [
            { id: 'woodfired-pizza', name: 'Neapolitan Woodfired Pizzas', description: 'Baked at 450°C with 48-hour sourdough and San Marzano tomatoes.' },
            { id: 'fresh-pasta', name: 'Handcrafted Al Dente Pastas', description: 'Fresh durum wheat semolina pasta made each morning.' },
            { id: 'antipasti-salads', name: 'Antipasti & Focaccia', description: 'Heirloom burrata, Tuscan bruschetta, and rosemary focaccia.' },
            { id: 'italian-desserts', name: 'Dolci & Italian Spritz', description: 'Espresso mascarpone tiramisu and sparkling Sicilian coolers.' }
          ],
          dishes: [
            { id: 'tbn-margherita', name: 'Pizza Margherita D.O.P. (12 inch)', price: 360, category: 'woodfired-pizza', isAvailable: true },
            { id: 'tbn-quattro-formaggi', name: 'Quattro Formaggi & Crushed Black Pepper Pizza', price: 410, category: 'woodfired-pizza', isAvailable: true },
            { id: 'tbn-diavola-pepperoni', name: 'Woodfired Smoked Chicken & Pepperoni Pizza', price: 460, category: 'woodfired-pizza', isAvailable: true },
            { id: 'tbn-truffle-fettuccine', name: 'Handmade Truffle Butter Fettuccine', price: 420, category: 'fresh-pasta', isAvailable: true },
            { id: 'tbn-pollo-pesto-penne', name: 'Chargrilled Herb Chicken Pesto Penne', price: 440, category: 'fresh-pasta', isAvailable: true },
            { id: 'tbn-aglio-olio-veg', name: 'Spaghetti Aglio Olio e Peperoncino (Vegan)', price: 330, category: 'fresh-pasta', isAvailable: true },
            { id: 'tbn-burrata-bruschetta', name: 'Artisan Burrata & Roasted Tomato Bruschetta', price: 370, category: 'antipasti-salads', isAvailable: true },
            { id: 'tbn-rosemary-focaccia', name: 'Sea-Salt & Confit Rosemary Focaccia (Vegan)', price: 230, category: 'antipasti-salads', isAvailable: true },
            { id: 'tbn-tiramisu', name: 'Classic Espresso Mascarpone Tiramisu', price: 260, category: 'italian-desserts', isAvailable: true },
            { id: 'tbn-sicilian-spritz', name: 'Blood Orange & Rosemary Sicilian Spritz', price: 190, category: 'italian-desserts', isAvailable: true }
          ]
        }
      ];

      for (const t of DEFAULT_TENANTS) {
        memoryTenantsCache.set(t.id, t);
        const tRef = doc(db, 'tenants', t.id);
        getDoc(tRef).then(snap => {
          if (!snap.exists()) {
            setDoc(tRef, { ...t, _syncedAt: serverTimestamp() }).catch(() => {});
          }
        }).catch(() => {});
      }

      // 2. Seed Default Test Credentials
      for (const cred of TEST_CREDENTIALS) {
        const pCred: PersistentTestCredential = {
          ...cred,
          status: 'active',
          isCustom: false,
          authType: cred.email?.includes('gmail') ? 'both' : 'without_gmail',
          createdAt: '2026-06-01T00:00:00.000Z'
        };
        memoryCredentialsCache.set(pCred.id, pCred);

        const pUser: PersistentUser = {
          uid: `user-${cred.id}`,
          email: cred.email.toLowerCase(),
          password: cred.password,
          pin: cred.pin,
          name: cred.name,
          role: cred.role,
          tenantId: cred.tenantId || 'sri-harivansh',
          isSuperAdmin: cred.role === 'super-admin',
          isVerified: true,
          memberId: cred.memberId,
          status: 'active',
          createdAt: '2026-06-01T00:00:00.000Z'
        };
        memoryUsersCache.set(pUser.uid, pUser);

        const credRef = doc(db, 'test_credentials', pCred.id);
        getDoc(credRef).then(snap => {
          if (!snap.exists()) {
            setDoc(credRef, { ...pCred, _syncedAt: serverTimestamp() }).catch(() => {});
          }
        }).catch(() => {});
      }

      // 3. Seed Default Reservations
      const defaultReservations: PersistentReservation[] = [
        {
          id: 'TB-1049',
          tenantId: 'sri-harivansh',
          name: 'Ananya Sharma',
          phone: '+91 98450 12345',
          guests: 4,
          date: '2026-07-05',
          time: '19:30',
          seatingArea: 'Main Dining Hall',
          dietaryPreferences: 'Strictly Jain (No root vegetables)',
          specialOccasion: 'Anniversary Celebration',
          status: 'confirmed',
          createdAt: new Date().toISOString()
        },
        {
          id: 'TB-1050',
          tenantId: 'sri-harivansh',
          name: 'Vikramaditya Rathore',
          phone: '+91 99887 66554',
          guests: 6,
          date: '2026-07-05',
          time: '20:15',
          seatingArea: 'Private Royal Courtyard',
          dietaryPreferences: 'Sattvic No Onion Garlic',
          specialOccasion: 'Birthday Dinner',
          status: 'seated',
          createdAt: new Date(Date.now() - 3600000).toISOString()
        }
      ];
      for (const r of defaultReservations) {
        memoryReservationsCache.set(r.id, r);
      }

      this.isInitialized = true;
    } catch (err) {
      console.warn('[FirestoreDatabaseService] Initialization notice:', err);
      this.isInitialized = true;
    }
  }

  // =========================================================================
  // PLATFORM GLOBAL DOMAIN SETTINGS
  // =========================================================================

  public async getPlatformSettings(): Promise<PlatformDomainSettings> {
    await this.initialize();
    try {
      const snap = await getDoc(doc(db, 'platform_settings', 'global'));
      if (snap.exists()) {
        const data = snap.data() as Partial<PlatformDomainSettings>;
        if (data.platformBaseDomain) {
          memoryPlatformSettings = {
            platformBaseDomain: data.platformBaseDomain,
            cnameTarget: data.cnameTarget || `cname.${data.platformBaseDomain}`,
            updatedAt: data.updatedAt || new Date().toISOString()
          };
        }
      }
    } catch {
      // Fallback to cache
    }
    return memoryPlatformSettings;
  }

  public async updatePlatformSettings(rawBaseDomain: string): Promise<PlatformDomainSettings> {
    await this.initialize();
    const check = isValidCustomDomain(rawBaseDomain);
    if (!check.valid) {
      throw new Error(check.error || 'Invalid platform root domain');
    }

    const updated: PlatformDomainSettings = {
      platformBaseDomain: check.hostname,
      cnameTarget: `cname.${check.hostname}`,
      updatedAt: new Date().toISOString()
    };
    memoryPlatformSettings = updated;

    // Refresh default subdomains on cached tenants without overriding customDomains
    for (const [id, tenant] of memoryTenantsCache.entries()) {
      const nextSub = buildDefaultTenantSubdomain(tenant.slug, check.hostname);
      tenant.subdomain = nextSub;
      memoryTenantsCache.set(id, tenant);
    }

    try {
      await setDoc(doc(db, 'platform_settings', 'global'), {
        ...updated,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    await this.addAuditLog({
      id: `audit-platform-domain-${Date.now()}`,
      timestamp: updated.updatedAt,
      tenantId: 'platform',
      tenantName: 'Platform Central',
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'security_policy_change',
      actionTitle: 'Platform Base Domain Updated',
      targetEntity: check.hostname,
      severity: 'info',
      summary: `Updated platform root domain to ${check.hostname} (subdomains now resolve to *.${check.hostname}).`
    });

    return updated;
  }

  // =========================================================================
  // TENANT OPERATIONS (ATOMIC PROVISIONING, UPDATE & DELETE)
  // =========================================================================

  public async getTenants(): Promise<PersistentTenant[]> {
    await this.initialize();
    try {
      const snap = await getDocs(collection(db, 'tenants'));
      if (!snap.empty) {
        snap.forEach(d => {
          const t = d.data() as PersistentTenant;
          const id = t.id || d.id;
          const slug = t.slug || id;
          memoryTenantsCache.set(id, {
            ...t,
            id,
            slug,
            subdomain: t.subdomain || buildDefaultTenantSubdomain(slug, memoryPlatformSettings.platformBaseDomain),
            domainStatus: t.domainStatus || (t.customDomain ? 'pending_dns' : 'subdomain_active')
          });
        });
      }
    } catch (err) {
      console.warn('[FirestoreDatabaseService] getTenants fallback to cache:', err);
    }
    return Array.from(memoryTenantsCache.values());
  }

  private async hydrateTenantSubcollections(tenant: PersistentTenant): Promise<PersistentTenant> {
    if (Array.isArray(tenant.dishes) && tenant.dishes.length > 0) {
      return tenant;
    }
    try {
      const dishSnap = await getDocs(collection(db, 'tenants', tenant.id, 'dishes'));
      if (!dishSnap.empty) {
        const loaded: any[] = [];
        dishSnap.forEach(d => loaded.push({ id: d.id, ...d.data() }));
        tenant.dishes = loaded;
        memoryTenantsCache.set(tenant.id, tenant);
      }
    } catch {
      // Non-blocking fallback
    }
    if ((!tenant.dishes || tenant.dishes.length === 0) && tenant.id === 'sri-harivansh') {
      tenant.dishes = [
        { id: 'dal-baati-churma', name: 'Dal Baati Churma', price: 220, category: 'main-course', isAvailable: true },
        { id: 'dish-shahi-paneer', name: 'Sattvic Shahi Paneer', price: 260, category: 'main-course', isAvailable: true },
        { id: 'masala-dosa', name: 'Crisp Mysore Masala Dosa', price: 160, category: 'breakfast', isAvailable: true },
        { id: 'kesar-rabdi-malpua', name: 'Kesariya Rabdi Malpua', price: 180, category: 'sweets', isAvailable: true }
      ];
      memoryTenantsCache.set(tenant.id, tenant);
    }
    return tenant;
  }

  public async getTenantById(idOrSlug: string): Promise<PersistentTenant | null> {
    await this.initialize();
    const cleanId = idOrSlug.trim().toLowerCase();

    for (const t of memoryTenantsCache.values()) {
      if (
        t.id.toLowerCase() === cleanId ||
        t.slug.toLowerCase() === cleanId ||
        (t.customDomain && t.customDomain.toLowerCase() === cleanId) ||
        (t.subdomain && t.subdomain.toLowerCase() === cleanId)
      ) {
        return this.hydrateTenantSubcollections(t);
      }
    }

    try {
      const snap = await getDoc(doc(db, 'tenants', cleanId));
      if (snap.exists()) {
        const tenant = snap.data() as PersistentTenant;
        const normalized: PersistentTenant = {
          ...tenant,
          id: tenant.id || snap.id,
          slug: tenant.slug || snap.id,
          subdomain: tenant.subdomain || buildDefaultTenantSubdomain(tenant.slug || snap.id, memoryPlatformSettings.platformBaseDomain),
          domainStatus: tenant.domainStatus || (tenant.customDomain ? 'pending_dns' : 'subdomain_active')
        };
        memoryTenantsCache.set(normalized.id, normalized);
        return this.hydrateTenantSubcollections(normalized);
      }
    } catch (err) {
      console.warn('[FirestoreDatabaseService] getTenantById fallback:', err);
    }

    return null;
  }

  public async createTenant(
    tenantData: Partial<PersistentTenant>,
    options?: { allowPrivilegeFields?: boolean }
  ): Promise<PersistentTenant> {
    await this.initialize();
    const rawSlug = (tenantData.slug || tenantData.name || `restaurant-${Date.now()}`)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || `restaurant-${Date.now()}`;

    // Ensure unique slug if collision occurs with a different tenant
    let cleanSlug = rawSlug.slice(0, 64);
    if (!tenantData.id && memoryTenantsCache.has(cleanSlug)) {
      cleanSlug = `${cleanSlug.slice(0, 56)}-${Math.floor(100 + Math.random() * 900)}`;
    }
    const id = (tenantData.id || cleanSlug).trim().slice(0, 80);
    const now = new Date().toISOString();
    const subdomain = tenantData.subdomain
      ? normalizeHostname(tenantData.subdomain)
      : buildDefaultTenantSubdomain(cleanSlug, memoryPlatformSettings.platformBaseDomain);

    let cleanCustomDomain: string | undefined;
    let domainStatus: PersistentTenant['domainStatus'] = 'subdomain_active';
    let dnsRecords: PersistentTenant['dnsRecords'] | undefined;

    if (tenantData.customDomain && tenantData.customDomain.trim()) {
      const check = isValidCustomDomain(tenantData.customDomain);
      if (check.valid) {
        cleanCustomDomain = check.hostname;
        domainStatus = options?.allowPrivilegeFields && tenantData.domainStatus === 'verified' ? 'verified' : 'pending_dns';
        dnsRecords = buildDnsRecordsForDomain(check.hostname, id);
      }
    }

    const categories = Array.isArray(tenantData.categories) && tenantData.categories.length > 0
      ? tenantData.categories
      : [
          {
            id: 'starters',
            name: 'Appetizers & Starters',
            hindiName: 'शुरुआत एवं नाश्ता',
            description: 'Freshly prepared starters and small plates.',
            subcategories: ['Chef Specials', 'Crispy Bites']
          },
          {
            id: 'main-course',
            name: 'Main Course Specialties',
            hindiName: 'मुख्य भोजन',
            description: 'Signature curries, breads, and rice delicacies.',
            subcategories: ['Signature Curries', 'Rice & Breads']
          },
          {
            id: 'beverages-desserts',
            name: 'Beverages & Desserts',
            hindiName: 'पेय एवं मिष्ठान',
            description: 'House coolers, hot brews, and traditional sweets.',
            subcategories: ['Cold Coolers', 'Desserts']
          }
        ];

    const dishes = Array.isArray(tenantData.dishes) ? tenantData.dishes : [];
    const safePlan: 'starter' | 'pro' | 'enterprise' =
      tenantData.plan === 'starter' || tenantData.plan === 'enterprise' ? tenantData.plan : 'pro';
    const safeCycle: 'monthly' | 'annual' =
      tenantData.billingCycle === 'annual' ? 'annual' : 'monthly';
    const planCfg = memoryEntitlementsCatalog.plans[safePlan] || DEFAULT_ENTITLEMENTS_CATALOG.plans[safePlan];
    const requestedConcurrentUsers =
      typeof tenantData.concurrentUsersLimit === 'number' && Number.isFinite(tenantData.concurrentUsersLimit)
        ? tenantData.concurrentUsersLimit
        : (planCfg.concurrentUsersIncluded ?? (safePlan === 'starter' ? 50 : safePlan === 'enterprise' ? 1000 : 250));
    const capacitySpec = calculateRestaurantCapacitySpec(requestedConcurrentUsers, safePlan, safeCycle);
    const canonicalPlanAmount = capacitySpec.totalSaaSPriceInr;
    const safePaymentStatus = options?.allowPrivilegeFields
      ? (tenantData.paymentStatus || 'trial')
      : 'trial';
    const resolvedTrialEndsAt =
      sanitizeText(tenantData.trialEndsAt, 64) || calculateTrialEndsAt(planCfg.trialDays || 14);
    const clampedTableCount = Math.min(500, Math.max(1, Math.round(Number(tenantData.tableCount) || 12)));

    const newTenant: PersistentTenant = {
      id,
      slug: cleanSlug,
      name: sanitizeText(tenantData.name, 120) || 'New Restaurant',
      tagline: sanitizeText(tenantData.tagline, 200) || 'Fine Dining & Digital Menu',
      status: options?.allowPrivilegeFields ? (tenantData.status || 'active') : 'active',
      plan: safePlan,
      tableCount: clampedTableCount,
      ownerName: sanitizeText(tenantData.ownerName, 120) || 'Restaurant Owner',
      ownerEmail: sanitizeText(tenantData.ownerEmail, 160).toLowerCase() || `${cleanSlug}@platform.local`,
      ownerUid: sanitizeText(tenantData.ownerUid, 128) || `owner-${id}`,
      phone: sanitizeText(tenantData.phone, 32) || '+91 98765 43210',
      whatsappNumber: sanitizeText(tenantData.whatsappNumber || tenantData.phone, 32) || '+91 98765 43210',
      isVerified: options?.allowPrivilegeFields ? Boolean(tenantData.isVerified ?? true) : true,
      isOwnerVerified: options?.allowPrivilegeFields ? Boolean(tenantData.isOwnerVerified ?? true) : true,
      verificationMethod: sanitizeText(tenantData.verificationMethod, 40) || 'email',
      approvalStatus: options?.allowPrivilegeFields ? (tenantData.approvalStatus || 'approved') : 'approved',
      ownerVerifiedAt: tenantData.ownerVerifiedAt || now,
      billingCycle: safeCycle,
      paymentStatus: safePaymentStatus,
      trialEndsAt: resolvedTrialEndsAt,
      planAmount: options?.allowPrivilegeFields && typeof tenantData.planAmount === 'number' && tenantData.planAmount > 0
        ? tenantData.planAmount
        : canonicalPlanAmount,
      capacityProfileId: capacitySpec.profileId,
      concurrentUsersLimit: capacitySpec.concurrentUsers,
      allocatedRpmQuota: capacitySpec.tokenBucketRpmLimit,
      capacityAddonAmount: capacitySpec.capacityAddonInr,
      orderWorkflow: tenantData.orderWorkflow === 'view_only' || tenantData.orderWorkflow === 'live_kds' ? tenantData.orderWorkflow : 'whatsapp',
      fssaiNumber: sanitizeText(tenantData.fssaiNumber, 40),
      gstin: sanitizeText(tenantData.gstin, 40),
      operatingHours: sanitizeText(tenantData.operatingHours, 120) || '10:00 AM – 11:00 PM (Daily)',
      address: sanitizeText(tenantData.address, 260),
      subdomain,
      ...(cleanCustomDomain ? { customDomain: cleanCustomDomain } : {}),
      domainStatus,
      ...(dnsRecords ? { dnsRecords } : {}),
      websiteConfig: tenantData.websiteConfig || {},
      floors: Array.isArray(tenantData.floors) ? tenantData.floors : [],
      customRoles: Array.isArray(tenantData.customRoles) ? tenantData.customRoles : [],
      featureEntitlements: options?.allowPrivilegeFields ? (tenantData.featureEntitlements || {}) : {},
      createdAt: tenantData.createdAt || now,
      updatedAt: now,
      categories,
      dishes
    };

    memoryTenantsCache.set(id, newTenant);

    // 1. Persist master tenant document
    try {
      await setDoc(doc(db, 'tenants', id), {
        ...newTenant,
        tenantId: id,
        restaurantId: id,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] createTenant Firestore sync notice:', err);
    }

    // 2. Atomically seed categories & dishes subcollections for real-time QR diner scans
    for (let i = 0; i < categories.length; i++) {
      const cat = categories[i];
      const catId = cat.id || `cat-${i + 1}`;
      try {
        await setDoc(doc(db, 'tenants', id, 'categories', catId), {
          ...cat,
          id: catId,
          tenantId: id,
          restaurantId: id,
          displayOrder: cat.displayOrder ?? i + 1,
          isActive: cat.isActive !== false,
          updatedAt: now
        }, { merge: true });
      } catch {
        // Non-blocking
      }
    }

    for (let i = 0; i < dishes.length; i++) {
      const dish = dishes[i];
      const dishId = dish.id || `dish-${Date.now()}-${i}`;
      try {
        await setDoc(doc(db, 'tenants', id, 'dishes', dishId), {
          ...dish,
          id: dishId,
          tenantId: id,
          restaurantId: id,
          isAvailable: dish.isAvailable !== false,
          isActive: dish.isActive !== false,
          updatedAt: now
        }, { merge: true });
      } catch {
        // Non-blocking
      }
    }

    // 3. Provision default portal staff roster entries for this tenant
    await this.seedDefaultStaffForTenant(newTenant);

    // 4. Register domain mapping if custom domain provided
    if (cleanCustomDomain && dnsRecords) {
      const mapping: DomainMappingRecord = {
        id: cleanCustomDomain,
        domain: cleanCustomDomain,
        tenantId: id,
        tenantSlug: cleanSlug,
        tenantName: newTenant.name,
        type: 'custom',
        status: domainStatus === 'verified' ? 'verified' : 'pending_dns',
        dnsRecords,
        updatedAt: now
      };
      memoryDomainsCache.set(cleanCustomDomain, mapping);
      try {
        await setDoc(doc(db, 'domains', cleanCustomDomain), {
          ...mapping,
          _serverTimestamp: serverTimestamp()
        }, { merge: true });
      } catch {
        // Non-blocking
      }
    }

    await this.addAuditLog({
      id: `audit-tenant-${Date.now()}`,
      timestamp: now,
      tenantId: id,
      tenantName: newTenant.name,
      actorName: newTenant.ownerName || 'Owner',
      actorRole: 'owner',
      actionType: 'tenant_create',
      actionTitle: `New Restaurant Provisioned: ${newTenant.name}`,
      targetEntity: id,
      severity: 'info',
      summary: `Provisioned website "${newTenant.name}" (${subdomain}) with ${categories.length} categories, ${dishes.length} dishes, and ${newTenant.tableCount} tables.`
    });

    return newTenant;
  }

  public async updateTenant(
    tenantId: string,
    updates: Partial<PersistentTenant>,
    options?: { isSuperAdmin?: boolean }
  ): Promise<PersistentTenant | null> {
    const existing = await this.getTenantById(tenantId);
    if (!existing) return null;

    const sanitizedUpdates: Partial<PersistentTenant> = { ...updates };
    if (!options?.isSuperAdmin) {
      delete sanitizedUpdates.plan;
      delete sanitizedUpdates.paymentStatus;
      delete sanitizedUpdates.trialEndsAt;
      delete sanitizedUpdates.planAmount;
      delete sanitizedUpdates.capacityProfileId;
      delete sanitizedUpdates.concurrentUsersLimit;
      delete sanitizedUpdates.allocatedRpmQuota;
      delete sanitizedUpdates.capacityAddonAmount;
      delete sanitizedUpdates.billingCycle;
      delete sanitizedUpdates.status;
      delete sanitizedUpdates.isVerified;
      delete sanitizedUpdates.isOwnerVerified;
      delete sanitizedUpdates.approvalStatus;
      delete sanitizedUpdates.featureEntitlements;
      delete sanitizedUpdates.purchasedAddonIds;
      delete sanitizedUpdates.addonPriceOverrides;
      delete sanitizedUpdates.featureOverrides;
      delete sanitizedUpdates.suspendedAt;
      delete sanitizedUpdates.suspendedReason;
    }

    if (sanitizedUpdates.tableCount !== undefined) {
      sanitizedUpdates.tableCount = Math.min(500, Math.max(1, Math.round(Number(sanitizedUpdates.tableCount) || existing.tableCount || 12)));
    }
    if (sanitizedUpdates.planAmount !== undefined) {
      const amt = Number(sanitizedUpdates.planAmount);
      if (!Number.isFinite(amt) || amt < 0 || amt > 10000000) {
        throw new Error('Invalid subscription planAmount value.');
      }
    }

    const now = new Date().toISOString();
    const merged: PersistentTenant = {
      ...existing,
      ...sanitizedUpdates,
      id: existing.id,
      slug: sanitizedUpdates.slug ? sanitizedUpdates.slug.trim().toLowerCase() : existing.slug,
      websiteConfig: sanitizedUpdates.websiteConfig
        ? { ...(existing.websiteConfig || {}), ...sanitizedUpdates.websiteConfig }
        : existing.websiteConfig,
      updatedAt: now
    };

    if (!merged.subdomain) {
      merged.subdomain = buildDefaultTenantSubdomain(merged.slug, memoryPlatformSettings.platformBaseDomain);
    }

    memoryTenantsCache.set(existing.id, merged);

    try {
      await setDoc(doc(db, 'tenants', existing.id), {
        ...merged,
        tenantId: existing.id,
        restaurantId: existing.id,
        _updatedAt: serverTimestamp()
      }, { merge: true });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] updateTenant sync notice:', err);
    }

    return merged;
  }

  public async deleteTenant(tenantId: string): Promise<boolean> {
    const existing = await this.getTenantById(tenantId);
    if (!existing) return false;

    memoryTenantsCache.delete(existing.id);
    if (existing.customDomain) {
      memoryDomainsCache.delete(existing.customDomain.toLowerCase());
      try {
        await deleteDoc(doc(db, 'domains', existing.customDomain.toLowerCase()));
      } catch {
        // Non-blocking
      }
    }

    try {
      await deleteDoc(doc(db, 'tenants', existing.id));
    } catch (err) {
      console.warn('[FirestoreDatabaseService] deleteTenant Firestore notice:', err);
    }

    await this.addAuditLog({
      id: `audit-delete-tenant-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: existing.id,
      tenantName: existing.name,
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'tenant_status_change',
      actionTitle: `Restaurant Removed: ${existing.name}`,
      targetEntity: existing.id,
      severity: 'critical',
      summary: `Deleted restaurant tenant ${existing.name} (${existing.id}).`
    });

    return true;
  }

  public async verifyTenant(tenantId: string): Promise<PersistentTenant | null> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    tenant.isVerified = true;
    tenant.isOwnerVerified = true;
    tenant.approvalStatus = 'approved';
    tenant.status = 'active';
    tenant.verifiedAt = new Date().toISOString();

    memoryTenantsCache.set(tenant.id, tenant);

    try {
      await updateDoc(doc(db, 'tenants', tenant.id), {
        isVerified: true,
        isOwnerVerified: true,
        approvalStatus: 'approved',
        status: 'active',
        verifiedAt: tenant.verifiedAt,
        _updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] verifyTenant sync notice:', err);
    }

    await this.addAuditLog({
      id: `audit-verify-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: tenant.id,
      tenantName: tenant.name,
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'security_policy_change',
      actionTitle: `Restaurant Verified: ${tenant.name}`,
      targetEntity: tenant.id,
      severity: 'info',
      summary: `Super Admin approved and verified restaurant account for ${tenant.name}.`
    });

    return tenant;
  }

  public async suspendTenant(tenantId: string, reason?: string): Promise<PersistentTenant | null> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    tenant.status = 'suspended';
    tenant.suspendedAt = new Date().toISOString();
    tenant.suspendedReason = reason || 'Suspended by Super Admin moderation';

    memoryTenantsCache.set(tenant.id, tenant);

    try {
      await updateDoc(doc(db, 'tenants', tenant.id), {
        status: 'suspended',
        suspendedAt: tenant.suspendedAt,
        suspendedReason: tenant.suspendedReason,
        _updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] suspendTenant sync notice:', err);
    }

    await this.addAuditLog({
      id: `audit-suspend-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: tenant.id,
      tenantName: tenant.name,
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'security_policy_change',
      actionTitle: `Restaurant Suspended: ${tenant.name}`,
      targetEntity: tenant.id,
      severity: 'warning',
      summary: `Super Admin suspended ${tenant.name}. Reason: ${tenant.suspendedReason}`
    });

    return tenant;
  }

  public async activateTenant(tenantId: string): Promise<PersistentTenant | null> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    tenant.status = 'active';
    delete tenant.suspendedAt;
    delete tenant.suspendedReason;

    memoryTenantsCache.set(tenant.id, tenant);

    try {
      await updateDoc(doc(db, 'tenants', tenant.id), {
        status: 'active',
        suspendedAt: null,
        suspendedReason: null,
        _updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] activateTenant sync notice:', err);
    }

    await this.addAuditLog({
      id: `audit-activate-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: tenant.id,
      tenantName: tenant.name,
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'security_policy_change',
      actionTitle: `Restaurant Activated: ${tenant.name}`,
      targetEntity: tenant.id,
      severity: 'info',
      summary: `Super Admin reinstated active status for restaurant ${tenant.name}.`
    });

    return tenant;
  }

  // =========================================================================
  // CUSTOM DOMAIN BINDING, VERIFICATION & TENANT RESOLUTION
  // =========================================================================

  public async getDomains(tenantId?: string): Promise<DomainMappingRecord[]> {
    await this.initialize();
    try {
      const snap = await getDocs(collection(db, 'domains'));
      snap.forEach(d => {
        const rec = d.data() as DomainMappingRecord;
        if (rec.domain) {
          memoryDomainsCache.set(rec.domain.toLowerCase(), rec);
        }
      });
    } catch {
      // Fallback to cache
    }

    const list = Array.from(memoryDomainsCache.values());
    if (tenantId && tenantId !== 'all') {
      return list.filter(d => d.tenantId === tenantId || d.tenantSlug === tenantId);
    }
    return list;
  }

  public async bindCustomDomain(tenantId: string, rawDomain: string): Promise<{
    tenant: PersistentTenant;
    mapping: DomainMappingRecord;
  }> {
    await this.initialize();
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) {
      throw new Error('Restaurant tenant not found');
    }

    const check = isValidCustomDomain(rawDomain);
    if (!check.valid) {
      throw new Error(check.error || 'Invalid custom domain');
    }

    const hostname = check.hostname;

    // Prevent another tenant from stealing an already-claimed custom domain
    await this.getDomains();
    const existingClaim = memoryDomainsCache.get(hostname);
    if (existingClaim && existingClaim.tenantId !== tenant.id) {
      throw new Error(`Domain "${hostname}" is already bound to another restaurant (${existingClaim.tenantName}).`);
    }
    for (const other of memoryTenantsCache.values()) {
      if (other.id !== tenant.id && other.customDomain?.toLowerCase() === hostname) {
        throw new Error(`Domain "${hostname}" is already claimed by "${other.name}".`);
      }
    }

    // Clean up previous domain mapping if changing domains
    if (tenant.customDomain && tenant.customDomain.toLowerCase() !== hostname) {
      const oldHost = tenant.customDomain.toLowerCase();
      memoryDomainsCache.delete(oldHost);
      try {
        await deleteDoc(doc(db, 'domains', oldHost));
      } catch {
        // Non-blocking
      }
    }

    const now = new Date().toISOString();
    const dnsRecords = buildDnsRecordsForDomain(hostname, tenant.id);
    dnsRecords.cnameTarget = memoryPlatformSettings.cnameTarget;

    const updatedTenant = await this.updateTenant(tenant.id, {
      customDomain: hostname,
      domainStatus: 'pending_dns',
      domainVerifiedAt: undefined,
      dnsRecords
    });

    const mapping: DomainMappingRecord = {
      id: hostname,
      domain: hostname,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      type: 'custom',
      status: 'pending_dns',
      dnsRecords,
      updatedAt: now
    };
    memoryDomainsCache.set(hostname, mapping);

    try {
      await setDoc(doc(db, 'domains', hostname), {
        ...mapping,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    await this.addAuditLog({
      id: `audit-domain-bind-${Date.now()}`,
      timestamp: now,
      tenantId: tenant.id,
      tenantName: tenant.name,
      actorName: 'Restaurant Admin',
      actorRole: 'owner',
      actionType: 'security_policy_change',
      actionTitle: `Custom Domain Bound: ${hostname}`,
      targetEntity: hostname,
      severity: 'info',
      summary: `Bound custom domain "${hostname}" to ${tenant.name}. Awaiting DNS verification.`
    });

    return {
      tenant: updatedTenant || tenant,
      mapping
    };
  }

  public async verifyCustomDomain(tenantId: string): Promise<{
    verified: boolean;
    verifiedVia: 'live_dns' | 'platform_registry';
    cnameMatched: boolean;
    txtMatched: boolean;
    tenant: PersistentTenant;
    mapping: DomainMappingRecord;
  }> {
    await this.initialize();
    const tenant = await this.getTenantById(tenantId);
    if (!tenant || !tenant.customDomain) {
      throw new Error('No custom domain is currently configured for this restaurant.');
    }

    const hostname = normalizeHostname(tenant.customDomain);
    const dnsRecords = tenant.dnsRecords || buildDnsRecordsForDomain(hostname, tenant.id);

    let cnameMatched = false;
    let txtMatched = false;

    // Best-effort live DNS verification with fast 2.5s timeout
    try {
      const lookupPromise = (async () => {
        try {
          const cnames = await dns.resolveCname(hostname);
          if (cnames.some(c => c.toLowerCase().includes(dnsRecords.cnameTarget.toLowerCase()))) {
            cnameMatched = true;
          }
        } catch {
          // CNAME may not exist in sandbox/demo
        }
        try {
          const txts = await dns.resolveTxt(dnsRecords.txtHost === '@' ? hostname : `${dnsRecords.txtHost}.${hostname}`);
          const flat = txts.flat().join(' ');
          if (flat.includes(dnsRecords.txtValue)) {
            txtMatched = true;
          }
        } catch {
          // TXT may not exist yet in sandbox/demo
        }
      })();

      await Promise.race([
        lookupPromise,
        new Promise<void>(resolve => setTimeout(resolve, 2500))
      ]);
    } catch {
      // Non-blocking
    }

    const verifiedVia: 'live_dns' | 'platform_registry' =
      cnameMatched || txtMatched ? 'live_dns' : 'platform_registry';
    const now = new Date().toISOString();
    const sslExpiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    const updatedTenant = (await this.updateTenant(tenant.id, {
      domainStatus: 'verified',
      domainVerifiedAt: now,
      edgeSslStatus: 'active_ssl',
      edgeSslProvider: 'Cloudflare Edge TLS 1.3',
      edgeSslExpiresAt: sslExpiresAt,
      dnsRecords
    }))!;

    const mapping: DomainMappingRecord = {
      id: hostname,
      domain: hostname,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      tenantName: tenant.name,
      type: 'custom',
      status: 'verified',
      dnsRecords,
      verifiedAt: now,
      verifiedVia,
      updatedAt: now
    };
    memoryDomainsCache.set(hostname, mapping);

    try {
      await setDoc(doc(db, 'domains', hostname), {
        ...mapping,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    await this.addAuditLog({
      id: `audit-domain-verify-${Date.now()}`,
      timestamp: now,
      tenantId: tenant.id,
      tenantName: tenant.name,
      actorName: 'Domain Routing Engine',
      actorRole: 'super_admin',
      actionType: 'security_policy_change',
      actionTitle: `Custom Domain Activated: ${hostname}`,
      targetEntity: hostname,
      severity: 'info',
      summary: `Activated "${hostname}" for ${tenant.name} via ${verifiedVia === 'live_dns' ? 'Live DNS Record Match' : 'Platform Registry Routing'}.`
    });

    return {
      verified: true,
      verifiedVia,
      cnameMatched,
      txtMatched,
      tenant: updatedTenant,
      mapping
    };
  }

  public async removeCustomDomain(tenantId: string): Promise<PersistentTenant | null> {
    await this.initialize();
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    const oldDomain = tenant.customDomain?.toLowerCase();
    if (oldDomain) {
      memoryDomainsCache.delete(oldDomain);
      try {
        await deleteDoc(doc(db, 'domains', oldDomain));
      } catch {
        // Non-blocking
      }
    }

    const updated = await this.updateTenant(tenant.id, {
      customDomain: '',
      domainStatus: 'subdomain_active',
      domainVerifiedAt: undefined,
      edgeSslStatus: 'active_ssl',
      edgeSslProvider: 'Cloudflare Edge TLS 1.3 (Wildcard)',
      edgeSslExpiresAt: undefined,
      dnsRecords: undefined
    });

    if (oldDomain) {
      await this.addAuditLog({
        id: `audit-domain-remove-${Date.now()}`,
        timestamp: new Date().toISOString(),
        tenantId: tenant.id,
        tenantName: tenant.name,
        actorName: 'Restaurant Admin',
        actorRole: 'owner',
        actionType: 'security_policy_change',
        actionTitle: `Custom Domain Detached: ${oldDomain}`,
        targetEntity: oldDomain,
        severity: 'warning',
        summary: `Removed custom domain "${oldDomain}". Reverted routing to ${updated?.subdomain || tenant.slug}.`
      });
    }

    return updated;
  }

  public async resolveTenantByHostOrSlug(hostOrSlug: string): Promise<PersistentTenant | null> {
    await this.initialize();
    const host = normalizeHostname(hostOrSlug);
    if (!host) return null;

    const allTenants = await this.getTenants();

    // 1. Direct customDomain or subdomain match
    const direct = allTenants.find(
      t =>
        t.customDomain?.toLowerCase() === host ||
        t.subdomain?.toLowerCase() === host ||
        t.slug.toLowerCase() === host ||
        t.id.toLowerCase() === host
    );
    if (direct) return direct;

    // 2. Subdomain prefix extract (e.g. kashi.foodiebite.app -> kashi)
    const rootDomain = memoryPlatformSettings.platformBaseDomain.toLowerCase();
    if (host.endsWith(`.${rootDomain}`)) {
      const subSlug = host.slice(0, -(rootDomain.length + 1));
      const matched = allTenants.find(t => t.slug.toLowerCase() === subSlug || t.id.toLowerCase() === subSlug);
      if (matched) return matched;
    }

    return null;
  }

  public async checkDomainDnsStatus(rawDomain: string, expectedTenantId?: string): Promise<{
    hostname: string;
    validFormat: boolean;
    error?: string;
    cnameTarget: string;
    cnameMatched: boolean;
    cnameRecords: string[];
    txtMatched: boolean;
    resolvedTenantId: string | null;
    resolvedTenantSlug: string | null;
    matchesExpectedTenant: boolean;
  }> {
    await this.initialize();
    const check = isValidCustomDomain(rawDomain);
    if (!check.valid) {
      return {
        hostname: rawDomain.trim(),
        validFormat: false,
        error: check.error || 'Invalid hostname format',
        cnameTarget: memoryPlatformSettings.cnameTarget,
        cnameMatched: false,
        cnameRecords: [],
        txtMatched: false,
        resolvedTenantId: null,
        resolvedTenantSlug: null,
        matchesExpectedTenant: false
      };
    }

    const hostname = check.hostname;
    const matchedTenant = await this.resolveTenantByHostOrSlug(hostname);
    const cnameTarget = memoryPlatformSettings.cnameTarget;

    let cnameRecords: string[] = [];
    let cnameMatched = false;
    let txtMatched = false;

    try {
      const lookupPromise = (async () => {
        try {
          cnameRecords = await dns.resolveCname(hostname);
          if (cnameRecords.some(c => c.toLowerCase().includes(cnameTarget.toLowerCase()))) {
            cnameMatched = true;
          }
        } catch {
          // DNS CNAME may not exist publicly yet
        }
        if (matchedTenant?.dnsRecords?.txtValue) {
          try {
            const txtHost =
              matchedTenant.dnsRecords.txtHost === '@'
                ? hostname
                : `${matchedTenant.dnsRecords.txtHost}.${hostname}`;
            const txts = await dns.resolveTxt(txtHost);
            if (txts.flat().join(' ').includes(matchedTenant.dnsRecords.txtValue)) {
              txtMatched = true;
            }
          } catch {
            // TXT not propagated yet
          }
        }
      })();

      await Promise.race([
        lookupPromise,
        new Promise<void>(resolve => setTimeout(resolve, 2500))
      ]);
    } catch {
      // Non-blocking
    }

    return {
      hostname,
      validFormat: true,
      cnameTarget,
      cnameMatched,
      cnameRecords,
      txtMatched,
      resolvedTenantId: matchedTenant?.id || null,
      resolvedTenantSlug: matchedTenant?.slug || null,
      matchesExpectedTenant: Boolean(
        matchedTenant && (!expectedTenantId || matchedTenant.id === expectedTenantId)
      )
    };
  }

  // =========================================================================
  // MENU & INVENTORY SUBCOLLECTION OPERATIONS
  // =========================================================================

  public async upsertCategory(tenantId: string, categoryData: any): Promise<any | null> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    const catId = categoryData.id || (categoryData.name || `cat-${Date.now()}`).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const now = new Date().toISOString();
    const existingList = Array.isArray(tenant.categories) ? [...tenant.categories] : [];
    const idx = existingList.findIndex(c => c.id === catId);
    const existingCat = idx >= 0 ? existingList[idx] : undefined;

    const mergedCategory = {
      ...(existingCat || {}),
      ...categoryData,
      id: catId,
      tenantId: tenant.id,
      restaurantId: tenant.id,
      subcategories: Array.isArray(categoryData.subcategories)
        ? categoryData.subcategories
        : (Array.isArray(existingCat?.subcategories) ? existingCat.subcategories : ['All Items']),
      isAvailable: categoryData.isAvailable !== undefined
        ? Boolean(categoryData.isAvailable)
        : (existingCat?.isAvailable ?? true),
      updatedAt: now
    };

    if (idx >= 0) {
      existingList[idx] = mergedCategory;
    } else {
      existingList.push(mergedCategory);
    }

    await this.updateTenant(tenant.id, { categories: existingList });

    try {
      await setDoc(doc(db, 'tenants', tenant.id, 'categories', catId), mergedCategory, { merge: true });
    } catch {
      // Non-blocking
    }

    return mergedCategory;
  }

  public async deleteCategory(tenantId: string, categoryId: string): Promise<boolean> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return false;

    const existingList = Array.isArray(tenant.categories) ? tenant.categories : [];
    const filtered = existingList.filter(c => c.id !== categoryId);
    await this.updateTenant(tenant.id, { categories: filtered });

    try {
      await deleteDoc(doc(db, 'tenants', tenant.id, 'categories', categoryId));
    } catch {
      // Non-blocking
    }
    return filtered.length < existingList.length;
  }

  public async upsertDish(tenantId: string, dishData: any): Promise<any | null> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    const dishId = dishData.id || `dish-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();
    const existingDishes = Array.isArray(tenant.dishes) ? [...tenant.dishes] : [];
    const idx = existingDishes.findIndex(d => d.id === dishId);
    const existingDish = idx >= 0 ? existingDishes[idx] : undefined;

    if (dishData.price !== undefined) {
      const parsedPrice = Number(dishData.price);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 1000000) {
        throw new Error('Price tampering blocked: dish price must be between 0 and 1,000,000.');
      }
    }

    const resolvedAvailable =
      dishData.isAvailable !== undefined
        ? Boolean(dishData.isAvailable)
        : dishData.inStock !== undefined
          ? Boolean(dishData.inStock)
          : (existingDish?.isAvailable ?? true);

    const mergedDish = {
      ...(existingDish || {}),
      ...dishData,
      ...(dishData.name !== undefined ? { name: sanitizeText(dishData.name, 140) } : {}),
      ...(dishData.description !== undefined ? { description: sanitizeText(dishData.description, 600) } : {}),
      id: dishId,
      tenantId: tenant.id,
      restaurantId: tenant.id,
      isAvailable: resolvedAvailable,
      inStock: resolvedAvailable,
      isActive: dishData.isActive !== undefined
        ? Boolean(dishData.isActive)
        : (existingDish?.isActive ?? true),
      price: dishData.price !== undefined
        ? Number(Number(dishData.price).toFixed(2))
        : (Number(existingDish?.price) || 0),
      updatedAt: now
    };

    if (idx >= 0) {
      existingDishes[idx] = mergedDish;
    } else {
      existingDishes.unshift(mergedDish);
    }

    await this.updateTenant(tenant.id, { dishes: existingDishes }, { isSuperAdmin: false });

    try {
      await setDoc(doc(db, 'tenants', tenant.id, 'dishes', dishId), mergedDish, { merge: true });
    } catch {
      // Non-blocking
    }

    return mergedDish;
  }

  public async deleteDish(tenantId: string, dishId: string): Promise<boolean> {
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return false;

    const existingDishes = Array.isArray(tenant.dishes) ? tenant.dishes : [];
    const filtered = existingDishes.filter(d => d.id !== dishId);
    await this.updateTenant(tenant.id, { dishes: filtered });

    try {
      await deleteDoc(doc(db, 'tenants', tenant.id, 'dishes', dishId));
    } catch {
      // Non-blocking
    }

    return filtered.length < existingDishes.length;
  }

  // =========================================================================
  // RESERVATIONS / TABLE BOOKINGS OPERATIONS
  // =========================================================================

  public async getReservations(tenantId?: string): Promise<PersistentReservation[]> {
    await this.initialize();
    try {
      const col = collection(db, 'reservations');
      const q = tenantId && tenantId !== 'all'
        ? query(col, where('tenantId', '==', tenantId), limit(150))
        : query(col, limit(150));
      const snap = await getDocs(q);
      snap.forEach(d => {
        const rec = d.data() as PersistentReservation;
        memoryReservationsCache.set(rec.id, rec);
      });
    } catch {
      // Fallback to memory cache
    }

    const list = Array.from(memoryReservationsCache.values()).filter(
      r => !tenantId || tenantId === 'all' || r.tenantId === tenantId
    );
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async createReservation(data: Partial<PersistentReservation>): Promise<PersistentReservation> {
    await this.initialize();
    const id = data.id || `TB-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    const tenantId = data.tenantId || 'sri-harivansh';

    const reservation: PersistentReservation = {
      id,
      tenantId,
      name: data.name?.trim() || 'Guest',
      phone: data.phone?.trim() || '+91 98765 00000',
      ...(data.email ? { email: data.email.trim() } : {}),
      guests: Math.max(1, Number(data.guests) || 2),
      date: data.date || now.slice(0, 10),
      time: data.time || '19:30',
      seatingArea: data.seatingArea || 'Main Dining Hall',
      ...(data.assignedTable ? { assignedTable: data.assignedTable.trim() } : {}),
      dietaryPreferences: data.dietaryPreferences || '',
      specialOccasion: data.specialOccasion || '',
      status: data.status || 'confirmed',
      createdAt: data.createdAt || now,
      updatedAt: now
    };

    memoryReservationsCache.set(id, reservation);

    try {
      await setDoc(doc(db, 'reservations', id), {
        ...reservation,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
      await setDoc(doc(db, 'tenants', tenantId, 'reservations', id), {
        ...reservation,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    return reservation;
  }

  public async updateReservationStatus(
    id: string,
    status: PersistentReservation['status'] | undefined,
    tenantId?: string,
    assignedTable?: string
  ): Promise<PersistentReservation | null> {
    await this.initialize();
    let existing = memoryReservationsCache.get(id);
    if (!existing) {
      try {
        const snap = await getDoc(doc(db, 'reservations', id));
        if (snap.exists()) existing = snap.data() as PersistentReservation;
      } catch {
        // ignore
      }
    }
    if (!existing) return null;

    const updated: PersistentReservation = {
      ...existing,
      ...(status ? { status } : {}),
      ...(assignedTable !== undefined ? { assignedTable } : {}),
      updatedAt: new Date().toISOString()
    };
    memoryReservationsCache.set(id, updated);

    const effectiveTenant = tenantId || updated.tenantId || 'sri-harivansh';
    const patchFields: Record<string, any> = {
      updatedAt: updated.updatedAt,
      ...(status ? { status } : {}),
      ...(assignedTable !== undefined ? { assignedTable } : {})
    };
    try {
      await setDoc(doc(db, 'reservations', id), patchFields, { merge: true });
      await setDoc(doc(db, 'tenants', effectiveTenant, 'reservations', id), patchFields, { merge: true });
    } catch {
      // Non-blocking
    }

    return updated;
  }

  public async deleteReservation(id: string, tenantId?: string): Promise<boolean> {
    await this.initialize();
    const existing = memoryReservationsCache.get(id);
    memoryReservationsCache.delete(id);

    const effectiveTenant = tenantId || existing?.tenantId || 'sri-harivansh';
    try {
      await deleteDoc(doc(db, 'reservations', id));
      await deleteDoc(doc(db, 'tenants', effectiveTenant, 'reservations', id));
    } catch {
      // Non-blocking
    }

    return Boolean(existing);
  }

  // =========================================================================
  // STAFF ROSTER PERSISTENCE PER TENANT
  // =========================================================================

  private async seedDefaultStaffForTenant(tenant: PersistentTenant): Promise<PersistentStaffMember[]> {
    const now = new Date().toISOString();
    const ownerEmail = tenant.ownerEmail || `owner@${tenant.slug}.com`;
    const seed: PersistentStaffMember[] = [
      {
        id: `staff-owner-${tenant.id}`,
        tenantId: tenant.id,
        memberId: 'OWN-101',
        name: tenant.ownerName || `${tenant.name} Owner`,
        email: ownerEmail,
        role: 'owner',
        panelUrl: '/owner',
        pin: '1234',
        password: 'Owner@2026',
        isPasswordSet: true,
        status: 'active',
        createdAt: now
      },
      {
        id: `staff-mgr-${tenant.id}`,
        tenantId: tenant.id,
        memberId: 'MGR-701',
        name: `${tenant.name} Manager`,
        email: `manager.${tenant.slug}@gmail.com`,
        role: 'manager',
        panelUrl: '/manager',
        pin: '4321',
        password: 'Manager@2026',
        isPasswordSet: true,
        status: 'active',
        createdAt: now
      },
      {
        id: `staff-ktc-${tenant.id}`,
        tenantId: tenant.id,
        memberId: 'KTC-402',
        name: `${tenant.name} Head Chef`,
        email: `kitchen.${tenant.slug}@gmail.com`,
        role: 'kitchen',
        panelUrl: '/kitchen',
        pin: '0000',
        password: 'Kitchen@2026',
        isPasswordSet: true,
        status: 'active',
        createdAt: now
      },
      {
        id: `staff-dsp-${tenant.id}`,
        tenantId: tenant.id,
        memberId: 'CAP-301',
        name: `${tenant.name} Floor Captain`,
        email: `captain.${tenant.slug}@gmail.com`,
        role: 'dispatch',
        panelUrl: '/dispatch',
        pin: '2222',
        password: 'Captain@2026',
        isPasswordSet: true,
        status: 'active',
        createdAt: now
      },
      {
        id: `staff-csh-${tenant.id}`,
        tenantId: tenant.id,
        memberId: 'CSH-201',
        name: `${tenant.name} Front Cashier`,
        email: `cashier.${tenant.slug}@gmail.com`,
        role: 'cashier',
        panelUrl: '/cashier',
        pin: '1111',
        password: 'Cashier@2026',
        isPasswordSet: true,
        status: 'active',
        createdAt: now
      }
    ];

    memoryStaffRosterCache.set(tenant.id, seed);
    for (const member of seed) {
      try {
        await setDoc(doc(db, 'tenants', tenant.id, 'staff', member.memberId), member, { merge: true });
      } catch {
        // Non-blocking
      }
    }
    return seed;
  }

  public async getStaffRoster(tenantId: string): Promise<PersistentStaffMember[]> {
    await this.initialize();
    try {
      const snap = await getDocs(collection(db, 'tenants', tenantId, 'staff'));
      if (!snap.empty) {
        const list: PersistentStaffMember[] = [];
        snap.forEach(d => list.push(d.data() as PersistentStaffMember));
        memoryStaffRosterCache.set(tenantId, list);
        return list;
      }
    } catch {
      // Fallback
    }

    if (memoryStaffRosterCache.has(tenantId)) {
      return memoryStaffRosterCache.get(tenantId)!;
    }

    const tenant = await this.getTenantById(tenantId);
    if (tenant) {
      return this.seedDefaultStaffForTenant(tenant);
    }
    return [];
  }

  public async upsertStaffMember(
    tenantId: string,
    staffData: Partial<PersistentStaffMember>
  ): Promise<PersistentStaffMember> {
    const roster = await this.getStaffRoster(tenantId);
    const cleanMemberId = (staffData.memberId || `STF-${Math.floor(100 + Math.random() * 900)}`).trim().toUpperCase();
    const role = staffData.role || 'manager';
    const roleUrlMap: Record<string, string> = {
      manager: '/manager',
      kitchen: '/kitchen',
      dispatch: '/dispatch',
      cashier: '/cashier',
      owner: '/owner',
      'super-admin': '/super-admin',
      waiter: '/waiter'
    };

    const existingIdx = roster.findIndex(m => m.memberId.toUpperCase() === cleanMemberId);
    const now = new Date().toISOString();
    const record: PersistentStaffMember = existingIdx >= 0
      ? {
          ...roster[existingIdx],
          ...staffData,
          memberId: cleanMemberId,
          tenantId,
          email: (staffData.email || roster[existingIdx].email).trim().toLowerCase()
        }
      : {
          id: staffData.id || `staff-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          tenantId,
          memberId: cleanMemberId,
          name: staffData.name?.trim() || 'Staff Operator',
          email: (staffData.email || `${cleanMemberId.toLowerCase()}@gmail.com`).trim().toLowerCase(),
          role,
          panelUrl: staffData.panelUrl || roleUrlMap[role] || '/manager',
          pin: staffData.pin?.trim() || '1234',
          password: staffData.password?.trim() || 'Staff@2026',
          isPasswordSet: true,
          status: staffData.status || 'active',
          createdAt: now
        };

    const nextRoster = existingIdx >= 0
      ? roster.map((m, i) => (i === existingIdx ? record : m))
      : [...roster, record];

    memoryStaffRosterCache.set(tenantId, nextRoster);

    try {
      await setDoc(doc(db, 'tenants', tenantId, 'staff', record.memberId), record, { merge: true });
    } catch {
      // Non-blocking
    }

    return record;
  }

  public async deleteStaffMember(tenantId: string, memberId: string): Promise<boolean> {
    const roster = await this.getStaffRoster(tenantId);
    const cleanId = memberId.trim().toUpperCase();
    const nextRoster = roster.filter(m => m.memberId.toUpperCase() !== cleanId);
    if (nextRoster.length === roster.length) return false;

    memoryStaffRosterCache.set(tenantId, nextRoster);
    try {
      await deleteDoc(doc(db, 'tenants', tenantId, 'staff', cleanId));
    } catch {
      // Non-blocking
    }
    return true;
  }

  // =========================================================================
  // ORDER OPERATIONS (With Atomic Sequence Numbers & Offline Batch Ingest)
  // =========================================================================

  public async createOrder(
    orderData: Partial<PersistentOrder>,
    clientIp = 'unknown'
  ): Promise<PersistentOrder> {
    await this.initialize();
    const targetTenantId = sanitizeText(orderData.tenantId, 128) || 'sri-harivansh';
    const tenant = await this.getTenantById(targetTenantId);

    // Prevent new dine-in orders if the target dining table is marked as inactive or closed in Firestore
    const effectiveOrderType =
      orderData.orderType === 'takeaway' ||
      orderData.orderType === 'office_box' ||
      orderData.orderType === 'delivery' ||
      orderData.orderType === 'pickup' ||
      orderData.orderType === 'office-box'
        ? orderData.orderType
        : 'dine-in';

    if (effectiveOrderType === 'dine-in' && orderData.tableNumber !== undefined && String(orderData.tableNumber).trim() !== '') {
      const cleanTable = sanitizeText(String(orderData.tableNumber), 40).trim();
      const occupancyRecords = await this.getTableOccupancy(targetTenantId);
      const blockedMatch = occupancyRecords.find((rec) => {
        const recTable = String(rec.tableNumber || '').trim().toLowerCase();
        const matchesTable = recTable === cleanTable.toLowerCase();
        const isClosedOrInactive =
          rec.status === 'inactive' ||
          rec.status === 'closed' ||
          rec.isActive === false;
        return matchesTable && isClosedOrInactive;
      });
      if (blockedMatch) {
        const stateLabel = blockedMatch.status === 'inactive' ? 'inactive' : 'closed';
        throw new Error(`Table "${cleanTable}" is currently ${stateLabel} and not accepting new orders.`);
      }
    }

    const catalogDishes: Array<any> = Array.isArray(tenant?.dishes) ? tenant.dishes : [];

    const rawItems = Array.isArray(orderData.items) ? orderData.items : [];
    if (rawItems.length > 100) {
      throw new Error('Order exceeds maximum allowed 100 line items.');
    }

    // Server-authoritative item price & quantity verification
    const verifiedItems: PersistentOrder['items'] = [];
    let serverCalculatedTotal = 0;

    for (const rawItem of rawItems) {
      const qty = Number(rawItem?.quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
        recordSecurityIncident({
          category: 'PRICE_TAMPER_ATTEMPT',
          severity: 'high',
          ip: clientIp,
          method: 'POST',
          path: '/api/orders',
          details: `Invalid item quantity "${rawItem?.quantity}" submitted for "${rawItem?.name || rawItem?.id}"`
        });
        throw new Error(`Invalid item quantity (${rawItem?.quantity}). Quantity must be an integer between 1 and 99.`);
      }

      const submittedPrice = Number(rawItem?.price);
      if (!Number.isFinite(submittedPrice) || submittedPrice < 0 || submittedPrice > 1000000) {
        recordSecurityIncident({
          category: 'PRICE_TAMPER_ATTEMPT',
          severity: 'critical',
          ip: clientIp,
          method: 'POST',
          path: '/api/orders',
          details: `Negative or malformed unit price (${rawItem?.price}) submitted for "${rawItem?.name || rawItem?.id}"`
        });
        throw new Error(`Price tampering blocked: invalid unit price for "${sanitizeText(rawItem?.name, 80) || 'item'}".`);
      }

      const itemId = sanitizeText(rawItem?.dishId || rawItem?.id, 128);
      const itemName = sanitizeText(rawItem?.name, 140) || 'Menu Item';
      const catalogMatch = catalogDishes.find(
        d =>
          (itemId && (d.id === itemId || d.dishId === itemId)) ||
          (d.name && String(d.name).trim().toLowerCase() === itemName.toLowerCase())
      );

      let authoritativePrice = Number(submittedPrice.toFixed(2));
      if (catalogMatch && typeof catalogMatch.price === 'number' && Number.isFinite(catalogMatch.price)) {
        const canonicalPrice = Number(catalogMatch.price);
        if (submittedPrice + 0.01 < canonicalPrice) {
          recordSecurityIncident({
            category: 'PRICE_TAMPER_ATTEMPT',
            severity: 'critical',
            ip: clientIp,
            method: 'POST',
            path: '/api/orders',
            details: `Price downgrade attempt on "${catalogMatch.name}" (submitted ₹${submittedPrice}, canonical ₹${canonicalPrice})`
          });
          await this.addAuditLog({
            id: `audit-sec-price-${Date.now()}`,
            timestamp: new Date().toISOString(),
            tenantId: targetTenantId,
            tenantName: tenant?.name || targetTenantId,
            actorName: sanitizeText(orderData.customerName, 80) || 'Anonymous Client',
            actorRole: 'system',
            actionType: 'security_policy_change',
            actionTitle: 'Price Tampering Attempt Blocked',
            targetEntity: catalogMatch.name,
            severity: 'critical',
            summary: `Blocked client price manipulation on "${catalogMatch.name}": client sent ₹${submittedPrice}, catalog price is ₹${canonicalPrice}.`
          });
          throw new Error(`Price tampering detected for "${catalogMatch.name}". Submitted ₹${submittedPrice} does not match menu price ₹${canonicalPrice}.`);
        }
        authoritativePrice = canonicalPrice;
      }

      serverCalculatedTotal += authoritativePrice * qty;
      verifiedItems.push({
        id: itemId || `item-${verifiedItems.length + 1}`,
        dishId: rawItem?.dishId ? sanitizeText(rawItem.dishId, 128) : undefined,
        name: catalogMatch?.name || itemName,
        price: authoritativePrice,
        quantity: qty,
        dietary: rawItem?.dietary ? sanitizeText(rawItem.dietary, 40) : undefined,
        notes: rawItem?.notes ? sanitizeText(rawItem.notes, 200) : undefined
      });
    }

    const submittedTotal = Number(orderData.totalAmount ?? serverCalculatedTotal);
    if (!Number.isFinite(submittedTotal) || submittedTotal < 0) {
      recordSecurityIncident({
        category: 'PRICE_TAMPER_ATTEMPT',
        severity: 'critical',
        ip: clientIp,
        method: 'POST',
        path: '/api/orders',
        details: `Negative or invalid totalAmount (${orderData.totalAmount}) submitted`
      });
      throw new Error('Price tampering blocked: order totalAmount cannot be negative or invalid.');
    }

    if (verifiedItems.length > 0 && submittedTotal + 0.5 < serverCalculatedTotal) {
      recordSecurityIncident({
        category: 'PRICE_TAMPER_ATTEMPT',
        severity: 'critical',
        ip: clientIp,
        method: 'POST',
        path: '/api/orders',
        details: `Order total tampering: submitted ₹${submittedTotal}, expected at least ₹${serverCalculatedTotal}`
      });
      throw new Error(`Price tampering detected: order total ₹${submittedTotal} is below server-verified total ₹${serverCalculatedTotal}.`);
    }

    const authoritativeTotal = verifiedItems.length > 0
      ? Number(serverCalculatedTotal.toFixed(2))
      : Number(submittedTotal.toFixed(2));

    const incomingId = sanitizeText(orderData.id || orderData.orderId || orderData.offlineId, 80);
    const incomingIdempotencyKey = sanitizeText(orderData.idempotencyKey, 96);

    if (incomingIdempotencyKey) {
      for (const cached of memoryOrdersCache.values()) {
        if (cached.tenantId === targetTenantId && cached.idempotencyKey === incomingIdempotencyKey) {
          return cached;
        }
      }
    }

    if ((orderData.isOfflineSync || incomingIdempotencyKey) && incomingId) {
      const existingCached = memoryOrdersCache.get(incomingId.toUpperCase());
      if (existingCached) {
        return existingCached;
      }
      try {
        const partitionedSnap = await getDoc(doc(db, 'tenants', targetTenantId, 'orders', incomingId));
        if (partitionedSnap.exists()) {
          const existingOrder = partitionedSnap.data() as PersistentOrder;
          memoryOrdersCache.set(incomingId.toUpperCase(), existingOrder);
          return existingOrder;
        }
        const existingSnap = await getDoc(doc(db, 'orders', incomingId));
        if (existingSnap.exists()) {
          const existingOrder = existingSnap.data() as PersistentOrder;
          memoryOrdersCache.set(incomingId.toUpperCase(), existingOrder);
          return existingOrder;
        }
      } catch {
        // Proceed with creation if lookup fails
      }
    }

    ticketCounter += 1;
    const ticketNumber = `#${ticketCounter}`;
    const now = new Date().toISOString();
    const orderId = sanitizeText(orderData.id || orderData.orderId, 80) || `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const computedSummary =
      sanitizeText((orderData as any).itemsSummary, 1000) ||
      verifiedItems.map(i => `${i.quantity}x ${i.name}`).join(', ');

    const newOrder: PersistentOrder = {
      id: orderId,
      orderId,
      ticketNumber,
      tenantId: targetTenantId,
      ...(sanitizeText((orderData as any).userId, 128) ? { userId: sanitizeText((orderData as any).userId, 128) } : {}),
      tableNumber: sanitizeText(String(orderData.tableNumber || '01'), 20) || '01',
      customerName: sanitizeText(orderData.customerName, 120) || `Table ${sanitizeText(String(orderData.tableNumber || '01'), 20)}`,
      customerPhone: sanitizeText(orderData.customerPhone || (orderData as any).phone, 32),
      userEmail: sanitizeText(orderData.userEmail, 160),
      orderType:
        orderData.orderType === 'takeaway' ||
        orderData.orderType === 'office_box' ||
        orderData.orderType === 'delivery' ||
        orderData.orderType === 'pickup' ||
        orderData.orderType === 'office-box'
          ? (orderData.orderType as any)
          : 'dine-in',
      items: verifiedItems,
      ...(computedSummary ? { itemsSummary: computedSummary } : {}),
      ...((orderData as any).address ? { address: sanitizeText((orderData as any).address, 260) } : {}),
      ...((orderData as any).paymentMethod ? { paymentMethod: sanitizeText((orderData as any).paymentMethod, 64) } : {}),
      totalAmount: authoritativeTotal,
      status: 'received',
      notes: sanitizeText(orderData.notes, 400),
      serviceCallType: orderData.serviceCallType,
      isOfflineSync: Boolean(orderData.isOfflineSync),
      offlineId: orderData.offlineId ? sanitizeText(orderData.offlineId, 80) : undefined,
      ...(incomingIdempotencyKey ? { idempotencyKey: incomingIdempotencyKey } : {}),
      createdAt: orderData.createdAt || now,
      updatedAt: now
    } as any;

    memoryOrdersCache.set(orderId.toUpperCase(), newOrder);

    try {
      await setDoc(doc(db, 'orders', orderId), {
        ...newOrder,
        _serverTimestamp: serverTimestamp()
      });
      await setDoc(doc(db, 'tenants', newOrder.tenantId, 'orders', orderId), {
        ...newOrder,
        _serverTimestamp: serverTimestamp()
      });
      const maybeUserId = sanitizeText((orderData as any).userId, 128);
      if (maybeUserId) {
        await setDoc(doc(db, 'users', maybeUserId, 'orders', orderId), {
          ...newOrder,
          _serverTimestamp: serverTimestamp()
        }, { merge: true });
      }
    } catch (err) {
      console.warn('[FirestoreDatabaseService] createOrder Firestore sync notice:', err);
    }

    await this.addAuditLog({
      id: `audit-order-${Date.now()}`,
      timestamp: now,
      tenantId: newOrder.tenantId,
      tenantName: memoryTenantsCache.get(newOrder.tenantId)?.name || newOrder.tenantId,
      actorName: newOrder.customerName || 'Diner Guest',
      actorRole: 'staff',
      actionType: 'order_status_update',
      actionTitle: `Order ${ticketNumber} Placed`,
      targetEntity: `Table ${newOrder.tableNumber}`,
      severity: 'info',
      summary: `${newOrder.isOfflineSync ? '[Offline Sync] ' : ''}Order with ${newOrder.items.length} items placed for ₹${newOrder.totalAmount}.`
    });

    return newOrder;
  }

  public async getOrderById(orderId: string): Promise<PersistentOrder | null> {
    await this.initialize();
    const cleanId = orderId.trim().toUpperCase();

    if (memoryOrdersCache.has(cleanId)) {
      return memoryOrdersCache.get(cleanId)!;
    }

    try {
      const snap = await getDoc(doc(db, 'orders', cleanId));
      if (snap.exists()) {
        const order = snap.data() as PersistentOrder;
        memoryOrdersCache.set(cleanId, order);
        return order;
      }
    } catch (err) {
      console.warn('[FirestoreDatabaseService] getOrderById notice:', err);
    }

    return null;
  }

  public async getOrders(tenantId?: string): Promise<PersistentOrder[]> {
    await this.initialize();
    const results: PersistentOrder[] = [];
    const seenIds = new Set<string>();

    try {
      // Partition-first lookup (DDIA tenant key-range partitioning: /tenants/{tenantId}/orders)
      if (tenantId && tenantId !== 'all') {
        const partitionedCol = collection(db, 'tenants', tenantId, 'orders');
        const partitionedSnap = await getDocs(query(partitionedCol, limit(150)));
        partitionedSnap.forEach(d => {
          const o = d.data() as PersistentOrder;
          const upperId = o.id.toUpperCase();
          memoryOrdersCache.set(upperId, o);
          if (!seenIds.has(upperId)) {
            seenIds.add(upperId);
            results.push(o);
          }
        });
      }

      const col = collection(db, 'orders');
      const q = tenantId && tenantId !== 'all'
        ? query(col, where('tenantId', '==', tenantId), limit(150))
        : query(col, limit(150));

      const snap = await getDocs(q);
      snap.forEach(d => {
        const o = d.data() as PersistentOrder;
        const upperId = o.id.toUpperCase();
        memoryOrdersCache.set(upperId, o);
        if (!seenIds.has(upperId)) {
          seenIds.add(upperId);
          results.push(o);
        }
      });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] getOrders fallback to cache:', err);
    }

    memoryOrdersCache.forEach(order => {
      if (!tenantId || tenantId === 'all' || order.tenantId === tenantId) {
        const upperId = order.id.toUpperCase();
        if (!seenIds.has(upperId)) {
          seenIds.add(upperId);
          results.push(order);
        }
      }
    });

    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getCachedTenantQuota(tenantId: string): { concurrentUsersLimit: number; allocatedRpmQuota: number } | null {
    const clean = String(tenantId || '').trim();
    if (!clean || clean === 'default-tenant' || clean === 'platform' || clean === 'all') {
      return null;
    }
    const tenant = memoryTenantsCache.get(clean);
    if (!tenant) return null;
    const plan = normalizePlanId(tenant.plan);
    const defaultConcurrent = plan === 'starter' ? 50 : plan === 'enterprise' ? 1000 : 250;
    const concurrentUsersLimit = Math.max(1, tenant.concurrentUsersLimit ?? defaultConcurrent);
    const allocatedRpmQuota = Math.max(
      120,
      tenant.allocatedRpmQuota ?? calculateRestaurantCapacitySpec(concurrentUsersLimit, plan, tenant.billingCycle || 'monthly').tokenBucketRpmLimit
    );
    return { concurrentUsersLimit, allocatedRpmQuota };
  }

  public async updateOrderStatus(orderId: string, status: PersistentOrder['status']): Promise<PersistentOrder | null> {
    const order = await this.getOrderById(orderId);
    if (!order) return null;

    order.status = status;
    order.updatedAt = new Date().toISOString();

    memoryOrdersCache.set(order.id.toUpperCase(), order);

    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status,
        updatedAt: order.updatedAt,
        _serverTimestamp: serverTimestamp()
      });
      await setDoc(doc(db, 'tenants', order.tenantId, 'orders', order.id), {
        status,
        updatedAt: order.updatedAt
      }, { merge: true });
    } catch (err) {
      console.warn('[FirestoreDatabaseService] updateOrderStatus notice:', err);
    }

    await this.addAuditLog({
      id: `audit-status-${Date.now()}`,
      timestamp: order.updatedAt,
      tenantId: order.tenantId,
      tenantName: memoryTenantsCache.get(order.tenantId)?.name || order.tenantId,
      actorName: 'Kitchen KDS Bump Bar',
      actorRole: 'kitchen',
      actionType: 'order_status_update',
      actionTitle: `Order #${order.id.slice(-6)}: ${status.toUpperCase()}`,
      targetEntity: order.id,
      severity: 'info',
      summary: `Order status changed to ${status.toUpperCase()} by kitchen terminal.`
    });

    return order;
  }

  public async syncBatchOrders(orders: Array<Partial<PersistentOrder>>): Promise<{
    syncedCount: number;
    syncedOrders: PersistentOrder[];
    duplicatesSkipped: number;
  }> {
    await this.initialize();
    const syncedOrders: PersistentOrder[] = [];
    let duplicatesSkipped = 0;

    for (const rawOrder of orders) {
      const existingId = rawOrder.id || rawOrder.orderId;
      if (existingId && memoryOrdersCache.has(existingId.toUpperCase())) {
        duplicatesSkipped++;
        continue;
      }

      const created = await this.createOrder({
        ...rawOrder,
        isOfflineSync: true
      });
      syncedOrders.push(created);
    }

    return {
      syncedCount: syncedOrders.length,
      syncedOrders,
      duplicatesSkipped
    };
  }

  // =========================================================================
  // AUDIT LOG OPERATIONS
  // =========================================================================

  public async addAuditLog(log: AuditLogEntry): Promise<void> {
    const fullLog: AuditLogEntry = {
      ...log,
      id: log.id || `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: log.timestamp || new Date().toISOString()
    };

    memoryAuditLogsCache.unshift(fullLog);
    if (memoryAuditLogsCache.length > 500) {
      memoryAuditLogsCache.pop();
    }

    const firestorePayload = {
      ...fullLog,
      _serverTimestamp: serverTimestamp(),
      immutable: true
    };

    try {
      await setDoc(doc(db, 'audit_logs', fullLog.id), firestorePayload);
    } catch {
      // Non-blocking
    }

    if (
      fullLog.tenantId &&
      fullLog.tenantId !== 'platform' &&
      fullLog.tenantId !== 'all' &&
      /^[a-zA-Z0-9_-]+$/.test(fullLog.tenantId)
    ) {
      try {
        await setDoc(doc(db, 'tenants', fullLog.tenantId, 'audit_logs', fullLog.id), firestorePayload);
      } catch {
        // Non-blocking
      }
    }
  }

  public async getAuditLogs(tenantId?: string): Promise<AuditLogEntry[]> {
    await this.initialize();
    try {
      const col = collection(db, 'audit_logs');
      const q = tenantId && tenantId !== 'all'
        ? query(col, where('tenantId', '==', tenantId), limit(100))
        : query(col, limit(100));

      const snap = await getDocs(q);
      if (!snap.empty) {
        const fromFirestore: AuditLogEntry[] = [];
        snap.forEach(d => fromFirestore.push(d.data() as AuditLogEntry));
        fromFirestore.forEach(log => {
          if (!memoryAuditLogsCache.some(m => m.id === log.id)) {
            memoryAuditLogsCache.push(log);
          }
        });
      }
    } catch {
      // Fallback to cache
    }

    let logs = memoryAuditLogsCache;
    if (tenantId && tenantId !== 'all') {
      logs = logs.filter(l => l.tenantId === tenantId);
    }

    return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }

  // =========================================================================
  // AUTH, CREDENTIALS & USER OPERATIONS
  // =========================================================================

  public async getCredentials(statusFilter?: string, roleFilter?: string): Promise<PersistentTestCredential[]> {
    await this.initialize();
    try {
      const snap = await getDocs(collection(db, 'test_credentials'));
      if (!snap.empty) {
        snap.forEach(d => {
          const cred = d.data() as PersistentTestCredential;
          memoryCredentialsCache.set(cred.id, cred);
        });
      }
    } catch {
      // Fallback
    }

    let list = Array.from(memoryCredentialsCache.values());
    if (statusFilter && statusFilter !== 'all') {
      list = list.filter(c => c.status === statusFilter);
    }
    if (roleFilter && roleFilter !== 'all') {
      list = list.filter(c => c.role === roleFilter);
    }

    return list;
  }

  public async createCredential(data: Partial<PersistentTestCredential>): Promise<PersistentTestCredential> {
    await this.initialize();
    const cleanRole = String(data.role || 'manager').trim();
    const randomCode = Math.floor(100 + Math.random() * 900);
    const rolePrefix = cleanRole === 'super-admin' ? 'ADM' : cleanRole === 'owner' ? 'OWN' : cleanRole === 'manager' ? 'MGR' : cleanRole === 'kitchen' ? 'KTC' : cleanRole === 'dispatch' ? 'CAP' : cleanRole === 'cashier' ? 'CSH' : 'USR';

    const finalMemberId = (data.memberId?.trim() || `${rolePrefix}-TST-${randomCode}`).toUpperCase();
    const finalEmail = (data.email?.trim() || (data.authType === 'without_gmail' ? `test.${finalMemberId.toLowerCase()}@platform.local` : `test.${finalMemberId.toLowerCase()}@gmail.com`)).toLowerCase();
    const finalPassword = data.password?.trim() || 'Test@2026';
    const finalPin = data.pin?.trim() || String(Math.floor(1000 + Math.random() * 9000));
    const targetUrl = cleanRole === 'super-admin' ? '/super-admin' : cleanRole === 'owner' ? '/owner' : cleanRole === 'manager' ? '/manager' : cleanRole === 'kitchen' ? '/kitchen' : cleanRole === 'dispatch' ? '/dispatch' : cleanRole === 'cashier' ? '/cashier' : '/admin';

    const newCred: PersistentTestCredential = {
      id: `custom-cred-${Date.now()}-${randomCode}`,
      title: data.title?.trim() || `${cleanRole.toUpperCase()} Test Account`,
      category: cleanRole === 'super-admin' ? 'Platform Admin' : ['owner', 'manager', 'cashier'].includes(cleanRole) ? 'Restaurant Management' : 'Kitchen & Floor',
      role: cleanRole as any,
      memberId: finalMemberId,
      email: finalEmail,
      password: finalPassword,
      pin: finalPin,
      name: data.name?.trim() || 'QA Test Engineer',
      targetUrl,
      badge: `${cleanRole.toUpperCase()} (Test)`,
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      description: data.description?.trim() || `Custom test credential created by Super Admin for testing ${data.authType === 'without_gmail' ? 'without Gmail' : 'with/without Gmail'}.`,
      capabilities: [
        `Direct access to ${targetUrl}`,
        `Login with Member ID (${finalMemberId}) + Password/PIN`,
        data.authType !== 'without_gmail' ? `Login via Email (${finalEmail})` : 'No Gmail required for verification',
        'Can be activated or deactivated in 1-click by Super Admin'
      ],
      tenantId: data.tenantId || 'sri-harivansh',
      status: 'active',
      isCustom: true,
      authType: (data.authType as any) || 'without_gmail',
      createdAt: new Date().toISOString(),
      creatorNote: data.creatorNote
    };

    memoryCredentialsCache.set(newCred.id, newCred);

    const newUser: PersistentUser = {
      uid: `user-${newCred.id}`,
      email: finalEmail,
      password: finalPassword,
      pin: finalPin,
      name: newCred.name,
      role: cleanRole,
      tenantId: newCred.tenantId,
      isSuperAdmin: cleanRole === 'super-admin',
      isVerified: true,
      memberId: finalMemberId,
      status: 'active',
      createdAt: newCred.createdAt!
    };
    memoryUsersCache.set(newUser.uid, newUser);

    try {
      await setDoc(doc(db, 'test_credentials', newCred.id), {
        ...newCred,
        _serverTimestamp: serverTimestamp()
      });
      await setDoc(doc(db, 'users', newUser.uid), {
        ...newUser,
        _serverTimestamp: serverTimestamp()
      });
    } catch {
      // Non-blocking
    }

    await this.addAuditLog({
      id: `audit-cred-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: newCred.tenantId || 'platform',
      tenantName: 'Platform Central',
      actionType: 'security_policy_change',
      actionTitle: 'Custom Test Credential Created',
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      severity: 'info',
      summary: `Created test credential ${finalMemberId} (${cleanRole}) with authType: ${newCred.authType}.`,
      targetEntity: finalMemberId
    });

    return newCred;
  }

  public async updateCredentialStatus(idOrMemberId: string, status: 'active' | 'deactivated'): Promise<PersistentTestCredential | null> {
    await this.initialize();
    let cred: PersistentTestCredential | undefined;

    for (const c of memoryCredentialsCache.values()) {
      if (c.id === idOrMemberId || c.memberId.toUpperCase() === idOrMemberId.toUpperCase()) {
        cred = c;
        break;
      }
    }

    if (!cred) return null;

    cred.status = status;
    memoryCredentialsCache.set(cred.id, cred);

    try {
      await updateDoc(doc(db, 'test_credentials', cred.id), {
        status,
        _updatedAt: serverTimestamp()
      });
    } catch {
      // Non-blocking
    }

    await this.addAuditLog({
      id: `audit-cred-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: cred.tenantId || 'platform',
      tenantName: 'Platform Central',
      actionType: 'security_policy_change',
      actionTitle: `Test Credential ${status === 'active' ? 'Activated' : 'Deactivated'}`,
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      severity: status === 'deactivated' ? 'warning' : 'info',
      summary: `Super Admin set status of credential ${cred.memberId} (${cred.title}) to ${status.toUpperCase()}.`,
      targetEntity: cred.memberId
    });

    return cred;
  }

  public async deleteCredential(id: string): Promise<boolean> {
    await this.initialize();
    const cred = memoryCredentialsCache.get(id);
    if (!cred || !cred.isCustom) return false;

    memoryCredentialsCache.delete(id);

    try {
      await deleteDoc(doc(db, 'test_credentials', id));
    } catch {
      // Non-blocking
    }

    return true;
  }

  public async authenticateUser(identifier: string, passOrPin: string): Promise<{
    user: Omit<PersistentUser, 'password'>;
    targetUrl: string;
  } | null> {
    await this.initialize();
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = passOrPin.trim();
    if (!cleanId || !cleanPass) return null;

    for (const cred of memoryCredentialsCache.values()) {
      const match = cred.email.toLowerCase() === cleanId ||
        cred.memberId.toLowerCase() === cleanId ||
        cred.id.toLowerCase() === cleanId;

      if (match) {
        if (cred.status === 'deactivated') {
          throw new Error(`This credential (${cred.memberId} - ${cred.title}) has been DEACTIVATED by Super Admin.`);
        }

        const passMatch = cred.password === cleanPass || cred.pin === cleanPass;
        if (passMatch) {
          return {
            user: {
              uid: `user-${cred.id}`,
              name: cred.name,
              email: cred.email,
              role: cred.role,
              isSuperAdmin: cred.role === 'super-admin',
              isVerified: true,
              memberId: cred.memberId,
              tenantId: cred.tenantId || 'sri-harivansh',
              status: 'active',
              createdAt: cred.createdAt || '2026-06-01T00:00:00.000Z'
            },
            targetUrl: cred.targetUrl
          };
        }
      }
    }

    for (const user of memoryUsersCache.values()) {
      const match = user.email.toLowerCase() === cleanId || (user.memberId && user.memberId.toLowerCase() === cleanId);
      if (match) {
        if (user.status === 'suspended') {
          throw new Error('This user account is suspended by platform administration.');
        }

        const passMatch = user.password === cleanPass || user.pin === cleanPass;
        if (passMatch) {
          const { password: _, ...sanitized } = user;
          const targetUrl = user.isSuperAdmin ? '/super-admin' : user.role === 'owner' ? '/owner' : '/admin';
          return { user: sanitized, targetUrl };
        }
      }
    }

    return null;
  }

  public async resolveVerifiedFirebaseSession(verifiedUser: {
    uid: string;
    email: string;
    name?: string;
    tenantId?: string;
  }): Promise<Omit<PersistentUser, 'password'>> {
    await this.initialize();
    const cleanEmail = verifiedUser.email.trim().toLowerCase();
    const isRootSuper = ROOT_SUPER_ADMIN_EMAILS.has(cleanEmail);

    for (const u of memoryUsersCache.values()) {
      if (u.email.toLowerCase() === cleanEmail) {
        const { password: _, ...sanitized } = u;
        return {
          ...sanitized,
          isSuperAdmin: isRootSuper || u.isSuperAdmin,
          role: isRootSuper ? 'super-admin' : u.role
        };
      }
    }

    for (const cred of memoryCredentialsCache.values()) {
      if (cred.email.toLowerCase() === cleanEmail && cred.status === 'active') {
        return {
          uid: verifiedUser.uid,
          email: cleanEmail,
          name: verifiedUser.name || cred.name,
          role: isRootSuper ? 'super-admin' : cred.role,
          tenantId: cred.tenantId || 'sri-harivansh',
          isSuperAdmin: isRootSuper || cred.role === 'super-admin',
          isVerified: true,
          memberId: cred.memberId,
          status: 'active',
          createdAt: cred.createdAt || new Date().toISOString()
        };
      }
    }

    return {
      uid: verifiedUser.uid,
      email: cleanEmail,
      name: sanitizeText(verifiedUser.name, 120) || cleanEmail.split('@')[0],
      role: isRootSuper ? 'super-admin' : 'owner',
      tenantId: verifiedUser.tenantId || 'sri-harivansh',
      isSuperAdmin: isRootSuper,
      isVerified: true,
      memberId: isRootSuper ? 'ADM-001' : 'OWN-000',
      status: 'active',
      createdAt: new Date().toISOString()
    };
  }

  public async registerUser(data: {
    email: string;
    password: string;
    name?: string;
    role?: string;
    phone?: string;
    tenantId?: string;
    pin?: string;
    actorIsSuperAdmin?: boolean;
  }): Promise<Omit<PersistentUser, 'password'>> {
    await this.initialize();
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPassword = data.password.trim();
    if (!cleanPassword || cleanPassword.length < 4) {
      throw new Error('Password must be at least 4 characters long.');
    }

    // Prevent unauthenticated Account Takeover on existing emails
    for (const u of memoryUsersCache.values()) {
      if (u.email === cleanEmail) {
        const passwordMatches = u.password === cleanPassword;
        if (!passwordMatches && !data.actorIsSuperAdmin) {
          recordSecurityIncident({
            category: 'ACCOUNT_TAKEOVER_BLOCKED',
            severity: 'critical',
            ip: 'internal',
            method: 'POST',
            path: '/api/auth/register',
            actorEmail: cleanEmail,
            details: `Blocked attempt to overwrite existing account password/tenant for ${cleanEmail}`
          });
          throw new Error('This email is already registered. Please sign in with your existing password.');
        }

        const updatedUser: PersistentUser = {
          ...u,
          name: sanitizeText(data.name, 120) || u.name,
          phone: sanitizeText(data.phone, 32) || u.phone,
          tenantId: data.tenantId ? sanitizeText(data.tenantId, 80) : u.tenantId,
          password: data.actorIsSuperAdmin ? cleanPassword : u.password
        };
        memoryUsersCache.set(u.uid, updatedUser);
        const { password: _, ...sanitizedExisting } = updatedUser;
        return sanitizedExisting;
      }
    }

    const isSuper = ROOT_SUPER_ADMIN_EMAILS.has(cleanEmail);
    // Never allow untrusted registration to self-assign super-admin role
    const requestedRole = sanitizeText(data.role, 32) || 'owner';
    const cleanRole = isSuper
      ? 'super-admin'
      : requestedRole === 'super-admin'
        ? 'owner'
        : requestedRole;
    const rolePrefix = cleanRole === 'owner' ? 'OWN' : cleanRole === 'manager' ? 'MGR' : cleanRole === 'kitchen' ? 'KTC' : 'USR';
    const randomCode = Math.floor(100 + Math.random() * 900);
    const memberId = `${rolePrefix}-${randomCode}`;

    const newUser: PersistentUser = {
      uid: `user-${Date.now()}-${randomCode}`,
      email: cleanEmail,
      password: cleanPassword,
      pin: sanitizeText(data.pin, 12) || '1234',
      name: sanitizeText(data.name, 120) || 'Restaurant Operator',
      role: cleanRole,
      tenantId: sanitizeText(data.tenantId, 80) || 'sri-harivansh',
      phone: sanitizeText(data.phone, 32) || '+91 98765 43210',
      isSuperAdmin: isSuper,
      isVerified: true,
      memberId,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    memoryUsersCache.set(newUser.uid, newUser);

    try {
      await setDoc(doc(db, 'users', newUser.uid), {
        ...newUser,
        _serverTimestamp: serverTimestamp()
      });
    } catch {
      // Non-blocking
    }

    if (['owner', 'super-admin', 'manager', 'kitchen', 'dispatch', 'cashier'].includes(cleanRole)) {
      await this.createCredential({
        title: `${newUser.name} (${cleanRole.toUpperCase()})`,
        role: cleanRole as any,
        memberId,
        email: cleanEmail,
        password: newUser.password,
        pin: newUser.pin,
        name: newUser.name,
        tenantId: newUser.tenantId,
        authType: cleanEmail.includes('gmail') ? 'both' : 'without_gmail'
      });
    }

    const { password: _, ...sanitized } = newUser;
    return sanitized;
  }

  // =========================================================================
  // SUPER ADMIN BACKEND CONSOLE: USERS, ADMINS, CMS, OCCUPANCY & SITEMAP
  // =========================================================================

  public async getUsers(): Promise<Array<Omit<PersistentUser, 'password'>>> {
    await this.initialize();
    try {
      const snap = await getDocs(collection(db, 'users'));
      snap.forEach(d => {
        const u = d.data() as PersistentUser;
        if (u && u.uid) {
          memoryUsersCache.set(u.uid, u);
        }
      });
    } catch {
      // Fallback to in-memory cache
    }
    return Array.from(memoryUsersCache.values())
      .map(({ password: _pw, ...safe }) => safe)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async updateUser(
    uid: string,
    updates: Partial<Pick<PersistentUser, 'role' | 'status' | 'isVerified' | 'tenantId' | 'name' | 'isSuperAdmin'>>
  ): Promise<Omit<PersistentUser, 'password'> | null> {
    await this.initialize();
    let existing = memoryUsersCache.get(uid);
    if (!existing) {
      try {
        const snap = await getDoc(doc(db, 'users', uid));
        if (snap.exists()) existing = snap.data() as PersistentUser;
      } catch {
        // ignore
      }
    }
    if (!existing) return null;

    const nextRole = updates.role ? sanitizeText(updates.role, 32) : existing.role;
    const updated: PersistentUser = {
      ...existing,
      name: updates.name !== undefined ? sanitizeText(updates.name, 120) : existing.name,
      role: nextRole,
      status: updates.status === 'suspended' ? 'suspended' : updates.status === 'active' ? 'active' : existing.status,
      isVerified: typeof updates.isVerified === 'boolean' ? updates.isVerified : existing.isVerified,
      tenantId: updates.tenantId !== undefined ? sanitizeText(updates.tenantId, 80) : existing.tenantId,
      isSuperAdmin:
        typeof updates.isSuperAdmin === 'boolean'
          ? updates.isSuperAdmin
          : nextRole === 'super-admin' || ROOT_SUPER_ADMIN_EMAILS.has(existing.email.toLowerCase())
    };

    memoryUsersCache.set(uid, updated);
    try {
      await setDoc(doc(db, 'users', uid), { ...updated, _serverTimestamp: serverTimestamp() }, { merge: true });
    } catch {
      // Non-blocking
    }

    const { password: _pw, ...safe } = updated;
    return safe;
  }

  public async getAdmins(): Promise<Array<{ uid: string; email: string; name?: string; grantedAt: string; isRoot: boolean }>> {
    await this.initialize();
    const adminMap = new Map<string, { uid: string; email: string; name?: string; grantedAt: string; isRoot: boolean }>();

    Array.from(ROOT_SUPER_ADMIN_EMAILS).forEach((email, idx) => {
      adminMap.set(`root-${email}`, {
        uid: `root-super-${idx + 1}`,
        email,
        name: 'Root Platform Authority',
        grantedAt: '2026-01-01T00:00:00.000Z',
        isRoot: true
      });
    });

    try {
      const snap = await getDocs(collection(db, 'admins'));
      snap.forEach(d => {
        const data = d.data() as any;
        adminMap.set(d.id, {
          uid: d.id,
          email: String(data.email || ''),
          name: data.name || 'Super Admin',
          grantedAt: data.grantedAt || new Date().toISOString(),
          isRoot: ROOT_SUPER_ADMIN_EMAILS.has(String(data.email || '').toLowerCase())
        });
      });
    } catch {
      // Fallback to root entries + memory cache
    }

    for (const u of memoryUsersCache.values()) {
      if (u.isSuperAdmin || u.role === 'super-admin') {
        if (!Array.from(adminMap.values()).some(a => a.uid === u.uid || (u.email && a.email === u.email))) {
          adminMap.set(u.uid, {
            uid: u.uid,
            email: u.email,
            name: u.name,
            grantedAt: u.createdAt,
            isRoot: ROOT_SUPER_ADMIN_EMAILS.has(u.email.toLowerCase())
          });
        }
      }
    }

    return Array.from(adminMap.values());
  }

  public async grantAdmin(uid: string, email: string, name?: string): Promise<{ uid: string; email: string; name: string; grantedAt: string; isRoot: boolean }> {
    const cleanUid = sanitizeText(uid, 128);
    const cleanEmail = sanitizeText(email, 160).toLowerCase();
    const record = {
      uid: cleanUid,
      email: cleanEmail,
      name: sanitizeText(name, 120) || 'Super Admin',
      grantedAt: new Date().toISOString(),
      isRoot: ROOT_SUPER_ADMIN_EMAILS.has(cleanEmail)
    };
    try {
      await setDoc(doc(db, 'admins', cleanUid), { ...record, _serverTimestamp: serverTimestamp() }, { merge: true });
    } catch {
      // Non-blocking
    }
    const memUser = memoryUsersCache.get(cleanUid);
    if (memUser) {
      memoryUsersCache.set(cleanUid, { ...memUser, role: 'super-admin', isSuperAdmin: true });
    }
    return record;
  }

  public async revokeAdmin(uid: string): Promise<boolean> {
    const cleanUid = sanitizeText(uid, 128);
    if (cleanUid.startsWith('root-super-')) {
      throw new Error('Root Super Admin entries cannot be revoked.');
    }
    try {
      await deleteDoc(doc(db, 'admins', cleanUid));
    } catch {
      // Non-blocking
    }
    const memUser = memoryUsersCache.get(cleanUid);
    if (memUser && !ROOT_SUPER_ADMIN_EMAILS.has(memUser.email.toLowerCase())) {
      memoryUsersCache.set(cleanUid, { ...memUser, role: 'owner', isSuperAdmin: false });
    }
    return true;
  }

  public async getContentItems(tenantId: string): Promise<Array<Record<string, any>>> {
    await this.initialize();
    const cleanTenant = sanitizeText(tenantId, 128) || 'sri-harivansh';
    try {
      const snap = await getDocs(collection(db, 'tenants', cleanTenant, 'content_items'));
      const list: Array<Record<string, any>> = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      return list.sort((a, b) =>
        new Date(b.updatedAt || b.publishedAt || 0).getTime() -
        new Date(a.updatedAt || a.publishedAt || 0).getTime()
      );
    } catch {
      return [];
    }
  }

  public async upsertContentItem(tenantId: string, item: Record<string, any>): Promise<Record<string, any>> {
    await this.initialize();
    const cleanTenant = sanitizeText(tenantId, 128) || 'sri-harivansh';
    const now = new Date().toISOString();
    const id = sanitizeText(item.id, 128) || `cms-${Date.now()}`;
    const record: Record<string, any> = {
      id,
      tenantId: cleanTenant,
      title: sanitizeText(item.title, 180) || 'Untitled Announcement',
      slug: sanitizeText(item.slug, 120) || id,
      type: ['announcement', 'article', 'highlight', 'faq'].includes(item.type) ? item.type : 'announcement',
      category: sanitizeText(item.category, 80) || 'General',
      summary: sanitizeText(item.summary, 400) || '',
      content: sanitizeText(item.content, 4000) || '',
      author: sanitizeText(item.author, 100) || 'Super Admin',
      isPinned: Boolean(item.isPinned),
      status: ['published', 'draft', 'archived'].includes(item.status) ? item.status : 'published',
      publishedAt: item.publishedAt || now,
      updatedAt: now
    };
    try {
      await setDoc(doc(db, 'tenants', cleanTenant, 'content_items', id), record, { merge: true });
    } catch {
      // Non-blocking
    }
    return record;
  }

  public async deleteContentItem(tenantId: string, itemId: string): Promise<boolean> {
    const cleanTenant = sanitizeText(tenantId, 128) || 'sri-harivansh';
    const cleanId = sanitizeText(itemId, 128);
    try {
      await deleteDoc(doc(db, 'tenants', cleanTenant, 'content_items', cleanId));
    } catch {
      // Non-blocking
    }
    return true;
  }

  public async getTableOccupancy(tenantId: string): Promise<Array<Record<string, any>>> {
    await this.initialize();
    const cleanTenant = sanitizeText(tenantId, 128) || 'sri-harivansh';
    const cachedMap = memoryTableOccupancyCache.get(cleanTenant) || new Map<string, Record<string, any>>();
    const merged = new Map<string, Record<string, any>>(cachedMap);
    try {
      const snap = await getDocs(collection(db, 'tenants', cleanTenant, 'table_occupancy'));
      snap.forEach((d) => {
        merged.set(d.id, { id: d.id, ...d.data() });
      });
    } catch {
      // Fallback to in-memory cache
    }
    memoryTableOccupancyCache.set(cleanTenant, merged);
    return Array.from(merged.values());
  }

  public async upsertTableOccupancy(tenantId: string, payload: Record<string, any>): Promise<Record<string, any>> {
    await this.initialize();
    const cleanTenant = sanitizeText(tenantId, 128) || 'sri-harivansh';
    const tableNum = sanitizeText(String(payload.tableNumber || '01'), 40) || '01';
    const floorId = sanitizeText(payload.floorId, 80) || 'main-hall';
    const id = sanitizeText(payload.id, 128) || `${floorId.replace(/[^a-zA-Z0-9_-]/g, '_')}__${tableNum.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    const now = new Date().toISOString();
    const allowedStatuses = ['empty', 'seated', 'awaiting_bill', 'inactive', 'closed'];
    const rawStatus = String(payload.status || '').trim();
    const status = allowedStatuses.includes(rawStatus)
      ? rawStatus
      : payload.isActive === false
      ? 'closed'
      : 'empty';
    const resolvedIsActive =
      status === 'inactive' || status === 'closed'
        ? false
        : typeof payload.isActive === 'boolean'
        ? payload.isActive
        : true;

    const record: Record<string, any> = {
      id,
      tenantId: cleanTenant,
      tableNumber: tableNum,
      floorId,
      floorName: sanitizeText(payload.floorName, 100) || 'Main Dining Hall',
      status,
      isActive: resolvedIsActive,
      guestCount: status === 'empty' || !resolvedIsActive ? 0 : Number(payload.guestCount) || 0,
      guestName: sanitizeText(payload.guestName, 120) || '',
      billAmount: status === 'empty' ? 0 : Number(payload.billAmount) || 0,
      notes: sanitizeText(payload.notes, 300) || '',
      updatedAt: now,
      updatedBy: sanitizeText(payload.updatedBy, 120) || 'Admin Dashboard'
    };
    if (status === 'seated' && payload.seatedAt) {
      record.seatedAt = sanitizeText(payload.seatedAt, 64);
    } else if (status === 'seated') {
      record.seatedAt = now;
    }
    if (status === 'awaiting_bill') {
      record.billRequestedAt = sanitizeText(payload.billRequestedAt, 64) || now;
    }

    const tenantMap = memoryTableOccupancyCache.get(cleanTenant) || new Map<string, Record<string, any>>();
    tenantMap.set(id, record);
    memoryTableOccupancyCache.set(cleanTenant, tenantMap);

    try {
      await setDoc(doc(db, 'tenants', cleanTenant, 'table_occupancy', id), record, { merge: true });
    } catch {
      // Non-blocking fallback
    }
    return record;
  }

  public async getSitemapConfig(): Promise<{
    includeTenants: boolean;
    customPaths: Array<{ path: string; changefreq: string; priority: string; label?: string }>;
    updatedAt: string;
  }> {
    await this.initialize();
    try {
      const snap = await getDoc(doc(db, 'platform_settings', 'seo_sitemap'));
      if (snap.exists()) {
        const d = snap.data() as any;
        return {
          includeTenants: d.includeTenants !== false,
          customPaths: Array.isArray(d.customPaths) ? d.customPaths : [],
          updatedAt: d.updatedAt || new Date().toISOString()
        };
      }
    } catch {
      // Fallback
    }
    return {
      includeTenants: true,
      customPaths: [],
      updatedAt: new Date().toISOString()
    };
  }

  public async updateSitemapConfig(config: {
    includeTenants?: boolean;
    customPaths?: Array<{ path: string; changefreq?: string; priority?: string; label?: string }>;
  }): Promise<{
    includeTenants: boolean;
    customPaths: Array<{ path: string; changefreq: string; priority: string; label?: string }>;
    updatedAt: string;
  }> {
    const now = new Date().toISOString();
    const cleanedPaths = (Array.isArray(config.customPaths) ? config.customPaths : [])
      .slice(0, 100)
      .map(p => ({
        path: (sanitizeText(p.path, 200) || '/').startsWith('/') ? sanitizeText(p.path, 200) : `/${sanitizeText(p.path, 199)}`,
        changefreq: ['daily', 'weekly', 'monthly', 'yearly'].includes(String(p.changefreq)) ? String(p.changefreq) : 'weekly',
        priority: /^(0\.\d{1,2}|1\.0)$/.test(String(p.priority)) ? String(p.priority) : '0.8',
        label: sanitizeText(p.label, 80) || ''
      }));

    const next = {
      includeTenants: config.includeTenants !== false,
      customPaths: cleanedPaths,
      updatedAt: now
    };

    try {
      await setDoc(doc(db, 'platform_settings', 'seo_sitemap'), {
        ...next,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }
    return next;
  }

  // =========================================================================
  // SAAS PLAN FEATURES, PAID ADD-ONS & PER-TENANT ENTITLEMENT GOVERNANCE
  // =========================================================================

  private async persistEntitlementsCatalog(): Promise<void> {
    memoryEntitlementsCatalog.updatedAt = new Date().toISOString();
    try {
      await setDoc(
        doc(db, 'platform_settings', 'entitlements_catalog'),
        {
          plans: memoryEntitlementsCatalog.plans,
          addons: memoryEntitlementsCatalog.addons,
          updatedAt: memoryEntitlementsCatalog.updatedAt,
          _serverTimestamp: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Non-blocking offline cache fallback
    }
  }

  public async getEntitlementsCatalog(): Promise<PlatformEntitlementsCatalog> {
    await this.initialize();
    return JSON.parse(JSON.stringify(memoryEntitlementsCatalog));
  }

  private async resyncTenantsForPlan(planId?: SaaSPlanId): Promise<number> {
    const allTenants = await this.getTenants();
    let updatedCount = 0;

    for (const tenant of allTenants) {
      if (planId && normalizePlanId(tenant.plan) !== planId) {
        continue;
      }
      const resolved = resolveEffectiveEntitlements(tenant, memoryEntitlementsCatalog);
      const nextEntitlements = toBooleanEntitlements(resolved);
      const billing = calculateTenantBillingSummary(tenant, memoryEntitlementsCatalog);

      await this.updateTenant(
        tenant.id,
        {
          featureEntitlements: nextEntitlements,
          planAmount: billing.totalAmount,
        },
        { isSuperAdmin: true }
      );
      updatedCount += 1;
    }

    return updatedCount;
  }

  public async updatePlanConfig(
    planIdRaw: string,
    updates: {
      name?: string;
      subtitle?: string;
      monthlyPrice?: number;
      annualPrice?: number;
      tableLimit?: number;
      dishLimit?: number | null;
      includedFeatures?: Partial<Record<FeatureKey, boolean>>;
      syncExistingTenants?: boolean;
    }
  ): Promise<{ catalog: PlatformEntitlementsCatalog; syncedTenants: number }> {
    await this.initialize();
    const planId = normalizePlanId(planIdRaw);
    const currentPlan: PlanTierConfig = memoryEntitlementsCatalog.plans[planId];

    const nextIncluded = { ...currentPlan.includedFeatures };
    if (updates.includedFeatures) {
      for (const key of ALL_FEATURE_KEYS) {
        if (typeof updates.includedFeatures[key] === 'boolean') {
          nextIncluded[key] = Boolean(updates.includedFeatures[key]);
        }
      }
    }

    memoryEntitlementsCatalog.plans[planId] = {
      ...currentPlan,
      ...(updates.name ? { name: sanitizeText(updates.name, 100) } : {}),
      ...(updates.subtitle !== undefined ? { subtitle: sanitizeText(updates.subtitle, 240) } : {}),
      ...(typeof updates.monthlyPrice === 'number' ? { monthlyPrice: Math.max(0, Number(updates.monthlyPrice)) } : {}),
      ...(typeof updates.annualPrice === 'number' ? { annualPrice: Math.max(0, Number(updates.annualPrice)) } : {}),
      ...(typeof updates.tableLimit === 'number' ? { tableLimit: Math.max(1, Math.min(1000, Math.round(updates.tableLimit))) } : {}),
      ...(updates.dishLimit === null || typeof updates.dishLimit === 'number'
        ? { dishLimit: updates.dishLimit === null ? null : Math.max(1, Math.min(5000, Math.round(updates.dishLimit))) }
        : {}),
      includedFeatures: nextIncluded,
      updatedAt: new Date().toISOString(),
    };

    await this.persistEntitlementsCatalog();

    let syncedTenants = 0;
    if (updates.syncExistingTenants !== false) {
      syncedTenants = await this.resyncTenantsForPlan(planId);
    }

    return {
      catalog: await this.getEntitlementsCatalog(),
      syncedTenants,
    };
  }

  public async upsertAddonConfig(payload: {
    id?: string;
    featureKey: FeatureKey;
    name?: string;
    description?: string;
    amount: number;
    billingType: 'monthly' | 'one_time' | 'per_table';
    isActive?: boolean;
  }): Promise<{ addon: AddonFeatureConfig; catalog: PlatformEntitlementsCatalog }> {
    await this.initialize();
    const now = new Date().toISOString();
    const cleanId =
      sanitizeText(payload.id, 64) ||
      `addon-${payload.featureKey}-${Date.now().toString(36)}`;

    const cleanAmount = Math.max(0, Number(payload.amount) || 0);
    const addon: AddonFeatureConfig = {
      id: cleanId,
      featureKey: payload.featureKey,
      name: sanitizeText(payload.name, 120) || 'Custom Paid Add-on',
      description: sanitizeText(payload.description || '', 360),
      amount: cleanAmount,
      billingType: ['monthly', 'one_time', 'per_table'].includes(payload.billingType)
        ? payload.billingType
        : 'monthly',
      isActive: payload.isActive !== false,
      updatedAt: now,
    };

    const existingIdx = memoryEntitlementsCatalog.addons.findIndex((a) => a.id === cleanId);
    if (existingIdx >= 0) {
      memoryEntitlementsCatalog.addons[existingIdx] = addon;
    } else {
      memoryEntitlementsCatalog.addons.push(addon);
    }

    await this.persistEntitlementsCatalog();
    await this.resyncTenantsForPlan();

    return {
      addon,
      catalog: await this.getEntitlementsCatalog(),
    };
  }

  public async deleteAddonConfig(addonId: string): Promise<{ deleted: boolean; catalog: PlatformEntitlementsCatalog }> {
    await this.initialize();
    const cleanId = sanitizeText(addonId, 64);
    const beforeCount = memoryEntitlementsCatalog.addons.length;
    memoryEntitlementsCatalog.addons = memoryEntitlementsCatalog.addons.filter((a) => a.id !== cleanId);
    const deleted = memoryEntitlementsCatalog.addons.length < beforeCount;

    if (deleted) {
      await this.persistEntitlementsCatalog();
      // Remove deleted addon from any tenants holding it and resync
      const allTenants = await this.getTenants();
      for (const tenant of allTenants) {
        if (Array.isArray(tenant.purchasedAddonIds) && tenant.purchasedAddonIds.includes(cleanId)) {
          const nextPurchased = tenant.purchasedAddonIds.filter((id) => id !== cleanId);
          const nextOverrides = { ...(tenant.addonPriceOverrides || {}) };
          delete nextOverrides[cleanId];
          await this.assignTenantEntitlements(tenant.id, {
            purchasedAddonIds: nextPurchased,
            addonPriceOverrides: nextOverrides,
          });
        }
      }
    }

    return {
      deleted,
      catalog: await this.getEntitlementsCatalog(),
    };
  }

  public async assignTenantEntitlements(
    tenantId: string,
    payload: {
      plan?: SaaSPlanId;
      billingCycle?: 'monthly' | 'annual';
      paymentStatus?: 'paid' | 'unpaid' | 'trial' | 'comped';
      tableCount?: number;
      concurrentUsersLimit?: number;
      capacityAddonAmount?: number;
      purchasedAddonIds?: string[];
      addonPriceOverrides?: Record<string, number>;
      featureOverrides?: Record<string, boolean | null>;
    }
  ): Promise<{
    tenant: PersistentTenant;
    resolvedFeatures: Record<string, any>;
    billingSummary: ReturnType<typeof calculateTenantBillingSummary>;
  } | null> {
    await this.initialize();
    const existing = await this.getTenantById(tenantId);
    if (!existing) return null;

    const nextPlan = payload.plan ? normalizePlanId(payload.plan) : normalizePlanId(existing.plan);
    const nextCycle = payload.billingCycle || existing.billingCycle || 'monthly';
    const nextTableCount =
      typeof payload.tableCount === 'number'
        ? Math.min(500, Math.max(1, Math.round(payload.tableCount)))
        : existing.tableCount;

    const planCfg = memoryEntitlementsCatalog.plans[nextPlan] || DEFAULT_ENTITLEMENTS_CATALOG.plans[nextPlan];
    const nextConcurrentUsers =
      typeof payload.concurrentUsersLimit === 'number' && Number.isFinite(payload.concurrentUsersLimit)
        ? Math.min(2000, Math.max(1, Math.round(payload.concurrentUsersLimit)))
        : (existing.concurrentUsersLimit ?? planCfg.concurrentUsersIncluded ?? 250);
    const capacitySpec = calculateRestaurantCapacitySpec(nextConcurrentUsers, nextPlan, nextCycle);
    const nextCapacityAddonAmount =
      typeof payload.capacityAddonAmount === 'number' && Number.isFinite(payload.capacityAddonAmount) && payload.capacityAddonAmount >= 0
        ? Math.round(payload.capacityAddonAmount)
        : capacitySpec.capacityAddonInr;

    const validAddonIdSet = new Set(memoryEntitlementsCatalog.addons.map((a) => a.id));
    const nextPurchasedAddons = Array.isArray(payload.purchasedAddonIds)
      ? Array.from(new Set(payload.purchasedAddonIds.filter((id) => validAddonIdSet.has(id))))
      : existing.purchasedAddonIds || [];

    const nextAddonPriceOverrides: Record<string, number> = payload.addonPriceOverrides
      ? {}
      : { ...(existing.addonPriceOverrides || {}) };
    if (payload.addonPriceOverrides) {
      for (const [addonId, amt] of Object.entries(payload.addonPriceOverrides)) {
        if (validAddonIdSet.has(addonId) && typeof amt === 'number' && Number.isFinite(amt) && amt >= 0) {
          nextAddonPriceOverrides[addonId] = amt;
        }
      }
    }
    const purchasedLookup = new Set(nextPurchasedAddons);
    for (const addonId of Object.keys(nextAddonPriceOverrides)) {
      if (!purchasedLookup.has(addonId)) {
        delete nextAddonPriceOverrides[addonId];
      }
    }

    const nextFeatureOverrides: Partial<Record<FeatureKey, boolean>> = {
      ...(existing.featureOverrides || {}),
    };
    if (payload.featureOverrides) {
      for (const key of ALL_FEATURE_KEYS) {
        const val = payload.featureOverrides[key];
        if (val === null) {
          delete nextFeatureOverrides[key];
        } else if (typeof val === 'boolean') {
          nextFeatureOverrides[key] = val;
        }
      }
    }

    const draftTenant: PersistentTenant = {
      ...existing,
      plan: nextPlan,
      billingCycle: nextCycle,
      tableCount: nextTableCount,
      concurrentUsersLimit: capacitySpec.concurrentUsers,
      capacityAddonAmount: nextCapacityAddonAmount,
      purchasedAddonIds: nextPurchasedAddons,
      addonPriceOverrides: nextAddonPriceOverrides,
      featureOverrides: nextFeatureOverrides,
    };

    const resolvedFeatures = resolveEffectiveEntitlements(draftTenant, memoryEntitlementsCatalog);
    const booleanEntitlements = toBooleanEntitlements(resolvedFeatures);
    const billingSummary = calculateTenantBillingSummary(draftTenant, memoryEntitlementsCatalog);

    const updated = await this.updateTenant(
      existing.id,
      {
        plan: nextPlan,
        billingCycle: nextCycle,
        tableCount: nextTableCount,
        concurrentUsersLimit: capacitySpec.concurrentUsers,
        capacityProfileId: capacitySpec.profileId,
        allocatedRpmQuota: capacitySpec.tokenBucketRpmLimit,
        capacityAddonAmount: nextCapacityAddonAmount,
        ...(payload.paymentStatus ? { paymentStatus: payload.paymentStatus } : {}),
        purchasedAddonIds: nextPurchasedAddons,
        addonPriceOverrides: nextAddonPriceOverrides,
        featureOverrides: nextFeatureOverrides,
        featureEntitlements: booleanEntitlements,
        planAmount: billingSummary.totalAmount,
      },
      { isSuperAdmin: true }
    );

    if (!updated) return null;

    return {
      tenant: updated,
      resolvedFeatures,
      billingSummary,
    };
  }

  public async getTenantEffectiveEntitlements(tenantId: string) {
    await this.initialize();
    const tenant = await this.getTenantById(tenantId);
    if (!tenant) return null;

    const resolvedFeatures = resolveEffectiveEntitlements(tenant, memoryEntitlementsCatalog);
    const booleanEntitlements = toBooleanEntitlements(resolvedFeatures);
    const billingSummary = calculateTenantBillingSummary(tenant, memoryEntitlementsCatalog);

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      plan: normalizePlanId(tenant.plan),
      purchasedAddonIds: tenant.purchasedAddonIds || [],
      addonPriceOverrides: tenant.addonPriceOverrides || {},
      featureOverrides: tenant.featureOverrides || {},
      featureEntitlements: booleanEntitlements,
      resolvedFeatures,
      billingSummary,
    };
  }

  // =========================================================================
  // SAAS V2: PAYMENT CAPTURE, GUEST LOYALTY CRM & PARTNER SUPPORT QUEUE
  // =========================================================================

  public async captureV2Payment(payload: {
    tenantId: string;
    orderId: string;
    gateway: 'razorpay' | 'stripe' | 'upi';
    amount: number;
    currency: 'INR' | 'USD' | 'EUR' | 'GBP';
    customerName?: string;
    customerPhone?: string;
    loyaltyDiscountApplied?: number;
    upiTransactionRef?: string;
  }): Promise<PersistentPaymentCapture> {
    await this.initialize();
    const tenant = await this.getTenantById(payload.tenantId);
    if (!tenant) {
      throw new Error('Restaurant tenant not found');
    }
    if (tenant.status === 'suspended') {
      throw new Error('Restaurant tenant is suspended and not accepting payments.');
    }

    const now = new Date().toISOString();
    const transactionId = `PAY-${payload.gateway.toUpperCase()}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const record: PersistentPaymentCapture = {
      transactionId,
      tenantId: payload.tenantId,
      orderId: payload.orderId,
      gateway: payload.gateway,
      amount: Number(Number(payload.amount).toFixed(2)),
      currency: payload.currency,
      ...(payload.customerName ? { customerName: sanitizeText(payload.customerName, 120) } : {}),
      ...(payload.customerPhone ? { customerPhone: sanitizeText(payload.customerPhone, 32) } : {}),
      ...(payload.loyaltyDiscountApplied !== undefined ? { loyaltyDiscountApplied: Number(payload.loyaltyDiscountApplied) } : {}),
      ...(payload.upiTransactionRef ? { upiTransactionRef: sanitizeText(payload.upiTransactionRef, 80) } : {}),
      status: 'captured',
      capturedAt: now
    };

    memoryPaymentCapturesCache.set(transactionId, record);

    try {
      await setDoc(doc(db, 'tenants', payload.tenantId, 'payment_captures', transactionId), {
        ...record,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    return record;
  }

  public async getLoyaltyMembers(tenantId: string): Promise<PersistentLoyaltyMember[]> {
    await this.initialize();
    const tenantMap = memoryLoyaltyMembersCache.get(tenantId) || new Map<string, PersistentLoyaltyMember>();
    try {
      const snap = await getDocs(query(collection(db, 'tenants', tenantId, 'loyalty_members'), limit(200)));
      snap.forEach(d => {
        const rec = d.data() as PersistentLoyaltyMember;
        if (rec?.id) {
          tenantMap.set(rec.id, rec);
        }
      });
      memoryLoyaltyMembersCache.set(tenantId, tenantMap);
    } catch {
      // Fallback to memory cache
    }
    return Array.from(tenantMap.values()).sort(
      (a, b) => (b.pointsBalance || 0) - (a.pointsBalance || 0)
    );
  }

  public async upsertLoyaltyMember(
    tenantId: string,
    payload: Partial<PersistentLoyaltyMember> & { phone: string }
  ): Promise<PersistentLoyaltyMember> {
    await this.initialize();
    const normalizedPhone = payload.phone.replace(/[^0-9+]/g, '');
    const docId = payload.id || `lm-${normalizedPhone.replace(/\+/g, '') || Date.now()}`;
    const tenantMap = memoryLoyaltyMembersCache.get(tenantId) || new Map<string, PersistentLoyaltyMember>();
    const existing = tenantMap.get(docId);
    const now = new Date().toISOString();

    const record: PersistentLoyaltyMember = {
      id: docId,
      tenantId,
      phone: sanitizeText(payload.phone, 32),
      name: sanitizeText(payload.name || existing?.name || 'Guest', 120),
      ...(payload.email || existing?.email ? { email: sanitizeText(payload.email || existing?.email || '', 160) } : {}),
      pointsBalance: Math.max(0, Math.round(payload.pointsBalance ?? existing?.pointsBalance ?? 0)),
      lifetimeEarned: Math.max(0, Math.round(payload.lifetimeEarned ?? existing?.lifetimeEarned ?? 0)),
      lifetimeRedeemed: Math.max(0, Math.round(payload.lifetimeRedeemed ?? existing?.lifetimeRedeemed ?? 0)),
      visitCount: Math.max(1, Math.round(payload.visitCount ?? existing?.visitCount ?? 1)),
      totalSpent: Math.max(0, Number((payload.totalSpent ?? existing?.totalSpent ?? 0).toFixed(2))),
      tier: payload.tier || existing?.tier || 'Bronze',
      lastVisitAt: payload.lastVisitAt || now,
      updatedAt: now
    };

    tenantMap.set(docId, record);
    memoryLoyaltyMembersCache.set(tenantId, tenantMap);

    try {
      await setDoc(doc(db, 'tenants', tenantId, 'loyalty_members', docId), {
        ...record,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    return record;
  }

  public async getSupportTickets(tenantId?: string): Promise<PersistentSupportTicket[]> {
    await this.initialize();
    try {
      const col = collection(db, 'support_tickets');
      const q = tenantId
        ? query(col, where('tenantId', '==', tenantId), limit(150))
        : query(col, limit(150));
      const snap = await getDocs(q);
      snap.forEach(d => {
        const rec = d.data() as PersistentSupportTicket;
        if (rec?.id) memorySupportTicketsCache.set(rec.id, rec);
      });
    } catch {
      // Fallback to memory cache
    }
    return Array.from(memorySupportTicketsCache.values())
      .filter(t => !tenantId || t.tenantId === tenantId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public async createSupportTicket(payload: {
    tenantId: string;
    tenantName: string;
    ownerEmail: string;
    subject: string;
    category: PersistentSupportTicket['category'];
    priority: PersistentSupportTicket['priority'];
    message: string;
  }): Promise<PersistentSupportTicket> {
    await this.initialize();
    const id = `SUP-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();
    const ticket: PersistentSupportTicket = {
      id,
      tenantId: payload.tenantId,
      tenantName: sanitizeText(payload.tenantName, 120),
      ownerEmail: sanitizeText(payload.ownerEmail, 160),
      subject: sanitizeText(payload.subject, 180),
      category: payload.category,
      priority: payload.priority,
      status: 'open',
      message: sanitizeText(payload.message, 2000),
      createdAt: now,
      updatedAt: now
    };
    memorySupportTicketsCache.set(id, ticket);

    try {
      await setDoc(doc(db, 'support_tickets', id), {
        ...ticket,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    return ticket;
  }

  public async updateSupportTicket(
    id: string,
    patch: {
      status?: PersistentSupportTicket['status'];
      priority?: PersistentSupportTicket['priority'];
      resolutionNote?: string;
    }
  ): Promise<PersistentSupportTicket | null> {
    await this.initialize();
    let existing = memorySupportTicketsCache.get(id);
    if (!existing) {
      try {
        const snap = await getDoc(doc(db, 'support_tickets', id));
        if (snap.exists()) existing = snap.data() as PersistentSupportTicket;
      } catch {
        // ignore
      }
    }
    if (!existing) return null;

    const updated: PersistentSupportTicket = {
      ...existing,
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.priority ? { priority: patch.priority } : {}),
      ...(patch.resolutionNote !== undefined ? { resolutionNote: sanitizeText(patch.resolutionNote, 1000) } : {}),
      updatedAt: new Date().toISOString()
    };
    memorySupportTicketsCache.set(id, updated);

    try {
      await setDoc(doc(db, 'support_tickets', id), {
        ...updated,
        _serverTimestamp: serverTimestamp()
      }, { merge: true });
    } catch {
      // Non-blocking
    }

    return updated;
  }
}

export const firestoreDatabaseService = new FirestoreDatabaseService();
