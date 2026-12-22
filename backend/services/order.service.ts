import { dbStore } from '../models/database';
import { BackendOrder } from '../models/types';

export interface CreateOrderDTO {
  tenantId: string;
  tableNumber: number | string;
  customerName?: string;
  customerPhone?: string;
  userEmail?: string;
  items: Array<{
    id: string;
    dishId: string;
    name: string;
    price: number;
    quantity: number;
    notes?: string;
  }>;
  totalAmount: number;
  serviceType?: 'dine_in' | 'takeaway' | 'office_box';
  notes?: string;
}

export class OrderService {
  public getOrders(tenantId?: string): BackendOrder[] {
    return dbStore.getOrders(tenantId);
  }

  public createOrder(dto: CreateOrderDTO): BackendOrder {
    const newOrder: BackendOrder = {
      id: `ord-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      tenantId: dto.tenantId,
      tableNumber: dto.tableNumber,
      customerName: dto.customerName || 'Dine-in Guest',
      customerPhone: dto.customerPhone,
      userEmail: dto.userEmail,
      items: dto.items,
      totalAmount: dto.totalAmount,
      status: 'received',
      serviceType: dto.serviceType || 'dine_in',
      notes: dto.notes,
      createdAt: new Date().toISOString()
    };

    dbStore.createOrder(newOrder);

    dbStore.addAuditLog({
      id: `audit-order-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: newOrder.tenantId,
      tenantName: dbStore.findTenant(newOrder.tenantId)?.name || newOrder.tenantId,
      actorName: newOrder.customerName || 'Guest',
      actorRole: 'staff',
      actionType: 'order_placement',
      actionTitle: `Order #${newOrder.id.slice(-6)} Placed`,
      targetEntity: `Table ${newOrder.tableNumber}`,
      severity: 'info',
      summary: `Order with ${newOrder.items.length} items placed for ₹${newOrder.totalAmount}.`
    });

    return newOrder;
  }

  public updateStatus(orderId: string, status: BackendOrder['status']): BackendOrder | null {
    const order = dbStore.updateOrderStatus(orderId, status);
    if (order) {
      dbStore.addAuditLog({
        id: `audit-order-status-${Date.now()}`,
        timestamp: new Date().toISOString(),
        tenantId: order.tenantId,
        tenantName: dbStore.findTenant(order.tenantId)?.name || order.tenantId,
        actorName: 'Kitchen Display System',
        actorRole: 'kitchen',
        actionType: 'order_status_update',
        actionTitle: `Order Status: ${status.toUpperCase()}`,
        targetEntity: order.id,
        severity: 'info',
        summary: `Order #${order.id} transitioned to stage ${status}.`
      });
    }
    return order;
  }
}

export const orderService = new OrderService();
