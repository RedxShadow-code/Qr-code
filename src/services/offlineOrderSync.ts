/**
 * Offline Order Synchronization Service
 * 
 * Handles persistent storage, background synchronization, and automatic transmission
 * of pending diner orders placed during network disconnection.
 */

import { CartItem, DeliveryType } from '../context/CartContext';
import { triggerHaptic } from '../utils/haptics';
import { devLog } from '../utils/safeExternalLink';

interface SyncCapableServiceWorkerRegistration extends ServiceWorkerRegistration {
  sync?: {
    register: (tag: string) => Promise<void>;
  };
}

type OfflineOrderItemInput = CartItem & { price?: number; notes?: string };

export interface QueuedOfflineOrder {
  id: string; // e.g. SHK-123456 or ORD-OFFLINE-...
  tenantId: string;
  tenantName: string;
  tableNumber: string;
  userId?: string;
  userEmail?: string;
  items: CartItem[];
  itemsSummary: string;
  totalAmount: number;
  customerName: string;
  customerPhone: string;
  deliveryType: DeliveryType;
  deliveryAddress: string;
  pickupTime?: string;
  specialRequest?: string;
  paymentMethod: 'cash_at_table' | 'pay_online_simulated' | 'upi_pending' | 'whatsapp' | 'razorpay' | 'stripe' | 'upi';
  createdAt: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  error?: string;
  syncedAt?: string;
}

const STORAGE_KEY = 'foodie_bite_pending_offline_orders';
// Dual sync tag: aligns with Workbox BackgroundSyncPlugin queue ('customer-orders-bg-sync-queue')
const SYNC_TAG = 'sync-pending-orders';

class OfflineOrderSyncService {
  private listeners: Set<(orders: QueuedOfflineOrder[]) => void> = new Set();
  private isSyncing = false;
  private syncPollInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      // Listen for window online events
      window.addEventListener('online', () => {
        devLog('[OfflineSync] Network restored. Triggering pending orders sync to Firestore...');
        this.processPendingOrders();
      });

      // Periodic check if there are pending orders
      this.syncPollInterval = setInterval(() => {
        if (navigator.onLine && this.getPendingOrders().length > 0 && !this.isSyncing) {
          this.processPendingOrders();
        }
      }, 15000);
    }
  }

  /**
   * Retrieves all orders currently stored in the offline queue
   */
  public getAllOrders(): QueuedOfflineOrder[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (err) {
      console.error('[OfflineSync] Failed to read orders from localStorage:', err);
      return [];
    }
  }

  /**
   * Retrieves only orders that are pending transmission
   */
  public getPendingOrders(): QueuedOfflineOrder[] {
    return this.getAllOrders().filter(o => o.status === 'pending' || o.status === 'failed');
  }

  /**
   * Saves updated order list to storage and notifies listeners
   */
  private saveOrders(orders: QueuedOfflineOrder[]): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
      this.notifyListeners(orders);
    } catch (err) {
      console.error('[OfflineSync] Failed to write orders to localStorage:', err);
    }
  }

  /**
   * Queues a new order placed while offline
   */
  public async queueOrder(orderInput: {
    id?: string;
    tenantId: string;
    tenantName: string;
    tableNumber: string;
    userId?: string;
    userEmail?: string;
    items: CartItem[];
    itemsSummary?: string;
    totalAmount: number;
    customerName?: string;
    customerPhone?: string;
    deliveryType: DeliveryType;
    deliveryAddress?: string;
    pickupTime?: string;
    specialRequest?: string;
    paymentMethod?: 'cash_at_table' | 'pay_online_simulated' | 'upi_pending' | 'whatsapp' | 'razorpay' | 'stripe' | 'upi';
  }): Promise<QueuedOfflineOrder> {
    const orderId =
      orderInput.id ||
      `ORD-OFFLINE-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    const newOrder: QueuedOfflineOrder = {
      id: orderId,
      tenantId: orderInput.tenantId || 'sri-harivansh',
      tenantName: orderInput.tenantName || 'Sri Harivansh Kitchens',
      tableNumber: orderInput.tableNumber || '01',
      ...(orderInput.userId ? { userId: orderInput.userId } : {}),
      ...(orderInput.userEmail ? { userEmail: orderInput.userEmail } : {}),
      items: orderInput.items,
      itemsSummary: orderInput.itemsSummary || orderInput.items.map(i => `${i.quantity}x ${i.name}`).join(', '),
      totalAmount: orderInput.totalAmount,
      customerName: orderInput.customerName || (orderInput.deliveryType === 'dine-in' ? `Table ${orderInput.tableNumber || '01'}` : 'Guest Diner'),
      customerPhone: orderInput.customerPhone || 'Offline Guest Order',
      deliveryType: orderInput.deliveryType,
      deliveryAddress: orderInput.deliveryAddress || (orderInput.deliveryType === 'dine-in' ? `Table ${orderInput.tableNumber || '01'}` : 'Dine-In'),
      pickupTime: orderInput.pickupTime,
      specialRequest: orderInput.specialRequest,
      paymentMethod: orderInput.paymentMethod || 'cash_at_table',
      createdAt: new Date().toISOString(),
      status: 'pending',
      retryCount: 0
    };

    const currentOrders = this.getAllOrders().filter(o => o.id !== orderId);
    const updatedOrders = [newOrder, ...currentOrders];
    this.saveOrders(updatedOrders);

    // Subtle vibration on queuing
    triggerHaptic('medium');

    // Register Background Sync if ServiceWorker supports SyncManager
    await this.requestBackgroundSync();

    // Dispatch global custom event for UI reaction
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('offline-order-queued', { detail: newOrder }));
    }

    // If device is actually online (e.g. backend was temporarily unreachable), attempt immediate sync
    if (navigator.onLine) {
      setTimeout(() => this.processPendingOrders(), 1500);
    }

    return newOrder;
  }

  /**
   * Registers a sync tag with the Service Worker Registration
   */
  public async requestBackgroundSync(): Promise<boolean> {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return false;
    }

    try {
      const registration = (await navigator.serviceWorker.ready) as SyncCapableServiceWorkerRegistration;
      if (typeof registration.sync?.register === 'function') {
        await registration.sync.register(SYNC_TAG);
        devLog(`[OfflineSync] Background Sync registered with tag: ${SYNC_TAG}`);
        return true;
      }
    } catch (err) {
      console.warn('[OfflineSync] Background sync registration skipped or not supported:', err);
    }
    return false;
  }

  /**
   * Normalizes queued CartItems into schema-compliant server order line items
   */
  private normalizeOrderItems(items: CartItem[]) {
    return (items || []).map((item: OfflineOrderItemInput) => {
      const rawPrice = Number(
        item.price ??
        item.basePrice ??
        (item.itemTotal && item.quantity ? Number((item.itemTotal / item.quantity).toFixed(2)) : 0)
      );
      return {
        id: item.id,
        dishId: item.dishId,
        name: item.name,
        price: Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0,
        quantity: Math.max(1, Math.min(99, Math.round(item.quantity || 1))),
        spiceLevel: item.spiceLevel,
        notes: item.specialRequest || item.notes
      };
    });
  }

  /**
   * Processes all pending orders in the queue and pushes them to Firestore (via /api/orders & batch endpoint)
   */
  public async processPendingOrders(): Promise<{ succeeded: number; failed: number }> {
    if (this.isSyncing) {
      return { succeeded: 0, failed: 0 };
    }

    const pending = this.getPendingOrders();
    if (pending.length === 0) {
      return { succeeded: 0, failed: 0 };
    }

    this.isSyncing = true;
    let succeeded = 0;
    let failed = 0;

    const allOrders = [...this.getAllOrders()];

    for (let i = 0; i < allOrders.length; i++) {
      const order = allOrders[i];
      if (order.status !== 'pending' && order.status !== 'failed') continue;

      order.status = 'syncing';
      this.saveOrders(allOrders);

      try {
        // Transmit order to backend /api/orders -> persists to Cloud Firestore (protected by Workbox BackgroundSync)
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId: order.id,
            offlineId: order.id,
            tenantId: order.tenantId,
            ...(order.userId ? { userId: order.userId } : {}),
            ...(order.userEmail ? { userEmail: order.userEmail } : {}),
            tableNumber: order.tableNumber,
            items: this.normalizeOrderItems(order.items),
            itemsSummary: order.itemsSummary,
            totalAmount: order.totalAmount,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            orderType: order.deliveryType,
            address: order.deliveryAddress,
            paymentMethod: order.paymentMethod,
            notes: order.specialRequest,
            isOfflineSync: true,
            createdAt: order.createdAt
          })
        });

        if (response.ok || response.status === 201) {
          order.status = 'synced';
          order.syncedAt = new Date().toISOString();
          order.error = undefined;
          succeeded++;
        } else {
          order.status = 'failed';
          order.retryCount += 1;
          order.error = `Server responded with ${response.status}`;
          failed++;
        }
      } catch (networkErr: unknown) {
        const message = networkErr instanceof Error ? networkErr.message : String(networkErr);
        console.warn(`[OfflineSync] Network error syncing order ${order.id}:`, message);
        order.status = 'failed';
        order.retryCount += 1;
        order.error = message || 'Network disconnected';
        failed++;
      }
    }

    this.saveOrders(allOrders);
    this.isSyncing = false;

    if (succeeded > 0) {
      triggerHaptic('success');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('offline-orders-synced', {
          detail: { succeeded, failed, total: pending.length }
        }));
      }
    }

    return { succeeded, failed };
  }

  /**
   * Manually dismisses or removes a queued order
   */
  public removeOrder(orderId: string): void {
    const updated = this.getAllOrders().filter(o => o.id !== orderId);
    this.saveOrders(updated);
  }

  /**
   * Cleans up successfully synced orders older than 24 hours
   */
  public cleanOldSyncedOrders(): void {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    const updated = this.getAllOrders().filter(o => {
      if (o.status === 'synced' && o.syncedAt) {
        return new Date(o.syncedAt).getTime() > cutoff;
      }
      return true;
    });
    this.saveOrders(updated);
  }

  /**
   * Subscription listener for state changes
   */
  public subscribe(callback: (orders: QueuedOfflineOrder[]) => void): () => void {
    this.listeners.add(callback);
    callback(this.getAllOrders());
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notifyListeners(orders: QueuedOfflineOrder[]): void {
    this.listeners.forEach(cb => {
      try {
        cb(orders);
      } catch (err) {
        console.error('[OfflineSync] Error in listener callback:', err);
      }
    });
  }
}

export const offlineOrderSync = new OfflineOrderSyncService();
