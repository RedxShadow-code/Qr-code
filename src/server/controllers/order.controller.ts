import { Request, Response } from 'express';
import { orderService } from '../services/order.service';

export class OrderController {
  public create = async (req: Request, res: Response) => {
    try {
      const { tenantId, tableNumber, items, totalAmount, customerName, customerPhone, notes, serviceCallType } = req.body;

      if (!tenantId || !tableNumber) {
        return res.status(400).json({
          success: false,
          error: 'tenantId and tableNumber are required'
        });
      }

      const order = await orderService.createOrder({
        tenantId,
        tableNumber,
        items: Array.isArray(items) ? items : [],
        totalAmount: Number(totalAmount) || 0,
        customerName,
        customerPhone,
        notes,
        serviceCallType,
        status: 'pending'
      });

      return res.status(201).json({
        success: true,
        message: 'Order created successfully',
        data: order
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Error creating order'
      });
    }
  };

  public getByTenant = async (req: Request, res: Response) => {
    try {
      const tenantId = (req.query.tenantId as string) || (req.params.tenantId as string) || 'sri-harivansh';
      const orders = await orderService.getOrdersByTenant(tenantId);

      return res.status(200).json({
        success: true,
        count: orders.length,
        data: orders
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message || 'Error fetching orders'
      });
    }
  };

  public getById = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const order = await orderService.getOrderById(id);

      if (!order) {
        return res.status(404).json({
          success: false,
          error: 'Order not found'
        });
      }

      return res.status(200).json({
        success: true,
        data: order
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };

  public updateStatus = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const validStatuses = ['pending', 'preparing', 'ready', 'served', 'cancelled'];

      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          error: `Status must be one of: ${validStatuses.join(', ')}`
        });
      }

      const updated = await orderService.updateOrderStatus(id, status);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: 'Order not found'
        });
      }

      return res.status(200).json({
        success: true,
        data: updated
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };
}

export const orderController = new OrderController();
