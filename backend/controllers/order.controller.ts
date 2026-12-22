import { Request, Response } from 'express';
import { orderService } from '../services/order.service';

export class OrderController {
  public getAll = (req: Request, res: Response) => {
    try {
      const { tenantId } = req.query;
      const orders = orderService.getOrders(tenantId as string);
      return res.status(200).json({ success: true, count: orders.length, data: orders });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public create = (req: Request, res: Response) => {
    try {
      const { tenantId, tableNumber, items, totalAmount, customerName, customerPhone, userEmail, notes } = req.body;
      if (!tenantId || !tableNumber || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, error: 'Tenant, table number, and non-empty items array required' });
      }

      const order = orderService.createOrder({
        tenantId,
        tableNumber,
        items,
        totalAmount: Number(totalAmount) || 0,
        customerName,
        customerPhone,
        userEmail,
        notes
      });

      return res.status(201).json({ success: true, data: order });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public updateStatus = (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const validStatuses = ['pending', 'preparing', 'ready', 'served', 'cancelled'];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({ success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
      }

      const updated = orderService.updateStatus(id, status);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }
      return res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };
}

export const orderController = new OrderController();
