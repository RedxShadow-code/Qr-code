import { offlineOrderSync } from './offlineOrderSync';
import { registerBackgroundSync } from './serviceWorkerRegistration';

export type PwaOverallHealth =
  | 'healthy'
  | 'stale-cache'
  | 'sync-degraded'
  | 'offline-standby'
  | 'unsupported';

export type ServiceWorkerLifecycleState =
  | 'active'
  | 'installing'
  | 'waiting'
  | 'unregistered'
  | 'unsupported'
  | 'error';

export interface PwaHealthReport {
  checkedAt: string;
  isOnline: boolean;
  displayMode: 'standalone' | 'browser';
  swSupported: boolean;
  registrationState: ServiceWorkerLifecycleState;
  scope: string | null;
  scriptUrl: string | null;
  hasController: boolean;
  hasWaitingUpdate: boolean;
  syncApiSupported: boolean;
  cacheNames: string[];
  cacheEntryCount: number;
  staleCacheDetected: boolean;
  staleCacheReason: string | null;
  pendingOrdersCount: number;
  failedOrdersCount: number;
  syncedOrdersCount: number;
  workboxSyncQueueCount: number;
  syncBroken: boolean;
  syncIssueReason: string | null;
  overallStatus: PwaOverallHealth;
  error?: string;
}

const LEGACY_STALE_CACHE_NAMES = ['menu-data-cache-v1'];

async function countWorkboxBgSyncRequests(): Promise<number> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return 0;
  }

  try {
    // Only inspect if databases() API indicates workbox-background-sync exists so we do not create an empty DB
    const idb = window.indexedDB as IDBFactory & {
      databases?: () => Promise<Array<{ name?: string; version?: number }>>;
    };

    if (typeof idb.databases === 'function') {
      const dbs = await idb.databases();
      const exists = dbs.some((d) => d.name === 'workbox-background-sync');
      if (!exists) return 0;
    } else {
      return 0;
    }

    return await new Promise<number>((resolve) => {
      const request = idb.open('workbox-background-sync');
      request.onerror = () => resolve(0);
      request.onsuccess = () => {
        const db = request.result;
        try {
          if (!db.objectStoreNames.contains('requests')) {
            db.close();
            resolve(0);
            return;
          }
          const tx = db.transaction('requests', 'readonly');
          const store = tx.objectStore('requests');
          const countReq = store.count();
          countReq.onsuccess = () => {
            const count = Number(countReq.result || 0);
            db.close();
            resolve(count);
          };
          countReq.onerror = () => {
            db.close();
            resolve(0);
          };
        } catch {
          try {
            db.close();
          } catch {
            // ignore
          }
          resolve(0);
        }
      };
    });
  } catch {
    return 0;
  }
}

export async function inspectPwaHealth(): Promise<PwaHealthReport> {
  const checkedAt = new Date().toISOString();
  const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;

  const isStandalone =
    typeof window !== 'undefined' &&
    Boolean(
      window.matchMedia?.('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  const displayMode: 'standalone' | 'browser' = isStandalone ? 'standalone' : 'browser';

  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

  let registrationState: ServiceWorkerLifecycleState = swSupported ? 'unregistered' : 'unsupported';
  let scope: string | null = null;
  let scriptUrl: string | null = null;
  let hasController = false;
  let hasWaitingUpdate = false;
  let syncApiSupported = false;
  let registrationError: string | undefined;

  if (swSupported) {
    try {
      hasController = Boolean(navigator.serviceWorker.controller);
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        scope = reg.scope || '/';
        syncApiSupported = 'sync' in reg || (typeof window !== 'undefined' && 'SyncManager' in window);
        if (reg.waiting) {
          hasWaitingUpdate = true;
          registrationState = 'waiting';
          scriptUrl = reg.waiting.scriptURL || null;
        } else if (reg.installing) {
          registrationState = 'installing';
          scriptUrl = reg.installing.scriptURL || null;
        } else if (reg.active) {
          registrationState = 'active';
          scriptUrl = reg.active.scriptURL || null;
        }
      } else {
        syncApiSupported = typeof window !== 'undefined' && 'SyncManager' in window;
      }
    } catch (err: any) {
      registrationState = 'error';
      registrationError = err?.message || 'Service Worker inspection failed';
    }
  }

  // Inspect Cache Storage
  let cacheNames: string[] = [];
  let cacheEntryCount = 0;
  if (typeof window !== 'undefined' && 'caches' in window && window.caches) {
    try {
      cacheNames = await window.caches.keys();
      const counts = await Promise.all(
        cacheNames.map(async (name) => {
          try {
            const cache = await window.caches.open(name);
            const keys = await cache.keys();
            return keys.length;
          } catch {
            return 0;
          }
        })
      );
      cacheEntryCount = counts.reduce((sum, n) => sum + n, 0);
    } catch {
      cacheNames = [];
    }
  }

  // Detect stale caches
  const precacheBuckets = cacheNames.filter((n) => n.startsWith('workbox-precache'));
  const hasLegacyCache = cacheNames.some((n) => LEGACY_STALE_CACHE_NAMES.includes(n));
  let staleCacheDetected = false;
  let staleCacheReason: string | null = null;

  if (hasWaitingUpdate) {
    staleCacheDetected = true;
    staleCacheReason = 'A newer application build is waiting to activate over the active Service Worker.';
  } else if (hasLegacyCache) {
    staleCacheDetected = true;
    staleCacheReason = 'Legacy menu-data-cache-v1 cache entry detected from an earlier version.';
  } else if (precacheBuckets.length > 1) {
    staleCacheDetected = true;
    staleCacheReason = `Multiple precache revisions detected (${precacheBuckets.length} workbox precache buckets).`;
  } else if (registrationState === 'active' && !hasController) {
    staleCacheDetected = true;
    staleCacheReason = 'Service Worker is active but does not yet control this tab; reload to bind.';
  }

  // Inspect background order sync queues (IndexedDB Workbox + localStorage fallback)
  const allOrders = offlineOrderSync.getAllOrders();
  const pendingOrdersCount = allOrders.filter((o) => o.status === 'pending' || o.status === 'syncing').length;
  const failedOrdersCount = allOrders.filter((o) => o.status === 'failed').length;
  const syncedOrdersCount = allOrders.filter((o) => o.status === 'synced').length;
  const workboxSyncQueueCount = await countWorkboxBgSyncRequests();

  let syncBroken = false;
  let syncIssueReason: string | null = null;

  if (registrationState === 'error') {
    syncBroken = true;
    syncIssueReason = registrationError || 'Service Worker registration encountered a runtime error.';
  } else if (failedOrdersCount > 0) {
    syncBroken = true;
    syncIssueReason = `${failedOrdersCount} offline order${failedOrdersCount > 1 ? 's' : ''} failed to synchronize with the server.`;
  } else if (isOnline && (pendingOrdersCount > 0 || workboxSyncQueueCount > 0) && !swSupported) {
    syncBroken = true;
    syncIssueReason = 'Queued orders waiting while Service Worker Background Sync is unavailable.';
  } else if (isOnline && pendingOrdersCount > 0 && registrationState === 'unregistered') {
    syncBroken = true;
    syncIssueReason = 'Offline queue has pending orders but no Service Worker is registered.';
  }

  let overallStatus: PwaOverallHealth = 'healthy';
  if (!swSupported) {
    overallStatus = 'unsupported';
  } else if (syncBroken) {
    overallStatus = 'sync-degraded';
  } else if (staleCacheDetected) {
    overallStatus = 'stale-cache';
  } else if (!isOnline) {
    overallStatus = 'offline-standby';
  }

  return {
    checkedAt,
    isOnline,
    displayMode,
    swSupported,
    registrationState,
    scope,
    scriptUrl,
    hasController,
    hasWaitingUpdate,
    syncApiSupported,
    cacheNames,
    cacheEntryCount,
    staleCacheDetected,
    staleCacheReason,
    pendingOrdersCount,
    failedOrdersCount,
    syncedOrdersCount,
    workboxSyncQueueCount,
    syncBroken,
    syncIssueReason,
    overallStatus,
    error: registrationError,
  };
}

export async function repairPwaAndReload(options?: {
  hardClearCaches?: boolean;
  reloadFn?: () => void;
}): Promise<void> {
  const hardClearCaches = options?.hardClearCaches ?? true;

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      await reg?.update().catch(() => {});
    } catch {
      // non-blocking
    }
  }

  if (typeof window !== 'undefined' && 'caches' in window && window.caches) {
    try {
      const keys = await window.caches.keys();
      const targetKeys = hardClearCaches
        ? keys
        : keys.filter((k) => LEGACY_STALE_CACHE_NAMES.includes(k));
      await Promise.all(targetKeys.map((key) => window.caches.delete(key)));
    } catch {
      // non-blocking
    }
  }

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      await offlineOrderSync.processPendingOrders();
      await registerBackgroundSync('sync-pending-orders');
    } catch {
      // non-blocking
    }
  }

  if (options?.reloadFn) {
    options.reloadFn();
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
}
