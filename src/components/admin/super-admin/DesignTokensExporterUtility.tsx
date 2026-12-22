import React, { useState, useMemo } from 'react';
import {
  Download,
  Copy,
  Check,
  FileCode,
  Palette,
  Type,
  Maximize2,
  Sliders,
} from 'lucide-react';
import {
  designTokens,
  getDesignTokensCssVariables,
  getDesignTokensJsonString,
  downloadDesignTokensCss,
  downloadDesignTokensJson,
  DesignThemePreset,
} from '../../../design-system';

interface DesignTokensExporterUtilityProps {
  activeTheme?: DesignThemePreset;
}

export const DesignTokensExporterUtility: React.FC<DesignTokensExporterUtilityProps> = ({
  activeTheme,
}) => {
  const [format, setFormat] = useState<'css' | 'json'>('css');
  const [includeColors, setIncludeColors] = useState(true);
  const [includeTypography, setIncludeTypography] = useState(true);
  const [includeSpacing, setIncludeSpacing] = useState(true);
  const [cssPrefix, setCssPrefix] = useState('fb');
  const [copied, setCopied] = useState(false);
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const hasAtLeastOneCategory = includeColors || includeTypography || includeSpacing;

  const generatedOutput = useMemo(() => {
    const options = {
      includeColors,
      includeTypography,
      includeSpacing,
      prefix: cssPrefix.trim(),
    };

    if (format === 'css') {
      return getDesignTokensCssVariables(options);
    }
    return getDesignTokensJsonString(options);
  }, [format, includeColors, includeTypography, includeSpacing, cssPrefix]);

  const tokenStats = useMemo(() => {
    const colorCount = includeColors
      ? Object.keys(designTokens.color.forest).length +
        Object.keys(designTokens.color.saffron).length +
        Object.keys(designTokens.color.parchment).length +
        Object.keys(designTokens.color.gold).length +
        Object.keys(designTokens.color.system).length
      : 0;
    const typeCount = includeTypography
      ? Object.keys(designTokens.typography.fontFamilies).length +
        Object.keys(designTokens.typography.fontSize).length +
        Object.keys(designTokens.typography.lineHeight).length +
        Object.keys(designTokens.typography.letterSpacing).length +
        Object.keys(designTokens.typography.fontWeight).length
      : 0;
    const spacingCount = includeSpacing
      ? Object.keys(designTokens.spacing).length +
        Object.keys(designTokens.radii).length +
        Object.keys(designTokens.elevation).length
      : 0;

    return {
      colorCount,
      typeCount,
      spacingCount,
      total: colorCount + typeCount + spacingCount,
      lines: generatedOutput.split('\n').length,
    };
  }, [includeColors, includeTypography, includeSpacing, generatedOutput]);

  const handleCopy = () => {
    if (!hasAtLeastOneCategory) return;
    navigator.clipboard.writeText(generatedOutput);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!hasAtLeastOneCategory) return;
    const options = {
      includeColors,
      includeTypography,
      includeSpacing,
      prefix: cssPrefix.trim(),
    };

    const filename =
      format === 'css' ? 'foodiebite-marketing-tokens.css' : 'foodiebite-marketing-tokens.json';

    if (format === 'css') {
      downloadDesignTokensCss(options, filename);
    } else {
      downloadDesignTokensJson(options, filename);
    }

    setDownloadedNotice(`Exported ${filename}`);
    setTimeout(() => setDownloadedNotice(null), 3000);
  };

  const surfaceStyle = activeTheme
    ? {
        backgroundColor: activeTheme.tokens.surfaceBg,
        borderColor: activeTheme.tokens.borderColor,
        color: activeTheme.tokens.textPrimary,
      }
    : undefined;

  const subSurfaceStyle = activeTheme
    ? {
        backgroundColor: activeTheme.tokens.surfaceAltBg,
        borderColor: activeTheme.tokens.borderColor,
      }
    : undefined;

  const mutedTextStyle = activeTheme
    ? { color: activeTheme.tokens.textMuted }
    : undefined;

  const primaryButtonStyle = activeTheme
    ? {
        backgroundColor: activeTheme.tokens.primaryBg,
        color: activeTheme.tokens.primaryText,
      }
    : undefined;

  return (
    <section
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6 transition-colors"
      style={surfaceStyle}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div
            className="flex items-center gap-2 text-xs text-slate-500 font-medium"
            style={mutedTextStyle}
          >
            <FileCode className="w-3.5 h-3.5" />
            <span>Marketing &amp; External Brand Utility</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">v{designTokens.version}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{tokenStats.total} variables</span>
          </div>
          <h3 className="text-lg font-bold tracking-tight">
            Design Variable Exporter (CSS &amp; JSON)
          </h3>
          <p className="text-xs leading-relaxed max-w-2xl text-slate-600" style={mutedTextStyle}>
            Bundle Sattvic colors, display typography scales, and 4px geometric spacing into ready-to-use CSS custom properties or W3C JSON files for landing microsites, print standees, and campaign banners.
          </p>
        </div>

        {/* Segmented Format Control */}
        <div
          className="inline-flex items-center p-1 rounded-lg border border-slate-200 bg-slate-100 self-start shrink-0"
          style={subSurfaceStyle}
          role="group"
          aria-label="Export file format"
        >
          <button
            type="button"
            onClick={() => setFormat('css')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              format === 'css'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            style={
              format === 'css' && activeTheme
                ? {
                    backgroundColor: activeTheme.tokens.primaryBg,
                    color: activeTheme.tokens.primaryText,
                  }
                : format !== 'css' && activeTheme
                  ? { color: activeTheme.tokens.textSecondary }
                  : undefined
            }
          >
            CSS Variables (.css)
          </button>
          <button
            type="button"
            onClick={() => setFormat('json')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              format === 'json'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            style={
              format === 'json' && activeTheme
                ? {
                    backgroundColor: activeTheme.tokens.primaryBg,
                    color: activeTheme.tokens.primaryText,
                  }
                : format !== 'json' && activeTheme
                  ? { color: activeTheme.tokens.textSecondary }
                  : undefined
            }
          >
            W3C Tokens (.json)
          </button>
        </div>
      </div>

      {/* Configuration Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-200" style={{ borderColor: activeTheme?.tokens.borderColor }}>
        {/* Left: Inclusion Switches & Prefix */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500" style={mutedTextStyle}>
              Included Token Groups
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500" style={mutedTextStyle}>
              {tokenStats.lines} lines
            </span>
          </div>

          <div className="space-y-2.5">
            <label
              className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer transition-colors"
              style={subSurfaceStyle}
            >
              <input
                type="checkbox"
                checked={includeColors}
                onChange={(e) => setIncludeColors(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-amber-600 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5" />
                    <span>Color Palettes</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500" style={mutedTextStyle}>
                    {Object.keys(designTokens.color.forest).length +
                      Object.keys(designTokens.color.saffron).length +
                      Object.keys(designTokens.color.parchment).length +
                      Object.keys(designTokens.color.gold).length +
                      Object.keys(designTokens.color.system).length}{' '}
                    tokens
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5" style={mutedTextStyle}>
                  Forest, Saffron, Warm Parchment, Royal Gold &amp; System semantic hex codes.
                </p>
              </div>
            </label>

            <label
              className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer transition-colors"
              style={subSurfaceStyle}
            >
              <input
                type="checkbox"
                checked={includeTypography}
                onChange={(e) => setIncludeTypography(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-amber-600 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Type className="w-3.5 h-3.5" />
                    <span>Typography Scales</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500" style={mutedTextStyle}>
                    {Object.keys(designTokens.typography.fontFamilies).length +
                      Object.keys(designTokens.typography.fontSize).length +
                      Object.keys(designTokens.typography.lineHeight).length +
                      Object.keys(designTokens.typography.letterSpacing).length +
                      Object.keys(designTokens.typography.fontWeight).length}{' '}
                    tokens
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5" style={mutedTextStyle}>
                  Yatra One, Cormorant Garamond, Plus Jakarta Sans, JetBrains Mono &amp; scale steps.
                </p>
              </div>
            </label>

            <label
              className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer transition-colors"
              style={subSurfaceStyle}
            >
              <input
                type="checkbox"
                checked={includeSpacing}
                onChange={(e) => setIncludeSpacing(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-amber-600 cursor-pointer"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Spacing, Radii &amp; Shadows</span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500" style={mutedTextStyle}>
                    {Object.keys(designTokens.spacing).length +
                      Object.keys(designTokens.radii).length +
                      Object.keys(designTokens.elevation).length}{' '}
                    tokens
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5" style={mutedTextStyle}>
                  4px/8px/16px/24px base rhythm units, corner radii, and elevation shadows.
                </p>
              </div>
            </label>
          </div>

          {format === 'css' && (
            <div className="p-3 rounded-xl border border-slate-200 space-y-1.5" style={subSurfaceStyle}>
              <label
                htmlFor="css-var-prefix"
                className="flex items-center justify-between text-xs font-semibold"
              >
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5" />
                  <span>CSS Variable Namespace Prefix</span>
                </span>
                <span className="font-mono text-[11px] text-slate-500" style={mutedTextStyle}>
                  --{cssPrefix ? `${cssPrefix.trim()}-` : ''}color-forest-800
                </span>
              </label>
              <input
                id="css-var-prefix"
                type="text"
                value={cssPrefix}
                onChange={(e) => setCssPrefix(e.target.value)}
                placeholder="e.g. fb (optional)"
                maxLength={12}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 font-mono text-xs focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!hasAtLeastOneCategory}
              className="flex-1 min-w-[170px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              style={primaryButtonStyle}
            >
              <Download className="w-4 h-4" />
              <span>Download {format === 'css' ? '.css' : '.json'} File</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              disabled={!hasAtLeastOneCategory}
              className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
              style={
                activeTheme
                  ? {
                      borderColor: activeTheme.tokens.borderColor,
                      color: activeTheme.tokens.textPrimary,
                      backgroundColor: activeTheme.tokens.surfaceAltBg,
                    }
                  : undefined
              }
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
          </div>

          {downloadedNotice && (
            <p className="text-xs font-medium text-emerald-600" role="status">
              {downloadedNotice}
            </p>
          )}
        </div>

        {/* Right: Generated File Preview */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#0D1117] text-slate-300 rounded-t-xl border border-b-0 border-[#28303C] text-xs font-mono">
            <span>
              {format === 'css'
                ? 'foodiebite-marketing-tokens.css'
                : 'foodiebite-marketing-tokens.json'}
            </span>
            <span className="text-slate-400 tabular-nums">
              {new Blob([generatedOutput]).size.toLocaleString()} bytes
            </span>
          </div>
          <pre className="flex-1 p-4 bg-[#07120D] text-emerald-300 rounded-b-xl border border-[#28303C] text-[11px] font-mono leading-relaxed overflow-auto max-h-[360px]">
            {hasAtLeastOneCategory
              ? generatedOutput
              : '/* Select at least one token group on the left to generate output. */'}
          </pre>
        </div>
      </div>
    </section>
  );
};
