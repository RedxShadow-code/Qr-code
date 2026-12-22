import React, { useMemo } from 'react';
import { FEATURED_INDIAN_STATES } from '../../data/thaliCustomizerData';

export interface RegionStat {
  region: string;
  count: number;
}

interface RegionalCuisineQuickFilterBarProps {
  regionStats: RegionStat[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
}

/**
 * Horizontal mobile-friendly regional state filter bar.
 * Surfaces Rajasthan, Gujarat, Punjab, and Maharashtra first followed by remaining outlet regions.
 */
export const RegionalCuisineQuickFilterBar: React.FC<RegionalCuisineQuickFilterBarProps> = ({
  regionStats,
  selectedRegion,
  onSelectRegion,
}) => {
  const orderedRegions = useMemo(() => {
    const featuredAvailable = FEATURED_INDIAN_STATES.filter((st) =>
      regionStats.some((r) => r.region.toLowerCase() === st.toLowerCase())
    );
    return Array.from(new Set([...featuredAvailable, ...regionStats.map((r) => r.region)]));
  }, [regionStats]);

  if (orderedRegions.length === 0) return null;

  return (
    <div
      id="regional-cuisine-quick-filter"
      data-testid="regional-cuisine-quick-filter"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3"
    >
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <span className="text-xs font-dm font-semibold text-muted whitespace-nowrap shrink-0 mr-1">
          Browse by State:
        </span>
        <button
          type="button"
          data-testid="quick-region-all"
          aria-pressed={selectedRegion === 'all'}
          onClick={() => onSelectRegion('all')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-dm font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-saffron ${
            selectedRegion === 'all'
              ? 'bg-charcoal text-white border-charcoal'
              : 'bg-white text-charcoal border-gold/30 hover:border-saffron/60'
          }`}
        >
          All States
        </button>
        {orderedRegions.map((regionName) => {
          const isSelected = selectedRegion.toLowerCase() === regionName.toLowerCase();
          const stat = regionStats.find(
            (r) => r.region.toLowerCase() === regionName.toLowerCase()
          );
          const slug = regionName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

          return (
            <button
              key={regionName}
              type="button"
              data-testid={`quick-region-${slug}`}
              aria-pressed={isSelected}
              onClick={() => onSelectRegion(isSelected ? 'all' : regionName)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-dm font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors inline-flex items-center gap-1.5 focus-visible:outline-2 focus-visible:outline-saffron ${
                isSelected
                  ? 'bg-saffron text-white border-saffron shadow-2xs'
                  : 'bg-white text-charcoal border-gold/30 hover:border-saffron/60 hover:bg-parchment-light'
              }`}
            >
              <span>{regionName}</span>
              {stat && (
                <span
                  className={`text-[11px] tabular-nums ${
                    isSelected ? 'text-white/85' : 'text-muted'
                  }`}
                >
                  {stat.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
