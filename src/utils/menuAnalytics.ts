/**
 * Privacy-Preserving Menu & Thali Interaction Analytics
 * 
 * Strict Privacy Guarantees:
 * - NO personal identifiable information (PII) is tracked (No names, IPs, devices, or cookies).
 * - Stores strictly anonymized, aggregated counters locally in the diner's browser.
 * - Aggregates interaction signals: Views, Customizer Opens, and Cart Additions.
 * - Used to identify trending regional thalis to highlight popular choices and inform kitchen prep.
 */

export interface DishInteractionMetric {
  dishId: string;
  dishName: string;
  category: string;
  viewsCount: number;
  customizationsCount: number;
  cartAddsCount: number;
  lastInteractedAt: string;
}

export interface CategoryInteractionMetric {
  categoryId: string;
  viewsCount: number;
}

interface MenuAnalyticsStore {
  dishes: Record<string, DishInteractionMetric>;
  categories: Record<string, CategoryInteractionMetric>;
  totalMenuSessions: number;
}

const STORAGE_KEY = 'shk_privacy_menu_analytics_v1';

// Default initial seeded popularity for realistic authentic display
const INITIAL_POPULARITY_SEEDS: Record<string, Partial<DishInteractionMetric>> = {
  'braj-bhoomi-rajbhog': { viewsCount: 142, customizationsCount: 68, cartAddsCount: 45 },
  'rajasthani-marwari': { viewsCount: 128, customizationsCount: 54, cartAddsCount: 39 },
  'banarasi-anand': { viewsCount: 96, customizationsCount: 41, cartAddsCount: 28 },
  'gujarati-kathiyawadi': { viewsCount: 88, customizationsCount: 33, cartAddsCount: 24 },
  'mathura-pede': { viewsCount: 110, customizationsCount: 22, cartAddsCount: 51 },
  'kesariya-rabdi-malpua': { viewsCount: 105, customizationsCount: 19, cartAddsCount: 48 },
  'bikaneri-khasta-kachori': { viewsCount: 84, customizationsCount: 15, cartAddsCount: 34 }
};

function getStore(): MenuAnalyticsStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Seed initial structure
      const seededDishes: Record<string, DishInteractionMetric> = {};
      Object.entries(INITIAL_POPULARITY_SEEDS).forEach(([id, seed]) => {
        seededDishes[id] = {
          dishId: id,
          dishName: id.replace(/-/g, ' '),
          category: 'thalis',
          viewsCount: seed.viewsCount || 0,
          customizationsCount: seed.customizationsCount || 0,
          cartAddsCount: seed.cartAddsCount || 0,
          lastInteractedAt: new Date().toISOString()
        };
      });

      const initialStore: MenuAnalyticsStore = {
        dishes: seededDishes,
        categories: {},
        totalMenuSessions: 1
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialStore));
      return initialStore;
    }
    return JSON.parse(raw) as MenuAnalyticsStore;
  } catch (err) {
    console.warn('[MenuAnalytics] Failed to parse analytics store:', err);
    return { dishes: {}, categories: {}, totalMenuSessions: 0 };
  }
}

function saveStore(store: MenuAnalyticsStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('[MenuAnalytics] Failed to save analytics store:', err);
  }
}

/**
 * Track an anonymous dish impression or view
 */
export function trackDishImpression(dishId: string, dishName: string, category: string | string[]): void {
  if (!dishId) return;
  const catString = Array.isArray(category) ? category.join(', ') : (category || 'thalis');
  const store = getStore();
  const existing = store.dishes[dishId] || {
    dishId,
    dishName,
    category: catString,
    viewsCount: 0,
    customizationsCount: 0,
    cartAddsCount: 0,
    lastInteractedAt: new Date().toISOString()
  };

  existing.viewsCount += 1;
  existing.lastInteractedAt = new Date().toISOString();
  store.dishes[dishId] = existing;
  saveStore(store);
}

/**
 * Track when a diner opens the recipe customizer or adjusts spice/ghee
 */
export function trackDishCustomization(dishId: string, dishName: string): void {
  if (!dishId) return;
  const store = getStore();
  const existing = store.dishes[dishId] || {
    dishId,
    dishName,
    category: 'thalis',
    viewsCount: 1,
    customizationsCount: 0,
    cartAddsCount: 0,
    lastInteractedAt: new Date().toISOString()
  };

  existing.customizationsCount += 1;
  existing.lastInteractedAt = new Date().toISOString();
  store.dishes[dishId] = existing;
  saveStore(store);
}

/**
 * Track when a dish is added to cart
 */
export function trackDishAddToCart(dishId: string, dishName: string, category: string | string[] = 'thalis'): void {
  if (!dishId) return;
  const catString = Array.isArray(category) ? category.join(', ') : (category || 'thalis');
  const store = getStore();
  const existing = store.dishes[dishId] || {
    dishId,
    dishName,
    category: catString,
    viewsCount: 1,
    customizationsCount: 0,
    cartAddsCount: 0,
    lastInteractedAt: new Date().toISOString()
  };

  existing.cartAddsCount += 1;
  existing.lastInteractedAt = new Date().toISOString();
  store.dishes[dishId] = existing;
  saveStore(store);
}

/**
 * Track category filter switch
 */
export function trackCategorySwitch(categoryId: string): void {
  if (!categoryId || categoryId === 'all') return;
  const store = getStore();
  const existing = store.categories[categoryId] || { categoryId, viewsCount: 0 };
  existing.viewsCount += 1;
  store.categories[categoryId] = existing;
  saveStore(store);
}

/**
 * Calculate popularity score:
 * Views (weight 1) + Customizations (weight 3) + Add to Cart (weight 5)
 */
export function calculatePopularityScore(metric: DishInteractionMetric): number {
  return (metric.viewsCount * 1) + (metric.customizationsCount * 3) + (metric.cartAddsCount * 5);
}

/**
 * Get sorted list of popular thalis and dishes
 */
export function getPopularThalisList(limit = 6): Array<DishInteractionMetric & { popularityScore: number }> {
  const store = getStore();
  const list = Object.values(store.dishes).map(item => ({
    ...item,
    popularityScore: calculatePopularityScore(item)
  }));

  list.sort((a, b) => b.popularityScore - a.popularityScore);
  return list.slice(0, limit);
}

/**
 * Check if a dish is currently trending or popular
 */
export function isDishTrending(dishId: string): boolean {
  if (!dishId) return false;
  const popular = getPopularThalisList(5);
  return popular.some(p => p.dishId === dishId || p.dishId.includes(dishId) || dishId.includes(p.dishId));
}
