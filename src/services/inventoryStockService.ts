import type { IngredientStockItem } from '../data/inventoryAlerts';
import {
  subscribeToInventoryIngredients,
  upsertInventoryIngredientInFirestore
} from './firebaseSyncService';
import {
  createSeedInventoryIngredients,
  type TenantIngredientStockItem
} from '../utils/inventoryStockAnalytics';

const INVENTORY_CACHE_PREFIX = 'shk_ingredient_stock_v1_';

function getCacheKey(tenantId: string): string {
  return `${INVENTORY_CACHE_PREFIX}${tenantId || 'sri-harivansh'}`;
}

export function getCachedInventoryIngredients(
  tenantId: string
): TenantIngredientStockItem[] | null {
  try {
    const raw = localStorage.getItem(getCacheKey(tenantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedInventoryIngredients(
  tenantId: string,
  items: TenantIngredientStockItem[]
): void {
  try {
    localStorage.setItem(getCacheKey(tenantId), JSON.stringify(items));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getOrSeedInventoryIngredients(
  tenantId: string
): TenantIngredientStockItem[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const cached = getCachedInventoryIngredients(safeTenant);
  if (cached && cached.length > 0) return cached;
  const seeded = createSeedInventoryIngredients(safeTenant);
  saveCachedInventoryIngredients(safeTenant, seeded);
  return seeded;
}

function persistIngredientNonBlocking(
  tenantId: string,
  item: TenantIngredientStockItem
): void {
  void upsertInventoryIngredientInFirestore(tenantId, item).catch((err) => {
    console.warn('[InventoryStockService] Firestore sync skipped/deferred:', err);
  });
}

export function applyIngredientStockDelta(
  item: TenantIngredientStockItem,
  delta: number,
  actorName: string = 'Floor Manager',
  now: Date = new Date()
): TenantIngredientStockItem {
  const nextStock = Math.max(0, Number((item.currentStock + delta).toFixed(1)));
  const isRestock = delta > 0;
  const nowIso = now.toISOString();

  return {
    ...item,
    currentStock: nextStock,
    lastRestocked: isRestock ? 'Just now' : item.lastRestocked,
    updatedAt: nowIso,
    updatedBy: actorName
  };
}

export function restockIngredientItem(
  tenantId: string,
  currentList: TenantIngredientStockItem[],
  ingredientId: string,
  amount: number,
  actorName: string = 'Floor Manager'
): TenantIngredientStockItem[] {
  const safeAmount = Math.max(0.5, Number(amount) || 0);
  let updatedTarget: TenantIngredientStockItem | null = null;

  const nextList = (currentList || []).map((item) => {
    if (item.id !== ingredientId) return item;
    updatedTarget = applyIngredientStockDelta(item, safeAmount, actorName);
    return updatedTarget;
  });

  if (updatedTarget) {
    saveCachedInventoryIngredients(tenantId, nextList);
    persistIngredientNonBlocking(tenantId, updatedTarget);
  }
  return nextList;
}

export function deductIngredientItem(
  tenantId: string,
  currentList: TenantIngredientStockItem[],
  ingredientId: string,
  amount: number,
  actorName: string = 'Floor Manager'
): TenantIngredientStockItem[] {
  const safeAmount = Math.max(0.1, Number(amount) || 0);
  let updatedTarget: TenantIngredientStockItem | null = null;

  const nextList = (currentList || []).map((item) => {
    if (item.id !== ingredientId) return item;
    updatedTarget = applyIngredientStockDelta(item, -safeAmount, actorName);
    return updatedTarget;
  });

  if (updatedTarget) {
    saveCachedInventoryIngredients(tenantId, nextList);
    persistIngredientNonBlocking(tenantId, updatedTarget);
  }
  return nextList;
}

export function updateIngredientThresholds(
  tenantId: string,
  currentList: TenantIngredientStockItem[],
  ingredientId: string,
  minThreshold: number,
  criticalThreshold: number,
  actorName: string = 'Floor Manager'
): TenantIngredientStockItem[] {
  const safeMin = Math.max(0.5, Number(minThreshold) || 1);
  const safeCrit = Math.max(0, Math.min(safeMin, Number(criticalThreshold) || 0));
  const nowIso = new Date().toISOString();
  let updatedTarget: TenantIngredientStockItem | null = null;

  const nextList = (currentList || []).map((item) => {
    if (item.id !== ingredientId) return item;
    updatedTarget = {
      ...item,
      minThreshold: Number(safeMin.toFixed(1)),
      criticalThreshold: Number(safeCrit.toFixed(1)),
      updatedAt: nowIso,
      updatedBy: actorName
    };
    return updatedTarget;
  });

  if (updatedTarget) {
    saveCachedInventoryIngredients(tenantId, nextList);
    persistIngredientNonBlocking(tenantId, updatedTarget);
  }
  return nextList;
}

export interface AddTrackedIngredientInput {
  name: string;
  category: IngredientStockItem['category'];
  currentStock: number;
  unit: IngredientStockItem['unit'];
  minThreshold: number;
  criticalThreshold: number;
  supplierName?: string;
  affectedDishes?: string[];
}

export function addTrackedIngredientItem(
  tenantId: string,
  currentList: TenantIngredientStockItem[],
  input: AddTrackedIngredientInput,
  actorName: string = 'Floor Manager',
  now: Date = new Date()
): TenantIngredientStockItem[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const nowIso = now.toISOString();
  const safeMin = Math.max(0.5, Number(input.minThreshold) || 5);
  const safeCrit = Math.max(0, Math.min(safeMin, Number(input.criticalThreshold) || 1));
  const safeStock = Math.max(0, Number(input.currentStock) || 0);
  const slugName = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);

  const created: TenantIngredientStockItem = {
    id: `${safeTenant}_${slugName || 'ing'}_${now.getTime()}`.slice(0, 120),
    tenantId: safeTenant,
    name: input.name.trim(),
    category: input.category,
    currentStock: Number(safeStock.toFixed(1)),
    unit: input.unit,
    minThreshold: Number(safeMin.toFixed(1)),
    criticalThreshold: Number(safeCrit.toFixed(1)),
    reorderQuantity: Math.max(1, Math.round(safeMin * 1.5)),
    affectedDishes: (input.affectedDishes || []).filter(Boolean),
    supplierName: input.supplierName?.trim() || 'Preferred Kitchen Vendor',
    lastRestocked: 'Initial entry',
    updatedAt: nowIso,
    updatedBy: actorName
  };

  const nextList = [created, ...(currentList || [])];
  saveCachedInventoryIngredients(safeTenant, nextList);
  persistIngredientNonBlocking(safeTenant, created);
  return nextList;
}

export { subscribeToInventoryIngredients };
