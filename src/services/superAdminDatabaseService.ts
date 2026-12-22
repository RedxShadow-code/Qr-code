import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getAuthHeaders } from '../utils/authHeaders';
import { OperationType, handleFirestoreError } from './firebaseSyncService';
import { TenantAccount } from '../data/tenantPresets';

export interface SitemapCustomPath {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: string;
  label?: string;
}

export interface PlatformSitemapConfig {
  includeTenants: boolean;
  customPaths: SitemapCustomPath[];
  updatedAt: string;
}

export interface CoreSitemapRoute {
  path: string;
  title: string;
  tier: 'public' | 'super_admin' | 'tenant_ops' | 'diner';
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: string;
  description: string;
  queryTab?: string;
}

export const CORE_PLATFORM_ROUTES: CoreSitemapRoute[] = [
  {
    path: '/',
    title: 'SaaS Product Landing & Platform Overview',
    tier: 'public',
    changefreq: 'weekly',
    priority: '1.0',
    description: 'Primary B2B SaaS marketing landing showcase, multi-tenant features & pricing.'
  },
  {
    path: '/platform',
    title: 'SaaS Platform Architecture Overview',
    tier: 'public',
    changefreq: 'weekly',
    priority: '0.95',
    description: 'Platform alias route for multi-tenant digital menu infrastructure.'
  },
  {
    path: '/home',
    title: 'Restaurant Guest Showcase Gateway',
    tier: 'public',
    changefreq: 'daily',
    priority: '0.95',
    description: 'Post-SaaS restaurant culinary showcase and welcome entry point.'
  },
  {
    path: '/menu',
    title: 'Interactive QR Digital Menu',
    tier: 'diner',
    changefreq: 'daily',
    priority: '0.95',
    description: 'Diner mobile menu with dietary filters (Sattvic, Vegan, Jain, GF) & cart.'
  },
  {
    path: '/demo',
    title: 'Live Interactive Table Demo',
    tier: 'public',
    changefreq: 'weekly',
    priority: '0.85',
    description: 'Self-serve table QR simulation for prospective restaurant owners.'
  },
  {
    path: '/office-box',
    title: 'Corporate Office Box Catering',
    tier: 'diner',
    changefreq: 'weekly',
    priority: '0.85',
    description: 'Scheduled corporate sattvic & multi-cuisine thali catering portal.'
  },
  {
    path: '/reserve',
    title: 'Table Reservation Portal',
    tier: 'diner',
    changefreq: 'weekly',
    priority: '0.8',
    description: 'Live table booking with floor preference, party size, and dietary requests.'
  },
  {
    path: '/orders',
    title: 'Order History, Recharts & CSV Accounting',
    tier: 'diner',
    changefreq: 'daily',
    priority: '0.75',
    description: 'Diner & manager order history with Recharts revenue analytics, repeat order, and CSV export.'
  },
  {
    path: '/heritage',
    title: 'Brand Heritage & Culinary Story',
    tier: 'public',
    changefreq: 'monthly',
    priority: '0.75',
    description: 'Restaurant origin, purity standards, and kitchen philosophy.'
  },
  {
    path: '/contact',
    title: 'Contact & Franchise Inquiries',
    tier: 'public',
    changefreq: 'monthly',
    priority: '0.75',
    description: 'Support contacts, branch coordinates, and direct messaging.'
  },
  {
    path: '/register-restaurant',
    title: 'Self-Serve Restaurant Onboarding Wizard',
    tier: 'public',
    changefreq: 'monthly',
    priority: '0.9',
    description: 'Instant tenant registration, slug creation, and starter menu seeding.'
  },
  {
    path: '/super-admin',
    title: 'Super Admin Master Control Plane',
    tier: 'super_admin',
    changefreq: 'weekly',
    priority: '0.6',
    description: 'Multi-tenant governance, RBAC credentials, sitemap, and backend DB console.'
  },
  {
    path: '/owner',
    title: 'Restaurant Owner Executive Dashboard',
    tier: 'tenant_ops',
    changefreq: 'weekly',
    priority: '0.6',
    description: 'Menu builder, brand website studio, custom domain & QR standee generator.'
  },
  {
    path: '/manager',
    title: 'Floor Manager & Live Table Occupancy',
    tier: 'tenant_ops',
    changefreq: 'daily',
    priority: '0.6',
    description: 'Real-time seated / awaiting bill / empty table floor plan and QR tools.'
  },
  {
    path: '/kitchen',
    title: 'Kitchen Display System (KDS)',
    tier: 'tenant_ops',
    changefreq: 'daily',
    priority: '0.6',
    description: 'Live preparation queue with SLA threshold priority alerts & TTS alerts.'
  },
  {
    path: '/dispatch',
    title: 'Floor Captain & Order Dispatch Terminal',
    tier: 'tenant_ops',
    changefreq: 'daily',
    priority: '0.6',
    description: 'Pass pickup queue and waiter call settlement console.'
  },
  {
    path: '/cashier',
    title: 'Front Desk Cashier & Billing POS',
    tier: 'tenant_ops',
    changefreq: 'daily',
    priority: '0.6',
    description: 'Walk-in billing settlement and daily receipt tracking.'
  },
  {
    path: '/feature-list',
    title: 'Platform Capabilities & Feature Matrix',
    tier: 'public',
    changefreq: 'weekly',
    priority: '0.7',
    description: 'SaaS P0/P1 release checklist and technical specifications.'
  },
  {
    path: '/manual',
    title: 'Operator Manual & Quickstart Guide',
    tier: 'public',
    changefreq: 'weekly',
    priority: '0.7',
    description: 'Step-by-step operations manual for owners, managers, and kitchen teams.'
  },
  {
    path: '/legal',
    title: 'Privacy Policy, Terms & Compliance',
    tier: 'public',
    changefreq: 'yearly',
    priority: '0.5',
    description: 'Legal terms, DPDP/GDPR data governance, and multi-tenant SLA.'
  }
];

function escapeXml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function buildDynamicSitemapXml(
  origin: string,
  tenants: TenantAccount[],
  config: PlatformSitemapConfig
): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [];
  const seen = new Set<string>();

  const pushUrl = (pathOrUrl: string, changefreq: string, priority: string) => {
    const loc = pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')
      ? pathOrUrl
      : `${cleanOrigin}${pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    urls.push({ loc, lastmod: today, changefreq, priority });
  };

  for (const r of CORE_PLATFORM_ROUTES) {
    if (r.tier === 'public' || r.tier === 'diner') {
      pushUrl(r.path, r.changefreq, r.priority);
    }
  }

  if (config.includeTenants) {
    for (const t of tenants) {
      if (t.status === 'active' && t.slug) {
        pushUrl(`/menu?tenant=${encodeURIComponent(t.slug)}`, 'daily', '0.85');
        if (t.customDomain && t.domainStatus === 'verified') {
          pushUrl(`https://${t.customDomain}/`, 'daily', '0.9');
        }
      }
    }
  }

  for (const cp of config.customPaths || []) {
    if (cp.path && cp.path.trim()) {
      pushUrl(cp.path.trim(), cp.changefreq || 'weekly', cp.priority || '0.8');
    }
  }

  const body = urls
    .map(
      u =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n${body}\n</urlset>\n`;
}

export function buildRobotsTxtPreview(origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Allow: /platform',
    'Allow: /home',
    'Allow: /menu',
    'Allow: /reserve',
    'Allow: /office-box',
    'Disallow: /super-admin',
    'Disallow: /owner',
    'Disallow: /manager',
    'Disallow: /kitchen',
    'Disallow: /dispatch',
    'Disallow: /cashier',
    'Disallow: /api/',
    '',
    `Sitemap: ${cleanOrigin}/sitemap.xml`,
    ''
  ].join('\n');
}

export interface AdminUserRecord {
  uid: string;
  email?: string;
  name?: string;
  role?: string;
  tenantId?: string;
  status?: string;
  [key: string]: unknown;
}

export interface AdminAccountRecord {
  uid: string;
  email: string;
  name?: string;
  isRoot?: boolean;
  [key: string]: unknown;
}

export interface AdminOrderRecord {
  id: string;
  tenantId?: string;
  tableNumber?: string | number;
  customerName?: string;
  totalAmount?: number;
  status: string;
  [key: string]: unknown;
}

export interface AdminReservationRecord {
  id: string;
  tenantId?: string;
  name: string;
  phone?: string;
  guests?: number;
  date?: string;
  time?: string;
  seatingArea?: string;
  status: string;
  [key: string]: unknown;
}

export interface AdminTableOccupancyRecord {
  id: string;
  tenantId?: string;
  tableNumber: string;
  status: string;
  guestCount?: number;
  billAmount?: number;
  updatedAt?: string;
  [key: string]: unknown;
}

export interface AdminStaffMemberRecord {
  memberId: string;
  name: string;
  role: string;
  email?: string;
  pin?: string;
  status?: string;
  [key: string]: unknown;
}

export interface AdminCategoryRecord {
  id: string;
  name?: string;
  [key: string]: unknown;
}

export interface AdminDishRecord {
  id: string;
  name?: string;
  category?: string;
  price?: number;
  isAvailable?: boolean;
  inStock?: boolean;
  [key: string]: unknown;
}

export interface AdminTenantMenuPayload {
  categories: AdminCategoryRecord[];
  dishes: AdminDishRecord[];
}

export interface AdminContentItemRecord {
  id: string;
  tenantId?: string;
  title: string;
  type: 'announcement' | 'article' | 'highlight' | 'faq' | string;
  content: string;
  status?: string;
  [key: string]: unknown;
}

export interface AdminEndpointProbeResult {
  status: number;
  ok: boolean;
  latencyMs: number;
  payload: unknown;
}

interface ApiJsonEnvelope<T> {
  success?: boolean;
  error?: string;
  data?: T;
}

async function fetchAdminJson<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...getAuthHeaders(),
      ...(init?.headers || {})
    }
  });
  const json = (await res.json().catch(() => ({}))) as ApiJsonEnvelope<unknown>;
  if (!res.ok || json.success === false) {
    throw new Error(json.error || `Request failed (${res.status}) for ${url}`);
  }
  return json as T;
}

export const superAdminDatabaseService = {
  // --- SITEMAP & SEO ---
  async getSitemapConfig(): Promise<PlatformSitemapConfig> {
    try {
      const json = await fetchAdminJson<{ data: PlatformSitemapConfig }>('/api/admin/sitemap-config');
      return json.data;
    } catch {
      const path = 'platform_settings/seo_sitemap';
      try {
        const snap = await getDoc(doc(db, 'platform_settings', 'seo_sitemap'));
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          return {
            includeTenants: d.includeTenants !== false,
            customPaths: Array.isArray(d.customPaths) ? (d.customPaths as SitemapCustomPath[]) : [],
            updatedAt: typeof d.updatedAt === 'string' ? d.updatedAt : new Date().toISOString()
          };
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('Missing or insufficient permissions')) {
          handleFirestoreError(err, OperationType.GET, path);
        }
      }
      return { includeTenants: true, customPaths: [], updatedAt: new Date().toISOString() };
    }
  },

  async saveSitemapConfig(config: Omit<PlatformSitemapConfig, 'updatedAt'>): Promise<PlatformSitemapConfig> {
    try {
      const json = await fetchAdminJson<{ data: PlatformSitemapConfig }>('/api/admin/sitemap-config', {
        method: 'PUT',
        body: JSON.stringify(config)
      });
      return json.data;
    } catch {
      const next: PlatformSitemapConfig = {
        includeTenants: config.includeTenants,
        customPaths: config.customPaths,
        updatedAt: new Date().toISOString()
      };
      const path = 'platform_settings/seo_sitemap';
      try {
        await setDoc(doc(db, 'platform_settings', 'seo_sitemap'), next, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
      return next;
    }
  },

  // --- USERS ---
  async listUsers(): Promise<AdminUserRecord[]> {
    const json = await fetchAdminJson<{ data: AdminUserRecord[] }>('/api/admin/users');
    return json.data || [];
  },

  async updateUser(uid: string, updates: Partial<AdminUserRecord>): Promise<AdminUserRecord> {
    const json = await fetchAdminJson<{ data: AdminUserRecord }>(`/api/admin/users/${encodeURIComponent(uid)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    return json.data;
  },

  // --- ADMINS ---
  async listAdmins(): Promise<AdminAccountRecord[]> {
    const json = await fetchAdminJson<{ data: AdminAccountRecord[] }>('/api/admin/admins');
    return json.data || [];
  },

  async grantAdmin(uid: string, email: string, name?: string): Promise<AdminAccountRecord> {
    const json = await fetchAdminJson<{ data: AdminAccountRecord }>('/api/admin/admins', {
      method: 'POST',
      body: JSON.stringify({ uid, email, name })
    });
    return json.data;
  },

  async revokeAdmin(uid: string): Promise<void> {
    await fetchAdminJson(`/api/admin/admins/${encodeURIComponent(uid)}`, { method: 'DELETE' });
  },

  // --- ORDERS ---
  async listOrders(tenantId?: string): Promise<AdminOrderRecord[]> {
    const qs = tenantId && tenantId !== 'all' ? `?tenantId=${encodeURIComponent(tenantId)}` : '';
    const json = await fetchAdminJson<{ data: AdminOrderRecord[] }>(`/api/admin/orders${qs}`);
    return json.data || [];
  },

  async updateOrderStatus(orderId: string, status: string): Promise<AdminOrderRecord> {
    const json = await fetchAdminJson<{ data: AdminOrderRecord }>(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return json.data;
  },

  // --- RESERVATIONS ---
  async listReservations(tenantId?: string): Promise<AdminReservationRecord[]> {
    const qs = tenantId && tenantId !== 'all' ? `?tenantId=${encodeURIComponent(tenantId)}` : '';
    const json = await fetchAdminJson<{ data: AdminReservationRecord[] }>(`/api/admin/reservations${qs}`);
    return json.data || [];
  },

  async createReservation(payload: Partial<AdminReservationRecord>): Promise<AdminReservationRecord> {
    const json = await fetchAdminJson<{ data: AdminReservationRecord }>('/api/admin/reservations', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return json.data;
  },

  async updateReservationStatus(id: string, status: string, tenantId?: string): Promise<AdminReservationRecord> {
    const json = await fetchAdminJson<{ data: AdminReservationRecord }>(`/api/admin/reservations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, tenantId })
    });
    return json.data;
  },

  async deleteReservation(id: string, tenantId?: string): Promise<void> {
    const qs = tenantId ? `?tenantId=${encodeURIComponent(tenantId)}` : '';
    await fetchAdminJson(`/api/admin/reservations/${encodeURIComponent(id)}${qs}`, {
      method: 'DELETE'
    });
  },

  // --- TABLE OCCUPANCY ---
  async listTableOccupancy(tenantId: string): Promise<AdminTableOccupancyRecord[]> {
    try {
      const json = await fetchAdminJson<{ data: AdminTableOccupancyRecord[] }>(`/api/admin/table-occupancy/${encodeURIComponent(tenantId)}`);
      return json.data || [];
    } catch {
      const path = `tenants/${tenantId}/table_occupancy`;
      try {
        const snap = await getDocs(collection(db, 'tenants', tenantId, 'table_occupancy'));
        return snap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          return {
            ...data,
            id: d.id,
            tableNumber: typeof data.tableNumber === 'string' ? data.tableNumber : d.id,
            status: typeof data.status === 'string' ? data.status : 'empty'
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    }
  },

  async updateTableOccupancy(
    tenantId: string,
    tableId: string,
    payload: Partial<AdminTableOccupancyRecord> & { tableNumber: string; status: string }
  ): Promise<AdminTableOccupancyRecord> {
    try {
      const json = await fetchAdminJson<{ data: AdminTableOccupancyRecord }>(
        `/api/admin/table-occupancy/${encodeURIComponent(tenantId)}/${encodeURIComponent(tableId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify(payload)
        }
      );
      return json.data;
    } catch {
      const path = `tenants/${tenantId}/table_occupancy/${tableId}`;
      try {
        const record: AdminTableOccupancyRecord = {
          ...payload,
          id: tableId,
          tenantId,
          updatedAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'tenants', tenantId, 'table_occupancy', tableId), record, { merge: true });
        return record;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }
  },

  // --- STAFF ROSTER ---
  async listStaffRoster(tenantId: string): Promise<AdminStaffMemberRecord[]> {
    const json = await fetchAdminJson<{ data: AdminStaffMemberRecord[] }>(`/api/admin/staff/${encodeURIComponent(tenantId)}`);
    return json.data || [];
  },

  async upsertStaffMember(
    tenantId: string,
    payload: Omit<AdminStaffMemberRecord, 'memberId'> & { memberId?: string }
  ): Promise<AdminStaffMemberRecord> {
    const json = await fetchAdminJson<{ data: AdminStaffMemberRecord }>(`/api/admin/staff/${encodeURIComponent(tenantId)}`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return json.data;
  },

  async deleteStaffMember(tenantId: string, memberId: string): Promise<void> {
    await fetchAdminJson(`/api/admin/staff/${encodeURIComponent(tenantId)}/${encodeURIComponent(memberId)}`, {
      method: 'DELETE'
    });
  },

  // --- MENU CATALOG & 86 STOCK ---
  async getTenantMenu(tenantId: string): Promise<AdminTenantMenuPayload> {
    const json = await fetchAdminJson<{ data: AdminTenantMenuPayload }>(
      `/api/admin/menu/${encodeURIComponent(tenantId)}`
    );
    return json.data || { categories: [], dishes: [] };
  },

  async toggleDishStock(tenantId: string, dishId: string, isAvailable: boolean): Promise<AdminDishRecord> {
    const json = await fetchAdminJson<{ data: AdminDishRecord }>(
      `/api/admin/menu/${encodeURIComponent(tenantId)}/dishes/${encodeURIComponent(dishId)}/stock`,
      {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable })
      }
    );
    return json.data;
  },

  // --- CMS CONTENT ITEMS ---
  async listContentItems(tenantId: string): Promise<AdminContentItemRecord[]> {
    try {
      const json = await fetchAdminJson<{ data: AdminContentItemRecord[] }>(`/api/admin/content/${encodeURIComponent(tenantId)}`);
      return json.data || [];
    } catch {
      const path = `tenants/${tenantId}/content_items`;
      try {
        const snap = await getDocs(collection(db, 'tenants', tenantId, 'content_items'));
        return snap.docs.map(d => {
          const data = d.data() as Record<string, unknown>;
          return {
            ...data,
            id: d.id,
            title: typeof data.title === 'string' ? data.title : d.id,
            type: typeof data.type === 'string' ? data.type : 'announcement',
            content: typeof data.content === 'string' ? data.content : ''
          };
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, path);
      }
    }
  },

  async upsertContentItem(
    tenantId: string,
    item: Omit<AdminContentItemRecord, 'id'> & { id?: string }
  ): Promise<AdminContentItemRecord> {
    try {
      const json = await fetchAdminJson<{ data: AdminContentItemRecord }>(`/api/admin/content/${encodeURIComponent(tenantId)}`, {
        method: 'POST',
        body: JSON.stringify(item)
      });
      return json.data;
    } catch {
      const id = item.id || `cms-${Date.now()}`;
      const path = `tenants/${tenantId}/content_items/${id}`;
      try {
        const saved: AdminContentItemRecord = {
          ...item,
          id,
          tenantId,
          title: typeof item.title === 'string' ? item.title : '',
          type: typeof item.type === 'string' ? item.type : 'announcement',
          content: typeof item.content === 'string' ? item.content : ''
        };
        await setDoc(doc(db, 'tenants', tenantId, 'content_items', id), saved, { merge: true });
        return saved;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    }
  },

  async deleteContentItem(tenantId: string, itemId: string): Promise<void> {
    try {
      await fetchAdminJson(`/api/admin/content/${encodeURIComponent(tenantId)}/${encodeURIComponent(itemId)}`, {
        method: 'DELETE'
      });
    } catch {
      const path = `tenants/${tenantId}/content_items/${itemId}`;
      try {
        await deleteDoc(doc(db, 'tenants', tenantId, 'content_items', itemId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    }
  },

  // --- BACKEND API & HEALTH PROBES ---
  async runEndpointProbe(
    endpoint: string,
    method: 'GET' | 'POST' = 'GET',
    body?: Record<string, unknown>
  ): Promise<AdminEndpointProbeResult> {
    const start = performance.now();
    const res = await fetch(endpoint, {
      method,
      headers: getAuthHeaders(),
      body: method === 'POST' && body ? JSON.stringify(body) : undefined
    });
    const latencyMs = Math.round(performance.now() - start);
    const payload: unknown = await res.json().catch(() => ({ rawStatus: res.statusText }));
    return { status: res.status, ok: res.ok, latencyMs, payload };
  }
};
