export type DemoOrderStage = 'received' | 'preparing' | 'ready' | 'served';

export type DemoFulfillmentType = 'dine-in' | 'delivery' | 'pickup' | 'office';

export interface DemoOrderItem {
  name: string;
  quantity: number;
  price: number;
  portionSize?: string;
  spiceLevel?: string;
  specialRequest?: string;
}

export interface DemoSimulatedOrder {
  orderId: string;
  tenantId: string;
  tenantName: string;
  deliveryType: DemoFulfillmentType;
  tableNumber?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  pickupTime?: string;
  paymentMethod: string;
  notes?: string;
  items: DemoOrderItem[];
  totalAmount: number;
  status: DemoOrderStage;
  createdAt: string;
}

export const DEMO_ORDER_UPDATED_EVENT = 'fb:demo-order-updated';
const STORAGE_KEY = 'fb_demo_order_session_v1';

const STAGE_ORDER: DemoOrderStage[] = ['received', 'preparing', 'ready', 'served'];

function readAllOrders(): DemoSimulatedOrder[] {
  if (typeof window === 'undefined' || !window.sessionStorage) return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAllOrders(orders: DemoSimulatedOrder[]) {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(orders.slice(0, 25)));
  } catch {
    // Non-blocking fallback when storage quota is unavailable
  }
  window.dispatchEvent(new CustomEvent(DEMO_ORDER_UPDATED_EVENT));
}

export function getDemoOrdersForTenant(tenantId: string): DemoSimulatedOrder[] {
  return readAllOrders().filter((order) => order.tenantId === tenantId);
}

export function getLatestDemoOrder(tenantId: string): DemoSimulatedOrder | null {
  return getDemoOrdersForTenant(tenantId)[0] || null;
}

export function recordDemoOrder(
  input: Omit<DemoSimulatedOrder, 'orderId' | 'status' | 'createdAt'> & { orderId?: string }
): DemoSimulatedOrder {
  const newOrder: DemoSimulatedOrder = {
    ...input,
    orderId:
      input.orderId ||
      `DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
    status: 'received',
    createdAt: new Date().toISOString(),
  };
  const existing = readAllOrders().filter((o) => o.orderId !== newOrder.orderId);
  writeAllOrders([newOrder, ...existing]);
  return newOrder;
}

export function updateDemoOrderStage(
  orderId: string,
  stage: DemoOrderStage
): DemoSimulatedOrder | null {
  const existing = readAllOrders();
  let updatedOrder: DemoSimulatedOrder | null = null;
  const next = existing.map((order) => {
    if (order.orderId === orderId) {
      updatedOrder = { ...order, status: stage };
      return updatedOrder;
    }
    return order;
  });
  if (updatedOrder) {
    writeAllOrders(next);
  }
  return updatedOrder;
}

export function advanceDemoOrderStage(orderId: string): DemoSimulatedOrder | null {
  const existing = readAllOrders();
  const target = existing.find((o) => o.orderId === orderId);
  if (!target) return null;
  const idx = STAGE_ORDER.indexOf(target.status);
  const nextStage = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];
  return updateDemoOrderStage(orderId, nextStage);
}

export function clearDemoOrders(tenantId?: string): void {
  if (!tenantId) {
    writeAllOrders([]);
    return;
  }
  const remaining = readAllOrders().filter((o) => o.tenantId !== tenantId);
  writeAllOrders(remaining);
}

export function createSampleDemoOrder(params: {
  tenantId: string;
  tenantName: string;
  tableNumber?: string;
  dishes: Array<{ name: string; price: number }>;
}): DemoSimulatedOrder {
  const picks = params.dishes.filter((d) => d.name && d.price > 0).slice(0, 2);
  const items: DemoOrderItem[] =
    picks.length > 0
      ? picks.map((dish, index) => ({
          name: dish.name,
          quantity: index === 0 ? 2 : 1,
          price: dish.price,
          portionSize: 'Regular',
        }))
      : [
          {
            name: 'Chef Signature Platter',
            quantity: 1,
            price: 320,
            portionSize: 'Regular',
          },
        ];

  const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return recordDemoOrder({
    tenantId: params.tenantId,
    tenantName: params.tenantName,
    deliveryType: 'dine-in',
    tableNumber: params.tableNumber || '04',
    customerName: 'Table Guest',
    paymentMethod: 'Pay at Table (Simulated)',
    notes: 'Serve hot courses together',
    items,
    totalAmount,
  });
}
