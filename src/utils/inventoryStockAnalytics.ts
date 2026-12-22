import { DEFAULT_KEY_INGREDIENTS, type IngredientStockItem } from '../data/inventoryAlerts';

export type IngredientAlertSeverity = 'critical' | 'low' | 'optimal';

export interface TenantIngredientStockItem extends IngredientStockItem {
  tenantId: string;
  reorderQuantity?: number;
  supplierName?: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface EvaluatedIngredientStock extends TenantIngredientStockItem {
  alertLevel: IngredientAlertSeverity;
  isCritical: boolean;
  isLow: boolean;
  isBelowThreshold: boolean;
  percentOfThreshold: number;
  shortageToThreshold: number;
  recommendedRestockQty: number;
}

export interface InventoryAlertSummary {
  totalTracked: number;
  criticalCount: number;
  lowCount: number;
  belowThresholdCount: number;
  optimalCount: number;
  affectedDishesCount: number;
  healthPct: number;
}

export function evaluateIngredientStock(
  item: TenantIngredientStockItem
): EvaluatedIngredientStock {
  const safeMin = Math.max(0.1, Number(item.minThreshold) || 1);
  const safeCritical = Math.max(0, Math.min(safeMin, Number(item.criticalThreshold) || 0));
  const safeCurrent = Math.max(0, Number(item.currentStock) || 0);

  const isCritical = safeCurrent <= safeCritical;
  const isLow = !isCritical && safeCurrent < safeMin;
  const isBelowThreshold = isCritical || isLow;

  const alertLevel: IngredientAlertSeverity = isCritical
    ? 'critical'
    : isLow
    ? 'low'
    : 'optimal';

  const percentOfThreshold = Math.min(200, Math.max(0, Math.round((safeCurrent / safeMin) * 100)));
  const shortageToThreshold = Number(Math.max(0, safeMin - safeCurrent).toFixed(1));
  const defaultBufferQty = Math.ceil(safeMin * 1.5 - safeCurrent);
  const recommendedRestockQty = Math.max(
    1,
    Math.round(Number(item.reorderQuantity) || defaultBufferQty || safeMin)
  );

  return {
    ...item,
    currentStock: Number(safeCurrent.toFixed(1)),
    minThreshold: Number(safeMin.toFixed(1)),
    criticalThreshold: Number(safeCritical.toFixed(1)),
    alertLevel,
    isCritical,
    isLow,
    isBelowThreshold,
    percentOfThreshold,
    shortageToThreshold,
    recommendedRestockQty
  };
}

export function summarizeIngredientInventory(items: TenantIngredientStockItem[]): {
  evaluatedItems: EvaluatedIngredientStock[];
  summary: InventoryAlertSummary;
} {
  const evaluated = (items || []).map(evaluateIngredientStock);

  const severityOrder: Record<IngredientAlertSeverity, number> = {
    critical: 0,
    low: 1,
    optimal: 2
  };

  evaluated.sort((a, b) => {
    const orderDiff = severityOrder[a.alertLevel] - severityOrder[b.alertLevel];
    if (orderDiff !== 0) return orderDiff;
    return a.percentOfThreshold - b.percentOfThreshold;
  });

  const criticalCount = evaluated.filter((i) => i.isCritical).length;
  const lowCount = evaluated.filter((i) => i.isLow).length;
  const belowThresholdCount = criticalCount + lowCount;
  const optimalCount = evaluated.filter((i) => !i.isBelowThreshold).length;

  const affectedDishSet = new Set<string>();
  evaluated
    .filter((i) => i.isBelowThreshold)
    .forEach((i) => {
      (i.affectedDishes || []).forEach((dish) => affectedDishSet.add(dish));
    });

  const totalTracked = evaluated.length;
  const healthPct = totalTracked > 0 ? Math.round((optimalCount / totalTracked) * 100) : 100;

  return {
    evaluatedItems: evaluated,
    summary: {
      totalTracked,
      criticalCount,
      lowCount,
      belowThresholdCount,
      optimalCount,
      affectedDishesCount: affectedDishSet.size,
      healthPct
    }
  };
}

export function createSeedInventoryIngredients(
  tenantId: string,
  referenceNow: Date | string = new Date()
): TenantIngredientStockItem[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const nowIso = new Date(referenceNow).toISOString();

  return DEFAULT_KEY_INGREDIENTS.map((item) => ({
    ...item,
    id: `${safeTenant}_${item.id}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
    tenantId: safeTenant,
    reorderQuantity: Math.max(5, Math.round(item.minThreshold * 1.2)),
    supplierName:
      item.category === 'Dairy & Ghee'
        ? 'Vrindavan Gau-Shala Dairy'
        : item.category === 'Spices & Aromatics'
        ? 'Pampore & Idukki Spice Guild'
        : 'Satvik Harvest Wholesale',
    updatedAt: nowIso,
    updatedBy: 'Inventory Seed'
  }));
}

export function buildRestockOrderCsv(
  items: EvaluatedIngredientStock[],
  restaurantName: string = 'Sri Harivansh Kitchens'
): string {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const headers = [
    'Restaurant',
    'Ingredient',
    'Category',
    'Alert Level',
    'Current Stock',
    'Min Threshold',
    'Critical Threshold',
    'Unit',
    'Recommended Reorder Qty',
    'Supplier',
    'Affected Dishes'
  ];

  const rows = items.map((i) =>
    [
      escape(restaurantName),
      escape(i.name),
      escape(i.category),
      escape(i.alertLevel.toUpperCase()),
      i.currentStock,
      i.minThreshold,
      i.criticalThreshold,
      escape(i.unit),
      i.recommendedRestockQty,
      escape(i.supplierName || 'Preferred Kitchen Vendor'),
      escape((i.affectedDishes || []).join(' | '))
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}

export function downloadLowStockRestockCsv(
  items: EvaluatedIngredientStock[],
  restaurantName: string = 'Sri Harivansh Kitchens'
): string {
  const targetItems = items.filter((i) => i.isBelowThreshold);
  const csv = buildRestockOrderCsv(targetItems.length > 0 ? targetItems : items, restaurantName);
  const slug = restaurantName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const filename = `${slug || 'kitchen'}_low_stock_restock_${new Date().toISOString().slice(0, 10)}.csv`;

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  return filename;
}
