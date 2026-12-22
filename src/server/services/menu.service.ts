import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc 
} from 'firebase/firestore';
import { db } from '../config/firebase';

export interface Category {
  id: string;
  name: string;
  hindiName?: string;
  description: string;
  displayOrder?: number;
  isActive?: boolean;
}

export interface Dish {
  id: string;
  name: string;
  hindiName?: string;
  category: string;
  price: number;
  inStock: boolean;
  dietary?: string;
  isSignature?: boolean;
  spiciness?: number;
  description?: string;
  image?: string;
}

export interface TenantMenuData {
  tenantId: string;
  restaurantName: string;
  tagline?: string;
  categories: Category[];
  dishes: Dish[];
  updatedAt?: string;
}

// In-memory cache seeded with default Sri Harivansh Kitchens menu
const menuCache: Map<string, TenantMenuData> = new Map();

// Seed initial default cache for instant responsiveness
menuCache.set('sri-harivansh', {
  tenantId: 'sri-harivansh',
  restaurantName: 'Sri Harivansh Kitchens',
  tagline: 'Sattvic Food. Pure Soul.',
  categories: [
    { id: 'main-course', name: 'Main Course & Royal Thalis', description: 'Slow-simmered regional curries and thalis.' },
    { id: 'breakfast', name: 'Morning Breakfast & Tiffins', description: 'Freshly steamed fermented lentil cakes and crepes.' },
    { id: 'snacks-starters', name: 'Snacks & Starters', description: 'Crisp savouries and soothing warm digestive broths.' },
    { id: 'sweets', name: 'Artisan Sweets & Desserts', description: 'Sacred temple offerings and date-palm confections.' },
    { id: 'beverages', name: 'Divine Beverages & Elixirs', description: 'Digestive herb-infused coolers and saffron milk.' }
  ],
  dishes: [
    {
      id: 'shk-1',
      name: 'Royal Rajasthani Baati Thali',
      hindiName: 'राजसी दाल बाटी चूरमा थाली',
      category: 'main-course',
      price: 499,
      inStock: true,
      dietary: 'Sattvic · Pure Desi Ghee',
      isSignature: true,
      spiciness: 1,
      description: 'Five wood-fired wheat baatis soaked in Gir cow ghee, Panchmel dal, garlic-free gatte ki sabzi, and churma.'
    },
    {
      id: 'shk-2',
      name: 'Kathiyawadi Undhiyu & Bajra Rotla',
      hindiName: 'काठियावाड़ी उंधियू एवं बाजरा रोटला',
      category: 'main-course',
      price: 380,
      inStock: true,
      dietary: 'Sattvic · Clay Pot Cooked',
      isSignature: true,
      spiciness: 2,
      description: 'Winter roots and methi muthiya slow cooked in earthen pots with cold-pressed sesame oil.'
    },
    {
      id: 'shk-3',
      name: 'Kesar Pista Basundi with Malpua',
      hindiName: 'केसर पिस्ता बासुंदी एवं मालपुआ',
      category: 'sweets',
      price: 190,
      inStock: false,
      dietary: 'Strict Jain · A2 Gir Cow Milk',
      isSignature: false,
      spiciness: 0,
      description: 'Thickened saffron milk slow reduced for 4 hours with Rabdi topped on crisp fennel-infused malpua.'
    }
  ]
});

export class MenuService {
  /**
   * Retrieve full menu hierarchy for tenant
   */
  public async getMenu(tenantId: string): Promise<TenantMenuData | null> {
    if (menuCache.has(tenantId)) {
      return menuCache.get(tenantId)!;
    }

    try {
      const docRef = doc(db, 'tenants', tenantId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as any;
        const menuData: TenantMenuData = {
          tenantId,
          restaurantName: data.name || tenantId,
          tagline: data.tagline,
          categories: data.categories || [],
          dishes: data.dishes || []
        };
        menuCache.set(tenantId, menuData);
        return menuData;
      }
    } catch (err) {
      console.warn('[MenuService] Firestore getMenu fallback:', err);
    }

    // Default fallback
    return menuCache.get('sri-harivansh') || null;
  }

  /**
   * Toggle 86 (Out of stock) availability in real-time
   */
  public async toggleDishStock(tenantId: string, dishId: string, inStock: boolean): Promise<boolean> {
    const menu = await this.getMenu(tenantId);
    if (!menu) return false;

    const dish = menu.dishes.find(d => d.id === dishId);
    if (!dish) return false;

    dish.inStock = inStock;
    menu.updatedAt = new Date().toISOString();
    menuCache.set(tenantId, menu);

    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        dishes: menu.dishes,
        updatedAt: menu.updatedAt
      });
    } catch (err) {
      console.warn('[MenuService] Firestore 86 sync warning:', err);
    }

    return true;
  }

  /**
   * Add a dish to a tenant menu
   */
  public async addDish(tenantId: string, dish: Dish): Promise<Dish | null> {
    const menu = await this.getMenu(tenantId);
    if (!menu) return null;

    const newDish: Dish = {
      ...dish,
      id: dish.id || `dish-${Date.now()}`,
      inStock: dish.inStock !== false
    };

    menu.dishes.push(newDish);
    menu.updatedAt = new Date().toISOString();
    menuCache.set(tenantId, menu);

    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        dishes: menu.dishes,
        updatedAt: menu.updatedAt
      });
    } catch (err) {
      console.warn('[MenuService] Firestore addDish notice:', err);
    }

    return newDish;
  }

  /**
   * Update dish details
   */
  public async updateDish(tenantId: string, dishId: string, updates: Partial<Dish>): Promise<Dish | null> {
    const menu = await this.getMenu(tenantId);
    if (!menu) return null;

    const index = menu.dishes.findIndex(d => d.id === dishId);
    if (index === -1) return null;

    menu.dishes[index] = {
      ...menu.dishes[index],
      ...updates
    };
    menu.updatedAt = new Date().toISOString();
    menuCache.set(tenantId, menu);

    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        dishes: menu.dishes,
        updatedAt: menu.updatedAt
      });
    } catch (err) {
      console.warn('[MenuService] Firestore updateDish notice:', err);
    }

    return menu.dishes[index];
  }

  /**
   * Delete a dish from tenant menu
   */
  public async deleteDish(tenantId: string, dishId: string): Promise<boolean> {
    const menu = await this.getMenu(tenantId);
    if (!menu) return false;

    const initialLen = menu.dishes.length;
    menu.dishes = menu.dishes.filter(d => d.id !== dishId);
    menu.updatedAt = new Date().toISOString();
    menuCache.set(tenantId, menu);

    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        dishes: menu.dishes,
        updatedAt: menu.updatedAt
      });
    } catch (err) {
      console.warn('[MenuService] Firestore deleteDish notice:', err);
    }

    return menu.dishes.length < initialLen;
  }

  /**
   * Add a new category
   */
  public async addCategory(tenantId: string, category: Category): Promise<Category | null> {
    const menu = await this.getMenu(tenantId);
    if (!menu) return null;

    const newCategory: Category = {
      ...category,
      id: category.id || `cat-${Date.now()}`
    };

    menu.categories.push(newCategory);
    menu.updatedAt = new Date().toISOString();
    menuCache.set(tenantId, menu);

    try {
      const tenantRef = doc(db, 'tenants', tenantId);
      await updateDoc(tenantRef, {
        categories: menu.categories,
        updatedAt: menu.updatedAt
      });
    } catch (err) {
      console.warn('[MenuService] Firestore addCategory notice:', err);
    }

    return newCategory;
  }
}

export const menuService = new MenuService();
