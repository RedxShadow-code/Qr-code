import { devLog } from '../utils/safeExternalLink';
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  Unsubscribe
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { Dish, MenuCategoryMeta, menuData, MENU_CATEGORIES_META } from '../data/menuData';
import { SEED_TENANTS, TenantAccount } from '../data/tenantPresets';
import { DispatchOrder } from '../context/MenuContext';
import type { StaffShiftRecord } from '../utils/employeeShiftAnalytics';
import type { CustomerFeedbackRecord } from '../utils/customerFeedbackAnalytics';
import type { TenantIngredientStockItem } from '../utils/inventoryStockAnalytics';
import {
  isValidHHMM,
  normalizeAllowedDayparts,
  createDefaultMealWindows,
  type MenuDaypartId,
  type MenuVisibilityScheduleConfig,
  type VisibilityRuleEntry
} from '../utils/menuScheduling';
import {
  type LoyaltyMemberRecord,
  computeLoyaltyTier,
  normalizePhoneKey
} from '../utils/loyaltyEngine';

export interface FirebaseSyncStatus {
  isConnected: boolean;
  isSeeded: boolean;
  lastSyncedAt: Date | null;
  activeTenantId: string;
  totalDishesCount: number;
  totalCategoriesCount: number;
  isSyncing: boolean;
  error: string | null;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const DEFAULT_TENANT_ID = 'sri-harivansh';

/**
 * Migration & Seeding:
 * Moves all authentic initial cards, categories, and tenant configurations into live Firestore.
 * Ensures the database is populated with real records so hardcoded fake data is fully replaced.
 */
export async function seedFirestoreIfEmpty(): Promise<{ seeded: boolean; dishesCount: number; categoriesCount: number }> {
  try {
    const dishesColRef = collection(db, 'tenants', DEFAULT_TENANT_ID, 'dishes');
    const existingDishesSnapshot = await getDocs(dishesColRef);

    // If dishes already exist in Firestore, database is already seeded
    if (!existingDishesSnapshot.empty) {
      devLog(`[Firebase Sync] Firestore already contains ${existingDishesSnapshot.size} dishes for ${DEFAULT_TENANT_ID}. Skipping re-seed.`);
      return {
        seeded: false,
        dishesCount: existingDishesSnapshot.size,
        categoriesCount: MENU_CATEGORIES_META.length
      };
    }

    devLog('[Firebase Sync] Database is empty. Migrating all categories, dish cards, and tenant profiles to Firestore...');

    // 1. Seed Tenants
    for (const tenant of SEED_TENANTS) {
      const tenantDocRef = doc(db, 'tenants', tenant.id);
      await setDoc(tenantDocRef, {
        ...tenant,
        restaurantId: tenant.id,
        tenantId: tenant.id,
        status: tenant.status || 'active',
        updatedAt: new Date().toISOString()
      }, { merge: true });
    }

    // 2. Seed Menu Categories
    const categoriesColRef = collection(db, 'tenants', DEFAULT_TENANT_ID, 'categories');
    for (let i = 0; i < MENU_CATEGORIES_META.length; i++) {
      const cat = MENU_CATEGORIES_META[i];
      const catDocRef = doc(categoriesColRef, cat.id);
      await setDoc(catDocRef, {
        id: cat.id,
        tenantId: DEFAULT_TENANT_ID,
        restaurantId: DEFAULT_TENANT_ID,
        name: cat.name,
        hindiName: cat.hindiName || '',
        description: cat.description || '',
        subcategories: cat.subcategories || [],
        displayOrder: i + 1,
        isActive: true,
        updatedAt: new Date().toISOString()
      });
    }

    // 3. Seed Dishes (Cards with authentic details, ingredients, prices, availability)
    let seededDishCount = 0;
    for (const dish of menuData) {
      const dishDocRef = doc(dishesColRef, dish.id);
      await setDoc(dishDocRef, {
        ...dish,
        tenantId: DEFAULT_TENANT_ID,
        restaurantId: DEFAULT_TENANT_ID,
        isAvailable: dish.isAvailable !== false,
        updatedAt: new Date().toISOString()
      });
      seededDishCount++;
    }

    devLog(`[Firebase Sync] Successfully migrated ${seededDishCount} dishes and ${MENU_CATEGORIES_META.length} categories to Firestore.`);

    return {
      seeded: true,
      dishesCount: seededDishCount,
      categoriesCount: MENU_CATEGORIES_META.length
    };
  } catch (error) {
    console.warn('[Firebase Sync] Note on Firestore seeding:', error instanceof Error ? error.message : error);
    return {
      seeded: false,
      dishesCount: 0,
      categoriesCount: 0
    };
  }
}

/**
 * Real-time Firestore Subscription for Dishes
 */
export function subscribeToDishes(
  tenantId: string,
  onDishesUpdated: (dishes: Dish[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const dishesColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes');
  
  return onSnapshot(
    dishesColRef,
    (snapshot) => {
      const liveDishes: Dish[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        liveDishes.push({
          id: docSnap.id,
          name: data.name || '',
          region: data.region || 'Braj Heritage',
          category: Array.isArray(data.category) ? data.category : [data.category || 'main-course'],
          subcategory: data.subcategory || '',
          tags: Array.isArray(data.tags) ? data.tags : ['no-onion-garlic'],
          description: data.description || '',
          price: Number(data.price) || 0,
          components: Array.isArray(data.components) ? data.components : [],
          hasSpiceLevel: Boolean(data.hasSpiceLevel),
          hasSweetnessLevel: Boolean(data.hasSweetnessLevel),
          isAvailable: data.isAvailable !== false,
          isActive: data.isActive !== false,
          spiceLevel: data.spiceLevel || 'Mild',
          image: data.image || null,
          images: Array.isArray(data.images) ? data.images : (data.image ? [data.image] : []),
          soldThisMonth: data.soldThisMonth || 0,
          soldPrevMonth: data.soldPrevMonth || 0,
          totalSold: data.totalSold || 0,
          stockCount: data.stockCount !== undefined ? Number(data.stockCount) : undefined,
          lowStockThreshold: data.lowStockThreshold !== undefined ? Number(data.lowStockThreshold) : 5
        });
      });
      // Always pass the dishes for this specific tenant (even if empty, to prevent data leak from other tenants!)
      onDishesUpdated(liveDishes);
    },
    (err) => {
      console.warn('[Firebase Sync] Dishes subscription listener error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Fetch Current Menu Dishes directly from Firestore
 */
export async function fetchDishesFromFirestore(tenantId: string): Promise<Dish[]> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes`;
  try {
    const dishesColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes');
    const snapshot = await getDocs(dishesColRef);
    const liveDishes: Dish[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      liveDishes.push({
        id: docSnap.id,
        name: data.name || '',
        region: data.region || 'Braj Heritage',
        category: Array.isArray(data.category) ? data.category : [data.category || 'main-course'],
        subcategory: data.subcategory || '',
        tags: Array.isArray(data.tags) ? data.tags : ['no-onion-garlic'],
        description: data.description || '',
        price: Number(data.price) || 0,
        components: Array.isArray(data.components) ? data.components : [],
        hasSpiceLevel: Boolean(data.hasSpiceLevel),
        hasSweetnessLevel: Boolean(data.hasSweetnessLevel),
        isAvailable: data.isAvailable !== false,
        isActive: data.isActive !== false,
        spiceLevel: data.spiceLevel || 'Mild',
        image: data.image || null,
        images: Array.isArray(data.images) ? data.images : (data.image ? [data.image] : []),
        soldThisMonth: data.soldThisMonth || 0,
        soldPrevMonth: data.soldPrevMonth || 0,
        totalSold: data.totalSold || 0
      });
    });
    return liveDishes;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Real-time Firestore Subscription for Categories
 */
export function subscribeToCategories(
  tenantId: string,
  onCategoriesUpdated: (categories: MenuCategoryMeta[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const catColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'categories');
  
  return onSnapshot(
    catColRef,
    (snapshot) => {
      const liveCats: MenuCategoryMeta[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        liveCats.push({
          id: docSnap.id,
          name: data.name || '',
          hindiName: data.hindiName || '',
          description: data.description || '',
          subcategories: Array.isArray(data.subcategories) ? data.subcategories : [],
          isAvailable: data.isAvailable !== false
        });
      });
      // Always pass categories for this specific tenant
      onCategoriesUpdated(liveCats);
    },
    (err) => {
      console.warn('[Firebase Sync] Categories subscription listener error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Real-time Firestore Subscription for Tenants
 */
export function subscribeToTenants(
  onTenantsUpdated: (tenants: TenantAccount[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const tenantsColRef = collection(db, 'tenants');
  
  return onSnapshot(
    tenantsColRef,
    (snapshot) => {
      if (!snapshot.empty) {
        const liveTenants: TenantAccount[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as TenantAccount;
          liveTenants.push({
            ...data,
            id: docSnap.id
          });
        });
        onTenantsUpdated(liveTenants);
      }
    },
    (err) => {
      console.warn('[Firebase Sync] Tenants subscription error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Real-time Firestore Subscription for Orders
 */
export function subscribeToOrders(
  tenantId: string,
  onOrdersUpdated: (orders: DispatchOrder[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const ordersColRef = collection(db, 'tenants', effectiveTenant, 'orders');

  return onSnapshot(
    ordersColRef,
    (snapshot) => {
      const liveOrders: DispatchOrder[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DispatchOrder;
        // Verify tenant boundary to prevent cross-tenant order leaks
        if (!data.tenantId || data.tenantId === effectiveTenant) {
          liveOrders.push({
            ...data,
            id: docSnap.id,
            tenantId: data.tenantId || effectiveTenant
          });
        }
      });
      onOrdersUpdated(liveOrders);
    },
    (err) => {
      console.warn('[Firebase Sync] Orders subscription error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Real-time Firestore Subscription for Completed / Delivered Orders (Chronological)
 */
export function subscribeToCompletedOrders(
  tenantId: string,
  onCompletedOrdersUpdated: (orders: DispatchOrder[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const ordersColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'orders');

  return onSnapshot(
    ordersColRef,
    (snapshot) => {
      const completed: DispatchOrder[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DispatchOrder;
        if (data.status === 'delivered' || (data.status as string) === 'completed') {
          completed.push({
            ...data,
            id: docSnap.id
          });
        }
      });
      // Sort chronologically (newest first)
      completed.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      onCompletedOrdersUpdated(completed);
    },
    (err) => {
      console.warn('[Firebase Sync] Completed orders subscription error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Directly fetch chronological list of completed orders from Firestore
 */
export async function fetchCompletedOrdersFromFirestore(tenantId: string): Promise<DispatchOrder[]> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/orders`;
  try {
    const ordersColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'orders');
    const snapshot = await getDocs(ordersColRef);
    const completedOrders: DispatchOrder[] = [];

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as DispatchOrder;
      if (data.status === 'delivered' || (data.status as string) === 'completed') {
        completedOrders.push({
          ...data,
          id: docSnap.id
        });
      }
    });

    // Chronological sort: newest first
    completedOrders.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return completedOrders;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

/**
 * Directly fetch all orders (active & completed) from Firestore for analytics aggregation
 */
export async function fetchAllOrdersFromFirestore(tenantId: string): Promise<DispatchOrder[]> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/orders`;
  try {
    const ordersColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'orders');
    const snapshot = await getDocs(ordersColRef);
    const allOrders: DispatchOrder[] = [];

    snapshot.forEach((docSnap) => {
      const data = docSnap.data() as DispatchOrder;
      allOrders.push({
        ...data,
        id: docSnap.id
      });
    });

    // Chronological sort: newest first
    allOrders.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    return allOrders;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

/**
 * Real-time subscription to all orders for live analytics
 */
export function subscribeToAllOrders(
  tenantId: string,
  onAllOrdersUpdated: (orders: DispatchOrder[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const ordersColRef = collection(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'orders');

  return onSnapshot(
    ordersColRef,
    (snapshot) => {
      const orders: DispatchOrder[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as DispatchOrder;
        orders.push({
          ...data,
          id: docSnap.id
        });
      });
      orders.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      onAllOrdersUpdated(orders);
    },
    (err) => {
      console.warn('[Firebase Sync] All orders subscription error:', err);
      if (onError) onError(err);
    }
  );
}

// ----------------------------------------------------------------------
// Write Operations directly to Firestore
// ----------------------------------------------------------------------

export async function saveDishToFirestore(tenantId: string, dish: Dish): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes/${dish.id}`;
  try {
    const dishRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes', dish.id);
    await setDoc(dishRef, {
      ...dish,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateDishAvailabilityInFirestore(tenantId: string, dishId: string, isAvailable: boolean, fallbackDish?: Dish): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes/${dishId}`;
  try {
    const dishRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes', dishId);
    const data: Record<string, any> = {
      isAvailable,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    };
    if (fallbackDish) {
      Object.assign(data, fallbackDish, { 
        isAvailable, 
        tenantId: tenantId || DEFAULT_TENANT_ID,
        restaurantId: tenantId || DEFAULT_TENANT_ID,
        updatedAt: new Date().toISOString() 
      });
    }
    await setDoc(dishRef, data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDishActiveStatusInFirestore(tenantId: string, dishId: string, isActive: boolean, fallbackDish?: Dish): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes/${dishId}`;
  try {
    const dishRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes', dishId);
    const data: Record<string, any> = {
      isActive,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    };
    if (fallbackDish) {
      Object.assign(data, fallbackDish, { 
        isActive, 
        tenantId: tenantId || DEFAULT_TENANT_ID,
        restaurantId: tenantId || DEFAULT_TENANT_ID,
        updatedAt: new Date().toISOString() 
      });
    }
    await setDoc(dishRef, data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDishDetailsInFirestore(
  tenantId: string, 
  dishId: string, 
  details: Partial<Dish>
): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes/${dishId}`;
  try {
    const dishRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes', dishId);
    const updateData: Record<string, any> = {
      ...details,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    };
    if (details.price !== undefined) {
      updateData.price = Number(details.price);
    }
    await setDoc(dishRef, updateData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveWebsiteConfigToFirestore(tenantId: string, websiteConfig: Record<string, any>): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}`;
  try {
    const tenantRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID);
    await setDoc(tenantRef, {
      websiteConfig,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateFeatureEntitlementsInFirestore(tenantId: string, featureEntitlements: Record<string, any>): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}`;
  try {
    const tenantRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID);
    await setDoc(tenantRef, {
      featureEntitlements,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDishFromFirestore(tenantId: string, dishId: string): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes/${dishId}`;
  try {
    const dishRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes', dishId);
    await deleteDoc(dishRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCategoryToFirestore(tenantId: string, category: MenuCategoryMeta): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/categories/${category.id}`;
  try {
    const catRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'categories', category.id);
    await setDoc(catRef, {
      ...category,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCategoryAvailabilityInFirestore(
  tenantId: string, 
  categoryId: string, 
  isAvailable: boolean, 
  fallbackCategory?: MenuCategoryMeta
): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/categories/${categoryId}`;
  try {
    const catRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'categories', categoryId);
    const data: Record<string, any> = {
      isAvailable,
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    };
    if (fallbackCategory) {
      Object.assign(data, fallbackCategory, { 
        isAvailable, 
        tenantId: tenantId || DEFAULT_TENANT_ID,
        restaurantId: tenantId || DEFAULT_TENANT_ID,
        updatedAt: new Date().toISOString() 
      });
    }
    await setDoc(catRef, data, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDishStockInFirestore(
  tenantId: string, 
  dishId: string, 
  stockCount: number | undefined, 
  lowStockThreshold?: number
): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/dishes/${dishId}`;
  try {
    const dishRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'dishes', dishId);
    const updateData: Record<string, any> = {
      tenantId: tenantId || DEFAULT_TENANT_ID,
      restaurantId: tenantId || DEFAULT_TENANT_ID,
      updatedAt: new Date().toISOString()
    };
    if (stockCount !== undefined) {
      updateData.stockCount = stockCount;
      // Auto-toggle availability if stock is 0
      if (stockCount === 0) {
        updateData.isAvailable = false;
      }
    }
    if (lowStockThreshold !== undefined) {
      updateData.lowStockThreshold = lowStockThreshold;
    }
    await setDoc(dishRef, updateData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryFromFirestore(tenantId: string, categoryId: string): Promise<void> {
  const path = `tenants/${tenantId || DEFAULT_TENANT_ID}/categories/${categoryId}`;
  try {
    const catRef = doc(db, 'tenants', tenantId || DEFAULT_TENANT_ID, 'categories', categoryId);
    await deleteDoc(catRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTenantToFirestore(tenant: TenantAccount): Promise<void> {
  const path = `tenants/${tenant.id}`;
  try {
    const tenantRef = doc(db, 'tenants', tenant.id);
    await setDoc(tenantRef, {
      ...tenant,
      tenantId: tenant.id,
      restaurantId: tenant.id,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Fetch a specific tenant directly by document ID or slug from Firestore.
 * Critical for mobile phone QR scanning when local storage doesn't have the newly created restaurant.
 */
export async function fetchTenantByIdOrSlug(idOrSlug: string): Promise<TenantAccount | null> {
  if (!idOrSlug) return null;
  const clean = idOrSlug.trim();
  const path = `tenants/${clean}`;
  try {
    // 1. Direct document lookup by ID
    const directDoc = await getDoc(doc(db, 'tenants', clean));
    if (directDoc.exists()) {
      const data = directDoc.data() as TenantAccount;
      return {
        ...data,
        id: directDoc.id,
        slug: data.slug || directDoc.id
      };
    }

    // 2. Query collection where slug matches
    const tenantsColRef = collection(db, 'tenants');
    const slugQuery = query(tenantsColRef, where('slug', '==', clean));
    const slugSnapshot = await getDocs(slugQuery);
    if (!slugSnapshot.empty) {
      const docSnap = slugSnapshot.docs[0];
      const data = docSnap.data() as TenantAccount;
      return {
        ...data,
        id: docSnap.id,
        slug: data.slug || docSnap.id
      };
    }
  } catch (error) {
    console.warn(`[Firebase Sync] fetchTenantByIdOrSlug failed for "${clean}":`, error);
  }
  return null;
}

export async function saveOrderToFirestore(tenantId: string, order: DispatchOrder): Promise<void> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const path = `tenants/${effectiveTenant}/orders/${order.id}`;
  try {
    const orderData = {
      ...order,
      tenantId: effectiveTenant,
      restaurantId: effectiveTenant,
      createdAt: order.createdAt || new Date().toISOString()
    };

    // 1. Primary Tenant Orders dispatch collection (for KDS and Restaurant Admin)
    const orderRef = doc(db, 'tenants', effectiveTenant, 'orders', order.id);
    await setDoc(orderRef, orderData, { merge: true });

    // 2. Dual-index in user's private orders collection if authenticated
    if (order.userId) {
      try {
        const userOrderRef = doc(db, 'users', order.userId, 'orders', order.id);
        await setDoc(userOrderRef, orderData, { merge: true });
      } catch (userOrderErr) {
        console.warn('[Firebase Sync] Dual-index user order warning:', userOrderErr);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderStatusInFirestore(tenantId: string, orderId: string, status: DispatchOrder['status'], userId?: string): Promise<void> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const path = `tenants/${effectiveTenant}/orders/${orderId}`;
  const nowIso = new Date().toISOString();
  const stageTimestamps: Partial<DispatchOrder> = {
    updatedAt: nowIso,
    ...(status === 'preparing' ? { prepStartedAt: nowIso } : {}),
    ...(status === 'dispatched' ? { readyAt: nowIso } : {}),
    ...(status === 'delivered' ? { readyAt: nowIso, completedAt: nowIso } : {})
  };

  try {
    const orderRef = doc(db, 'tenants', effectiveTenant, 'orders', orderId);
    await setDoc(orderRef, {
      status,
      tenantId: effectiveTenant,
      restaurantId: effectiveTenant,
      ...stageTimestamps
    }, { merge: true });

    if (userId) {
      try {
        const userOrderRef = doc(db, 'users', userId, 'orders', orderId);
        await setDoc(userOrderRef, {
          status,
          ...stageTimestamps
        }, { merge: true });
      } catch (err) {
        console.warn('[Firebase Sync] User order status update warning:', err);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Fetch Past Orders for a Logged-In User from Cloud Firestore
 * Queries user's personal order collection with fallback/merge from tenant orders
 */
export async function fetchUserOrdersFromFirestore(
  userId: string,
  userEmail?: string,
  tenantId?: string
): Promise<DispatchOrder[]> {
  if (!userId) return [];
  const ordersMap = new Map<string, DispatchOrder>();

  // 1. Fetch from user's dedicated personal order subcollection: /users/{userId}/orders
  try {
    const userOrdersRef = collection(db, 'users', userId, 'orders');
    const userOrdersSnap = await getDocs(userOrdersRef);
    userOrdersSnap.forEach(docSnap => {
      const data = docSnap.data() as DispatchOrder;
      ordersMap.set(docSnap.id, {
        ...data,
        id: docSnap.id
      });
    });
  } catch (err) {
    console.warn('[Firebase Sync] Failed to fetch from users/{userId}/orders:', err);
  }

  // 2. Fetch from tenant orders matching userId or userEmail
  try {
    const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
    const tenantOrdersRef = collection(db, 'tenants', effectiveTenant, 'orders');
    
    // Query by userId
    try {
      const qUser = query(tenantOrdersRef, where('userId', '==', userId));
      const qSnap = await getDocs(qUser);
      qSnap.forEach(docSnap => {
        const data = docSnap.data() as DispatchOrder;
        if (!ordersMap.has(docSnap.id)) {
          ordersMap.set(docSnap.id, { ...data, id: docSnap.id });
        }
      });
    } catch {
      // Index or query error, fallback handled
    }

    // Query by userEmail if provided
    if (userEmail) {
      try {
        const qEmail = query(tenantOrdersRef, where('userEmail', '==', userEmail));
        const qEmailSnap = await getDocs(qEmail);
        qEmailSnap.forEach(docSnap => {
          const data = docSnap.data() as DispatchOrder;
          if (!ordersMap.has(docSnap.id)) {
            ordersMap.set(docSnap.id, { ...data, id: docSnap.id });
          }
        });
      } catch {
        // Fallback
      }
    }
  } catch (tenantErr) {
    console.warn('[Firebase Sync] Failed to fetch tenant user orders:', tenantErr);
  }

  const list = Array.from(ordersMap.values());
  list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  return list;
}

/**
 * Real-time Subscription to Logged-in User's Orders from Cloud Firestore
 */
export function subscribeToUserOrders(
  userId: string,
  onOrdersUpdated: (orders: DispatchOrder[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!userId) {
    onOrdersUpdated([]);
    return () => {};
  }

  const userOrdersRef = collection(db, 'users', userId, 'orders');

  return onSnapshot(
    userOrdersRef,
    (snapshot) => {
      const orders: DispatchOrder[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data() as DispatchOrder;
        orders.push({
          ...data,
          id: docSnap.id
        });
      });
      orders.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      onOrdersUpdated(orders);
    },
    (err) => {
      console.warn('[Firebase Sync] User orders subscription error:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Super Admin Verification Check:
 * Checks whether a user possesses verified super-admin rights in Firestore.
 */
export async function verifySuperAdminInFirestore(uid: string, email?: string): Promise<boolean> {
  try {
    // 1. Direct admin collection check
    const adminRef = doc(db, 'admins', uid);
    const adminSnap = await getDoc(adminRef);
    if (adminSnap.exists()) {
      return true;
    }

    // 2. User profile role check
    const userRef = doc(db, 'users', uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists() && userSnap.data()?.role === 'super-admin') {
      return true;
    }

    // 3. Fallback verification for root super-admin email
    if (email) {
      const cleanEmail = email.toLowerCase();
      if (
        cleanEmail === 'admin@sriharivansh.com' ||
        cleanEmail === 'officialgungungupta13@gmail.com' ||
        cleanEmail === 'admin@foodbite.app'
      ) {
        return true;
      }
    }

    return false;
  } catch (err) {
    console.warn('[Firebase Sync] Super admin verification check failed:', err);
    // Safe fallback for root admin email
    if (email) {
      const cleanEmail = email.toLowerCase();
      return (
        cleanEmail === 'admin@sriharivansh.com' ||
        cleanEmail === 'officialgungungupta13@gmail.com' ||
        cleanEmail === 'admin@foodbite.app'
      );
    }
    return false;
  }
}

// =========================================================================
// RESERVATIONS / TABLE BOOKINGS FIRESTORE SYNC
// =========================================================================

export interface FirestoreReservationRecord {
  id: string;
  tenantId?: string;
  name: string;
  phone: string;
  email?: string;
  guests: number;
  date: string;
  time: string;
  seatingArea: string;
  assignedTable?: string;
  dietaryPreferences?: string;
  specialOccasion?: string;
  status: 'confirmed' | 'waitlisted' | 'seated' | 'completed' | 'cancelled';
  createdAt: string;
}

export function subscribeToReservations(
  tenantId: string,
  onUpdated: (reservations: FirestoreReservationRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const colRef = collection(db, 'tenants', effectiveTenant, 'reservations');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: FirestoreReservationRecord[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data() as FirestoreReservationRecord;
        list.push({
          ...data,
          id: docSnap.id
        });
      });
      list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      onUpdated(list);
    },
    (err) => {
      console.warn('[Firebase Sync] Reservations subscription notice:', err);
      if (onError) onError(err);
    }
  );
}

export async function saveReservationToFirestore(
  tenantId: string,
  reservation: FirestoreReservationRecord
): Promise<void> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const payload = {
    ...reservation,
    tenantId: effectiveTenant,
    _serverTimestamp: serverTimestamp()
  };

  await setDoc(doc(db, 'tenants', effectiveTenant, 'reservations', reservation.id), payload, { merge: true });
  try {
    await setDoc(doc(db, 'reservations', reservation.id), payload, { merge: true });
  } catch {
    // Master mirror non-blocking
  }
}

export async function updateReservationStatusInFirestore(
  tenantId: string,
  reservationId: string,
  status: FirestoreReservationRecord['status']
): Promise<void> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  await setDoc(
    doc(db, 'tenants', effectiveTenant, 'reservations', reservationId),
    { status, updatedAt: new Date().toISOString() },
    { merge: true }
  );
  try {
    await setDoc(
      doc(db, 'reservations', reservationId),
      { status, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  } catch {
    // Master mirror non-blocking
  }
}

export async function updateReservationDetailsInFirestore(
  tenantId: string,
  reservationId: string,
  updates: { status?: FirestoreReservationRecord['status']; assignedTable?: string }
): Promise<void> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const cleanUpdates = stripUndefinedFields({
    ...updates,
    updatedAt: new Date().toISOString()
  });
  await setDoc(
    doc(db, 'tenants', effectiveTenant, 'reservations', reservationId),
    cleanUpdates,
    { merge: true }
  );
  try {
    await setDoc(
      doc(db, 'reservations', reservationId),
      cleanUpdates,
      { merge: true }
    );
  } catch {
    // Master mirror non-blocking
  }
}

export async function deleteReservationFromFirestore(
  tenantId: string,
  reservationId: string
): Promise<void> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  await deleteDoc(doc(db, 'tenants', effectiveTenant, 'reservations', reservationId));
  try {
    await deleteDoc(doc(db, 'reservations', reservationId));
  } catch {
    // Master mirror non-blocking
  }
}

// =========================================================================
// REAL-TIME TABLE OCCUPANCY FIRESTORE SYNC (MANAGER PANEL)
// =========================================================================

export type TableOccupancyStatus = 'empty' | 'seated' | 'awaiting_bill' | 'inactive' | 'closed';

export interface TableOccupancyRecord {
  id: string;
  tenantId: string;
  tableNumber: string;
  floorId?: string;
  floorName?: string;
  status: TableOccupancyStatus;
  isActive?: boolean;
  guestCount?: number;
  guestName?: string;
  activeOrderId?: string;
  billAmount?: number;
  notes?: string;
  seatedAt?: string;
  billRequestedAt?: string;
  updatedAt: string;
  updatedBy?: string;
}

export function isTableOccupancyBlocked(
  record?: Partial<TableOccupancyRecord> | null
): boolean {
  if (!record) return false;
  return (
    record.status === 'inactive' ||
    record.status === 'closed' ||
    record.isActive === false
  );
}

export function normalizeTableOccupancyId(floorId: string, tableNumber: string): string {
  const safeFloor = (floorId || 'main').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeTable = (tableNumber || '01').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safeFloor}__${safeTable}`.slice(0, 120);
}

/**
 * Subscribe to real-time table occupancy states in /tenants/{tenantId}/table_occupancy
 */
export function subscribeToTableOccupancy(
  tenantId: string,
  onUpdated: (records: TableOccupancyRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const path = `tenants/${effectiveTenant}/table_occupancy`;
  const colRef = collection(db, 'tenants', effectiveTenant, 'table_occupancy');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const records: TableOccupancyRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as TableOccupancyRecord;
        records.push({
          ...data,
          id: docSnap.id
        });
      });
      onUpdated(records);
    },
    (err) => {
      console.error(`[Firebase Sync] Table occupancy subscription error at ${path}:`, err);
      if (onError) onError(err);
    }
  );
}

/**
 * Upsert or transition a dining table's real-time occupancy state in Firestore
 */
export async function setTableOccupancyStatusInFirestore(
  tenantId: string,
  payload: Omit<TableOccupancyRecord, 'id' | 'tenantId' | 'updatedAt'> & { id?: string }
): Promise<TableOccupancyRecord> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const docId = payload.id || normalizeTableOccupancyId(payload.floorId || 'main', payload.tableNumber);
  const path = `tenants/${effectiveTenant}/table_occupancy/${docId}`;
  const nowIso = new Date().toISOString();
  const resolvedIsActive =
    payload.status === 'inactive' || payload.status === 'closed'
      ? false
      : payload.isActive !== undefined
      ? Boolean(payload.isActive)
      : true;

  const cleanPayload: TableOccupancyRecord = {
    id: docId,
    tenantId: effectiveTenant,
    tableNumber: payload.tableNumber,
    status: payload.status,
    isActive: resolvedIsActive,
    updatedAt: nowIso
  };

  if (payload.floorId !== undefined) cleanPayload.floorId = payload.floorId;
  if (payload.floorName !== undefined) cleanPayload.floorName = payload.floorName;
  if (payload.guestCount !== undefined) cleanPayload.guestCount = Math.max(0, Math.min(50, Number(payload.guestCount) || 0));
  if (payload.guestName !== undefined) cleanPayload.guestName = payload.guestName;
  if (payload.activeOrderId !== undefined) cleanPayload.activeOrderId = payload.activeOrderId;
  if (payload.billAmount !== undefined) cleanPayload.billAmount = Math.max(0, Number(payload.billAmount) || 0);
  if (payload.notes !== undefined) cleanPayload.notes = payload.notes;
  if (payload.seatedAt !== undefined) cleanPayload.seatedAt = payload.seatedAt;
  if (payload.billRequestedAt !== undefined) cleanPayload.billRequestedAt = payload.billRequestedAt;
  if (payload.updatedBy !== undefined) cleanPayload.updatedBy = payload.updatedBy;

  try {
    const ref = doc(db, 'tenants', effectiveTenant, 'table_occupancy', docId);
    await setDoc(ref, cleanPayload, { merge: true });
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// REAL-TIME EMPLOYEE SHIFT TRACKER FIRESTORE SYNC
// =========================================================================

export function subscribeToStaffShifts(
  tenantId: string,
  onUpdated: (records: StaffShiftRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const path = `tenants/${effectiveTenant}/staff_shifts`;
  const colRef = collection(db, 'tenants', effectiveTenant, 'staff_shifts');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const records: StaffShiftRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as StaffShiftRecord;
        records.push({
          ...data,
          id: docSnap.id
        });
      });
      onUpdated(records);
    },
    (err) => {
      console.error(`[Firebase Sync] Staff shifts subscription error at ${path}:`, err);
      if (onError) onError(err);
    }
  );
}

export async function upsertStaffShiftInFirestore(
  tenantId: string,
  shift: StaffShiftRecord
): Promise<StaffShiftRecord> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const safeId = (shift.id || `shift_${effectiveTenant}_${shift.memberId}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  const path = `tenants/${effectiveTenant}/staff_shifts/${safeId}`;
  const nowIso = new Date().toISOString();

  const cleanPayload: StaffShiftRecord = {
    id: safeId,
    tenantId: effectiveTenant,
    memberId: (shift.memberId || 'STAFF-01').slice(0, 40),
    staffName: (shift.staffName || 'Team Member').slice(0, 120),
    department: shift.department,
    expectedMinutes: Math.max(15, Math.min(1440, Math.round(Number(shift.expectedMinutes) || 480))),
    status: shift.status,
    scheduledStartIso: (shift.scheduledStartIso || nowIso).slice(0, 64),
    scheduledEndIso: (shift.scheduledEndIso || nowIso).slice(0, 64),
    updatedAt: (shift.updatedAt || nowIso).slice(0, 64)
  };

  if (shift.role !== undefined && shift.role !== '') cleanPayload.role = String(shift.role).slice(0, 40);
  if (shift.station !== undefined && shift.station !== '') cleanPayload.station = String(shift.station).slice(0, 100);
  if (shift.shiftLabel !== undefined && shift.shiftLabel !== '') cleanPayload.shiftLabel = String(shift.shiftLabel).slice(0, 100);
  if (shift.actualMinutesLogged !== undefined) {
    cleanPayload.actualMinutesLogged = Math.max(0, Math.min(2880, Math.round(Number(shift.actualMinutesLogged) || 0)));
  }
  if (shift.breakMinutes !== undefined) {
    cleanPayload.breakMinutes = Math.max(0, Math.min(480, Math.round(Number(shift.breakMinutes) || 0)));
  }
  if (shift.checkedInAt !== undefined && shift.checkedInAt !== '') {
    cleanPayload.checkedInAt = String(shift.checkedInAt).slice(0, 64);
  }
  if (shift.checkedOutAt !== undefined && shift.checkedOutAt !== '') {
    cleanPayload.checkedOutAt = String(shift.checkedOutAt).slice(0, 64);
  }
  if (shift.breakStartedAt !== undefined && shift.breakStartedAt !== '') {
    cleanPayload.breakStartedAt = String(shift.breakStartedAt).slice(0, 64);
  }
  if (shift.updatedBy !== undefined && shift.updatedBy !== '') {
    cleanPayload.updatedBy = String(shift.updatedBy).slice(0, 120);
  }

  try {
    const ref = doc(db, 'tenants', effectiveTenant, 'staff_shifts', safeId);
    await setDoc(ref, cleanPayload, { merge: true });
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// POST-MEAL CUSTOMER FEEDBACK FIRESTORE SYNC (MENU -> OWNER)
// =========================================================================

export function subscribeToCustomerFeedback(
  tenantId: string,
  onUpdated: (records: CustomerFeedbackRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const path = `tenants/${effectiveTenant}/customer_feedback`;
  const colRef = collection(db, 'tenants', effectiveTenant, 'customer_feedback');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const records: CustomerFeedbackRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as CustomerFeedbackRecord;
        records.push({
          ...data,
          id: docSnap.id
        });
      });
      records.sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      onUpdated(records);
    },
    (err) => {
      console.error(`[Firebase Sync] Customer feedback subscription error at ${path}:`, err);
      if (onError) onError(err);
    }
  );
}

export async function upsertCustomerFeedbackInFirestore(
  tenantId: string,
  feedback: CustomerFeedbackRecord
): Promise<CustomerFeedbackRecord> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const safeId = (feedback.id || `fb_${effectiveTenant}_${Date.now()}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  const path = `tenants/${effectiveTenant}/customer_feedback/${safeId}`;
  const nowIso = new Date().toISOString();

  const clampRating = (val: number) => Math.max(1, Math.min(5, Math.round(Number(val) || 5)));

  const cleanPayload: CustomerFeedbackRecord = {
    id: safeId,
    tenantId: effectiveTenant,
    overallRating: clampRating(feedback.overallRating),
    comment: String(feedback.comment || 'Enjoyed the meal').trim().slice(0, 1000),
    createdAt: (feedback.createdAt || nowIso).slice(0, 64)
  };

  if (feedback.foodRating !== undefined) cleanPayload.foodRating = clampRating(feedback.foodRating);
  if (feedback.serviceRating !== undefined) cleanPayload.serviceRating = clampRating(feedback.serviceRating);
  if (feedback.ambienceRating !== undefined) cleanPayload.ambienceRating = clampRating(feedback.ambienceRating);
  if (feedback.customerName !== undefined && feedback.customerName.trim() !== '') {
    cleanPayload.customerName = feedback.customerName.trim().slice(0, 120);
  }
  if (feedback.tableNumber !== undefined && feedback.tableNumber.trim() !== '') {
    cleanPayload.tableNumber = feedback.tableNumber.trim().slice(0, 40);
  }
  if (Array.isArray(feedback.visitTags) && feedback.visitTags.length > 0) {
    cleanPayload.visitTags = feedback.visitTags.slice(0, 8).map((t) => String(t).slice(0, 80));
  }
  if (Array.isArray(feedback.dishHighlights) && feedback.dishHighlights.length > 0) {
    cleanPayload.dishHighlights = feedback.dishHighlights.slice(0, 12).map((d) => String(d).slice(0, 120));
  }
  if (feedback.status !== undefined) {
    cleanPayload.status = feedback.status;
  }
  if (feedback.ownerReply !== undefined && feedback.ownerReply.trim() !== '') {
    cleanPayload.ownerReply = feedback.ownerReply.trim().slice(0, 600);
  }
  if (feedback.ownerReplyAt !== undefined && feedback.ownerReplyAt !== '') {
    cleanPayload.ownerReplyAt = String(feedback.ownerReplyAt).slice(0, 64);
  }
  if (feedback.updatedAt !== undefined && feedback.updatedAt !== '') {
    cleanPayload.updatedAt = String(feedback.updatedAt).slice(0, 64);
  } else {
    cleanPayload.updatedAt = nowIso;
  }

  try {
    const ref = doc(db, 'tenants', effectiveTenant, 'customer_feedback', safeId);
    await setDoc(ref, cleanPayload, { merge: true });
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// KITCHEN INVENTORY & LOW-STOCK THRESHOLDS FIRESTORE SYNC (MANAGER)
// =========================================================================

export function subscribeToInventoryIngredients(
  tenantId: string,
  onUpdated: (records: TenantIngredientStockItem[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const path = `tenants/${effectiveTenant}/inventory_ingredients`;
  const colRef = collection(db, 'tenants', effectiveTenant, 'inventory_ingredients');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const records: TenantIngredientStockItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as TenantIngredientStockItem;
        records.push({
          ...data,
          id: docSnap.id
        });
      });
      onUpdated(records);
    },
    (err) => {
      console.error(`[Firebase Sync] Inventory ingredients subscription error at ${path}:`, err);
      if (onError) onError(err);
    }
  );
}

export async function upsertInventoryIngredientInFirestore(
  tenantId: string,
  item: TenantIngredientStockItem
): Promise<TenantIngredientStockItem> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const safeId = (item.id || `${effectiveTenant}_${item.name}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 120);
  const path = `tenants/${effectiveTenant}/inventory_ingredients/${safeId}`;
  const nowIso = new Date().toISOString();

  const safeMinThreshold = Math.max(0, Math.min(100000, Number(item.minThreshold) || 1));
  const safeCriticalThreshold = Math.max(
    0,
    Math.min(safeMinThreshold, Number(item.criticalThreshold) || 0)
  );
  const safeCurrentStock = Math.max(0, Math.min(100000, Number(item.currentStock) || 0));

  const cleanPayload: TenantIngredientStockItem = {
    id: safeId,
    tenantId: effectiveTenant,
    name: String(item.name || 'Kitchen Ingredient').trim().slice(0, 140),
    category: (item.category || 'Dairy & Ghee') as TenantIngredientStockItem['category'],
    currentStock: Number(safeCurrentStock.toFixed(1)),
    unit: item.unit || 'kg',
    minThreshold: Number(safeMinThreshold.toFixed(1)),
    criticalThreshold: Number(safeCriticalThreshold.toFixed(1)),
    affectedDishes: Array.isArray(item.affectedDishes)
      ? item.affectedDishes.slice(0, 20).map((d) => String(d).slice(0, 120))
      : [],
    updatedAt: (item.updatedAt || nowIso).slice(0, 64)
  };

  if (item.reorderQuantity !== undefined) {
    cleanPayload.reorderQuantity = Math.max(0, Math.min(100000, Number(item.reorderQuantity) || 0));
  }
  if (item.supplierName !== undefined && item.supplierName.trim() !== '') {
    cleanPayload.supplierName = item.supplierName.trim().slice(0, 120);
  }
  if (item.supplierNotes !== undefined && item.supplierNotes.trim() !== '') {
    cleanPayload.supplierNotes = item.supplierNotes.trim().slice(0, 300);
  }
  if (item.lastRestocked !== undefined && item.lastRestocked !== '') {
    cleanPayload.lastRestocked = String(item.lastRestocked).slice(0, 64);
  }
  if (item.updatedBy !== undefined && item.updatedBy !== '') {
    cleanPayload.updatedBy = String(item.updatedBy).slice(0, 120);
  }

  try {
    const ref = doc(db, 'tenants', effectiveTenant, 'inventory_ingredients', safeId);
    await setDoc(ref, cleanPayload, { merge: true });
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// =========================================================================
// TIME-OF-DAY MENU VISIBILITY SCHEDULING FIRESTORE SYNC (MANAGER)
// =========================================================================

function sanitizeRuleRecordMap(
  rawMap: Record<string, VisibilityRuleEntry> | undefined,
  maxEntries: number
): Record<string, VisibilityRuleEntry> {
  const result: Record<string, VisibilityRuleEntry> = {};
  if (!rawMap || typeof rawMap !== 'object') return result;

  const entries = Object.entries(rawMap).slice(0, maxEntries);
  for (const [key, rule] of entries) {
    const cleanKey = String(key || '').trim().slice(0, 120);
    if (!cleanKey || !rule || typeof rule !== 'object') continue;
    const sanitizedRule: VisibilityRuleEntry = {
      allowedDayparts: normalizeAllowedDayparts(rule.allowedDayparts),
      autoHideOutsideWindow: rule.autoHideOutsideWindow !== false
    };
    if (isValidHHMM(rule.customStartTime) && isValidHHMM(rule.customEndTime)) {
      sanitizedRule.customStartTime = rule.customStartTime!.trim();
      sanitizedRule.customEndTime = rule.customEndTime!.trim();
    }
    result[cleanKey] = sanitizedRule;
  }
  return result;
}

export function subscribeToMenuSchedule(
  tenantId: string,
  onUpdated: (config: MenuVisibilityScheduleConfig | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const scheduleId = 'default';
  const path = `tenants/${effectiveTenant}/menu_schedules/${scheduleId}`;
  const ref = doc(db, 'tenants', effectiveTenant, 'menu_schedules', scheduleId);

  return onSnapshot(
    ref,
    (docSnap) => {
      if (!docSnap.exists()) {
        onUpdated(null);
        return;
      }
      const data = docSnap.data() as MenuVisibilityScheduleConfig;
      onUpdated({
        ...data,
        id: docSnap.id,
        tenantId: data.tenantId || effectiveTenant
      });
    },
    (err) => {
      console.error(`[Firebase Sync] Menu schedule subscription error at ${path}:`, err);
      if (onError) onError(err);
    }
  );
}

export async function upsertMenuScheduleInFirestore(
  tenantId: string,
  config: MenuVisibilityScheduleConfig
): Promise<MenuVisibilityScheduleConfig> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const safeId = (config.id || 'default').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'default';
  const path = `tenants/${effectiveTenant}/menu_schedules/${safeId}`;
  const nowIso = new Date().toISOString();
  const defaultWindows = createDefaultMealWindows();

  const buildWindow = (id: MenuDaypartId) => {
    const incomingWin = config.windows?.[id];
    const fallbackWin = defaultWindows[id];
    return {
      id,
      label: String(incomingWin?.label || fallbackWin.label).trim().slice(0, 80),
      startTime: isValidHHMM(incomingWin?.startTime) ? incomingWin!.startTime.trim() : fallbackWin.startTime,
      endTime: isValidHHMM(incomingWin?.endTime) ? incomingWin!.endTime.trim() : fallbackWin.endTime,
      enabled: incomingWin ? incomingWin.enabled !== false : true
    };
  };

  const cleanPayload: MenuVisibilityScheduleConfig = {
    id: safeId,
    tenantId: effectiveTenant,
    autoScheduleEnabled: config.autoScheduleEnabled !== false,
    windows: {
      breakfast: buildWindow('breakfast'),
      lunch: buildWindow('lunch'),
      dinner: buildWindow('dinner')
    },
    categoryRules: sanitizeRuleRecordMap(config.categoryRules, 100),
    dishRules: sanitizeRuleRecordMap(config.dishRules, 500),
    updatedAt: (config.updatedAt || nowIso).slice(0, 64)
  };

  if (config.timezoneLabel !== undefined && String(config.timezoneLabel).trim() !== '') {
    cleanPayload.timezoneLabel = String(config.timezoneLabel).trim().slice(0, 64);
  }
  if (config.updatedBy !== undefined && String(config.updatedBy).trim() !== '') {
    cleanPayload.updatedBy = String(config.updatedBy).trim().slice(0, 120);
  }

  try {
    const ref = doc(db, 'tenants', effectiveTenant, 'menu_schedules', safeId);
    await setDoc(ref, cleanPayload, { merge: true });
    return cleanPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface TenantDatabaseProvisionResult {
  tenantId: string;
  tenantDocSaved: boolean;
  categoriesWritten: number;
  dishesWritten: number;
  scheduleInitialized: boolean;
  syncedToCloud: boolean;
  provisionedPaths: string[];
  errorNote?: string;
}

function sanitizeFirestoreDocId(rawId: string, fallbackPrefix: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  if (cleaned && /^[a-zA-Z0-9_-]+$/.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function stripUndefinedFields<T extends Record<string, any>>(obj: T): T {
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out as T;
}

/**
 * Instant multi-collection Firestore database provisioning for newly onboarded restaurant tenants.
 * Writes tenants/{slug}, tenants/{slug}/categories/*, tenants/{slug}/dishes/*, and default menu schedule.
 */
export async function provisionTenantDatabaseInFirestore(
  tenant: TenantAccount,
  options?: {
    seedDefaultSchedule?: boolean;
    actorEmail?: string;
  }
): Promise<TenantDatabaseProvisionResult> {
  const safeTenantId = sanitizeFirestoreDocId(tenant.id || tenant.slug, 'tenant');
  const provisionedPaths: string[] = [];
  let tenantDocSaved = false;
  let categoriesWritten = 0;
  let dishesWritten = 0;
  let scheduleInitialized = false;

  try {
    const nowIso = new Date().toISOString();
    const cleanTenantPayload = stripUndefinedFields({
      ...tenant,
      id: safeTenantId,
      slug: sanitizeFirestoreDocId(tenant.slug || safeTenantId, 'tenant'),
      tenantId: safeTenantId,
      restaurantId: safeTenantId,
      status: tenant.status || 'active',
      updatedAt: nowIso,
    });

    await setDoc(doc(db, 'tenants', safeTenantId), cleanTenantPayload, { merge: true });
    tenantDocSaved = true;
    provisionedPaths.push(`tenants/${safeTenantId}`);

    const categories = Array.isArray(tenant.categories) ? tenant.categories : [];
    for (let idx = 0; idx < categories.length; idx++) {
      const cat = categories[idx];
      const safeCatId = sanitizeFirestoreDocId(cat.id || cat.name, `cat-${idx + 1}`);
      const cleanCat = stripUndefinedFields({
        ...cat,
        id: safeCatId,
        name: String(cat.name || 'Menu Category').trim().slice(0, 140),
        hindiName: String(cat.hindiName || '').trim().slice(0, 140),
        description: String(cat.description || '').trim().slice(0, 500),
        subcategories: Array.isArray(cat.subcategories) ? cat.subcategories.slice(0, 40) : [],
        displayOrder: idx + 1,
        isAvailable: cat.isAvailable !== false,
        tenantId: safeTenantId,
        restaurantId: safeTenantId,
        updatedAt: nowIso,
      });
      await setDoc(doc(db, 'tenants', safeTenantId, 'categories', safeCatId), cleanCat, { merge: true });
      categoriesWritten += 1;
      provisionedPaths.push(`tenants/${safeTenantId}/categories/${safeCatId}`);
    }

    const dishes = Array.isArray(tenant.dishes) ? tenant.dishes : [];
    for (let idx = 0; idx < dishes.length; idx++) {
      const dish = dishes[idx];
      const safeDishId = sanitizeFirestoreDocId(dish.id || dish.name, `dish-${idx + 1}`);
      const cleanDish = stripUndefinedFields({
        ...dish,
        id: safeDishId,
        name: String(dish.name || 'Signature Dish').trim().slice(0, 160),
        description: String(dish.description || '').trim().slice(0, 1000),
        price: Math.max(0, Number(dish.price) || 0),
        isAvailable: dish.isAvailable !== false,
        isActive: dish.isActive !== false,
        tenantId: safeTenantId,
        restaurantId: safeTenantId,
        updatedAt: nowIso,
      });
      await setDoc(doc(db, 'tenants', safeTenantId, 'dishes', safeDishId), cleanDish, { merge: true });
      dishesWritten += 1;
      provisionedPaths.push(`tenants/${safeTenantId}/dishes/${safeDishId}`);
    }

    if (options?.seedDefaultSchedule !== false) {
      await upsertMenuScheduleInFirestore(safeTenantId, {
        id: 'default',
        tenantId: safeTenantId,
        autoScheduleEnabled: true,
        windows: createDefaultMealWindows(),
        categoryRules: {},
        dishRules: {},
        updatedAt: nowIso,
        updatedBy: options?.actorEmail || auth.currentUser?.email || 'super-admin',
      });
      scheduleInitialized = true;
      provisionedPaths.push(`tenants/${safeTenantId}/menu_schedules/default`);
    }

    return {
      tenantId: safeTenantId,
      tenantDocSaved,
      categoriesWritten,
      dishesWritten,
      scheduleInitialized,
      syncedToCloud: true,
      provisionedPaths,
    };
  } catch (error) {
    const errMessage = error instanceof Error ? error.message : String(error);
    console.warn(`[Firestore Provisioning] Cloud sync fallback for ${safeTenantId}:`, errMessage);
    return {
      tenantId: safeTenantId,
      tenantDocSaved,
      categoriesWritten,
      dishesWritten,
      scheduleInitialized,
      syncedToCloud: false,
      provisionedPaths,
      errorNote: errMessage,
    };
  }
}

// =========================================================================
// GUEST LOYALTY & REWARDS FIRESTORE SYNC (V2)
// =========================================================================

export function subscribeToLoyaltyMembers(
  tenantId: string,
  onUpdated: (members: LoyaltyMemberRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const colRef = collection(db, 'tenants', effectiveTenant, 'loyalty_members');

  return onSnapshot(
    colRef,
    (snapshot) => {
      const members: LoyaltyMemberRecord[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as LoyaltyMemberRecord;
        members.push({
          ...data,
          id: docSnap.id,
          tenantId: data.tenantId || effectiveTenant,
        });
      });
      members.sort((a, b) => (b.pointsBalance || 0) - (a.pointsBalance || 0));
      onUpdated(members);
    },
    (err) => {
      console.warn('[Firebase Sync] Loyalty members subscription notice:', err);
      if (onError) onError(err);
    }
  );
}

export async function upsertLoyaltyMemberInFirestore(
  tenantId: string,
  member: Partial<LoyaltyMemberRecord> & { phone: string }
): Promise<LoyaltyMemberRecord> {
  const effectiveTenant = tenantId || DEFAULT_TENANT_ID;
  const phoneKey = normalizePhoneKey(member.phone) || `guest-${Date.now()}`;
  const docId = sanitizeFirestoreDocId(member.id || `lm_${phoneKey}`, 'lm');
  const nowIso = new Date().toISOString();
  const lifetimeEarned = Math.max(0, Math.round(Number(member.lifetimeEarned) || 0));

  const cleanPayload: LoyaltyMemberRecord = {
    id: docId,
    tenantId: effectiveTenant,
    phone: String(member.phone || '').trim().slice(0, 32),
    name: String(member.name || 'Valued Guest').trim().slice(0, 120),
    ...(member.email ? { email: String(member.email).trim().slice(0, 160) } : {}),
    pointsBalance: Math.max(0, Math.round(Number(member.pointsBalance) || 0)),
    lifetimeEarned,
    lifetimeRedeemed: Math.max(0, Math.round(Number(member.lifetimeRedeemed) || 0)),
    visitCount: Math.max(1, Math.round(Number(member.visitCount) || 1)),
    totalSpent: Math.max(0, Number(member.totalSpent) || 0),
    tier: member.tier || computeLoyaltyTier(lifetimeEarned),
    lastVisitAt: member.lastVisitAt || nowIso,
    createdAt: member.createdAt || nowIso,
    updatedAt: nowIso,
  };

  try {
    await setDoc(doc(db, 'tenants', effectiveTenant, 'loyalty_members', docId), cleanPayload, { merge: true });
    return cleanPayload;
  } catch (error) {
    console.warn('[Firebase Sync] Loyalty upsert fallback:', error);
    return cleanPayload;
  }
}

// =========================================================================
// PLATFORM SUPPORT TICKETS QUEUE FIRESTORE SYNC (V2)
// =========================================================================

export interface SupportTicketRecord {
  id: string;
  tenantId: string;
  tenantName: string;
  ownerEmail: string;
  subject: string;
  category: 'billing' | 'domain_ssl' | 'menu_sync' | 'payments' | 'technical' | 'other';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  message: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export function subscribeToSupportTickets(
  onUpdated: (tickets: SupportTicketRecord[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  try {
    const colRef = collection(db, 'support_tickets');

    return onSnapshot(
      colRef,
      (snapshot) => {
        const tickets: SupportTicketRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as SupportTicketRecord;
          tickets.push({
            ...data,
            id: docSnap.id,
          });
        });
        tickets.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        onUpdated(tickets);
      },
      (err) => {
        console.warn('[Firebase Sync] Support tickets subscription notice:', err);
        if (onError) onError(err);
      }
    );
  } catch (err: any) {
    if (onError) onError(err);
    return () => {};
  }
}

export async function createSupportTicketInFirestore(
  ticket: SupportTicketRecord
): Promise<SupportTicketRecord> {
  const safeId = sanitizeFirestoreDocId(ticket.id || `TKT-${Date.now()}`, 'tkt');
  const nowIso = new Date().toISOString();
  const payload: SupportTicketRecord = {
    ...ticket,
    id: safeId,
    subject: String(ticket.subject || 'Support Request').trim().slice(0, 180),
    message: String(ticket.message || '').trim().slice(0, 2000),
    createdAt: ticket.createdAt || nowIso,
    updatedAt: nowIso,
  };

  try {
    await setDoc(doc(db, 'support_tickets', safeId), payload, { merge: true });
  } catch (err) {
    console.warn('[Firebase Sync] Create support ticket notice:', err);
  }
  return payload;
}

export async function updateSupportTicketInFirestore(
  ticketId: string,
  updates: Partial<Pick<SupportTicketRecord, 'status' | 'priority' | 'resolutionNote'>>
): Promise<void> {
  const cleanUpdates = stripUndefinedFields({
    ...updates,
    updatedAt: new Date().toISOString(),
  });
  try {
    await setDoc(doc(db, 'support_tickets', ticketId), cleanUpdates, { merge: true });
  } catch (err) {
    console.warn('[Firebase Sync] Update support ticket notice:', err);
  }
}







