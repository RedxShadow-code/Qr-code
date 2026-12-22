/**
 * Enhanced Service Worker Registration & Background Sync Logic
 * 
 * Manages service worker lifecycle, background synchronization registration,
 * and reliable offline order transmission.
 */

import { registerSW } from 'virtual:pwa-register';
import { offlineOrderSync } from './offlineOrderSync';
import { devLog } from '../utils/safeExternalLink';

interface SyncCapableRegistration extends ServiceWorkerRegistration {
  sync?: {
    register: (tag: string) => Promise<void>;
  };
}

export interface ServiceWorkerStatus {
  isRegistered: boolean;
  isOnline: boolean;
  backgroundSyncSupported: boolean;
  registration: ServiceWorkerRegistration | null;
}

let registrationInstance: ServiceWorkerRegistration | null = null;
let listenersBound = false;

function bindOfflineSyncListeners() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'SYNC_OFFLINE_ORDERS') {
        devLog('[PWA] Service worker requested offline order sync');
        offlineOrderSync.processPendingOrders();
      }
    });
  }

  window.addEventListener('online', () => {
    devLog('[PWA] Device transitioned to online state. Processing pending orders...');
    offlineOrderSync.processPendingOrders();
  });
}

/**
 * Registers the VitePWA Workbox service worker and sets up background sync listeners
 */
export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return Promise.resolve(null);
  }

  bindOfflineSyncListeners();

  return new Promise((resolve) => {
    try {
      registerSW({
        immediate: true,
        onRegisteredSW(swUrl, registration) {
          if (registration) {
            registrationInstance = registration;
            devLog('[PWA] Workbox Service Worker registered:', swUrl, 'scope:', registration.scope);
            if ('sync' in registration) {
              devLog('[PWA] Background Sync API enabled for customer-orders-bg-sync-queue');
            }
            resolve(registration);
          } else {
            resolve(registrationInstance);
          }
        },
        onOfflineReady() {
          devLog('[PWA] App precached for offline operation & Workbox BackgroundSync ready.');
        },
        onRegisterError(error) {
          console.warn('[PWA] Service Worker registration skipped or failed:', error);
          resolve(null);
        }
      });
    } catch (error) {
      console.warn('[PWA] Service Worker registration skipped or failed:', error);
      resolve(null);
    }
  });
}

/**
 * Explicitly triggers background synchronization registration for orders
 */
export async function registerBackgroundSync(tag: string = 'sync-pending-orders'): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const reg = (await navigator.serviceWorker.ready) as SyncCapableRegistration;
    if (typeof reg.sync?.register === 'function') {
      await reg.sync.register(tag);
      devLog(`[PWA] Background sync registered with tag: ${tag}`);
      return true;
    }
  } catch (err) {
    console.warn('[PWA] Background sync registration failed, using client-side fallback:', err);
  }

  // Fallback: If online right now, process immediately
  if (navigator.onLine) {
    offlineOrderSync.processPendingOrders();
  }
  return false;
}

/**
 * Checks if the device is currently online
 */
export function isDeviceOnline(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

/**
 * Subscribes to online/offline network changes
 */
export function subscribeToNetworkStatus(callback: (online: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const handleOnline = () => {
    callback(true);
    offlineOrderSync.processPendingOrders();
  };

  const handleOffline = () => {
    callback(false);
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

/**
 * Triggers an immediate sync attempt of all queued offline orders
 */
export async function triggerManualSync(): Promise<{ succeeded: number; failed: number }> {
  return await offlineOrderSync.processPendingOrders();
}
