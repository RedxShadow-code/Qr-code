import React, { useState } from 'react';
import {
  Palette,
  Type,
  Compass,
  Download,
  Copy,
  Check,
  FileCode,
  Grid,
  Sliders,
  Layers,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from 'lucide-react';
import {
  designTokens,
  downloadDesignTokensJson,
  downloadDesignTokensCss,
} from '../../../design-system';
import { DesignTokensExporterUtility } from './DesignTokensExporterUtility';
import {
  DEFAULT_LIVE_PREVIEW_CONFIG,
  LivePreviewConfig,
  resolvePreviewTheme,
} from './DesignPreviewDrawer';

interface SuperAdminDesignDocsViewProps {
  previewConfig?: LivePreviewConfig;
  onOpenPreviewDrawer?: () => void;
}

export const SuperAdminDesignDocsView: React.FC<SuperAdminDesignDocsViewProps> = ({
  previewConfig = DEFAULT_LIVE_PREVIEW_CONFIG,
  onOpenPreviewDrawer,
}) => {
  const [activeSection, setActiveSection] = useState<
    'components' | 'exporter' | 'tokens' | 'principles' | 'sitemap'
  >('components');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  // Interactive demo states inside Component Library tab so every control works
  const [demoSegment, setDemoSegment] = useState<'all' | 'active' | 'pending'>('all');
  const [demoSearch, setDemoSearch] = useState('');
  const [demoActionStatus, setDemoActionStatus] = useState<string | null>(null);

  const resolvedTheme = resolvePreviewTheme(previewConfig);
  const t = resolvedTheme.tokens;

  const displayFontFamily =
    previewConfig.fontPairing === 'yatra'
      ? "'Yatra One', cursive"
      : "'Cormorant Garamond', Georgia, serif";

  const densityPaddingClass =
    previewConfig.density === 'compact'
      ? 'p-4'
      : previewConfig.density === 'airy'
        ? 'p-8'
        : 'p-6';

  const densityGapClass =
    previewConfig.density === 'compact'
      ? 'gap-3'
      : previewConfig.density === 'airy'
        ? 'gap-7'
        : 'gap-5';

  const handleCopyHex = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 2000);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(designTokens, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const triggerDemoFeedback = (label: string) => {
    setDemoActionStatus(label);
    setTimeout(() => setDemoActionStatus(null), 2500);
  };

  const sampleTenants = [
    { id: 'TNT-101', name: 'Sri Harivansh Pure Veg', plan: 'Enterprise', tables: 24, status: 'Active', gmv: '₹4,12,800' },
    { id: 'TNT-102', name: 'Saffron Courtyard', plan: 'Pro Plan', tables: 16, status: 'Active', gmv: '₹2,68,450' },
    { id: 'TNT-103', name: 'Vedic Thali House', plan: 'Starter', tables: 10, status: 'Review', gmv: '₹98,200' },
  ].filter((row) => {
    if (demoSegment === 'active' && row.status !== 'Active') return false;
    if (demoSegment === 'pending' && row.status !== 'Review') return false;
    if (
      demoSearch.trim() &&
      !row.name.toLowerCase().includes(demoSearch.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div
      className="rounded-2xl border p-5 sm:p-6 space-y-6 transition-colors duration-200"
      style={{
        backgroundColor: t.canvasBg,
        borderColor: t.borderColor,
        color: t.textPrimary,
      }}
    >
      {/* Top Banner responding dynamically to active Saffron / Forest theme */}
      <div
        className="rounded-2xl border p-6 sm:p-7 transition-colors duration-200"
        style={{
          backgroundColor: t.surfaceBg,
          borderColor: t.borderColor,
          color: t.textPrimary,
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <div
              className="flex flex-wrap items-center gap-2 text-xs font-medium"
              style={{ color: t.textMuted }}
            >
              <Compass className="w-3.5 h-3.5" style={{ color: t.primaryBg }} />
              <span>Design System Architecture</span>
              <span aria-hidden="true">·</span>
              <span>Active Theme: {resolvedTheme.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{resolvedTheme.mode}</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold tracking-tight"
              style={{ fontFamily: displayFontFamily, color: t.textPrimary }}
            >
              UI Component Library &amp; Platform Guidelines
            </h2>
            <p
              className="text-xs sm:text-sm max-w-2xl leading-relaxed"
              style={{ color: t.textSecondary }}
            >
              Standardized color palettes (Forest, Saffron, Parchment), typography scales (Yatra One, Cormorant Garamond), 4px spacing units, downloadable CSS/JSON variables, and the 4-tier platform sitemap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenPreviewDrawer && (
              <button
                type="button"
                onClick={onOpenPreviewDrawer}
                className="px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shadow-xs"
                style={{
                  backgroundColor: t.primaryBg,
                  color: t.primaryText,
                }}
              >
                <Sliders className="w-4 h-4" />
                <span>Theme Preview Drawer</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => downloadDesignTokensCss()}
              className="px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: t.surfaceAltBg,
                borderColor: t.borderColor,
                color: t.textPrimary,
              }}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export .css</span>
            </button>

            <button
              type="button"
              onClick={() => downloadDesignTokensJson()}
              className="px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: t.surfaceAltBg,
                borderColor: t.borderColor,
                color: t.textPrimary,
              }}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Export .json</span>
            </button>
          </div>
        </div>

        {/* Section Navigation Tabs */}
        <div
          className="flex flex-wrap items-center gap-2 mt-6 pt-5 border-t"
          style={{ borderColor: t.borderColor }}
        >
          {[
            { id: 'components', label: 'Component Library', icon: Layers },
            { id: 'exporter', label: 'Variable Exporter (CSS / JSON)', icon: FileCode },
            { id: 'tokens', label: 'Color & Typography Tokens', icon: Palette },
            { id: 'principles', label: 'Visual Principles', icon: Type },
            { id: 'sitemap', label: 'Platform Sitemap (4 Tiers)', icon: Grid },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id as typeof activeSection)}
                className="px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap"
                style={
                  isActive
                    ? {
                        backgroundColor: t.primaryBg,
                        color: t.primaryText,
                      }
                    : {
                        backgroundColor: t.surfaceAltBg,
                        color: t.textSecondary,
                      }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: LIVE COMPONENT LIBRARY (Immediate feedback from Theme Drawer) */}
      {activeSection === 'components' && (
        <div className="space-y-6">
          {/* Active Swatches Strip */}
          <div
            className={`rounded-2xl border ${densityPaddingClass} transition-all`}
            style={{
              backgroundColor: t.surfaceBg,
              borderColor: t.borderColor,
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold" style={{ color: t.textPrimary }}>
                  Live Component Theme Matrix
                </h3>
                <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                  Toggle presets in the Theme Preview Drawer to inspect buttons, KPI surfaces, table alignment, and forms under Saffron &amp; Forest variations.
                </p>
              </div>
              {demoActionStatus && (
                <span
                  className="text-xs font-semibold font-mono"
                  style={{ color: t.primaryBg }}
                  role="status"
                >
                  Action fired: {demoActionStatus}
                </span>
              )}
            </div>

            <div className={`grid grid-cols-1 md:grid-cols-3 ${densityGapClass}`}>
              {/* Metric Card 1 */}
              <div
                className={`rounded-xl border ${densityPaddingClass} space-y-2`}
                style={{
                  backgroundColor: t.surfaceAltBg,
                  borderColor: t.borderColor,
                }}
              >
                <div
                  className="flex items-center justify-between text-xs font-medium"
                  style={{ color: t.textMuted }}
                >
                  <span>Active Restaurant Tenants</span>
                  <Building2 className="w-4 h-4" style={{ color: t.primaryBg }} />
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums" style={{ color: t.textPrimary }}>
                  42
                </div>
                <div className="text-xs" style={{ color: t.textSecondary }}>
                  +4 onboarded this month · 99.98% uptime
                </div>
              </div>

              {/* Metric Card 2 */}
              <div
                className={`rounded-xl border ${densityPaddingClass} space-y-2`}
                style={{
                  backgroundColor: t.surfaceAltBg,
                  borderColor: t.borderColor,
                }}
              >
                <div
                  className="flex items-center justify-between text-xs font-medium"
                  style={{ color: t.textMuted }}
                >
                  <span>Network Diner Sessions</span>
                  <CheckCircle2 className="w-4 h-4" style={{ color: t.accentBg }} />
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums" style={{ color: t.textPrimary }}>
                  1,840
                </div>
                <div className="text-xs" style={{ color: t.textSecondary }}>
                  Live QR table sessions · 18ms latency
                </div>
              </div>

              {/* Metric Card 3 */}
              <div
                className={`rounded-xl border ${densityPaddingClass} space-y-2`}
                style={{
                  backgroundColor: t.accentSoftBg,
                  borderColor: t.accentBorder,
                }}
              >
                <div
                  className="flex items-center justify-between text-xs font-medium"
                  style={{ color: t.textMuted }}
                >
                  <span>Daily Platform GMV</span>
                  <AlertTriangle className="w-4 h-4" style={{ color: t.goldHighlight }} />
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums" style={{ color: t.textPrimary }}>
                  ₹8,42,900
                </div>
                <div className="text-xs" style={{ color: t.textSecondary }}>
                  Tabular numerals enforced across ledgers
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Controls & Typography Specimens */}
          <div className={`grid grid-cols-1 lg:grid-cols-12 ${densityGapClass}`}>
            {/* Buttons, Segmented Controls & Inputs */}
            <div
              className={`lg:col-span-6 rounded-2xl border ${densityPaddingClass} space-y-5`}
              style={{
                backgroundColor: t.surfaceBg,
                borderColor: t.borderColor,
              }}
            >
              <div>
                <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                  Action Buttons &amp; Form Inputs
                </h4>
                <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                  Padding ratio adheres to 2:1 horizontal-to-vertical geometry (px-4 py-2).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => triggerDemoFeedback('Primary Action')}
                  className="px-4 py-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: t.primaryBg,
                    color: t.primaryText,
                  }}
                >
                  Primary CTA
                </button>

                <button
                  type="button"
                  onClick={() => triggerDemoFeedback('Accent Action')}
                  className="px-4 py-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: t.accentBg,
                    color: t.accentText,
                  }}
                >
                  Secondary Accent
                </button>

                <button
                  type="button"
                  onClick={() => triggerDemoFeedback('Hairline Outline')}
                  className="px-4 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  style={{
                    backgroundColor: t.surfaceAltBg,
                    borderColor: t.borderColor,
                    color: t.textPrimary,
                  }}
                >
                  Hairline Ghost
                </button>
              </div>

              {/* Filter & Search Bar Specimen */}
              <div className="space-y-3 pt-2 border-t" style={{ borderColor: t.borderColor }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="inline-flex items-center p-1 rounded-lg border"
                    style={{
                      backgroundColor: t.surfaceAltBg,
                      borderColor: t.borderColor,
                    }}
                  >
                    {(['all', 'active', 'pending'] as const).map((seg) => (
                      <button
                        key={seg}
                        type="button"
                        onClick={() => setDemoSegment(seg)}
                        className="px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors cursor-pointer"
                        style={
                          demoSegment === seg
                            ? {
                                backgroundColor: t.primaryBg,
                                color: t.primaryText,
                              }
                            : { color: t.textSecondary }
                        }
                      >
                        {seg}
                      </button>
                    ))}
                  </div>

                  <div className="relative flex-1 min-w-[180px]">
                    <Search
                      className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2"
                      style={{ color: t.textMuted }}
                    />
                    <input
                      type="text"
                      value={demoSearch}
                      onChange={(e) => setDemoSearch(e.target.value)}
                      placeholder="Filter sample tenants..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg border text-xs focus:outline-hidden"
                      style={{
                        backgroundColor: t.canvasBg,
                        borderColor: t.borderColor,
                        color: t.textPrimary,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Display Font & Editorial Card Specimen */}
            <div
              className={`lg:col-span-6 rounded-2xl border ${densityPaddingClass} space-y-4`}
              style={{
                backgroundColor: t.surfaceBg,
                borderColor: t.borderColor,
              }}
            >
              <div
                className="text-xs font-medium"
                style={{ color: t.textMuted }}
              >
                Editorial Specimen · {previewConfig.fontPairing === 'yatra' ? 'Yatra One' : 'Cormorant Garamond'}
              </div>
              <h4
                className="text-2xl font-bold leading-snug"
                style={{
                  fontFamily: displayFontFamily,
                  color: t.textPrimary,
                }}
              >
                Sattvic Culinary Operations Console
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                Clean unboxed metadata replaces rounded pill clutter: Pure Veg · Zero Garlic-Onion · Table 04 Ready in 12 mins. Single-elevation hairline borders keep visual rhythm calm across multi-tenant views.
              </p>
              <div
                className="pt-3 border-t flex items-center justify-between text-xs"
                style={{ borderColor: t.borderColor }}
              >
                <span className="font-mono tabular-nums" style={{ color: t.textMuted }}>
                  Primary: {t.primaryBg} · Surface: {t.surfaceBg}
                </span>
                <span className="font-bold" style={{ color: t.goldHighlight }}>
                  4px Grid Active
                </span>
              </div>
            </div>
          </div>

          {/* High-Density Data Table Specimen */}
          <div
            className={`rounded-2xl border ${densityPaddingClass} space-y-4`}
            style={{
              backgroundColor: t.surfaceBg,
              borderColor: t.borderColor,
            }}
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                High-Density Tenant Data Grid Specimen
              </h4>
              <span className="text-xs font-mono tabular-nums" style={{ color: t.textMuted }}>
                {sampleTenants.length} rows shown
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr
                    className="border-b font-semibold"
                    style={{ borderColor: t.borderColor, color: t.textMuted }}
                  >
                    <th className="py-2.5 px-3">Tenant ID</th>
                    <th className="py-2.5 px-3">Restaurant Name</th>
                    <th className="py-2.5 px-3">Tier</th>
                    <th className="py-2.5 px-3 text-right">Tables</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Monthly GMV</th>
                  </tr>
                </thead>
                <tbody>
                  {sampleTenants.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-6 text-center text-xs"
                        style={{ color: t.textMuted }}
                      >
                        No sample tenants match your active filter. Clear search or switch segment to All.
                      </td>
                    </tr>
                  ) : (
                    sampleTenants.map((row) => (
                      <tr
                        key={row.id}
                        className="border-b last:border-b-0 transition-colors"
                        style={{ borderColor: t.borderColor }}
                      >
                        <td className="py-3 px-3 font-mono tabular-nums" style={{ color: t.textMuted }}>
                          {row.id}
                        </td>
                        <td className="py-3 px-3 font-semibold" style={{ color: t.textPrimary }}>
                          {row.name}
                        </td>
                        <td className="py-3 px-3" style={{ color: t.textSecondary }}>
                          {row.plan}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums" style={{ color: t.textPrimary }}>
                          {row.tables}
                        </td>
                        <td className="py-3 px-3 font-medium" style={{ color: row.status === 'Active' ? t.primaryBg : t.accentBg }}>
                          {row.status}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold" style={{ color: t.textPrimary }}>
                          {row.gmv}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: CSS & JSON VARIABLE EXPORTER UTILITY */}
      {activeSection === 'exporter' && (
        <DesignTokensExporterUtility activeTheme={resolvedTheme} />
      )}

      {/* SECTION 3: TOKENS & SWATCHES */}
      {activeSection === 'tokens' && (
        <div className="space-y-6">
          {/* Color Palettes Grid */}
          <div
            className="p-6 rounded-2xl border space-y-6"
            style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold" style={{ color: t.textPrimary }}>
                  Color Palette System (60-30-10 Rule)
                </h3>
                <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                  Click any swatch to copy its hexadecimal token. Strictly 60% neutral canvas, 30% structural surfaces, and 10% high-intent action accents.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {copiedHex && (
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
                    Copied {copiedHex}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  style={{
                    backgroundColor: t.surfaceAltBg,
                    borderColor: t.borderColor,
                    color: t.textPrimary,
                  }}
                >
                  {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedJson ? 'Copied JSON' : 'Copy Full JSON'}</span>
                </button>
              </div>
            </div>

            {/* Forest Palette */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold" style={{ color: t.textPrimary }}>
                  Sattvic Forest Green Palette (Primary Anchor)
                </span>
                <span className="font-mono text-[11px]" style={{ color: t.textMuted }}>
                  var(--color-forest-*)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
                {Object.entries(designTokens.color.forest).map(([shade, token]) => (
                  <button
                    key={shade}
                    type="button"
                    onClick={() => handleCopyHex(token.value)}
                    className="p-2.5 rounded-xl border border-slate-300/60 text-left hover:scale-105 transition-all cursor-pointer"
                    style={{ backgroundColor: token.value }}
                    title={token.description}
                  >
                    <div className="h-8" />
                    <div className={`text-[11px] font-bold mt-1 ${parseInt(shade) > 500 ? 'text-white' : 'text-slate-900'}`}>
                      {shade}
                    </div>
                    <div className={`text-[10px] font-mono truncate ${parseInt(shade) > 500 ? 'text-slate-300' : 'text-slate-700'}`}>
                      {token.value}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Saffron Palette */}
            <div className="space-y-2 pt-3 border-t" style={{ borderColor: t.borderColor }}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold" style={{ color: t.textPrimary }}>
                  Sattvic Saffron Amber Palette (High-Intent Accent &amp; CTAs)
                </span>
                <span className="font-mono text-[11px]" style={{ color: t.textMuted }}>
                  var(--color-saffron-*)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-2">
                {Object.entries(designTokens.color.saffron).map(([shade, token]) => (
                  <button
                    key={shade}
                    type="button"
                    onClick={() => handleCopyHex(token.value)}
                    className="p-2.5 rounded-xl border border-slate-300/60 text-left hover:scale-105 transition-all cursor-pointer"
                    style={{ backgroundColor: token.value }}
                    title={token.description}
                  >
                    <div className="h-8" />
                    <div className={`text-[11px] font-bold mt-1 ${parseInt(shade) > 500 ? 'text-white' : 'text-slate-900'}`}>
                      {shade}
                    </div>
                    <div className={`text-[10px] font-mono truncate ${parseInt(shade) > 500 ? 'text-amber-100' : 'text-slate-700'}`}>
                      {token.value}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Parchment & Gold */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t" style={{ borderColor: t.borderColor }}>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold" style={{ color: t.textPrimary }}>
                    Warm Parchment Palette (Tactile Canvas)
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: t.textMuted }}>
                    #FBFBF7 Canvas
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {Object.entries(designTokens.color.parchment).map(([shade, token]) => (
                    <button
                      key={shade}
                      type="button"
                      onClick={() => handleCopyHex(token.value)}
                      className="p-2.5 rounded-xl border border-slate-300/60 text-left hover:scale-105 transition-all cursor-pointer"
                      style={{ backgroundColor: token.value }}
                    >
                      <div className="h-6" />
                      <div className={`text-[11px] font-bold mt-1 ${shade === 'white' || parseInt(shade) < 500 ? 'text-slate-900' : 'text-white'}`}>
                        {shade}
                      </div>
                      <div className={`text-[10px] font-mono truncate ${shade === 'white' || parseInt(shade) < 500 ? 'text-slate-600' : 'text-slate-300'}`}>
                        {token.value}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold" style={{ color: t.textPrimary }}>
                    Royal Gold Accents (Prestige &amp; Table Numbers)
                  </span>
                  <span className="font-mono text-[11px]" style={{ color: t.textMuted }}>
                    #D4AF37 Gold
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {Object.entries(designTokens.color.gold).map(([shade, token]) => (
                    <button
                      key={shade}
                      type="button"
                      onClick={() => handleCopyHex(token.value)}
                      className="p-2.5 rounded-xl border border-slate-300/60 text-left hover:scale-105 transition-all cursor-pointer"
                      style={{ backgroundColor: token.value }}
                    >
                      <div className="h-6" />
                      <div className={`text-[11px] font-bold mt-1 ${parseInt(shade) > 500 ? 'text-white' : 'text-slate-900'}`}>
                        {shade}
                      </div>
                      <div className={`text-[10px] font-mono truncate ${parseInt(shade) > 500 ? 'text-amber-100' : 'text-slate-700'}`}>
                        {token.value}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Typography Scale Demonstration */}
          <div
            className="p-6 rounded-2xl border space-y-6"
            style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}
          >
            <div>
              <h3 className="text-base font-bold" style={{ color: t.textPrimary }}>
                Typography Scale &amp; Font Families (2+1 Rule)
              </h3>
              <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                Strict hierarchy: Heritage Display (Yatra One), Classical Editorial (Cormorant Garamond), Clean Interface (Plus Jakarta Sans), and Tabular Figures (JetBrains Mono).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className="p-4 border rounded-xl space-y-2"
                style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: t.primaryBg }}>
                  Brand Heritage Display: Yatra One
                </div>
                <div className="text-2xl" style={{ fontFamily: "'Yatra One', cursive", color: t.textPrimary }}>
                  श्री हरिवंश सात्विक थाली
                </div>
                <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                  Used for celebratory brand marks, traditional Indian cuisine categories, and cultural authenticity hero banners.
                </p>
              </div>

              <div
                className="p-4 border rounded-xl space-y-2"
                style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}
              >
                <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: t.accentBg }}>
                  Luxury Editorial Serif: Cormorant Garamond
                </div>
                <div className="text-2xl italic font-serif" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif", color: t.textPrimary }}>
                  Handcrafted Heritage Cuisine &amp; Sacred Recipes
                </div>
                <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                  Used for royal dish titles, fine-dining menu categories, and executive subtitle prose.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b font-semibold" style={{ borderColor: t.borderColor, color: t.textMuted }}>
                    <th className="py-2.5 px-3">Token</th>
                    <th className="py-2.5 px-3">Font Size</th>
                    <th className="py-2.5 px-3">Line Height</th>
                    <th className="py-2.5 px-3">Tracking</th>
                    <th className="py-2.5 px-3">Live Sample</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { token: 'fontSize.2xs', size: '10px', lh: '1.2', tr: '0.05em', sample: 'ACTIVE SLA 99.98%', cls: 'text-[10px] font-mono tracking-widest uppercase' },
                    { token: 'fontSize.xs', size: '12px', lh: '1.35', tr: '0.02em', sample: 'Table 04 · Pure Veg · Jain Available', cls: 'text-xs' },
                    { token: 'fontSize.sm', size: '14px', lh: '1.5', tr: 'Normal', sample: 'Shahi Paneer Tikka (8 pcs)', cls: 'text-sm font-medium' },
                    { token: 'fontSize.base', size: '16px', lh: '1.5', tr: 'Normal', sample: 'Slow-cooked yellow lentils tempered with Kashmiri cumin', cls: 'text-base' },
                    { token: 'fontSize.xl', size: '20px', lh: '1.35', tr: '-0.02em', sample: 'Kitchen Display System (KDS)', cls: 'text-xl font-bold' },
                    { token: 'fontSize.2xl', size: '24px', lh: '1.25', tr: '-0.03em', sample: 'Multi-Tenant Platform Governance', cls: 'text-2xl font-bold' },
                  ].map((row) => (
                    <tr key={row.token} className="border-b last:border-b-0" style={{ borderColor: t.borderColor }}>
                      <td className="py-2.5 px-3 font-mono" style={{ color: t.textSecondary }}>{row.token}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">{row.size}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">{row.lh}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums">{row.tr}</td>
                      <td className={`py-2.5 px-3 ${row.cls}`}>{row.sample}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Spacing Units (4px Rhythm) */}
          <div
            className="p-6 rounded-2xl border space-y-4"
            style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}
          >
            <div>
              <h3 className="text-base font-bold" style={{ color: t.textPrimary }}>
                Mathematical Spacing Units (Base 4px Progression)
              </h3>
              <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
                Every margin, padding, gap, and dimension is mathematically divisible by 4px. Container padding always exceeds inner child gap.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
              {[
                { token: 'spacing.1', val: '4px', role: 'Micro-gap' },
                { token: 'spacing.2', val: '8px', role: 'Button py-2' },
                { token: 'spacing.3', val: '12px', role: 'Input pad' },
                { token: 'spacing.4', val: '16px', role: 'Button px-4' },
                { token: 'spacing.5', val: '20px', role: 'Compact card' },
                { token: 'spacing.6', val: '24px', role: 'Standard card' },
                { token: 'spacing.8', val: '32px', role: 'Section gap' },
                { token: 'spacing.12', val: '48px', role: 'Block margin' },
              ].map((item) => (
                <div
                  key={item.token}
                  className="p-3 border rounded-xl text-center space-y-1.5"
                  style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}
                >
                  <div className="text-xs font-bold font-mono tabular-nums" style={{ color: t.textPrimary }}>
                    {item.val}
                  </div>
                  <div className="flex items-center justify-center h-8">
                    <div
                      className="rounded-xs"
                      style={{
                        width: item.val,
                        height: item.val,
                        maxWidth: '32px',
                        maxHeight: '32px',
                        backgroundColor: t.primaryBg,
                      }}
                    />
                  </div>
                  <div className="text-[10px] font-mono" style={{ color: t.textMuted }}>
                    {item.token}
                  </div>
                  <div className="text-[10px] truncate" style={{ color: t.textSecondary }}>
                    {item.role}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: VISUAL PRINCIPLES & ANTI-SLOP */}
      {activeSection === 'principles' && (
        <div
          className="p-6 rounded-2xl border space-y-6"
          style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}
        >
          <div>
            <h3 className="text-base font-bold" style={{ color: t.textPrimary }}>
              Visual Constitution &amp; Anti-AI Slop Rules
            </h3>
            <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
              Strict aesthetic discipline ensuring every view in the platform feels handcrafted, purposeful, and production-ready.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                01. Zero-Pill Metadata Discipline
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                Never wrap informational metadata (categories, timestamps, status labels, dietary badges) in static rounded capsules or bordered pills. Render as clean unboxed text separated by typographic delimiters.
              </p>
              <div className="p-3 rounded-lg border text-xs font-medium" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor, color: t.textPrimary }}>
                Pure Veg · Table 04 · Jain Available
              </div>
            </div>

            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                02. Single-Elevation Depth &amp; Hairline Strokes
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                Maximum 1 level of card elevation. Never nest cards within cards with competing drop shadows. Separate hierarchy using whitespace and 1px hairline borders.
              </p>
              <div className="p-3 rounded-lg border text-xs font-mono" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor, color: t.textSecondary }}>
                Padding(outer) &ge; Gap(inner) &amp; r_inner = r_outer - padding
              </div>
            </div>

            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                03. No Mechanical Clutter or Fake Scores
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                Prohibit code-comment header prefixes and arbitrary AI innovation scores. All metrics must reflect real data calculated from Firestore state.
              </p>
              <div className="p-3 rounded-lg border text-xs font-medium" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor, color: t.primaryBg }}>
                Real Telemetry: 42 registered tenants, 1,840 active tables, 18ms SLA.
              </div>
            </div>

            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                04. Tabular Figures for Financial &amp; SLA Data
              </h4>
              <p className="text-xs leading-relaxed" style={{ color: t.textSecondary }}>
                All numbers in tables, counters, prices, and timestamps must enforce monospace tabular figures (tabular-nums) to maintain vertical alignment.
              </p>
              <div className="p-3 rounded-lg border text-xs font-mono tabular-nums flex justify-between" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}>
                <span>GMV: ₹8,42,900.00</span>
                <span style={{ color: t.primaryBg }}>LATENCY: 18ms</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: PLATFORM SITEMAP ("SIDE MAP") */}
      {activeSection === 'sitemap' && (
        <div
          className="p-6 rounded-2xl border space-y-6"
          style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}
        >
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5" style={{ color: t.primaryBg }} />
              <h3 className="text-base font-bold" style={{ color: t.textPrimary }}>
                Master Platform Sitemap &amp; Routing Architecture
              </h3>
            </div>
            <p className="text-xs mt-0.5" style={{ color: t.textMuted }}>
              Exhaustive architectural navigation map covering all 4 operational tiers of the FoodieBite SaaS ecosystem with strict role boundaries.
            </p>
          </div>

          <div className="space-y-4">
            {/* Tier 1 */}
            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                    Tier 1 · Public SaaS Marketing &amp; Gateway
                  </h4>
                  <p className="text-[11px]" style={{ color: t.textMuted }}>
                    Unauthenticated prospect and self-serve onboarding portal
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase font-semibold" style={{ color: t.textSecondary }}>
                  Public Access
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  { name: 'Landing Page', path: '/', desc: 'Platform showcase, multi-tenant benefits, and dynamic pricing tiers.' },
                  { name: 'Onboarding Wizard', path: '/onboarding', desc: 'Restaurant registration, slug allotment, cuisine tagging, and starter menu.' },
                  { name: 'Interactive Demo', path: '/demo', desc: 'Virtual diner table simulation with QR ordering & cart review.' },
                  { name: 'Legal & Privacy', path: '/terms, /privacy', desc: 'Multi-tenant SLA commitments, data governance, and privacy terms.' },
                ].map((node) => (
                  <div key={node.path} className="p-3 rounded-lg border space-y-1" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}>
                    <div className="text-xs font-bold flex items-center justify-between" style={{ color: t.textPrimary }}>
                      <span>{node.name}</span>
                      <span className="font-mono text-[10px]" style={{ color: t.primaryBg }}>{node.path}</span>
                    </div>
                    <p className="text-[11px]" style={{ color: t.textMuted }}>{node.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tier 2 */}
            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                    Tier 2 · Super Admin Executive Control Plane
                  </h4>
                  <p className="text-[11px]" style={{ color: t.textMuted }}>
                    Restricted governance, health telemetry, and vector SVG design studio
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase font-semibold" style={{ color: t.accentBg }}>
                  super-admin Only
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                {[
                  { name: 'Tenant Directory', path: 'sub=tenants', desc: 'Verify, suspend, allot modules, and manage multi-tenant lifecycle.' },
                  { name: 'Health & SLA', path: 'sub=health-metrics', desc: 'Firestore latency (18ms), token-bucket rate limiter, active diners.' },
                  { name: 'Figma SVG Studio', path: 'sub=figma-studio', desc: '17 exportable SVG layout blueprints ready for Figma Cmd+V paste.' },
                  { name: 'Dynamic Table QR', path: 'sub=table-qr', desc: 'Isolated qrcode.react engine with 4 Sattvic themes and acrylic standee export.' },
                  { name: 'RBAC Credentials', path: 'sub=test-credentials', desc: 'Platform login matrix for Super Admin, Owner, Manager, Kitchen, and Diner.' },
                  { name: 'Audit Log Trail', path: 'sub=audit-log', desc: 'Immutable ledger of platform actions, timestamps, and compliance exports.' },
                  { name: 'Flowcharts View', path: 'sub=flowcharts', desc: 'Interactive architecture diagrams for offline sync and multi-tenant flows.' },
                  { name: 'Design System & Map', path: 'sub=design-system', desc: 'Token variables, live theme preview drawer, and platform sitemap.' },
                ].map((node) => (
                  <div key={node.path} className="p-3 rounded-lg border space-y-1" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}>
                    <div className="text-xs font-bold flex items-center justify-between" style={{ color: t.textPrimary }}>
                      <span>{node.name}</span>
                      <span className="font-mono text-[10px]" style={{ color: t.primaryBg }}>{node.path}</span>
                    </div>
                    <p className="text-[11px]" style={{ color: t.textMuted }}>{node.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tier 3 */}
            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                    Tier 3 · Restaurant Owner &amp; Staff Workspace
                  </h4>
                  <p className="text-[11px]" style={{ color: t.textMuted }}>
                    Tenant-scoped operational consoles (Menu, KDS, POS, Staff Roster)
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase font-semibold" style={{ color: t.textSecondary }}>
                  Tenant Owner / Staff
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                {[
                  { name: 'Menu Catalog Builder', desc: 'Categories -> Subcategories -> Items with dietary tags & 86 toggles.' },
                  { name: 'Kitchen Display (KDS)', desc: 'Real-time station order queue, timers, and TTS sound notifications.' },
                  { name: 'POS & Live Dispatch', desc: 'Table delivery tracking, waiter call bell response, and order handoff.' },
                  { name: 'Staff Roster & PINs', desc: 'Role-based permissions (Manager, Chef, Waiter) with 4-digit PIN auth.' },
                ].map((node) => (
                  <div key={node.name} className="p-3 rounded-lg border space-y-1" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}>
                    <div className="text-xs font-bold" style={{ color: t.textPrimary }}>{node.name}</div>
                    <p className="text-[11px]" style={{ color: t.textMuted }}>{node.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Tier 4 */}
            <div className="p-4 rounded-xl border space-y-3" style={{ backgroundColor: t.surfaceAltBg, borderColor: t.borderColor }}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold" style={{ color: t.textPrimary }}>
                    Tier 4 · Diner Customer-Facing Experience
                  </h4>
                  <p className="text-[11px]" style={{ color: t.textMuted }}>
                    Mobile-optimized PWA loaded via table QR code or NFC tent
                  </p>
                </div>
                <span className="text-[10px] font-mono uppercase font-semibold" style={{ color: t.textSecondary }}>
                  Guest / Diner
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { name: 'QR Digital Menu (/menu/:slug)', desc: 'Full visual menu with dietary chips, dish detail drawer, and offline cart sync.' },
                  { name: 'Real-Time Order Tracking (/order-status/:id)', desc: 'Live order progress (Received -> Preparing -> Ready for Pickup).' },
                  { name: 'Table Reservation (/reserve)', desc: 'Guest seating reservation with guest count, time slot, and requests.' },
                ].map((node) => (
                  <div key={node.name} className="p-3 rounded-lg border space-y-1" style={{ backgroundColor: t.surfaceBg, borderColor: t.borderColor }}>
                    <div className="text-xs font-bold" style={{ color: t.textPrimary }}>{node.name}</div>
                    <p className="text-[11px]" style={{ color: t.textMuted }}>{node.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
