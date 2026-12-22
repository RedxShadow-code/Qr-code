import React, { useState, useRef, useEffect } from 'react';
import { MapPin, ChevronDown, Check, Clock, Navigation } from 'lucide-react';
import { DEFAULT_BRANCHES, BranchLocation } from '../../utils/geoUtils';
import { useOptionalMenu } from '../../context/MenuContext';
import { triggerHaptic } from '../../utils/haptics';

interface HeaderOutletSwitcherProps {
  /** Compact variant fits tighter bars like DemoTopNavBar */
  compact?: boolean;
  /** Optional callback to open the full interactive GPS / Maps locator modal */
  onOpenMapLocator?: () => void;
  /** Full-width style for mobile navigation drawers */
  fullWidth?: boolean;
  /** Callback after selecting a location (e.g., to close mobile drawer) */
  onSelectLocation?: (branch: BranchLocation) => void;
}

export const HeaderOutletSwitcher: React.FC<HeaderOutletSwitcherProps> = ({
  compact = false,
  onOpenMapLocator,
  fullWidth = false,
  onSelectLocation,
}) => {
  const menuCtx = useOptionalMenu();
  const branches: BranchLocation[] =
    menuCtx?.branches && menuCtx.branches.length > 0 ? menuCtx.branches : DEFAULT_BRANCHES;

  const [fallbackBranchId, setFallbackBranchId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('active_operating_branch_id');
      if (saved && branches.some((b) => b.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return branches[0]?.id || 'gachibowli-flagship';
  });

  const activeBranchId = menuCtx?.activeBranchId || fallbackBranchId;
  const activeBranch =
    branches.find((b) => b.id === activeBranchId) || branches[0];

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleChooseBranch = (branch: BranchLocation) => {
    if (menuCtx?.setActiveBranchId) {
      menuCtx.setActiveBranchId(branch.id);
    } else {
      setFallbackBranchId(branch.id);
      try {
        localStorage.setItem('active_operating_branch_id', branch.id);
      } catch {
        // ignore
      }
    }
    triggerHaptic('light');
    setIsOpen(false);
    if (onSelectLocation) {
      onSelectLocation(branch);
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? 'w-full' : 'shrink-0'}`}
      data-testid="header-outlet-switcher"
    >
      <button
        type="button"
        id={compact ? 'demo-location-selector-btn' : 'header-location-selector-btn'}
        data-testid="header-location-selector-btn"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Select operating location: currently ${activeBranch.shortLabel}`}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`inline-flex items-center justify-between gap-1.5 rounded-xl border transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600 ${
          fullWidth
            ? 'w-full px-3.5 py-2.5 bg-warm-50 border-warm-200 text-warm-900 text-xs font-dm font-semibold'
            : compact
            ? 'px-2.5 py-1.5 bg-white hover:bg-warm-50 border-gold/35 text-charcoal text-xs font-dm font-bold shadow-2xs'
            : 'px-2.5 sm:px-3 py-1.5 sm:py-2 bg-white hover:bg-warm-50 border-stone-300/80 text-stone-800 text-xs font-dm font-bold shadow-2xs'
        }`}
        title={`Switch operating outlet (${branches.map((b) => b.shortLabel).join(', ')})`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <MapPin className="w-3.5 h-3.5 text-saffron-600 shrink-0" strokeWidth={2.2} />
          <span className="truncate max-w-[105px] sm:max-w-[130px]">
            {activeBranch.shortLabel}
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-warm-500 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-saffron-600' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label="Operating Outlet Locations"
          data-testid="header-outlet-listbox"
          className={`absolute ${
            fullWidth ? 'left-0 right-0' : 'right-0 sm:left-0 w-72'
          } top-full mt-2 bg-white rounded-2xl border border-warm-200 shadow-xl py-2 z-50 text-left`}
        >
          <div className="px-3.5 py-1.5 border-b border-warm-100 flex items-center justify-between">
            <span className="text-[10px] font-dm font-bold uppercase tracking-[0.18em] text-warm-500">
              Hyderabad Operating Outlets
            </span>
            <span className="text-[10px] font-dm font-semibold text-saffron-600 tabular-nums">
              {branches.length} Locations
            </span>
          </div>

          <div className="p-1.5 space-y-1">
            {branches.map((branch) => {
              const isSelected = branch.id === activeBranch.id;
              return (
                <button
                  key={branch.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-testid={`outlet-option-${branch.id}`}
                  onClick={() => handleChooseBranch(branch)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl flex items-start justify-between gap-2.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-saffron-50 text-warm-900 border border-saffron-200'
                      : 'hover:bg-warm-50 text-warm-800 border border-transparent'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-dm text-xs font-bold text-warm-900 truncate">
                        {branch.shortLabel}
                      </span>
                      {branch.isFlagship && (
                        <span className="text-[10px] font-dm font-semibold text-saffron-700">
                          · Flagship
                        </span>
                      )}
                    </div>
                    <p className="font-dm text-[11px] text-warm-600 truncate">
                      {branch.address}
                    </p>
                    <p className="font-dm text-[10px] text-warm-500 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-saffron-500 shrink-0" />
                      <span className="truncate">{branch.hours}</span>
                    </p>
                  </div>

                  {isSelected && (
                    <Check className="w-4 h-4 text-saffron-600 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>

          {onOpenMapLocator && (
            <div className="px-2 pt-1.5 mt-1 border-t border-warm-100">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenMapLocator();
                }}
                className="w-full px-3 py-2 rounded-xl bg-warm-50 hover:bg-saffron-50 text-warm-900 hover:text-saffron-700 text-xs font-dm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5 text-saffron-600" />
                <span>View Map &amp; Distance</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
