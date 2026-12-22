import React, { useMemo } from 'react';
import { Compass, Map as MapIcon, X } from 'lucide-react';
import type { Dish } from '../../data/menuData';

export interface RegionalJourneyFilterProps {
  dishes: Dish[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  onResetRegion: () => void;
  onOpenMap?: () => void;
  isRegionalMapEnabled?: boolean;
  thaliOnly?: boolean;
  onToggleThaliOnly?: () => void;
}

export interface RegionStat {
  region: string;
  slug: string;
  count: number;
}

export function slugifyRegion(region: string): string {
  return region
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function computeRegionStats(dishes: Dish[]): {
  regionStats: RegionStat[];
  totalActiveCount: number;
} {
  const countsMap = new Map<string, number>();
  let total = 0;

  dishes.forEach((dish) => {
    if (dish.isActive === false) return;
    total += 1;
    const cleanRegion = dish.region?.trim();
    if (!cleanRegion) return;
    countsMap.set(cleanRegion, (countsMap.get(cleanRegion) || 0) + 1);
  });

  const stats: RegionStat[] = Array.from(countsMap.entries())
    .map(([region, count]) => ({
      region,
      slug: slugifyRegion(region),
      count,
    }))
    .sort((a, b) => a.region.localeCompare(b.region));

  return { regionStats: stats, totalActiveCount: total };
}

const INDIAN_STATES_SET = new Set([
  'rajasthan', 'gujarat', 'kerala', 'uttar pradesh', 'tamil nadu', 'karnataka',
  'maharashtra', 'punjab', 'west bengal', 'bihar', 'odisha', 'assam', 'madhya pradesh',
  'andhra pradesh', 'telangana', 'delhi', 'old delhi', 'lucknow', 'hyderabad', 'north india', 'south india'
]);

export const RegionalJourneyFilter: React.FC<RegionalJourneyFilterProps> = ({
  dishes,
  selectedRegion,
  onSelectRegion,
  onResetRegion,
  onOpenMap,
  isRegionalMapEnabled = true,
  thaliOnly = false,
  onToggleThaliOnly,
}) => {
  const { regionStats, totalActiveCount } = useMemo(
    () => computeRegionStats(dishes),
    [dishes]
  );

  const hasThaliDishes = useMemo(
    () =>
      dishes.some((d) => {
        if (d.isActive === false) return false;
        const n = `${d.name || ''} ${d.subcategory || ''}`.toLowerCase();
        return n.includes('thali') || n.includes('sadya') || n.includes('platter');
      }),
    [dishes]
  );

  const isIndianRegionalMenu = useMemo(
    () => regionStats.some((stat) => INDIAN_STATES_SET.has(stat.region.toLowerCase())),
    [regionStats]
  );

  if (regionStats.length === 0) {
    return null;
  }

  return (
    <section
      id="regional-journey-filter"
      aria-label={isIndianRegionalMenu ? 'Regional Thali & Indian states filter' : 'Origin & specialty regions filter'}
      className="p-2.5 sm:p-3.5 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Compass className="w-3.5 h-3.5 text-saffron-dark shrink-0" />
          <div className="min-w-0 flex flex-wrap items-baseline gap-x-2">
            <h2 className="text-[11px] sm:text-xs font-dm font-bold uppercase tracking-wider text-charcoal">
              {isIndianRegionalMenu ? 'Regional Thali & State Filter' : 'Origin & Specialty Regions'}
            </h2>
            <span className="text-[11px] font-dm text-muted tabular-nums">
              {regionStats.length} {isIndianRegionalMenu ? 'States' : 'Regions'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {onToggleThaliOnly && hasThaliDishes && (
            <button
              type="button"
              id="regional-thali-only-btn"
              data-testid="regional-thali-only-toggle"
              aria-pressed={thaliOnly}
              onClick={onToggleThaliOnly}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                thaliOnly
                  ? 'bg-saffron text-white border-saffron shadow-xs'
                  : 'bg-parchment text-charcoal hover:bg-saffron-light/30 border-gold/30'
              }`}
            >
              <span>Thalis &amp; Platters Only</span>
            </button>
          )}

          {onOpenMap && isRegionalMapEnabled !== false && isIndianRegionalMenu && (
            <button
              type="button"
              id="open-regional-map-btn"
              onClick={onOpenMap}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold text-saffron-dark bg-saffron/10 hover:bg-saffron hover:text-white border border-saffron/30 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Regional Map</span>
            </button>
          )}

          {selectedRegion !== 'all' && (
            <button
              type="button"
              id="regional-journey-clear-btn"
              onClick={onResetRegion}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-xs font-dm font-semibold text-saffron-dark bg-saffron-light/40 hover:bg-saffron-light border border-saffron/25 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isIndianRegionalMenu ? 'Clear State' : 'Clear Region'}</span>
            </button>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label={isIndianRegionalMenu ? 'Filter dishes by Indian state' : 'Filter dishes by origin'}
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap"
      >
        <button
          type="button"
          id="regional-journey-toggle-all"
          data-region="all"
          aria-pressed={selectedRegion === 'all'}
          onClick={onResetRegion}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            selectedRegion === 'all'
              ? 'bg-charcoal text-white border-charcoal font-bold shadow-xs'
              : 'bg-parchment text-charcoal/85 border-gold/30 hover:border-charcoal/40 hover:bg-gold/10 font-medium'
          }`}
        >
          <span>{isIndianRegionalMenu ? 'All States' : 'All Origins'}</span>
          <span
            className={`text-[11px] tabular-nums ${
              selectedRegion === 'all' ? 'text-white/80' : 'text-muted'
            }`}
          >
            {totalActiveCount}
          </span>
        </button>

        {regionStats.map(({ region, slug, count }) => {
          const isSelected = selectedRegion.toLowerCase() === region.toLowerCase();
          return (
            <button
              key={region}
              type="button"
              id={`regional-journey-toggle-${slug}`}
              data-region={region}
              aria-pressed={isSelected}
              onClick={() => onSelectRegion(region)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-dm border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-saffron text-white border-saffron font-bold shadow-xs'
                  : 'bg-white text-charcoal/85 border-gold/30 hover:border-saffron/60 hover:bg-saffron-light/20 font-medium'
              }`}
            >
              <span>{region}</span>
              <span
                className={`text-[11px] tabular-nums ${
                  isSelected ? 'text-white/85' : 'text-muted'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
