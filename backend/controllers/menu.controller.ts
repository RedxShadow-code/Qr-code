import { Request, Response } from 'express';
import { menuService } from '../services/menu.service';

export class MenuController {
  public getMenu = (req: Request, res: Response) => {
    try {
      const { tenantId } = req.params;
      const menu = menuService.getMenu(tenantId);
      if (!menu) {
        return res.status(404).json({ success: false, error: 'Tenant menu not found' });
      }
      return res.status(200).json({ success: true, data: menu });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public toggleStock = (req: Request, res: Response) => {
    try {
      const { tenantId, dishId } = req.params;
      const { inStock } = req.body;

      if (typeof inStock !== 'boolean') {
        return res.status(400).json({ success: false, error: 'inStock boolean required' });
      }

      const updated = menuService.toggleDishStock(tenantId, dishId, inStock);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Dish or tenant not found' });
      }

      return res.status(200).json({ success: true, dishId, inStock });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public addDish = (req: Request, res: Response) => {
    try {
      const { tenantId } = req.params;
      const dish = req.body;
      if (!dish.name || !dish.category || typeof dish.price !== 'number') {
        return res.status(400).json({ success: false, error: 'Missing name, category, or price' });
      }

      const created = menuService.addDish(tenantId, dish);
      if (!created) {
        return res.status(404).json({ success: false, error: 'Tenant not found' });
      }
      return res.status(201).json({ success: true, data: created });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public updateDish = (req: Request, res: Response) => {
    try {
      const { tenantId, dishId } = req.params;
      const updates = req.body;
      const updated = menuService.updateDish(tenantId, dishId, updates);
      if (!updated) {
        return res.status(404).json({ success: false, error: 'Dish or tenant not found' });
      }
      return res.status(200).json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public deleteDish = (req: Request, res: Response) => {
    try {
      const { tenantId, dishId } = req.params;
      const deleted = menuService.deleteDish(tenantId, dishId);
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'Dish or tenant not found' });
      }
      return res.status(200).json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };

  public addCategory = (req: Request, res: Response) => {
    try {
      const { tenantId } = req.params;
      const category = req.body;
      if (!category.name) {
        return res.status(400).json({ success: false, error: 'Category name is required' });
      }
      const created = menuService.addCategory(tenantId, category);
      if (!created) {
        return res.status(404).json({ success: false, error: 'Tenant not found' });
      }
      return res.status(201).json({ success: true, data: created });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };
}

export const menuController = new MenuController();
