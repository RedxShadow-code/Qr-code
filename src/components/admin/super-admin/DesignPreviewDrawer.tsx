import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Palette,
  Type,
  Maximize2,
  RotateCcw,
  ExternalLink,
  Check,
  Sun,
  Moon,
} from 'lucide-react';
import {
  DESIGN_THEME_PRESETS,
  DesignThemePresetId,
  DesignThemePreset,
} from '../../../design-system';

export type PreviewEmphasis = 'default' | 'forest-dominant' | 'saffron-dominant';
export type PreviewFontPairing = 'yatra' | 'cormorant';
export type PreviewDensity = 'compact' | 'standard' | 'airy';

export interface LivePreviewConfig {
  presetId: DesignThemePresetId;
  emphasis: PreviewEmphasis;
  fontPairing: PreviewFontPairing;
  density: PreviewDensity;
}

export const DEFAULT_LIVE_PREVIEW_CONFIG: LivePreviewConfig = {
  presetId: 'sattvic-heritage',
  emphasis: 'default',
  fontPairing: 'yatra',
  density: 'standard',
};

/**
 * Computes effective DesignThemePreset after applying Saffron/Forest emphasis override.
 */
export function resolvePreviewTheme(config: LivePreviewConfig): DesignThemePreset {
  const base = DESIGN_THEME_PRESETS[config.presetId];
  if (config.emphasis === 'default') return base;

  if (config.emphasis === 'saffron-dominant') {
    return {
      ...base,
      tokens: {
        ...base.tokens,
        primaryBg: '#E67A17',
        primaryHoverBg: '#BD4F0E',
        primaryText: '#FFFFFF',
        accentBg: '#1E3D2F',
        accentText: '#FFFFFF',
      },
    };
  }

  // forest-dominant
  return {
    ...base,
    tokens: {
      ...base.tokens,
      primaryBg: '#1E3D2F',
      primaryHoverBg: '#2A5240',
      primaryText: '#FFFFFF',
      accentBg: '#E67A17',
      accentText: '#FFFFFF',
    },
  };
}

interface DesignPreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  config: LivePreviewConfig;
  onChangeConfig: (next: LivePreviewConfig) => void;
  isOnDesignDocsView: boolean;
  onNavigateToDesignDocs: () => void;
}

export const DesignPreviewDrawer: React.FC<DesignPreviewDrawerProps> = ({
  isOpen,
  onClose,
  config,
  onChangeConfig,
  isOnDesignDocsView,
  onNavigateToDesignDocs,
}) => {
  const resolvedTheme = resolvePreviewTheme(config);

  const handleReset = () => {
    onChangeConfig(DEFAULT_LIVE_PREVIEW_CONFIG);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Light translucent backdrop so underlying UI Component Library updates remain visible */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          {/* Right Slide-Over Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-[420px] bg-[#12161C] text-white border-l border-[#28303C] shadow-2xl flex flex-col"
            aria-label="Live Design System Theme Preview Drawer"
          >
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-[#28303C] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#94A3B8]">
                  <Palette className="w-3.5 h-3.5 text-[#E67A17]" />
                  <span>Super Admin Theme Lab</span>
                  <span aria-hidden="true">·</span>
                  <span>Live Preview</span>
                </div>
                <h2 className="text-base font-bold text-white tracking-tight">
                  Saffron &amp; Forest Theme Switcher
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1A202C] transition-colors cursor-pointer"
                aria-label="Close theme preview drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Navigation Prompt if not currently viewing the Documentation Page */}
              {!isOnDesignDocsView && (
                <div className="p-4 rounded-xl bg-[#1A202C] border border-[#28303C] space-y-2.5">
                  <p className="text-xs text-[#EBF3FA] leading-relaxed">
                    Open the UI Component Library Documentation page to observe full-screen theme feedback across buttons, cards, typography, and forms.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onNavigateToDesignDocs();
                    }}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View UI Component Documentation</span>
                  </button>
                </div>
              )}

              {/* 1. Theme Presets */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#EBF3FA]">
                    Saffron &amp; Forest Color Themes
                  </span>
                  <span className="text-[11px] font-mono text-[#94A3B8]">
                    {Object.keys(DESIGN_THEME_PRESETS).length} presets
                  </span>
                </div>

                <div className="space-y-2.5">
                  {Object.values(DESIGN_THEME_PRESETS).map((preset) => {
                    const isSelected = config.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            presetId: preset.id,
                          })
                        }
                        className={`w-full p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-2 ${
                          isSelected
                            ? 'bg-[#1A202C] border-[#E67A17]'
                            : 'bg-[#151A22] border-[#28303C] hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {preset.mode === 'dark' ? (
                              <Moon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            ) : (
                              <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            )}
                            <span className="text-xs font-bold text-white truncate">
                              {preset.name}
                            </span>
                          </div>
                          {isSelected && (
                            <Check className="w-4 h-4 text-[#E67A17] shrink-0" />
                          )}
                        </div>

                        <p className="text-[11px] text-[#94A3B8] leading-snug">
                          {preset.description}
                        </p>

                        {/* 4-Swatch Bar */}
                        <div className="flex items-center gap-1.5 pt-1">
                          {preset.swatches.map((hex, idx) => (
                            <div key={idx} className="flex items-center gap-1">
                              <span
                                className="w-5 h-5 rounded-md border border-white/15 inline-block"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            </div>
                          ))}
                          <span className="ml-auto text-[10px] font-mono text-[#94A3B8]">
                            {preset.family} · {preset.mode}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Primary Button Emphasis Override */}
              <div className="space-y-2.5 pt-2 border-t border-[#28303C]">
                <span className="text-xs font-bold text-[#EBF3FA] block">
                  Interactive Action Emphasis
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'default', label: 'Preset Default' },
                      { id: 'forest-dominant', label: 'Forest CTA' },
                      { id: 'saffron-dominant', label: 'Saffron CTA' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, emphasis: item.id })
                      }
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold border transition-all cursor-pointer text-center ${
                        config.emphasis === item.id
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-[#1A202C] border-[#28303C] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Typography Pairing */}
              <div className="space-y-2.5 pt-2 border-t border-[#28303C]">
                <span className="text-xs font-bold text-[#EBF3FA] flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[#94A3B8]" />
                  <span>Display Typography Pairing</span>
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, fontPairing: 'yatra' })
                    }
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      config.fontPairing === 'yatra'
                        ? 'bg-[#1A202C] border-[#E67A17] text-white'
                        : 'bg-[#151A22] border-[#28303C] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <div
                      className="text-sm"
                      style={{ fontFamily: "'Yatra One', cursive" }}
                    >
                      Yatra One
                    </div>
                    <div className="text-[10px] text-[#94A3B8] mt-0.5">
                      Heritage Woodcut + Sans
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, fontPairing: 'cormorant' })
                    }
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer ${
                      config.fontPairing === 'cormorant'
                        ? 'bg-[#1A202C] border-[#E67A17] text-white'
                        : 'bg-[#151A22] border-[#28303C] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <div
                      className="text-base font-semibold italic"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      Cormorant Serif
                    </div>
                    <div className="text-[10px] text-[#94A3B8] mt-0.5">
                      Editorial Luxury + Sans
                    </div>
                  </button>
                </div>
              </div>

              {/* 4. Spacing Density */}
              <div className="space-y-2.5 pt-2 border-t border-[#28303C]">
                <span className="text-xs font-bold text-[#EBF3FA] flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-[#94A3B8]" />
                  <span>Component Spacing Rhythm (4px Base)</span>
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'compact', label: 'Compact · 12px' },
                      { id: 'standard', label: 'Standard · 16px' },
                      { id: 'airy', label: 'Airy · 24px' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, density: item.id })
                      }
                      className={`px-2 py-2 rounded-lg text-[11px] font-mono border transition-all cursor-pointer text-center ${
                        config.density === item.id
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-[#1A202C] border-[#28303C] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 5. Mini Specimen Card inside Drawer */}
              <div className="space-y-2 pt-2 border-t border-[#28303C]">
                <span className="text-xs font-bold text-[#EBF3FA] block">
                  Instant Component Specimen
                </span>
                <div
                  className="rounded-xl border transition-colors p-4 space-y-3"
                  style={{
                    backgroundColor: resolvedTheme.tokens.surfaceBg,
                    borderColor: resolvedTheme.tokens.borderColor,
                    color: resolvedTheme.tokens.textPrimary,
                  }}
                >
                  <div
                    className="text-[11px] font-medium"
                    style={{ color: resolvedTheme.tokens.textMuted }}
                  >
                    Pure Veg · Table 04 · Live Order
                  </div>
                  <div
                    className="text-lg font-bold leading-snug"
                    style={{
                      fontFamily:
                        config.fontPairing === 'yatra'
                          ? "'Yatra One', cursive"
                          : "'Cormorant Garamond', Georgia, serif",
                    }}
                  >
                    Kesariya Paneer Tikka Platter
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-sm font-mono tabular-nums font-bold">
                      ₹420.00
                    </span>
                    <button
                      type="button"
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: resolvedTheme.tokens.primaryBg,
                        color: resolvedTheme.tokens.primaryText,
                      }}
                    >
                      Confirm Order
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="px-6 py-4 border-t border-[#28303C] bg-[#0D1117] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="px-3.5 py-2 rounded-lg border border-[#28303C] bg-[#1A202C] hover:bg-[#28303C] text-xs font-semibold text-[#EBF3FA] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#E67A17] hover:bg-[#BD4F0E] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Apply &amp; Close
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
