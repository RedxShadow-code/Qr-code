/**
 * Multi-Tenant, Demo Sandbox & Auth Session Isolation Utilities
 *
 * Ensures zero state/storage leakage across:
 * 1. Live Restaurant Tenants (/menu?tenant=a vs /menu?tenant=b)
 * 2. Demo & Sandbox Routes (/demo, ?demo=true, ?preview=sandbox)
 * 3. Login / Logout / Registration Transitions
 */

import { DEFAULT_PLATFORM_DOMAIN, getPlatformBaseDomain, normalizeHostname } from './domainUtils';

export const AUTH_SESSION_CLEARED_EVENT = 'shk-auth-cleared';
export const TENANT_SWITCHED_EVENT = 'shk-tenant-switched';

const SESSION_EPHEMERAL_KEYS = [
  'sri_harivansh_user',
  'shk_active_staff_session',
  'saas_active_staff_role',
  'sri_harivansh_active_tenant',
  'saas_active_tenant_id',
  'active_dining_table',
  'active_dining_floor',
  'active_dining_tenant',
  'sri_harivansh_order_status',
  'sri_harivansh_active_order_id',
  'sri_harivansh_table',
  'sri_harivansh_points',
  'sri_harivansh_points_history',
];

export function isDemoModeRoute(pathname?: string, search?: string): boolean {
  if (typeof window === 'undefined' && pathname === undefined) return false;
  const path = pathname ?? window.location.pathname ?? '';
  const query = search ?? window.location.search ?? '';
  try {
    const params = new URLSearchParams(query);
    return (
      path === '/demo' ||
      path.startsWith('/demo/') ||
      params.get('demo') === 'true' ||
      params.get('preview') === 'sandbox'
    );
  } catch {
    return path === '/demo' || path.startsWith('/demo/');
  }
}

export function resolveActiveTenantFromLocation(fallbackTenantId: string = 'sri-harivansh'): string {
  if (typeof window === 'undefined') return fallbackTenantId;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get('tenant') || params.get('r') || params.get('restaurant');
    if (fromQuery && fromQuery.trim()) return fromQuery.trim();
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (
      pathParts.length >= 2 &&
      ['r', 'qr', 'menu', 'm'].includes(pathParts[0].toLowerCase())
    ) {
      return decodeURIComponent(pathParts[1]);
    }
    const host = normalizeHostname(window.location.hostname);
    const activeRoot = getPlatformBaseDomain();
    for (const root of [activeRoot, DEFAULT_PLATFORM_DOMAIN]) {
      if (root && host.endsWith(`.${root}`)) {
        const sub = host.slice(0, -(root.length + 1));
        if (sub && sub !== 'www') {
          return sub;
        }
      }
    }
    const stored =
      localStorage.getItem('saas_active_tenant_id') ||
      localStorage.getItem('sri_harivansh_active_tenant');
    if (stored && stored.trim()) return stored.trim();
  } catch {
    // ignore
  }
  return fallbackTenantId;
}

export function getTenantStorageScope(tenantId?: string | null, isDemo?: boolean): string {
  if (isDemo ?? isDemoModeRoute()) {
    return 'demo_sandbox';
  }
  const cleanId = String(tenantId || 'sri-harivansh').trim().toLowerCase() || 'sri-harivansh';
  return `tenant:${cleanId}`;
}

export function getScopedStorageKey(
  tenantId: string | null | undefined,
  baseKey: string,
  isDemo?: boolean
): string {
  return `${getTenantStorageScope(tenantId, isDemo)}::${baseKey}`;
}

export function readScopedJson<T>(
  tenantId: string | null | undefined,
  baseKey: string,
  fallback: T,
  isDemo?: boolean
): T {
  if (typeof window === 'undefined') return fallback;
  const scopedKey = getScopedStorageKey(tenantId, baseKey, isDemo);
  try {
    const storage = (isDemo ?? isDemoModeRoute()) ? sessionStorage : localStorage;
    const raw = storage.getItem(scopedKey);
    if (raw !== null) {
      return JSON.parse(raw) as T;
    }
    // One-time safe migration only for the default canonical tenant if scoped key does not exist yet
    if (!(isDemo ?? isDemoModeRoute()) && (tenantId === 'sri-harivansh' || !tenantId)) {
      const legacy = localStorage.getItem(baseKey);
      if (legacy !== null) {
        return JSON.parse(legacy) as T;
      }
    }
  } catch {
    // ignore parse failures
  }
  return fallback;
}

export function writeScopedJson<T>(
  tenantId: string | null | undefined,
  baseKey: string,
  value: T,
  isDemo?: boolean
): void {
  if (typeof window === 'undefined') return;
  const demo = isDemo ?? isDemoModeRoute();
  const scopedKey = getScopedStorageKey(tenantId, baseKey, demo);
  try {
    const storage = demo ? sessionStorage : localStorage;
    storage.setItem(scopedKey, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function clearAllAuthAndSessionStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of SESSION_EPHEMERAL_KEYS) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }

    // Purge per-panel custom PIN caches and demo sandbox session data
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (
        k.startsWith('custom_pin_') ||
        k.startsWith('demo_sandbox::') ||
        k.startsWith('shk_staff_pin_')
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    const sessionKeysToRemove: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (!k) continue;
      if (k.startsWith('demo_sandbox::') || k.startsWith('tenant:')) {
        sessionKeysToRemove.push(k);
      }
    }
    sessionKeysToRemove.forEach((k) => sessionStorage.removeItem(k));

    window.dispatchEvent(new CustomEvent(AUTH_SESSION_CLEARED_EVENT));
  } catch {
    // ignore
  }
}

export function notifyTenantSwitched(tenantId: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (!isDemoModeRoute()) {
      localStorage.setItem('sri_harivansh_active_tenant', tenantId);
      localStorage.setItem('saas_active_tenant_id', tenantId);
    }
    window.dispatchEvent(new CustomEvent(TENANT_SWITCHED_EVENT, { detail: { tenantId } }));
  } catch {
    // ignore
  }
}
