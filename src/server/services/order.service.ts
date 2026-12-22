import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit, 
  updateDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../config/firebase';

export interface OrderItem {
  id: string;
  dishId: string;
  name: string;
  price: number;
  quantity: number;
  dietary?: string;
  notes?: string;
}

export interface OrderDocument {
  id: string;
  tenantId: string;
  tableNumber: string | number;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';
  notes?: string;
  serviceCallType?: 'water' | 'cutlery' | 'bill' | 'waiter';
  createdAt: string;
  updatedAt?: string;
}

// In-memory fallback cache for fast sub-second read performance
const inMemoryOrdersCache: Map<string, OrderDocument> = new Map();

export class OrderService {
  /**
   * Create a new order in Firestore with local cache mirroring
   */
  public async createOrder(orderData: Omit<OrderDocument, 'id' | 'createdAt'>): Promise<OrderDocument> {
    const orderId = `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const nowIso = new Date().toISOString();

    const orderDoc: OrderDocument = {
      ...orderData,
      id: orderId,
      status: orderData.status || 'pending',
      createdAt: nowIso,
      updatedAt: nowIso
    };

    // Cache locally immediately for zero-latency response
    inMemoryOrdersCache.set(orderId, orderDoc);

    try {
      const orderRef = doc(db, 'orders', orderId);
      await setDoc(orderRef, {
        ...orderDoc,
        _serverTimestamp: serverTimestamp()
      });
    } catch (err) {
      console.warn('[OrderService] Non-blocking Firestore sync notice:', err);
    }

    return orderDoc;
  }

  /**
   * Retrieve orders by tenant ID from Firestore with fallback to cache
   */
  public async getOrdersByTenant(tenantId: string): Promise<OrderDocument[]> {
    const results: OrderDocument[] = [];

    try {
      const ordersCol = collection(db, 'orders');
      const q = query(
        ordersCol,
        where('tenantId', '==', tenantId),
        limit(100)
      );

      const snapshot = await getDocs(q);
      snapshot.forEach((d) => {
        results.push(d.data() as OrderDocument);
      });
    } catch (err) {
      console.warn('[OrderService] Falling back to memory cache:', err);
    }

    // Merge in-memory cache if Firestore is sparse
    inMemoryOrdersCache.forEach((order) => {
      if (order.tenantId === tenantId && !results.some(r => r.id === order.id)) {
        results.push(order);
      }
    });

    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Get single order by ID
   */
  public async getOrderById(orderId: string): Promise<OrderDocument | null> {
    if (inMemoryOrdersCache.has(orderId)) {
      return inMemoryOrdersCache.get(orderId)!;
    }

    try {
      const orderRef = doc(db, 'orders', orderId);
      const snap = await getDoc(orderRef);
      if (snap.exists()) {
        const data = snap.data() as OrderDocument;
        inMemoryOrdersCache.set(orderId, data);
        return data;
      }
    } catch (err) {
      console.warn('[OrderService] Firestore getOrder error:', err);
    }

    return null;
  }

  /**
   * Update order status (Pending -> Preparing -> Ready -> Served)
   */
  public async updateOrderStatus(orderId: string, status: OrderDocument['status']): Promise<OrderDocument | null> {
    const existing = await this.getOrderById(orderId);
    if (!existing) {
      return null;
    }

    const updated: OrderDocument = {
      ...existing,
      status,
      updatedAt: new Date().toISOString()
    };

    inMemoryOrdersCache.set(orderId, updated);

    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        status,
        updatedAt: updated.updatedAt
      });
    } catch (err) {
      console.warn('[OrderService] Firestore updateDoc error:', err);
    }

    return updated;
  }
}

export const orderService = new OrderService();
