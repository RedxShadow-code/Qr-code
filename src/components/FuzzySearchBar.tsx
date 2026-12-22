import React, { useRef, useEffect, useMemo } from 'react';
import { Search, X, Sparkles, Mic, SlidersHorizontal, Leaf, Wheat, Heart, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dish } from '../data/menuData';
import { matchesVisualDietaryFilter } from '../types/dietary';

interface FuzzySearchBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenVoiceAssistant?: () => void;
  hideVoiceButton?: boolean;
  resultCount?: number;
  totalCount?: number;
  activeFilterCount?: number;
  onToggleFiltersModal?: () => void;
  dishes?: Dish[];
  isSattvicOutlet?: boolean;
}

interface QuickChipDef {
  id: 'vegan' | 'gluten-free' | 'jain' | 'no-onion-garlic' | 'vrindavan' | 'sattvic';
  label: string;
  query: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  sattvicOnly?: boolean;
}

const QUICK_DIETARY_CHIPS: QuickChipDef[] = [
  { id: 'vegan', label: 'Vegan', query: 'vegan', icon: Leaf, color: 'text-amber-900 bg-amber-50 border-amber-200 hover:bg-amber-100' },
  { id: 'gluten-free', label: 'Gluten-Free', query: 'gluten-free', icon: Wheat, color: 'text-amber-800 bg-amber-50 border-amber-200 hover:bg-amber-100' },
  { id: 'jain', label: 'Jain Friendly', query: 'jain', icon: Heart, color: 'text-rose-800 bg-rose-50 border-rose-200 hover:bg-rose-100', sattvicOnly: true },
  { id: 'no-onion-garlic', label: 'No Onion Garlic', query: 'no-onion-garlic', icon: Sparkles, color: 'text-purple-800 bg-purple-50 border-purple-200 hover:bg-purple-100', sattvicOnly: true },
  { id: 'vrindavan', label: 'Vrindavan', query: 'vrindavan', icon: Tag, color: 'text-blue-800 bg-blue-50 border-blue-200 hover:bg-blue-100', sattvicOnly: true },
  { id: 'sattvic', label: 'Sattvic', query: 'sattvic', icon: Leaf, color: 'text-charcoal bg-parchment border-gold/40 hover:bg-gold/15', sattvicOnly: true },
];

export const FuzzySearchBar: React.FC<FuzzySearchBarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenVoiceAssistant,
  hideVoiceButton = false,
  resultCount,
  totalCount,
  activeFilterCount = 0,
  onToggleFiltersModal,
  dishes,
  isSattvicOutlet = true,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleQuickChips = useMemo(() => {
    if (!dishes || dishes.length === 0) {
      return isSattvicOutlet ? QUICK_DIETARY_CHIPS : [];
    }
    const activeDishes = dishes.filter((d) => d.isActive !== false);
    return QUICK_DIETARY_CHIPS.filter((chip) => {
      if (chip.sattvicOnly && !isSattvicOutlet) return false;
      return activeDishes.some((dish) => {
        const lowerTags = (dish.tags || []).map((t) => String(t).toLowerCase());
        const lowerRegion = String(dish.region || '').toLowerCase();
        if (chip.id === 'vegan') return matchesVisualDietaryFilter(dish, 'vegan');
        if (chip.id === 'gluten-free') return matchesVisualDietaryFilter(dish, 'gluten-free');
        if (chip.id === 'jain') return matchesVisualDietaryFilter(dish, 'jain');
        if (chip.id === 'sattvic') return matchesVisualDietaryFilter(dish, 'sattvic');
        if (chip.id === 'no-onion-garlic') return lowerTags.includes('no-onion-garlic');
        if (chip.id === 'vrindavan') return lowerRegion.includes('vrindavan') || lowerTags.includes('vrindavan');
        return false;
      });
    });
  }, [dishes, isSattvicOutlet]);

  // Keyboard shortcut: '/' focuses search, 'Escape' clears
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== inputRef.current && !(document.activeElement instanceof HTMLInputElement) && !(document.activeElement instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        inputRef.current?.focus();
      } else if (e.key === 'Escape' && document.activeElement === inputRef.current) {
        onSearchChange('');
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSearchChange]);

  const handleChipClick = (chipQuery: string) => {
    if (searchQuery.toLowerCase().includes(chipQuery.toLowerCase())) {
      // Toggle off
      onSearchChange('');
    } else {
      onSearchChange(chipQuery);
    }
  };

  const isSearching = searchQuery.trim().length > 0;

  return (
    <div id="fuzzy-search-bar" className="w-full max-w-2xl mx-auto space-y-2">
      {/* Search Input Shell */}
      <div className="relative flex items-center gap-2">
        <div className="relative flex-grow group">
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={
              visibleQuickChips.length > 0
                ? `Search dishes by name, origin, or tag (e.g. '${visibleQuickChips[0].query}')...`
                : 'Search dishes by name, course, or specialty...'
            }
            className="w-full pl-11 pr-14 py-2.5 bg-white border border-gold/45 rounded-full font-dm text-xs sm:text-sm text-charcoal placeholder:text-muted/60 focus:outline-none focus:border-saffron focus:ring-2 focus:ring-saffron/15 shadow-xs transition-all"
          />

          {/* Left Magnifier Icon */}
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted group-focus-within:text-saffron-dark transition-colors">
            <Search className="w-4 h-4" />
          </div>

          {/* Right Action Icons (Clear + Keyboard Hint) */}
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {isSearching ? (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  inputRef.current?.focus();
                }}
                className="p-1 rounded-full text-muted hover:text-charcoal hover:bg-gold/10 transition-colors cursor-pointer"
                title="Clear Search"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span className="hidden sm:inline-block text-[10px] font-mono text-muted/60 bg-parchment-light px-1.5 py-0.5 rounded border border-gold/30">
                /
              </span>
            )}
          </div>
        </div>

        {/* Voice Assistant Microphone Button */}
        {onOpenVoiceAssistant && !hideVoiceButton && (
          <button
            type="button"
            id="voice-order-btn"
            onClick={onOpenVoiceAssistant}
            title="Speak to Order (Web Speech API)"
            className="relative px-3.5 sm:px-4 py-2.5 bg-charcoal hover:bg-saffron-dark text-white rounded-full border border-gold/40 shadow-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0 group"
          >
            <Mic className="w-4 h-4 text-amber-300 group-hover:text-white" />
            <span className="hidden md:inline font-dm text-xs font-bold text-white">Voice</span>
          </button>
        )}

        {/* Filter Toggle Button */}
        {onToggleFiltersModal && (
          <button
            type="button"
            onClick={onToggleFiltersModal}
            className={`p-3 rounded-full border shadow-sm transition-all cursor-pointer relative shrink-0 ${
              activeFilterCount > 0
                ? 'bg-saffron text-white border-saffron ring-2 ring-saffron/20'
                : 'bg-white text-charcoal border-gold/40 hover:bg-gold/10'
            }`}
            title="Dietary & Portion Filters"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-charcoal text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>

      {/* Quick Fuzzy Filter Chips (Only rendered for matching catalog tags) */}
      {visibleQuickChips.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          <span className="text-[11px] font-dm text-muted font-semibold uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-gold" />
            <span>Quick:</span>
          </span>
          {visibleQuickChips.map((chip) => {
            const ChipIcon = chip.icon;
            const isActive = searchQuery.toLowerCase().includes(chip.query);
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleChipClick(chip.query)}
                className={`px-3 py-1 rounded-full text-xs font-dm font-semibold border transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-charcoal text-white border-charcoal shadow-xs'
                    : chip.color
                }`}
              >
                <ChipIcon className="w-3 h-3" />
                <span>{chip.label}</span>
                {isActive && <X className="w-3 h-3 ml-0.5 hover:rotate-90 transition-transform" />}
              </button>
            );
          })}
        </div>
      )}

      {/* Real-time Match Status Banner */}
      <AnimatePresence>
        {isSearching && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center justify-between text-xs font-dm text-muted px-2"
          >
            <span>
              Showing <strong className="text-charcoal font-bold">{resultCount ?? 0}</strong> {resultCount === 1 ? 'dish' : 'dishes'} matching "{searchQuery}"
              {totalCount !== undefined && totalCount > 0 && ` (of ${totalCount} offerings)`}
            </span>
            <button
              onClick={() => onSearchChange('')}
              className="text-saffron hover:text-saffron-dark font-semibold underline cursor-pointer"
            >
              Reset search
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
