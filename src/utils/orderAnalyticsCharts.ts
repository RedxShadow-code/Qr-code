import type { DispatchOrder } from '../context/MenuContext';
import { parseOrderItemsSummary } from './receiptGenerator';

export interface DailyRevenuePoint {
  dateKey: string;
  dateLabel: string;
  revenue: number;
  ordersCount: number;
}

export interface TopSellingDishSlice {
  name: string;
  quantity: number;
  revenue: number;
  sharePct: number;
}

function toValidDate(isoOrDate?: string): Date | null {
  if (!isoOrDate) return null;
  const parsed = new Date(isoOrDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

/**
 * Aggregates non-cancelled orders into chronological daily revenue points for Recharts LineChart.
 */
export function buildDailyRevenueSeries(orders: DispatchOrder[]): DailyRevenuePoint[] {
  const byDay = new Map<string, { revenue: number; ordersCount: number; dateObj: Date }>();

  orders.forEach((order) => {
    if (order.status === 'cancelled') return;
    const d = toValidDate(order.createdAt) || new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateKey = `${yyyy}-${mm}-${dd}`;

    const amount = Math.max(0, Number(order.totalAmount) || 0);
    const existing = byDay.get(dateKey);
    if (existing) {
      existing.revenue += amount;
      existing.ordersCount += 1;
    } else {
      byDay.set(dateKey, { revenue: amount, ordersCount: 1, dateObj: d });
    }
  });

  return Array.from(byDay.entries())
    .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
    .map(([dateKey, entry]) => ({
      dateKey,
      dateLabel: entry.dateObj.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric'
      }),
      revenue: Math.round(entry.revenue * 100) / 100,
      ordersCount: entry.ordersCount
    }));
}

/**
 * Aggregates top-selling dishes by quantity sold across orders for Recharts PieChart.
 */
export function buildTopDishesSeries(
  orders: DispatchOrder[],
  maxSlices: number = 5
): TopSellingDishSlice[] {
  const dishTotals = new Map<string, { name: string; quantity: number; revenue: number }>();

  orders.forEach((order) => {
    if (order.status === 'cancelled') return;

    const lineItems: Array<{ name: string; quantity: number; revenue: number }> =
      order.items && order.items.length > 0
        ? order.items.map((item) => {
            const qty = Math.max(1, Number(item.quantity) || 1);
            const rev =
              item.itemTotal !== undefined
                ? Number(item.itemTotal) || 0
                : (Number(item.price) || 0) * qty;
            return { name: (item.name || 'Dish Item').trim(), quantity: qty, revenue: rev };
          })
        : parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount).map((parsed) => ({
            name: (parsed.name || 'Dish Item').trim(),
            quantity: Math.max(1, Number(parsed.quantity) || 1),
            revenue: Number(parsed.totalPrice) || 0
          }));

    lineItems.forEach((item) => {
      const normalizedKey = item.name.toLowerCase();
      if (!normalizedKey) return;
      const existing = dishTotals.get(normalizedKey);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.revenue;
      } else {
        dishTotals.set(normalizedKey, {
          name: item.name,
          quantity: item.quantity,
          revenue: item.revenue
        });
      }
    });
  });

  const sorted = Array.from(dishTotals.values()).sort(
    (a, b) => b.quantity - a.quantity || b.revenue - a.revenue
  );

  const totalUnits = sorted.reduce((sum, item) => sum + item.quantity, 0);
  if (totalUnits === 0) return [];

  if (sorted.length <= maxSlices) {
    return sorted.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      revenue: Math.round(item.revenue * 100) / 100,
      sharePct: Math.round((item.quantity / totalUnits) * 100)
    }));
  }

  const head = sorted.slice(0, maxSlices);
  const tail = sorted.slice(maxSlices);
  const otherQty = tail.reduce((s, item) => s + item.quantity, 0);
  const otherRev = tail.reduce((s, item) => s + item.revenue, 0);

  return [
    ...head.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      revenue: Math.round(item.revenue * 100) / 100,
      sharePct: Math.round((item.quantity / totalUnits) * 100)
    })),
    {
      name: 'Other Dishes',
      quantity: otherQty,
      revenue: Math.round(otherRev * 100) / 100,
      sharePct: Math.max(1, Math.round((otherQty / totalUnits) * 100))
    }
  ];
}
