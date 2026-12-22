import { Request, Response } from 'express';
import { menuService } from '../services/menu.service';

export class MenuController {
  public getMenu = async (req: Request, res: Response) => {
    try {
      const { tenantId } = req.params;
      const menu = await menuService.getMenu(tenantId);

      if (!menu) {
        return res.status(404).json({
          success: false,
          error: 'Tenant menu not found'
        });
      }

      return res.status(200).json({
        success: true,
        data: menu
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };

  public toggleStock = async (req: Request, res: Response) => {
    try {
      const { tenantId, dishId } = req.params;
      const { inStock } = req.body;

      if (typeof inStock !== 'boolean') {
        return res.status(400).json({
          success: false,
          error: 'inStock must be a boolean'
        });
      }

      const success = await menuService.toggleDishStock(tenantId, dishId, inStock);
      if (!success) {
        return res.status(404).json({
          success: false,
          error: 'Dish or tenant not found'
        });
      }

      return res.status(200).json({
        success: true,
        dishId,
        inStock,
        message: inStock ? 'Dish returned to stock' : 'Dish marked 86 (Sold out)'
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };

  public addDish = async (req: Request, res: Response) => {
    try {
      const { tenantId } = req.params;
      const dishData = req.body;

      if (!dishData.name || !dishData.category || typeof dishData.price !== 'number') {
        return res.status(400).json({
          success: false,
          error: 'name, category, and price are required'
        });
      }

      const dish = await menuService.addDish(tenantId, dishData);
      if (!dish) {
        return res.status(404).json({
          success: false,
          error: 'Tenant not found'
        });
      }

      return res.status(201).json({
        success: true,
        data: dish
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };

  public updateDish = async (req: Request, res: Response) => {
    try {
      const { tenantId, dishId } = req.params;
      const updates = req.body;

      const updated = await menuService.updateDish(tenantId, dishId, updates);
      if (!updated) {
        return res.status(404).json({
          success: false,
          error: 'Dish or tenant not found'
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

  public deleteDish = async (req: Request, res: Response) => {
    try {
      const { tenantId, dishId } = req.params;
      const deleted = await menuService.deleteDish(tenantId, dishId);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'Dish or tenant not found'
        });
      }

      return res.status(200).json({
        success: true,
        message: 'Dish deleted successfully'
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };

  public addCategory = async (req: Request, res: Response) => {
    try {
      const { tenantId } = req.params;
      const categoryData = req.body;

      if (!categoryData.name) {
        return res.status(400).json({
          success: false,
          error: 'Category name is required'
        });
      }

      const category = await menuService.addCategory(tenantId, categoryData);
      if (!category) {
        return res.status(404).json({
          success: false,
          error: 'Tenant not found'
        });
      }

      return res.status(201).json({
        success: true,
        data: category
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        error: err.message
      });
    }
  };
}

export const menuController = new MenuController();
