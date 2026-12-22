import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, ShoppingBag, X } from 'lucide-react';
import {
  DailySpecialThali,
  FEATURED_INDIAN_STATES,
  THALI_PORTION_OPTIONS,
  THALI_REGION_PRESETS,
  THALI_SLOT_OPTIONS,
  ThaliPortionOption,
  ThaliRegionPreset,
  ThaliSlotKey,
  computeCustomThaliTotal,
} from '../../data/thaliCustomizerData';
import { useCart } from '../../context/CartContext';
import { useCurrencyStore } from '../../utils/currencyStore';
import { useToast } from '../../context/ToastContext';
import { triggerHaptic } from '../../utils/haptics';

interface ThaliCustomizerModalProps {
  isOpen: boolean;
  initialThali?: DailySpecialThali | null;
  isOrderable?: boolean;
  onClose: () => void;
}

const SLOT_META: { key: ThaliSlotKey; title: string; subtitle: string }[] = [
  { key: 'bread', title: '1. Regional Bread', subtitle: 'Pick one freshly prepared flatbread' },
  { key: 'dal', title: '2. Dal & Lentil', subtitle: 'Pick one slow-simmered dal' },
  { key: 'sabzi', title: '3. Seasonal Sabzi', subtitle: 'Pick one regional vegetable curry' },
  { key: 'dessert', title: '4. Traditional Dessert', subtitle: 'Finish with a regional sweet' },
];

const DEFAULT_BASE_PRICE = 240;

export const ThaliCustomizerModal: React.FC<ThaliCustomizerModalProps> = ({
  isOpen,
  initialThali,
  isOrderable = true,
  onClose,
}) => {
  const { addToCart } = useCart();
  const { formatMenuPrice } = useCurrencyStore();
  const toast = useToast();

  const [selections, setSelections] = useState<Record<ThaliSlotKey, string>>(
    () => initialThali?.defaultSelections || THALI_REGION_PRESETS.Rajasthan.selections
  );
  const [portionId, setPortionId] = useState<ThaliPortionOption['id']>('standard');
  const [activePreset, setActivePreset] = useState<ThaliRegionPreset | null>('Rajasthan');
  const [specialNote, setSpecialNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const nextSelections =
      initialThali?.defaultSelections || THALI_REGION_PRESETS.Rajasthan.selections;
    setSelections(nextSelections);
    setPortionId('standard');
    setSpecialNote('');
    const matchedPreset = FEATURED_INDIAN_STATES.find((state) => state === initialThali?.region);
    setActivePreset(matchedPreset || 'Rajasthan');
  }, [isOpen, initialThali]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const basePrice = initialThali?.basePrice ?? DEFAULT_BASE_PRICE;
  const totalPrice = useMemo(
    () => computeCustomThaliTotal(basePrice, selections, portionId),
    [basePrice, selections, portionId]
  );

  const selectedLabels = useMemo(() => {
    return SLOT_META.map(({ key }) => {
      const found = THALI_SLOT_OPTIONS[key].find((opt) => opt.id === selections[key]);
      return found?.name || '';
    }).filter(Boolean);
  }, [selections]);

  const handleApplyPreset = (preset: ThaliRegionPreset) => {
    setActivePreset(preset);
    setSelections(THALI_REGION_PRESETS[preset].selections);
  };

  const handlePickOption = (slot: ThaliSlotKey, optionId: string) => {
    setActivePreset(null);
    setSelections((prev) => ({ ...prev, [slot]: optionId }));
  };

  const handleConfirm = () => {
    const portion = THALI_PORTION_OPTIONS.find((p) => p.id === portionId);
    const chosenComponents = SLOT_META.map(({ key }) => {
      const found = THALI_SLOT_OPTIONS[key].find((opt) => opt.id === selections[key]);
      return {
        name: found ? found.name : key,
        countAdjustment: 0,
        extraPrice: found?.priceDelta || 0,
      };
    });

    if (!isOrderable) {
      toast?.info('Custom thali saved as a preview. Ask your host to place this order.');
      onClose();
      return;
    }

    triggerHaptic('light');
    addToCart({
      dishId: initialThali ? `custom-${initialThali.id}` : 'custom-sattvic-thali',
      name: initialThali ? `Custom ${initialThali.name}` : 'Custom Regional Sattvic Thali',
      region: activePreset || initialThali?.region || 'Pan-India',
      basePrice: totalPrice,
      quantity: 1,
      portionSize: portion?.label,
      components: chosenComponents,
      specialRequest: [
        `Selection: ${selectedLabels.join(', ')}`,
        specialNote.trim(),
      ]
        .filter(Boolean)
        .join(' | '),
    });

    toast?.success('Custom Sattvic Thali added to your order');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal/60 backdrop-blur-xs"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="thali-customizer-title"
            data-testid="thali-customizer-modal"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[92vh] sm:max-h-[88vh] bg-parchment-light rounded-t-3xl sm:rounded-3xl border border-gold/40 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 sm:px-7 py-4 sm:py-5 bg-white border-b border-gold/25 flex items-start justify-between gap-4 shrink-0">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-dm text-muted">
                  Interactive Thali Builder · No Onion · No Garlic
                </p>
                <h2
                  id="thali-customizer-title"
                  className="font-yatra text-xl sm:text-2xl text-charcoal leading-tight"
                >
                  {initialThali ? `Customize ${initialThali.name}` : 'Build Your Sattvic Thali'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close thali customizer"
                className="min-w-[40px] min-h-[40px] rounded-xl border border-gold/30 bg-parchment-light hover:bg-parchment text-charcoal flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-saffron"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-5 space-y-6">
              {/* Regional Quick Presets */}
              <div className="space-y-2.5">
                <p className="text-xs font-dm font-semibold text-charcoal">
                  Start from a regional pairing
                </p>
                <div
                  role="group"
                  aria-label="Regional thali presets"
                  className="flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap"
                >
                  {FEATURED_INDIAN_STATES.map((state) => {
                    const isSelected = activePreset === state;
                    return (
                      <button
                        key={state}
                        type="button"
                        data-testid={`thali-preset-${state.toLowerCase()}`}
                        aria-pressed={isSelected}
                        onClick={() => handleApplyPreset(state)}
                        className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-dm font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-saffron ${
                          isSelected
                            ? 'bg-charcoal text-white border-charcoal'
                            : 'bg-white text-charcoal border-gold/35 hover:border-saffron/60'
                        }`}
                      >
                        {state}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4 Course Slots */}
              <div className="space-y-6 divide-y divide-gold/20">
                {SLOT_META.map(({ key, title, subtitle }) => (
                  <div key={key} className="pt-5 first:pt-0 space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-dm text-sm font-bold text-charcoal">{title}</h3>
                      <span className="text-xs font-dm text-muted">{subtitle}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {THALI_SLOT_OPTIONS[key].map((opt) => {
                        const isPicked = selections[key] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`thali-option-${opt.id}`}
                            aria-pressed={isPicked}
                            onClick={() => handlePickOption(key, opt.id)}
                            className={`text-left p-3.5 rounded-xl border transition-all duration-150 cursor-pointer flex items-start justify-between gap-3 focus-visible:outline-2 focus-visible:outline-saffron ${
                              isPicked
                                ? 'bg-white border-saffron ring-1 ring-saffron/40 shadow-sm'
                                : 'bg-white/75 border-gold/30 hover:border-saffron/50 hover:bg-white'
                            }`}
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-dm font-semibold text-charcoal">
                                <span>{opt.name}</span>
                              </div>
                              <p className="text-[11px] font-dm text-muted leading-snug">
                                {opt.region} · {opt.description}
                              </p>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              <span className="text-xs font-dm font-semibold text-charcoal tabular-nums whitespace-nowrap">
                                {opt.priceDelta > 0
                                  ? `+${formatMenuPrice(opt.priceDelta)}`
                                  : 'Included'}
                              </span>
                              <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                                  isPicked
                                    ? 'bg-saffron border-saffron text-white'
                                    : 'border-gold/45 text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Portion Size */}
              <div className="pt-5 border-t border-gold/20 space-y-3">
                <h3 className="font-dm text-sm font-bold text-charcoal">Portion Size</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {THALI_PORTION_OPTIONS.map((portion) => {
                    const isSelected = portionId === portion.id;
                    return (
                      <button
                        key={portion.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setPortionId(portion.id)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-saffron ${
                          isSelected
                            ? 'bg-charcoal text-white border-charcoal'
                            : 'bg-white text-charcoal border-gold/30 hover:border-charcoal/40'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-dm font-bold">{portion.label}</span>
                          <span className="text-[11px] font-dm tabular-nums opacity-85">
                            {portion.priceDelta === 0
                              ? 'Base'
                              : portion.priceDelta > 0
                                ? `+${formatMenuPrice(portion.priceDelta)}`
                                : `-${formatMenuPrice(Math.abs(portion.priceDelta))}`}
                          </span>
                        </div>
                        <p
                          className={`text-[11px] font-dm mt-0.5 ${
                            isSelected ? 'text-white/75' : 'text-muted'
                          }`}
                        >
                          {portion.servingNote}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kitchen Note */}
              <div className="space-y-1.5">
                <label
                  htmlFor="thali-special-note"
                  className="block text-xs font-dm font-semibold text-charcoal"
                >
                  Optional kitchen note
                </label>
                <input
                  id="thali-special-note"
                  type="text"
                  value={specialNote}
                  onChange={(e) => setSpecialNote(e.target.value)}
                  placeholder="e.g. less oil, extra warm ghee, mild spice"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white border border-gold/35 text-xs font-dm text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-saffron"
                />
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="px-5 sm:px-7 py-4 bg-white border-t border-gold/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p
                  data-testid="thali-customizer-summary"
                  className="text-xs font-dm text-muted truncate"
                >
                  {selectedLabels.join(' · ')}
                </p>
                <p
                  data-testid="thali-customizer-total"
                  className="font-dm text-lg font-bold text-charcoal tabular-nums"
                >
                  {formatMenuPrice(totalPrice)}
                </p>
              </div>
              <button
                type="button"
                data-testid="thali-customizer-submit"
                onClick={handleConfirm}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-saffron hover:bg-saffron-dark text-white text-sm font-dm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{isOrderable ? 'Add Custom Thali' : 'Save Thali Preview'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
