import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChefHat, Minus, Plus, ShoppingBag, X, HelpCircle, Map, Info, Check, Utensils, SlidersHorizontal } from 'lucide-react';
import { Dish, DishVariant } from '../data/menuData';
import { VegDot } from './VegDot';
import { fadeUpCard, slideUpPanel } from '../animations/variants';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { getNutritionForDish } from '../data/nutritionData';
import { BRAND_ASSETS } from '../utils/brandAssets';
import { OptimizedImage } from './common/OptimizedImage';
import { optimizeImageUrl } from '../utils/imageOptimizer';
import { triggerHaptic } from '../utils/haptics';
import { useCurrencyStore } from '../utils/currencyStore';
import { 
  trackDishImpression, 
  trackDishCustomization, 
  trackDishAddToCart, 
  isDishTrending 
} from '../utils/menuAnalytics';
import {
  getDishVisualDietaryLabels,
  VisualDietaryLabelId,
} from '../types/dietary';
import { CORE_DIETARY_ICONS, CoreDietaryTagId } from './menu/DietaryBadgeTag';

interface DishCardProps {
  dish: Dish;
  index: number;
  activeDietaryFilters?: VisualDietaryLabelId[];
  showDietaryLabels?: boolean;
  allowCustomizeThali?: boolean;
  isOrderable?: boolean;
  onToggleDietaryFilter?: (id: VisualDietaryLabelId) => void;
}

const DishCardComponent: React.FC<DishCardProps> = ({
  dish,
  index,
  activeDietaryFilters = [],
  showDietaryLabels = true,
  allowCustomizeThali = true,
  isOrderable = true,
  onToggleDietaryFilter,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const { addToCart } = useCart();
  const { t } = useLanguage();
  const { formatMenuPrice } = useCurrencyStore();
  const [showNutrition, setShowNutrition] = useState(false);
  const nutrition = useMemo(() => getNutritionForDish(dish.id), [dish.id]);

  // Track anonymous dish impression on mount
  useEffect(() => {
    trackDishImpression(dish.id, dish.name, dish.category);
  }, [dish.id, dish.name, dish.category]);

  // Sync modal state with document body and floating elements
  useEffect(() => {
    if (isExpanded) {
      document.body.classList.add('dish-modal-active');
      window.dispatchEvent(new CustomEvent('dish-modal-toggle', { detail: { open: true } }));
    } else {
      document.body.classList.remove('dish-modal-active');
      window.dispatchEvent(new CustomEvent('dish-modal-toggle', { detail: { open: false } }));
    }
    return () => {
      document.body.classList.remove('dish-modal-active');
      window.dispatchEvent(new CustomEvent('dish-modal-toggle', { detail: { open: false } }));
    };
  }, [isExpanded]);

  // Customization States
  const [spiceLevel, setSpiceLevel] = useState('Medium');
  const [sweetnessLevel, setSweetnessLevel] = useState('Regular');
  
  const isThaliDish = useMemo(() => {
    const sub = (dish.subcategory || '').toLowerCase();
    const nm = dish.name.toLowerCase();
    return (
      sub.includes('thali') ||
      sub.includes('platter') ||
      nm.includes('thali') ||
      (dish.components?.length || 0) >= 3 ||
      Boolean(dish.variants && dish.variants.length > 0)
    );
  }, [dish.subcategory, dish.name, dish.components?.length, dish.variants]);

  const effectivePortionOptions = useMemo<DishVariant[]>(() => {
    if (dish.variants && dish.variants.length > 0) {
      return dish.variants;
    }
    if (!isThaliDish) return [];
    const base = Math.max(40, dish.price);
    return [
      { id: `${dish.id}-light`, name: 'Light Portion', price: Math.round(base * 0.85), description: 'Smaller grains & lighter servings' },
      { id: `${dish.id}-regular`, name: 'Standard Thali', price: base, description: 'Classic chef-recommended portion' },
      { id: `${dish.id}-royal`, name: 'Royal Feast', price: Math.round(base * 1.35), description: 'Generous extra mains & sweets' },
    ];
  }, [dish.id, dish.price, dish.variants, isThaliDish]);

  // Portion Variant & Optional Add-ons States
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(() => {
    if (dish.variants && dish.variants.length > 0) return dish.variants[0].id;
    if (isThaliDish) return `${dish.id}-regular`;
    return null;
  });
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [excludedSides, setExcludedSides] = useState<string[]>([]);

  // Track count changes for adjustable components
  // Key: component name, Value: count adjustment (e.g. +1, +2, or 0)
  const [adjustments, setAdjustments] = useState<Record<string, number>>({});
  const [specialRequest, setSpecialRequest] = useState('');

  const safeCategories = Array.isArray(dish.category) ? dish.category : [];
  const safeComponents = Array.isArray(dish.components) ? dish.components : [];
  const isSweetCategory = safeCategories.includes('sweets') || safeCategories.includes('beverages');

  const handleToggleSideDish = (compName: string) => {
    setExcludedSides((prev) => {
      const isCurrentlyExcluded = prev.includes(compName);
      if (isCurrentlyExcluded) {
        return prev.filter((name) => name !== compName);
      }
      // Always keep at least 1 included item in the dish/thali
      const remainingCount = safeComponents.length - prev.length;
      if (remainingCount <= 1) return prev;
      return [...prev, compName];
    });
  };

  const handleAdjust = (compName: string, delta: number) => {
    setAdjustments(prev => {
      const current = prev[compName] || 0;
      const nextVal = Math.max(0, current + delta); // don't go below 0 (which means base amount)
      return { ...prev, [compName]: nextVal };
    });
  };

  // Calculate Running Total taking into account selected variant portion & selected add-ons
  const getRunningTotal = (): number => {
    let base = dish.price;
    if (effectivePortionOptions.length > 0 && selectedVariantId) {
      const v = effectivePortionOptions.find(item => item.id === selectedVariantId);
      if (v) base = v.price;
    }
    let extra = 0;
    if (dish.addons && dish.addons.length > 0) {
      dish.addons.forEach(addon => {
        if (selectedAddonIds.includes(addon.id)) {
          extra += addon.price;
        }
      });
    }
    safeComponents.forEach(comp => {
      if (comp.adjustable && !excludedSides.includes(comp.name)) {
        const count = adjustments[comp.name] || 0;
        extra += count * (comp.extraPrice || 0);
      }
    });
    return base + extra;
  };

  const currentTotal = getRunningTotal();

  // Quick Direct Add to Cart from the card
  const handleQuickAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (dish.isAvailable === false) return;

    triggerHaptic('light');
    trackDishAddToCart(dish.id, dish.name, safeCategories);

    addToCart({
      dishId: dish.id,
      name: dish.name,
      region: dish.region,
      basePrice: dish.price,
      quantity: 1,
      spiceLevel: dish.hasSpiceLevel ? 'Medium' : undefined,
      sweetnessLevel: dish.hasSweetnessLevel ? 'Regular' : undefined,
      components: safeComponents.map(comp => ({
        name: comp.name,
        countAdjustment: 0,
        extraPrice: comp.extraPrice || 0
      })),
      specialRequest: ''
    });

    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
    }, 1400);
  };

  const handleAddToCartClick = () => {
    // Structure selected adjustments
    triggerHaptic('light');
    const selectedComps = safeComponents.map(comp => ({
      name: comp.name,
      countAdjustment: excludedSides.includes(comp.name) ? 0 : (adjustments[comp.name] || 0),
      extraPrice: comp.extraPrice || 0
    }));

    trackDishAddToCart(dish.id, dish.name, safeCategories);

    const selectedVariant = effectivePortionOptions.find(v => v.id === selectedVariantId);
    const selectedVariantName = selectedVariant ? ` (${selectedVariant.name})` : '';
    const basePrice = selectedVariant ? selectedVariant.price : dish.price;
    const addonCost = dish.addons
      ? dish.addons
          .filter(a => selectedAddonIds.includes(a.id))
          .reduce((sum, a) => sum + a.price, 0)
      : 0;
    const finalAddonsText = selectedAddonIds.length > 0 
      ? dish.addons?.filter(a => selectedAddonIds.includes(a.id)).map(a => a.name).join(', ')
      : '';
    const combinedSpecialRequest = [
      specialRequest,
      finalAddonsText ? `Add-ons: ${finalAddonsText}` : ''
    ].filter(Boolean).join(' | ');

    addToCart({
      dishId: dish.id,
      name: `${dish.name}${selectedVariantName}`,
      region: dish.region,
      basePrice: basePrice + addonCost,
      quantity: 1,
      portionSize: selectedVariant?.name,
      excludedSides: excludedSides.length > 0 ? excludedSides : undefined,
      spiceLevel: dish.hasSpiceLevel ? spiceLevel : undefined,
      sweetnessLevel: dish.hasSweetnessLevel ? sweetnessLevel : undefined,
      components: selectedComps,
      specialRequest: combinedSpecialRequest
    });

    setIsExpanded(false);
  };

  const [activeImgIndex, setActiveImgIndex] = useState(0);

  const getFallbackImage = (): string => {
    if (dish.image) return dish.image;
    const isBeverageOrSweet = safeCategories.includes('beverages') || safeCategories.includes('sweets');
    if (isBeverageOrSweet) {
      return BRAND_ASSETS.beverage;
    }
    const isBreakfast = safeCategories.includes('breakfast');
    if (isBreakfast) {
      return BRAND_ASSETS.kitchen;
    }
    return BRAND_ASSETS.thaliHero;
  };

  const images = useMemo((): string[] => {
    if (dish.images && dish.images.length > 0) {
      return dish.images;
    }
    const mainImg = dish.image || getFallbackImage();
    return [mainImg];
  }, [dish.images, dish.image, dish.category]);

  return (
    <>
      {/* DEFAULT STATE */}
      <motion.div
        id={`dish-card-${dish.id}`}
        data-thali-card={isThaliDish ? 'true' : undefined}
        variants={fadeUpCard}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: '-40px' }}
        whileHover={
          isThaliDish
            ? { y: -6, scale: 1.02, boxShadow: '0 20px 30px -10px rgba(200,101,10,0.18)' }
            : { y: -4, scale: 1.01, boxShadow: '0 14px 22px -8px rgba(200,101,10,0.12)' }
        }
        className={`bg-white border rounded-2xl flex flex-col justify-between overflow-hidden relative group transition-all duration-200 ease-out h-full motion-reduce:transform-none ${
          isThaliDish
            ? 'border-gold/50 hover:border-saffron/60 hover:shadow-xl'
            : 'border-gold/40 hover:border-saffron/40 hover:shadow-md'
        }`}
      >
        {/* Top: food photo with Hero-theme presentation */}
        <div id="dish-card-header" className="relative w-full h-[210px] bg-charcoal flex flex-col justify-center items-center overflow-hidden">
          <OptimizedImage
            src={images[activeImgIndex] || getFallbackImage()}
            alt={dish.name}
            priority={index < 2}
            targetWidth={540}
            targetHeight={300}
            sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
            fallbackSrc={getFallbackImage()}
            fallbackLabel={dish.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-95 motion-reduce:transform-none"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-charcoal/95 via-charcoal/30 to-transparent z-1 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-charcoal/40 via-transparent to-charcoal/40 z-1 pointer-events-none" />
          
          <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md rounded-full px-2.5 py-0.5 border border-gold/30 text-[9px] font-dm tracking-wider uppercase text-gold z-10 select-none">
            {activeImgIndex === 0 ? "✦ Primary Dish" : `✦ Gallery Photo ${activeImgIndex + 1}/${images.length}`}
          </div>

          {/* Miniature interactive picture selectors overlay - only if multiple photos */}
          {images.length > 1 && (
            <div className="absolute bottom-3 right-3 max-w-[65%] overflow-x-auto flex items-center gap-1 z-10 select-none py-0.5 px-1 bg-black/40 backdrop-blur-xs rounded-lg">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImgIndex(i);
                  }}
                  className={`w-5 h-5 shrink-0 rounded-md overflow-hidden border transition-all duration-200 relative ${
                    activeImgIndex === i 
                      ? 'border-saffron scale-110 ring-1 ring-saffron/50' 
                      : 'border-white/50 opacity-60 hover:opacity-100 hover:scale-105'
                  }`}
                  title={`Photo ${i + 1}`}
                >
                  <img
                    src={optimizeImageUrl(img, { width: 50, height: 50, quality: 60 })}
                    alt=""
                    width={50}
                    height={50}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.src !== BRAND_ASSETS.thaliHero) {
                        e.currentTarget.src = BRAND_ASSETS.thaliHero;
                      }
                    }}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </button>
              ))}
            </div>
          )}

          {/* Region origin badge & Subcategory */}
          <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5 z-10 select-none">
            <span id="region-origin-badge" className="bg-parchment text-saffron-dark px-2.5 py-0.5 rounded-full text-[11px] font-dm font-semibold border border-gold/30 shadow-md">
              {dish.region}
            </span>
            {dish.subcategory && (
              <span className="bg-charcoal/80 text-gold-light px-2 py-0.5 rounded-full text-[10px] font-dm border border-gold/30 shadow-xs hidden sm:inline-block">
                {dish.subcategory}
              </span>
            )}
          </div>

          {/* Availability Badge, Popular Tag, or Veg Dot */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            {isDishTrending(dish.id) && (
              <span className="bg-amber-600/90 text-white text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-amber-300 shadow-sm flex items-center gap-1">
                <span>🔥</span>
                <span>Popular</span>
              </span>
            )}
            {dish.isAvailable === false ? (
              <span className="bg-red-700/90 text-white text-[10px] font-dm font-bold px-2 py-0.5 rounded-full border border-red-400 shadow-sm uppercase tracking-wider">
                Sold Out
              </span>
            ) : null}
            <VegDot tags={dish.tags} />
          </div>
        </div>

        {/* Info */}
        <div id="dish-card-body" className={`p-5 flex-1 flex flex-col justify-between ${dish.isAvailable === false ? 'opacity-70 bg-gray-50/50' : ''}`}>
          <div>
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-dish-title text-lg text-charcoal group-hover:text-saffron transition-colors tracking-wide leading-snug">
                {dish.name}
              </h3>
              {dish.spiceLevel && (
                <span className="text-[10px] font-menu-body text-muted border border-gold/30 px-1.5 py-0.5 rounded bg-parchment-light shrink-0">
                  {dish.spiceLevel.toLowerCase() === 'mild' ? '🌿 Mild' : dish.spiceLevel.toLowerCase() === 'medium' ? '🌶️ Medium' : '🔥 Spicy'}
                </span>
              )}
            </div>
            <p className="text-sm font-menu-body text-muted mb-4 line-clamp-2">
              {dish.description}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-1.5">
                <span className="font-dm font-semibold text-lg text-saffron tabular-nums">
                  {dish.variants && dish.variants.length > 0
                    ? `From ${formatMenuPrice(Math.min(...dish.variants.map(v => v.price), dish.price))}`
                    : formatMenuPrice(dish.price)}
                </span>
                {dish.variants && dish.variants.length > 0 && (
                  <span className="text-[10px] font-dm text-purple-800 font-bold bg-purple-100 border border-purple-200 px-1.5 py-0.5 rounded">
                    {dish.variants.length} Sizes
                  </span>
                )}
              </div>
              {(showDietaryLabels || activeDietaryFilters.length > 0) && (
                <div
                  className="flex flex-wrap justify-end gap-1"
                  data-testid={`dish-dietary-labels-${dish.id}`}
                >
                  {getDishVisualDietaryLabels(dish)
                    .filter((cfg) => showDietaryLabels || activeDietaryFilters.includes(cfg.id))
                    .map((cfg) => {
                      const isHighlighted = activeDietaryFilters.includes(cfg.id);
                      const isCore = cfg.id === 'jain' || cfg.id === 'vegan' || cfg.id === 'gluten-free';
                      const CoreIcon = isCore ? CORE_DIETARY_ICONS[cfg.id as CoreDietaryTagId] : null;
                      const badgeClasses = `inline-flex items-center gap-1 text-[10px] font-dm px-1.5 py-0.5 rounded-md border font-semibold whitespace-nowrap transition-all ${
                        isHighlighted ? cfg.activeBadgeHighlightClass : cfg.badgeClass
                      }`;

                      if (onToggleDietaryFilter) {
                        return (
                          <button
                            key={cfg.id}
                            type="button"
                            title={`${isHighlighted ? 'Remove' : 'Filter by'} ${cfg.label} (${cfg.shortDesc})`}
                            aria-pressed={isHighlighted}
                            data-dietary-label={cfg.id}
                            data-active-highlight={isHighlighted ? 'true' : 'false'}
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleDietaryFilter(cfg.id);
                            }}
                            className={`${badgeClasses} cursor-pointer hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron`}
                          >
                            {CoreIcon ? (
                              <CoreIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                            ) : (
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  isHighlighted ? 'bg-white' : cfg.dotColorClass
                                }`}
                              />
                            )}
                            <span>{cfg.label}</span>
                          </button>
                        );
                      }

                      return (
                        <span
                          key={cfg.id}
                          title={cfg.shortDesc}
                          data-dietary-label={cfg.id}
                          data-active-highlight={isHighlighted ? 'true' : 'false'}
                          className={badgeClasses}
                        >
                          {CoreIcon ? (
                            <CoreIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isHighlighted ? 'bg-white' : cfg.dotColorClass
                              }`}
                            />
                          )}
                          <span>{cfg.label}</span>
                        </span>
                      );
                    })}
                  {showDietaryLabels && dish.tags?.includes('nut-free') && (
                    <span
                      className="text-[10px] font-dm px-1.5 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-sm font-medium whitespace-nowrap"
                      title="Zero Peanuts or Tree Nuts"
                    >
                      Nut-Free
                    </span>
                  )}
                  {showDietaryLabels && dish.tags?.includes('low-oil') && (
                    <span
                      className="text-[10px] font-dm px-1.5 py-0.5 bg-teal-50 text-teal-800 border border-teal-200 rounded-sm font-medium whitespace-nowrap"
                      title="Steamed or Minimal Oil"
                    >
                      Low-Oil
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Collapsible Nutritional Information */}
            <div className="mt-1 border-t border-gold/15 pt-2 mb-3 text-left">
              <button
                id={`toggle-nutrition-${dish.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNutrition(!showNutrition);
                }}
                className="w-full flex items-center justify-between text-[11px] font-dm font-semibold text-saffron-dark hover:text-saffron transition-colors py-1 cursor-pointer"
              >
                <span>{showNutrition ? t('nutrition.hide') : t('nutrition.title')}</span>
                <motion.span
                  animate={{ rotate: showNutrition ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-xs"
                >
                  ▼
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {showNutrition && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="overflow-hidden"
                  >
                    <div className="mt-2 p-3 rounded-xl bg-parchment-light border border-gold/20 text-xs font-dm space-y-2.5 text-charcoal">
                      {/* Macro grid */}
                      <div className="grid grid-cols-4 gap-1 text-center bg-white p-1.5 rounded-lg border border-gold/10">
                        <div>
                          <span className="block text-[8px] text-muted tracking-wider uppercase">{t('nutrition.calories')}</span>
                          <span className="font-semibold text-charcoal text-[10px]">{nutrition.calories}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-muted tracking-wider uppercase">{t('nutrition.protein')}</span>
                          <span className="font-semibold text-charcoal text-[10px]">{nutrition.protein}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-muted tracking-wider uppercase">{t('nutrition.carbs')}</span>
                          <span className="font-semibold text-charcoal text-[10px]">{nutrition.carbs}</span>
                        </div>
                        <div>
                          <span className="block text-[8px] text-muted tracking-wider uppercase">{t('nutrition.fat')}</span>
                          <span className="font-semibold text-charcoal text-[10px]">{nutrition.fat}</span>
                        </div>
                      </div>

                      {/* Ayurvedic Details */}
                      <div className="space-y-1 bg-white p-2 rounded-lg border border-gold/5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted">{t('nutrition.prana')}:</span>
                          <span className="font-semibold text-forest font-dm text-[10px]">{nutrition.pranaLevel}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] text-muted">{t('nutrition.dosha')}:</span>
                          <span className="font-semibold text-charcoal text-[10px]">{nutrition.doshaImpact}</span>
                        </div>
                      </div>

                      {/* Bulleted Benefits list */}
                      <div>
                        <span className="block text-[10px] font-semibold text-charcoal/80 mb-1">{t('nutrition.benefits')}:</span>
                        <ul className="space-y-1 list-none pl-0">
                          {nutrition.sattvicBenefits.map((benefit, idx) => (
                            <li key={idx} className="flex items-start gap-1 text-charcoal/95 leading-relaxed text-[11px]">
                              <span className="text-saffron select-none">✦</span>
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className={isOrderable ? 'grid grid-cols-2 gap-2 mt-2' : 'mt-2'}>
              <button
                id={`view-details-${dish.id}`}
                data-testid={`customize-thali-${dish.id}`}
                onClick={() => {
                  trackDishCustomization(dish.id, dish.name);
                  setIsExpanded(true);
                }}
                className="w-full group py-2.5 px-3 bg-white border border-gold/70 hover:border-saffron hover:bg-saffron-light/20 text-charcoal font-dm text-xs sm:text-sm font-medium rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs hover:shadow-xs"
              >
                {allowCustomizeThali && isThaliDish ? (
                  <>
                    <SlidersHorizontal className="w-3.5 h-3.5 text-saffron shrink-0 group-hover:scale-110 transition-transform duration-300" />
                    <span>{isOrderable ? 'Customize Thali' : 'View Thali Details'}</span>
                  </>
                ) : (
                  <>
                    <Info className="w-3.5 h-3.5 text-saffron shrink-0 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                    <span>View Details</span>
                  </>
                )}
              </button>

              {isOrderable && (
                <button
                  id={`quick-add-to-cart-${dish.id}`}
                  disabled={dish.isAvailable === false}
                  onClick={handleQuickAddToCart}
                  className={`group py-2.5 px-3 rounded-xl font-dm text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer ${
                    dish.isAvailable === false
                      ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                      : justAdded
                      ? 'bg-forest text-white border border-forest scale-98 shadow-inner'
                      : 'bg-saffron text-white hover:bg-saffron-dark active:scale-98 shadow-md hover:shadow-lg'
                  }`}
                >
                  {justAdded ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Added!</span>
                    </>
                  ) : (
                    <>
                      <Utensils className="w-3.5 h-3.5 shrink-0 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                      <span>{dish.isAvailable === false ? 'Sold Out' : 'Add to Cart'}</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* EXPANDED DETAILS (MOBILE BOTTOM SHEET & DESKTOP FLOATING PANEL) */}
      <AnimatePresence>
        {isExpanded && (
          <div id="details-backdrop" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex justify-center items-end md:items-center p-0 md:p-6">
            <div className="absolute inset-0 cursor-default" onClick={() => setIsExpanded(false)} />

            <motion.div
              id={`expanded-card-panel-${dish.id}`}
              variants={slideUpPanel}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="relative w-full md:max-w-2xl h-[85vh] md:h-auto md:max-h-[90vh] bg-white rounded-t-3xl md:rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-gold z-10"
            >
              {/* Header Image */}
              <div className="relative w-full h-[200px] md:h-[240px] bg-parchment-dark flex flex-col justify-center items-center overflow-hidden">
                <OptimizedImage
                  src={images[activeImgIndex] || getFallbackImage()}
                  alt={dish.name}
                  priority={true}
                  targetWidth={800}
                  targetHeight={360}
                  sizes="(max-width: 767px) 100vw, 672px"
                  fallbackSrc={getFallbackImage()}
                  fallbackLabel={dish.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent z-1 pointer-events-none" />

                <div className="relative text-center p-5 md:p-6 z-10 bg-white rounded-xl border border-gold/30 shadow-lg max-w-sm mx-4 select-none">
                  <span className="font-yatra text-saffron text-xl md:text-2xl leading-tight block">
                    {dish.name}
                  </span>
                  <span className="text-[10px] font-dm tracking-wider uppercase text-muted block mt-1.5 font-semibold">
                    {activeImgIndex === 0 ? "✦ Signature Dish" : `✦ Gallery Photo ${activeImgIndex + 1}/${images.length}`}
                  </span>
                </div>

                {/* Expanded Thumbnail switchers */}
                {images.length > 1 && (
                  <div className="absolute bottom-4 right-4 max-w-[75%] overflow-x-auto flex items-center gap-1.5 z-10 select-none py-1 px-1.5 bg-black/40 backdrop-blur-md rounded-xl">
                    {images.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveImgIndex(i);
                        }}
                        className={`w-8 h-8 shrink-0 rounded-md overflow-hidden border-2 transition-all duration-300 relative shadow-sm ${
                          activeImgIndex === i 
                            ? 'border-saffron scale-110 ring-2 ring-saffron/30' 
                            : 'border-white/60 opacity-70 hover:opacity-100 hover:scale-105'
                        }`}
                      >
                        <img
                          src={optimizeImageUrl(img, { width: 64, height: 64, quality: 65 })}
                          alt=""
                          width={64}
                          height={64}
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            if (e.currentTarget.src !== BRAND_ASSETS.thaliHero) {
                              e.currentTarget.src = BRAND_ASSETS.thaliHero;
                            }
                          }}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      </button>
                    ))}
                  </div>
                )}

                <button
                  id={`close-expanded-${dish.id}`}
                  onClick={() => setIsExpanded(false)}
                  className="absolute top-4 right-4 p-2.5 rounded-full bg-white hover:bg-parchment-light text-charcoal shadow-md cursor-pointer border border-gold/20 z-10"
                >
                  <X className="w-5 h-5" />
                </button>
                <VegDot tags={dish.tags} showLabel className="absolute top-4 left-4 z-10 bg-white/90 px-2 py-1 rounded-md shadow-xs" />
              </div>

              {/* Scrollable Customization Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="font-yatra text-2xl text-charcoal">
                      {dish.name}
                    </h2>
                    <span className="font-dm font-semibold text-2xl text-saffron tabular-nums">
                      {formatMenuPrice(dish.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-dm text-muted mb-4">
                    <Map className="w-4 h-4 text-saffron" />
                    <span>Origin: <strong className="text-charcoal font-medium">{dish.region}</strong></span>
                  </div>
                  <p className="text-base font-dm text-muted leading-relaxed">
                    {dish.description}
                  </p>
                </div>

                {/* What's in this meal & Side Dish Selector */}
                <div className="p-4 rounded-xl border border-gold/30 bg-parchment-light space-y-3">
                  <div className="flex items-center justify-between border-b border-gold/20 pb-1.5">
                    <h3 className="font-cormorant font-semibold text-lg text-charcoal">
                      {allowCustomizeThali && isThaliDish ? 'Customize Thali Sides' : "What's in this meal"}
                    </h3>
                    {allowCustomizeThali && dish.components.length > 1 && (
                      <span className="text-[11px] font-dm font-medium text-forest">
                        Toggle sides to include or omit
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm font-dm text-charcoal">
                    {dish.components.map((comp, idx) => {
                      const isExcluded = excludedSides.includes(comp.name);
                      const canToggle = allowCustomizeThali && dish.components.length > 1;
                      const includedRemaining = dish.components.length - excludedSides.length;
                      const disableRemoval = !isExcluded && includedRemaining <= 1;

                      if (!canToggle) {
                        return (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
                            <span>
                              {comp.name} {comp.quantity ? `· ${comp.quantity}` : ''} {comp.weight ? `(${comp.weight})` : ''}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={comp.name}
                          type="button"
                          disabled={disableRemoval}
                          aria-pressed={!isExcluded}
                          data-testid={`side-toggle-${comp.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                          onClick={() => handleToggleSideDish(comp.name)}
                          className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                            disableRemoval
                              ? 'bg-white border-gold/25 opacity-80 cursor-not-allowed'
                              : !isExcluded
                              ? 'bg-white border-forest/35 hover:border-forest cursor-pointer'
                              : 'bg-gray-100 border-gray-200 text-muted line-through cursor-pointer'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold border shrink-0 ${
                                !isExcluded
                                  ? 'bg-forest text-white border-forest'
                                  : 'bg-white text-gray-400 border-gray-300'
                              }`}
                            >
                              {!isExcluded ? '✓' : '✕'}
                            </span>
                            <span className="truncate text-xs font-medium">
                              {comp.name} {comp.quantity ? `· ${comp.quantity}` : ''}
                            </span>
                          </span>
                          <span
                            className={`text-[10px] font-semibold shrink-0 ${
                              !isExcluded ? 'text-forest' : 'text-rose-700'
                            }`}
                          >
                            {!isExcluded ? 'Included' : 'Removed'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Customise your meal */}
                <div className="space-y-5">
                  <h3 className="font-cormorant font-semibold text-xl text-charcoal border-b border-gold/20 pb-1">
                    Customise your meal
                  </h3>

                  {/* Portion Sizes / Variants Selection */}
                  {effectivePortionOptions.length > 0 && (
                    <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-200 space-y-2.5">
                      <span className="block text-xs font-dm font-bold uppercase tracking-wider text-purple-950 flex items-center justify-between">
                        <span>Select Portion Size:</span>
                        <span className="text-[10px] text-purple-700 font-normal">Choose one</span>
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {effectivePortionOptions.map((v) => {
                          const isSelected = selectedVariantId === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              aria-pressed={isSelected}
                              data-testid={`portion-option-${v.id}`}
                              onClick={() => setSelectedVariantId(v.id)}
                              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                                isSelected
                                  ? 'bg-purple-700 text-white border-purple-800 shadow-sm ring-2 ring-purple-400/40'
                                  : 'bg-white text-charcoal border-purple-200 hover:border-purple-400'
                              }`}
                            >
                              <div>
                                <span className={`font-dm font-bold text-sm block ${isSelected ? 'text-white' : 'text-charcoal'}`}>
                                  {v.name}
                                </span>
                                {v.description && (
                                  <span className={`text-xs block mt-0.5 ${isSelected ? 'text-purple-100' : 'text-muted'}`}>
                                    {v.description}
                                  </span>
                                )}
                              </div>
                              <span className={`font-mono font-bold text-sm shrink-0 ml-2 tabular-nums ${isSelected ? 'text-purple-100' : 'text-purple-700'}`}>
                                {formatMenuPrice(v.price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Optional Custom Add-ons */}
                  {dish.addons && dish.addons.length > 0 && (
                    <div className="bg-amber-50/50 p-4 rounded-xl border border-amber-200 space-y-2.5">
                      <span className="block text-xs font-dm font-bold uppercase tracking-wider text-amber-950 flex items-center justify-between">
                        <span>Special Add-ons & Accompaniments:</span>
                        <span className="text-[10px] text-amber-700 font-normal">Optional</span>
                      </span>
                      <div className="space-y-1.5">
                        {dish.addons.map((addon) => {
                          const isChecked = selectedAddonIds.includes(addon.id);
                          const isAvailable = addon.isAvailable !== false;
                          return (
                            <button
                              key={addon.id}
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => {
                                setSelectedAddonIds(prev =>
                                  prev.includes(addon.id)
                                    ? prev.filter(id => id !== addon.id)
                                    : [...prev, addon.id]
                                );
                              }}
                              className={`w-full p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                                !isAvailable
                                  ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60'
                                  : isChecked
                                  ? 'bg-amber-600 text-white border-amber-700 shadow-2xs'
                                  : 'bg-white text-charcoal border-amber-200 hover:border-amber-400 cursor-pointer'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span className={`w-4 h-4 rounded-md border flex items-center justify-center text-xs font-bold ${
                                  isChecked ? 'bg-white text-amber-700 border-white' : 'border-amber-300 bg-white'
                                }`}>
                                  {isChecked ? '✓' : ''}
                                </span>
                                <span className={`font-dm text-xs font-bold ${isChecked ? 'text-white' : 'text-charcoal'}`}>
                                  {addon.name}
                                </span>
                              </div>
                              <span className={`font-mono text-xs font-bold tabular-nums ${isChecked ? 'text-amber-100' : 'text-amber-800'}`}>
                                {!isAvailable ? 'Sold Out' : `+${formatMenuPrice(addon.price)}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Spice Level selection */}
                  {dish.hasSpiceLevel && (
                    <div>
                      <span className="block text-sm font-dm font-medium text-charcoal mb-2.5">
                        Spice Level:
                      </span>
                      <div className="flex gap-2">
                        {['Mild', 'Medium', 'Spicy'].map((level) => (
                          <button
                            key={level}
                            onClick={() => setSpiceLevel(level)}
                            className={`flex-1 py-2 px-3 border rounded-lg font-dm text-sm text-center transition-all cursor-pointer ${
                              spiceLevel === level
                                ? 'bg-saffron text-white border-saffron shadow-sm font-medium'
                                : 'bg-parchment-light text-charcoal border-gold/30 hover:border-gold/60'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Sweetness Level selection */}
                  {dish.hasSweetnessLevel && (
                    <div>
                      <span className="block text-sm font-dm font-medium text-charcoal mb-2.5">
                        Sweetness Level:
                      </span>
                      <div className="flex gap-2">
                        {['Less sweet', 'Regular', 'Extra sweet'].map((level) => (
                          <button
                            key={level}
                            onClick={() => setSweetnessLevel(level)}
                            className={`flex-1 py-2 px-3 border rounded-lg font-dm text-sm text-center transition-all cursor-pointer ${
                              sweetnessLevel === level
                                ? 'bg-saffron text-white border-saffron shadow-sm font-medium'
                                : 'bg-parchment-light text-charcoal border-gold/30 hover:border-gold/60'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Component adjustments */}
                  {safeComponents.some(c => c.adjustable) && (
                    <div className="space-y-3">
                      <span className="block text-sm font-dm font-medium text-charcoal">
                        Add Extra Accompaniments:
                      </span>
                      <div className="space-y-2">
                        {safeComponents.filter(c => c.adjustable).map((comp) => {
                          const val = adjustments[comp.name] || 0;
                          return (
                            <div key={comp.name} className="flex items-center justify-between p-3 border border-gold/20 rounded-xl bg-white">
                              <div>
                                <span className="font-dm text-sm text-charcoal font-medium">
                                  {comp.name}
                                </span>
                                <span className="block text-xs font-dm text-muted mt-0.5 tabular-nums">
                                  +{formatMenuPrice(comp.extraPrice || 0)} per portion
                                </span>
                              </div>
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => handleAdjust(comp.name, -1)}
                                  disabled={val === 0}
                                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                                    val === 0
                                      ? 'border-gold/20 text-gold/30 bg-gray-50'
                                      : 'border-gold text-charcoal hover:bg-gold/10'
                                  }`}
                                >
                                  <Minus className="w-4 h-4" />
                                </button>
                                <span className="font-dm font-semibold text-sm w-4 text-center">
                                  {val}
                                </span>
                                <button
                                  onClick={() => handleAdjust(comp.name, 1)}
                                  className="w-8 h-8 rounded-full border border-gold hover:bg-gold/10 text-charcoal flex items-center justify-center transition-all cursor-pointer"
                                >
                                  <Plus className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Special requests */}
                  <div>
                    <span className="block text-sm font-dm font-medium text-charcoal mb-2.5">
                      Special requests or dietary needs:
                    </span>
                    <textarea
                      value={specialRequest}
                      onChange={(e) => setSpecialRequest(e.target.value)}
                      placeholder="Any specific request? (e.g., extra spicy, less oil, no pickle, Jain option, etc.)"
                      className="w-full h-20 p-3 border border-gold/30 rounded-xl font-dm text-sm focus:outline-hidden focus:border-saffron focus:ring-1 focus:ring-saffron"
                    />
                  </div>
                </div>
              </div>

              {/* Total and Checkout Action Buttons */}
              <div className="p-5 sm:p-6 border-t border-gold/20 bg-parchment-light space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-dm text-muted uppercase tracking-wider block">Running Total</span>
                    <span className="font-dm font-bold text-2xl text-saffron tabular-nums">
                      {formatMenuPrice(currentTotal)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {excludedSides.length > 0 && (
                      <span className="text-[11px] font-dm font-medium text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                        Omitted {excludedSides.length} {excludedSides.length === 1 ? 'side' : 'sides'}
                      </span>
                    )}
                    {safeComponents.some(c => (adjustments[c.name] || 0) > 0) && (
                      <span className="text-[11px] font-dm font-medium text-forest bg-forest-light px-2.5 py-1 rounded-full border border-forest/20">
                        Includes Custom Add-ons
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  {isOrderable ? (
                    <button
                      id="expanded-add-to-cart"
                      disabled={dish.isAvailable === false}
                      onClick={handleAddToCartClick}
                      className={`group w-full py-3.5 rounded-xl font-dm text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer ${
                        dish.isAvailable === false
                          ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                          : 'bg-saffron text-white hover:bg-saffron-dark active:scale-99 shadow-md hover:shadow-lg'
                      }`}
                    >
                      <Utensils className="w-4 h-4 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                      <span>{dish.isAvailable === false ? 'Sold Out Today' : `Add to Cart · ${formatMenuPrice(currentTotal)}`}</span>
                    </button>
                  ) : (
                    <div className="w-full py-3 px-4 rounded-xl bg-white border border-gold/35 text-center font-dm text-xs font-semibold text-forest-dark">
                      Scan-to-View Menu Catalog · Please place your order with your floor host
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export const DishCard = React.memo(DishCardComponent);
