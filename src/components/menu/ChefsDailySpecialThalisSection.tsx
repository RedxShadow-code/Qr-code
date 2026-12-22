import React, { useMemo, useState } from 'react';
import { Check, ShoppingBag, SlidersHorizontal, MapPin } from 'lucide-react';
import {
  DAILY_SPECIAL_SATTVIC_THALIS,
  DailySpecialThali,
  THALI_SLOT_OPTIONS,
  ThaliSlotKey,
} from '../../data/thaliCustomizerData';
import { useCart } from '../../context/CartContext';
import { useCurrencyStore } from '../../utils/currencyStore';
import { triggerHaptic } from '../../utils/haptics';
import { OptimizedImage } from '../common/OptimizedImage';
import { BRAND_ASSETS } from '../../utils/brandAssets';
import type { VisualDietaryLabelId } from '../../types/dietary';
import {
  CORE_DIETARY_TAG_IDS,
  CoreDietaryTagId,
  DietaryBadgeTag,
  DietaryQuickToggleBar,
} from './DietaryBadgeTag';

interface ChefsDailySpecialThalisSectionProps {
  selectedRegion?: string;
  isOrderable?: boolean;
  activeDietaryFilters?: VisualDietaryLabelId[];
  onToggleDietaryFilter?: (id: VisualDietaryLabelId) => void;
  onClearDietaryFilters?: () => void;
  onCustomizeThali: (thali?: DailySpecialThali | null) => void;
  onShowAllRegions?: () => void;
}

export const ChefsDailySpecialThalisSection: React.FC<ChefsDailySpecialThalisSectionProps> = ({
  selectedRegion = 'all',
  isOrderable = true,
  activeDietaryFilters,
  onToggleDietaryFilter,
  onClearDietaryFilters,
  onCustomizeThali,
  onShowAllRegions,
}) => {
  const { addToCart } = useCart();
  const { formatMenuPrice } = useCurrencyStore();
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [localDietaryFilters, setLocalDietaryFilters] = useState<CoreDietaryTagId[]>([]);

  const isControlled = Array.isArray(activeDietaryFilters) && typeof onToggleDietaryFilter === 'function';

  const activeCoreFilters = useMemo<CoreDietaryTagId[]>(() => {
    const source = isControlled ? activeDietaryFilters! : localDietaryFilters;
    return CORE_DIETARY_TAG_IDS.filter((id) => source.includes(id));
  }, [isControlled, activeDietaryFilters, localDietaryFilters]);

  const handleToggleTag = (id: CoreDietaryTagId) => {
    if (isControlled && onToggleDietaryFilter) {
      onToggleDietaryFilter(id);
      return;
    }
    setLocalDietaryFilters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleClearTags = () => {
    if (isControlled && onClearDietaryFilters) {
      onClearDietaryFilters();
      return;
    }
    if (isControlled && onToggleDietaryFilter) {
      activeCoreFilters.forEach((id) => onToggleDietaryFilter(id));
      return;
    }
    setLocalDietaryFilters([]);
  };

  const dietaryCounts = useMemo<Record<CoreDietaryTagId, number>>(() => {
    const counts: Record<CoreDietaryTagId, number> = { jain: 0, vegan: 0, 'gluten-free': 0 };
    DAILY_SPECIAL_SATTVIC_THALIS.forEach((thali) => {
      CORE_DIETARY_TAG_IDS.forEach((id) => {
        if (thali.dietaryTags.includes(id)) counts[id] += 1;
      });
    });
    return counts;
  }, []);

  const isRegionFiltered = Boolean(selectedRegion && selectedRegion !== 'all');
  const isDietaryFiltered = activeCoreFilters.length > 0;

  const matchingDietaryThalis = isDietaryFiltered
    ? DAILY_SPECIAL_SATTVIC_THALIS.filter((item) =>
        activeCoreFilters.every((id) => item.dietaryTags.includes(id))
      )
    : DAILY_SPECIAL_SATTVIC_THALIS;

  const matchingRegionAndDietaryThalis = isRegionFiltered
    ? matchingDietaryThalis.filter(
        (item) => item.region.toLowerCase() === selectedRegion.toLowerCase()
      )
    : matchingDietaryThalis;

  const hasExactRegionMatch = matchingRegionAndDietaryThalis.length > 0;
  const displayedThalis =
    hasExactRegionMatch
      ? matchingRegionAndDietaryThalis
      : isDietaryFiltered
        ? matchingDietaryThalis
        : DAILY_SPECIAL_SATTVIC_THALIS;

  const handleQuickAdd = (thali: DailySpecialThali) => {
    if (!isOrderable) {
      onCustomizeThali(thali);
      return;
    }
    triggerHaptic('light');
    const components = (Object.keys(THALI_SLOT_OPTIONS) as ThaliSlotKey[]).map((slot) => {
      const opt = THALI_SLOT_OPTIONS[slot].find((o) => o.id === thali.defaultSelections[slot]);
      return {
        name: opt ? opt.name : slot,
        countAdjustment: 0,
        extraPrice: 0,
      };
    });

    addToCart({
      dishId: thali.id,
      name: thali.name,
      region: thali.region,
      basePrice: thali.basePrice,
      quantity: 1,
      components,
      specialRequest: thali.dietaryLine,
    });

    setRecentlyAddedId(thali.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === thali.id ? null : curr));
    }, 1500);
  };

  return (
    <section
      id="chefs-daily-special-thalis"
      aria-labelledby="chefs-daily-special-heading"
      data-testid="chefs-daily-special-thalis"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-gold/25">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-dm text-muted">
            Freshly plated daily · Pure vegetarian · No onion or garlic
          </p>
          <h2
            id="chefs-daily-special-heading"
            className="font-yatra text-2xl sm:text-3xl text-charcoal tracking-tight [text-wrap:balance]"
          >
            Chef&apos;s Daily Special Sattvic Thalis
          </h2>
          <p className="text-sm font-dm text-muted leading-relaxed">
            Seasonal regional platters served hot from the temple-style kitchen, ready to customize
            with your choice of bread, dal, sabzi, and dessert.
          </p>
        </div>

        <button
          type="button"
          data-testid="build-custom-thali-btn"
          onClick={() => onCustomizeThali(null)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-charcoal hover:bg-forest-dark text-white text-xs font-dm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Build Your Own Thali</span>
        </button>
      </div>

      {/* Instant Jain, Vegan & Gluten-Free Dietary Toggle Bar for Thalis */}
      <div className="pt-3 flex flex-wrap items-center justify-between gap-2">
        <DietaryQuickToggleBar
          activeFilters={activeCoreFilters}
          onToggle={handleToggleTag}
          onClear={handleClearTags}
          counts={dietaryCounts}
          label="Filter Thalis:"
          testIdPrefix="thali-dietary-toggle"
        />
        <span className="text-xs font-dm text-muted tabular-nums">
          {displayedThalis.length} {displayedThalis.length === 1 ? 'thali' : 'thalis'} shown
        </span>
      </div>

      {isRegionFiltered && !hasExactRegionMatch && (
        <div
          data-testid="thali-region-empty-notice"
          className="mt-4 px-4 py-3 rounded-xl bg-parchment-light border border-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-dm text-charcoal"
        >
          <p className="flex items-start sm:items-center gap-2 leading-relaxed">
            <MapPin className="w-4 h-4 text-saffron-dark shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <span>
              No dedicated daily special thali for <strong>{selectedRegion}</strong>
              {isDietaryFiltered ? ' with the selected dietary tags' : ''} today. Showing matching
              daily specials below — or customize your own combination.
            </span>
          </p>
          {onShowAllRegions && (
            <button
              type="button"
              onClick={onShowAllRegions}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-gold/40 bg-white hover:bg-parchment text-charcoal font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Show All Regions
            </button>
          )}
        </div>
      )}

      {displayedThalis.length === 0 ? (
        <div
          data-testid="thali-dietary-empty-state"
          className="mt-6 p-8 rounded-2xl bg-parchment-light border border-gold/30 text-center space-y-3"
        >
          <p className="font-yatra text-lg text-charcoal">
            No daily special thali matches all selected dietary tags together
          </p>
          <p className="text-xs font-dm text-muted max-w-md mx-auto">
            Try removing one dietary filter or customize your own thali with your preferred bread,
            dal, sabzi, and dessert.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleClearTags}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-charcoal hover:bg-forest-dark text-white text-xs font-dm font-bold cursor-pointer transition-colors"
            >
              Reset Dietary Filters
            </button>
            <button
              type="button"
              onClick={() => onCustomizeThali(null)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-gold/40 bg-white hover:bg-parchment text-charcoal text-xs font-dm font-bold cursor-pointer transition-colors"
            >
              Build Custom Thali
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 pt-5">
          {displayedThalis.map((thali, idx) => {
            const isAdded = recentlyAddedId === thali.id;

            return (
              <article
                key={thali.id}
                data-testid={`special-thali-card-${thali.id}`}
                data-thali-card="true"
                className="group bg-white border border-gold/30 rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-200 ease-out hover:scale-[1.02] hover:-translate-y-1 hover:shadow-xl hover:border-saffron/50 motion-reduce:transform-none motion-reduce:transition-none"
              >
                <div>
                  {/* 4:3 Responsive Imagery with shimmer placeholder & two-stage fallback */}
                  <div className="relative aspect-[4/3] w-full bg-parchment overflow-hidden">
                    <OptimizedImage
                      src={thali.image}
                      alt={thali.name}
                      fallbackSrc={BRAND_ASSETS.thaliHero}
                      fallbackLabel={thali.name}
                      targetWidth={640}
                      targetHeight={480}
                      priority={idx === 0}
                      sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 25vw"
                      className="transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transform-none"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />
                    <p className="absolute bottom-3 left-4 right-4 text-xs font-dm text-white/95 flex items-center justify-between gap-2">
                      <span className="font-semibold">{thali.region}</span>
                      <span className="opacity-90">{thali.servingWindow}</span>
                    </p>
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2.5">
                    {/* Distinct Jain / Vegan / Gluten-Free indicator tags (clickable to toggle filter) */}
                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      data-testid={`thali-dietary-tags-${thali.id}`}
                    >
                      {thali.dietaryTags.map((tagId) => (
                        <DietaryBadgeTag
                          key={tagId}
                          id={tagId}
                          active={activeCoreFilters.includes(tagId)}
                          onClick={handleToggleTag}
                          testId={`thali-card-${thali.id}-tag-${tagId}`}
                        />
                      ))}
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-yatra text-base sm:text-lg text-charcoal leading-snug group-hover:text-saffron-dark transition-colors">
                        {thali.name}
                      </h3>
                      <span className="font-dm text-base font-bold text-charcoal tabular-nums whitespace-nowrap shrink-0">
                        {formatMenuPrice(thali.basePrice)}
                      </span>
                    </div>
                    <p className="text-xs font-dm text-muted leading-relaxed">
                      {thali.subtitle}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="px-4 pb-4 pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    data-testid={`customize-thali-btn-${thali.id}`}
                    onClick={() => onCustomizeThali(thali)}
                    className="flex-1 min-h-[42px] px-2.5 py-2 rounded-xl border border-gold/40 bg-parchment-light hover:bg-parchment text-charcoal text-xs font-dm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-saffron"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-saffron-dark shrink-0" aria-hidden="true" />
                    <span>Customize</span>
                  </button>
                  <button
                    type="button"
                    data-testid={`add-special-thali-btn-${thali.id}`}
                    onClick={() => handleQuickAdd(thali)}
                    className={`flex-1 min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-dm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-saffron ${
                      isAdded
                        ? 'bg-forest text-white'
                        : 'bg-saffron hover:bg-saffron-dark text-white'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{isOrderable ? 'Add' : 'Options'}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
