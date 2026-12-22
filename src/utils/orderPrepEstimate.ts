import type { DispatchOrder } from '../context/MenuContext';
import type { Dish } from '../data/menuData';
import { parseOrderItemsSummary } from './receiptGenerator';

export interface HistoricalPrepStats {
  byDishId: Map<string, number>;
  byDishName: Map<string, number>;
  byCategoryId: Map<string, number>;
}

export interface ItemPrepEstimate {
  name: string;
  quantity: number;
  prepMinutes: number;
  categoryId: string;
  source: 'catalog' | 'historical-item' | 'historical-category' | 'category-baseline';
}

export interface OrderCompletionEstimate {
  avgItemPrepMinutes: number;
  estimatedPrepMinutes: number;
  estimatedCompletionDate: Date | null;
  formattedCompletionTime: string;
  actualCompletionTime: string | null;
  itemEstimates: ItemPrepEstimate[];
  itemCount: number;
  sourceSummary: 'Catalog Prep' | 'Kitchen History' | 'Category Baseline';
}

export const CATEGORY_BASE_PREP_MINUTES: Record<string, number> = {
  beverages: 5,
  sweets: 6,
  'snacks-starters': 10,
  breakfast: 12,
  'main-course': 18,
  'signature-kitchen': 15,
};

function normalizeItemName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\b\d+\s*(portions?|plates?|bowls?|glasses?|pcs?|x)\b/gi, '')
    .replace(/\(.*?\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parsePrepTimeMinutes(rawPrepTime?: string | number | null): number | null {
  if (typeof rawPrepTime === 'number' && Number.isFinite(rawPrepTime) && rawPrepTime > 0) {
    return Math.round(rawPrepTime);
  }
  if (typeof rawPrepTime === 'string') {
    const matches = rawPrepTime.match(/\d+(?:\.\d+)?/g);
    if (matches && matches.length > 0) {
      const nums = matches.map(Number).filter((n) => Number.isFinite(n) && n > 0);
      if (nums.length === 1) return Math.round(nums[0]);
      if (nums.length >= 2) {
        return Math.round((nums[0] + nums[1]) / 2);
      }
    }
  }
  return null;
}

export function inferCategoryIdForOrderItem(
  itemName: string,
  dishId?: string,
  dishes: Dish[] = []
): { categoryId: string; matchedDish?: Dish } {
  const normalized = normalizeItemName(itemName);

  if (dishId) {
    const byId = dishes.find((d) => d.id === dishId);
    if (byId) {
      return {
        categoryId: byId.category?.[0] || 'signature-kitchen',
        matchedDish: byId,
      };
    }
  }

  const byExact = dishes.find((d) => d.name.toLowerCase() === normalized);
  if (byExact) {
    return {
      categoryId: byExact.category?.[0] || 'signature-kitchen',
      matchedDish: byExact,
    };
  }

  const byFuzzy = dishes.find(
    (d) =>
      normalized.length >= 3 &&
      (d.name.toLowerCase().includes(normalized) || normalized.includes(d.name.toLowerCase()))
  );
  if (byFuzzy) {
    return {
      categoryId: byFuzzy.category?.[0] || 'signature-kitchen',
      matchedDish: byFuzzy,
    };
  }

  if (/(chai|coffee|lassi|thandai|sharbat|milk|juice|elixir|tea|chaas)/i.test(normalized)) {
    return { categoryId: 'beverages' };
  }
  if (/(kheer|halwa|laddu|ladoo|rabdi|jalebi|gulab|rasmalai|sweet|barfi|peda)/i.test(normalized)) {
    return { categoryId: 'sweets' };
  }
  if (/(samosa|pakora|chaat|tikki|soup|starter|snack|kachori|dhokla)/i.test(normalized)) {
    return { categoryId: 'snacks-starters' };
  }
  if (/(dosa|idli|poha|upma|vada|breakfast|tiffin|cheela)/i.test(normalized)) {
    return { categoryId: 'breakfast' };
  }
  if (/(thali|paneer|dal|sabzi|curry|khichdi|biryani|roti|naan|rice|paratha|poori)/i.test(normalized)) {
    return { categoryId: 'main-course' };
  }

  return { categoryId: 'signature-kitchen' };
}

/**
 * Aggregates historical completed order durations per dish & category so estimates
 * dynamically reflect actual kitchen station performance.
 */
export function buildHistoricalPrepStats(
  historicalOrders: DispatchOrder[] = [],
  dishes: Dish[] = []
): HistoricalPrepStats {
  const dishIdBuckets = new Map<string, { sum: number; count: number }>();
  const dishNameBuckets = new Map<string, { sum: number; count: number }>();
  const categoryBuckets = new Map<string, { sum: number; count: number }>();

  for (const order of historicalOrders) {
    if (order.status === 'cancelled') continue;
    const endIso = order.readyAt || order.completedAt;
    const startIso = order.prepStartedAt || order.createdAt;
    if (!endIso || !startIso) continue;

    const startMs = new Date(startIso).getTime();
    const endMs = new Date(endIso).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) continue;

    const durationMins = Math.max(2, Math.min(60, (endMs - startMs) / 60000));

    const items =
      Array.isArray(order.items) && order.items.length > 0
        ? order.items.map((it) => ({ name: it.name, dishId: it.dishId || it.id }))
        : parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount || 0).map((it) => ({
            name: it.name,
            dishId: undefined,
          }));

    for (const item of items) {
      const { categoryId, matchedDish } = inferCategoryIdForOrderItem(item.name, item.dishId, dishes);
      const normName = normalizeItemName(item.name);

      if (item.dishId || matchedDish?.id) {
        const key = item.dishId || matchedDish!.id;
        const curr = dishIdBuckets.get(key) || { sum: 0, count: 0 };
        curr.sum += durationMins;
        curr.count += 1;
        dishIdBuckets.set(key, curr);
      }

      if (normName) {
        const curr = dishNameBuckets.get(normName) || { sum: 0, count: 0 };
        curr.sum += durationMins;
        curr.count += 1;
        dishNameBuckets.set(normName, curr);
      }

      const catCurr = categoryBuckets.get(categoryId) || { sum: 0, count: 0 };
      catCurr.sum += durationMins;
      catCurr.count += 1;
      categoryBuckets.set(categoryId, catCurr);
    }
  }

  const toAvgMap = (src: Map<string, { sum: number; count: number }>) => {
    const out = new Map<string, number>();
    src.forEach((v, k) => {
      if (v.count > 0) out.set(k, Number((v.sum / v.count).toFixed(1)));
    });
    return out;
  };

  return {
    byDishId: toAvgMap(dishIdBuckets),
    byDishName: toAvgMap(dishNameBuckets),
    byCategoryId: toAvgMap(categoryBuckets),
  };
}

export function estimateItemPrepMinutes(
  item: { name: string; dishId?: string; quantity?: number; prepTime?: string | number },
  dishes: Dish[] = [],
  historicalStats?: HistoricalPrepStats
): ItemPrepEstimate {
  const quantity = Math.max(1, Number(item.quantity) || 1);
  const { categoryId, matchedDish } = inferCategoryIdForOrderItem(item.name, item.dishId, dishes);
  const normalized = normalizeItemName(item.name);

  let baseMinutes: number | null = parsePrepTimeMinutes(
    item.prepTime ?? matchedDish?.prepTime
  );
  let source: ItemPrepEstimate['source'] = 'catalog';

  if (baseMinutes === null && historicalStats) {
    const histDish =
      (item.dishId ? historicalStats.byDishId.get(item.dishId) : undefined) ??
      (matchedDish?.id ? historicalStats.byDishId.get(matchedDish.id) : undefined) ??
      (normalized ? historicalStats.byDishName.get(normalized) : undefined);

    if (histDish !== undefined) {
      baseMinutes = histDish;
      source = 'historical-item';
    } else {
      const histCat = historicalStats.byCategoryId.get(categoryId);
      if (histCat !== undefined) {
        baseMinutes = histCat;
        source = 'historical-category';
      }
    }
  }

  if (baseMinutes === null) {
    baseMinutes = CATEGORY_BASE_PREP_MINUTES[categoryId] ?? CATEGORY_BASE_PREP_MINUTES['signature-kitchen'];
    source = 'category-baseline';
  }

  // Parallel batch prep allowance: +1 min per 2 additional portions (capped at +4 mins)
  const batchOverhead = Math.min(4, Math.floor((quantity - 1) / 2));
  const prepMinutes = Number(Math.max(3, baseMinutes + batchOverhead).toFixed(1));

  return {
    name: item.name,
    quantity,
    prepMinutes,
    categoryId,
    source,
  };
}

function formatClockTime(date: Date): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Calculates an Estimated Completion Time for an order based on the average
 * preparation time across all items in that order.
 */
export function calculateOrderCompletionEstimate(
  order: DispatchOrder,
  dishes: Dish[] = [],
  historicalStats?: HistoricalPrepStats
): OrderCompletionEstimate {
  const rawItems: Array<{ name: string; dishId?: string; quantity: number; prepTime?: string | number }> =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items.map((item) => ({
          name: item.name,
          dishId: item.dishId || item.id,
          quantity: Math.max(1, Number(item.quantity) || 1),
          prepTime: (item as unknown as { prepTime?: string | number }).prepTime,
        }))
      : parseOrderItemsSummary(order.itemsSummary || '', order.totalAmount || 0).map((item) => ({
          name: item.name,
          dishId: undefined,
          quantity: Math.max(1, Number(item.quantity) || 1),
        }));

  const itemEstimates = rawItems.map((item) =>
    estimateItemPrepMinutes(item, dishes, historicalStats)
  );

  const itemCount = itemEstimates.reduce((sum, item) => sum + item.quantity, 0);

  const avgItemPrepMinutes =
    itemEstimates.length > 0
      ? Number(
          (
            itemEstimates.reduce((sum, item) => sum + item.prepMinutes, 0) /
            itemEstimates.length
          ).toFixed(1)
        )
      : CATEGORY_BASE_PREP_MINUTES['signature-kitchen'];

  const estimatedPrepMinutes = Math.max(4, Math.round(avgItemPrepMinutes));

  const baseTimestamp = order.prepStartedAt || order.createdAt;
  const parsedStart = baseTimestamp ? new Date(baseTimestamp) : null;
  const hasValidStart = parsedStart !== null && Number.isFinite(parsedStart.getTime());

  const estimatedCompletionDate = hasValidStart
    ? new Date(parsedStart!.getTime() + estimatedPrepMinutes * 60_000)
    : null;

  const formattedCompletionTime = estimatedCompletionDate
    ? formatClockTime(estimatedCompletionDate)
    : `~${estimatedPrepMinutes} mins`;

  const actualIso = order.readyAt || order.completedAt;
  const parsedActual = actualIso ? new Date(actualIso) : null;
  const actualCompletionTime =
    parsedActual && Number.isFinite(parsedActual.getTime())
      ? formatClockTime(parsedActual)
      : null;

  const hasCatalog = itemEstimates.some((i) => i.source === 'catalog');
  const hasHistorical = itemEstimates.some(
    (i) => i.source === 'historical-item' || i.source === 'historical-category'
  );
  const sourceSummary: OrderCompletionEstimate['sourceSummary'] = hasCatalog
    ? 'Catalog Prep'
    : hasHistorical
      ? 'Kitchen History'
      : 'Category Baseline';

  return {
    avgItemPrepMinutes,
    estimatedPrepMinutes,
    estimatedCompletionDate,
    formattedCompletionTime,
    actualCompletionTime,
    itemEstimates,
    itemCount,
    sourceSummary,
  };
}
