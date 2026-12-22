import React, { useState, useRef } from 'react';
import { OptimizedImage } from '../common/OptimizedImage';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, Trash2, Edit3, Image as ImageIcon, Check, X, 
  Search, Utensils, IndianRupee, Sparkles, Filter, AlertCircle, Upload, Eye, EyeOff, Save, Zap, Grid, QrCode, ToggleLeft, ToggleRight, Printer, RefreshCw, Database, FileSpreadsheet, History, Clock,
  ArrowUp, ArrowDown, Send, RotateCcw, PauseCircle, PlayCircle, Layers, Sliders
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { useAuth } from '../../context/AuthContext';
import { Dish, DishVariant, DishAddon, FoodComponent, MENU_CATEGORIES_META, MEAL_SHIFTS, MealShiftType } from '../../data/menuData';
import { BRAND_ASSETS } from '../../utils/brandAssets';
import { compressImageFile } from '../../utils/imageCompressor';
import { QRCodeModal } from '../QRCodeModal';
import { ThaliPrintModal } from '../ThaliPrintModal';
import { KitchenInventoryThresholds } from './KitchenInventoryThresholds';
import { BulkMenuImportModal } from './BulkMenuImportModal';
import { AuditLogViewerModal } from './AuditLogViewerModal';
import { QuickEditDishModal } from './QuickEditDishModal';
import { CategoryHierarchyDrawer } from './CategoryHierarchyDrawer';
import { canAddDishToTenant, getPlanDishLimit } from '../../types/entitlements';

export const presetAuthenticImages = [
  { label: 'Rajasthani Dal Baati Churma', url: BRAND_ASSETS.thaliHero, region: 'Rajasthan' },
  { label: 'Royal Ghevar Sweet Disc', url: BRAND_ASSETS.beverage, region: 'Rajasthan' },
  { label: 'Ker Sangri Sabzi Meal', url: BRAND_ASSETS.thaliHero, region: 'Rajasthan' },
  { label: 'Andhra Pesarattu Moong Dosa', url: BRAND_ASSETS.kitchen, region: 'Andhra Pradesh' },
  { label: 'Gongura Pachadi Chutney', url: BRAND_ASSETS.kitchen, region: 'Andhra Pradesh' },
  { label: 'Pulihora Tamarind Rice', url: BRAND_ASSETS.thaliHero, region: 'Andhra Pradesh' },
  { label: 'Banarasi Spiced Thandai', url: BRAND_ASSETS.beverage, region: 'Uttar Pradesh' },
  { label: 'Bedmi Poori & Aloo Gravy', url: BRAND_ASSETS.thaliHero, region: 'Uttar Pradesh' },
  { label: 'Awadhi Tehri / Fragrant Pilaf', url: BRAND_ASSETS.thaliHero, region: 'Uttar Pradesh' },
  { label: 'Khaman Dhokla Spongy Cakes', url: BRAND_ASSETS.kitchen, region: 'Gujarat' },
  { label: 'Surati Undhiyu Casserole', url: BRAND_ASSETS.thaliHero, region: 'Gujarat' },
  { label: 'Refreshing Aam Panna Drink', url: BRAND_ASSETS.beverage, region: 'Gujarat' },
  { label: 'Kumbakonam Filter Coffee', url: BRAND_ASSETS.beverage, region: 'Tamil Nadu' },
  { label: 'South Indian Ven Pongal', url: BRAND_ASSETS.thaliHero, region: 'Tamil Nadu' },
  { label: 'Tangy Thakkali Rasam Soup', url: BRAND_ASSETS.thaliHero, region: 'Tamil Nadu' },
  { label: 'Kolkata Mishti Doi Clay Pot', url: BRAND_ASSETS.beverage, region: 'West Bengal' },
  { label: 'Nolen Gur Sandesh Sweet', url: BRAND_ASSETS.beverage, region: 'West Bengal' },
  { label: 'Luchi with Alur Dom Curry', url: BRAND_ASSETS.thaliHero, region: 'West Bengal' },
  { label: 'Maharashtrian Puran Poli', url: BRAND_ASSETS.thaliHero, region: 'Maharashtra' },
  { label: 'Sabudana Khichdi Tapioca', url: BRAND_ASSETS.thaliHero, region: 'Maharashtra' },
  { label: 'Solkadhi Kokum Coconut Drink', url: BRAND_ASSETS.beverage, region: 'Maharashtra' },
  { label: 'Makki di Roti Sarson da Saag', url: BRAND_ASSETS.thaliHero, region: 'Punjab' },
  { label: 'Amritsari Malai Lassi Glass', url: BRAND_ASSETS.beverage, region: 'Punjab' },
  { label: 'Malabar Avial Coconut Curry', url: BRAND_ASSETS.thaliHero, region: 'Kerala' },
  { label: 'Crispy Kerala Banana Chips', url: BRAND_ASSETS.kitchen, region: 'Kerala' }
];

export const MenuCatalogTab: React.FC = () => {
  const { 
    dishes, 
    addDish, 
    updateDish, 
    updateDishDetails,
    refreshDishesFromFirestore,
    toggleDishAvailability, 
    toggleDishActiveStatus,
    updateDishStock,
    removeDish,
    categories,
    addCategory,
    updateCategory,
    toggleCategoryAvailability,
    deleteCategory,
    reorderCategories,
    moveCategoryOrder,
    addSubcategory,
    removeSubcategory,
    reorderDishes,
    moveDishOrder,
    menuPublishStatus,
    lastPublishedAt,
    isFullMenuPaused,
    pauseReason,
    publishMenuLive,
    discardDraftChanges,
    toggleFullMenuPause,
    markDraftPending,
    formatPrice,
    currencySymbol,
    activeTenant
  } = useMenu();

  const { success: toastSuccess, error: toastError, info: toastInfo, warning: toastWarning } = useToast();
  const { confirm } = useConfirmDialog();
  const { user, isSuperAdmin } = useAuth();
  const isStaffOrAdmin = Boolean(
    user && !isSuperAdmin && user.role !== 'super-admin' && (user.role === 'owner' || user.role === 'kitchen' || user.role === 'manager' || user.role === 'admin')
  );

  // Firestore sync state
  const [isFetchingFromFirestore, setIsFetchingFromFirestore] = useState(false);

  const handleFetchFromFirestore = async () => {
    setIsFetchingFromFirestore(true);
    try {
      const fetched = await refreshDishesFromFirestore();
      toastSuccess(`Fetched ${fetched.length} live dishes directly from Firestore database!`);
    } catch (err) {
      toastError('Failed to fetch menu items from Firestore. Check connection.');
    } finally {
      setIsFetchingFromFirestore(false);
    }
  };

  // Quick Edit Modal state (direct update to name, description, price in Firestore)
  const [quickEditDish, setQuickEditDish] = useState<Dish | null>(null);
  const [quickEditName, setQuickEditName] = useState('');
  const [quickEditDesc, setQuickEditDesc] = useState('');
  const [quickEditPrice, setQuickEditPrice] = useState('');
  const [isSavingQuickEdit, setIsSavingQuickEdit] = useState(false);

  // Category Manager Drawer / Modal State
  const [showCategoryManager, setShowCategoryManager] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newSubcatInput, setNewSubcatInput] = useState<{ [catId: string]: string }>({});

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [subcategoryFilter, setSubcategoryFilter] = useState('all');

  // QR Modal State
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isThaliPrintOpen, setIsThaliPrintOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isAuditLogOpen, setIsAuditLogOpen] = useState(false);

  // Editing vs Adding state
  const [editingDishId, setEditingDishId] = useState<string | null>(null);

  // Form State
  const [dishName, setDishName] = useState('');
  const [dishRegion, setDishRegion] = useState('Rajasthan (Thali & Ghee)');
  const [dishSubcategory, setDishSubcategory] = useState('Royal Thalis');
  const [dishMealShift, setDishMealShift] = useState<MealShiftType>('all');
  const [dishIsAvailable, setDishIsAvailable] = useState(true);
  const [dishIsActive, setDishIsActive] = useState(true);
  const [dishSpiceLevel, setDishSpiceLevel] = useState<'Mild' | 'Medium' | 'Spicy'>('Medium');
  const [dishPrice, setDishPrice] = useState('');
  const [dishDescription, setDishDescription] = useState('');
  const [dishImage, setDishImage] = useState('');
  const [dishImagesList, setDishImagesList] = useState<string[]>([]);
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [showGalleryPicker, setShowGalleryPicker] = useState(false);
  const [showBatchAssignModal, setShowBatchAssignModal] = useState(false);
  const [selectedAssignDishId, setSelectedAssignDishId] = useState<string>('');
  const [dishCategories, setDishCategories] = useState<string[]>(['main-course']);
  const [dishTags, setDishTags] = useState<string[]>(['no-onion-garlic']);

  // Variants & Add-ons state (Portion Sizes & Custom Extras)
  const [dishVariants, setDishVariants] = useState<DishVariant[]>([]);
  const [dishAddons, setDishAddons] = useState<DishAddon[]>([]);
  const [newVariantName, setNewVariantName] = useState('');
  const [newVariantPrice, setNewVariantPrice] = useState('');
  const [newVariantDesc, setNewVariantDesc] = useState('');
  const [newAddonName, setNewAddonName] = useState('');
  const [newAddonPrice, setNewAddonPrice] = useState('');

  // Staging Draft Publishing & Menu Pause UI state
  const [isPublishingLive, setIsPublishingLive] = useState(false);
  const [showPauseConfig, setShowPauseConfig] = useState(false);
  const [pauseReasonInput, setPauseReasonInput] = useState('');

  // Components state
  const [components, setComponents] = useState<FoodComponent[]>([
    { name: 'Base Serving', quantity: '1 portion', adjustable: false }
  ]);
  const [newCompName, setNewCompName] = useState('');
  const [newCompQty, setNewCompQty] = useState('');
  const [newCompAddon, setNewCompAddon] = useState(false);
  const [newCompExtraPrice, setNewCompExtraPrice] = useState('30');

  // Vedic Nutrition Config state
  const [showVedicConfig, setShowVedicConfig] = useState(true);
  const [calories, setCalories] = useState('250 kcal');
  const [protein, setProtein] = useState('6g');
  const [carbs, setCarbs] = useState('35g');
  const [fat, setFat] = useState('8g');
  const [pranaLevel, setPranaLevel] = useState('Harmonious');
  const [doshaImpact, setDoshaImpact] = useState('Balances all three doshas (Tridoshic)');
  const [sattvicBenefits, setSattvicBenefits] = useState(
    'Freshly prepared from organic ingredients\nBoosts cellular prana and calms mental ripples\nPrepared in a high-vibrational environment'
  );

  const [formFeedback, setFormFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryFileInputRef = useRef<HTMLInputElement>(null);

  const availableRegions = [
    'Rajasthan (Thali & Ghee)',
    'Rajasthan',
    'Gujarat',
    'Tamil Nadu',
    'Andhra Pradesh',
    'Uttar Pradesh',
    'West Bengal',
    'Maharashtra',
    'Punjab',
    'Kerala',
    'Karnataka'
  ];

  const subcategoryPresets = [
    'Royal Thalis',
    'Dietary & Fasting',
    'Mini & Executive Thalis',
    'Rajasthani Special',
    'Gujarati Farsan',
    'Punjabi Gravies',
    'Mughlai Sattvic',
    'South Indian Breakfast',
    'Classic Dosa & Idli',
    'Ancient Millets & Rotis',
    'Puri & Paratha',
    'Temple Ladoos & Peda',
    'Halwa & Kheer',
    'Rabdi & Bengali Sweets',
    'Ayurvedic Elixirs & Chaas',
    'Spiced Teas & Brews',
    'Papad & Pickles',
    'Raitas & Chutneys'
  ];

  const categoryOptions = (categories && categories.length > 0)
    ? categories.map(c => ({ id: c.id, label: c.name }))
    : [
        { id: 'breakfast', label: 'Breakfast' },
        { id: 'main-course', label: 'Main Course' },
        { id: 'snacks-starters', label: 'Snacks/Starters' },
        { id: 'sweets', label: 'Sweets/Rabdis' },
        { id: 'beverages', label: 'Divine Beverages' }
      ];

  const tagOptions = [
    { id: 'no-onion-garlic', label: 'No Onion & Garlic (Sattvic)' },
    { id: 'jain-friendly', label: 'Jain-Friendly' },
    { id: 'vegan', label: '100% Plant-Based (Vegan)' }
  ];

  const resetForm = () => {
    setEditingDishId(null);
    setDishName('');
    setDishRegion('Rajasthan (Thali & Ghee)');
    setDishSubcategory('Royal Thalis');
    setDishMealShift('all');
    setDishIsAvailable(true);
    setDishIsActive(true);
    setDishSpiceLevel('Medium');
    setDishPrice('');
    setDishDescription('');
    setDishImage('');
    setDishImagesList([]);
    setNewGalleryUrl('');
    setDishCategories(['main-course']);
    setDishTags(['no-onion-garlic']);
    setDishVariants([]);
    setDishAddons([]);
    setNewVariantName('');
    setNewVariantPrice('');
    setNewVariantDesc('');
    setNewAddonName('');
    setNewAddonPrice('');
    setComponents([{ name: 'Base Serving', quantity: '1 portion', adjustable: false }]);
    setCalories('250 kcal');
    setProtein('6g');
    setCarbs('35g');
    setFat('8g');
  };

  const handleEditClick = (dish: Dish) => {
    setEditingDishId(dish.id);
    setDishName(dish.name);
    setDishRegion(dish.region);
    setDishSubcategory(dish.subcategory || 'Royal Thalis');
    setDishMealShift(dish.mealShift || 'all');
    setDishIsAvailable(dish.isAvailable !== false);
    setDishIsActive(dish.isActive !== false);
    setDishSpiceLevel(dish.spiceLevel || 'Medium');
    setDishPrice(dish.price.toString());
    setDishDescription(dish.description);
    setDishImage(dish.image || '');
    setDishImagesList(dish.images && dish.images.length > 0 ? dish.images : (dish.image ? [dish.image] : []));
    setDishCategories(dish.category || ['main-course']);
    setDishTags(dish.tags || ['no-onion-garlic']);
    setDishVariants(dish.variants || []);
    setDishAddons(dish.addons || []);
    setComponents(dish.components && dish.components.length > 0 ? dish.components : [{ name: 'Base Serving', quantity: '1 portion', adjustable: false }]);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQuickEdit = (dish: Dish) => {
    setQuickEditDish(dish);
    setQuickEditName(dish.name);
    setQuickEditDesc(dish.description || '');
    setQuickEditPrice(dish.price.toString());
  };

  const handleSaveQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaffOrAdmin) {
      toastError('Unauthorized: Spectator mode cannot edit menu items. Please sign in as staff.');
      return;
    }
    if (!quickEditDish) return;
    if (!quickEditName.trim()) {
      toastError('Dish name cannot be empty');
      return;
    }
    const priceNum = parseFloat(quickEditPrice);
    if (isNaN(priceNum) || priceNum < 0) {
      toastError('Please enter a valid price amount');
      return;
    }

    setIsSavingQuickEdit(true);
    try {
      await updateDishDetails(quickEditDish.id, {
        name: quickEditName.trim(),
        description: quickEditDesc.trim(),
        price: priceNum
      });
      toastSuccess(`Updated "${quickEditName.trim()}" directly in Firestore database!`);
      setQuickEditDish(null);
    } catch (err) {
      toastError('Failed to update dish details in Firestore');
    } finally {
      setIsSavingQuickEdit(false);
    }
  };

  const toggleCategory = (catId: string) => {
    if (dishCategories.includes(catId)) {
      if (dishCategories.length > 1) {
        setDishCategories(dishCategories.filter(c => c !== catId));
      }
    } else {
      setDishCategories([...dishCategories, catId]);
    }
  };

  const toggleTag = (tagId: string) => {
    if (dishTags.includes(tagId)) {
      setDishTags(dishTags.filter(t => t !== tagId));
    } else {
      setDishTags([...dishTags, tagId]);
    }
  };

  const addComponentItem = () => {
    if (!newCompName.trim()) return;
    const item: FoodComponent = {
      name: newCompName.trim(),
      quantity: newCompQty.trim() || '1 portion',
      adjustable: newCompAddon,
      extraPrice: newCompAddon ? parseInt(newCompExtraPrice) || 30 : undefined
    };
    setComponents([...components, item]);
    setNewCompName('');
    setNewCompQty('');
    setNewCompAddon(false);
  };

  const removeComponentItem = (idx: number) => {
    if (components.length <= 1) return;
    setComponents(components.filter((_, i) => i !== idx));
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const compressed = await compressImageFile(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.82 });
        setDishImage(compressed);
        setDishImagesList(prev => [compressed, ...prev.filter(img => img !== compressed)]);
      } catch {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setDishImage(reader.result);
            setDishImagesList(prev => [reader.result as string, ...prev.filter(img => img !== reader.result)]);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleGalleryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        const compressed = await compressImageFile(file, { maxWidth: 1200, maxHeight: 1200, quality: 0.82 });
        setDishImagesList(prev => [compressed, ...prev]);
      } catch {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            setDishImagesList(prev => [reader.result as string, ...prev]);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const updateComponentPrice = (idx: number, priceStr: string) => {
    const val = parseInt(priceStr) || 0;
    setComponents(prev => prev.map((c, i) => i === idx ? { ...c, extraPrice: val } : c));
  };

  const dishPlanLimit = getPlanDishLimit(activeTenant);
  const dishCapStatus = canAddDishToTenant(activeTenant, dishes.length, 1);

  const handleSaveOrAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaffOrAdmin) {
      toastError('Unauthorized: Spectator mode cannot add or edit menu items. Please sign in as staff.');
      return;
    }
    if (!dishName || !dishPrice) {
      toastError('Please fill in Dish Name and Price.');
      return;
    }

    const cleanedPrice = parseFloat(dishPrice) || 150;
    const finalImages = dishImagesList.length > 0 
      ? dishImagesList 
      : (dishImage ? [dishImage] : [BRAND_ASSETS.thaliHero]);
    const primaryImg = dishImage || finalImages[0];

    if (editingDishId) {
      updateDish(editingDishId, {
        name: dishName,
        region: dishRegion.replace(' (Thali & Ghee)', ''),
        subcategory: dishSubcategory,
        mealShift: dishMealShift,
        isAvailable: dishIsAvailable,
        isActive: dishIsActive,
        spiceLevel: dishSpiceLevel,
        price: cleanedPrice,
        description: dishDescription || 'Authentic culinary preparation.',
        image: primaryImg,
        images: finalImages,
        category: dishCategories,
        tags: dishTags,
        components: components,
        variants: dishVariants.length > 0 ? dishVariants : undefined,
        addons: dishAddons.length > 0 ? dishAddons : undefined
      });
      markDraftPending();
      setFormFeedback('✅ Dish updated successfully!');
      toastSuccess(`Updated "${dishName}" in menu catalog & Firestore!`);
    } else {
      if (!dishCapStatus.allowed) {
        toastError(dishCapStatus.reason || 'Menu dish limit reached for your current plan.');
        return;
      }
      const addRes = addDish({
        name: dishName,
        region: dishRegion.replace(' (Thali & Ghee)', ''),
        subcategory: dishSubcategory,
        mealShift: dishMealShift,
        isAvailable: dishIsAvailable,
        isActive: dishIsActive,
        spiceLevel: dishSpiceLevel,
        price: cleanedPrice,
        description: dishDescription || 'Authentic culinary preparation.',
        image: primaryImg,
        images: finalImages,
        category: dishCategories,
        tags: dishTags,
        components: components,
        variants: dishVariants.length > 0 ? dishVariants : undefined,
        addons: dishAddons.length > 0 ? dishAddons : undefined,
        hasSpiceLevel: true,
        hasSweetnessLevel: dishCategories.includes('sweets')
      });
      if (addRes && !addRes.success) {
        toastError(addRes.reason || 'Menu dish limit reached for your current plan.');
        return;
      }
      markDraftPending();
      setFormFeedback('✅ New Dish added to Live Catalog!');
      toastSuccess(`Added "${dishName}" to menu catalog & Firestore!`);
    }

    resetForm();
    setTimeout(() => setFormFeedback(null), 3500);
  };

  const filteredDishes = dishes.filter(dish => {
    const safeCats = Array.isArray(dish.category) ? dish.category : [];
    const matchesSearch = (dish.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (dish.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (dish.region || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (dish.subcategory && dish.subcategory.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || safeCats.includes(categoryFilter);
    const matchesSubcat = subcategoryFilter === 'all' || dish.subcategory === subcategoryFilter;
    return matchesSearch && matchesCategory && matchesSubcat;
  });

  return (
    <div className="space-y-6">
      {/* 0. Staging Draft vs. Live Published State & Full Menu Pause Bar */}
      <div className={`rounded-2xl border p-4 sm:p-5 shadow-xs transition-all ${
        isFullMenuPaused 
          ? 'bg-amber-500/10 border-amber-500/40 ring-2 ring-amber-500/20' 
          : menuPublishStatus === 'draft_pending'
          ? 'bg-gradient-to-r from-amber-500/10 via-parchment-light to-amber-500/5 border-amber-400/60 shadow-sm'
          : 'bg-white border-gold/40'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-dm font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                isFullMenuPaused
                  ? 'bg-rose-600 text-white'
                  : menuPublishStatus === 'draft_pending'
                  ? 'bg-amber-500 text-white'
                  : 'bg-emerald-600 text-white'
              }`}>
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                {isFullMenuPaused 
                  ? 'Full Menu Paused' 
                  : menuPublishStatus === 'draft_pending' 
                  ? 'Staging: Draft Pending' 
                  : 'Live Published & Synced'}
              </span>

              <span
                data-testid="menu-plan-dish-quota"
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums font-bold border ${
                  !dishCapStatus.allowed
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-parchment text-charcoal border-gold/30'
                }`}
              >
                Catalog: {dishes.length} / {dishPlanLimit === null ? 'Unlimited' : dishPlanLimit} Dishes
              </span>

              {lastPublishedAt && (
                <span className="text-[11px] font-dm text-muted flex items-center gap-1">
                  <Clock className="w-3 h-3 text-gold-dark" />
                  Last pushed: {new Date(lastPublishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </div>

            <h3 className="font-yatra text-base text-charcoal flex items-center gap-2">
              <span>{activeTenant?.name || 'Restaurant'} Digital Menu Controls</span>
              {isFullMenuPaused && (
                <span className="text-xs font-dm font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md">
                  Ordering Paused
                </span>
              )}
            </h3>
            <p className="text-xs font-dm text-muted max-w-xl">
              {isFullMenuPaused 
                ? `Customer QR menus are showing the pause announcement: "${pauseReason}". Diners can browse dishes but ordering is halted.`
                : menuPublishStatus === 'draft_pending'
                ? 'You have unpublished reordering or menu edits in staging. Click "Publish Changes Live" to push updates to diner QR standees instantly.'
                : 'All dish prices, categories, and custom reordering sequence are live and in sync across all dining tables.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Full Menu Pause Toggle */}
            <button
              type="button"
              onClick={() => {
                if (!isStaffOrAdmin) {
                  toastError('Unauthorized: Spectator mode cannot toggle kitchen status.');
                  return;
                }
                toggleFullMenuPause();
                if (!isFullMenuPaused) {
                  toastInfo('Menu temporarily paused! Diners will see pause notice.');
                } else {
                  toastSuccess('Live ordering resumed for all tables!');
                }
              }}
              className={`px-3.5 py-2 rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer border ${
                isFullMenuPaused
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700'
                  : 'bg-white hover:bg-amber-50 text-amber-900 border-amber-300'
              }`}
              title={isFullMenuPaused ? 'Resume live ordering' : 'Pause menu for kitchen prep'}
            >
              {isFullMenuPaused ? (
                <>
                  <PlayCircle className="w-4 h-4" />
                  <span>Resume Live Menu</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-4 h-4 text-amber-700" />
                  <span>Pause Full Menu</span>
                </>
              )}
            </button>

            {/* Discard Draft Changes */}
            {menuPublishStatus === 'draft_pending' && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await confirm({
                    title: 'Discard Draft Changes',
                    message: 'Discard all pending staging changes and reload live version?',
                    confirmLabel: 'Discard Draft',
                    tone: 'warning',
                  });
                  if (ok) {
                    discardDraftChanges();
                    toastInfo('Staging draft discarded.');
                  }
                }}
                className="px-3 py-2 bg-white hover:bg-parchment text-charcoal border border-gold/40 rounded-xl font-dm text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer"
                title="Revert draft changes to last published version"
              >
                <RotateCcw className="w-3.5 h-3.5 text-muted" />
                <span>Discard Draft</span>
              </button>
            )}

            {/* Publish Live Button */}
            <button
              type="button"
              disabled={menuPublishStatus === 'published' || isPublishingLive}
              onClick={async () => {
                if (!isStaffOrAdmin) {
                  toastError('Unauthorized: Spectator mode cannot publish live changes.');
                  return;
                }
                setIsPublishingLive(true);
                try {
                  await publishMenuLive();
                  toastSuccess('🚀 Pushed all menu updates and reordering live to diner QR menus!');
                } catch (err) {
                  toastError('Failed to publish changes live.');
                } finally {
                  setIsPublishingLive(false);
                }
              }}
              className={`px-4 py-2 rounded-xl font-dm text-xs font-bold transition-all shadow-sm flex items-center gap-2 cursor-pointer ${
                menuPublishStatus === 'draft_pending'
                  ? 'bg-gradient-to-r from-saffron to-amber-600 hover:from-saffron-dark hover:to-amber-700 text-white ring-2 ring-saffron/30 active:scale-98'
                  : 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isPublishingLive ? 'Publishing...' : 'Publish Changes Live'}</span>
            </button>
          </div>
        </div>

        {/* Inline Pause Reason Editor if Paused or Configuring */}
        {isFullMenuPaused && (
          <div className="mt-3 pt-3 border-t border-amber-500/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <span className="text-[11px] font-dm font-bold text-amber-950 shrink-0">
              Notice banner on diner QR:
            </span>
            <input
              type="text"
              value={pauseReasonInput || pauseReason}
              onChange={(e) => setPauseReasonInput(e.target.value)}
              placeholder="e.g., Kitchen closed for afternoon preparation · Reopening at 7:00 PM"
              className="flex-1 bg-white border border-amber-400/80 rounded-xl px-3 py-1.5 text-xs font-dm text-charcoal focus:outline-none focus:border-amber-600"
            />
            <button
              type="button"
              onClick={() => {
                if (pauseReasonInput.trim()) {
                  toggleFullMenuPause(true, pauseReasonInput.trim());
                  toastSuccess('Updated diner menu pause message!');
                }
              }}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-dm font-bold cursor-pointer shrink-0"
            >
              Update Notice
            </button>
          </div>
        )}
      </div>

      {/* 1. Kitchen Inventory Thresholds & Depletion Warning Module */}
      <KitchenInventoryThresholds />

      {/* 2. Category Hierarchy Manager Header Bar with Real-Time Category Availability Toggles */}
      <div className="bg-white border border-gold/40 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-saffron text-white text-[10px] font-dm font-bold uppercase tracking-wider">
                Menu Taxonomy (P0)
              </span>
              <span className="text-xs font-dm text-muted">
                {categories.length} Categories Configured
              </span>
            </div>
            <h3 className="font-yatra text-lg text-charcoal mt-1 flex items-center gap-2">
              <Filter className="w-4 h-4 text-forest" />
              <span>Category & Subcategory Hierarchy Builder</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Add or restructure custom categories and subcategories for <strong>{activeTenant?.name || 'Current Restaurant'}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
            {activeTenant?.featureEntitlements?.printDailyThaliSheet === true && (
              <button
                type="button"
                onClick={() => setIsThaliPrintOpen(true)}
                className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300/80 rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer active:scale-95"
                title="Generate physical printed daily Thali menu sheet"
              >
                <Printer className="w-4 h-4 text-emerald-700" />
                <span>Print Daily Thali Sheet</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCategoryManager(!showCategoryManager)}
              className={`px-4 py-2.5 rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer ${
                showCategoryManager
                  ? 'bg-charcoal text-white'
                  : 'bg-forest hover:bg-forest-dark text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>{showCategoryManager ? 'Close Hierarchy Manager' : 'Manage Categories & Subcategories'}</span>
            </button>
          </div>
        </div>

        {/* Real-time Category Availability Toggles (Available / Sold Out in Firestore) */}
        <div className="pt-3 border-t border-gold/20 flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-[11px] font-dm font-bold text-charcoal/80 uppercase tracking-wider shrink-0 flex items-center gap-1">
            <span>Category Live Status:</span>
          </span>
          <div className="flex items-center gap-2 flex-wrap">
            {categories.map((cat) => {
              const isCatAvailable = cat.isAvailable !== false;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={async () => {
                    if (!isStaffOrAdmin) {
                      toastError('Unauthorized: Spectator mode cannot modify category availability. Please sign in as staff.');
                      return;
                    }
                    await toggleCategoryAvailability(cat.id);
                    if (isCatAvailable) {
                      toastInfo(`Category "${cat.name}" marked as Sold Out (86).`);
                    } else {
                      toastSuccess(`Category "${cat.name}" marked as Available!`);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-dm font-bold transition-all cursor-pointer shadow-2xs border ${
                    isCatAvailable
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                      : 'bg-rose-50 text-rose-800 border-rose-400 hover:bg-rose-100'
                  }`}
                  title={`Click to mark "${cat.name}" as ${isCatAvailable ? 'Sold Out' : 'Available'}`}
                >
                  <span className={`w-2 h-2 rounded-full ${isCatAvailable ? 'bg-emerald-500' : 'bg-rose-600 animate-ping'}`} />
                  <span>{cat.name}:</span>
                  <span className={`uppercase text-[10px] ${isCatAvailable ? 'text-emerald-700' : 'text-rose-700 font-extrabold'}`}>
                    {isCatAvailable ? 'Available ✓' : 'Sold Out ✕'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Hierarchy Drawer */}
      {showCategoryManager && (
        <CategoryHierarchyDrawer
          categories={categories}
          isStaffOrAdmin={isStaffOrAdmin}
          newCatName={newCatName}
          newCatDesc={newCatDesc}
          newSubcatInput={newSubcatInput}
          onNewCatNameChange={setNewCatName}
          onNewCatDescChange={setNewCatDesc}
          onNewSubcatInputChange={setNewSubcatInput}
          onAddCategory={addCategory}
          onMoveCategoryOrder={moveCategoryOrder}
          onToggleCategoryAvailability={toggleCategoryAvailability}
          onDeleteCategory={deleteCategory}
          onAddSubcategory={addSubcategory}
          onRemoveSubcategory={removeSubcategory}
          confirm={confirm}
          toastError={toastError}
          toastInfo={toastInfo}
          toastSuccess={toastSuccess}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT PANEL: ADD / EDIT DISH FORM */}
        <div className="lg:col-span-6 bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md">
          <div className="flex items-center justify-between pb-6 border-b border-gold/20 mb-6">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-saffron/15 text-saffron-dark rounded-2xl border border-saffron/20">
                {editingDishId ? <Edit3 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-xl font-yatra text-forest-dark">
                  {editingDishId ? `Edit Dish: ${dishName}` : 'Add New Dish'}
                </h3>
                <p className="text-xs font-dm text-muted">Complete details to update live catalog</p>
              </div>
            </div>
            {editingDishId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-dm font-bold text-crimson bg-crimson/10 px-3 py-1.5 rounded-full hover:bg-crimson/20 transition-all cursor-pointer flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel Edit
              </button>
            )}
          </div>

        {formFeedback && (
          <div className="mb-6 p-4 bg-forest/10 border border-forest/30 text-forest-dark rounded-2xl text-sm font-dm font-bold flex items-center gap-2">
            <Check className="w-5 h-5 text-forest" />
            {formFeedback}
          </div>
        )}

        <form onSubmit={handleSaveOrAdd} className="space-y-6">
          {/* Row 1: Name and Region */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-1.5">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="e.g., Saffron Rabdi Malpua"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white transition-all"
              />
            </div>
            <div>
              <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-1.5">
                Regional Heritage *
              </label>
              <select
                value={dishRegion}
                onChange={(e) => setDishRegion(e.target.value)}
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white transition-all cursor-pointer"
              >
                {availableRegions.map((reg) => (
                  <option key={reg} value={reg}>{reg}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 1B: Subcategory & Hierarchy Placement */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-1.5">
                Hierarchical Subcategory *
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={dishSubcategory}
                  onChange={(e) => setDishSubcategory(e.target.value)}
                  placeholder="e.g. Royal Thalis, Rajasthani Special"
                  className="flex-1 bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
                <select
                  onChange={(e) => {
                    if (e.target.value) setDishSubcategory(e.target.value);
                  }}
                  value=""
                  className="w-32 bg-white border border-gold/40 rounded-xl px-2 py-2 text-xs font-dm text-muted cursor-pointer"
                >
                  <option value="" disabled>Presets...</option>
                  {subcategoryPresets.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-1.5">
                Spice Meter
              </label>
              <select
                value={dishSpiceLevel}
                onChange={(e) => setDishSpiceLevel(e.target.value as any)}
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm font-bold focus:outline-none focus:border-saffron cursor-pointer"
              >
                <option value="Mild">🌿 Mild Sattvic</option>
                <option value="Medium">🌶️ Medium Spiced</option>
                <option value="Spicy">🔥 Rich & Spicy</option>
              </select>
            </div>
          </div>

          {/* Row 1B-2: Automated Meal Shift Scheduling (Time-of-Day) */}
          <div className="bg-amber-50/40 border border-amber-200/60 rounded-2xl p-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <label className="block text-xs font-dm font-bold text-amber-950 uppercase tracking-wider">
                  Automated Meal Shift Scheduling (Time-of-Day)
                </label>
                <p className="text-[11px] font-dm text-amber-900/70">
                  Assign this dish to an automated service window or keep it available all day.
                </p>
              </div>
              <select
                value={dishMealShift}
                onChange={(e) => setDishMealShift(e.target.value as any)}
                className="bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs font-dm font-bold text-amber-950 focus:outline-none focus:ring-2 focus:ring-saffron cursor-pointer sm:w-64"
              >
                <option value="all">🌟 All Day (07:00 - 23:30)</option>
                <option value="breakfast">🌅 Morning Breakfast (07:00 - 11:30)</option>
                <option value="lunch">☀️ Midday Lunch (12:00 - 16:00)</option>
                <option value="snacks">☕ Evening Chai & Snacks (16:00 - 19:00)</option>
                <option value="dinner">🌙 Sattvic Dinner (19:00 - 23:30)</option>
              </select>
            </div>
          </div>

          {/* Row 1C: Kitchen Stock & Customer Visibility Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 bg-parchment-light/80 border border-gold/40 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">Live Stock:</span>
                <span className="text-[11px] font-dm text-muted">
                  {dishIsAvailable ? 'In Stock (Guests can order)' : 'Sold Out (86 flagged)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDishIsAvailable(!dishIsAvailable)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  dishIsAvailable
                    ? 'bg-forest text-white shadow-xs'
                    : 'bg-red-700 text-white shadow-xs'
                }`}
              >
                {dishIsAvailable ? 'In Stock ✓' : 'Sold Out ✕'}
              </button>
            </div>

            <div className="p-3 bg-parchment-light/80 border border-gold/40 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">Customer Menu Visibility:</span>
                <span className="text-[11px] font-dm text-muted">
                  {dishIsActive ? 'Active (Visible on QR menu)' : 'Inactive (Hidden from customers)'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDishIsActive(!dishIsActive)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  dishIsActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-amber-700 text-white shadow-xs'
                }`}
              >
                {dishIsActive ? 'Active ✓' : 'Inactive (Hidden)'}
              </button>
            </div>
          </div>

          {/* Row 2: Price and Description */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-1.5">
                Price (₹) *
              </label>
              <input
                type="number"
                required
                value={dishPrice}
                onChange={(e) => setDishPrice(e.target.value)}
                placeholder="120"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white transition-all"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-1.5">
                Sattvic Description
              </label>
              <textarea
                rows={2}
                value={dishDescription}
                onChange={(e) => setDishDescription(e.target.value)}
                placeholder="Describe textures, spices, and cooking method..."
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white transition-all resize-none"
              />
            </div>
          </div>

          {/* Row 3: Dish Photos / Image URLs */}
          <div className="bg-parchment/40 border border-gold/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-saffron" /> Dish Photos / Image URLs
              </label>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4 bg-white border border-gold/20 rounded-xl p-3">
              {dishImage ? (
                <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-gold/30">
                  <OptimizedImage
                    src={dishImage}
                    alt="Dish preview"
                    targetWidth={160}
                    targetHeight={160}
                    fallbackSrc={BRAND_ASSETS.thaliHero}
                    fallbackLabel="Dish preview"
                    sizes="80px"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-forest text-white text-[8px] font-bold text-center py-0.5 uppercase">Primary</span>
                </div>
              ) : (
                <div className="w-20 h-20 bg-parchment-light rounded-xl border border-dashed border-gold/60 flex items-center justify-center shrink-0 text-muted">
                  <ImageIcon className="w-7 h-7" />
                </div>
              )}

              <div className="flex-1 w-full space-y-2">
                <input
                  type="text"
                  value={dishImage}
                  onChange={(e) => setDishImage(e.target.value)}
                  placeholder="Paste image URL or click below to upload"
                  className="w-full bg-parchment-light/60 border border-gold/30 rounded-lg px-3 py-1.5 text-xs font-mono focus:outline-none focus:border-saffron"
                />
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-gold/20 hover:bg-gold/30 text-charcoal text-[11px] font-dm font-bold rounded-lg border border-gold/40 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3 text-saffron" /> UPLOAD PHOTO FILE
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGalleryPicker(!showGalleryPicker)}
                    className="px-3 py-1.5 bg-saffron/15 hover:bg-saffron/25 text-saffron-dark text-[11px] font-dm font-bold rounded-lg border border-saffron/30 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Grid className="w-3.5 h-3.5 text-saffron" /> {showGalleryPicker ? 'HIDE GALLERY' : '✨ PICK FROM SATTVIC GALLERY (25 PHOTOS)'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {dishImage && (
                    <button
                      type="button"
                      onClick={() => setDishImage('')}
                      className="p-1.5 text-crimson hover:bg-crimson/10 rounded-lg transition-all cursor-pointer"
                      title="Clear image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Expandable Gallery Picker */}
            <AnimatePresence>
              {showGalleryPicker && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-white border border-gold/40 rounded-xl p-3 overflow-hidden space-y-2 shadow-inner"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-dm font-bold text-forest-dark">Click any photo below to set as dish image:</span>
                    <button type="button" onClick={() => setShowGalleryPicker(false)} className="text-[10px] text-muted hover:text-charcoal font-bold">Close ×</button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-h-60 overflow-y-auto p-1">
                    {presetAuthenticImages.map((preset, idx) => (
                      <div
                        key={idx}
                        className="group relative rounded-lg overflow-hidden border border-gold/30 hover:border-saffron aspect-video transition-all hover:scale-102 flex flex-col justify-end"
                      >
                        <OptimizedImage
                          src={preset.url}
                          alt={preset.label}
                          targetWidth={240}
                          targetHeight={135}
                          fallbackSrc={BRAND_ASSETS.thaliHero}
                          fallbackLabel={preset.label}
                          sizes="160px"
                          containerClassName="absolute inset-0"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-1.5 z-10">
                          <span className="text-[9px] font-dm font-bold text-white leading-tight line-clamp-1">{preset.label}</span>
                          <span className="text-[8px] font-mono text-gold pb-1">{preset.region}</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setDishImage(preset.url);
                                setShowGalleryPicker(false);
                              }}
                              className="px-1.5 py-0.5 bg-saffron text-white text-[8px] font-bold rounded cursor-pointer hover:bg-saffron-dark"
                            >
                              Primary
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDishImagesList(prev => [preset.url, ...prev]);
                              }}
                              className="px-1.5 py-0.5 bg-gold/90 text-charcoal text-[8px] font-bold rounded cursor-pointer hover:bg-gold"
                            >
                              + Gallery
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <p className="text-[10px] font-dm italic text-muted">
              First image or the selected primary photo will serve as the principal thali artwork on the catalog card.
            </p>
          </div>

          {/* Row 3B: Unlimited Multi-Image Showcase Gallery */}
          <div className="bg-parchment/40 border border-gold/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                <Grid className="w-3.5 h-3.5 text-saffron" /> Showcase Gallery Photos ({dishImagesList.length} Photos Added - Unlimited)
              </label>
              <span className="text-[10px] font-dm text-forest font-bold">Add any number of photos</span>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Enter additional photo URL to showcase in carousel..."
                className="flex-1 bg-white border border-gold/30 rounded-lg px-3 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  if (newGalleryUrl.trim()) {
                    setDishImagesList(prev => [newGalleryUrl.trim(), ...prev]);
                    setNewGalleryUrl('');
                  }
                }}
                className="px-3 py-1.5 bg-saffron text-white rounded-lg text-xs font-dm font-bold hover:bg-saffron-dark transition-all cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add URL
              </button>
              <button
                type="button"
                onClick={() => galleryFileInputRef.current?.click()}
                className="px-3 py-1.5 bg-gold/20 hover:bg-gold/30 text-charcoal rounded-lg text-xs font-dm font-bold border border-gold/40 transition-all cursor-pointer flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5 text-saffron" /> Upload File
              </button>
              <input
                ref={galleryFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleGalleryFileUpload}
                className="hidden"
              />
            </div>

            {dishImagesList.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 max-h-52 overflow-y-auto p-1">
                {dishImagesList.map((imgUrl, idx) => (
                  <div key={idx} className="relative group rounded-xl overflow-hidden border border-gold/40 aspect-video bg-charcoal">
                    <OptimizedImage
                      src={imgUrl}
                      alt=""
                      targetWidth={240}
                      targetHeight={135}
                      fallbackSrc={BRAND_ASSETS.thaliHero}
                      sizes="160px"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-1">
                      <button
                        type="button"
                        onClick={() => setDishImage(imgUrl)}
                        className="px-2 py-1 bg-saffron text-white text-[9px] font-bold rounded shadow cursor-pointer hover:bg-saffron-dark"
                      >
                        Set Primary
                      </button>
                      <button
                        type="button"
                        onClick={() => setDishImagesList(prev => prev.filter((_, i) => i !== idx))}
                        className="p-1 bg-crimson text-white rounded shadow cursor-pointer hover:bg-crimson/80"
                        title="Remove photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted font-dm italic py-2">
                No extra gallery photos added yet. Add photo URLs or upload files to showcase unlimited angles and details.
              </p>
            )}
          </div>

          {/* Row 4: Meal Categories */}
          <div>
            <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-2">
              Meal Categories
            </label>
            <div className="flex flex-wrap gap-2">
              {categoryOptions.map((cat) => {
                const active = dishCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-dm font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-forest text-white border-forest shadow-xs'
                        : 'bg-parchment-light text-charcoal/80 border-gold/30 hover:border-gold'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 5: Sattvic Certification Tags */}
          <div>
            <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/70 mb-2">
              Sattvic Certification Tags
            </label>
            <div className="flex flex-wrap gap-2">
              {tagOptions.map((tag) => {
                const active = dishTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-dm font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-saffron text-white border-saffron shadow-xs'
                        : 'bg-parchment-light text-charcoal/80 border-gold/30 hover:border-gold'
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 6: Accompaniments & Portion Components */}
          <div className="bg-parchment/40 border border-gold/30 rounded-2xl p-4 space-y-3">
            <label className="block text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/80">
              Accompaniments & Portion Components
            </label>

            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {components.map((comp, idx) => (
                <div key={idx} className="flex items-center justify-between bg-white border border-gold/20 rounded-xl px-3 py-2 text-xs font-dm">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-charcoal">{comp.name}</span>
                    <span className="text-muted">({comp.quantity})</span>
                    {comp.adjustable && (
                      <div className="flex items-center gap-1 bg-saffron/15 px-2 py-0.5 rounded-md border border-saffron/30">
                        <span className="text-[10px] font-bold text-saffron-dark">Add-on +₹</span>
                        <input
                          type="number"
                          value={comp.extraPrice || 30}
                          onChange={(e) => updateComponentPrice(idx, e.target.value)}
                          className="w-12 bg-white border border-gold/40 rounded px-1 py-0.5 text-[10px] font-mono font-bold text-saffron-dark focus:outline-none focus:border-saffron"
                        />
                      </div>
                    )}
                  </div>
                  {components.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeComponentItem(idx)}
                      className="text-crimson/70 hover:text-crimson p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <input
                type="text"
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                placeholder="e.g. Kesar rabdi dip"
                className="bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm"
              />
              <input
                type="text"
                value={newCompQty}
                onChange={(e) => setNewCompQty(e.target.value)}
                placeholder="e.g. 2 bowls / 50g"
                className="bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm"
              />
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                <label className="flex items-center gap-1 text-[11px] font-dm font-bold text-charcoal/80 select-none cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={newCompAddon}
                    onChange={(e) => setNewCompAddon(e.target.checked)}
                    className="rounded text-saffron focus:ring-saffron"
                  />
                  Add-on
                </label>
                {newCompAddon && (
                  <div className="flex items-center gap-0.5 shrink-0">
                    <span className="text-xs font-bold text-charcoal">₹</span>
                    <input
                      type="number"
                      value={newCompExtraPrice}
                      onChange={(e) => setNewCompExtraPrice(e.target.value)}
                      placeholder="30"
                      className="w-14 bg-white border border-gold/40 rounded-lg px-1.5 py-1 text-xs font-mono"
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={addComponentItem}
                  className="ml-auto px-3 py-1.5 bg-white hover:bg-parchment border border-gold rounded-lg text-xs font-dm font-bold text-saffron transition-all cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3 h-3" /> Add
                </button>
              </div>
            </div>
          </div>

          {/* Row 6b: Portion Sizes & Variants Editor (P1 / Priority 3) */}
          <div className="bg-purple-50/40 border border-purple-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-dm font-extrabold uppercase tracking-wider text-purple-900 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-purple-700" /> Portion Sizes & Variants (e.g., Half / Full / Deluxe)
              </label>
              <span className="text-[10px] font-dm text-purple-700 font-bold bg-purple-100 px-2 py-0.5 rounded-full">
                {dishVariants.length} Active Sizes
              </span>
            </div>
            <p className="text-xs font-dm text-muted">
              Enable diners to choose from distinct portion tiers. If configured, these override the standard single dish price.
            </p>

            {dishVariants.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {dishVariants.map((v) => (
                  <div key={v.id} className="flex items-center justify-between bg-white border border-purple-200 rounded-xl px-3 py-2 text-xs font-dm">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-charcoal">{v.name}</span>
                        <span className="text-purple-700 font-mono font-bold bg-purple-100 px-2 py-0.5 rounded">
                          ₹{v.price}
                        </span>
                      </div>
                      {v.description && (
                        <p className="text-[11px] text-muted mt-0.5">{v.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDishVariants(prev => prev.filter(item => item.id !== v.id))}
                      className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                      title="Remove variant"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add Variant Form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-purple-200/60">
              <input
                type="text"
                value={newVariantName}
                onChange={(e) => setNewVariantName(e.target.value)}
                placeholder="Variant Name (e.g., Half, Full, 500ml)"
                className="bg-white border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs font-dm"
              />
              <input
                type="number"
                value={newVariantPrice}
                onChange={(e) => setNewVariantPrice(e.target.value)}
                placeholder="Price (₹)"
                className="bg-white border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs font-dm font-mono"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newVariantDesc}
                  onChange={(e) => setNewVariantDesc(e.target.value)}
                  placeholder="Notes (e.g., Serves 1-2)"
                  className="flex-1 bg-white border border-purple-200 rounded-lg px-2.5 py-1.5 text-xs font-dm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newVariantName.trim() || !newVariantPrice) {
                      toastWarning('Please enter a variant name and price.');
                      return;
                    }
                    const newVar: DishVariant = {
                      id: `var-${Date.now()}`,
                      name: newVariantName.trim(),
                      price: parseFloat(newVariantPrice) || 100,
                      description: newVariantDesc.trim() || undefined
                    };
                    setDishVariants(prev => [...prev, newVar]);
                    setNewVariantName('');
                    setNewVariantPrice('');
                    setNewVariantDesc('');
                  }}
                  className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3 h-3" /> Add Size
                </button>
              </div>
            </div>
          </div>

          {/* Row 6c: Optional Add-ons & Extras Editor (P1 / Priority 3) */}
          <div className="bg-amber-50/50 border border-amber-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-dm font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-amber-700" /> Optional Add-ons & Extras (e.g., Extra Ghee, Papad)
              </label>
              <span className="text-[10px] font-dm text-amber-800 font-bold bg-amber-100 px-2 py-0.5 rounded-full">
                {dishAddons.length} Extras Configured
              </span>
            </div>
            <p className="text-xs font-dm text-muted">
              Add optional items that diners can attach to this dish with custom add-on charges.
            </p>

            {dishAddons.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {dishAddons.map((addon) => (
                  <div key={addon.id} className="flex items-center justify-between bg-white border border-amber-200 rounded-xl px-3 py-2 text-xs font-dm">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-charcoal">{addon.name}</span>
                      <span className="text-amber-800 font-mono font-bold bg-amber-100 px-2 py-0.5 rounded">
                        +₹{addon.price}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDishAddons(prev => prev.map(a => a.id === addon.id ? { ...a, isAvailable: a.isAvailable === false ? true : false } : a));
                        }}
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer border ${
                          addon.isAvailable !== false
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-rose-50 text-rose-700 border-rose-300'
                        }`}
                      >
                        {addon.isAvailable !== false ? 'In Stock' : '86 / Out of Stock'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDishAddons(prev => prev.filter(item => item.id !== addon.id))}
                      className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                      title="Remove add-on"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Add Addon Form */}
            <div className="flex items-center gap-2 pt-1 border-t border-amber-200/60 flex-wrap sm:flex-nowrap">
              <input
                type="text"
                value={newAddonName}
                onChange={(e) => setNewAddonName(e.target.value)}
                placeholder="Add-on Name (e.g., Extra Pure Ghee, Roasted Papad)"
                className="flex-1 bg-white border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs font-dm"
              />
              <div className="flex items-center gap-1 shrink-0">
                <span className="text-xs font-bold text-charcoal">+₹</span>
                <input
                  type="number"
                  value={newAddonPrice}
                  onChange={(e) => setNewAddonPrice(e.target.value)}
                  placeholder="30"
                  className="w-16 bg-white border border-amber-200 rounded-lg px-2 py-1.5 text-xs font-mono"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newAddonName.trim() || !newAddonPrice) {
                    toastWarning('Please enter an add-on name and price.');
                    return;
                  }
                  const newExtra: DishAddon = {
                    id: `addon-${Date.now()}`,
                    name: newAddonName.trim(),
                    price: parseFloat(newAddonPrice) || 25,
                    isAvailable: true
                  };
                  setDishAddons(prev => [...prev, newExtra]);
                  setNewAddonName('');
                  setNewAddonPrice('');
                }}
                className="px-3 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3 h-3" /> Add Extra
              </button>
            </div>
          </div>

          {/* Row 7: Vedic Nutrition & Benefits Config */}
          <div className="bg-parchment/40 border border-gold/30 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-dm font-extrabold uppercase tracking-wider text-charcoal/80 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-saffron" /> Vedic Nutrition & Benefits Config
              </label>
              <label className="flex items-center gap-1.5 text-xs font-dm font-bold text-forest cursor-pointer">
                <input
                  type="checkbox"
                  checked={showVedicConfig}
                  onChange={(e) => setShowVedicConfig(e.target.checked)}
                  className="rounded text-forest focus:ring-forest"
                />
                SHOW ON CARD
              </label>
            </div>

            {showVedicConfig && (
              <div className="space-y-3 pt-1">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <span className="block text-[9px] font-dm font-bold uppercase text-muted">Calories</span>
                    <input type="text" value={calories} onChange={(e) => setCalories(e.target.value)} className="w-full bg-white border border-gold/30 rounded-lg px-2 py-1 text-xs font-mono" />
                  </div>
                  <div>
                    <span className="block text-[9px] font-dm font-bold uppercase text-muted">Protein</span>
                    <input type="text" value={protein} onChange={(e) => setProtein(e.target.value)} className="w-full bg-white border border-gold/30 rounded-lg px-2 py-1 text-xs font-mono" />
                  </div>
                  <div>
                    <span className="block text-[9px] font-dm font-bold uppercase text-muted">Carbs</span>
                    <input type="text" value={carbs} onChange={(e) => setCarbs(e.target.value)} className="w-full bg-white border border-gold/30 rounded-lg px-2 py-1 text-xs font-mono" />
                  </div>
                  <div>
                    <span className="block text-[9px] font-dm font-bold uppercase text-muted">Fat</span>
                    <input type="text" value={fat} onChange={(e) => setFat(e.target.value)} className="w-full bg-white border border-gold/30 rounded-lg px-2 py-1 text-xs font-mono" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span className="block text-[9px] font-dm font-bold uppercase text-muted">Prana Level</span>
                    <select value={pranaLevel} onChange={(e) => setPranaLevel(e.target.value)} className="w-full bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm">
                      <option value="Harmonious">Harmonious</option>
                      <option value="High Vibrational">High Vibrational</option>
                      <option value="Gentle Balancing">Gentle Balancing</option>
                    </select>
                  </div>
                  <div>
                    <span className="block text-[9px] font-dm font-bold uppercase text-muted">Dosha Impact</span>
                    <select value={doshaImpact} onChange={(e) => setDoshaImpact(e.target.value)} className="w-full bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm">
                      <option value="Balances all three doshas (Tridoshic)">Balances all three doshas (Tridoshic)</option>
                      <option value="Pacifies Vata & Pitta">Pacifies Vata & Pitta</option>
                      <option value="Soothes Kapha">Soothes Kapha</option>
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-[9px] font-dm font-bold uppercase text-muted mb-1">Sattvic Benefits (One per line)</span>
                  <textarea
                    rows={2}
                    value={sattvicBenefits}
                    onChange={(e) => setSattvicBenefits(e.target.value)}
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm resize-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full py-3.5 bg-saffron hover:bg-saffron-dark text-white rounded-2xl font-yatra font-bold text-base shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {editingDishId ? <Edit3 className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            {editingDishId ? 'Save Changes to Dish' : 'Upload & List New Dish'}
          </button>
        </form>
      </div>

      {/* RIGHT PANEL: ACTIVE MENU CATALOG */}
      <div className="lg:col-span-6 bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md flex flex-col h-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-center gap-2">
            <Utensils className="w-5 h-5 text-saffron" />
            <h3 className="text-xl font-yatra text-forest-dark">
              Active Menu Catalog <span className="text-saffron">({filteredDishes.length})</span>
            </h3>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Direct Firestore Sync / Fetch Button */}
            <button
              type="button"
              onClick={handleFetchFromFirestore}
              disabled={isFetchingFromFirestore}
              className="px-3 py-1.5 bg-forest-dark hover:bg-forest text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer border border-gold/40 disabled:opacity-50"
              title="Fetch current menu items directly from live Firestore database"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-gold ${isFetchingFromFirestore ? 'animate-spin' : ''}`} />
              <span>{isFetchingFromFirestore ? 'Fetching...' : 'Fetch from Firestore'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQRModalOpen(true)}
              className="px-3 py-1.5 bg-saffron text-white rounded-xl text-xs font-dm font-bold hover:bg-saffron-dark transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" /> 🖨️ QR Standees
            </button>

            {/* Bulk CSV Import/Export Button */}
            <button
              type="button"
              onClick={() => setIsBulkImportOpen(true)}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Bulk import or export dishes using standardized CSV files"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Bulk CSV</span>
            </button>

            {/* Audit Log / Change History Button */}
            <button
              type="button"
              onClick={() => setIsAuditLogOpen(true)}
              className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="View timestamped audit logs of all price, availability, and menu edits"
            >
              <History className="w-3.5 h-3.5 text-gold-light" />
              <span>Audit History</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBatchAssignModal(!showBatchAssignModal)}
              className="px-3 py-1.5 bg-forest text-white rounded-xl text-xs font-dm font-bold hover:bg-forest-dark transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-saffron" /> {showBatchAssignModal ? 'Hide Photos' : '🖼️ Assign Photos (25)'}
            </button>

            <div className="relative">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search thalis..."
                className="pl-9 pr-3 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm focus:outline-none focus:border-saffron w-28 sm:w-32"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm font-bold focus:outline-none focus:border-saffron cursor-pointer"
            >
              <option value="all">All Category</option>
              {categoryOptions.map(c => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>

            <select
              value={subcategoryFilter}
              onChange={(e) => setSubcategoryFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-parchment-light border border-gold/40 rounded-xl text-xs font-dm font-bold focus:outline-none focus:border-saffron cursor-pointer"
            >
              <option value="all">All Subcategories</option>
              {subcategoryPresets.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>
        </div>

        {/* ONE-CLICK AUTHENTIC PHOTO LIBRARY BATCH ASSIGNER */}
        <AnimatePresence>
          {showBatchAssignModal && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-parchment-light/80 border-2 border-saffron/40 rounded-2xl p-4 space-y-3 shadow-md"
            >
              <div className="flex items-center justify-between border-b border-gold/30 pb-2">
                <div>
                  <h4 className="font-yatra text-base text-forest-dark flex items-center gap-1.5">
                    🖼️ Authentic Indian Food Photo Library
                  </h4>
                  <p className="text-[11px] font-dm text-muted">
                    Pick any high-resolution photo below and assign it instantly to any dish in your menu:
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowBatchAssignModal(false)}
                  className="px-2.5 py-1 bg-white border border-gold/40 text-charcoal rounded-lg text-xs font-bold hover:bg-parchment cursor-pointer"
                >
                  Close ×
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
                {presetAuthenticImages.map((preset, idx) => (
                  <div key={idx} className="flex gap-2.5 bg-white p-2 rounded-xl border border-gold/30 items-center shadow-2xs">
                    <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-gold/40">
                      <OptimizedImage
                        src={preset.url}
                        alt={preset.label}
                        targetWidth={128}
                        targetHeight={128}
                        fallbackSrc={BRAND_ASSETS.thaliHero}
                        fallbackLabel={preset.label}
                        sizes="64px"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-dm font-bold text-forest-dark truncate block">{preset.label}</span>
                      </div>
                      <select
                        onChange={(e) => {
                          const targetDishId = e.target.value;
                          if (targetDishId) {
                            const targetDish = dishes.find(d => d.id === targetDishId);
                            if (targetDish) {
                              updateDish(targetDishId, { image: preset.url });
                              toastSuccess(`Assigned "${preset.label}" photo to "${targetDish.name}".`);
                            }
                            e.target.value = '';
                          }
                        }}
                        defaultValue=""
                        className="w-full bg-parchment-light border border-saffron/40 text-saffron-dark font-dm font-bold text-[11px] rounded-lg px-2 py-1 focus:outline-none focus:border-forest cursor-pointer"
                      >
                        <option value="" disabled>⚡ Assign to Dish...</option>
                        {dishes.map(d => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.region})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scrollable Dish Catalog List */}
        <div className="space-y-4 max-h-[720px] overflow-y-auto pr-1">
          <AnimatePresence>
            {filteredDishes.map((dish) => (
              <motion.div
                key={dish.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`p-4 rounded-2xl border transition-all flex items-start gap-4 ${
                  editingDishId === dish.id
                    ? 'bg-saffron/10 border-saffron shadow-md ring-2 ring-saffron/20'
                    : dish.isAvailable === false
                    ? 'bg-red-50/60 border-red-200 opacity-90'
                    : 'bg-parchment-light/50 border-gold/30 hover:border-gold hover:bg-white'
                }`}
              >
                {/* Dish Reorder Up/Down buttons */}
                <div className="flex sm:flex-col items-center justify-center bg-white border border-gold/40 rounded-lg p-0.5 shadow-2xs shrink-0">
                  <button
                    type="button"
                    onClick={() => moveDishOrder(dish.id, 'up')}
                    disabled={dishes.indexOf(dish) === 0}
                    className="p-1 rounded hover:bg-gold/20 text-charcoal/70 disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer"
                    title="Move dish up in customer menu"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveDishOrder(dish.id, 'down')}
                    disabled={dishes.indexOf(dish) === dishes.length - 1}
                    className="p-1 rounded hover:bg-gold/20 text-charcoal/70 disabled:opacity-20 disabled:cursor-not-allowed cursor-pointer"
                    title="Move dish down in customer menu"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Thumbnail */}
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shrink-0 border border-gold/40 bg-parchment relative">
                  <OptimizedImage
                    src={dish.image || BRAND_ASSETS.thaliHero}
                    alt={dish.name}
                    targetWidth={160}
                    targetHeight={160}
                    fallbackSrc={BRAND_ASSETS.thaliHero}
                    fallbackLabel={dish.name}
                    sizes="80px"
                    className={dish.isAvailable === false || dish.isActive === false ? 'grayscale' : ''}
                  />
                  <span className="absolute bottom-1 right-1 bg-black/60 text-gold text-[8px] font-mono px-1.5 py-0.5 rounded backdrop-blur-xs">
                    {dish.variants && dish.variants.length > 0
                      ? `From ₹${Math.min(...dish.variants.map(v => v.price), dish.price)}`
                      : `₹${dish.price}`}
                  </span>
                  {dish.isActive === false ? (
                    <span className="absolute top-1 left-1 bg-amber-600 text-white text-[8px] font-bold px-1 py-0.5 rounded shadow-xs">
                      HIDDEN
                    </span>
                  ) : dish.isAvailable === false ? (
                    <span className="absolute top-1 left-1 bg-red-600 text-white text-[8px] font-bold px-1 py-0.5 rounded shadow-xs">
                      SOLD OUT
                    </span>
                  ) : null}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-yatra text-base text-forest-dark truncate">{dish.name}</h4>
                    <span className="bg-gold/20 text-charcoal/80 text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-gold/30">
                      {dish.region}
                    </span>
                    {dish.isActive === false && (
                      <span className="bg-amber-100 text-amber-900 text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-amber-300 flex items-center gap-1">
                        <EyeOff className="w-2.5 h-2.5 text-amber-700" /> Hidden from Customers
                      </span>
                    )}
                    {dish.variants && dish.variants.length > 0 && (
                      <span className="bg-purple-100 text-purple-900 text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-purple-300">
                        ⚡ {dish.variants.length} Sizes
                      </span>
                    )}
                    {dish.addons && dish.addons.length > 0 && (
                      <span className="bg-amber-100 text-amber-900 text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-amber-300">
                        + {dish.addons.length} Add-ons
                      </span>
                    )}
                    {dish.subcategory && (
                      <span className="bg-forest/10 text-forest text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-forest/20">
                        {dish.subcategory}
                      </span>
                    )}
                    {dish.spiceLevel && (
                      <span className="bg-saffron/10 text-saffron-dark text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-saffron/20">
                        {dish.spiceLevel.toLowerCase() === 'mild' ? '🌿 Mild' : dish.spiceLevel.toLowerCase() === 'spicy' ? '🔥 Spicy' : '🌶️ Medium'}
                      </span>
                    )}
                    {dish.stockCount !== undefined && dish.stockCount <= (dish.lowStockThreshold || 5) && (
                      <span className="bg-rose-100 text-rose-900 text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-rose-300 flex items-center gap-1 animate-pulse">
                        <AlertCircle className="w-2.5 h-2.5 text-rose-700" /> Kitchen Alert: Low Stock ({dish.stockCount} left)
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-dm text-charcoal/70 line-clamp-1 mt-1">
                    {dish.description}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                    {(Array.isArray(dish.category) ? dish.category : []).map((cat, i) => (
                      <span key={i} className="text-[9px] font-mono uppercase tracking-wider bg-white border border-gold/30 text-muted px-2 py-0.5 rounded">
                        {cat}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Actions: Active/Inactive, Availability Stock, Quick Edit, Full Edit, Delete */}
                <div className="flex flex-col sm:flex-row items-center gap-1.5 shrink-0 flex-wrap justify-end">
                  {/* Kitchen Portion Counter & Low-Stock Stepper */}
                  <div className="flex items-center gap-1 bg-white border border-gold/40 rounded-xl px-2 py-1 text-xs font-dm shadow-2xs" title="Remaining portions before kitchen stock warning">
                    <span className="text-[10px] text-muted font-bold">Portions:</span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!isStaffOrAdmin) {
                          toastError('Unauthorized: Spectator mode cannot modify stock portions.');
                          return;
                        }
                        const cur = dish.stockCount !== undefined ? dish.stockCount : 15;
                        const next = Math.max(0, cur - 1);
                        await updateDishStock(dish.id, next, dish.lowStockThreshold || 5);
                        if (next === 0) {
                          toastInfo(`"${dish.name}" reached 0 portions - marked sold out.`);
                        }
                      }}
                      className="w-5 h-5 rounded bg-gray-100 hover:bg-gray-200 flex items-center justify-center font-bold text-xs cursor-pointer active:scale-95 text-charcoal"
                      title="Deduct 1 portion"
                    >
                      -
                    </button>
                    <span className={`font-mono font-bold px-1 text-xs ${
                      dish.stockCount !== undefined && dish.stockCount <= (dish.lowStockThreshold || 5)
                        ? 'text-rose-600 bg-rose-50 rounded px-1'
                        : 'text-charcoal'
                    }`}>
                      {dish.stockCount !== undefined ? dish.stockCount : '∞'}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!isStaffOrAdmin) {
                          toastError('Unauthorized: Spectator mode cannot modify stock portions.');
                          return;
                        }
                        const cur = dish.stockCount !== undefined ? dish.stockCount : 15;
                        await updateDishStock(dish.id, cur + 5, dish.lowStockThreshold || 5);
                        toastSuccess(`Added +5 portions to "${dish.name}"`);
                      }}
                      className="w-5 h-5 rounded bg-gray-100 hover:bg-gray-200 flex items-center justify-center font-bold text-xs cursor-pointer active:scale-95 text-emerald-800"
                      title="Add 5 portions"
                    >
                      +
                    </button>
                  </div>
                  {/* 1. Active / Inactive Toggle (Customer QR Menu Visibility) */}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isStaffOrAdmin) {
                        toastError('Unauthorized: Spectator mode cannot modify dish visibility. Sign in as staff.');
                        return;
                      }
                      await toggleDishActiveStatus(dish.id);
                      if (dish.isActive === false) {
                        toastSuccess(`"${dish.name}" is now Active and visible on the menu!`);
                      } else {
                        toastInfo(`"${dish.name}" is now Inactive and hidden from customers.`);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-dm font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 ${
                      dish.isActive !== false
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                        : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                    }`}
                    title="Toggle customer visibility: Active (Shown) or Inactive (Hidden)"
                  >
                    {dish.isActive !== false ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="hidden sm:inline">Active</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                        <span className="hidden sm:inline">Hidden</span>
                      </>
                    )}
                  </button>

                  {/* 2. Kitchen In-Stock / Sold-Out Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isStaffOrAdmin) {
                        toastError('Unauthorized: Spectator mode cannot modify 86 stock availability. Sign in as staff.');
                        return;
                      }
                      toggleDishAvailability(dish.id);
                      if (dish.isAvailable === false) {
                        toastSuccess(`"${dish.name}" restocked (In Stock)!`);
                      } else {
                        toastInfo(`"${dish.name}" marked Sold Out (86)!`);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-dm font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1 ${
                      dish.isAvailable !== false
                        ? 'bg-forest/10 border-forest/30 text-forest hover:bg-forest/20'
                        : 'bg-red-100 border-red-300 text-red-700 hover:bg-red-200'
                    }`}
                    title="Click to toggle In-Stock / Sold-Out status in real time"
                  >
                    {dish.isAvailable !== false ? (
                      <>
                        <ToggleRight className="w-4 h-4 text-forest" />
                        <span className="hidden sm:inline">In Stock</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4 text-red-600" />
                        <span className="hidden sm:inline">Sold Out</span>
                      </>
                    )}
                  </button>

                  {/* 3. Quick Edit Details Modal Trigger */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isStaffOrAdmin) {
                        toastError('Unauthorized: Spectator mode cannot edit menu items. Sign in as staff.');
                        return;
                      }
                      openQuickEdit(dish);
                    }}
                    className="p-2 bg-white hover:bg-amber-50 text-amber-700 rounded-xl border border-gold/40 transition-all cursor-pointer shadow-2xs"
                    title="Quick Edit Name, Description & Price in Firestore"
                  >
                    <Zap className="w-4 h-4" />
                  </button>

                  {/* 4. Full Recipe & Component Edit */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!isStaffOrAdmin) {
                        toastError('Unauthorized: Spectator mode cannot edit menu items. Sign in as staff.');
                        return;
                      }
                      handleEditClick(dish);
                    }}
                    className="p-2 bg-white hover:bg-saffron/15 text-saffron rounded-xl border border-gold/40 transition-all cursor-pointer shadow-2xs"
                    title="Edit Full Dish Configuration"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  {/* 5. Delete Dish */}
                  <button
                    type="button"
                    onClick={async () => {
                      if (!isStaffOrAdmin) {
                        toastError('Unauthorized: Spectator mode cannot delete menu items. Sign in as staff.');
                        return;
                      }
                      const confirmed = await confirm({
                        title: `Remove "${dish.name}"?`,
                        message: `Remove "${dish.name}" from the live menu?`,
                        confirmLabel: 'Remove Dish',
                        tone: 'danger'
                      });
                      if (confirmed) {
                        removeDish(dish.id);
                        toastInfo(`Deleted "${dish.name}" from menu.`);
                        if (editingDishId === dish.id) resetForm();
                      }
                    }}
                    className="p-2 bg-white hover:bg-crimson/15 text-crimson rounded-xl border border-gold/40 transition-all cursor-pointer shadow-2xs"
                    title="Delete Dish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredDishes.length === 0 && (
            <div className="text-center py-12 text-muted font-dm">
              No menu items found matching your filter.
            </div>
          )}
        </div>
      </div>

      </div>

      {/* Quick Edit Dish Details Modal (Name, Description & Price direct to Firestore) */}
      <QuickEditDishModal
        dish={quickEditDish}
        tenantId={activeTenant.id}
        currencySymbol={currencySymbol}
        name={quickEditName}
        price={quickEditPrice}
        description={quickEditDesc}
        isSaving={isSavingQuickEdit}
        onNameChange={setQuickEditName}
        onPriceChange={setQuickEditPrice}
        onDescriptionChange={setQuickEditDesc}
        onClose={() => setQuickEditDish(null)}
        onSubmit={handleSaveQuickEdit}
      />

      {/* QR Code Standee Generator Modal */}
      <QRCodeModal isOpen={isQRModalOpen} onClose={() => setIsQRModalOpen(false)} />

      {/* Daily Thali Physical Sheet Print Modal */}
      <ThaliPrintModal isOpen={isThaliPrintOpen} onClose={() => setIsThaliPrintOpen(false)} />

      {/* Bulk CSV Menu Import Modal */}
      <BulkMenuImportModal isOpen={isBulkImportOpen} onClose={() => setIsBulkImportOpen(false)} />

      {/* Audit Log / History Viewer Modal */}
      <AuditLogViewerModal isOpen={isAuditLogOpen} onClose={() => setIsAuditLogOpen(false)} />
    </div>
  );
};
