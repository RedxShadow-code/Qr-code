import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { devLog } from '../utils/safeExternalLink';
import { Dish, menuData, MenuCategoryMeta, MENU_CATEGORIES_META } from '../data/menuData';
import { BRAND_ASSETS } from '../utils/brandAssets';
import {
  DietaryModelType,
  RestaurantCategoryType,
  ReassuranceBadgeItem,
  GatewayCardOption,
  WebsiteConfig,
  CustomBoxItem,
  CustomBoxConfig,
  defaultCustomBoxConfig,
  getTenantDefaultCustomBoxConfig,
  PhotoLibraryItem,
  defaultPhotoLibrary,
  defaultGatewayCards,
  defaultReassuranceBadges,
  SaaSTemplatePreset,
  SAAS_TEMPLATE_PRESETS,
  defaultWebsiteConfig,
  TenantFeatureEntitlements,
  defaultFeatureEntitlements
} from '../data/websiteConfigDefaults';
import {
  normalizePlanId,
  resolveEffectiveEntitlements,
  toBooleanEntitlements,
  canAddDishToTenant,
  canAddTablesToTenant,
  countTenantTables,
  calculateTrialEndsAt
} from '../types/entitlements';
import { calculateRestaurantCapacitySpec } from '../utils/capacityPricing';
import {
  AUTH_SESSION_CLEARED_EVENT,
  getScopedStorageKey,
  isDemoModeRoute,
  notifyTenantSwitched,
  readScopedJson,
  writeScopedJson
} from '../utils/tenantIsolation';
import {
  SEED_TENANTS,
  DEPRECATED_SEED_TENANT_IDS,
  TenantAccount,
  FloorSection,
  getDefaultTenantFloors
} from '../data/tenantPresets';
import { 
  AdminFeatureKey, 
  CustomRolePanel, 
  DEFAULT_RESTAURANT_ROLES, 
  ADMIN_AVAILABLE_FEATURES, 
  AdminFeatureMeta 
} from '../types/adminRoles';
import { AuditLogEntry, AuditActionType, AuditSeverity, SEED_AUDIT_LOGS } from '../types/auditLog';
import { applyThemeToDocument } from '../styles/themeEngine';
import { SAAS_COLOR_PALETTES } from '../styles/themeColors';
import { getStoredThemePalette, USER_THEME_STORAGE_KEY } from '../utils/themePreferences';
import {
  seedFirestoreIfEmpty,
  subscribeToDishes,
  subscribeToCategories,
  subscribeToTenants,
  subscribeToOrders,
  saveDishToFirestore,
  updateDishAvailabilityInFirestore,
  updateDishActiveStatusInFirestore,
  updateDishDetailsInFirestore,
  deleteDishFromFirestore,
  saveCategoryToFirestore,
  deleteCategoryFromFirestore,
  saveTenantToFirestore,
  saveOrderToFirestore,
  updateOrderStatusInFirestore,
  fetchDishesFromFirestore,
  saveWebsiteConfigToFirestore,
  updateFeatureEntitlementsInFirestore,
  updateCategoryAvailabilityInFirestore,
  updateDishStockInFirestore,
  fetchTenantByIdOrSlug,
  subscribeToReservations,
  saveReservationToFirestore,
  updateReservationStatusInFirestore,
  updateReservationDetailsInFirestore,
  deleteReservationFromFirestore,
  TableOccupancyRecord,
  TableOccupancyStatus,
  subscribeToTableOccupancy,
  setTableOccupancyStatusInFirestore,
  isTableOccupancyBlocked,
  normalizeTableOccupancyId,
  subscribeToLoyaltyMembers,
  upsertLoyaltyMemberInFirestore
} from '../services/firebaseSyncService';
import {
  LoyaltyMemberRecord,
  LoyaltyProgramConfig,
  DEFAULT_LOYALTY_CONFIG,
  calculatePointsEarned,
  computeLoyaltyTier,
  normalizePhoneKey
} from '../utils/loyaltyEngine';
import { buildV2ActivationUpdates } from '../utils/v2Activation';
import {
  buildDefaultTenantSubdomain,
  buildDnsRecordsForDomain,
  isValidCustomDomain,
  setPlatformBaseDomain
} from '../utils/domainUtils';
import {
  DietaryPreference,
  DIETARY_PREFERENCES,
  isDishCompliant,
  isDishCompliantWithPreference,
  getDishDietaryBadges
} from '../types/dietary';
import { getAuthHeaders } from '../utils/authHeaders';
import { getCurrencySymbol, normalizeCurrencyCode, SupportedCurrencyCode } from '../utils/currency';
import { setBaseMenuCurrency, setDisplayMenuCurrency, useCurrencyStore } from '../utils/currencyStore';
import { DEFAULT_BRANCHES, BranchLocation } from '../utils/geoUtils';

export type {
  DietaryPreference,
  TenantAccount,
  TenantFeatureEntitlements,
  DietaryModelType,
  RestaurantCategoryType,
  ReassuranceBadgeItem,
  GatewayCardOption,
  WebsiteConfig,
  CustomBoxItem,
  CustomBoxConfig,
  PhotoLibraryItem,
  SaaSTemplatePreset,
  AdminFeatureKey,
  CustomRolePanel,
  AdminFeatureMeta,
  AuditLogEntry,
  AuditActionType,
  AuditSeverity
};

export {
  defaultFeatureEntitlements,
  defaultCustomBoxConfig,
  defaultPhotoLibrary,
  defaultGatewayCards,
  defaultReassuranceBadges,
  SAAS_TEMPLATE_PRESETS,
  defaultWebsiteConfig,
  DEFAULT_RESTAURANT_ROLES,
  ADMIN_AVAILABLE_FEATURES,
  SEED_AUDIT_LOGS,
  DIETARY_PREFERENCES,
  isDishCompliant,
  getDishDietaryBadges
};

export type OrderStatus = 'none' | 'received' | 'preparing' | 'delivered';

export interface TableBooking {
  id: string;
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

export interface OrderItemDetail {
  id?: string;
  dishId?: string;
  name: string;
  price: number;
  quantity: number;
  spiceLevel?: string;
  dietary?: string;
  image?: string;
  notes?: string;
  itemTotal?: number;
}

export interface DispatchOrder {
  id: string;
  tenantId?: string;
  restaurantId?: string;
  restaurantName?: string;
  userId?: string;
  userEmail?: string;
  customerName: string;
  phone: string;
  orderType: 'delivery' | 'pickup' | 'dine-in' | 'office-box';
  itemsSummary: string;
  items?: OrderItemDetail[];
  totalAmount: number;
  subtotal?: number;
  taxAmount?: number;
  address?: string;
  tableNumber?: string | number;
  status: 'received' | 'preparing' | 'dispatched' | 'delivered' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
  prepStartedAt?: string;
  readyAt?: string;
  completedAt?: string;
  priority?: 'normal' | 'high' | 'urgent';
  isPriority?: boolean;
  notes?: string;
  paymentMethod?: string;
  paymentStatus?: 'pending' | 'paid';
}

interface MenuContextType {
  restaurantName: string;
  updateRestaurantName: (name: string) => void;
  restaurantTagline: string;
  updateRestaurantTagline: (tagline: string) => void;
  gatewayCards: GatewayCardOption[];
  updateGatewayCard: (id: string, updated: Partial<GatewayCardOption>) => void;
  addGatewayCard: (card: Omit<GatewayCardOption, 'id'>) => void;
  deleteGatewayCard: (id: string) => void;
  resetGatewayCards: () => void;
  dishes: Dish[];
  addDish: (dish: Omit<Dish, 'id'>) => { success: boolean; reason?: string } | void;
  updateDish: (id: string, updated: Partial<Dish>) => void;
  updateDishDetails: (id: string, details: Partial<Dish>) => Promise<void>;
  refreshDishesFromFirestore: () => Promise<Dish[]>;
  toggleDishAvailability: (id: string) => void;
  toggleDishActiveStatus: (id: string) => Promise<void>;
  updateDishStock: (dishId: string, stockCount: number | undefined, lowStockThreshold?: number) => Promise<void>;
  removeDish: (id: string) => void;
  updateBrandingColors: (colors: { primary: string; secondary: string; accent: string; paletteId?: string }) => Promise<void>;
  logoUrl: string;
  updateLogo: (newLogoUrl: string) => void;
  resetLogo: () => void;
  orderStatus: OrderStatus;
  setOrderStatus: (status: OrderStatus) => void;
  activeOrderId: string | null;
  startOrderTracking: (customId?: string) => string;
  clearOrderTracking: () => void;
  whatsappNumber: string;
  updateWhatsAppNumber: (num: string) => void;
  contactPhone: string;
  updateContactPhone: (num: string) => void;
  tableBookings: TableBooking[];
  addTableBooking: (booking: Omit<TableBooking, 'id' | 'createdAt'>) => void;
  updateBookingStatus: (id: string, status: TableBooking['status']) => void;
  assignBookingTable: (id: string, assignedTable: string, markSeated?: boolean) => void;
  deleteBooking: (id: string) => void;
  dispatchOrders: DispatchOrder[];
  addDispatchOrder: (order: Omit<DispatchOrder, 'id' | 'createdAt'>) => void;
  updateOrderStatusById: (id: string, status: DispatchOrder['status']) => void;
  deleteDispatchOrder: (id: string) => void;
  brandHeroTitle: string;
  setBrandHeroTitle: (t: string) => void;
  brandHeroSubtitle: string;
  setBrandHeroSubtitle: (s: string) => void;
  websiteConfig: WebsiteConfig;
  updateWebsiteConfig: (cfg: Partial<WebsiteConfig>) => void;
  resetWebsiteConfig: () => void;
  customBoxConfig: CustomBoxConfig;
  updateCustomBoxConfig: (cfg: Partial<CustomBoxConfig>) => void;
  addCustomBoxItem: (item: Omit<CustomBoxItem, 'id'>) => void;
  updateCustomBoxItem: (id: string, updated: Partial<CustomBoxItem>) => void;
  removeCustomBoxItem: (id: string) => void;
  photoLibrary: PhotoLibraryItem[];
  addToPhotoLibrary: (item: Omit<PhotoLibraryItem, 'id'>) => void;
  removeFromPhotoLibrary: (id: string) => void;
  allowTableReservation: boolean;
  setAllowTableReservation: (enabled: boolean) => void;

  // Active Dining Table Session (QR Code Scans)
  activeTableNumber: string | null;
  setActiveTableNumber: (tableNumber: string | null) => void;
  clearActiveTable: () => void;
  activeFloor: string | null;
  setActiveFloor: (floor: string | null) => void;

  // Operating Outlet Location Session (Gachibowli, Jubilee Hills, HITECH City, Kondapur)
  branches: BranchLocation[];
  activeBranchId: string;
  activeBranch: BranchLocation;
  setActiveBranchId: (branchId: string) => void;

  // RESTAURANT FLOOR ARCHITECTURE & SEATING LAYOUT
  floors: FloorSection[];
  addFloor: (floor: Omit<FloorSection, 'id'>) => { success: boolean; reason?: string } | void;
  updateFloor: (id: string, updates: Partial<FloorSection>) => void;
  deleteFloor: (id: string) => void;
  addTableToFloor: (floorId: string, tableNumber: string) => { success: boolean; reason?: string } | void;
  removeTableFromFloor: (floorId: string, tableNumber: string) => void;
  generateTablesForFloor: (floorId: string, count: number, prefix?: string) => { success: boolean; reason?: string } | void;

  // REAL-TIME TABLE OCCUPANCY & ORDER GATEKEEPER (Firestore Synced)
  tableOccupancy: TableOccupancyRecord[];
  updateTableOccupancy: (
    payload: Omit<TableOccupancyRecord, 'id' | 'tenantId' | 'updatedAt'> & { id?: string }
  ) => Promise<TableOccupancyRecord>;
  isTableBlockedForOrders: (tableNumber?: string | null) => {
    blocked: boolean;
    status?: TableOccupancyStatus;
    reason?: string;
  };

  // SAAS MULTI-TENANT HELPERS
  currencySymbol: string;
  currencyCode: SupportedCurrencyCode;
  displayCurrencyCode: SupportedCurrencyCode;
  setDisplayCurrencyCode: (code: SupportedCurrencyCode) => void;
  applySaaSTemplatePreset: (presetId: string) => void;
  updateDietaryModel: (model: DietaryModelType, badgeLabel?: string, tagline?: string) => void;
  updateCuisines: (cuisines: string[]) => void;
  updateReassuranceBadges: (badges: ReassuranceBadgeItem[]) => void;
  formatPrice: (price: number) => string;

  // SAAS MULTI-TENANT PLATFORM CAPABILITIES
  tenants: TenantAccount[];
  activeTenantId: string;
  activeTenant: TenantAccount;
  switchTenant: (tenantIdOrSlug: string) => void;
  createTenant: (tenantData: Partial<TenantAccount>) => TenantAccount;
  updateTenant: (tenantId: string, updates: Partial<TenantAccount>) => void;
  suspendTenant: (tenantId: string) => void;
  reactivateTenant: (tenantId: string) => void;
  deleteTenant: (tenantId: string) => void;
  approveTenantSignup: (tenantId: string) => void;
  flagTenantSignup: (tenantId: string, reason: string) => void;
  resetTenantSignupReview: (tenantId: string) => void;
  updateTenantFeatureEntitlements: (tenantId: string, entitlements: Partial<TenantFeatureEntitlements>) => void;
  activateTenantV2Suite: (tenantId?: string) => void;
  isCurrentTenantSuspended: boolean;

  // GUEST LOYALTY & REWARDS CRM (V2)
  loyaltyMembers: LoyaltyMemberRecord[];
  redeemAndEarnLoyaltyPoints: (params: {
    phone: string;
    name?: string;
    email?: string;
    orderTotal: number;
    pointsRedeemed?: number;
  }) => Promise<LoyaltyMemberRecord | null>;
  updateLoyaltyMemberPoints: (memberId: string, deltaPoints: number, reason?: string) => Promise<void>;
  updateTenantLoyaltyConfig: (config: Partial<LoyaltyProgramConfig>) => void;

  // HIERARCHICAL MENU BUILDER (Categories -> Subcategories -> Items)
  categories: MenuCategoryMeta[];
  addCategory: (cat: Omit<MenuCategoryMeta, 'id'>) => void;
  updateCategory: (id: string, updated: Partial<MenuCategoryMeta>) => void;
  toggleCategoryAvailability: (categoryId: string) => Promise<void>;
  deleteCategory: (id: string) => void;
  reorderCategories: (newCategories: MenuCategoryMeta[]) => void;
  moveCategoryOrder: (categoryIdentifier: number | string, direction: 'up' | 'down') => void;
  addSubcategory: (categoryId: string, subcategoryName: string) => void;
  removeSubcategory: (categoryId: string, subcategoryName: string) => void;

  // DISH REORDERING & BATCH POSITIONING
  reorderDishes: (newDishes: Dish[]) => void;
  moveDishOrder: (dishId: string, direction: 'up' | 'down') => void;

  // STAGING DRAFT VS LIVE PUBLISHED STATE & FULL MENU PAUSE
  menuPublishStatus: 'published' | 'draft_pending';
  lastPublishedAt: string | null;
  isFullMenuPaused: boolean;
  pauseReason: string;
  publishMenuLive: () => Promise<void>;
  discardDraftChanges: () => void;
  toggleFullMenuPause: (paused?: boolean, reason?: string) => void;
  markDraftPending: () => void;

  // ROLE-BASED ADMIN & SUB-PANEL DELEGATION
  activeStaffRoleId: string;
  setActiveStaffRoleId: (roleId: string) => void;
  activeTenantRoles: CustomRolePanel[];
  addCustomRoleToTenant: (tenantId: string, roleData: Omit<CustomRolePanel, 'id' | 'createdAt'>) => CustomRolePanel;
  updateTenantCustomRole: (tenantId: string, roleId: string, updates: Partial<CustomRolePanel>) => void;
  deleteTenantCustomRole: (tenantId: string, roleId: string) => void;

  // CENTRALIZED AUDIT LOGGING SYSTEM
  auditLogs: AuditLogEntry[];
  logAuditEvent: (entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'tenantId' | 'tenantName'> & { tenantId?: string; tenantName?: string }) => void;
  clearAuditLogs: (tenantId?: string) => void;

  // SECURITY LOCKDOWN (Global Camera Hardware & QR Scan Lock)
  isCameraAndQrLocked: boolean;
  setCameraAndQrLock: (locked: boolean) => void;

  // DIETARY PREFERENCE FILTERS (Vegan, Gluten-free, Nut-free, Low-oil)
  selectedDietaryPreferences: DietaryPreference[];
  setSelectedDietaryPreferences: React.Dispatch<React.SetStateAction<DietaryPreference[]>>;
  toggleDietaryPreference: (preference: DietaryPreference) => void;
  clearDietaryPreferences: () => void;
  isDishDietaryCompliant: (dish: Dish, customPreferences?: DietaryPreference[]) => boolean;
  dietaryCompliantDishCount: number;

  // FIREBASE BACKEND & FIRESTORE REAL-TIME SYNC
  isFirestoreConnected: boolean;
  isFirestoreSeeded: boolean;
  triggerManualFirestoreSync: () => Promise<void>;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

const defaultBookings: TableBooking[] = [
  {
    id: 'TB-1049',
    name: 'Ananya Sharma',
    phone: '+91 98450 12345',
    guests: 4,
    date: '2026-07-05',
    time: '19:30',
    seatingArea: 'Gachibowli Main Dining Hall',
    dietaryPreferences: 'Strictly Jain (No root vegetables)',
    specialOccasion: 'Anniversary Celebration',
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'TB-1050',
    name: 'Vikramaditya Rathore',
    phone: '+91 99887 66554',
    guests: 6,
    date: '2026-07-05',
    time: '20:15',
    seatingArea: 'Private Royal Courtyard',
    dietaryPreferences: 'Sattvic No Onion Garlic',
    specialOccasion: 'Birthday Dinner',
    status: 'seated',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 'TB-1042',
    name: 'Priya & Rajesh Patel',
    phone: '+91 91234 56789',
    guests: 2,
    date: '2026-07-04',
    time: '13:00',
    seatingArea: 'Lotus Garden Terrace',
    dietaryPreferences: 'Vegan Sattvic',
    specialOccasion: 'Casual Lunch',
    status: 'completed',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  }
];

const defaultOrders: DispatchOrder[] = [
  {
    id: 'SHK-884102',
    customerName: 'Meenakshi Sundaram',
    phone: '+91 98765 11223',
    orderType: 'delivery',
    itemsSummary: '2x Dal Baati Churma, 1x Aam Panna, 1x Ghevar',
    totalAmount: 660,
    address: 'Plot 42, Jubilee Hills, Hyderabad',
    status: 'preparing',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'SHK-991204',
    customerName: 'Siddharth Deshmukh',
    phone: '+91 99112 33445',
    orderType: 'pickup',
    itemsSummary: '4x Bedmi Poori with Aloo Sabzi, 2x Thandai',
    totalAmount: 700,
    address: 'Store Counter Pickup',
    status: 'received',
    createdAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 'SHK-772391',
    customerName: 'TechCorp India (Divya)',
    phone: '+91 94433 22110',
    orderType: 'office-box',
    itemsSummary: '15x Corporate Sattvic Executive Thali Box',
    totalAmount: 3750,
    address: 'Mindspace IT Park, Building 9, Hitec City',
    status: 'dispatched',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 'SHK-661283',
    customerName: 'Neha Kapoor',
    phone: '+91 98111 44556',
    orderType: 'delivery',
    itemsSummary: '1x Surati Undhiyu, 1x Shrikhand, 2x Roti',
    totalAmount: 380,
    address: 'Banjara Hills Road No 12',
    status: 'delivered',
    createdAt: new Date(Date.now() - 259200000).toISOString(), // ~3 days ago
  },
  {
    id: 'SHK-552918',
    customerName: 'Amit Bansal',
    phone: '+91 97766 55443',
    orderType: 'delivery',
    itemsSummary: '3x Ven Pongal, 3x Kumbakonam Filter Coffee',
    totalAmount: 450,
    address: 'Kondapur Main Road',
    status: 'delivered',
    createdAt: new Date(Date.now() - 1209600000).toISOString(), // ~14 days ago
  }
];

function normalizeDishRecord(raw: any): Dish {
  const category = Array.isArray(raw?.category)
    ? raw.category.filter((c: any) => typeof c === 'string' && c.trim().length > 0)
    : typeof raw?.category === 'string' && raw.category.trim()
      ? [raw.category.trim()]
      : ['main-course'];
  return {
    ...raw,
    id: String(raw?.id || `dish-${Math.random().toString(36).slice(2, 8)}`),
    name: String(raw?.name || 'Chef Special'),
    region: String(raw?.region || 'House Kitchen'),
    category: category.length > 0 ? category : ['main-course'],
    subcategory: String(raw?.subcategory || ''),
    tags: Array.isArray(raw?.tags) ? raw.tags : [],
    description: String(raw?.description || ''),
    price: Number(raw?.price) || 0,
    components: Array.isArray(raw?.components) ? raw.components : [],
    hasSpiceLevel: Boolean(raw?.hasSpiceLevel),
    hasSweetnessLevel: Boolean(raw?.hasSweetnessLevel),
    isAvailable: raw?.isAvailable !== false,
    isActive: raw?.isActive !== false,
  };
}

function normalizeDishList(list: any): Dish[] {
  if (!Array.isArray(list)) return [];
  return list.filter(Boolean).map(normalizeDishRecord);
}

function mergeTenantsWithSeeds(rawList: TenantAccount[]): TenantAccount[] {
  const filtered = rawList.filter((t) => t && !DEPRECATED_SEED_TENANT_IDS.has(t.id) && !DEPRECATED_SEED_TENANT_IDS.has(t.slug));
  const merged: TenantAccount[] = filtered.map((t): TenantAccount => {
    const safeDishes = normalizeDishList(t.dishes);
    const presetMatch = SEED_TENANTS.find((p) => p.id === t.id || p.slug === t.slug);
    const presetDishes =
      t.id === 'sri-harivansh' ? menuData : (presetMatch?.dishes || []);
    const existingIds = new Set(safeDishes.map((d) => d.id));
    const missingSeedDishes = presetDishes.filter((d) => !existingIds.has(d.id));
    const mergedDishes =
      safeDishes.length === 0
        ? presetDishes
        : missingSeedDishes.length > 0
          ? [...safeDishes, ...missingSeedDishes]
          : safeDishes;

    const existingCats = Array.isArray(t.categories) ? t.categories : [];
    const existingCatIds = new Set(existingCats.map((c) => c.id));
    const missingCats = (presetMatch?.categories || []).filter((c) => !existingCatIds.has(c.id));
    const mergedCategories =
      existingCats.length === 0
        ? (presetMatch?.categories || [])
        : missingCats.length > 0
          ? [...existingCats, ...missingCats]
          : existingCats;

    return {
      ...presetMatch,
      ...t,
      themePalette: t.themePalette || presetMatch?.themePalette,
      websiteConfig: presetMatch?.websiteConfig
        ? { ...presetMatch.websiteConfig, ...(t.websiteConfig || {}) }
        : t.websiteConfig,
      customBoxConfig: t.customBoxConfig || presetMatch?.customBoxConfig,
      floors:
        Array.isArray(t.floors) && t.floors.length > 0
          ? t.floors
          : presetMatch?.floors || getDefaultTenantFloors(t.tableCount || 12),
      categories: mergedCategories,
      dishes: mergedDishes,
    };
  });

  // Ensure every curated flagship seed tenant exists even if Firestore/localStorage omitted one
  for (const seed of SEED_TENANTS) {
    if (!merged.some((m) => m.id === seed.id || m.slug === seed.slug)) {
      merged.push({
        ...seed,
        dishes: seed.id === 'sri-harivansh' && seed.dishes.length === 0 ? menuData : seed.dishes,
      });
    }
  }

  return merged;
}

export const MenuProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // --- MULTI-TENANT PLATFORM STATE ---
  const [tenants, setTenants] = useState<TenantAccount[]>(() => {
    try {
      const saved = localStorage.getItem('saas_tenants');
      if (saved) {
        const parsed: TenantAccount[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return mergeTenantsWithSeeds(parsed);
        }
      }
    } catch {
      // fallback
    }
    return SEED_TENANTS.map((t) =>
      t.id === 'sri-harivansh' && t.dishes.length === 0 ? { ...t, dishes: menuData } : t
    );
  });

  const [activeTenantId, setActiveTenantIdState] = useState<string>(() => {
    try {
      // Check query params in window.location directly
      const searchParams = new URLSearchParams(window.location.search);
      const urlTenant = searchParams.get('tenant') || searchParams.get('r') || searchParams.get('restaurant');
      if (urlTenant && !DEPRECATED_SEED_TENANT_IDS.has(urlTenant)) return urlTenant;

      if (window.location.hash.includes('?')) {
        const hashQuery = window.location.hash.split('?')[1];
        const hashParams = new URLSearchParams(hashQuery);
        const hashTenant = hashParams.get('tenant') || hashParams.get('r') || hashParams.get('restaurant');
        if (hashTenant && !DEPRECATED_SEED_TENANT_IDS.has(hashTenant)) return hashTenant;
      }

      const stored = localStorage.getItem('saas_active_tenant_id');
      if (stored && !DEPRECATED_SEED_TENANT_IDS.has(stored)) return stored;
      return 'sri-harivansh';
    } catch {
      return 'sri-harivansh';
    }
  });

  const [categories, setCategories] = useState<MenuCategoryMeta[]>(() => {
    const current = tenants.find(t => t.id === activeTenantId || t.slug === activeTenantId) || tenants[0];
    return current?.categories && current.categories.length > 0 ? current.categories : MENU_CATEGORIES_META;
  });

  const [dishes, setDishes] = useState<Dish[]>([]);
  const [logoUrl, setLogoUrl] = useState<string>('/logo.png');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('none');
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [whatsappNumber, setWhatsappNumber] = useState<string>('+91 98765 43210');
  const [contactPhone, setContactPhone] = useState<string>('+91 98765 43210');
  const [tableBookings, setTableBookings] = useState<TableBooking[]>([]);
  const [dispatchOrders, setDispatchOrders] = useState<DispatchOrder[]>([]);
  const [brandHeroTitle, setBrandHeroTitleState] = useState<string>('Pure Vedic Dining Experience');
  const [brandHeroSubtitle, setBrandHeroSubtitleState] = useState<string>('No Onion • No Garlic • 100% Pure Ghee & Sattvic Prana');
  const [websiteConfig, setWebsiteConfigState] = useState<WebsiteConfig>(defaultWebsiteConfig);
  const [customBoxConfig, setCustomBoxConfigState] = useState<CustomBoxConfig>(defaultCustomBoxConfig);
  const [photoLibrary, setPhotoLibrary] = useState<PhotoLibraryItem[]>(defaultPhotoLibrary);
  const [allowTableReservation, setAllowTableReservationState] = useState<boolean>(true);

  // Staging Draft vs. Live Published Menu State & Temporary Full-Menu Pause (scoped per tenant / sandbox)
  const [menuPublishStatus, setMenuPublishStatus] = useState<'published' | 'draft_pending'>('published');
  const [lastPublishedAt, setLastPublishedAt] = useState<string | null>(() =>
    readScopedJson<string | null>(activeTenantId, 'last_published', null) || new Date().toISOString()
  );
  const [isFullMenuPaused, setIsFullMenuPaused] = useState<boolean>(() =>
    readScopedJson<boolean>(activeTenantId, 'full_menu_paused', false)
  );
  const [pauseReason, setPauseReason] = useState<string>(() =>
    readScopedJson<string>(activeTenantId, 'pause_reason', 'Kitchen closed for afternoon preparation')
  );

  // 100% Lock Camera & QR Scan function across the main website and platform (controllable from Super Admin)
  const [isCameraAndQrLocked, setIsCameraAndQrLocked] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('saas_superadmin_camera_qr_lock');
      // Default to true (100% locked) unless explicitly unlocked
      return saved !== 'false';
    } catch {
      return true;
    }
  });

  // --- DIETARY PREFERENCE FILTERS (Vegan, Gluten-free, Nut-free, Low-oil) ---
  const [selectedDietaryPreferences, setSelectedDietaryPreferences] = useState<DietaryPreference[]>(() => {
    const parsed = readScopedJson<any[]>(activeTenantId, 'selected_dietary_preferences', []);
    if (Array.isArray(parsed)) {
      return parsed.filter((p: any): p is DietaryPreference =>
        ['vegan', 'gluten-free', 'nut-free', 'low-oil'].includes(p)
      );
    }
    return [];
  });

  // Persist diner preferences scoped cleanly per tenant / demo sandbox
  useEffect(() => {
    writeScopedJson(activeTenantId, 'selected_dietary_preferences', selectedDietaryPreferences);
  }, [selectedDietaryPreferences, activeTenantId]);

  const toggleDietaryPreference = (preference: DietaryPreference) => {
    setSelectedDietaryPreferences(prev =>
      prev.includes(preference)
        ? prev.filter(p => p !== preference)
        : [...prev, preference]
    );
  };

  const clearDietaryPreferences = () => {
    setSelectedDietaryPreferences([]);
  };

  const isDishDietaryCompliant = (dish: Dish, customPreferences?: DietaryPreference[]): boolean => {
    const prefs = customPreferences !== undefined ? customPreferences : selectedDietaryPreferences;
    return isDishCompliant(dish, prefs);
  };

  const dietaryCompliantDishCount = dishes.filter(d => isDishDietaryCompliant(d)).length;

  // --- REAL-TIME FIRESTORE DATABASE STATE & AUTO-MIGRATION ---
  const [isFirestoreConnected, setIsFirestoreConnected] = useState<boolean>(true);
  const [isFirestoreSeeded, setIsFirestoreSeeded] = useState<boolean>(false);

  // Automatic Migration on Boot: Populate Firestore & Hydrate Platform Domain Settings
  useEffect(() => {
    let active = true;
    seedFirestoreIfEmpty().then(res => {
      if (active) {
        setIsFirestoreSeeded(true);
        if (res.seeded) {
          devLog(`[Firestore Database] Migration complete: ${res.dishesCount} dishes & ${res.categoriesCount} categories saved in database.`);
        }
      }
    }).catch(err => {
      console.warn('[Firestore Database] Seed verification warning:', err);
    });

    fetch('/api/platform/settings')
      .then(r => r.ok ? r.json() : null)
      .then(payload => {
        if (active && payload?.success && payload?.data?.platformBaseDomain) {
          setPlatformBaseDomain(payload.data.platformBaseDomain);
        }
      })
      .catch(() => {});

    return () => { active = false; };
  }, []);

  // Real-time Firestore Subscriptions & Direct Tenant Hydration
  useEffect(() => {
    const currentTenantId = activeTenantId || 'sri-harivansh';
    const targetTenant = tenants.find(t => t.id === currentTenantId || t.slug === currentTenantId);

    // If tenant is in URL but not present in local state yet (e.g. fresh phone camera scan), fetch directly from Firestore
    if (!targetTenant && currentTenantId && currentTenantId !== 'sri-harivansh') {
      fetchTenantByIdOrSlug(currentTenantId).then(fetched => {
        if (fetched) {
          setTenants(prev => {
            if (prev.some(t => t.id === fetched.id || t.slug === fetched.slug)) return prev;
            return [fetched, ...prev];
          });
          if (fetched.websiteConfig) {
            setWebsiteConfigState(prev => ({ ...prev, ...fetched.websiteConfig }));
          }
          if (fetched.categories && fetched.categories.length > 0) {
            setCategories(fetched.categories);
          }
          if (fetched.dishes && fetched.dishes.length > 0) {
            setDishes(normalizeDishList(fetched.dishes));
          }
        }
      }).catch(err => {
        console.warn('[Firestore] Direct tenant hydration notice:', err);
      });
    }

    // Immediately isolate memory state to the targeted tenant to prevent cross-tenant bleeding
    if (targetTenant) {
      setCategories(targetTenant.categories && targetTenant.categories.length > 0 
        ? targetTenant.categories 
        : (currentTenantId === 'sri-harivansh' ? MENU_CATEGORIES_META : []));
      setDishes(targetTenant.dishes && targetTenant.dishes.length > 0 
        ? normalizeDishList(targetTenant.dishes) 
        : (currentTenantId === 'sri-harivansh' ? menuData : []));
      setDispatchOrders([]); // Clear previous tenant's dispatch tickets immediately
    }

    // Resolve exact Firestore document ID for subcollections (categories, dishes, orders)
    const effectiveFirestoreTenantId = targetTenant?.id || currentTenantId;

    // 1. Live Dishes Listener from Firestore (Strictly scoped to effectiveFirestoreTenantId)
    const unsubDishes = subscribeToDishes(effectiveFirestoreTenantId, (liveDishes) => {
      if (liveDishes && liveDishes.length > 0) {
        const safeLiveDishes = normalizeDishList(liveDishes);
        if (effectiveFirestoreTenantId === 'sri-harivansh') {
          const liveIds = new Set(safeLiveDishes.map(d => d.id));
          const missingSeedDishes = menuData.filter(d => !liveIds.has(d.id));
          setDishes(missingSeedDishes.length > 0 ? [...safeLiveDishes, ...missingSeedDishes] : safeLiveDishes);
        } else {
          setDishes(safeLiveDishes);
        }
        setIsFirestoreConnected(true);
      } else {
        // Fallback to this tenant's own presets if Firestore subcollection is empty
        const tenantPreset = tenants.find(t => t.id === currentTenantId || t.slug === currentTenantId);
        setDishes(normalizeDishList(tenantPreset?.dishes) || (currentTenantId === 'sri-harivansh' ? menuData : []));
      }
    }, () => setIsFirestoreConnected(false));

    // 2. Live Categories Listener from Firestore (Strictly scoped to effectiveFirestoreTenantId)
    const unsubCategories = subscribeToCategories(effectiveFirestoreTenantId, (liveCats) => {
      if (liveCats && liveCats.length > 0) {
        setCategories(liveCats);
      } else {
        const tenantPreset = tenants.find(t => t.id === currentTenantId || t.slug === currentTenantId);
        setCategories(tenantPreset?.categories || (currentTenantId === 'sri-harivansh' ? MENU_CATEGORIES_META : []));
      }
    });

    // 3. Live Tenants Listener from Firestore
    const unsubTenants = subscribeToTenants((liveTenants) => {
      if (liveTenants && liveTenants.length > 0) {
        const normalizedTenants = mergeTenantsWithSeeds(liveTenants);
        setTenants(normalizedTenants);
        const liveCurrent = normalizedTenants.find(t => t.id === currentTenantId || t.slug === currentTenantId);
        if (liveCurrent?.websiteConfig) {
          setWebsiteConfigState(prev => ({ ...prev, ...liveCurrent.websiteConfig }));
        }
      }
    });

    // 4. Live Orders Listener from Firestore (Strictly scoped to effectiveFirestoreTenantId)
    const unsubOrders = subscribeToOrders(effectiveFirestoreTenantId, (liveOrders) => {
      setDispatchOrders(liveOrders || []);
    });

    // 5. Live Reservations Listener from Firestore (Strictly scoped to effectiveFirestoreTenantId)
    const unsubReservations = subscribeToReservations(effectiveFirestoreTenantId, (liveBookings) => {
      if (liveBookings && liveBookings.length > 0) {
        setTableBookings(liveBookings as TableBooking[]);
      }
    });

    // 6. Live Table Occupancy Listener from Firestore (Seated, Empty, Awaiting Bill, Inactive, Closed)
    const unsubOccupancy = subscribeToTableOccupancy(effectiveFirestoreTenantId, (records) => {
      setTableOccupancy(records || []);
    });

    // 7. Live Guest Loyalty Members Listener from Firestore (V2)
    const unsubLoyalty = subscribeToLoyaltyMembers(effectiveFirestoreTenantId, (members) => {
      if (members && members.length > 0) {
        setLoyaltyMembers(members);
        writeScopedJson(effectiveFirestoreTenantId, 'loyalty_members', members);
      }
    });

    // Initial hydration from backend cache (in case offline or SSR pre-populated)
    fetch(`/api/tenants/${encodeURIComponent(effectiveFirestoreTenantId)}/table-occupancy`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          setTableOccupancy((prev) => (prev.length === 0 ? json.data : prev));
        }
      })
      .catch(() => {
        // Non-blocking
      });

    return () => {
      unsubDishes();
      unsubCategories();
      unsubTenants();
      unsubOrders();
      unsubReservations();
      unsubOccupancy();
      unsubLoyalty();
    };
  }, [activeTenantId]);

  const triggerManualFirestoreSync = async () => {
    try {
      const res = await seedFirestoreIfEmpty();
      if (res.seeded) {
        setIsFirestoreSeeded(true);
      }
    } catch (err) {
      console.error('[Firestore Database] Manual sync failed:', err);
    }
  };

  // --- CENTRALIZED AUDIT LOGGING ENGINE ---
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('saas_audit_logs_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // fallback
    }
    return SEED_AUDIT_LOGS;
  });

  const [tableOccupancy, setTableOccupancy] = useState<TableOccupancyRecord[]>([]);
  const [loyaltyMembers, setLoyaltyMembers] = useState<LoyaltyMemberRecord[]>(() =>
    readScopedJson<LoyaltyMemberRecord[]>(activeTenantId, 'loyalty_members', [])
  );

  const updateTableOccupancy = async (
    payload: Omit<TableOccupancyRecord, 'id' | 'tenantId' | 'updatedAt'> & { id?: string }
  ): Promise<TableOccupancyRecord> => {
    const effectiveTenantId = activeTenantId || 'sri-harivansh';
    const docId =
      payload.id ||
      normalizeTableOccupancyId(payload.floorId || 'main-hall', payload.tableNumber);

    const saved = await setTableOccupancyStatusInFirestore(effectiveTenantId, {
      ...payload,
      id: docId
    });

    setTableOccupancy((prev) => {
      const idx = prev.findIndex((r) => r.id === saved.id);
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = saved;
        return clone;
      }
      return [...prev, saved];
    });

    // Mirror to backend API so server-side /api/orders gatekeeper enforces the exact state
    fetch(
      `/api/tenants/${encodeURIComponent(effectiveTenantId)}/table-occupancy/${encodeURIComponent(docId)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({
          tableNumber: saved.tableNumber,
          floorId: saved.floorId,
          floorName: saved.floorName,
          status: saved.status,
          isActive: saved.isActive,
          guestCount: saved.guestCount,
          guestName: saved.guestName,
          activeOrderId: saved.activeOrderId,
          billAmount: saved.billAmount,
          notes: saved.notes,
          seatedAt: saved.seatedAt,
          billRequestedAt: saved.billRequestedAt,
          updatedBy: saved.updatedBy
        })
      }
    ).catch(() => {
      // Non-blocking fallback when offline or unauthenticated mock mode
    });

    return saved;
  };

  const isTableBlockedForOrders = (tableNum?: string | null) => {
    const clean = String(tableNum || '').trim().toLowerCase();
    if (!clean) return { blocked: false };
    const matched = tableOccupancy.find(
      (rec) => String(rec.tableNumber || '').trim().toLowerCase() === clean
    );
    if (matched && isTableOccupancyBlocked(matched)) {
      const statusLabel = matched.status === 'inactive' ? 'inactive' : 'closed';
      return {
        blocked: true,
        status: matched.status,
        reason: `Table ${matched.tableNumber} is currently marked as ${statusLabel} and is not accepting new orders.`
      };
    }
    return { blocked: false };
  };

  const [activeTableNumber, setActiveTableNumberState] = useState<string | null>(() => {
    try {
      // Check query params in window.location directly
      const searchParams = new URLSearchParams(window.location.search);
      const urlTable = searchParams.get('table') || searchParams.get('t');
      if (urlTable) {
        sessionStorage.setItem('active_dining_table', urlTable);
        localStorage.setItem('active_dining_table', urlTable);
        return urlTable;
      }

      // Check hash params if present
      if (window.location.hash.includes('?')) {
        const hashQuery = window.location.hash.split('?')[1];
        const hashParams = new URLSearchParams(hashQuery);
        const hashTable = hashParams.get('table') || hashParams.get('t');
        if (hashTable) {
          sessionStorage.setItem('active_dining_table', hashTable);
          localStorage.setItem('active_dining_table', hashTable);
          return hashTable;
        }
      }

      return sessionStorage.getItem('active_dining_table') || localStorage.getItem('active_dining_table') || null;
    } catch {
      return null;
    }
  });

  const setActiveTableNumber = (tbl: string | null) => {
    setActiveTableNumberState(tbl);
    try {
      if (tbl && tbl.trim()) {
        sessionStorage.setItem('active_dining_table', tbl.trim());
        localStorage.setItem('active_dining_table', tbl.trim());
      } else {
        sessionStorage.removeItem('active_dining_table');
        localStorage.removeItem('active_dining_table');
      }
    } catch {
      // ignore
    }
  };

  const clearActiveTable = () => {
    setActiveTableNumberState(null);
    try {
      sessionStorage.removeItem('active_dining_table');
      localStorage.removeItem('active_dining_table');
    } catch {
      // ignore
    }
  };

  // Operating Outlet Location Selection (Gachibowli, Jubilee Hills, HITECH City, Kondapur)
  const [activeBranchId, setActiveBranchIdState] = useState<string>(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const urlBranch = searchParams.get('branch') || searchParams.get('location') || searchParams.get('outlet');
      if (urlBranch) {
        const matched = DEFAULT_BRANCHES.find(
          (b) => b.id === urlBranch || b.shortLabel.toLowerCase() === urlBranch.toLowerCase()
        );
        if (matched) {
          localStorage.setItem('active_operating_branch_id', matched.id);
          return matched.id;
        }
      }
      const stored = localStorage.getItem('active_operating_branch_id');
      if (stored && DEFAULT_BRANCHES.some((b) => b.id === stored)) {
        return stored;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_BRANCHES[0].id;
  });

  const activeBranch =
    DEFAULT_BRANCHES.find((b) => b.id === activeBranchId) || DEFAULT_BRANCHES[0];

  const setActiveBranchId = (branchId: string) => {
    const target =
      DEFAULT_BRANCHES.find(
        (b) => b.id === branchId || b.shortLabel.toLowerCase() === branchId.toLowerCase()
      ) || DEFAULT_BRANCHES[0];
    setActiveBranchIdState(target.id);
    try {
      localStorage.setItem('active_operating_branch_id', target.id);
      sessionStorage.setItem('active_operating_branch_id', target.id);
    } catch {
      // ignore
    }
  };

  // Clear transient dining session, table lock & active order state whenever user logs out
  useEffect(() => {
    const handleAuthCleared = () => {
      setActiveTableNumberState(null);
      setActiveFloorState(null);
      setActiveOrderId(null);
      setOrderStatus('none');
      setSelectedDietaryPreferences([]);
      try {
        sessionStorage.removeItem('active_dining_table');
        sessionStorage.removeItem('active_dining_floor');
        localStorage.removeItem('active_dining_table');
        localStorage.removeItem('active_dining_floor');
      } catch {
        // ignore
      }
    };
    window.addEventListener(AUTH_SESSION_CLEARED_EVENT, handleAuthCleared);
    return () => window.removeEventListener(AUTH_SESSION_CLEARED_EVENT, handleAuthCleared);
  }, []);

  // Security Guard: Verify current user holds staff or owner privileges before mutating operational data
  const isStaffOrAdminAuthorized = (): boolean => {
    try {
      // Check active verified staff roster session (Google Auth / Staff PIN)
      const staffRaw = localStorage.getItem('shk_active_staff_session');
      if (staffRaw) {
        const staff = JSON.parse(staffRaw);
        if (staff && staff.role && ['owner', 'manager', 'kitchen', 'captain', 'cashier'].includes(staff.role)) {
          return true;
        }
      }
      // Check standard admin / owner login
      const raw = localStorage.getItem('sri_harivansh_user');
      if (!raw) return false;
      const u = JSON.parse(raw);
      return ['owner', 'kitchen', 'admin', 'super-admin'].includes(u?.role);
    } catch {
      return false;
    }
  };

  // Active Dining Floor Session (e.g. Scanned from QR or selected)
  const [activeFloor, setActiveFloorState] = useState<string | null>(() => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const urlFloor = searchParams.get('floor') || searchParams.get('f');
      if (urlFloor) return urlFloor;

      if (window.location.hash.includes('?')) {
        const hashQuery = window.location.hash.split('?')[1];
        const hashParams = new URLSearchParams(hashQuery);
        const hashFloor = hashParams.get('floor') || hashParams.get('f');
        if (hashFloor) return hashFloor;
      }

      return sessionStorage.getItem('active_dining_floor') || null;
    } catch {
      return null;
    }
  });

  const setActiveFloor = (flr: string | null) => {
    setActiveFloorState(flr);
    try {
      if (flr && flr.trim()) {
        sessionStorage.setItem('active_dining_floor', flr.trim());
      } else {
        sessionStorage.removeItem('active_dining_floor');
      }
    } catch {
      // ignore
    }
  };

  const setAllowTableReservation = (enabled: boolean) => {
    setAllowTableReservationState(enabled);
    localStorage.setItem('sri_harivansh_allow_table_reservation', JSON.stringify(enabled));
  };

  // Active Tenant resolution
  const activeTenant: TenantAccount = tenants.find(t => t.id === activeTenantId || t.slug === activeTenantId) || tenants[0] || SEED_TENANTS[0];
  const isCurrentTenantSuspended = activeTenant.status === 'suspended';

  // Restaurant Floor Sections & Table Layout
  const [floors, setFloors] = useState<FloorSection[]>(() => {
    const current = tenants.find(t => t.id === activeTenantId || t.slug === activeTenantId) || tenants[0];
    return current?.floors && current.floors.length > 0
      ? current.floors
      : getDefaultTenantFloors(current?.tableCount || 12);
  });

  const addFloor = (newFloorData: Omit<FloorSection, 'id'>) => {
    const existingCount = countTenantTables(floors);
    const addingCount = Array.isArray(newFloorData.tables) ? newFloorData.tables.length : 0;
    const capCheck = canAddTablesToTenant(activeTenant, existingCount, addingCount);
    if (!capCheck.allowed) {
      console.warn('[Plan Limit]', capCheck.reason);
      return { success: false, reason: capCheck.reason };
    }
    const newFloor: FloorSection = {
      ...newFloorData,
      id: `floor-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      isActive: newFloorData.isActive !== false
    };
    const updatedFloors = [...floors, newFloor];
    setFloors(updatedFloors);
    updateTenant(activeTenant.id, { floors: updatedFloors, tableCount: existingCount + addingCount });
    return { success: true };
  };

  const updateFloor = (id: string, updates: Partial<FloorSection>) => {
    const updatedFloors = floors.map(f => f.id === id ? { ...f, ...updates } : f);
    setFloors(updatedFloors);
    updateTenant(activeTenant.id, { floors: updatedFloors });
  };

  const deleteFloor = (id: string) => {
    const updatedFloors = floors.filter(f => f.id !== id);
    setFloors(updatedFloors);
    updateTenant(activeTenant.id, { floors: updatedFloors, tableCount: countTenantTables(updatedFloors) });
  };

  const addTableToFloor = (floorId: string, tableNumber: string) => {
    const cleanTbl = tableNumber.trim();
    if (!cleanTbl) return { success: false, reason: 'Table label cannot be empty.' };
    const targetFloor = floors.find(f => f.id === floorId);
    if (targetFloor && targetFloor.tables.includes(cleanTbl)) {
      return { success: false, reason: `Table "${cleanTbl}" already exists on ${targetFloor.name}.` };
    }
    const existingCount = countTenantTables(floors);
    const capCheck = canAddTablesToTenant(activeTenant, existingCount, 1);
    if (!capCheck.allowed) {
      console.warn('[Plan Limit]', capCheck.reason);
      return { success: false, reason: capCheck.reason };
    }
    const updatedFloors = floors.map(f => {
      if (f.id === floorId && !f.tables.includes(cleanTbl)) {
        return { ...f, tables: [...f.tables, cleanTbl] };
      }
      return f;
    });
    setFloors(updatedFloors);
    updateTenant(activeTenant.id, { floors: updatedFloors, tableCount: countTenantTables(updatedFloors) });
    return { success: true };
  };

  const removeTableFromFloor = (floorId: string, tableNumber: string) => {
    const updatedFloors = floors.map(f => {
      if (f.id === floorId) {
        return { ...f, tables: f.tables.filter(t => t !== tableNumber) };
      }
      return f;
    });
    setFloors(updatedFloors);
    updateTenant(activeTenant.id, { floors: updatedFloors, tableCount: countTenantTables(updatedFloors) });
  };

  const generateTablesForFloor = (floorId: string, count: number, prefix: string = '') => {
    const safeCount = Math.max(1, Math.min(100, count));
    const currentFloorTables = floors.find(f => f.id === floorId)?.tables.length || 0;
    const otherFloorsTables = Math.max(0, countTenantTables(floors) - currentFloorTables);
    const capCheck = canAddTablesToTenant(activeTenant, otherFloorsTables, safeCount);
    if (!capCheck.allowed) {
      console.warn('[Plan Limit]', capCheck.reason);
      return { success: false, reason: capCheck.reason };
    }
    const generated = Array.from({ length: safeCount }).map((_, i) => 
      prefix ? `${prefix}${String(i + 1).padStart(2, '0')}` : String(i + 1).padStart(2, '0')
    );
    const updatedFloors = floors.map(f => {
      if (f.id === floorId) {
        return { ...f, tablePrefix: prefix, tables: generated };
      }
      return f;
    });
    setFloors(updatedFloors);
    updateTenant(activeTenant.id, { floors: updatedFloors, tableCount: countTenantTables(updatedFloors) });
    return { success: true };
  };

  // Synchronize state and dynamic theme tokens when activeTenant changes
  useEffect(() => {
    if (activeTenant) {
      setWebsiteConfigState(activeTenant.websiteConfig || defaultWebsiteConfig);
      setCategories(activeTenant.categories && activeTenant.categories.length > 0 ? activeTenant.categories : MENU_CATEGORIES_META);
      setFloors(activeTenant.floors && activeTenant.floors.length > 0 
        ? activeTenant.floors 
        : getDefaultTenantFloors(activeTenant.tableCount || 12)
      );
      
      const currentDishes = activeTenant.dishes && activeTenant.dishes.length > 0 
        ? activeTenant.dishes 
        : (activeTenant.id === 'sri-harivansh' ? menuData : []);
      setDishes(currentDishes);
      
      if (activeTenant.websiteConfig?.restaurantLogo) {
        setLogoUrl(activeTenant.websiteConfig.restaurantLogo);
      } else {
        setLogoUrl(readScopedJson<string>(activeTenant.id, 'logo_url', '/logo.png'));
      }
      if (activeTenant.websiteConfig?.heroTitle) {
        setBrandHeroTitleState(activeTenant.websiteConfig.heroTitle);
      }
      if (activeTenant.websiteConfig?.heroSubtitle) {
        setBrandHeroSubtitleState(activeTenant.websiteConfig.heroSubtitle);
      }
      if (activeTenant.whatsappNumber) {
        setWhatsappNumber(activeTenant.whatsappNumber);
      }
      if (activeTenant.phone) {
        setContactPhone(activeTenant.phone);
      }

      // Isolate per-tenant transient UI state cleanly on tenant switches
      setIsFullMenuPaused(Boolean(activeTenant.isFullMenuPaused));
      if (activeTenant.pauseReason) {
        setPauseReason(activeTenant.pauseReason);
      }
      setActiveOrderId(readScopedJson<string | null>(activeTenant.id, 'active_order_id', null));
      setOrderStatus(readScopedJson<OrderStatus>(activeTenant.id, 'order_status', 'none'));
      setTableBookings(readScopedJson<TableBooking[]>(activeTenant.id, 'bookings', []));
      setDispatchOrders(readScopedJson<DispatchOrder[]>(activeTenant.id, 'dispatch_orders', []));
      setLoyaltyMembers(readScopedJson<LoyaltyMemberRecord[]>(activeTenant.id, 'loyalty_members', []));
      setCustomBoxConfigState(
        readScopedJson<CustomBoxConfig>(
          activeTenant.id,
          'custom_box_config',
          activeTenant.customBoxConfig || getTenantDefaultCustomBoxConfig(activeTenant.id)
        )
      );

      const scopedPrefs = readScopedJson<any[]>(activeTenant.id, 'selected_dietary_preferences', []);
      setSelectedDietaryPreferences(
        Array.isArray(scopedPrefs)
          ? scopedPrefs.filter((p: any): p is DietaryPreference => ['vegan', 'gluten-free', 'nut-free', 'low-oil'].includes(p))
          : []
      );

      // Apply runtime color theme tokens:
      // In demo mode, always apply the active restaurant's curated theme palette so outlet switching visibly transforms the UI.
      const userStoredTheme = getStoredThemePalette();
      const targetPaletteId = isDemoModeRoute()
        ? (activeTenant.themePalette || 'sattvicGold')
        : (userStoredTheme || activeTenant.themePalette || 'sattvicGold');
      const palette = SAAS_COLOR_PALETTES[targetPaletteId] || SAAS_COLOR_PALETTES.sattvicGold;
      applyThemeToDocument(palette);

      // Dynamically apply custom branding colors only when they don't overwrite the active preset theme
      if (!activeTenant.themePalette && !userStoredTheme) {
        if (activeTenant.websiteConfig?.primaryColor) {
          document.documentElement.style.setProperty('--color-saffron', activeTenant.websiteConfig.primaryColor);
          document.documentElement.style.setProperty('--color-saffron-dark', activeTenant.websiteConfig.primaryColor);
        }
        if (activeTenant.websiteConfig?.secondaryColor) {
          document.documentElement.style.setProperty('--color-forest', activeTenant.websiteConfig.secondaryColor);
          document.documentElement.style.setProperty('--color-forest-dark', activeTenant.websiteConfig.secondaryColor);
        }
        if (activeTenant.websiteConfig?.accentGoldColor) {
          document.documentElement.style.setProperty('--color-gold', activeTenant.websiteConfig.accentGoldColor);
        }
      }

      setBaseMenuCurrency(
        activeTenant.websiteConfig?.currencyCode ||
          activeTenant.websiteConfig?.currencySymbol ||
          'INR'
      );
    }
  }, [
    activeTenantId, 
    activeTenant?.themePalette, 
    activeTenant?.websiteConfig?.primaryColor, 
    activeTenant?.websiteConfig?.secondaryColor, 
    activeTenant?.websiteConfig?.accentGoldColor,
    activeTenant?.websiteConfig?.currencyCode,
    activeTenant?.websiteConfig?.currencySymbol
  ]);

  // Save tenants map to localStorage
  const persistTenants = (updatedTenants: TenantAccount[]) => {
    setTenants(updatedTenants);
    localStorage.setItem('saas_tenants', JSON.stringify(updatedTenants));
  };

  // Centralized Audit Log Dispatcher
  const logAuditEvent = (entryData: Omit<AuditLogEntry, 'id' | 'timestamp' | 'tenantId' | 'tenantName'> & { tenantId?: string; tenantName?: string }) => {
    const currentTenant = tenants.find(t => t.id === (entryData.tenantId || activeTenantId)) || activeTenant;
    const newEntry: AuditLogEntry = {
      ...entryData,
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      tenantId: entryData.tenantId || currentTenant.id,
      tenantName: entryData.tenantName || currentTenant.name
    };

    setAuditLogs(prev => {
      const updated = [newEntry, ...prev].slice(0, 500);
      try {
        localStorage.setItem('saas_audit_logs_v1', JSON.stringify(updated));
      } catch {
        // storage overflow fallback
      }
      return updated;
    });

    // Asynchronously replicate to server endpoint if online
    try {
      fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry)
      }).catch(() => {});
    } catch {
      // ignore
    }
  };

  const clearAuditLogs = (tenantId?: string) => {
    setAuditLogs(prev => {
      const updated = tenantId ? prev.filter(l => l.tenantId !== tenantId) : [];
      localStorage.setItem('saas_audit_logs_v1', JSON.stringify(updated));
      return updated;
    });
  };

  // 100% Lock or Unlock Camera & QR Scanner across platform (Super Admin controlled)
  const setCameraAndQrLock = (locked: boolean) => {
    setIsCameraAndQrLocked(locked);
    try {
      localStorage.setItem('saas_superadmin_camera_qr_lock', locked ? 'true' : 'false');
    } catch (e) {
      console.warn('Could not persist camera lock setting', e);
    }
    logAuditEvent({
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'security_policy_change',
      actionTitle: locked ? 'Camera & QR Scanner 100% Locked' : 'Camera & QR Scanner Unlocked',
      targetEntity: 'Platform Security / Camera & QR Scan System',
      summary: locked 
        ? 'Super Admin enforced 100% lock on camera hardware and QR scanning across the main website and platform.'
        : 'Super Admin unlocked camera hardware and QR scanning across the platform.',
      severity: locked ? 'warning' : 'info',
      newValue: { cameraAndQrLocked: locked }
    });
  };

  // Switch Active Tenant
  const switchTenant = (tenantIdOrSlug: string) => {
    if (!tenantIdOrSlug || !tenantIdOrSlug.trim()) return;
    const clean = tenantIdOrSlug.trim();
    const target = tenants.find(t => t.id === clean || t.slug === clean);

    // Clear stale local theme override in demo mode so switching restaurants immediately previews their own theme
    if (isDemoModeRoute()) {
      try {
        localStorage.removeItem(USER_THEME_STORAGE_KEY);
      } catch {
        // ignore
      }
    }

    if (target) {
      setActiveTenantIdState(target.id);
      notifyTenantSwitched(target.id);
      
      // Update URL param dynamically if present
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('tenant') || url.searchParams.has('r') || url.searchParams.has('restaurant')) {
          url.searchParams.set('tenant', target.slug);
          window.history.replaceState({}, '', url.toString());
        }
      } catch {
        // ignore
      }
    } else {
      // If target is not yet loaded in local state (e.g. diner scanned QR on phone)
      setActiveTenantIdState(clean);
      notifyTenantSwitched(clean);

      fetchTenantByIdOrSlug(clean).then(fetched => {
        if (fetched) {
          setTenants(prev => {
            if (prev.some(t => t.id === fetched.id || t.slug === fetched.slug)) return prev;
            return [fetched, ...prev];
          });
          if (fetched.websiteConfig) {
            setWebsiteConfigState(prev => ({ ...prev, ...fetched.websiteConfig }));
          }
          if (fetched.categories && fetched.categories.length > 0) {
            setCategories(fetched.categories);
          }
          if (fetched.dishes && fetched.dishes.length > 0) {
            setDishes(fetched.dishes);
          }
        }
      }).catch(err => {
        console.warn('[Firestore] switchTenant direct fetch notice:', err);
      });
    }
  };

  // Create New Restaurant Tenant
  const createTenant = (tenantData: Partial<TenantAccount>): TenantAccount => {
    const slugBase = (tenantData.name || 'new-restaurant')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const cleanSlug = tenantData.slug && tenantData.slug.trim()
      ? tenantData.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      : `${slugBase}-${randomSuffix}`;
    // Unify ID and slug so QR URLs, Firestore documents, and subcollections match identically
    const newId = tenantData.id || cleanSlug;

    const newWebsiteConfig: WebsiteConfig = {
      ...defaultWebsiteConfig,
      ...(tenantData.websiteConfig || {}),
      restaurantName: tenantData.name || 'New Restaurant',
      restaurantTagline: tenantData.tagline || 'Fresh Food & Great Taste',
      dietaryModel: tenantData.websiteConfig?.dietaryModel || 'veg-nonveg',
      dietaryBadgeLabel: tenantData.websiteConfig?.dietaryBadgeLabel || 'Freshly Prepared Daily',
      dietaryTagline: tenantData.websiteConfig?.dietaryTagline || 'Authentic Taste · Quality Ingredients',
      cuisineTypes: tenantData.websiteConfig?.cuisineTypes || ['Multi-Cuisine', 'Street Food & Snacks'],
      restaurantType: tenantData.websiteConfig?.restaurantType || 'Casual Dining',
      currencyCode: normalizeCurrencyCode(
        tenantData.websiteConfig?.currencyCode || tenantData.websiteConfig?.currencySymbol || 'INR'
      ),
      currencySymbol: getCurrencySymbol(
        tenantData.websiteConfig?.currencyCode || tenantData.websiteConfig?.currencySymbol || 'INR'
      ),
      restaurantAddress: tenantData.websiteConfig?.restaurantAddress || '123 Food Street, Downtown Hub',
      operatingHours: tenantData.websiteConfig?.operatingHours || '10:00 AM – 11:00 PM (Daily)',
      heroTitle: tenantData.name || 'New Restaurant',
      heroSubtitle: tenantData.tagline || 'Experience delicious flavours cooked with passion and care.'
    };

    const initialCategories: MenuCategoryMeta[] = tenantData.categories && tenantData.categories.length > 0
      ? tenantData.categories
      : [
          {
            id: 'starters',
            name: 'Appetizers & Starters',
            hindiName: 'शुरुआत एवं नाश्ता',
            description: 'Crispy bites and freshly seasoned starters.',
            subcategories: ['Chef Specials', 'Crispy Bites', 'Platters']
          },
          {
            id: 'main-course',
            name: 'Main Course Specialties',
            hindiName: 'मुख्य भोजन',
            description: 'Rich, flavorful gravies, grills, and signature entrees.',
            subcategories: ['Signature Curries', 'Rice & Breads', 'Combos']
          },
          {
            id: 'beverages-desserts',
            name: 'Beverages & Desserts',
            hindiName: 'पेय एवं मिष्ठान',
            description: 'Refreshing drinks and handcrafted sweet treats.',
            subcategories: ['Cold Coolers', 'Hot Brews', 'Desserts']
          }
        ];

    let cleanCustomDomain: string | undefined;
    let domainStatus: TenantAccount['domainStatus'] = 'subdomain_active';
    let dnsRecords: TenantAccount['dnsRecords'] | undefined;
    if (tenantData.customDomain && tenantData.customDomain.trim()) {
      const domainCheck = isValidCustomDomain(tenantData.customDomain);
      if (domainCheck.valid) {
        cleanCustomDomain = domainCheck.hostname;
        domainStatus = tenantData.domainStatus === 'verified' ? 'verified' : 'pending_dns';
        dnsRecords = tenantData.dnsRecords || buildDnsRecordsForDomain(domainCheck.hostname, newId);
      }
    }

    const resolvedWorkflow = tenantData.orderWorkflow || 'view_only';
    const isSattvicTenant =
      newId === 'sri-harivansh' || newWebsiteConfig.dietaryModel === 'pure-sattvic';
    const cleanFeatureOverrides: Partial<Record<import('../types/entitlements').FeatureKey, boolean>> = {
      ...(!isSattvicTenant
        ? {
            ayurvedicRecommender: false,
            ayurvedaWisdomBanner: false,
            regionalMap: false,
            officeBoxService: false,
          }
        : {}),
      ...(resolvedWorkflow === 'view_only'
        ? {
            cartOrdering: false,
            liveOrderTracker: false,
          }
        : {}),
      ...(tenantData.featureOverrides || {}),
    };

    if (resolvedWorkflow === 'view_only') {
      newWebsiteConfig.showOrderTracker = false;
      newWebsiteConfig.showCartButton = false;
    }

    const normalizedPlan = normalizePlanId(tenantData.plan);
    const resolvedEntitlements = toBooleanEntitlements(
      resolveEffectiveEntitlements({
        plan: normalizedPlan,
        purchasedAddonIds: tenantData.purchasedAddonIds,
        featureOverrides: cleanFeatureOverrides
      })
    );
    const nowIso = new Date().toISOString();
    const trialEndsAt = tenantData.trialEndsAt || calculateTrialEndsAt(14);
    const targetCycle = tenantData.billingCycle === 'annual' ? 'annual' : 'monthly';
    const capacitySpec = calculateRestaurantCapacitySpec(
      tenantData.concurrentUsersLimit ?? (normalizedPlan === 'starter' ? 50 : normalizedPlan === 'pro' ? 250 : 1000),
      normalizedPlan,
      targetCycle
    );

    const newTenant: TenantAccount = {
      id: newId,
      slug: cleanSlug,
      subdomain: tenantData.subdomain || buildDefaultTenantSubdomain(cleanSlug),
      ...(cleanCustomDomain ? { customDomain: cleanCustomDomain } : {}),
      domainStatus,
      ...(dnsRecords ? { dnsRecords } : {}),
      name: tenantData.name || 'New Restaurant',
      tagline: tenantData.tagline || 'Fresh Food & Great Taste',
      ownerEmail: tenantData.ownerEmail || 'owner@restaurant.com',
      ownerName: tenantData.ownerName || 'Restaurant Owner',
      phone: tenantData.phone || '+91 98765 00000',
      whatsappNumber: tenantData.whatsappNumber || '+91 98765 00000',
      status: tenantData.status || 'active',
      plan: normalizedPlan,
      tableCount: tenantData.tableCount || 15,
      qrScansCount: 0,
      menuViewsCount: 0,
      createdAt: nowIso,
      lastActive: 'Just now',
      lastMenuUpdateAt: nowIso,
      websiteConfig: newWebsiteConfig,
      categories: initialCategories,
      dishes: tenantData.dishes || [],
      floors: tenantData.floors && tenantData.floors.length > 0
        ? tenantData.floors
        : getDefaultTenantFloors(tenantData.tableCount || 15),
      featureEntitlements: tenantData.featureEntitlements
        ? { ...resolvedEntitlements, ...tenantData.featureEntitlements }
        : resolvedEntitlements,
      ...(tenantData.purchasedAddonIds ? { purchasedAddonIds: tenantData.purchasedAddonIds } : {}),
      featureOverrides: cleanFeatureOverrides,
      trialEndsAt,
      capacityProfileId: tenantData.capacityProfileId || capacitySpec.profileId,
      concurrentUsersLimit: tenantData.concurrentUsersLimit ?? capacitySpec.concurrentUsers,
      allocatedRpmQuota: tenantData.allocatedRpmQuota ?? capacitySpec.tokenBucketRpmLimit,
      capacityAddonAmount: tenantData.capacityAddonAmount ?? capacitySpec.capacityAddonInr,
      billingCycle: targetCycle,
      gstin: tenantData.gstin || '',
      paymentStatus: tenantData.paymentStatus || 'trial',
      planAmount: tenantData.planAmount ?? capacitySpec.totalSaaSPriceInr,
      ownerUid: tenantData.ownerUid || '',
      verificationMethod: tenantData.verificationMethod || 'email',
      isOwnerVerified: tenantData.isOwnerVerified !== false,
      ownerVerifiedAt: tenantData.ownerVerifiedAt || nowIso,
      approvalStatus: tenantData.approvalStatus || 'pending_review',
      flaggedReason: tenantData.flaggedReason || '',
      approvedAt: tenantData.approvedAt || '',
      flaggedAt: tenantData.flaggedAt || '',
      orderWorkflow: resolvedWorkflow,
      fssaiNumber: tenantData.fssaiNumber || '',
      operatingHours: tenantData.operatingHours || '10:00 AM – 11:00 PM (Daily)',
      address: tenantData.address || ''
    };

    const updatedTenants = [...tenants.filter(t => t.id !== newId), newTenant];
    persistTenants(updatedTenants);
    switchTenant(newId);
    setBaseMenuCurrency(newWebsiteConfig.currencyCode);

    // Save directly into Firestore cloud database & Express Backend API
    saveTenantToFirestore(newTenant).catch(err => {
      console.warn('[Firestore] Error saving new tenant to Firestore:', err);
    });

    fetch('/api/tenants', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(newTenant)
    }).catch(err => console.warn('[API] Tenant provisioning notice:', err));

    if (newTenant.categories && newTenant.categories.length > 0) {
      newTenant.categories.forEach(cat => {
        saveCategoryToFirestore(newTenant.id, cat).catch(err => {
          console.warn('[Firestore] Error saving initial category:', err);
        });
      });
    }

    if (newTenant.dishes && newTenant.dishes.length > 0) {
      newTenant.dishes.forEach(dish => {
        saveDishToFirestore(newTenant.id, dish).catch(err => {
          console.warn('[Firestore] Error saving initial dish:', err);
        });
      });
    }

    logAuditEvent({
      actorName: newTenant.ownerName || 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'tenant_create',
      actionTitle: 'New Restaurant Registered',
      targetEntity: newTenant.name,
      summary: `Registered new restaurant "${newTenant.name}" (${newTenant.subdomain || newTenant.slug}) on ${newTenant.plan.toUpperCase()} tier with ${newTenant.tableCount} dining tables`,
      severity: 'info',
      tenantId: newTenant.id,
      tenantName: newTenant.name
    });

    return newTenant;
  };

  // Update Tenant Details
  const updateTenant = (tenantId: string, updates: Partial<TenantAccount>) => {
    const updated = tenants.map(t => {
      if (t.id !== tenantId) return t;
      return {
        ...t,
        ...updates,
        websiteConfig: updates.websiteConfig ? { ...t.websiteConfig, ...updates.websiteConfig } : t.websiteConfig,
        lastActive: 'Just now'
      };
    });
    persistTenants(updated);
    
    // Direct sync to Firestore & Backend API
    const updatedTarget = updated.find(t => t.id === tenantId);
    if (updatedTarget) {
      saveTenantToFirestore(updatedTarget).catch(err => console.warn('[Firestore] Tenant sync error:', err));
      fetch(`/api/tenants/${encodeURIComponent(tenantId)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify(updates)
      }).catch(err => console.warn('[API] Tenant update notice:', err));
    }

    if (tenantId === activeTenantId || (activeTenant && activeTenant.id === tenantId)) {
      if (updates.websiteConfig) {
        setWebsiteConfigState(prev => ({ ...prev, ...updates.websiteConfig }));
      }
      if (updates.categories) {
        setCategories(updates.categories);
      }
      if (updates.dishes) {
        setDishes(updates.dishes);
      }
      if (updates.whatsappNumber) {
        setWhatsappNumber(updates.whatsappNumber);
      }
      if (updates.phone) {
        setContactPhone(updates.phone);
      }
    }
  };

  // Suspend Tenant
  const suspendTenant = (tenantId: string) => {
    updateTenant(tenantId, { status: 'suspended' });
    logAuditEvent({
      actorName: 'Platform Super Admin',
      actorRole: 'super_admin',
      actionType: 'tenant_status_change',
      actionTitle: 'Tenant Suspended',
      targetEntity: tenantId,
      summary: `Suspended restaurant tenant instance "${tenantId}"`,
      severity: 'critical',
      tenantId
    });
  };

  // Reactivate Tenant
  const reactivateTenant = (tenantId: string) => {
    updateTenant(tenantId, { status: 'active' });
    logAuditEvent({
      actorName: 'Platform Super Admin',
      actorRole: 'super_admin',
      actionType: 'tenant_status_change',
      actionTitle: 'Tenant Reactivated',
      targetEntity: tenantId,
      summary: `Re-activated restaurant tenant instance "${tenantId}"`,
      severity: 'info',
      tenantId
    });
  };

  // Delete Tenant
  const deleteTenant = (tenantId: string) => {
    if (tenants.length <= 1) return; // Prevent deleting the last tenant
    const filtered = tenants.filter(t => t.id !== tenantId);
    persistTenants(filtered);
    fetch(`/api/tenants/${encodeURIComponent(tenantId)}`, {
      method: 'DELETE',
      headers: getAuthHeaders(false)
    }).catch(err => console.warn('[API] Tenant delete notice:', err));
    if (activeTenantId === tenantId) {
      switchTenant(filtered[0].id);
    }
  };

  // Approve Restaurant Signup (Super Admin Governance)
  const approveTenantSignup = (tenantId: string) => {
    updateTenant(tenantId, {
      approvalStatus: 'approved',
      status: 'active',
      approvedAt: new Date().toISOString()
    });
    logAuditEvent({
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'tenant_status_change',
      actionTitle: 'Restaurant Signup Approved',
      targetEntity: tenantId,
      summary: `Approved restaurant portal signup "${tenantId}". Digital menu and dining access activated.`,
      severity: 'info',
      tenantId
    });
  };

  // Flag Restaurant Signup (Super Admin Governance)
  const flagTenantSignup = (tenantId: string, reason: string) => {
    updateTenant(tenantId, {
      approvalStatus: 'flagged',
      status: 'suspended',
      flaggedReason: reason,
      flaggedAt: new Date().toISOString()
    });
    logAuditEvent({
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'tenant_status_change',
      actionTitle: 'Restaurant Signup Flagged',
      targetEntity: tenantId,
      summary: `Flagged restaurant portal signup "${tenantId}" for review: "${reason}". Public menu access suspended.`,
      severity: 'warning',
      tenantId
    });
  };

  // Reset Restaurant Signup Review (Super Admin Governance)
  const resetTenantSignupReview = (tenantId: string) => {
    updateTenant(tenantId, {
      approvalStatus: 'pending_review',
      flaggedReason: '',
      flaggedAt: ''
    });
    logAuditEvent({
      actorName: 'Super Admin',
      actorRole: 'super_admin',
      actionType: 'tenant_status_change',
      actionTitle: 'Restaurant Signup Reset to Pending Review',
      targetEntity: tenantId,
      summary: `Reset approval status for restaurant "${tenantId}" to pending review.`,
      severity: 'info',
      tenantId
    });
  };

  // Update Tenant Feature Entitlements (Super Admin Control)
  const updateTenantFeatureEntitlements = (tenantId: string, entitlements: Partial<TenantFeatureEntitlements>) => {
    const targetTenant = tenants.find(t => t.id === tenantId);
    const currentEntitlements = targetTenant?.featureEntitlements || defaultFeatureEntitlements;
    const merged = { ...currentEntitlements, ...entitlements };
    updateTenant(tenantId, { featureEntitlements: merged });
    updateFeatureEntitlementsInFirestore(tenantId, merged).catch(err => console.warn('[Firestore] Entitlements sync error:', err));
    logAuditEvent({
      actorName: 'Platform Super Admin',
      actorRole: 'super_admin',
      actionType: 'feature_entitlement_update',
      actionTitle: 'Feature Entitlements Updated',
      targetEntity: `${targetTenant?.name || tenantId} Entitlements`,
      summary: `Updated feature allocations (Active modules: ${Object.entries(merged).filter(([_, v]) => v).map(([k]) => k).join(', ')})`,
      severity: 'warning',
      tenantId
    });
  };

  // Activate Full SaaS Version 2 Suite (1-Click upgrade from v1 view_only mode)
  const activateTenantV2Suite = (tenantId?: string) => {
    const targetId = tenantId || activeTenant.id;
    const targetTenant = tenants.find(t => t.id === targetId) || activeTenant;
    const v2Updates = buildV2ActivationUpdates(targetTenant);
    updateTenant(targetId, v2Updates);
    if (v2Updates.featureEntitlements) {
      updateFeatureEntitlementsInFirestore(targetId, v2Updates.featureEntitlements).catch(err =>
        console.warn('[Firestore] v2 entitlement sync error:', err)
      );
    }
    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'feature_entitlement_update',
      actionTitle: 'Activated SaaS Version 2 Suite',
      targetEntity: targetTenant.name,
      summary: `Upgraded ${targetTenant.name} from Version 1 showcase to Version 2 full commerce suite (Online Payments, Reservations & Waitlist, Guest Loyalty CRM, Automated Edge SSL).`,
      severity: 'info',
      tenantId: targetId
    });
  };

  // Guest Loyalty & Rewards CRM Handlers (V2)
  const updateTenantLoyaltyConfig = (config: Partial<LoyaltyProgramConfig>) => {
    const nextConfig: LoyaltyProgramConfig = {
      ...DEFAULT_LOYALTY_CONFIG,
      ...(activeTenant.loyaltyConfig || {}),
      ...config,
    };
    updateTenant(activeTenant.id, { loyaltyConfig: nextConfig });
    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'feature_entitlement_update',
      actionTitle: 'Updated Guest Loyalty Rules',
      targetEntity: activeTenant.name,
      summary: `Configured loyalty rewards (${nextConfig.pointsPer100Inr} pts/100, ₹${nextConfig.redeemValuePerPoint}/pt, ${nextConfig.enabled ? 'Enabled' : 'Paused'}).`,
      severity: 'info',
      tenantId: activeTenant.id
    });
  };

  const redeemAndEarnLoyaltyPoints = async ({
    phone,
    name,
    email,
    orderTotal,
    pointsRedeemed = 0,
  }: {
    phone: string;
    name?: string;
    email?: string;
    orderTotal: number;
    pointsRedeemed?: number;
  }): Promise<LoyaltyMemberRecord | null> => {
    const targetTenantId = activeTenant?.id || 'sri-harivansh';
    const phoneKey = normalizePhoneKey(phone);
    if (!phoneKey) return null;

    const loyaltyCfg: LoyaltyProgramConfig = {
      ...DEFAULT_LOYALTY_CONFIG,
      ...(activeTenant?.loyaltyConfig || {}),
    };
    if (!loyaltyCfg.enabled) return null;

    const existing = loyaltyMembers.find(
      (m) => normalizePhoneKey(m.phone) === phoneKey || m.id === `lm_${phoneKey}`
    );

    const safeRedeemed = existing
      ? Math.max(0, Math.min(existing.pointsBalance, Math.floor(pointsRedeemed || 0)))
      : 0;
    const isNewMember = !existing;
    const baseEarned = calculatePointsEarned(orderTotal, loyaltyCfg, existing?.tier || 'Bronze');
    const welcomeBonus = isNewMember ? Math.max(0, loyaltyCfg.welcomeBonusPoints) : 0;
    const earnedTotal = baseEarned + welcomeBonus;

    const nowIso = new Date().toISOString();
    const newLifetimeEarned = (existing?.lifetimeEarned || 0) + earnedTotal;
    const nextMember: LoyaltyMemberRecord = {
      id: existing?.id || `lm_${phoneKey}`,
      tenantId: targetTenantId,
      phone: phone.trim(),
      name: (name && name.trim()) || existing?.name || 'Valued Guest',
      ...(email || existing?.email ? { email: (email || existing?.email || '').trim() } : {}),
      pointsBalance: Math.max(0, (existing?.pointsBalance || 0) - safeRedeemed + earnedTotal),
      lifetimeEarned: newLifetimeEarned,
      lifetimeRedeemed: (existing?.lifetimeRedeemed || 0) + safeRedeemed,
      visitCount: (existing?.visitCount || 0) + 1,
      totalSpent: (existing?.totalSpent || 0) + Math.max(0, Number(orderTotal) || 0),
      tier: computeLoyaltyTier(newLifetimeEarned),
      lastVisitAt: nowIso,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    setLoyaltyMembers((prev) => {
      const idx = prev.findIndex((m) => m.id === nextMember.id || normalizePhoneKey(m.phone) === phoneKey);
      const updated = idx >= 0 ? prev.map((m, i) => (i === idx ? nextMember : m)) : [nextMember, ...prev];
      writeScopedJson(targetTenantId, 'loyalty_members', updated);
      return updated;
    });

    if (!isDemoModeRoute()) {
      upsertLoyaltyMemberInFirestore(targetTenantId, nextMember).catch((err) =>
        console.warn('[Firestore] Loyalty sync notice:', err)
      );
      fetch(`/api/v2/loyalty/${encodeURIComponent(targetTenantId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextMember),
      }).catch(() => {});
    }

    return nextMember;
  };

  const updateLoyaltyMemberPoints = async (
    memberId: string,
    deltaPoints: number,
    reason: string = 'Owner adjustment'
  ): Promise<void> => {
    const targetTenantId = activeTenant?.id || 'sri-harivansh';
    const existing = loyaltyMembers.find((m) => m.id === memberId);
    if (!existing) return;

    const delta = Math.round(Number(deltaPoints) || 0);
    const nextBalance = Math.max(0, existing.pointsBalance + delta);
    const nextLifetimeEarned = existing.lifetimeEarned + (delta > 0 ? delta : 0);
    const nextMember: LoyaltyMemberRecord = {
      ...existing,
      pointsBalance: nextBalance,
      lifetimeEarned: nextLifetimeEarned,
      lifetimeRedeemed: existing.lifetimeRedeemed + (delta < 0 ? Math.abs(delta) : 0),
      tier: computeLoyaltyTier(nextLifetimeEarned),
      updatedAt: new Date().toISOString(),
    };

    setLoyaltyMembers((prev) => {
      const updated = prev.map((m) => (m.id === memberId ? nextMember : m));
      writeScopedJson(targetTenantId, 'loyalty_members', updated);
      return updated;
    });

    if (!isDemoModeRoute()) {
      await upsertLoyaltyMemberInFirestore(targetTenantId, nextMember);
    }

    logAuditEvent({
      actorName: 'Restaurant Manager',
      actorRole: 'owner',
      actionType: 'feature_entitlement_update',
      actionTitle: 'Adjusted Diner Loyalty Points',
      targetEntity: existing.name,
      summary: `${delta >= 0 ? '+' : ''}${delta} pts for ${existing.name} (${existing.phone}) · ${reason}`,
      severity: 'info',
      tenantId: targetTenantId,
    });
  };

  // Category Hierarchy Handlers
  const addCategory = (categoryData: Omit<MenuCategoryMeta, 'id'>) => {
    const newId = categoryData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || `cat-${Date.now()}`;
    const newCategory: MenuCategoryMeta = {
      ...categoryData,
      id: newId,
      subcategories: categoryData.subcategories || ['All Items']
    };
    const updatedCategories = [...categories, newCategory];
    setCategories(updatedCategories);
    updateTenant(activeTenant.id, { categories: updatedCategories });
    saveCategoryToFirestore(activeTenant.id, newCategory).catch(err => console.warn('[Firestore] Category save error:', err));
    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'category_create',
      actionTitle: 'Created Menu Category',
      targetEntity: newCategory.name,
      entityId: newId,
      summary: `Added new category "${newCategory.name}" with ${newCategory.subcategories.length} subcategories`,
      severity: 'info'
    });
  };

  const updateCategory = (id: string, updatedFields: Partial<MenuCategoryMeta>) => {
    const updatedCategories = categories.map(c => c.id === id ? { ...c, ...updatedFields } : c);
    setCategories(updatedCategories);
    updateTenant(activeTenant.id, { categories: updatedCategories });
    const targetCat = updatedCategories.find(c => c.id === id);
    if (targetCat) {
      saveCategoryToFirestore(activeTenant.id, targetCat).catch(err => console.warn('[Firestore] Category update error:', err));
    }
  };

  const toggleCategoryAvailability = async (categoryId: string): Promise<void> => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Category availability toggle blocked: user is in Spectator / Diner mode.');
      return;
    }
    const targetCat = categories.find(c => c.id === categoryId);
    const wasAvailable = targetCat ? targetCat.isAvailable !== false : true;
    const newAvail = !wasAvailable;

    const updatedCategories = categories.map(c => c.id === categoryId ? { ...c, isAvailable: newAvail } : c);
    setCategories(updatedCategories);
    updateTenant(activeTenant.id, { categories: updatedCategories });

    await updateCategoryAvailabilityInFirestore(activeTenant.id, categoryId, newAvail, targetCat);

    logAuditEvent({
      actorName: 'Kitchen Staff / Manager',
      actorRole: 'kitchen',
      actionType: 'category_update',
      actionTitle: newAvail ? 'Category In-Stock' : 'Category Sold Out (86)',
      targetEntity: targetCat?.name || categoryId,
      entityId: categoryId,
      summary: newAvail 
        ? `Re-opened category "${targetCat?.name}" for customer orders in real-time`
        : `Marked entire category "${targetCat?.name}" as Sold Out across customer QR menus in real-time`,
      severity: newAvail ? 'info' : 'warning',
      previousValue: wasAvailable,
      newValue: newAvail
    });
  };

  const deleteCategory = (id: string) => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Category deletion blocked: user is in Spectator / Diner mode.');
      return;
    }
    const cat = categories.find(c => c.id === id);
    const updatedCategories = categories.filter(c => c.id !== id);
    setCategories(updatedCategories);
    updateTenant(activeTenant.id, { categories: updatedCategories });
    deleteCategoryFromFirestore(activeTenant.id, id).catch(err => console.warn('[Firestore] Category delete error:', err));
    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'category_delete',
      actionTitle: 'Deleted Menu Category',
      targetEntity: cat?.name || id,
      entityId: id,
      summary: `Removed category "${cat?.name || id}" and unlinked subcategories`,
      severity: 'warning'
    });
  };

  const markDraftPending = () => {
    setMenuPublishStatus('draft_pending');
  };

  const reorderCategories = (newCategoriesList: MenuCategoryMeta[]) => {
    setCategories(newCategoriesList);
    updateTenant(activeTenant.id, { categories: newCategoriesList });
    setMenuPublishStatus('draft_pending');
  };

  const moveCategoryOrder = (categoryIdentifier: number | string, direction: 'up' | 'down') => {
    let index: number;
    if (typeof categoryIdentifier === 'string') {
      index = categories.findIndex(c => c.id === categoryIdentifier);
    } else {
      index = categoryIdentifier;
    }
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const nextCategories = [...categories];
    const item = nextCategories[index];
    nextCategories[index] = nextCategories[targetIndex];
    nextCategories[targetIndex] = item;
    reorderCategories(nextCategories);
  };

  const reorderDishes = (newDishesList: Dish[]) => {
    setDishes(newDishesList);
    updateTenant(activeTenant.id, { dishes: newDishesList });
    setMenuPublishStatus('draft_pending');
  };

  const moveDishOrder = (dishId: string, direction: 'up' | 'down') => {
    const index = dishes.findIndex(d => d.id === dishId);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === dishes.length - 1) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const nextDishes = [...dishes];
    const item = nextDishes[index];
    nextDishes[index] = nextDishes[targetIndex];
    nextDishes[targetIndex] = item;
    reorderDishes(nextDishes);
  };

  const publishMenuLive = async () => {
    const now = new Date().toISOString();
    setMenuPublishStatus('published');
    setLastPublishedAt(now);
    writeScopedJson(activeTenant.id, 'last_published', now);

    updateTenant(activeTenant.id, { 
      dishes, 
      categories,
      menuPublishStatus: 'published',
      lastPublishedAt: now
    });

    logAuditEvent({
      actorName: 'Restaurant Operations',
      actorRole: 'owner',
      actionType: 'menu_publish',
      actionTitle: 'Published Menu Changes Live',
      targetEntity: activeTenant.name,
      entityId: activeTenant.id,
      summary: `Pushed all menu updates and reordering live to diner QR menus (${dishes.length} dishes, ${categories.length} categories).`,
      severity: 'info'
    });
  };

  const discardDraftChanges = () => {
    if (activeTenant) {
      setDishes(activeTenant.dishes && activeTenant.dishes.length > 0 ? activeTenant.dishes : menuData);
      setCategories(activeTenant.categories && activeTenant.categories.length > 0 ? activeTenant.categories : MENU_CATEGORIES_META);
      setMenuPublishStatus('published');
    }
  };

  const toggleFullMenuPause = (paused?: boolean, reason?: string) => {
    const nextPaused = paused !== undefined ? paused : !isFullMenuPaused;
    const nextReason = reason || pauseReason;
    setIsFullMenuPaused(nextPaused);
    if (reason) setPauseReason(reason);
    writeScopedJson(activeTenant.id, 'full_menu_paused', nextPaused);
    if (reason) writeScopedJson(activeTenant.id, 'pause_reason', nextReason);

    updateTenant(activeTenant.id, {
      isFullMenuPaused: nextPaused,
      pauseReason: nextReason
    });

    logAuditEvent({
      actorName: 'Kitchen Operations',
      actorRole: 'kitchen',
      actionType: 'menu_pause_toggle',
      actionTitle: nextPaused ? 'Temporary Menu Pause Activated' : 'Menu Pause Deactivated (Live)',
      targetEntity: activeTenant.name,
      entityId: activeTenant.id,
      summary: nextPaused ? `Kitchen paused accepting orders: "${nextReason}"` : 'Kitchen resumed normal live ordering',
      severity: nextPaused ? 'warning' : 'info'
    });
  };

  const addSubcategory = (categoryId: string, subcategoryName: string) => {
    if (!subcategoryName.trim()) return;
    const updatedCategories = categories.map(c => {
      if (c.id !== categoryId) return c;
      const existing = c.subcategories || [];
      if (existing.includes(subcategoryName.trim())) return c;
      return { ...c, subcategories: [...existing, subcategoryName.trim()] };
    });
    setCategories(updatedCategories);
    updateTenant(activeTenant.id, { categories: updatedCategories });
    const targetCat = updatedCategories.find(c => c.id === categoryId);
    if (targetCat) {
      saveCategoryToFirestore(activeTenant.id, targetCat).catch(err => console.warn('[Firestore] Subcategory add error:', err));
    }
  };

  const removeSubcategory = (categoryId: string, subcategoryName: string) => {
    const updatedCategories = categories.map(c => {
      if (c.id !== categoryId) return c;
      const existing = c.subcategories || [];
      return { ...c, subcategories: existing.filter(s => s !== subcategoryName) };
    });
    setCategories(updatedCategories);
    updateTenant(activeTenant.id, { categories: updatedCategories });
    const targetCat = updatedCategories.find(c => c.id === categoryId);
    if (targetCat) {
      saveCategoryToFirestore(activeTenant.id, targetCat).catch(err => console.warn('[Firestore] Subcategory remove error:', err));
    }
  };

  // Save changes to dishes and sync with current tenant
  const addDish = (newDishData: Omit<Dish, 'id'>) => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Add dish blocked: user is in Spectator / Diner mode.');
      return { success: false, reason: 'Unauthorized: Spectator mode cannot add menu items.' };
    }
    const dishCap = canAddDishToTenant(activeTenant, dishes.length, 1);
    if (!dishCap.allowed) {
      console.warn('[Plan Limit]', dishCap.reason);
      return { success: false, reason: dishCap.reason };
    }
    const randomSuffix = Math.random().toString(36).substring(2, 9);
    const newId = `${newDishData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${randomSuffix}`;
    const img = newDishData.image || BRAND_ASSETS.thaliHero;
    const imgs = (newDishData.images && newDishData.images.length > 0) ? newDishData.images : [img];
    const newDish: Dish = normalizeDishRecord({ ...newDishData, id: newId, image: img, images: imgs });
    
    const updated = [newDish, ...dishes];
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated, lastMenuUpdateAt: new Date().toISOString() });
    saveDishToFirestore(activeTenant.id, newDish).catch(err => console.warn('[Firestore] Dish save error:', err));

    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'menu_item_create',
      actionTitle: 'Added Menu Dish',
      targetEntity: newDish.name,
      entityId: newId,
      summary: `Created "${newDish.name}" (₹${newDish.price}) in category "${newDish.category}"`,
      severity: 'info',
      newValue: { name: newDish.name, price: newDish.price, category: newDish.category }
    });
    return { success: true };
  };

  const updateDish = (id: string, updatedFields: Partial<Dish>) => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Update dish blocked: user is in Spectator / Diner mode.');
      return;
    }
    const existing = dishes.find(d => d.id === id);
    const updated = dishes.map(dish => {
      if (dish.id !== id) return dish;
      const merged = { ...dish, ...updatedFields };
      const img = merged.image || BRAND_ASSETS.thaliHero;
      const imgs = (merged.images && merged.images.length > 0) ? merged.images : [img];
      return { ...merged, image: img, images: imgs };
    });
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated });
    const mergedTarget = updated.find(d => d.id === id);
    if (mergedTarget) {
      saveDishToFirestore(activeTenant.id, mergedTarget).catch(err => console.warn('[Firestore] Dish update error:', err));
    }

    if (existing && updatedFields.price !== undefined && updatedFields.price !== existing.price) {
      logAuditEvent({
        actorName: 'Restaurant Owner',
        actorRole: 'owner',
        actionType: 'price_change',
        actionTitle: 'Price Change Recorded',
        targetEntity: `${existing.name} (${existing.id})`,
        entityId: id,
        summary: `Adjusted price of "${existing.name}" from ₹${existing.price} to ₹${updatedFields.price}`,
        severity: 'warning',
        previousValue: existing.price,
        newValue: updatedFields.price
      });
    } else if (existing) {
      logAuditEvent({
        actorName: 'Restaurant Owner',
        actorRole: 'owner',
        actionType: 'menu_item_update',
        actionTitle: 'Updated Dish Details',
        targetEntity: existing.name,
        entityId: id,
        summary: `Updated recipe parameters / spice tags for "${existing.name}"`,
        severity: 'info'
      });
    }

    // Real-time propagation: if price changed, update matching customBoxConfig items
    if (updatedFields.price !== undefined) {
      setCustomBoxConfigState(prev => {
        const targetDish = dishes.find(d => d.id === id);
        if (!targetDish) return prev;
        const updatedItems = prev.items.map(it => {
          if (
            it.id === id || 
            it.name.toLowerCase() === targetDish.name.toLowerCase() || 
            targetDish.name.toLowerCase().includes(it.name.toLowerCase()) ||
            it.name.toLowerCase().includes(targetDish.name.toLowerCase())
          ) {
            return { ...it, price: updatedFields.price };
          }
          return it;
        });
        const nextCfg = { ...prev, items: updatedItems };
        return nextCfg;
      });
    }
  };

  const refreshDishesFromFirestore = async (): Promise<Dish[]> => {
    try {
      const liveDishes = await fetchDishesFromFirestore(activeTenant.id);
      if (liveDishes && liveDishes.length > 0) {
        setDishes(liveDishes);
        updateTenant(activeTenant.id, { dishes: liveDishes });
      }
      return liveDishes;
    } catch (err) {
      console.warn('[Firestore] Error manually refreshing dishes:', err);
      throw err;
    }
  };

  const updateDishDetails = async (
    id: string,
    details: Partial<Dish>
  ): Promise<void> => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Update dish details blocked: user is in Spectator / Diner mode.');
      return;
    }
    const existing = dishes.find(d => d.id === id);
    const updated = dishes.map(dish => {
      if (dish.id !== id) return dish;
      const merged = {
        ...dish,
        ...details
      };
      if (details.name !== undefined) merged.name = details.name.trim();
      if (details.description !== undefined) merged.description = details.description.trim();
      if (details.price !== undefined) merged.price = Number(details.price);
      return merged;
    });
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated });

    await updateDishDetailsInFirestore(activeTenant.id, id, details);

    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'menu_item_update',
      actionTitle: 'Direct Firestore Dish Update',
      targetEntity: details.name || existing?.name || id,
      entityId: id,
      summary: `Directly updated dish details in Firestore: ${Object.keys(details).join(', ')}`,
      severity: 'info',
      newValue: details
    });
  };

  const toggleDishAvailability = (id: string) => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] 86 Toggle blocked: user is in Spectator / Diner mode.');
      return;
    }
    const targetDish = dishes.find(d => d.id === id);
    const wasAvailable = targetDish ? targetDish.isAvailable !== false : true;
    const newAvail = !wasAvailable;

    const updated = dishes.map(dish => {
      if (dish.id !== id) return dish;
      return { ...dish, isAvailable: newAvail };
    });
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated });
    updateDishAvailabilityInFirestore(activeTenant.id, id, newAvail, targetDish).catch(err => console.warn('[Firestore] 86 toggle error:', err));

    logAuditEvent({
      actorName: 'Kitchen Operations',
      actorRole: 'kitchen',
      actionType: 'dish_86_toggle',
      actionTitle: newAvail ? '86 Restocked (Available)' : 'Toggled 86 (Out of Stock)',
      targetEntity: targetDish ? `${targetDish.name} (${targetDish.category})` : id,
      entityId: id,
      summary: newAvail 
        ? `Re-opened live customer orders for "${targetDish?.name}"` 
        : `Flagged "${targetDish?.name}" as 86 Out of Stock across customer QR menus`,
      severity: 'warning',
      previousValue: wasAvailable,
      newValue: newAvail
    });
  };

  const toggleDishActiveStatus = async (id: string): Promise<void> => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Dish status change blocked: user is in Spectator / Diner mode.');
      return;
    }
    const targetDish = dishes.find(d => d.id === id);
    const wasActive = targetDish ? targetDish.isActive !== false : true;
    const newActive = !wasActive;

    const updated = dishes.map(dish => {
      if (dish.id !== id) return dish;
      return { ...dish, isActive: newActive };
    });
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated });

    try {
      await updateDishActiveStatusInFirestore(activeTenant.id, id, newActive, targetDish);
    } catch (err) {
      console.warn('[Firestore] Error toggling active status:', err);
    }

    logAuditEvent({
      actorName: 'Restaurant Operations',
      actorRole: 'owner',
      actionType: 'menu_item_update',
      actionTitle: newActive ? 'Dish Activated (Visible)' : 'Dish Deactivated (Hidden)',
      targetEntity: targetDish ? `${targetDish.name} (${targetDish.category})` : id,
      entityId: id,
      summary: newActive 
        ? `Activated "${targetDish?.name}" to display on customer-facing menu` 
        : `Deactivated and hid "${targetDish?.name}" from customer-facing menu`,
      severity: 'info',
      previousValue: wasActive,
      newValue: newActive
    });
  };

  const updateDishStock = async (
    dishId: string, 
    stockCount: number | undefined, 
    lowStockThreshold?: number
  ): Promise<void> => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Stock adjustment blocked: user is in Spectator / Diner mode.');
      return;
    }
    const targetDish = dishes.find(d => d.id === dishId);
    const isNowOutOfStock = stockCount === 0;

    const updated = dishes.map(dish => {
      if (dish.id !== dishId) return dish;
      return {
        ...dish,
        stockCount,
        ...(lowStockThreshold !== undefined ? { lowStockThreshold } : {}),
        ...(isNowOutOfStock ? { isAvailable: false } : (stockCount !== undefined && stockCount > 0 ? { isAvailable: true } : {}))
      };
    });
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated });

    try {
      await updateDishStockInFirestore(activeTenant.id, dishId, stockCount, lowStockThreshold);
    } catch (err) {
      console.warn('[Firestore] Error updating dish stock:', err);
    }

    logAuditEvent({
      actorName: 'Kitchen Operations',
      actorRole: 'kitchen',
      actionType: 'dish_86_toggle',
      actionTitle: 'Dish Portion Stock Adjusted',
      targetEntity: targetDish?.name || dishId,
      entityId: dishId,
      summary: `Kitchen updated portion count for "${targetDish?.name}" to ${stockCount !== undefined ? `${stockCount} portions` : 'unlimited'}${lowStockThreshold !== undefined ? ` (Threshold: ${lowStockThreshold})` : ''}`,
      severity: stockCount !== undefined && stockCount <= (lowStockThreshold || 5) ? 'warning' : 'info'
    });
  };

  const removeDish = (id: string) => {
    if (!isStaffOrAdminAuthorized()) {
      console.warn('[Security Guard] Dish removal blocked: user is in Spectator / Diner mode.');
      return;
    }
    const target = dishes.find(d => d.id === id);
    const updated = dishes.filter(dish => dish.id !== id);
    setDishes(updated);
    updateTenant(activeTenant.id, { dishes: updated });
    deleteDishFromFirestore(activeTenant.id, id).catch(err => console.warn('[Firestore] Dish delete error:', err));

    logAuditEvent({
      actorName: 'Restaurant Owner',
      actorRole: 'owner',
      actionType: 'menu_item_delete',
      actionTitle: 'Deleted Menu Item',
      targetEntity: target?.name || id,
      entityId: id,
      summary: `Permanently removed "${target?.name || id}" from catalog`,
      severity: 'critical'
    });
  };

  const updateLogo = (newLogoUrl: string) => {
    setLogoUrl(newLogoUrl);
    writeScopedJson(activeTenantId, 'logo_url', newLogoUrl);
    updateWebsiteConfig({ restaurantLogo: newLogoUrl });
  };

  const resetLogo = () => {
    setLogoUrl('/logo.png');
    if (typeof window !== 'undefined') {
      const k = getScopedStorageKey(activeTenantId, 'logo_url', isDemoModeRoute());
      (isDemoModeRoute() ? sessionStorage : localStorage).removeItem(k);
    }
  };

  const updateOrderStatus = (status: OrderStatus) => {
    setOrderStatus(status);
    writeScopedJson(activeTenantId, 'order_status', status);
  };

  const startOrderTracking = (customId?: string) => {
    const orderId = customId || `SHK-${Math.floor(100000 + Math.random() * 900000)}`;
    setActiveOrderId(orderId);
    setOrderStatus('received');
    writeScopedJson(activeTenantId, 'active_order_id', orderId);
    writeScopedJson(activeTenantId, 'order_status', 'received');
    return orderId;
  };

  const clearOrderTracking = () => {
    setActiveOrderId(null);
    setOrderStatus('none');
    if (typeof window !== 'undefined') {
      const storage = isDemoModeRoute() ? sessionStorage : localStorage;
      storage.removeItem(getScopedStorageKey(activeTenantId, 'active_order_id', isDemoModeRoute()));
      storage.removeItem(getScopedStorageKey(activeTenantId, 'order_status', isDemoModeRoute()));
    }
  };

  const updateWhatsAppNumber = (num: string) => {
    setWhatsappNumber(num);
    writeScopedJson(activeTenantId, 'whatsapp', num);
  };

  const updateContactPhone = (num: string) => {
    setContactPhone(num);
    writeScopedJson(activeTenantId, 'phone', num);
  };

  const addTableBooking = (bookingData: Omit<TableBooking, 'id' | 'createdAt'>) => {
    const targetTenantId = activeTenant?.id || 'sri-harivansh';
    const newBooking: TableBooking = {
      ...bookingData,
      id: `TB-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString()
    };
    setTableBookings(prev => {
      const updated = [newBooking, ...prev];
      writeScopedJson(targetTenantId, 'bookings', updated);
      return updated;
    });
    if (!isDemoModeRoute()) {
      saveReservationToFirestore(targetTenantId, {
        ...newBooking,
        tenantId: targetTenantId
      }).catch(err => console.warn('[Firestore] Booking save notice:', err));
      fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newBooking, tenantId: targetTenantId })
      }).catch(() => {});
    }
  };

  const updateBookingStatus = (id: string, status: TableBooking['status']) => {
    const targetTenantId = activeTenant?.id || 'sri-harivansh';
    setTableBookings(prev => {
      const updated = prev.map(b => b.id === id ? { ...b, status } : b);
      writeScopedJson(targetTenantId, 'bookings', updated);
      return updated;
    });
    if (!isDemoModeRoute()) {
      updateReservationStatusInFirestore(targetTenantId, id, status).catch(err =>
        console.warn('[Firestore] Booking status notice:', err)
      );
      fetch(`/api/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status, tenantId: targetTenantId })
      }).catch(() => {});
    }
  };

  const assignBookingTable = (id: string, assignedTable: string, markSeated: boolean = true) => {
    const targetTenantId = activeTenant?.id || 'sri-harivansh';
    const nextStatus: TableBooking['status'] | undefined = markSeated ? 'seated' : undefined;
    const targetBooking = tableBookings.find(b => b.id === id);

    setTableBookings(prev => {
      const updated = prev.map(b =>
        b.id === id
          ? { ...b, assignedTable, ...(nextStatus ? { status: nextStatus } : {}) }
          : b
      );
      writeScopedJson(targetTenantId, 'bookings', updated);
      return updated;
    });

    if (!isDemoModeRoute()) {
      updateReservationDetailsInFirestore(targetTenantId, id, {
        assignedTable,
        ...(nextStatus ? { status: nextStatus } : {})
      }).catch(err => console.warn('[Firestore] Booking assignment notice:', err));

      fetch(`/api/reservations/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          assignedTable,
          ...(nextStatus ? { status: nextStatus } : {}),
          tenantId: targetTenantId
        })
      }).catch(() => {});

      if (markSeated && assignedTable) {
        updateTableOccupancy({
          tableNumber: assignedTable,
          status: 'seated',
          isActive: true,
          guestCount: targetBooking?.guests || 2,
          guestName: targetBooking?.name || 'Reserved Guest',
          seatedAt: new Date().toISOString(),
          notes: `Reservation ${id}`,
        }).catch(() => {});
      }
    }
  };

  const deleteBooking = (id: string) => {
    const targetTenantId = activeTenant?.id || 'sri-harivansh';
    setTableBookings(prev => {
      const updated = prev.filter(b => b.id !== id);
      writeScopedJson(targetTenantId, 'bookings', updated);
      return updated;
    });
    if (!isDemoModeRoute()) {
      deleteReservationFromFirestore(targetTenantId, id).catch(err =>
        console.warn('[Firestore] Booking delete notice:', err)
      );
      fetch(`/api/reservations/${encodeURIComponent(id)}?tenantId=${encodeURIComponent(targetTenantId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(false)
      }).catch(() => {});
    }
  };

  const addDispatchOrder = (orderData: Omit<DispatchOrder, 'id' | 'createdAt'>) => {
    const newOrder: DispatchOrder = {
      ...orderData,
      id: `SHK-${Math.floor(100000 + Math.random() * 900000)}`,
      tenantId: orderData.tenantId || activeTenant?.id,
      restaurantId: orderData.restaurantId || activeTenant?.id,
      restaurantName: orderData.restaurantName || activeTenant?.name || websiteConfig.restaurantName || 'Sri Harivansh Kitchens',
      createdAt: new Date().toISOString()
    };
    setDispatchOrders(prev => {
      const updated = [newOrder, ...prev];
      writeScopedJson(activeTenantId, 'dispatch_orders', updated);
      return updated;
    });
    if (!isDemoModeRoute()) {
      saveOrderToFirestore(activeTenant.id, newOrder).catch(err => console.warn('[Firestore] Order save error:', err));
    }
  };

  const updateOrderStatusById = (id: string, status: DispatchOrder['status']) => {
    setDispatchOrders(prev => {
      const updated = prev.map(o => o.id === id ? { ...o, status } : o);
      writeScopedJson(activeTenantId, 'dispatch_orders', updated);
      return updated;
    });
    if (!isDemoModeRoute()) {
      updateOrderStatusInFirestore(activeTenant.id, id, status).catch(err => console.warn('[Firestore] Order status error:', err));
    }
  };

  const deleteDispatchOrder = (id: string) => {
    setDispatchOrders(prev => {
      const updated = prev.filter(o => o.id !== id);
      writeScopedJson(activeTenantId, 'dispatch_orders', updated);
      return updated;
    });
  };

  const setBrandHeroTitle = (t: string) => {
    setBrandHeroTitleState(t);
    localStorage.setItem('sri_harivansh_brand_title', t);
    updateWebsiteConfig({ heroTitle: t });
  };

  const setBrandHeroSubtitle = (s: string) => {
    setBrandHeroSubtitleState(s);
    localStorage.setItem('sri_harivansh_brand_sub', s);
    updateWebsiteConfig({ heroSubtitle: s });
  };

  const updateWebsiteConfig = (updated: Partial<WebsiteConfig>) => {
    setWebsiteConfigState(prev => {
      const next = { ...prev, ...updated };
      if (updated.heroTitle) {
        setBrandHeroTitleState(updated.heroTitle);
      }
      if (updated.heroSubtitle) {
        setBrandHeroSubtitleState(updated.heroSubtitle);
      }
      return next;
    });
    
    // Also sync to active tenant in tenants array
    const updatedTenants = tenants.map(t => {
      if (t.id !== activeTenant.id) return t;
      return {
        ...t,
        name: updated.restaurantName || t.name,
        tagline: updated.restaurantTagline || t.tagline,
        websiteConfig: { ...t.websiteConfig, ...updated }
      };
    });
    persistTenants(updatedTenants);

    // Persist directly into Firestore
    saveWebsiteConfigToFirestore(activeTenant.id, updated).catch(err => {
      console.warn('[Firestore] Website config direct sync error:', err);
    });
    const targetTenant = updatedTenants.find(t => t.id === activeTenant.id);
    if (targetTenant) {
      saveTenantToFirestore(targetTenant).catch(err => {
        console.warn('[Firestore] Tenant websiteConfig sync error:', err);
      });
    }
  };

  const updateBrandingColors = async (colors: { primary: string; secondary: string; accent: string; paletteId?: string }): Promise<void> => {
    // 1. Instantly update CSS variables across document root
    const root = document.documentElement;
    root.style.setProperty('--color-saffron', colors.primary);
    root.style.setProperty('--color-saffron-dark', colors.primary);
    root.style.setProperty('--color-forest', colors.secondary);
    root.style.setProperty('--color-forest-dark', colors.secondary);
    root.style.setProperty('--color-gold', colors.accent);

    // 2. Update local state and websiteConfig
    const updatedConfig: Partial<WebsiteConfig> = {
      primaryColor: colors.primary,
      secondaryColor: colors.secondary,
      accentGoldColor: colors.accent
    };

    updateWebsiteConfig(updatedConfig);

    // 3. Save directly to Firestore for active tenant
    const targetTenant = tenants.find(t => t.id === activeTenant.id) || activeTenant;
    const updatedTenantData: TenantAccount = {
      ...targetTenant,
      themePalette: colors.paletteId || targetTenant.themePalette,
      websiteConfig: {
        ...targetTenant.websiteConfig,
        ...updatedConfig
      }
    };

    try {
      await saveTenantToFirestore(updatedTenantData);
    } catch (err) {
      console.warn('[Firestore] Error saving branding colors to tenant:', err);
    }

    logAuditEvent({
      actorName: 'Restaurant Admin',
      actorRole: 'owner',
      actionType: 'theme_palette_change',
      actionTitle: 'Branding Colors Updated',
      targetEntity: targetTenant.name,
      summary: `Updated primary branding colors (${colors.primary}, ${colors.secondary}, ${colors.accent}) and synced to Firestore`,
      severity: 'info'
    });
  };

  const resetWebsiteConfig = () => {
    setWebsiteConfigState(defaultWebsiteConfig);
    setBrandHeroTitleState(defaultWebsiteConfig.heroTitle);
    setBrandHeroSubtitleState(defaultWebsiteConfig.heroSubtitle);
    const updatedTenants = tenants.map(t => {
      if (t.id !== activeTenant.id) return t;
      return {
        ...t,
        websiteConfig: defaultWebsiteConfig
      };
    });
    persistTenants(updatedTenants);
  };

  const updateCustomBoxConfig = (updated: Partial<CustomBoxConfig>) => {
    setCustomBoxConfigState(prev => {
      const next = { ...prev, ...updated };
      writeScopedJson(activeTenantId, 'custom_box_config', next);
      return next;
    });
  };

  const addCustomBoxItem = (itemData: Omit<CustomBoxItem, 'id'>) => {
    const newId = `cbox-${Math.random().toString(36).substring(2, 8)}`;
    const newItem: CustomBoxItem = { ...itemData, id: newId };
    setCustomBoxConfigState(prev => {
      const next: CustomBoxConfig = { ...prev, items: [newItem, ...prev.items] };
      writeScopedJson(activeTenantId, 'custom_box_config', next);
      return next;
    });
  };

  const updateCustomBoxItem = (id: string, updatedFields: Partial<CustomBoxItem>) => {
    setCustomBoxConfigState(prev => {
      const nextItems = prev.items.map(it => it.id === id ? { ...it, ...updatedFields } : it);
      const next: CustomBoxConfig = { ...prev, items: nextItems };
      writeScopedJson(activeTenantId, 'custom_box_config', next);
      return next;
    });
  };

  const removeCustomBoxItem = (id: string) => {
    setCustomBoxConfigState(prev => {
      const nextItems = prev.items.filter(it => it.id !== id);
      const next: CustomBoxConfig = { ...prev, items: nextItems };
      writeScopedJson(activeTenantId, 'custom_box_config', next);
      return next;
    });
  };

  const addToPhotoLibrary = (itemData: Omit<PhotoLibraryItem, 'id'>) => {
    const newId = `lib-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newItem: PhotoLibraryItem = { ...itemData, id: newId };
    setPhotoLibrary(prev => {
      const updated = [newItem, ...prev];
      localStorage.setItem('sri_harivansh_photo_library', JSON.stringify(updated));
      return updated;
    });
  };

  const removeFromPhotoLibrary = (id: string) => {
    setPhotoLibrary(prev => {
      const updated = prev.filter(it => it.id !== id);
      localStorage.setItem('sri_harivansh_photo_library', JSON.stringify(updated));
      return updated;
    });
  };

  const updateRestaurantName = (name: string) => {
    updateWebsiteConfig({ restaurantName: name });
  };

  const updateRestaurantTagline = (tagline: string) => {
    updateWebsiteConfig({ restaurantTagline: tagline });
  };

  const updateGatewayCard = (id: string, updated: Partial<GatewayCardOption>) => {
    const currentCards = websiteConfig.gatewayCards || defaultGatewayCards;
    const nextCards = currentCards.map(c => c.id === id ? { ...c, ...updated } : c);
    updateWebsiteConfig({ gatewayCards: nextCards });
  };

  const addGatewayCard = (cardData: Omit<GatewayCardOption, 'id'>) => {
    const newId = `card-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const newCard: GatewayCardOption = { ...cardData, id: newId };
    const currentCards = websiteConfig.gatewayCards || defaultGatewayCards;
    const nextCards = [...currentCards, newCard];
    updateWebsiteConfig({ gatewayCards: nextCards });
  };

  const deleteGatewayCard = (id: string) => {
    const currentCards = websiteConfig.gatewayCards || defaultGatewayCards;
    const nextCards = currentCards.filter(c => c.id !== id);
    updateWebsiteConfig({ gatewayCards: nextCards });
  };

  const resetGatewayCards = () => {
    updateWebsiteConfig({
      gatewayTitle: defaultWebsiteConfig.gatewayTitle,
      gatewaySubtitle: defaultWebsiteConfig.gatewaySubtitle,
      gatewayCards: defaultGatewayCards
    });
  };

  const applySaaSTemplatePreset = (presetId: string) => {
    const preset = SAAS_TEMPLATE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    updateWebsiteConfig(preset.config);
  };

  const updateDietaryModel = (model: DietaryModelType, badgeLabel?: string, tagline?: string) => {
    const updates: Partial<WebsiteConfig> = { dietaryModel: model };
    if (badgeLabel) updates.dietaryBadgeLabel = badgeLabel;
    if (tagline) updates.dietaryTagline = tagline;
    updateWebsiteConfig(updates);
  };

  const updateCuisines = (cuisines: string[]) => {
    updateWebsiteConfig({ cuisineTypes: cuisines });
  };

  const updateReassuranceBadges = (badges: ReassuranceBadgeItem[]) => {
    updateWebsiteConfig({ reassuranceBadges: badges });
  };

  const formatPrice = (price: number): string => {
    const symbol = websiteConfig.currencySymbol || '₹';
    return `${symbol}${price.toLocaleString()}`;
  };

  // Staff Role & Panel Access Management
  const [activeStaffRoleId, setActiveStaffRoleId] = useState<string>(() => {
    return localStorage.getItem('saas_active_staff_role') || 'role-owner';
  });

  const handleSetActiveStaffRole = (roleId: string) => {
    setActiveStaffRoleId(roleId);
    localStorage.setItem('saas_active_staff_role', roleId);
  };

  const activeTenantRoles: CustomRolePanel[] = activeTenant?.customRoles && activeTenant.customRoles.length > 0
    ? activeTenant.customRoles
    : DEFAULT_RESTAURANT_ROLES;

  const addCustomRoleToTenant = (tenantId: string, roleData: Omit<CustomRolePanel, 'id' | 'createdAt'>): CustomRolePanel => {
    const newId = `role-${Date.now()}`;
    const newRole: CustomRolePanel = {
      ...roleData,
      id: newId,
      createdAt: new Date().toISOString()
    };

    const targetTenant = tenants.find(t => t.id === tenantId);
    const existingRoles = targetTenant?.customRoles || DEFAULT_RESTAURANT_ROLES;
    const updatedRoles = [...existingRoles, newRole];

    updateTenant(tenantId, { customRoles: updatedRoles });
    return newRole;
  };

  const updateTenantCustomRole = (tenantId: string, roleId: string, updates: Partial<CustomRolePanel>) => {
    const targetTenant = tenants.find(t => t.id === tenantId);
    const existingRoles = targetTenant?.customRoles || DEFAULT_RESTAURANT_ROLES;
    const updatedRoles = existingRoles.map(r => r.id === roleId ? { ...r, ...updates } : r);

    updateTenant(tenantId, { customRoles: updatedRoles });
  };

  const deleteTenantCustomRole = (tenantId: string, roleId: string) => {
    const targetTenant = tenants.find(t => t.id === tenantId);
    const existingRoles = targetTenant?.customRoles || DEFAULT_RESTAURANT_ROLES;
    // Don't delete default owner or kitchen roles
    const updatedRoles = existingRoles.filter(r => r.id !== roleId || r.isDefault);

    updateTenant(tenantId, { customRoles: updatedRoles });
    if (activeStaffRoleId === roleId) {
      handleSetActiveStaffRole('role-owner');
    }
  };

  return (
    <MenuContext.Provider value={{
      restaurantName: websiteConfig.restaurantName || 'Sri Harivansh Kitchens',
      updateRestaurantName,
      restaurantTagline: websiteConfig.restaurantTagline || 'Sattvic Food. Pure Soul.',
      updateRestaurantTagline,
      gatewayCards: websiteConfig.gatewayCards || defaultGatewayCards,
      updateGatewayCard,
      addGatewayCard,
      deleteGatewayCard,
      resetGatewayCards,
      dishes,
      addDish,
      updateDish,
      updateDishDetails,
      refreshDishesFromFirestore,
      toggleDishAvailability,
      toggleDishActiveStatus,
      updateDishStock,
      removeDish,
      updateBrandingColors,
      logoUrl,
      updateLogo,
      resetLogo,
      orderStatus,
      setOrderStatus: updateOrderStatus,
      activeOrderId,
      startOrderTracking,
      clearOrderTracking,
      whatsappNumber,
      updateWhatsAppNumber,
      contactPhone,
      updateContactPhone,
      tableBookings,
      addTableBooking,
      updateBookingStatus,
      assignBookingTable,
      deleteBooking,
      dispatchOrders,
      addDispatchOrder,
      updateOrderStatusById,
      deleteDispatchOrder,
      brandHeroTitle,
      setBrandHeroTitle,
      brandHeroSubtitle,
      setBrandHeroSubtitle,
      websiteConfig,
      updateWebsiteConfig,
      resetWebsiteConfig,
      customBoxConfig,
      updateCustomBoxConfig,
      addCustomBoxItem,
      updateCustomBoxItem,
      removeCustomBoxItem,
      photoLibrary,
      addToPhotoLibrary,
      removeFromPhotoLibrary,
      allowTableReservation,
      setAllowTableReservation,

      // Active Dining Table Session (QR Code Scans)
      activeTableNumber,
      setActiveTableNumber,
      clearActiveTable,
      activeFloor,
      setActiveFloor,
      branches: DEFAULT_BRANCHES,
      activeBranchId,
      activeBranch,
      setActiveBranchId,

      // Restaurant Floor Architecture & Seating Layout
      floors,
      addFloor,
      updateFloor,
      deleteFloor,
      addTableToFloor,
      removeTableFromFloor,
      generateTablesForFloor,

      // Real-Time Table Occupancy & Order Gatekeeper
      tableOccupancy,
      updateTableOccupancy,
      isTableBlockedForOrders,

      // SAAS MULTI-TENANT HELPERS
      currencySymbol: getCurrencySymbol(
        websiteConfig.currencyCode || websiteConfig.currencySymbol || 'INR'
      ),
      currencyCode: normalizeCurrencyCode(
        websiteConfig.currencyCode || websiteConfig.currencySymbol || 'INR'
      ),
      displayCurrencyCode: useCurrencyStore().displayMenuCurrency,
      setDisplayCurrencyCode: (code: SupportedCurrencyCode) => setDisplayMenuCurrency(code),
      applySaaSTemplatePreset,
      updateDietaryModel,
      updateCuisines,
      updateReassuranceBadges,
      formatPrice,

      // SAAS MULTI-TENANT PLATFORM CAPABILITIES
      tenants,
      activeTenantId,
      activeTenant,
      switchTenant,
      createTenant,
      updateTenant,
      suspendTenant,
      reactivateTenant,
      deleteTenant,
      approveTenantSignup,
      flagTenantSignup,
      resetTenantSignupReview,
      updateTenantFeatureEntitlements,
      activateTenantV2Suite,
      isCurrentTenantSuspended,

      // GUEST LOYALTY & REWARDS CRM (V2)
      loyaltyMembers,
      redeemAndEarnLoyaltyPoints,
      updateLoyaltyMemberPoints,
      updateTenantLoyaltyConfig,

      // HIERARCHICAL MENU BUILDER (Categories -> Subcategories -> Items)
      categories,
      addCategory,
      updateCategory,
      toggleCategoryAvailability,
      deleteCategory,
      reorderCategories,
      moveCategoryOrder,
      addSubcategory,
      removeSubcategory,

      // DISH REORDERING & BATCH POSITIONING
      reorderDishes,
      moveDishOrder,

      // STAGING DRAFT VS LIVE PUBLISHED STATE & FULL MENU PAUSE
      menuPublishStatus,
      lastPublishedAt,
      isFullMenuPaused,
      pauseReason,
      publishMenuLive,
      discardDraftChanges,
      toggleFullMenuPause,
      markDraftPending,

      // ROLE-BASED ADMIN & SUB-PANEL DELEGATION
      activeStaffRoleId,
      setActiveStaffRoleId: handleSetActiveStaffRole,
      activeTenantRoles,
      addCustomRoleToTenant,
      updateTenantCustomRole,
      deleteTenantCustomRole,

      // CENTRALIZED AUDIT LOGGING SYSTEM
      auditLogs,
      logAuditEvent,
      clearAuditLogs,

      // SECURITY LOCKDOWN (Global Camera Hardware & QR Scan Lock)
      isCameraAndQrLocked,
      setCameraAndQrLock,

      // DIETARY PREFERENCE FILTERS (Vegan, Gluten-free, Nut-free, Low-oil)
      selectedDietaryPreferences,
      setSelectedDietaryPreferences,
      toggleDietaryPreference,
      clearDietaryPreferences,
      isDishDietaryCompliant,
      dietaryCompliantDishCount,

      // FIREBASE BACKEND & FIRESTORE REAL-TIME SYNC
      isFirestoreConnected,
      isFirestoreSeeded,
      triggerManualFirestoreSync
    }}>
      {children}
    </MenuContext.Provider>
  );
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (!context) {
    throw new Error('useMenu must be used within a MenuProvider');
  }
  return context;
};

export const useOptionalMenu = () => {
  return useContext(MenuContext);
};

