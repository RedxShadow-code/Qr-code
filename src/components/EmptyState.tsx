import React from 'react';
import { 
  ShoppingBag, 
  Sparkles, 
  UtensilsCrossed, 
  Bell, 
  ChefHat, 
  RefreshCw, 
  ArrowRight,
  FilterX,
  Flame
} from 'lucide-react';
import { motion } from 'framer-motion';
import { EmptyMenuIllustration } from './menu/EmptyMenuIllustration';
import type { VisualDietaryLabelId } from '../types/dietary';

interface EmptyCartStateProps {
  onExploreMenu: () => void;
  onSelectSuggestion?: (query: string) => void;
}

export const EmptyCartState: React.FC<EmptyCartStateProps> = ({ 
  onExploreMenu,
  onSelectSuggestion 
}) => {
  const popularSuggestions = [
    { name: 'Braj Bhoomi Rajbhog Thali', tag: 'Royal Feast' },
    { name: 'Rajasthani Marwari Thali', tag: 'Ghee Rich' },
    { name: 'Banarasi Anand Thali', tag: 'Traditional' },
    { name: 'Kesariya Rabdi Malpua', tag: 'Sattvic Sweet' },
  ];

  return (
    <div id="empty-cart-state" className="flex flex-col items-center justify-center text-center p-6 sm:p-8 space-y-5 my-auto">
      {/* Decorative Icon Graphic with Sattvic Copper Thali Motif */}
      <div className="relative">
        {/* Subtle glowing halo */}
        <motion.div 
          animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -inset-3 rounded-full bg-radial from-saffron/25 via-gold/15 to-transparent blur-md"
        />

        {/* Central circular plate icon */}
        <div className="relative w-24 h-24 rounded-full bg-gradient-to-b from-parchment to-parchment-light border-2 border-gold/40 shadow-inner flex items-center justify-center">
          {/* Inner ring */}
          <div className="w-18 h-18 rounded-full border border-dashed border-gold/60 flex items-center justify-center bg-white/70 shadow-xs">
            <UtensilsCrossed className="w-8 h-8 text-saffron drop-shadow-xs" />
          </div>
          
          {/* Small decorative corner badges */}
          <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-forest text-white flex items-center justify-center text-xs shadow-sm border border-white">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>

      {/* Main Text */}
      <div className="space-y-1.5 max-w-xs">
        <span className="text-[11px] font-dm uppercase tracking-widest text-saffron font-bold">
          Sattvic Rasoi Awaits
        </span>
        <h3 className="font-yatra text-2xl text-charcoal">
          Your Thali is Empty
        </h3>
        <p className="text-xs font-dm text-charcoal/70 leading-relaxed">
          No regional specialties selected yet. Explore our freshly cooked, pure Bilona A2 cow ghee thalis prepared within the sacred 3-hour prana window.
        </p>
      </div>

      {/* Purity Guarantee Pill */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200/80 text-[11px] font-dm text-amber-900 shadow-2xs">
        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
        <span>100% Ahimsa • Zero Onion & Garlic • Pure Ghee</span>
      </div>

      {/* Quick Dish Recommendation Chips */}
      <div className="w-full space-y-2 pt-1">
        <p className="text-[11px] font-dm font-semibold text-muted text-left">
          Popular Suggestions:
        </p>
        <div className="flex flex-wrap gap-1.5 justify-center">
          {popularSuggestions.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                if (onSelectSuggestion) onSelectSuggestion(item.name);
                onExploreMenu();
              }}
              className="px-2.5 py-1 rounded-lg bg-parchment hover:bg-gold/15 text-[11px] font-dm text-charcoal/80 border border-gold/30 hover:border-gold transition-all flex items-center gap-1 cursor-pointer"
            >
              <span>{item.name}</span>
              <span className="text-[9px] text-saffron font-bold">({item.tag})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Primary Action Button */}
      <button
        type="button"
        id="explore-menu-empty-cart-btn"
        onClick={onExploreMenu}
        className="w-full py-3 px-5 rounded-2xl bg-forest hover:bg-forest-dark text-white font-dm text-xs sm:text-sm font-bold tracking-wide transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer group"
      >
        <span>Explore Regional Thalis</span>
        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
      </button>
    </div>
  );
};

interface EmptyOrdersStateProps {
  title?: string;
  description?: string;
  categoryName?: string;
  onRefresh?: () => void;
  onResetFilters?: () => void;
  isKitchen?: boolean;
}

export const EmptyOrdersState: React.FC<EmptyOrdersStateProps> = ({
  title = 'No Orders in Queue',
  description = 'There are no active orders matching your current filter. New table QR scans and takeaway orders will appear here in real time.',
  categoryName,
  onRefresh,
  onResetFilters,
  isKitchen = false
}) => {
  return (
    <div 
      className={`rounded-3xl p-8 sm:p-12 text-center border ${
        isKitchen 
          ? 'bg-stone-900/60 border-stone-800 text-stone-300' 
          : 'bg-white border-gold/30 text-charcoal shadow-xs'
      } flex flex-col items-center justify-center space-y-4 max-w-md mx-auto my-6`}
    >
      {/* Icon with Live Pulse Indicator */}
      <div className="relative">
        <div 
          className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${
            isKitchen 
              ? 'bg-stone-800 border-stone-700 text-stone-400' 
              : 'bg-parchment-light border-gold/40 text-saffron'
          } shadow-inner`}
        >
          {isKitchen ? (
            <ChefHat className="w-8 h-8" />
          ) : (
            <Bell className="w-8 h-8" />
          )}
        </div>
        
        {/* Live sync green beacon */}
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white shadow-xs"></span>
        </span>
      </div>

      {/* Text Hierarchy */}
      <div className="space-y-1.5">
        {categoryName && (
          <span className="text-[10px] font-mono uppercase tracking-wider text-muted font-bold">
            {categoryName}
          </span>
        )}
        <h4 className={`font-yatra text-xl sm:text-2xl ${isKitchen ? 'text-stone-100' : 'text-forest-dark'}`}>
          {title}
        </h4>
        <p className={`text-xs font-dm leading-relaxed max-w-xs ${isKitchen ? 'text-stone-400' : 'text-charcoal/70'}`}>
          {description}
        </p>
      </div>

      {/* Real-time Status Badge */}
      <div 
        className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-dm ${
          isKitchen 
            ? 'bg-stone-800 text-emerald-400 border border-stone-700' 
            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <span>Live Dispatch Listening • Real-time Sync Active</span>
      </div>

      {/* Optional action buttons */}
      {(onRefresh || onResetFilters) && (
        <div className="flex items-center gap-2 pt-2">
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className={`px-3 py-1.5 rounded-xl text-xs font-dm font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                isKitchen
                  ? 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-stone-200'
                  : 'bg-parchment hover:bg-gold/15 border-gold/40 text-charcoal'
              }`}
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Clear Filter</span>
            </button>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className={`px-3 py-1.5 rounded-xl text-xs font-dm font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                isKitchen
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-300'
                  : 'bg-forest hover:bg-forest-dark border-transparent text-white shadow-xs'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Queue</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

const DIETARY_FILTER_LABELS: Record<VisualDietaryLabelId, string> = {
  sattvic: 'Sattvic',
  vegan: 'Vegan',
  jain: 'Jain',
  'gluten-free': 'Gluten-Free',
};

interface EmptyMenuStateProps {
  onClearFilters: () => void;
  onClearSearch?: () => void;
  onClearCategory?: () => void;
  onClearRegion?: () => void;
  onSelectRegion?: (region: string) => void;
  activeDietaryFilters?: VisualDietaryLabelId[];
  onRemoveDietaryFilter?: (id: VisualDietaryLabelId) => void;
  onClearDietaryFilters?: () => void;
  searchQuery?: string;
  selectedCategoryName?: string;
  selectedRegion?: string;
  restaurantName?: string;
  isSattvic?: boolean;
}

const SUGGESTED_REGIONS = ['Rajasthan', 'Gujarat', 'Punjab', 'Maharashtra'];

export const EmptyMenuState: React.FC<EmptyMenuStateProps> = ({
  onClearFilters,
  onClearSearch,
  onClearCategory,
  onClearRegion,
  onSelectRegion,
  activeDietaryFilters = [],
  onRemoveDietaryFilter,
  onClearDietaryFilters,
  searchQuery,
  selectedCategoryName,
  selectedRegion,
  restaurantName,
  isSattvic = true,
}) => {
  const activeRegionLabel =
    selectedRegion && selectedRegion !== 'all' ? selectedRegion : undefined;
  const hasDietaryFilters = activeDietaryFilters.length > 0;
  const illustrationVariant: 'dietary' | 'region' | 'search' | 'default' =
    hasDietaryFilters
      ? 'dietary'
      : activeRegionLabel
        ? 'region'
        : searchQuery?.trim()
          ? 'search'
          : 'default';

  const contextParts = [
    restaurantName || undefined,
    selectedCategoryName || undefined,
    activeRegionLabel || undefined,
  ].filter(Boolean);

  const hasQuickRemovals = Boolean(
    hasDietaryFilters ||
      (activeRegionLabel && onClearRegion) ||
      (selectedCategoryName && onClearCategory) ||
      (searchQuery?.trim() && onClearSearch)
  );

  return (
    <div
      id="empty-menu-state"
      data-testid="empty-menu-state"
      className="bg-white rounded-3xl border border-gold/30 p-6 sm:p-10 text-center max-w-xl mx-auto my-8 shadow-sm space-y-5"
    >
      <div className="flex justify-center">
        <EmptyMenuIllustration
          variant={illustrationVariant}
          className="w-44 h-32 sm:w-48 sm:h-36"
        />
      </div>

      <div className="space-y-2">
        <p className="text-xs font-dm text-saffron-dark font-semibold">
          {contextParts.length > 0 ? contextParts.join(' · ') : 'Menu Search'}
        </p>
        <h3 className="font-yatra text-2xl text-charcoal">
          {hasDietaryFilters && activeRegionLabel
            ? `No ${activeRegionLabel} Matches`
            : hasDietaryFilters
              ? 'No Dietary Matches'
              : activeRegionLabel
                ? `No ${activeRegionLabel} Dishes Found`
                : 'No Dishes Found'}
        </h3>
        <p className="text-xs sm:text-sm font-dm text-charcoal/75 leading-relaxed max-w-md mx-auto">
          {searchQuery?.trim()
            ? `No menu items matched "${searchQuery.trim()}". Clear the search term or remove an active filter below.`
            : hasDietaryFilters && activeRegionLabel
              ? `No dishes in ${activeRegionLabel} match all selected dietary criteria (${activeDietaryFilters
                  .map((id) => DIETARY_FILTER_LABELS[id])
                  .join(', ')}). Remove a filter or switch states to see more options.`
              : hasDietaryFilters
                ? `No dishes currently match ${activeDietaryFilters
                    .map((id) => DIETARY_FILTER_LABELS[id])
                    .join(' + ')}. Remove one preference below to widen results.`
                : activeRegionLabel
                  ? `No dishes are currently listed for ${activeRegionLabel} with the active filters. Switch states or reset filters to browse the full menu.`
                  : isSattvic
                    ? 'No dishes match your current dietary or category filters. Reset filters to explore all available specialties.'
                    : 'No items match your active filters. Reset filters to view the complete menu.'}
        </p>
      </div>

      {hasQuickRemovals && (
        <div className="space-y-2 pt-1" data-testid="empty-quick-recovery-section">
          <p className="text-xs font-dm text-muted">Quick recovery — remove active criteria</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {activeDietaryFilters.map((filterId) => (
              <button
                key={filterId}
                type="button"
                data-testid={`empty-remove-dietary-${filterId}`}
                onClick={() => onRemoveDietaryFilter?.(filterId)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-forest/35 bg-forest/5 hover:bg-forest/15 text-forest-dark text-xs font-dm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-saffron"
              >
                <span>Remove {DIETARY_FILTER_LABELS[filterId]}</span>
                <span aria-hidden="true">×</span>
              </button>
            ))}
            {activeDietaryFilters.length > 1 && onClearDietaryFilters && (
              <button
                type="button"
                data-testid="empty-clear-all-dietary-btn"
                onClick={onClearDietaryFilters}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-forest/30 bg-white hover:bg-forest/5 text-forest-dark text-xs font-dm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-saffron"
              >
                Clear Dietary Filters
              </button>
            )}
            {activeRegionLabel && onClearRegion && (
              <button
                type="button"
                data-testid="empty-clear-region-btn"
                onClick={onClearRegion}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-saffron/40 bg-parchment-light hover:bg-parchment text-charcoal text-xs font-dm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-saffron"
              >
                <span>Show All States</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            {selectedCategoryName && onClearCategory && (
              <button
                type="button"
                data-testid="empty-clear-category-btn"
                onClick={onClearCategory}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-gold/40 bg-parchment-light hover:bg-parchment text-charcoal text-xs font-dm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-saffron"
              >
                <span>All Categories</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            {searchQuery?.trim() && onClearSearch && (
              <button
                type="button"
                data-testid="empty-clear-search-btn"
                onClick={onClearSearch}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-gold/40 bg-white hover:bg-parchment-light text-charcoal text-xs font-dm font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-saffron"
              >
                <span>Clear Search</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
          </div>
        </div>
      )}

      {isSattvic && onSelectRegion && (
        <div className="space-y-2 pt-1">
          <p className="text-xs font-dm text-muted">Browse by state</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {SUGGESTED_REGIONS.map((region) => {
              const isCurrent = activeRegionLabel?.toLowerCase() === region.toLowerCase();
              return (
                <button
                  key={region}
                  type="button"
                  data-testid={`empty-region-btn-${region.toLowerCase()}`}
                  aria-pressed={isCurrent}
                  onClick={() => onSelectRegion(isCurrent ? 'all' : region)}
                  className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-dm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-saffron ${
                    isCurrent
                      ? 'border-saffron bg-saffron text-white'
                      : 'border-gold/40 bg-parchment-light hover:bg-parchment text-charcoal'
                  }`}
                >
                  {region}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          data-testid="empty-reset-filters-btn"
          onClick={onClearFilters}
          className="min-h-[44px] px-6 py-2.5 rounded-xl bg-saffron hover:bg-saffron-dark text-white font-dm text-xs font-bold transition-colors shadow-sm cursor-pointer inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-saffron"
        >
          <FilterX className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset All Filters</span>
        </button>
      </div>
    </div>
  );
};



