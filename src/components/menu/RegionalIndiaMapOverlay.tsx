import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Compass, ArrowRight, Check } from 'lucide-react';
import type { Dish } from '../../data/menuData';
import type { RegionStat } from './RegionalJourneyFilter';

export interface RegionalIndiaMapOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  dishes: Dish[];
  regionStats: RegionStat[];
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  onResetRegion: () => void;
}

interface MapStateCoordinate {
  region: string;
  shortCode: string;
  zone: 'North' | 'West' | 'Central' | 'East & NE' | 'South';
  x: number;
  y: number;
  tagline: string;
}

const INDIA_STATE_COORDINATES: MapStateCoordinate[] = [
  { region: 'Punjab', shortCode: 'PB', zone: 'North', x: 185, y: 145, tagline: 'Makki Roti & Lassi' },
  { region: 'Uttarakhand', shortCode: 'UK', zone: 'North', x: 245, y: 158, tagline: 'Himalayan Pahadi Roots' },
  { region: 'Uttar Pradesh', shortCode: 'UP', zone: 'North', x: 278, y: 222, tagline: 'Braj & Kashi Prasadam' },
  { region: 'Rajasthan', shortCode: 'RJ', zone: 'West', x: 156, y: 226, tagline: 'Royal Dal Baati & Ker Sangri' },
  { region: 'Gujarat', shortCode: 'GJ', zone: 'West', x: 118, y: 312, tagline: 'Surati Undhiyu & Dhokla' },
  { region: 'Madhya Pradesh', shortCode: 'MP', zone: 'Central', x: 238, y: 306, tagline: 'Malwa Steamed Poha' },
  { region: 'Bihar', shortCode: 'BR', zone: 'East & NE', x: 365, y: 245, tagline: 'Mithila Litti & Chokha' },
  { region: 'West Bengal', shortCode: 'WB', zone: 'East & NE', x: 408, y: 295, tagline: 'Mishti Doi & Nolen Gur' },
  { region: 'Assam', shortCode: 'AS', zone: 'East & NE', x: 486, y: 236, tagline: 'Kamakhya Khar & Joha Rice' },
  { region: 'Odisha', shortCode: 'OD', zone: 'East & NE', x: 356, y: 356, tagline: 'Puri Temple Kanika & Dalma' },
  { region: 'Maharashtra', shortCode: 'MH', zone: 'West', x: 185, y: 392, tagline: 'Puran Poli & Solkadhi' },
  { region: 'Telangana', shortCode: 'TS', zone: 'South', x: 256, y: 432, tagline: 'Deccan Crispy Sarvapindi' },
  { region: 'Andhra Pradesh', shortCode: 'AP', zone: 'South', x: 278, y: 492, tagline: 'Pesarattu & Gongura' },
  { region: 'Karnataka', shortCode: 'KA', zone: 'South', x: 192, y: 505, tagline: 'Udupi Temple Bisi Bele' },
  { region: 'Kerala', shortCode: 'KL', zone: 'South', x: 195, y: 590, tagline: 'Malabar Avial & Sadya' },
  { region: 'Tamil Nadu', shortCode: 'TN', zone: 'South', x: 246, y: 580, tagline: 'Kumbakonam Coffee & Pongal' },
];

export const RegionalIndiaMapOverlay: React.FC<RegionalIndiaMapOverlayProps> = ({
  isOpen,
  onClose,
  dishes,
  regionStats,
  selectedRegion,
  onSelectRegion,
  onResetRegion,
}) => {
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const statsLookup = useMemo(() => {
    const map = new Map<string, RegionStat>();
    regionStats.forEach((stat) => {
      map.set(stat.region.toLowerCase(), stat);
    });
    return map;
  }, [regionStats]);

  const dishesByRegion = useMemo(() => {
    const map = new Map<string, Dish[]>();
    dishes.forEach((dish) => {
      if (dish.isActive === false) return;
      const key = (dish.region || '').trim().toLowerCase();
      if (!key) return;
      const list = map.get(key) || [];
      list.push(dish);
      map.set(key, list);
    });
    return map;
  }, [dishes]);

  const extraUnmappedRegions = useMemo(() => {
    const mappedKeys = new Set(INDIA_STATE_COORDINATES.map((c) => c.region.toLowerCase()));
    return regionStats.filter((stat) => !mappedKeys.has(stat.region.toLowerCase()));
  }, [regionStats]);

  const activeFocusRegion = useMemo(() => {
    if (hoveredRegion) return hoveredRegion;
    if (selectedRegion !== 'all') return selectedRegion;
    return regionStats[0]?.region || 'Rajasthan';
  }, [hoveredRegion, selectedRegion, regionStats]);

  const focusedDishes = useMemo(() => {
    return dishesByRegion.get(activeFocusRegion.toLowerCase()) || [];
  }, [dishesByRegion, activeFocusRegion]);

  const focusedMeta = useMemo(() => {
    return INDIA_STATE_COORDINATES.find(
      (c) => c.region.toLowerCase() === activeFocusRegion.toLowerCase()
    );
  }, [activeFocusRegion]);

  const handleChooseState = (regionName: string) => {
    onSelectRegion(regionName);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id="regional-map-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="regional-map-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-charcoal/70 backdrop-blur-xs overflow-y-auto"
        >
          <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-5xl bg-parchment border border-gold/50 rounded-2xl shadow-2xl overflow-hidden my-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-forest text-parchment border-b border-gold/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-saffron/20 border border-saffron/40 text-gold-light flex items-center justify-center shrink-0">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 id="regional-map-title" className="font-yatra text-xl sm:text-2xl text-parchment leading-tight truncate">
                    Regional Map of India
                  </h2>
                  <p className="font-dm text-xs text-parchment/80 truncate">
                    Select any Indian state on the map to filter today&apos;s authentic Sattvic dishes
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedRegion !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetRegion();
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-parchment text-xs font-dm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    Show All India
                  </button>
                )}
                <button
                  type="button"
                  id="close-regional-map-btn"
                  onClick={onClose}
                  aria-label="Close Regional Map overlay"
                  className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-parchment cursor-pointer transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body Grid: Map Canvas + State Spotlight */}
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left: Interactive India SVG Map */}
              <div className="lg:col-span-7 p-4 sm:p-6 bg-parchment-light border-b lg:border-b-0 lg:border-r border-gold/30 flex flex-col items-center justify-center relative">
                <div className="w-full max-w-[460px] mx-auto relative">
                  <svg
                    viewBox="0 0 600 660"
                    className="w-full h-auto select-none"
                    role="img"
                    aria-label="Interactive culinary map of India with selectable states"
                  >
                    <defs>
                      <radialGradient id="indiaPaperGlow" cx="50%" cy="48%" r="55%">
                        <stop offset="0%" stopColor="#FDFBF7" />
                        <stop offset="100%" stopColor="#F4ECD8" />
                      </radialGradient>
                    </defs>

                    {/* Architectural Cartographic Grid Lines */}
                    <g stroke="#B8860B" strokeOpacity="0.14" strokeDasharray="3 4" strokeWidth="1">
                      <line x1="60" y1="150" x2="550" y2="150" />
                      <line x1="60" y1="300" x2="550" y2="300" />
                      <line x1="60" y1="450" x2="550" y2="450" />
                      <line x1="200" y1="40" x2="200" y2="620" />
                      <line x1="360" y1="40" x2="360" y2="620" />
                    </g>

                    {/* Mainland India Geometric Outline Silhouette */}
                    <path
                      d="M214,32 L252,44 L274,78 L254,108 L268,142 L292,162 L322,190 L374,218 L412,216 L448,200 L476,184 L526,182 L552,205 L534,244 L514,274 L488,266 L466,244 L440,248 L430,278 L428,318 L402,340 L372,386 L342,422 L308,468 L286,512 L274,562 L248,608 L224,634 L198,616 L182,576 L168,528 L156,472 L148,412 L138,358 L112,346 L82,324 L94,296 L112,282 L88,256 L108,214 L144,174 L168,130 L182,92 L192,52 Z"
                      fill="url(#indiaPaperGlow)"
                      stroke="#B8860B"
                      strokeOpacity="0.55"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />

                    {/* Subtle Regional Heritage Zone Outlines */}
                    <path
                      d="M148,200 Q240,220 350,240 M155,345 Q260,340 375,350 M180,455 Q245,450 295,465"
                      fill="none"
                      stroke="#4A7C3F"
                      strokeOpacity="0.22"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />

                    {/* Compass Rose Watermark */}
                    <g transform="translate(88, 558)" opacity="0.55">
                      <circle cx="0" cy="0" r="24" fill="none" stroke="#B8860B" strokeWidth="1" />
                      <path d="M0,-20 L5,0 L0,20 L-5,0 Z" fill="#C8650A" fillOpacity="0.7" />
                      <path d="M-20,0 L0,-5 L20,0 L0,5 Z" fill="#1C3A27" fillOpacity="0.5" />
                      <text x="0" y="-28" textAnchor="middle" fontSize="9" fontWeight="700" fill="#1C3A27">
                        N
                      </text>
                    </g>

                    {/* Clickable State Pins */}
                    {INDIA_STATE_COORDINATES.map((state) => {
                      const stat = statsLookup.get(state.region.toLowerCase());
                      const dishCount = stat?.count || 0;
                      const isSelected = selectedRegion.toLowerCase() === state.region.toLowerCase();
                      const isHovered = hoveredRegion?.toLowerCase() === state.region.toLowerCase();
                      const hasDishes = dishCount > 0;

                      return (
                        <g
                          key={state.region}
                          transform={`translate(${state.x}, ${state.y})`}
                          className={hasDishes ? 'cursor-pointer' : 'opacity-45 cursor-not-allowed'}
                          onMouseEnter={() => hasDishes && setHoveredRegion(state.region)}
                          onFocus={() => hasDishes && setHoveredRegion(state.region)}
                          onClick={() => hasDishes && handleChooseState(state.region)}
                          onKeyDown={(e) => {
                            if (hasDishes && (e.key === 'Enter' || e.key === ' ')) {
                              e.preventDefault();
                              handleChooseState(state.region);
                            }
                          }}
                          role="button"
                          tabIndex={hasDishes ? 0 : -1}
                          aria-label={`${state.region} (${dishCount} dishes)`}
                          aria-pressed={isSelected}
                          data-testid={`map-state-node-${state.shortCode.toLowerCase()}`}
                        >
                          {(isSelected || isHovered) && (
                            <circle
                              r={isSelected ? 22 : 19}
                              fill={isSelected ? '#C8650A' : '#1C3A27'}
                              fillOpacity="0.16"
                            />
                          )}

                          <circle
                            r={isSelected ? 14 : 12}
                            fill={isSelected ? '#C8650A' : isHovered ? '#1C3A27' : '#FFFFFF'}
                            stroke={isSelected ? '#7C2D12' : '#1C3A27'}
                            strokeWidth={isSelected ? 2.5 : 1.5}
                          />

                          <text
                            y="3.5"
                            textAnchor="middle"
                            fontSize="9"
                            fontWeight="700"
                            fill={isSelected || isHovered ? '#FFFFFF' : '#1C3A27'}
                          >
                            {state.shortCode}
                          </text>

                          {/* Dish Count Counter Badge next to active state */}
                          {hasDishes && (
                            <g transform="translate(12, -11)">
                              <circle r="7.5" fill="#1C3A27" stroke="#FDFBF7" strokeWidth="1" />
                              <text
                                y="3"
                                textAnchor="middle"
                                fontSize="8"
                                fontWeight="700"
                                fill="#FDFBF7"
                              >
                                {dishCount}
                              </text>
                            </g>
                          )}

                          {/* State name micro label */}
                          <text
                            y="24"
                            textAnchor="middle"
                            fontSize="9.5"
                            fontWeight={isSelected || isHovered ? '700' : '600'}
                            fill={isSelected ? '#9A3412' : '#2C1810'}
                          >
                            {state.region}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Right: State Preview + Quick State Index */}
              <div className="lg:col-span-5 p-5 sm:p-6 bg-white flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  {/* Spotlight Card */}
                  <div className="p-4 rounded-xl bg-parchment border border-gold/40 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-dm text-[11px] font-semibold uppercase tracking-wider text-saffron-dark">
                          {focusedMeta?.zone ? `${focusedMeta.zone} India` : 'Regional Kitchen'}
                        </span>
                        <h3 className="font-yatra text-2xl text-charcoal leading-tight">
                          {activeFocusRegion}
                        </h3>
                      </div>
                      <span className="font-dm text-xs font-bold text-forest bg-forest/10 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                        {focusedDishes.length} {focusedDishes.length === 1 ? 'Dish' : 'Dishes'}
                      </span>
                    </div>

                    {focusedMeta && (
                      <p className="font-cormorant italic text-base text-muted">
                        {focusedMeta.tagline}
                      </p>
                    )}

                    {/* Preview Dishes from hovered/selected state */}
                    <div className="space-y-2 pt-2 border-t border-gold/25">
                      {focusedDishes.slice(0, 3).map((dish) => (
                        <div
                          key={dish.id}
                          className="flex items-center justify-between gap-2 text-xs font-dm text-charcoal"
                        >
                          <span className="truncate font-medium">{dish.name}</span>
                          <span className="font-semibold text-saffron-dark tabular-nums shrink-0">
                            ₹{dish.price}
                          </span>
                        </div>
                      ))}
                      {focusedDishes.length > 3 && (
                        <p className="text-[11px] font-dm text-muted">
                          +{focusedDishes.length - 3} more offerings from {activeFocusRegion}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      id="regional-map-apply-btn"
                      onClick={() => handleChooseState(activeFocusRegion)}
                      className="w-full py-2.5 px-4 rounded-xl bg-saffron hover:bg-saffron-dark text-white font-dm text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Explore {activeFocusRegion} Dishes</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Clickable State Directory List */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-dm text-muted">
                      <span className="font-semibold text-charcoal">All Represented States</span>
                      <span className="tabular-nums">{regionStats.length} regions</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 max-h-[250px] overflow-y-auto pr-1">
                      {regionStats.map(({ region, count }) => {
                        const isSelected = selectedRegion.toLowerCase() === region.toLowerCase();
                        return (
                          <button
                            key={region}
                            type="button"
                            onMouseEnter={() => setHoveredRegion(region)}
                            onClick={() => handleChooseState(region)}
                            aria-pressed={isSelected}
                            className={`px-3 py-2 rounded-lg text-left text-xs font-dm border transition-all flex items-center justify-between gap-1.5 cursor-pointer ${
                              isSelected
                                ? 'bg-saffron text-white border-saffron font-semibold'
                                : 'bg-parchment-light text-charcoal border-gold/30 hover:border-saffron/60 hover:bg-saffron-light/20'
                            }`}
                          >
                            <span className="truncate flex items-center gap-1">
                              {isSelected && <Check className="w-3 h-3 shrink-0" />}
                              <span className="truncate">{region}</span>
                            </span>
                            <span
                              className={`text-[11px] tabular-nums shrink-0 ${
                                isSelected ? 'text-white/90' : 'text-muted'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}

                      {extraUnmappedRegions.length === 0 ? null : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
