import { dbStore } from '../models/database';
import { BackendCategory, BackendDish } from '../models/types';

export class MenuService {
  public getMenu(tenantId: string) {
    const tenant = dbStore.findTenant(tenantId);
    if (!tenant) return null;

    return {
      tenantId: tenant.id,
      tenantName: tenant.name,
      tagline: tenant.tagline,
      status: tenant.status,
      categories: tenant.categories || [],
      dishes: tenant.dishes || []
    };
  }

  public toggleDishStock(tenantId: string, dishId: string, inStock: boolean): boolean {
    const success = dbStore.toggleDishStock(tenantId, dishId, inStock);
    if (success) {
      dbStore.addAuditLog({
        id: `audit-stock-${Date.now()}`,
        timestamp: new Date().toISOString(),
        tenantId,
        tenantName: dbStore.findTenant(tenantId)?.name || tenantId,
        actorName: 'Floor Operator',
        actorRole: 'owner',
        actionType: 'menu_update',
        actionTitle: inStock ? 'Dish Restocked' : 'Dish Marked 86 (Sold Out)',
        targetEntity: dishId,
        severity: 'info',
        summary: `Dish ${dishId} availability toggled to ${inStock ? 'IN STOCK' : 'OUT OF STOCK (86)'}.`
      });
    }
    return success;
  }

  public addDish(tenantId: string, dish: BackendDish): BackendDish | null {
    const tenant = dbStore.findTenant(tenantId);
    if (!tenant) return null;

    if (!tenant.dishes) tenant.dishes = [];
    const newDish: BackendDish = {
      ...dish,
      id: dish.id || `dish-${Date.now()}`,
      inStock: dish.inStock ?? true
    };
    tenant.dishes.push(newDish);
    tenant.updatedAt = new Date().toISOString();
    return newDish;
  }

  public updateDish(tenantId: string, dishId: string, updates: Partial<BackendDish>): BackendDish | null {
    const tenant = dbStore.findTenant(tenantId);
    if (!tenant || !tenant.dishes) return null;

    const dishIndex = tenant.dishes.findIndex(d => d.id === dishId);
    if (dishIndex === -1) return null;

    tenant.dishes[dishIndex] = {
      ...tenant.dishes[dishIndex],
      ...updates
    };
    tenant.updatedAt = new Date().toISOString();
    return tenant.dishes[dishIndex];
  }

  public deleteDish(tenantId: string, dishId: string): boolean {
    const tenant = dbStore.findTenant(tenantId);
    if (!tenant || !tenant.dishes) return false;

    const initialLen = tenant.dishes.length;
    tenant.dishes = tenant.dishes.filter(d => d.id !== dishId);
    tenant.updatedAt = new Date().toISOString();
    return tenant.dishes.length < initialLen;
  }

  public addCategory(tenantId: string, category: BackendCategory): BackendCategory | null {
    const tenant = dbStore.findTenant(tenantId);
    if (!tenant) return null;

    if (!tenant.categories) tenant.categories = [];
    const newCat: BackendCategory = {
      ...category,
      id: category.id || `cat-${Date.now()}`
    };
    tenant.categories.push(newCat);
    tenant.updatedAt = new Date().toISOString();
    return newCat;
  }
}

export const menuService = new MenuService();
