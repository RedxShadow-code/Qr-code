import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Info, 
  Flame, 
  Heart, 
  Leaf, 
  Search, 
  Layers, 
  SlidersHorizontal, 
  CheckCircle2, 
  X, 
  QrCode,
  Utensils,
  Printer,
  Bell,
  Clock,
  Mic,
  History,
  AlertTriangle,
  ShoppingBag,
  MessageSquarePlus,
  WheatOff,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Camera,
  Zap,
  RotateCcw
} from 'lucide-react';
import { Dish, MENU_CATEGORIES_META, MEAL_SHIFTS, getCurrentMealShift, MealShiftType } from '../data/menuData';
import {
  VisualDietaryLabelId,
  VISUAL_DIETARY_FILTERS,
  VISUAL_DIETARY_FILTER_IDS,
  matchesVisualDietaryFilter,
  matchesAllVisualDietaryFilters,
} from '../types/dietary';
import {
  TENANT_APPEARANCE_EVENT,
  loadTenantAppearance,
  type TenantThemeConfig,
} from '../types/appearance';
import { applyTenantAppearanceToDocument } from '../styles/themeEngine';
import { DishCard } from '../components/DishCard';
import { LotusDivider } from '../components/LotusDivider';
import { SattvicParticles } from '../components/SattvicParticles';
import { useLanguage } from '../context/LanguageContext';
import { useMenu } from '../context/MenuContext';
import { useCart } from '../context/CartContext';
import { JaliTexture } from '../components/JaliTexture';
import { MenuPageSkeleton } from '../components/SkeletonLoader';
import { ThaliPrintModal } from '../components/ThaliPrintModal';
import { TableServiceCallModal } from '../components/TableServiceCallModal';
import { DiningMusicPlayer } from '../components/audio/DiningMusicPlayer';
import { IsolatedErrorBoundary } from '../components/common/ErrorBoundary';
import { useCurrencyStore } from '../utils/currencyStore';
import { EmptyMenuState } from '../components/EmptyState';
import { OfflineBanner } from '../components/OfflineBanner';
import { trackCategorySwitch } from '../utils/menuAnalytics';
import { preloadPriorityImages, optimizeImageUrl } from '../utils/imageOptimizer';
import { getTenantSlug } from '../utils/tenantDisplay';
import { VoiceOrderAssistant } from '../components/voice/VoiceOrderAssistant';
import { scoreDish } from '../utils/fuzzySearch';
import { FuzzySearchBar } from '../components/FuzzySearchBar';
import { OrderHistoryModal } from '../components/OrderHistoryModal';
import { CmsAnnouncementBanner } from '../components/cms/CmsAnnouncementBanner';
import { DietaryPreferenceSelector } from '../components/menu/DietaryPreferenceSelector';
import { RegionalJourneyFilter, computeRegionStats } from '../components/menu/RegionalJourneyFilter';
import { RegionalIndiaMapOverlay } from '../components/menu/RegionalIndiaMapOverlay';
import { PostMealFeedbackWidget } from '../components/menu/PostMealFeedbackWidget';
import { ChefsDailySpecialThalisSection } from '../components/menu/ChefsDailySpecialThalisSection';
import { ThaliCustomizerModal } from '../components/menu/ThaliCustomizerModal';
import { RegionalCuisineQuickFilterBar } from '../components/menu/RegionalCuisineQuickFilterBar';
import { CartPulseBadge } from '../components/common/CartPulseBadge';
import { DailySpecialThali } from '../data/thaliCustomizerData';
import { VegDot } from '../components/VegDot';
import { TableQrScannerModal } from '../components/TableQrScannerModal';
import {
  DAYPART_META,
  evaluateCategoryVisibility,
  evaluateDishVisibility,
  getActiveScheduleDayparts,
  type MenuScheduleFilterMode,
  type MenuVisibilityScheduleConfig
} from '../utils/menuScheduling';
import {
  MENU_SCHEDULE_UPDATED_EVENT,
  getOrSeedMenuSchedule,
  saveCachedMenuSchedule,
  subscribeToMenuSchedule
} from '../services/menuScheduleService';

interface MenuProps {
  isDemoMode?: boolean;
}

const getDishCategories = (dish?: Partial<Dish> | null): string[] => {
  if (!dish || !dish.category) return [];
  if (Array.isArray(dish.category)) {
    return dish.category.filter((c): c is string => typeof c === 'string' && c.length > 0);
  }
  if (typeof dish.category === 'string' && (dish.category as string).trim()) {
    return [(dish.category as string).trim()];
  }
  return [];
};

export const Menu: React.FC<MenuProps> = ({ isDemoMode = false }) => {
  const { t } = useLanguage();
  const { 
    dishes, 
    whatsappNumber, 
    activeTableNumber, 
    setActiveTableNumber, 
    setActiveFloor,
    clearActiveTable,
    categories,
    websiteConfig,
    isCurrentTenantSuspended,
    activeTenant,
    tenants,
    switchTenant,
    isFullMenuPaused,
    pauseReason,
    selectedDietaryPreferences,
    toggleDietaryPreference,
    clearDietaryPreferences,
    isDishDietaryCompliant,
    isTableBlockedForOrders
  } = useMenu();
  const { cartCount, cartTotal, cartPulseSeq = 0, orderNotes, isCartOpen, setIsCartOpen } = useCart();
  const {
    formatMenuPrice,
  } = useCurrencyStore();
  const [searchParams] = useSearchParams();
  const { slug } = useParams<{ slug?: string }>();
  const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');

  const effectiveCategories = categories && categories.length > 0 ? categories : MENU_CATEGORIES_META;

  const tenantParam = slug || searchParams.get('tenant') || searchParams.get('r') || searchParams.get('restaurant');
  const tableParam = searchParams.get('table') || searchParams.get('t');
  const effectiveTable = tableParam || activeTableNumber;
  const tableOccupancyLock = useMemo(() => {
    if (!effectiveTable || typeof isTableBlockedForOrders !== 'function') {
      return { blocked: false as const };
    }
    return isTableBlockedForOrders(effectiveTable);
  }, [effectiveTable, isTableBlockedForOrders]);
  const sourceParam = searchParams.get('source');
  const initialSearch = searchParams.get('search') || '';
  const regionParam = searchParams.get('region') || '';
  const effectiveIsDemo = isDemoMode || searchParams.get('demo') === 'true' || (typeof window !== 'undefined' && window.location.pathname === '/demo');

  // Auto sync tenantParam from URL (e.g. from scanned QR code)
  useEffect(() => {
    if (tenantParam && activeTenant && (tenantParam !== activeTenant.slug && tenantParam !== activeTenant.id)) {
      switchTenant(tenantParam);
    }
  }, [tenantParam, activeTenant, switchTenant]);

  // Auto sync tableParam to context
  useEffect(() => {
    if (tableParam && tableParam !== activeTableNumber) {
      setActiveTableNumber(tableParam);
    }
  }, [tableParam, activeTableNumber, setActiveTableNumber]);

  const [isLoading, setIsLoading] = useState(true);

  // Hierarchy state
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>(() => regionParam || 'all');
  const [thaliOnly, setThaliOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);

  useEffect(() => {
    if (regionParam) {
      setSelectedRegion(regionParam);
    }
  }, [regionParam]);

  // Quick hydration loader
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  // Visual dietary label filter states (Sattvic, Vegan, Jain, Gluten-Free)
  const [sattvicOnly, setSattvicOnly] = useState(false);
  const [jainOnly, setJainOnly] = useState(false);
  const [veganOnly, setVeganOnly] = useState(false);
  const [glutenFreeOnly, setGlutenFreeOnly] = useState(false);
  const [dietaryFoodType, setDietaryFoodType] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [showDietaryLabels, setShowDietaryLabels] = useState(true);
  const [hideSoldOut, setHideSoldOut] = useState(false);
  const [isThaliPrintOpen, setIsThaliPrintOpen] = useState(false);
  const [isThaliCustomizerOpen, setIsThaliCustomizerOpen] = useState(false);
  const [customizerThali, setCustomizerThali] = useState<DailySpecialThali | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [isVoiceOrderOpen, setIsVoiceOrderOpen] = useState(false);
  const [isOrderHistoryOpen, setIsOrderHistoryOpen] = useState(false);
  const [isRegionalMapOpen, setIsRegionalMapOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [demoSoldOutDishIds, setDemoSoldOutDishIds] = useState<string[]>([]);
  const [filtersExpanded, setFiltersExpanded] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [selectedMealShift, setSelectedMealShift] = useState<MenuScheduleFilterMode>('auto');
  const [menuSchedule, setMenuSchedule] = useState<MenuVisibilityScheduleConfig>(() =>
    getOrSeedMenuSchedule(getTenantSlug(activeTenant))
  );
  const [scheduleClock, setScheduleClock] = useState<Date>(() => new Date());

  // Sync live Menu Scheduling configuration from Firestore & same-tab manager edits
  useEffect(() => {
    const tid = getTenantSlug(activeTenant);
    setMenuSchedule(getOrSeedMenuSchedule(tid));

    const unsubscribe = subscribeToMenuSchedule(
      tid,
      (remote) => {
        if (!remote) return;
        saveCachedMenuSchedule(tid, remote);
        setMenuSchedule(remote);
      },
      () => {
        // Ignore offline errors
      }
    );

    const handleLocalScheduleUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent<{ tenantId?: string; config?: MenuVisibilityScheduleConfig }>).detail;
      if (detail?.config && (!detail.tenantId || detail.tenantId === tid)) {
        setMenuSchedule(detail.config);
      }
    };

    window.addEventListener(MENU_SCHEDULE_UPDATED_EVENT, handleLocalScheduleUpdate);
    const intervalId = window.setInterval(() => {
      setScheduleClock(new Date());
    }, 60000);

    return () => {
      unsubscribe();
      window.removeEventListener(MENU_SCHEDULE_UPDATED_EVENT, handleLocalScheduleUpdate);
      window.clearInterval(intervalId);
    };
  }, [activeTenant?.id]);

  // Apply per-tenant appearance settings (dish-name fonts, card style, icon pack, colors)
  useEffect(() => {
    const tid = getTenantSlug(activeTenant);
    const hasCustomSaved =
      typeof window !== 'undefined' &&
      Boolean(window.localStorage.getItem(`tenant_appearance_v1_${tid}`));
    if (hasCustomSaved) {
      applyTenantAppearanceToDocument(loadTenantAppearance(tid));
    }
    const handleAppearanceUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ tenantSlug: string; config: TenantThemeConfig }>).detail;
      if (detail && detail.tenantSlug === tid && detail.config) {
        applyTenantAppearanceToDocument(detail.config);
      }
    };
    window.addEventListener(TENANT_APPEARANCE_EVENT, handleAppearanceUpdate);
    return () => window.removeEventListener(TENANT_APPEARANCE_EVENT, handleAppearanceUpdate);
  }, [activeTenant?.id, activeTenant?.slug]);

  const isDietaryFiltersEnabled = activeTenant?.featureEntitlements?.dietaryFilters !== false;
  const isRegionalMapEnabled = activeTenant?.featureEntitlements?.regionalMap !== false;
  const isCustomizeThaliEnabled = activeTenant?.featureEntitlements?.customizeThali !== false;
  const isViewOnly = activeTenant?.orderWorkflow === 'view_only';
  const isSattvicOutlet =
    !activeTenant ||
    activeTenant.slug === 'sri-harivansh' ||
    activeTenant.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';

  const isNonVegDish = (dish: Dish): boolean => {
    const tags = (dish.tags || []).map((tag) => String(tag).toLowerCase().trim());
    return ['non-veg', 'nonveg', 'meat', 'chicken', 'mutton', 'seafood', 'pepperoni'].some((kw) =>
      tags.includes(kw)
    );
  };

  const hasNonVegCatalog = useMemo(() => {
    if (websiteConfig?.dietaryModel === 'non-veg' || websiteConfig?.dietaryModel === 'veg-nonveg') {
      return true;
    }
    return dishes.some(isNonVegDish);
  }, [websiteConfig?.dietaryModel, dishes]);

  const foodTypeCounts = useMemo(() => {
    let veg = 0;
    let nonVeg = 0;
    dishes.forEach((d) => {
      if (d.isActive === false) return;
      if (isNonVegDish(d)) nonVeg += 1;
      else veg += 1;
    });
    return { veg, nonVeg };
  }, [dishes]);

  const prevTenantIdRef = useRef<string | undefined>(activeTenant?.id);

  // Reset active category/subcategory/region/food-type filters ONLY when switching restaurant outlet
  useEffect(() => {
    if (prevTenantIdRef.current !== activeTenant?.id) {
      prevTenantIdRef.current = activeTenant?.id;
      setSelectedCategoryId('all');
      setSelectedSubcategory('all');
      setSelectedRegion('all');
      setThaliOnly(false);
      setDietaryFoodType('all');
      setDemoSoldOutDishIds([]);
    }
  }, [activeTenant?.id]);

  const { regionStats } = useMemo(() => computeRegionStats(dishes), [dishes]);

  // Global listeners for voice assistant & demo reset triggered from navbar
  useEffect(() => {
    const handleVoice = () => setIsVoiceOrderOpen(true);
    const handleReset = () => {
      setSearchQuery('');
      setSelectedCategoryId('all');
      setSelectedSubcategory('all');
      setSelectedRegion('all');
      setDemoSoldOutDishIds([]);
    };
    window.addEventListener('open-voice-order', handleVoice);
    window.addEventListener('reset-demo-filters', handleReset);
    return () => {
      window.removeEventListener('open-voice-order', handleVoice);
      window.removeEventListener('reset-demo-filters', handleReset);
    };
  }, []);

  // Calculate active time-of-day meal shift windows from manager schedule
  const activeScheduleDayparts = useMemo(
    () => getActiveScheduleDayparts(menuSchedule, scheduleClock),
    [menuSchedule, scheduleClock]
  );
  const currentActiveShift = useMemo(
    () => activeScheduleDayparts[0] || getCurrentMealShift(scheduleClock),
    [activeScheduleDayparts, scheduleClock]
  );

  // Categories visible under current automatic time-of-day schedule or manual preview filter
  const scheduledCategories = useMemo(() => {
    return effectiveCategories.filter(
      (cat) => evaluateCategoryVisibility(cat.id, menuSchedule, scheduleClock, selectedMealShift).visible
    );
  }, [effectiveCategories, menuSchedule, scheduleClock, selectedMealShift]);

  // Reset category selection if currently selected category gets hidden by time-of-day schedule
  useEffect(() => {
    if (
      selectedCategoryId !== 'all' &&
      !scheduledCategories.some((c) => c.id.toLowerCase() === selectedCategoryId.toLowerCase())
    ) {
      setSelectedCategoryId('all');
      setSelectedSubcategory('all');
    }
  }, [selectedCategoryId, scheduledCategories]);

  // Real-time set of Sold Out (86'd) Category IDs from Firestore
  const soldOutCategoryIds = useMemo(() => {
    return new Set(
      effectiveCategories
        .filter(c => c.isAvailable === false)
        .map(c => c.id.toLowerCase())
    );
  }, [effectiveCategories]);

  // Active category meta
  const activeCategoryMeta = useMemo(() => {
    return scheduledCategories.find(c => c.id === selectedCategoryId);
  }, [selectedCategoryId, scheduledCategories]);

  // Subcategories available for the current category
  const availableSubcategories = useMemo(() => {
    if (selectedCategoryId === 'all') {
      // Gather all distinct subcategories
      const subcatSet = new Set<string>();
      dishes.forEach(d => {
        if (d.subcategory) subcatSet.add(d.subcategory);
      });
      return Array.from(subcatSet);
    }
    return activeCategoryMeta?.subcategories || [];
  }, [selectedCategoryId, activeCategoryMeta, dishes]);

  // Unified active visual dietary filters across toggle bar & MenuContext
  const activeVisualDietaryFilters = useMemo<VisualDietaryLabelId[]>(() => {
    const active: VisualDietaryLabelId[] = [];
    if (sattvicOnly) active.push('sattvic');
    if (veganOnly || selectedDietaryPreferences.includes('vegan')) active.push('vegan');
    if (jainOnly) active.push('jain');
    if (glutenFreeOnly || selectedDietaryPreferences.includes('gluten-free')) active.push('gluten-free');
    return active;
  }, [sattvicOnly, veganOnly, jainOnly, glutenFreeOnly, selectedDietaryPreferences]);

  // Item counts per visual dietary label across active catalog
  const visualDietaryCounts = useMemo(() => {
    const counts: Record<VisualDietaryLabelId, number> = {
      sattvic: 0,
      vegan: 0,
      jain: 0,
      'gluten-free': 0,
    };
    dishes.forEach((dish) => {
      if (dish.isActive === false) return;
      VISUAL_DIETARY_FILTER_IDS.forEach((id) => {
        if (matchesVisualDietaryFilter(dish, id)) {
          counts[id] += 1;
        }
      });
    });
    return counts;
  }, [dishes]);

  const handleToggleVisualDietaryFilter = (id: VisualDietaryLabelId) => {
    if (id === 'sattvic') {
      setSattvicOnly((prev) => !prev);
      return;
    }
    if (id === 'jain') {
      setJainOnly((prev) => !prev);
      return;
    }
    if (id === 'vegan') {
      if (typeof toggleDietaryPreference === 'function') {
        toggleDietaryPreference('vegan');
      } else {
        setVeganOnly((prev) => !prev);
      }
      return;
    }
    if (id === 'gluten-free') {
      if (typeof toggleDietaryPreference === 'function') {
        toggleDietaryPreference('gluten-free');
      } else {
        setGlutenFreeOnly((prev) => !prev);
      }
    }
  };

  // Filtered dishes with real-time Firestore category and portion availability
  const filteredDishes = useMemo(() => {
    return dishes
      .filter((dish) => {
        // 0. Active/Inactive check: hide deactivated dishes from customer menu
        if (dish.isActive === false) {
          return false;
        }

        // 1. Category filter
        const dishCats = getDishCategories(dish);
        if (selectedCategoryId !== 'all') {
          const matchesCat = dishCats.some(c => 
            c.toLowerCase() === selectedCategoryId.toLowerCase() || 
            c.toLowerCase().includes(selectedCategoryId.toLowerCase())
          );
          if (!matchesCat) return false;
        }

        // 2. Subcategory filter
        if (selectedSubcategory !== 'all') {
          if (dish.subcategory !== selectedSubcategory) return false;
        }

        // 2b. Regional Journey state filter
        if (selectedRegion !== 'all') {
          if ((dish.region || '').trim().toLowerCase() !== selectedRegion.trim().toLowerCase()) {
            return false;
          }
        }

        // 2c. Authentic Regional Thalis & Platters filter
        if (thaliOnly) {
          const dishNameLower = (dish.name || '').toLowerCase();
          const isThaliOrPlatter =
            (dish.subcategory || '').toLowerCase().includes('thali') ||
            (dish.subcategory || '').toLowerCase().includes('platter') ||
            dishNameLower.includes('thali') ||
            dishNameLower.includes('sadya') ||
            dishNameLower.includes('platter');
          if (!isThaliOrPlatter) {
            return false;
          }
        }

        // 3. Real-time Fuzzy Search (filters by name, region, dietary tags, or ingredients)
        if (searchQuery.trim()) {
          const { score } = scoreDish(dish, searchQuery);
          if (score <= 0) {
            return false;
          }
        }

        // 4. Dietary filters (Veg/Non-Veg food type + Visual label toggles + Multi-Preference Allergen Selector)
        if (dietaryFoodType === 'veg' && isNonVegDish(dish)) {
          return false;
        }
        if (dietaryFoodType === 'non-veg' && !isNonVegDish(dish)) {
          return false;
        }
        if (selectedDietaryPreferences.length > 0 && !isDishDietaryCompliant(dish)) {
          return false;
        }
        if (sattvicOnly && !matchesVisualDietaryFilter(dish, 'sattvic')) {
          return false;
        }
        if (jainOnly && !matchesVisualDietaryFilter(dish, 'jain')) {
          return false;
        }
        if (veganOnly && !matchesVisualDietaryFilter(dish, 'vegan')) {
          return false;
        }
        if (glutenFreeOnly && !matchesVisualDietaryFilter(dish, 'gluten-free')) {
          return false;
        }

        // 5. In-stock filter (Dish level sold out, category level 86, portion zero, or demo 86 simulation)
        const isParentCategorySoldOut = dishCats.some(c => soldOutCategoryIds.has(c.toLowerCase()));
        const isDemo86 = effectiveIsDemo && demoSoldOutDishIds.includes(dish.id);
        const isSoldOut = dish.isAvailable === false || isParentCategorySoldOut || dish.stockCount === 0 || isDemo86;

        if (hideSoldOut && isSoldOut) {
          return false;
        }

        // 6. Automated Time-of-Day Menu Scheduling Visibility Filter
        if (!evaluateDishVisibility(dish, menuSchedule, scheduleClock, selectedMealShift).visible) {
          return false;
        }

        return true;
      })
      .map(dish => {
        const isParentCategorySoldOut = getDishCategories(dish).some(c => soldOutCategoryIds.has(c.toLowerCase()));
        const isDemo86 = effectiveIsDemo && demoSoldOutDishIds.includes(dish.id);
        const isSoldOut = dish.isAvailable === false || isParentCategorySoldOut || dish.stockCount === 0 || isDemo86;
        if (isSoldOut && dish.isAvailable !== false) {
          return { ...dish, isAvailable: false };
        }
        return dish;
      })
      .sort((a, b) => {
        if (searchQuery.trim()) {
          const scoreA = scoreDish(a, searchQuery).score;
          const scoreB = scoreDish(b, searchQuery).score;
          if (scoreB !== scoreA) return scoreB - scoreA;
        }
        return 0;
      });
  }, [
    dishes, 
    selectedCategoryId, 
    selectedSubcategory, 
    selectedRegion,
    thaliOnly,
    searchQuery, 
    selectedDietaryPreferences,
    dietaryFoodType,
    sattvicOnly, 
    jainOnly, 
    veganOnly,
    glutenFreeOnly,
    hideSoldOut, 
    selectedMealShift,
    menuSchedule,
    scheduleClock,
    soldOutCategoryIds,
    activeCategoryMeta,
    isDishDietaryCompliant,
    effectiveIsDemo,
    demoSoldOutDishIds
  ]);

  const demoTargetDish = useMemo(
    () =>
      filteredDishes[0] ||
      dishes.find((d) => d.isActive !== false && d.isAvailable !== false) ||
      dishes[0],
    [filteredDishes, dishes]
  );

  const handleToggleDemo86 = () => {
    if (!effectiveIsDemo || !demoTargetDish) return;
    setDemoSoldOutDishIds((prev) =>
      prev.includes(demoTargetDish.id)
        ? prev.filter((id) => id !== demoTargetDish.id)
        : [demoTargetDish.id]
    );
  };

  // Preload top visible cards' mobile-sized images so DishCard hits cache immediately
  useEffect(() => {
    if (filteredDishes.length > 0) {
      const priorityUrls = filteredDishes
        .slice(0, 4)
        .map((d) => optimizeImageUrl(d.image, { width: 540, height: 300 }))
        .filter(Boolean);
      preloadPriorityImages(priorityUrls);
    }
  }, [filteredDishes]);

  const handleCategorySelect = (catId: string) => {
    setSelectedCategoryId(catId);
    setSelectedSubcategory('all'); // reset subcategory when category switches
    trackCategorySwitch(catId);
  };

  const handleResetFilters = () => {
    setSelectedCategoryId('all');
    setSelectedSubcategory('all');
    setSelectedRegion('all');
    setThaliOnly(false);
    setSearchQuery('');
    setDietaryFoodType('all');
    setSattvicOnly(false);
    setJainOnly(false);
    setVeganOnly(false);
    setGlutenFreeOnly(false);
    setHideSoldOut(false);
    clearDietaryPreferences();
  };

  const isAnyFilterActive = selectedCategoryId !== 'all' || 
    selectedSubcategory !== 'all' || 
    selectedRegion !== 'all' ||
    thaliOnly ||
    searchQuery.trim() !== '' || 
    dietaryFoodType !== 'all' ||
    selectedDietaryPreferences.length > 0 ||
    sattvicOnly || 
    jainOnly || 
    veganOnly ||
    glutenFreeOnly ||
    hideSoldOut;

  if (isLoading) {
    return <MenuPageSkeleton />;
  }

  if (isCurrentTenantSuspended) {
    return (
      <div className="min-h-screen bg-parchment flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-red-200 shadow-xl space-y-4">
          <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="font-yatra text-2xl text-charcoal">Restaurant Temporarily Unavailable</h2>
          <p className="font-dm text-sm text-charcoal/70">
            <strong>{activeTenant.name}</strong> digital menu is currently inactive or undergoing maintenance. Please reach out to restaurant staff directly.
          </p>
          <div className="pt-2 border-t border-parchment space-y-2">
            <p className="text-xs text-charcoal/50 font-dm">Switch to another restaurant demo:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {tenants.filter(t => t.status === 'active').map(t => (
                <button
                  key={t.id}
                  onClick={() => switchTenant(t.id)}
                  className="px-3 py-1.5 bg-forest-light/30 hover:bg-forest hover:text-white text-forest-dark rounded-xl text-xs font-dm font-bold transition-all"
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-parchment min-h-screen text-charcoal pb-16 relative overflow-hidden select-none"
    >
      <OfflineBanner />
      <CmsAnnouncementBanner />
      {isSattvicOutlet && <SattvicParticles />}
      <JaliTexture variant="leaves" opacity={isSattvicOutlet ? 0.24 : 0.08} />
      
      <div className="relative z-10 w-full">

        {/* Full Kitchen Pause Announcement Banner */}
        {isFullMenuPaused && (
          <div className="bg-amber-500/15 border-b-2 border-amber-500/40 py-3 px-4 shadow-xs backdrop-blur-xs">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 text-center text-amber-950 font-dm">
              <div className="flex items-center gap-2 font-yatra text-base">
                <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Kitchen Preparing Fresh Batch:</span>
              </div>
              <p className="text-xs text-amber-900 font-medium">
                {pauseReason || 'Our kitchen is currently preparing fresh batches. You are welcome to browse all dishes in our digital menu!'}
              </p>
            </div>
          </div>
        )}

        {/* QR / Table Scanned Banner: Only show in live mode (DemoTopNavBar already shows table switcher in demo) */}
        {!effectiveIsDemo && effectiveTable && (
          <div className="bg-forest text-white py-2.5 px-4 shadow-sm border-b border-gold/40">
            <div className="max-w-7xl mx-auto flex items-center justify-between text-xs sm:text-sm font-dm">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-gold-light shrink-0" />
                <span className="font-bold">
                  {isViewOnly ? 'Scan-to-View' : 'Dine-in Mode'}: Table {effectiveTable.replace(/[^0-9a-zA-Z]/g, ' ')}
                </span>
                <span className="hidden md:inline text-parchment-light/85">
                  {isViewOnly
                    ? '• Browse dishes & dietary tags, then ask your server to place your order.'
                    : `• Orders placed will be dispatched with Table ${effectiveTable} service tag.`}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {activeTenant?.featureEntitlements?.serviceBell !== false && (
                  <button
                    type="button"
                    onClick={() => setIsServiceModalOpen(true)}
                    className="px-3 py-1 bg-saffron hover:bg-saffron-dark text-white rounded-full font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Call Waiter</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => clearActiveTable()}
                  className="text-[11px] text-white/80 hover:text-white underline cursor-pointer"
                >
                  Leave Table
                </button>
                <span className="text-[11px] bg-white/20 px-2.5 py-0.5 rounded-full font-semibold hidden sm:inline">
                  {isViewOnly ? 'View-Only Menu' : 'Live Table Sync'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Blocked Table Notice when scanned/active table is Inactive or Closed */}
        {effectiveTable && tableOccupancyLock.blocked && (
          <div
            role="alert"
            data-testid="menu-table-blocked-alert"
            className="bg-rose-600 text-white py-3 px-4 border-b border-rose-700 shadow-sm"
          >
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs sm:text-sm font-dm">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-200 shrink-0" />
                <span className="font-bold">
                  Table {effectiveTable} is currently{' '}
                  {tableOccupancyLock.status === 'inactive' ? 'Inactive' : 'Closed'} — New Orders Paused
                </span>
                <span className="hidden md:inline text-rose-100">
                  • You can browse our full menu, or ask our host to reopen Table {effectiveTable}.
                </span>
              </div>
              <button
                type="button"
                onClick={() => clearActiveTable()}
                className="px-3 py-1 rounded-full bg-white text-rose-800 hover:bg-rose-50 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Switch / Leave Table
              </button>
            </div>
          </div>
        )}

        {/* Page Header */}
        <section
          id="menu-header"
          className={`${
            effectiveIsDemo ? 'py-4 sm:py-6' : 'py-6 sm:py-9'
          } bg-parchment-dark border-b border-gold/60 text-center`}
        >
          <div className="max-w-3xl mx-auto px-4 space-y-2.5">
            {/* Quick Guest Actions */}
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {/* Order History Button */}
              <button
                id="open-order-history-btn"
                onClick={() => setIsOrderHistoryOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-charcoal hover:text-white text-charcoal rounded-full text-xs font-dm font-bold border border-gold/40 shadow-xs transition-all cursor-pointer active:scale-95 group"
                title="View Past Orders & Re-order"
              >
                <History className="w-3.5 h-3.5 text-saffron-dark group-hover:text-amber-300" />
                <span>Order History</span>
              </button>

              {/* Table QR Scanner Button */}
              {(effectiveIsDemo || websiteConfig?.enableTableQrScanner !== false) && (
                <button
                  type="button"
                  id="menu-scan-table-qr-btn"
                  data-testid="menu-scan-table-qr-btn"
                  onClick={() => setIsScannerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-charcoal hover:text-white text-charcoal rounded-full text-xs font-dm font-bold border border-gold/40 shadow-xs transition-all cursor-pointer active:scale-95 group"
                  title="Open Table QR Code Scanner (Camera On-Demand)"
                >
                  <Camera className="w-3.5 h-3.5 text-saffron group-hover:text-amber-300" />
                  <span>Scan Table QR</span>
                </button>
              )}
            </div>

            <div
              className="flex flex-wrap items-center justify-center gap-2 text-xs font-dm text-charcoal/80"
              data-testid="menu-restaurant-classification"
            >
              {websiteConfig?.dietaryModel && (
                <span className="inline-flex items-center gap-1.5 font-bold text-charcoal">
                  <VegDot
                    type={
                      websiteConfig.dietaryModel === 'non-veg' ? 'non-veg' :
                      websiteConfig.dietaryModel === 'vegan' ? 'vegan' : 'veg'
                    }
                  />
                  <span>{websiteConfig.dietaryBadgeLabel || '100% Pure Vegetarian'}</span>
                </span>
              )}
              {websiteConfig?.restaurantType && (
                <>
                  <span aria-hidden="true" className="text-gold/70">·</span>
                  <span className="font-semibold text-saffron-dark">{websiteConfig.restaurantType}</span>
                </>
              )}
              {websiteConfig?.cuisineTypes && websiteConfig.cuisineTypes.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-gold/70 hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-muted">
                    {websiteConfig.cuisineTypes.slice(0, 3).join(' · ')}
                  </span>
                </>
              )}
            </div>

            <h1
              data-testid="menu-restaurant-heading"
              className="font-yatra text-3xl sm:text-5xl text-charcoal leading-tight"
            >
              {isSattvicOutlet ? t('menu.title') : (activeTenant?.name || websiteConfig?.restaurantName || t('menu.title'))}
            </h1>
            <p className="font-cormorant italic text-base sm:text-xl text-muted leading-relaxed max-w-xl mx-auto">
              {isSattvicOutlet ? t('menu.slogan') : (websiteConfig?.restaurantTagline || activeTenant?.tagline || t('menu.slogan'))}
            </p>

            {/* Real-time Fuzzy Search Bar with Dietary Chips */}
            <div className="pt-1">
              <FuzzySearchBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onOpenVoiceAssistant={() => setIsVoiceOrderOpen(true)}
                resultCount={filteredDishes.length}
                totalCount={dishes.length}
                hideVoiceButton={effectiveIsDemo}
                dishes={dishes}
                isSattvicOutlet={isSattvicOutlet}
              />
            </div>
          </div>
        </section>

        {/* Hierarchical Level 1: Primary Category Tabs */}
        <div id="sticky-category-bar" className="sticky top-14 z-35 bg-parchment-dark/95 backdrop-blur-md border-b border-gold/60 py-2.5 shadow-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
              
              {/* "All Items" Option */}
              <button
                onClick={() => handleCategorySelect('all')}
                className={`group px-3.5 py-1.5 rounded-full font-dm text-xs tracking-wide transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  selectedCategoryId === 'all'
                    ? 'bg-saffron text-white shadow-sm font-bold'
                    : 'bg-white text-charcoal border border-gold/30 hover:border-saffron hover:bg-saffron-light/25 font-medium'
                }`}
              >
                <Utensils className="w-3.5 h-3.5 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                <span>
                  All Offerings ({dishes.filter(d =>
                    d.isActive !== false &&
                    evaluateDishVisibility(d, menuSchedule, scheduleClock, selectedMealShift).visible &&
                    (selectedDietaryPreferences.length === 0 || isDishDietaryCompliant(d)) &&
                    matchesAllVisualDietaryFilters(d, activeVisualDietaryFilters)
                  ).length})
                </span>
              </button>

              {/* Specific Categories from Metadata Hierarchy (Filtered by Active Schedule) */}
              {scheduledCategories.map((cat) => {
                const count = dishes.filter(d => 
                  d.isActive !== false &&
                  getDishCategories(d).some(c => c.toLowerCase() === cat.id.toLowerCase()) &&
                  evaluateDishVisibility(d, menuSchedule, scheduleClock, selectedMealShift).visible &&
                  (selectedDietaryPreferences.length === 0 || isDishDietaryCompliant(d)) &&
                  matchesAllVisualDietaryFilters(d, activeVisualDietaryFilters)
                ).length;
                const isCatSoldOut = cat.isAvailable === false;

                return (
                  <button
                    key={cat.id}
                    onClick={() => handleCategorySelect(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full font-dm text-xs tracking-wide transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                      selectedCategoryId === cat.id
                        ? isCatSoldOut
                          ? 'bg-rose-800 text-white shadow-sm font-bold ring-2 ring-rose-500/40'
                          : 'bg-charcoal text-white shadow-sm font-bold ring-2 ring-saffron/30'
                        : isCatSoldOut
                        ? 'bg-rose-50 text-rose-800 border border-rose-200 font-medium hover:bg-rose-100'
                        : 'bg-white text-charcoal border border-gold/30 hover:border-saffron hover:bg-saffron-light/20 font-medium'
                    }`}
                  >
                    <span>{cat.name}</span>
                    {isCatSoldOut && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-rose-600 text-white font-bold uppercase tracking-wider">
                        Sold Out
                      </span>
                    )}
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      selectedCategoryId === cat.id ? 'bg-white/25 text-white' : 'bg-parchment text-muted'
                    }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Always-Visible Regional Cuisine Quick Filter Bar */}
        {isSattvicOutlet && regionStats.length > 0 && (
          <RegionalCuisineQuickFilterBar
            regionStats={regionStats}
            selectedRegion={selectedRegion}
            onSelectRegion={setSelectedRegion}
          />
        )}


        {/* Live 86 Kitchen Sync Demo Banner */}
        {effectiveIsDemo && demoSoldOutDishIds.length > 0 && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3">
            <div
              role="status"
              data-testid="demo-86-sync-status-banner"
              className="p-3 bg-rose-50 border border-rose-300 text-rose-900 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs font-dm shadow-xs"
            >
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-rose-600 shrink-0" />
                <span>
                  <strong>86 Kitchen Sync Preview:</strong> "{demoTargetDish?.name || 'Selected dish'}" is now marked Sold Out across all open table menus.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDemoSoldOutDishIds([])}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-rose-100 border border-rose-300 text-rose-800 text-[11px] font-bold cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restore In Stock</span>
              </button>
            </div>
          </div>
        )}

        {/* Category Sold Out Alert Banner */}
        {selectedCategoryId !== 'all' && activeCategoryMeta?.isAvailable === false && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3">
            <div className="p-3.5 bg-rose-50 border border-rose-300 text-rose-900 rounded-2xl flex items-center justify-between text-xs sm:text-sm font-dm shadow-xs">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                <span className="font-bold">Category Temporarily Sold Out:</span>
                <span>The kitchen has marked "{activeCategoryMeta.name}" as sold out while fresh preparations are underway.</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-rose-200 text-rose-800 font-bold text-[10px] uppercase">
                Kitchen 86
              </span>
            </div>
          </div>
        )}

        {/* Unified Compact Menu Filter & Control Panel (Combines Dietary, Allergens, Schedule, Currency, Subcategories & Regional States) */}
        <div id="unified-menu-controls-bar" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3">
          <div className="bg-white/95 rounded-2xl border border-gold/30 shadow-xs overflow-hidden divide-y divide-gold/15">
            {/* Unified Header Strip */}
            <div className="px-3.5 py-2 bg-parchment-light/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-saffron-dark shrink-0" />
                <span className="text-xs font-dm font-bold text-charcoal whitespace-nowrap">
                  Refine Menu
                </span>
                <span className="text-[11px] font-dm text-muted tabular-nums whitespace-nowrap">
                  Showing <strong>{filteredDishes.length}</strong> items
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isAnyFilterActive && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-dm font-semibold text-saffron-dark hover:bg-saffron-light/40 cursor-pointer whitespace-nowrap"
                  >
                    <X className="w-3 h-3" />
                    <span>Reset All</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="toggle-menu-filters-btn"
                  aria-expanded={filtersExpanded}
                  onClick={() => setFiltersExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-parchment border border-gold/30 text-[11px] font-dm font-bold text-charcoal cursor-pointer whitespace-nowrap"
                >
                  <span>{filtersExpanded ? 'Collapse' : 'Filters'}</span>
                  {filtersExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {filtersExpanded && (
              <>
                {/* Block 1: Combined Dietary Labels & Allergen Preferences */}
                <div className="p-2.5 sm:p-3.5 space-y-2">
                  {isDietaryFiltersEnabled && websiteConfig.showDietaryFilterToggles !== false && (
                    <div
                      id="dietary-filter-toggles"
                      role="region"
                      aria-label="Visual dietary label filters"
                      className="space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/80">
                            Dietary &amp; Allergens
                          </span>
                          {activeVisualDietaryFilters.length > 0 && (
                            <span className="text-[11px] font-dm font-semibold text-saffron-dark">
                              {activeVisualDietaryFilters.map((id) => VISUAL_DIETARY_FILTERS[id].label).join(' + ')}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 ml-auto">
                          <button
                            type="button"
                            onClick={() => setShowDietaryLabels((prev) => !prev)}
                            aria-pressed={showDietaryLabels}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-dm font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              showDietaryLabels
                                ? 'bg-parchment text-charcoal border-gold/40 hover:border-saffron/40'
                                : 'bg-gray-100 text-muted border-gray-200 hover:text-charcoal'
                            }`}
                            title="Toggle visibility of dietary labels on dish cards"
                          >
                            {showDietaryLabels ? <Eye className="w-3 h-3 text-saffron-dark" /> : <EyeOff className="w-3 h-3" />}
                            <span>{showDietaryLabels ? 'Labels Visible' : 'Labels Hidden'}</span>
                          </button>

                          {activeVisualDietaryFilters.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSattvicOnly(false);
                                setJainOnly(false);
                                setVeganOnly(false);
                                setGlutenFreeOnly(false);
                                clearDietaryPreferences();
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-dm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                              <span>Clear Dietary</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap"
                        role="group"
                        aria-label="Dietary label toggles"
                      >
                        {hasNonVegCatalog && (
                          <>
                            <button
                              type="button"
                              data-testid="dietary-foodtype-veg-btn"
                              aria-pressed={dietaryFoodType === 'veg'}
                              onClick={() => setDietaryFoodType((prev) => (prev === 'veg' ? 'all' : 'veg'))}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
                                dietaryFoodType === 'veg'
                                  ? 'bg-charcoal text-white border-charcoal shadow-2xs'
                                  : 'bg-white text-charcoal border-gold/30 hover:border-saffron hover:bg-parchment/70'
                              }`}
                            >
                              <VegDot type="veg" />
                              <span>Veg</span>
                              <span className={`text-[10px] font-bold px-1 rounded-md tabular-nums ${dietaryFoodType === 'veg' ? 'bg-white/25 text-white' : 'bg-parchment text-muted'}`}>
                                {foodTypeCounts.veg}
                              </span>
                            </button>

                            <button
                              type="button"
                              data-testid="dietary-foodtype-nonveg-btn"
                              aria-pressed={dietaryFoodType === 'non-veg'}
                              onClick={() => setDietaryFoodType((prev) => (prev === 'non-veg' ? 'all' : 'non-veg'))}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
                                dietaryFoodType === 'non-veg'
                                  ? 'bg-rose-800 text-white border-rose-900 shadow-2xs'
                                  : 'bg-white text-charcoal border-gold/30 hover:border-rose-400 hover:bg-rose-50/60'
                              }`}
                            >
                              <VegDot type="non-veg" />
                              <span>Non-Veg</span>
                              <span className={`text-[10px] font-bold px-1 rounded-md tabular-nums ${dietaryFoodType === 'non-veg' ? 'bg-white/25 text-white' : 'bg-parchment text-muted'}`}>
                                {foodTypeCounts.nonVeg}
                              </span>
                            </button>
                          </>
                        )}

                        {VISUAL_DIETARY_FILTER_IDS.filter((filterId) => visualDietaryCounts[filterId] > 0).map((filterId) => {
                          const cfg = VISUAL_DIETARY_FILTERS[filterId];
                          const isActive = activeVisualDietaryFilters.includes(filterId);
                          const count = visualDietaryCounts[filterId];
                          const Icon =
                            filterId === 'sattvic'
                              ? Flame
                              : filterId === 'vegan'
                              ? Leaf
                              : filterId === 'jain'
                              ? CheckCircle2
                              : WheatOff;

                          return (
                            <button
                              key={filterId}
                              type="button"
                              id={`visual-dietary-toggle-${filterId}`}
                              aria-pressed={isActive}
                              onClick={() => handleToggleVisualDietaryFilter(filterId)}
                              title={cfg.shortDesc}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
                                isActive
                                  ? cfg.activeButtonClass
                                  : 'bg-white text-charcoal/85 border-gold/30 hover:border-saffron hover:bg-parchment/70'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span>{cfg.label}</span>
                              <span
                                className={`text-[10px] font-bold px-1 py-0.2 rounded-md tabular-nums ${
                                  isActive ? 'bg-white/25 text-white' : 'bg-parchment text-muted'
                                }`}
                              >
                                {count}
                              </span>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => setHideSoldOut(!hideSoldOut)}
                          aria-pressed={hideSoldOut}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold transition-all border whitespace-nowrap shrink-0 cursor-pointer ${
                            hideSoldOut
                              ? 'bg-charcoal text-white border-charcoal'
                              : 'bg-white text-charcoal/80 border-gold/30 hover:bg-parchment'
                          }`}
                        >
                          <span>Hide Sold Out</span>
                        </button>

                        {activeTenant?.featureEntitlements?.printDailyThaliSheet === true &&
                          (isSattvicOutlet ||
                            (websiteConfig?.cuisineTypes || []).some((c) => /indian|thali|mughlai|sattvic/i.test(c))) && (
                          <button
                            type="button"
                            onClick={() => setIsThaliPrintOpen(true)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm font-bold transition-all border border-gold/40 bg-parchment-light hover:bg-gold/15 text-charcoal shadow-2xs whitespace-nowrap shrink-0 cursor-pointer"
                            title="Generate physical printed daily Thali menu sheet"
                          >
                            <Printer className="w-3.5 h-3.5 text-saffron-dark" />
                            <span>Print Daily Thali Sheet</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Compact Allergen Guardian Strip seamlessly merged inside the Dietary block */}
                  <div className="pt-1.5 border-t border-gold/15">
                    <DietaryPreferenceSelector compact={true} showCounts={true} />
                  </div>
                </div>

                {/* Block 2: Combined Schedule, Currency & Subcategories */}
                <div className="p-2.5 sm:p-3 space-y-2 bg-parchment-light/30">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Clock className="w-3.5 h-3.5 text-saffron-dark shrink-0" />
                      <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/80 shrink-0">
                        Meal Schedule:
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold truncate">
                        {activeScheduleDayparts.length > 0
                          ? `Now Serving: ${activeScheduleDayparts.map(id => `${DAYPART_META[id].label} (${menuSchedule.windows[id].startTime}–${menuSchedule.windows[id].endTime})`).join(' · ')}`
                          : `Active Now: ${MEAL_SHIFTS.find(s => s.id === currentActiveShift)?.label || 'All Day'}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap py-0.5">
                      <button
                        type="button"
                        data-testid="menu-shift-auto-btn"
                        onClick={() => setSelectedMealShift('auto')}
                        className={`px-2.5 py-1 rounded-xl text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedMealShift === 'auto'
                            ? 'bg-charcoal text-white shadow-2xs'
                            : 'bg-amber-50 text-amber-900 hover:bg-amber-100/80 border border-amber-200/60'
                        }`}
                      >
                        <span>Auto Schedule</span>
                      </button>

                      {MEAL_SHIFTS.map((shift) => {
                        const isSelected = selectedMealShift === shift.id;
                        const isCurrentActive = currentActiveShift === shift.id;
                        return (
                          <button
                            key={shift.id}
                            type="button"
                            data-testid={`menu-shift-${shift.id}-btn`}
                            onClick={() => setSelectedMealShift(shift.id)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                              isSelected
                                ? 'bg-saffron text-white shadow-2xs'
                                : 'bg-amber-50 text-amber-900 hover:bg-amber-100/80 border border-amber-200/60'
                            }`}
                            title={`${shift.label} (${shift.timeRange})`}
                          >
                            <span>{shift.label.split(' ')[0]}</span>
                            {isCurrentActive && shift.id !== 'all' && (
                              <span className="text-[9px] font-bold uppercase tracking-wider opacity-85">
                                Now
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Inline Subcategories Strip */}
                  {availableSubcategories.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-gold/15">
                      <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider shrink-0 mr-1">
                        Subcategories:
                      </span>

                      <button
                        onClick={() => setSelectedSubcategory('all')}
                        className={`px-2.5 py-1 rounded-xl text-xs font-dm tracking-tight transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          selectedSubcategory === 'all'
                            ? 'bg-charcoal text-white font-bold shadow-2xs'
                            : 'bg-white text-charcoal hover:bg-gold/15 font-medium border border-gold/30'
                        }`}
                      >
                        All Subcategories
                      </button>

                      {availableSubcategories.map((subcat) => {
                        const subCount = dishes.filter(d => {
                          if (d.isActive === false) return false;
                          if (!evaluateDishVisibility(d, menuSchedule, scheduleClock, selectedMealShift).visible) return false;
                          if (selectedCategoryId !== 'all' && !getDishCategories(d).some(c => c.toLowerCase() === selectedCategoryId.toLowerCase())) return false;
                          if (selectedDietaryPreferences.length > 0 && !isDishDietaryCompliant(d)) return false;
                          if (!matchesAllVisualDietaryFilters(d, activeVisualDietaryFilters)) return false;
                          return d.subcategory === subcat;
                        }).length;

                        return (
                          <button
                            key={subcat}
                            onClick={() => setSelectedSubcategory(subcat)}
                            className={`px-2.5 py-1 rounded-xl text-xs font-dm tracking-tight transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 ${
                              selectedSubcategory === subcat
                                ? 'bg-saffron text-white font-bold shadow-2xs'
                                : 'bg-white text-charcoal hover:bg-saffron-light/30 font-medium border border-gold/30'
                            }`}
                          >
                            <span>{subcat}</span>
                            <span className={`text-[10px] px-1 rounded-full ${
                              selectedSubcategory === subcat ? 'bg-white/30 text-white font-bold' : 'bg-parchment text-muted'
                            }`}>
                              {subCount}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Block 3: Regional Thali & Indian States Filter */}
                <RegionalJourneyFilter
                  dishes={dishes}
                  selectedRegion={selectedRegion}
                  onSelectRegion={(region) =>
                    setSelectedRegion((prev) =>
                      prev.toLowerCase() === region.toLowerCase() ? 'all' : region
                    )
                  }
                  onResetRegion={() => {
                    setSelectedRegion('all');
                    setThaliOnly(false);
                  }}
                  onOpenMap={() => setIsRegionalMapOpen(true)}
                  isRegionalMapEnabled={isRegionalMapEnabled}
                  thaliOnly={thaliOnly}
                  onToggleThaliOnly={() => setThaliOnly((prev) => !prev)}
                />
              </>
            )}
          </div>
        </div>

        {/* Purity / Kitchen Disclaimer (Compact) */}
        <div id="disclaimer-bar" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3">
          <div className="px-3.5 py-2.5 bg-parchment-light text-charcoal border border-gold/30 rounded-2xl flex items-start gap-2.5 text-xs font-dm shadow-xs">
            <Info className="w-4 h-4 shrink-0 text-saffron-dark mt-0.5" />
            <p className="leading-relaxed text-xs">
              {isSattvicOutlet ? (
                <>
                  <strong>{t('menu.disclaimer.title')}</strong> {t('menu.disclaimer.text')}
                </>
              ) : (
                <>
                  <strong>{websiteConfig?.dietaryBadgeLabel || activeTenant?.name || 'Kitchen Notice'}:</strong>{' '}
                  {websiteConfig?.heroDescription || 'All dishes are prepared fresh in-house. Please inform your floor host of any food allergies or dietary needs.'}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Chef's Daily Special Sattvic Thalis Showcase */}
        {isSattvicOutlet && isCustomizeThaliEnabled && (
          <ChefsDailySpecialThalisSection
            selectedRegion={selectedRegion}
            isOrderable={!isViewOnly}
            activeDietaryFilters={activeVisualDietaryFilters}
            onToggleDietaryFilter={handleToggleVisualDietaryFilter}
            onClearDietaryFilters={() => {
              setSattvicOnly(false);
              setJainOnly(false);
              setVeganOnly(false);
              setGlutenFreeOnly(false);
              clearDietaryPreferences();
            }}
            onShowAllRegions={() => setSelectedRegion('all')}
            onCustomizeThali={(thali) => {
              setCustomizerThali(thali || null);
              setIsThaliCustomizerOpen(true);
            }}
          />
        )}

        {/* Dishes Grid */}
        <section id="menu-grid-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {filteredDishes.length === 0 ? (
            <EmptyMenuState
              onClearFilters={handleResetFilters}
              onClearSearch={() => setSearchQuery('')}
              onClearCategory={() => {
                setSelectedCategoryId('all');
                setSelectedSubcategory('all');
              }}
              onClearRegion={() => setSelectedRegion('all')}
              onSelectRegion={(region) => setSelectedRegion(region)}
              activeDietaryFilters={activeVisualDietaryFilters}
              onRemoveDietaryFilter={(id) => {
                if (id === 'sattvic') setSattvicOnly(false);
                if (id === 'jain') setJainOnly(false);
                if (id === 'vegan') {
                  setVeganOnly(false);
                  if (selectedDietaryPreferences.includes('vegan')) {
                    toggleDietaryPreference('vegan');
                  }
                }
                if (id === 'gluten-free') {
                  setGlutenFreeOnly(false);
                  if (selectedDietaryPreferences.includes('gluten-free')) {
                    toggleDietaryPreference('gluten-free');
                  }
                }
              }}
              onClearDietaryFilters={() => {
                setSattvicOnly(false);
                setJainOnly(false);
                setVeganOnly(false);
                setGlutenFreeOnly(false);
                setDietaryFoodType('all');
                clearDietaryPreferences();
              }}
              searchQuery={searchQuery}
              selectedCategoryName={activeCategoryMeta?.name}
              selectedRegion={selectedRegion}
              restaurantName={activeTenant?.name}
              isSattvic={isSattvicOutlet}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              <AnimatePresence mode="popLayout">
                {filteredDishes.map((dish, idx) => (
                  <motion.div
                    key={dish.id}
                    layout
                    initial={{ opacity: 0, y: 25, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9, y: 15 }}
                    transition={{ 
                      duration: 0.4, 
                      delay: (idx % 6) * 0.05, 
                      ease: [0.25, 0.46, 0.45, 0.94] 
                    }}
                  >
                    <DishCard
                      dish={dish}
                      index={idx}
                      activeDietaryFilters={activeVisualDietaryFilters}
                      showDietaryLabels={showDietaryLabels}
                      allowCustomizeThali={isCustomizeThaliEnabled}
                      isOrderable={!isViewOnly}
                      onToggleDietaryFilter={handleToggleVisualDietaryFilter}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* FOOTER LOTUS */}
        <LotusDivider />

        {/* Post-Meal Customer Feedback Widget (Direct Ratings & Notes to Owner) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <IsolatedErrorBoundary variant="minimal" title="Post-Meal Guest Feedback">
            <PostMealFeedbackWidget
              tableNumber={effectiveTable || undefined}
              isDemoMode={effectiveIsDemo}
            />
          </IsolatedErrorBoundary>
        </section>

        {/* Quick WhatsApp Banner CTA */}
        <section id="menu-direct-order-banner" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="bg-forest text-white p-8 sm:p-12 rounded-3xl text-center space-y-6 border border-gold shadow-lg select-none">
            <h2 className="text-3xl font-cormorant text-parchment font-medium max-w-lg mx-auto">
              {t('menu.catering.title')}
            </h2>
            <p className="font-dm text-xs sm:text-sm text-parchment-light/90 max-w-md mx-auto">
              {t('menu.catering.text')}
            </p>
            <div>
              <a
                href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${activeTenant?.name || 'Restaurant'} Team, I would like to enquire about custom catering services.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-8 py-3.5 bg-saffron hover:bg-saffron-dark text-white rounded-full font-dm text-xs font-semibold transition-all shadow-md cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.455L0 24zm6.59-4.846c1.66.986 3.288 1.479 4.884 1.48 5.532 0 10.027-4.482 10.03-9.986.002-2.67-1.018-5.18-2.87-7.033C16.84 1.762 14.34 1.72 11.67 1.72C6.165 1.72 1.671 6.202 1.668 11.706c-.001 1.636.452 3.218 1.348 4.625l-1.02 3.723 3.824-1.002c1.47.79 2.87 1.102 4.24 1.102z" />
                </svg>
                <span>{t('btn.order')}</span>
              </a>
            </div>
          </div>
        </section>
        
      </div>

      {/* Floating Waiter Call Button when seated at a table & entitled */}
      {effectiveTable && activeTenant?.featureEntitlements?.serviceBell !== false && (
        <motion.button
          id="menu-waiter-call-btn"
          type="button"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsServiceModalOpen(true)}
          className="fixed bottom-6 right-6 z-40 bg-saffron hover:bg-saffron-dark text-white font-dm font-bold text-xs py-3 px-5 rounded-full shadow-2xl border-2 border-white flex items-center gap-2 cursor-pointer transition-all animate-in fade-in"
          title="Call Waiter / Request Service"
        >
          <Bell className="w-4 h-4" />
          <span>Call Waiter (Table {effectiveTable})</span>
        </motion.button>
      )}

      {/* Floating Quick Voice Order Action Button (Hidden in /demo since DemoTopNavBar provides Voice Order) */}
      {!isViewOnly && !effectiveIsDemo && (
        <motion.button
          type="button"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsVoiceOrderOpen(true)}
          className={`fixed ${effectiveTable && activeTenant?.featureEntitlements?.serviceBell !== false ? 'bottom-20' : 'bottom-6'} right-6 z-40 bg-charcoal hover:bg-charcoal-dark text-gold-light font-dm font-bold text-xs py-3 px-4 rounded-full shadow-2xl border border-gold/50 flex items-center gap-2 cursor-pointer transition-all`}
          title="Voice-Controlled Ordering (Web Speech API - 100% Free)"
        >
          <Mic className="w-4 h-4 text-gold-light" />
          <span className="text-white">Voice Order</span>
        </motion.button>
      )}

      {/* Sticky Menu Checkout Bar with Order Notes Access */}
      {!isViewOnly && cartCount > 0 && !isCartOpen && (
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          data-testid="menu-checkout-bar"
          className="fixed bottom-6 left-4 sm:left-6 z-40 max-w-sm bg-charcoal text-white rounded-2xl shadow-2xl border border-gold/50 px-4 py-3 flex items-center gap-3"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-dm font-bold">
              <span className="relative inline-flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-gold" aria-hidden="true" />
                <CartPulseBadge
                  count={cartCount}
                  pulseKey={cartPulseSeq}
                  testId="floating-cart-badge"
                  className="absolute -top-2 -right-2.5"
                />
              </span>
              <span className="tabular-nums pl-1.5">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} · {formatMenuPrice(cartTotal)}
              </span>
            </div>
            <p className="text-[11px] font-dm text-parchment-light/85 truncate max-w-[180px] flex items-center gap-1 mt-0.5">
              <MessageSquarePlus className="w-3 h-3 text-saffron shrink-0" />
              <span>{orderNotes.trim() ? `Note: ${orderNotes.trim()}` : 'Add Order Notes at checkout'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold whitespace-nowrap cursor-pointer transition-colors shadow-xs"
          >
            Checkout
          </button>
        </motion.div>
      )}

      {/* Daily Thali Menu Physical Print Modal */}
      <IsolatedErrorBoundary variant="minimal" title="Physical Menu Print">
        <ThaliPrintModal
          isOpen={isThaliPrintOpen}
          onClose={() => setIsThaliPrintOpen(false)}
        />
      </IsolatedErrorBoundary>

      {/* Interactive Regional Sattvic Thali Customizer Modal */}
      <IsolatedErrorBoundary variant="minimal" title="Thali Customizer">
        <ThaliCustomizerModal
          isOpen={isThaliCustomizerOpen}
          initialThali={customizerThali}
          isOrderable={!isViewOnly}
          onClose={() => setIsThaliCustomizerOpen(false)}
        />
      </IsolatedErrorBoundary>

      {/* Table Service Call (Bell) Modal */}
      <IsolatedErrorBoundary variant="minimal" title="Table Service Call">
        <TableServiceCallModal
          isOpen={isServiceModalOpen}
          onClose={() => setIsServiceModalOpen(false)}
          tableNumber={effectiveTable || undefined}
          isDemoMode={effectiveIsDemo}
        />
      </IsolatedErrorBoundary>

      {/* Zero-latency Ambient Dining Music Player */}
      <IsolatedErrorBoundary variant="minimal" title="Dining Music">
        <DiningMusicPlayer />
      </IsolatedErrorBoundary>

      {/* Web Speech API Voice Order Assistant */}
      <IsolatedErrorBoundary variant="minimal" title="Voice Order Assistant">
        <VoiceOrderAssistant
          isOpen={isVoiceOrderOpen}
          onClose={() => setIsVoiceOrderOpen(false)}
        />
      </IsolatedErrorBoundary>

      {/* Firestore Order History & 1-Click Re-order Modal */}
      <IsolatedErrorBoundary variant="minimal" title="Order History">
        <OrderHistoryModal
          isOpen={isOrderHistoryOpen}
          onClose={() => setIsOrderHistoryOpen(false)}
        />
      </IsolatedErrorBoundary>


      {/* Interactive Regional India Map Overlay */}
      <IsolatedErrorBoundary variant="minimal" title="Regional India Map">
        <RegionalIndiaMapOverlay
          isOpen={isRegionalMapOpen}
          onClose={() => setIsRegionalMapOpen(false)}
          dishes={dishes}
          regionStats={regionStats}
          selectedRegion={selectedRegion}
          onSelectRegion={(region) => setSelectedRegion(region)}
          onResetRegion={() => setSelectedRegion('all')}
        />
      </IsolatedErrorBoundary>

      {/* On-Demand Table QR Scanner Overlay */}
      <IsolatedErrorBoundary variant="minimal" title="Table QR Scanner">
        <TableQrScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onTableDetected={(table, floor, tenant) => {
            setActiveTableNumber(table);
            if (floor && typeof setActiveFloor === 'function') {
              setActiveFloor(floor);
            }
            if (tenant && activeTenant && tenant !== activeTenant.slug && tenant !== activeTenant.id) {
              switchTenant(tenant);
            }
            setIsScannerOpen(false);
          }}
          restaurantName={activeTenant?.name || websiteConfig?.restaurantName}
        />
      </IsolatedErrorBoundary>
    </motion.div>
  );
};
