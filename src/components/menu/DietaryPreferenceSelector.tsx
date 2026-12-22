import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Leaf, 
  WheatOff, 
  Nut, 
  Droplets, 
  Check, 
  X, 
  SlidersHorizontal, 
  Info, 
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { 
  DietaryPreference, 
  DIETARY_PREFERENCES, 
  DIETARY_PREFERENCE_CONFIGS,
  isDishCompliantWithPreference
} from '../../types/dietary';
import { triggerHaptic } from '../../utils/haptics';

interface DietaryPreferenceSelectorProps {
  className?: string;
  compact?: boolean;
  showCounts?: boolean;
}

export const DietaryPreferenceSelector: React.FC<DietaryPreferenceSelectorProps> = ({
  className = '',
  compact = false,
  showCounts = true
}) => {
  const { 
    dishes,
    selectedDietaryPreferences, 
    toggleDietaryPreference, 
    clearDietaryPreferences,
    isDishDietaryCompliant
  } = useMenu();

  const [showInfoModal, setShowInfoModal] = useState(false);

  // Compute compliant item count for each preference individually
  const preferenceCounts = React.useMemo(() => {
    const counts: Record<DietaryPreference, number> = {
      vegan: 0,
      'gluten-free': 0,
      'nut-free': 0,
      'low-oil': 0
    };
    dishes.forEach(dish => {
      if (dish.isActive === false) return;
      DIETARY_PREFERENCES.forEach(pref => {
        if (isDishCompliantWithPreference(dish, pref)) {
          counts[pref] += 1;
        }
      });
    });
    return counts;
  }, [dishes]);

  // Total currently visible/compliant dishes with current multi-selection
  const totalCompliantCount = React.useMemo(() => {
    return dishes.filter(d => d.isActive !== false && isDishDietaryCompliant(d)).length;
  }, [dishes, isDishDietaryCompliant]);

  const totalActiveDishes = React.useMemo(() => {
    return dishes.filter(d => d.isActive !== false).length;
  }, [dishes]);

  const hiddenCount = totalActiveDishes - totalCompliantCount;
  const hasActivePreferences = selectedDietaryPreferences.length > 0;

  const handleToggle = (pref: DietaryPreference) => {
    triggerHaptic('light');
    toggleDietaryPreference(pref);
  };

  const handleClear = () => {
    triggerHaptic('medium');
    clearDietaryPreferences();
  };

  // Render Lucide icon corresponding to preference
  const renderIcon = (iconName: string, isActive: boolean) => {
    const props = { className: `w-3.5 h-3.5 transition-transform duration-200 ${isActive ? 'scale-110' : ''}` };
    switch (iconName) {
      case 'Leaf':
        return <Leaf {...props} />;
      case 'WheatOff':
        return <WheatOff {...props} />;
      case 'Nut':
        return <Nut {...props} />;
      case 'Droplets':
        return <Droplets {...props} />;
      default:
        return <Sparkles {...props} />;
    }
  };

  const visiblePreferences = React.useMemo(
    () => DIETARY_PREFERENCES.filter((prefKey) => preferenceCounts[prefKey] > 0),
    [preferenceCounts]
  );

  if (visiblePreferences.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div
        id="dietary-preference-selector"
        className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap ${className}`}
        role="region"
        aria-label="Dietary preference and allergy filter selector"
      >
        <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
          <SlidersHorizontal className="w-3 h-3 text-saffron-dark" />
          <span>Allergens:</span>
        </span>

        {visiblePreferences.map((prefKey) => {
          const cfg = DIETARY_PREFERENCE_CONFIGS[prefKey];
          const isSelected = selectedDietaryPreferences.includes(prefKey);
          const count = preferenceCounts[prefKey];

          return (
            <button
              key={cfg.id}
              type="button"
              id={`dietary-filter-${cfg.id}`}
              onClick={() => handleToggle(cfg.id)}
              aria-pressed={isSelected}
              title={cfg.tagline}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-dm font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? 'bg-charcoal text-white border-charcoal shadow-2xs'
                  : 'bg-parchment/70 hover:bg-white text-charcoal border-gold/30 hover:border-saffron/50'
              }`}
            >
              {renderIcon(cfg.icon, isSelected)}
              <span>{cfg.label}</span>
              {showCounts && (
                <span
                  className={`text-[10px] px-1 rounded tabular-nums ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-white text-muted'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowInfoModal(true)}
          className="p-1 text-muted hover:text-charcoal rounded-lg hover:bg-parchment transition-colors cursor-pointer shrink-0"
          title="View Dietary Preparation and Allergen Information"
          aria-label="View Dietary Info"
        >
          <Info className="w-3.5 h-3.5" />
        </button>

        {hasActivePreferences && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-dm font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Reset all dietary preferences"
          >
            <X className="w-3 h-3" />
            <span>Clear ({selectedDietaryPreferences.length})</span>
          </button>
        )}

        {/* Informational Modal for Dietary Standards */}
        <AnimatePresence>
          {showInfoModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-xs">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-2xl max-w-md w-full p-5 border border-gold shadow-xl max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between pb-3 border-b border-gold/20 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-saffron-light/40 flex items-center justify-center text-saffron-dark">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-yatra text-lg text-charcoal">Kitchen Dietary Standards</h3>
                      <p className="text-xs text-muted font-dm">Transparent preparation guidelines</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInfoModal(false)}
                    className="p-1 rounded-lg text-muted hover:text-charcoal hover:bg-parchment"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-3.5 text-xs font-dm">
                  {DIETARY_PREFERENCES.map(key => {
                    const cfg = DIETARY_PREFERENCE_CONFIGS[key];
                    return (
                      <div key={key} className="p-3 rounded-xl bg-parchment/60 border border-gold/20">
                        <div className="flex items-center gap-2 font-bold text-charcoal mb-1">
                          {renderIcon(cfg.icon, false)}
                          <span>{cfg.label}</span>
                          <span className="text-muted font-normal">({cfg.hindiLabel})</span>
                        </div>
                        <p className="text-muted leading-relaxed">
                          {cfg.description}
                        </p>
                      </div>
                    );
                  })}

                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] leading-relaxed">
                    <strong>Allergy Cross-Contact Notice:</strong> While we follow separated preparation protocols, please notify table staff of severe airborne or contact allergies.
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gold/20 text-right">
                  <button
                    type="button"
                    onClick={() => setShowInfoModal(false)}
                    className="px-4 py-2 bg-saffron text-white rounded-xl font-dm text-xs font-bold hover:bg-saffron-dark transition-colors cursor-pointer"
                  >
                    Understood
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div 
      id="dietary-preference-selector"
      className={`bg-white/95 rounded-2xl border border-gold/40 shadow-xs backdrop-blur-xs p-3 sm:p-3.5 transition-all ${className}`}
      role="region"
      aria-label="Dietary preference and allergy filter selector"
    >
      {/* Header bar with title, active count status, and clear button */}
      <div className="flex items-center justify-between gap-2 mb-2.5 pb-2 border-b border-gold/20">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-saffron-light/50 flex items-center justify-center text-saffron-dark">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-dm font-bold text-xs sm:text-sm text-charcoal tracking-tight">
                Dietary Preferences &amp; Allergens
              </span>
              {hasActivePreferences && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-dm font-bold bg-saffron/15 text-saffron-dark border border-saffron/30">
                  {selectedDietaryPreferences.length} Active Filter{selectedDietaryPreferences.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <p className="text-[11px] font-cormorant italic text-muted hidden sm:block">
              Select your dining requirements to dynamically hide non-compliant dishes
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Info Modal Trigger */}
          <button
            type="button"
            onClick={() => setShowInfoModal(true)}
            className="p-1 text-muted hover:text-charcoal rounded-lg hover:bg-parchment transition-colors cursor-pointer"
            title="View Dietary Preparation and Allergen Information"
            aria-label="View Dietary Info"
          >
            <Info className="w-4 h-4" />
          </button>

          {/* Clear Filters Button */}
          {hasActivePreferences && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-dm font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors cursor-pointer active:scale-95"
              title="Reset all dietary preferences"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive Dietary Preference Filter Buttons */}
      <div 
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        role="group"
        aria-label="Dietary filters"
      >
        {visiblePreferences.map((prefKey) => {
          const cfg = DIETARY_PREFERENCE_CONFIGS[prefKey];
          const isSelected = selectedDietaryPreferences.includes(prefKey);
          const count = preferenceCounts[prefKey];

          return (
            <button
              key={cfg.id}
              type="button"
              id={`dietary-filter-${cfg.id}`}
              onClick={() => handleToggle(cfg.id)}
              aria-pressed={isSelected}
              className={`group relative flex flex-col justify-between p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer select-none ${
                isSelected
                  ? `${cfg.themeColor.activeBg} ${cfg.themeColor.activeText} ${cfg.themeColor.activeBorder} shadow-sm ring-2 ring-gold/40 scale-[1.01]`
                  : 'bg-parchment/60 hover:bg-white text-charcoal border-gold/30 hover:border-gold hover:shadow-xs'
              }`}
            >
              {/* Top row: Icon, Label, and Selected Check Indicator */}
              <div className="flex items-center justify-between w-full mb-1">
                <div className="flex items-center gap-1.5">
                  <span className={`p-1 rounded-md ${isSelected ? 'bg-white/20 text-white' : 'bg-white text-charcoal shadow-2xs border border-gold/20'}`}>
                    {renderIcon(cfg.icon, isSelected)}
                  </span>
                  <span className="font-dm font-bold text-xs tracking-tight">
                    {cfg.label}
                  </span>
                </div>

                {isSelected ? (
                  <span className="w-4 h-4 rounded-full bg-white/30 flex items-center justify-center text-white shrink-0">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : (
                  showCounts && (
                    <span className="text-[10px] font-dm font-semibold text-muted bg-white/80 px-1.5 py-0.5 rounded-md border border-gold/20">
                      {count}
                    </span>
                  )
                )}
              </div>

              {/* Sub-label / Tagline */}
              <div className="flex items-center justify-between w-full mt-0.5">
                <span className={`text-[10px] font-dm truncate ${isSelected ? 'text-white/85' : 'text-muted'}`}>
                  {cfg.tagline}
                </span>

                {isSelected && showCounts && (
                  <span className="text-[9px] font-dm font-bold bg-white/20 px-1.5 py-0.2 rounded-full text-white shrink-0 ml-1">
                    {count} items
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Dynamic Filter Status Banner when any filter is active */}
      <AnimatePresence>
        {hasActivePreferences && (
          <motion.div
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 10 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="p-2.5 bg-amber-50/80 border border-amber-200/80 rounded-xl flex items-center justify-between gap-2 text-xs font-dm text-amber-950">
              <div className="flex items-center gap-2 truncate">
                <ShieldCheck className="w-4 h-4 text-saffron-dark shrink-0" />
                <span className="truncate">
                  Hiding non-compliant items · <strong className="text-charcoal font-bold">{totalCompliantCount}</strong> of {totalActiveDishes} offerings match your selection
                  {hiddenCount > 0 && <span className="text-amber-800/80 ml-1">({hiddenCount} hidden)</span>}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClear}
                className="shrink-0 text-[11px] font-bold text-amber-900 underline hover:text-charcoal cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Informational Modal for Dietary Standards */}
      <AnimatePresence>
        {showInfoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full p-5 border border-gold shadow-xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gold/20 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-saffron-light/40 flex items-center justify-center text-saffron-dark">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-yatra text-lg text-charcoal">Kitchen Dietary Standards</h3>
                    <p className="text-xs text-muted font-dm">Transparent preparation guidelines</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInfoModal(false)}
                  className="p-1 rounded-lg text-muted hover:text-charcoal hover:bg-parchment"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 text-xs font-dm">
                {DIETARY_PREFERENCES.map(key => {
                  const cfg = DIETARY_PREFERENCE_CONFIGS[key];
                  return (
                    <div key={key} className="p-3 rounded-xl bg-parchment/60 border border-gold/20">
                      <div className="flex items-center gap-2 font-bold text-charcoal mb-1">
                        {renderIcon(cfg.icon, false)}
                        <span>{cfg.label}</span>
                        <span className="text-muted font-normal">({cfg.hindiLabel})</span>
                      </div>
                      <p className="text-muted leading-relaxed">
                        {cfg.description}
                      </p>
                    </div>
                  );
                })}

                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-[11px] leading-relaxed">
                  <strong>Allergy Cross-Contact Notice:</strong> While our kitchen follows separated preparation protocols for tagged items, please notify floor staff of severe airborne or contact allergies.
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gold/20 text-right">
                <button
                  type="button"
                  onClick={() => setShowInfoModal(false)}
                  className="px-4 py-2 bg-saffron text-white rounded-xl font-dm text-xs font-bold hover:bg-saffron-dark transition-colors cursor-pointer"
                >
                  Understood
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
