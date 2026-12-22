import { 
  BackendUser, 
  BackendTestCredential, 
  BackendTenant, 
  BackendOrder, 
  BackendAuditLog 
} from './types';
import { TEST_CREDENTIALS } from '../../src/data/testCredentials';

class BackendDatabase {
  private users: Map<string, BackendUser> = new Map();
  private credentials: Map<string, BackendTestCredential> = new Map();
  private tenants: Map<string, BackendTenant> = new Map();
  private orders: Map<string, BackendOrder> = new Map();
  private auditLogs: BackendAuditLog[] = [];

  constructor() {
    this.seedDatabase();
  }

  private seedDatabase() {
    // 1. Seed Default Test Credentials
    TEST_CREDENTIALS.forEach((cred) => {
      const backendCred: BackendTestCredential = {
        ...cred,
        role: cred.role as any,
        status: 'active',
        authType: cred.email?.includes('gmail') ? 'both' : 'without_gmail',
        isCustom: false,
        createdAt: '2026-06-01T00:00:00.000Z'
      };
      this.credentials.set(backendCred.id, backendCred);

      // Create matching user in user store
      const user: BackendUser = {
        uid: `user-${cred.id}`,
        email: cred.email.toLowerCase(),
        password: cred.password,
        pin: cred.pin,
        name: cred.name,
        role: cred.role as any,
        tenantId: cred.tenantId || 'sri-harivansh',
        isSuperAdmin: (cred.role as string) === 'super-admin' || (cred.role as string) === 'super_admin',
        isVerified: true,
        memberId: cred.memberId,
        status: 'active',
        createdAt: '2026-06-01T00:00:00.000Z'
      };
      this.users.set(user.uid, user);
    });

    // 2. Seed Default Tenants
    const defaultTenants: BackendTenant[] = [
      {
        id: 'sri-harivansh',
        slug: 'sri-harivansh',
        name: 'Sri Harivansh Kitchens',
        tagline: 'Sattvic Food. Pure Soul.',
        status: 'active',
        plan: 'pro',
        ownerName: 'Acharya Sri Harivansh Das',
        ownerEmail: 'owner.sriharivansh@gmail.com',
        phone: '+91 98765 43210',
        tableCount: 24,
        createdAt: '2026-01-15T10:00:00.000Z',
        categories: [
          { id: 'main-course', name: 'Main Course & Royal Thalis', description: 'Slow-simmered regional curries and thalis.' },
          { id: 'breakfast', name: 'Morning Breakfast & Tiffins', description: 'Freshly steamed fermented lentil cakes and crepes.' },
          { id: 'snacks-starters', name: 'Snacks & Starters', description: 'Crisp savouries and soothing warm digestive broths.' },
          { id: 'sweets', name: 'Artisan Sweets & Desserts', description: 'Sacred temple offerings and date-palm confections.' },
          { id: 'beverages', name: 'Divine Beverages & Elixirs', description: 'Digestive herb-infused coolers and saffron milk.' }
        ],
        dishes: [
          {
            id: 'shk-1',
            name: 'Royal Rajasthani Baati Thali',
            hindiName: 'राजसी दाल बाटी चूरमा थाली',
            category: 'main-course',
            price: 499,
            inStock: true,
            dietary: 'Sattvic · Pure Desi Ghee',
            isSignature: true,
            spiciness: 1,
            description: 'Five wood-fired wheat baatis soaked in Gir cow ghee, Panchmel dal, garlic-free gatte ki sabzi, and churma.'
          },
          {
            id: 'shk-2',
            name: 'Kathiyawadi Undhiyu & Bajra Rotla',
            hindiName: 'काठियावाड़ी उंधियू एवं बाजरा रोटला',
            category: 'main-course',
            price: 380,
            inStock: true,
            dietary: 'Sattvic · Clay Pot Cooked',
            isSignature: true,
            spiciness: 2,
            description: 'Winter roots and methi muthiya slow cooked in earthen pots with cold-pressed sesame oil.'
          },
          {
            id: 'shk-3',
            name: 'Kesar Pista Basundi with Malpua',
            hindiName: 'केसर पिस्ता बासुंदी एवं मालपुआ',
            category: 'sweets',
            price: 190,
            inStock: true,
            dietary: 'Strict Jain · A2 Gir Cow Milk',
            isSignature: false,
            spiciness: 0,
            description: 'Thickened saffron milk slow reduced for 4 hours with Rabdi topped on crisp fennel-infused malpua.'
          }
        ]
      },
      {
        id: 'royal-biryani',
        slug: 'royal-biryani',
        name: 'The Royal Biryani & Kebab Darbar',
        tagline: 'Authentic Charcoal Tandoor & Royal Dum Biryanis',
        status: 'active',
        plan: 'enterprise',
        ownerName: 'Ustad Farooq Qureshi',
        ownerEmail: 'contact@royalbiryani.in',
        phone: '+91 91234 56780',
        tableCount: 36,
        createdAt: '2026-02-01T08:30:00.000Z',
        categories: [
          { id: 'biryani', name: 'Dum Biryanis', description: 'Aromatic basmati rice cooked on slow charcoal dum.' }
        ],
        dishes: [
          {
            id: 'rb-1',
            name: 'Hyderabadi Shahi Dum Biryani',
            category: 'biryani',
            price: 440,
            inStock: true,
            dietary: 'Signature Halal Meat',
            isSignature: true,
            spiciness: 3,
            description: 'Aged long-grain basmati with marinated meat cooked under sealed clay pot.'
          }
        ]
      },
      {
        id: 'nirvana-vegan',
        slug: 'nirvana-vegan',
        name: 'Nirvana Organic Vegan Kitchen',
        tagline: 'Farm-to-Table Plant Cuisine & Cold-Pressed Juices',
        status: 'active',
        plan: 'starter',
        ownerName: 'Aarav Patel',
        ownerEmail: 'chef@nirvanavegan.org',
        phone: '+91 98765 11223',
        tableCount: 16,
        createdAt: '2026-03-10T11:00:00.000Z',
        categories: [
          { id: 'bowls', name: 'Superfood Bowls', description: 'Organic farm-fresh produce and artisanal dressings.' }
        ],
        dishes: [
          {
            id: 'nv-1',
            name: 'Avocado Quinoa Green Goddess Bowl',
            category: 'bowls',
            price: 360,
            inStock: true,
            dietary: '100% Plant Vegan · Gluten Free',
            isSignature: true,
            spiciness: 0,
            description: 'Organic Hass avocado, sprouted tri-color quinoa, baby spinach, and tahini-lemon dressing.'
          }
        ]
      }
    ];

    defaultTenants.forEach(t => this.tenants.set(t.id, t));

    // 3. Seed Initial Audit Logs
    this.auditLogs.push(
      {
        id: `audit-init-1`,
        timestamp: new Date().toISOString(),
        tenantId: 'platform',
        tenantName: 'Platform Central',
        actorName: 'System Supervisor',
        actorRole: 'system',
        actionType: 'security_policy_change',
        actionTitle: 'Platform Engine Initialized',
        targetEntity: 'SYSTEM',
        severity: 'info',
        summary: 'Multi-Tenant QR Digital Menu Platform initialized with 3 operational tenants.'
      }
    );
  }

  // --- User Operations ---
  public getUsers(): BackendUser[] {
    return Array.from(this.users.values());
  }

  public findUserByEmailOrMemberId(identifier: string): BackendUser | undefined {
    const clean = identifier.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === clean || (user.memberId && user.memberId.toLowerCase() === clean)) {
        return user;
      }
    }
    return undefined;
  }

  public createUser(user: BackendUser): BackendUser {
    this.users.set(user.uid, user);
    return user;
  }

  // --- Credentials Operations ---
  public getCredentials(): BackendTestCredential[] {
    return Array.from(this.credentials.values());
  }

  public findCredential(identifier: string): BackendTestCredential | undefined {
    const clean = identifier.trim().toLowerCase();
    for (const cred of this.credentials.values()) {
      if (
        cred.id === identifier.trim() ||
        cred.email.toLowerCase() === clean ||
        cred.memberId.toLowerCase() === clean
      ) {
        return cred;
      }
    }
    return undefined;
  }

  public addCredential(cred: BackendTestCredential): BackendTestCredential {
    this.credentials.set(cred.id, cred);
    return cred;
  }

  public updateCredentialStatus(id: string, status: 'active' | 'deactivated'): BackendTestCredential | null {
    const cred = this.findCredential(id);
    if (!cred) return null;
    cred.status = status;
    this.credentials.set(cred.id, cred);
    return cred;
  }

  public deleteCredential(id: string): boolean {
    const cred = this.findCredential(id);
    if (!cred) return false;
    return this.credentials.delete(cred.id);
  }

  // --- Tenant Operations ---
  public getTenants(): BackendTenant[] {
    return Array.from(this.tenants.values());
  }

  public findTenant(idOrSlug: string): BackendTenant | undefined {
    const clean = idOrSlug.trim().toLowerCase();
    for (const t of this.tenants.values()) {
      if (t.id.toLowerCase() === clean || t.slug.toLowerCase() === clean) {
        return t;
      }
    }
    return undefined;
  }

  public createTenant(tenant: BackendTenant): BackendTenant {
    this.tenants.set(tenant.id, tenant);
    return tenant;
  }

  public updateTenantStatus(id: string, status: 'active' | 'suspended' | 'provisioning'): BackendTenant | null {
    const t = this.findTenant(id);
    if (!t) return null;
    t.status = status;
    t.updatedAt = new Date().toISOString();
    this.tenants.set(t.id, t);
    return t;
  }

  // --- Menu & 86 Dish Operations ---
  public toggleDishStock(tenantId: string, dishId: string, inStock: boolean): boolean {
    const tenant = this.findTenant(tenantId);
    if (!tenant) return false;
    const dish = tenant.dishes.find(d => d.id === dishId);
    if (!dish) return false;
    dish.inStock = inStock;
    tenant.updatedAt = new Date().toISOString();
    return true;
  }

  // --- Order Operations ---
  public getOrders(tenantId?: string): BackendOrder[] {
    const all = Array.from(this.orders.values());
    if (tenantId && tenantId !== 'all') {
      return all.filter(o => o.tenantId === tenantId);
    }
    return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createOrder(order: BackendOrder): BackendOrder {
    this.orders.set(order.id, order);
    return order;
  }

  public updateOrderStatus(orderId: string, status: BackendOrder['status']): BackendOrder | null {
    const order = this.orders.get(orderId);
    if (!order) return null;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    this.orders.set(orderId, order);
    return order;
  }

  // --- Audit Logs Operations ---
  public getAuditLogs(tenantId?: string): BackendAuditLog[] {
    if (tenantId && tenantId !== 'all') {
      return this.auditLogs.filter(l => l.tenantId === tenantId);
    }
    return this.auditLogs;
  }

  public addAuditLog(entry: BackendAuditLog) {
    this.auditLogs.unshift(entry);
    if (this.auditLogs.length > 500) {
      this.auditLogs.pop();
    }
  }
}

// Global Singleton Store Instance
export const dbStore = new BackendDatabase();
