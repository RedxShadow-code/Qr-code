import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Palette, 
  Check, 
  RotateCcw, 
  Sparkles, 
  Moon, 
  Sun, 
  Sliders, 
  Eye, 
  Flame, 
  Leaf, 
  Compass, 
  Layers,
  ChevronRight
} from 'lucide-react';
import { SAAS_COLOR_PALETTES, ColorPalette } from '../styles/themeColors';
import { useThemePreferences } from '../utils/themePreferences';
import { useMenu } from '../context/MenuContext';

interface ThemeSettingsProps {
  onClose?: () => void;
  isCompact?: boolean;
}

// Curated list of primary showcase palettes matching user specifications
const FEATURED_PALETTE_IDS = [
  'sattvicGold',
  'emeraldForest',
  'minimalistSlate',
  'sattvicVrindavan',
  'royalMughal',
  'sunsetChai',
  'coastalSpice',
  'midnightNoir'
];

type CategoryFilter = 'all' | 'featured' | 'heritage' | 'nature' | 'minimal' | 'dark';

export const ThemeSettings: React.FC<ThemeSettingsProps> = ({ onClose, isCompact = false }) => {
  const { activeTenant } = useMenu();
  const defaultTenantPaletteId = activeTenant?.themePalette || 'sattvicGold';

  const {
    currentPaletteId,
    currentPalette,
    availablePalettes,
    changePalette,
    resetToDefault,
    isCustomized
  } = useThemePreferences(defaultTenantPaletteId);

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [showLivePreview, setShowLivePreview] = useState(true);

  // Filter palettes
  const filteredPalettes = Object.values(availablePalettes).filter(palette => {
    const pid = palette.id || '';
    if (selectedCategory === 'featured') {
      return FEATURED_PALETTE_IDS.includes(pid);
    }
    if (selectedCategory === 'heritage') {
      return palette.category === 'heritage' || palette.category === 'royal';
    }
    if (selectedCategory === 'nature') {
      return palette.category === 'nature' || palette.category === 'coastal';
    }
    if (selectedCategory === 'minimal') {
      return palette.category === 'minimal';
    }
    if (selectedCategory === 'dark') {
      return palette.isDark === true || palette.category === 'dark';
    }
    return true;
  });

  return (
    <div id="theme-settings-container" className="space-y-6">
      
      {/* Header Description */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/20 pb-4">
        <div>
          <h3 className="font-yatra text-xl text-charcoal flex items-center gap-2">
            <Palette className="w-5 h-5 text-saffron" />
            <span>Theme & Color Palettes</span>
          </h3>
          <p className="text-xs font-dm text-muted mt-0.5">
            Switch between curated Sattvic, nature-inspired, and modern color palettes. Stored locally in your browser.
          </p>
        </div>

        {/* Current Theme Pill & Reset Button */}
        <div className="flex items-center gap-2 shrink-0">
          {isCustomized && (
            <button
              onClick={resetToDefault}
              className="px-3 py-1.5 rounded-xl border border-gold/30 hover:bg-gold/10 text-charcoal/80 hover:text-charcoal text-xs font-dm font-semibold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              title="Reset to Restaurant Default Palette"
            >
              <RotateCcw className="w-3.5 h-3.5 text-muted" />
              <span>Reset Default</span>
            </button>
          )}

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-parchment-light border border-gold/30 text-xs font-dm font-bold text-charcoal">
            <span 
              className="w-3 h-3 rounded-full border border-black/10 shrink-0" 
              style={{ backgroundColor: currentPalette.primary }}
            />
            <span className="truncate max-w-[140px]">{currentPalette.name || 'Sattvic Gold'}</span>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
        {[
          { id: 'all', label: 'All Palettes' },
          { id: 'featured', label: '⭐ Featured' },
          { id: 'heritage', label: '🦚 Sattvic & Heritage' },
          { id: 'nature', label: '🍃 Forest & Nature' },
          { id: 'minimal', label: '✨ Minimalist' },
          { id: 'dark', label: '🌙 Dark Mode' }
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id as CategoryFilter)}
            className={`px-3 py-1.5 rounded-full text-xs font-dm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-forest text-white shadow-xs font-bold'
                : 'bg-white text-charcoal/70 border border-gold/30 hover:bg-gold/10'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Grid of Theme Palette Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPalettes.map(palette => {
          const isSelected = currentPaletteId === palette.id;

          return (
            <motion.div
              key={palette.id}
              whileHover={{ y: -3, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => changePalette(palette.id || 'sattvicGold')}
              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between shadow-xs ${
                isSelected
                  ? 'border-forest ring-3 ring-forest/20 shadow-md bg-white'
                  : 'border-gold/30 hover:border-gold hover:shadow-md bg-white'
              }`}
            >
              {/* Top Row: Palette Name & Active Tag */}
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <h4 className="font-yatra text-base text-charcoal leading-snug flex items-center gap-1.5">
                      <span>{palette.name}</span>
                      {palette.isDark && (
                        <Moon className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                    </h4>
                    <span className="text-[10px] uppercase font-mono tracking-wider px-2 py-0.5 rounded-full bg-parchment-light border border-gold/30 text-charcoal/70">
                      {palette.category || 'Theme'}
                    </span>
                  </div>

                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-forest text-white flex items-center justify-center shrink-0 shadow-xs animate-in zoom-in-50">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                {/* Description */}
                <p className="text-xs font-dm text-muted mt-2 line-clamp-2 leading-relaxed">
                  {palette.description || 'Harmonious color palette for dining and digital menu experiences.'}
                </p>
              </div>

              {/* Color Swatches Strip */}
              <div className="mt-4 pt-3 border-t border-gold/15 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-dm text-muted">
                  <span>Color Harmony</span>
                  <span className="font-mono text-[10px]">{palette.primary}</span>
                </div>

                <div className="grid grid-cols-5 gap-1.5 h-8 rounded-xl overflow-hidden p-1 bg-parchment-light border border-gold/30">
                  {/* 1. Primary Swatch */}
                  <div
                    className="h-full rounded-lg shadow-2xs relative group"
                    style={{ backgroundColor: palette.primary }}
                    title={`Primary: ${palette.primary}`}
                  />
                  {/* 2. Background Swatch */}
                  <div
                    className="h-full rounded-lg shadow-2xs relative group"
                    style={{ backgroundColor: palette.background }}
                    title={`Background: ${palette.background}`}
                  />
                  {/* 3. Accent Swatch */}
                  <div
                    className="h-full rounded-lg shadow-2xs relative group"
                    style={{ backgroundColor: palette.accent }}
                    title={`Accent: ${palette.accent}`}
                  />
                  {/* 4. Forest Swatch */}
                  <div
                    className="h-full rounded-lg shadow-2xs relative group"
                    style={{ backgroundColor: palette.forest }}
                    title={`Forest: ${palette.forest}`}
                  />
                  {/* 5. Charcoal Swatch */}
                  <div
                    className="h-full rounded-lg shadow-2xs relative group"
                    style={{ backgroundColor: palette.charcoal }}
                    title={`Charcoal: ${palette.charcoal}`}
                  />
                </div>

                {/* Apply Button Hint */}
                <div className="flex items-center justify-between pt-1">
                  <span className={`text-[11px] font-dm font-semibold ${isSelected ? 'text-forest font-bold' : 'text-muted'}`}>
                    {isSelected ? '✓ Currently Applied' : 'Tap to Activate'}
                  </span>
                  <span className="text-[10px] font-mono text-muted/60">
                    localStorage
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Live Interactive Component Preview Shell */}
      {showLivePreview && (
        <div className="p-5 rounded-2xl border border-gold/30 bg-parchment-light space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-forest" />
              <h4 className="font-dm font-bold text-sm text-charcoal">
                Real-Time Component Preview ({currentPalette.name})
              </h4>
            </div>
            <span className="text-[11px] font-mono text-muted bg-white px-2 py-0.5 rounded-full border border-gold/20">
              Live CSS Variables
            </span>
          </div>

          <div className="p-4 rounded-xl bg-white border border-gold/20 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button 
                className="px-4 py-2 bg-saffron text-white rounded-xl text-xs font-dm font-bold shadow-xs hover:bg-saffron-dark transition-all"
              >
                Primary Saffron Button
              </button>
              <button 
                className="px-4 py-2 bg-forest text-white rounded-xl text-xs font-dm font-bold shadow-xs hover:bg-forest-dark transition-all"
              >
                Forest Action Button
              </button>
              <span className="px-3 py-1 bg-gold/20 text-gold-dark border border-gold/40 rounded-full text-xs font-dm font-bold">
                Temple Gold Badge
              </span>
              <span className="px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-semibold">
                Saffron Chip
              </span>
            </div>

            <div className="p-3 rounded-xl bg-parchment border border-gold/30 flex items-center justify-between">
              <div>
                <p className="font-yatra text-base text-charcoal">Sattvic Thali Special</p>
                <p className="text-xs font-dm text-muted">Traditional temple feast served on polished brassware</p>
              </div>
              <span className="font-dm font-bold text-sm text-forest">₹380</span>
            </div>
          </div>
        </div>
      )}

      {/* Footer Close Button if modal */}
      {onClose && (
        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all cursor-pointer shadow-xs"
          >
            Done & Keep Theme
          </button>
        </div>
      )}
    </div>
  );
};
