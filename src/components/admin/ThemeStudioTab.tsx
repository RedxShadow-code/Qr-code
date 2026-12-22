import React, { useState, useEffect, useRef } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Palette, 
  Upload, 
  Download, 
  Check, 
  CheckCircle2, 
  Trash2, 
  Eye, 
  RefreshCw, 
  Sparkles, 
  Smartphone, 
  Monitor, 
  Copy, 
  Plus, 
  FileCode, 
  Sliders, 
  ShieldCheck, 
  AlertCircle, 
  ExternalLink, 
  Layers, 
  Image as ImageIcon,
  Zap,
  ArrowRight,
  Sun,
  Moon,
  Info
} from 'lucide-react';
import { 
  ColorPalette, 
  SAAS_COLOR_PALETTES, 
  getGlobalThemePalettes, 
  getStoredCustomThemes, 
  saveCustomTheme, 
  deleteCustomTheme, 
  exportThemeCatalogJSON, 
  importThemesFromJSON 
} from '../../styles/themeColors';
import { applyThemeToDocument } from '../../styles/themeEngine';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { compressImageFile } from '../../utils/imageCompressor';
import { VegDot } from '../VegDot';
import { JaliTexture } from '../JaliTexture';
import { MenuAppearanceStudio } from '../appearance/MenuAppearanceStudio';

export const ThemeStudioTab: React.FC = () => {
  const { activeTenant, logAuditEvent } = useMenu();
  const { success: toastSuccess, error: toastError, info: toastInfo } = useToast();
  const { confirm } = useConfirmDialog();

  const [allThemes, setAllThemes] = useState<Record<string, ColorPalette>>({});
  const [studioMode, setStudioMode] = useState<'appearance' | 'catalog'>('appearance');
  const [selectedThemeId, setSelectedThemeId] = useState<string>('sattvicVrindavan');
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<string>('all');
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'desktop'>('mobile');
  
  // Live Screen Test Mode State
  const [liveTestThemeId, setLiveTestThemeId] = useState<string | null>(null);

  // New Theme Creator State
  const [activeCreatorTab, setActiveCreatorTab] = useState<'visual' | 'json'>('visual');
  const [newThemeId, setNewThemeId] = useState('');
  const [newThemeName, setNewThemeName] = useState('');
  const [newThemeDescription, setNewThemeDescription] = useState('');
  const [newThemeCategory, setNewThemeCategory] = useState<'heritage' | 'royal' | 'coastal' | 'nature' | 'dark' | 'minimal' | 'custom'>('custom');
  const [newThemeIsDark, setNewThemeIsDark] = useState(false);
  
  const [newPrimary, setNewPrimary] = useState('#C8650A');
  const [newBackground, setNewBackground] = useState('#F5EDD8');
  const [newBackgroundLight, setNewBackgroundLight] = useState('#FAF6EB');
  const [newBackgroundDark, setNewBackgroundDark] = useState('#EDE0C4');
  const [newCardBg, setNewCardBg] = useState('#FFFFFF');
  const [newAccent, setNewAccent] = useState('#B8860B');
  const [newForest, setNewForest] = useState('#4A7C3F');
  const [newCharcoal, setNewCharcoal] = useState('#2C2C2A');
  const [newMuted, setNewMuted] = useState('#6B6B66');
  const [newBorder, setNewBorder] = useState('#E6D7B8');
  const [newPattern, setNewPattern] = useState<'none' | 'jali' | 'lotus' | 'leaves' | 'waves' | 'mandala'>('jali');
  const [newBgImage, setNewBgImage] = useState<string>('');
  
  // JSON Uploader State
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonFileInputRef = useRef<HTMLInputElement>(null);

  // Load themes on mount and subscribe to updates
  const reloadThemes = () => {
    const themes = getGlobalThemePalettes();
    setAllThemes(themes);
    if (!themes[selectedThemeId]) {
      setSelectedThemeId(Object.keys(themes)[0] || 'sattvicVrindavan');
    }
  };

  useEffect(() => {
    reloadThemes();

    const handleThemeUpdate = () => {
      reloadThemes();
    };

    window.addEventListener('platform_themes_updated', handleThemeUpdate);
    return () => {
      window.removeEventListener('platform_themes_updated', handleThemeUpdate);
    };
  }, []);

  const currentSelectedTheme = allThemes[selectedThemeId] || SAAS_COLOR_PALETTES.sattvicVrindavan;

  // Filter themes by category
  const filteredThemes = Object.values(allThemes).filter(theme => {
    if (activeCategoryFilter === 'all') return true;
    if (activeCategoryFilter === 'custom') return Boolean(theme.isCustom);
    return theme.category === activeCategoryFilter;
  });

  // Calculate Contrast Ratio for WCAG AA compliance (Luminosity contrast)
  const getLuminance = (hexColor: string): number => {
    try {
      const hex = hexColor.replace('#', '');
      const r = parseInt(hex.substring(0, 2), 16) / 255;
      const g = parseInt(hex.substring(2, 4), 16) / 255;
      const b = parseInt(hex.substring(4, 6), 16) / 255;
      const a = [r, g, b].map(v => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
      return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
    } catch {
      return 0.5;
    }
  };

  const calculateContrastRatio = (color1: string, color2: string): number => {
    const l1 = getLuminance(color1);
    const l2 = getLuminance(color2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return parseFloat(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
  };

  const bgTextContrast = calculateContrastRatio(currentSelectedTheme.background, currentSelectedTheme.charcoal);
  const cardTextContrast = calculateContrastRatio(currentSelectedTheme.cardBg, currentSelectedTheme.charcoal);

  // Copy Color Hex
  const handleCopyHex = (hex: string, label: string) => {
    navigator.clipboard.writeText(hex);
    toastSuccess(`Copied ${label} (${hex}) to clipboard!`);
  };

  // Test Theme on Entire Screen
  const handleTestOnScreen = (theme: ColorPalette) => {
    applyThemeToDocument(theme);
    setLiveTestThemeId(theme.id || 'custom');
    toastInfo(`Previewing "${theme.name || 'Theme'}" on entire browser. Navigate to /menu to check!`);
  };

  // Reset Test Mode back to active tenant
  const handleResetTestMode = () => {
    const tenantPaletteId = activeTenant?.themePalette || 'sattvicVrindavan';
    applyThemeToDocument(tenantPaletteId);
    setLiveTestThemeId(null);
    toastSuccess('Reset live preview to active restaurant theme');
  };

  // Handle Background Image Upload
  const handleBgImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file, {
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.85,
        outputFormat: 'image/png'
      });
      setNewBgImage(compressed);
      toastSuccess('Custom background texture loaded!');
    } catch (err) {
      toastError('Failed to process image file');
    }
  };

  // Deploy New Theme to Catalog
  const handleDeployNewTheme = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newThemeName.trim()) {
      toastError('Please enter a theme name');
      return;
    }

    const id = newThemeId.trim() 
      ? newThemeId.toLowerCase().replace(/[^a-z0-9_-]/g, '-')
      : `theme-${Date.now().toString(36)}`;

    const newPalette: ColorPalette = {
      id,
      name: newThemeName.trim(),
      description: newThemeDescription.trim() || 'Developer custom background theme',
      category: newThemeCategory,
      isDark: newThemeIsDark,
      primary: newPrimary,
      primaryLight: '#FAF0E6',
      primaryDark: newPrimary,
      background: newBackground,
      backgroundLight: newBackgroundLight,
      backgroundDark: newBackgroundDark,
      cardBg: newCardBg,
      accent: newAccent,
      accentLight: '#FAF3E3',
      forest: newForest,
      forestLight: '#E8F5E1',
      forestDark: newForest,
      charcoal: newCharcoal,
      muted: newMuted,
      border: newBorder,
      pattern: newPattern,
      backgroundImage: newBgImage || undefined,
      isCustom: true,
      createdAt: new Date().toISOString(),
      uploadedBy: 'Platform Developer'
    };

    saveCustomTheme(newPalette);
    reloadThemes();
    setSelectedThemeId(id);

    logAuditEvent({
      actorName: 'Platform Developer',
      actorRole: 'super_admin',
      actionType: 'theme_palette_change',
      actionTitle: 'New Theme Uploaded to Catalog',
      targetEntity: newPalette.name || id,
      summary: `Created and deployed theme "${newPalette.name}" (${id}) to platform catalog`,
      severity: 'info'
    });

    toastSuccess(`Theme "${newPalette.name}" published to platform catalog! All restaurants can now choose it.`);

    // Reset Creator
    setNewThemeId('');
    setNewThemeName('');
    setNewThemeDescription('');
    setNewBgImage('');
  };

  // JSON Import
  const handleJsonImport = (e: React.FormEvent) => {
    e.preventDefault();
    setJsonError(null);
    if (!jsonInput.trim()) {
      setJsonError('Please paste valid JSON theme data');
      return;
    }

    const result = importThemesFromJSON(jsonInput);
    if (result.success) {
      toastSuccess(`Imported ${result.count} theme(s) to catalog!`);
      setJsonInput('');
      reloadThemes();
    } else {
      setJsonError(result.error || 'Import failed');
    }
  };

  // JSON File Drag and Drop
  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setJsonInput(content);
        const result = importThemesFromJSON(content);
        if (result.success) {
          toastSuccess(`Imported ${result.count} theme(s) from ${file.name}!`);
          reloadThemes();
        } else {
          setJsonError(result.error || 'Invalid JSON format in file');
        }
      }
    };
    reader.readAsText(file);
  };

  // Export JSON Catalog
  const handleExportJSON = () => {
    const jsonStr = exportThemeCatalogJSON();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${getTenantSlug(activeTenant)}-themes-catalog-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toastSuccess('Downloaded themes catalog JSON');
  };

  // Delete Custom Theme
  const handleDeleteTheme = async (id: string, name?: string) => {
    const ok = await confirm({
      title: 'Remove Custom Theme',
      message: `Are you sure you want to remove "${name || id}" from the platform catalog?`,
      confirmLabel: 'Remove Theme',
      tone: 'danger',
    });
    if (ok) {
      deleteCustomTheme(id);
      reloadThemes();
      setSelectedThemeId('sattvicVrindavan');
      toastSuccess(`Removed "${name || id}" from catalog`);
    }
  };

  return (
    <div id="developer-theme-studio-root" className="space-y-6 pb-16">
      {/* Studio Mode Switcher: New Appearance Studio vs Legacy Palette Catalog */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-zinc-200 rounded-2xl p-2 shadow-xs">
        <div role="tablist" aria-label="Theme workspace mode" className="flex items-center gap-1.5">
          <button
            role="tab"
            type="button"
            aria-selected={studioMode === 'appearance'}
            data-testid="studio-mode-appearance"
            onClick={() => setStudioMode('appearance')}
            className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              studioMode === 'appearance'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
            <span>Appearance Studio (Fonts, Cards &amp; Icons)</span>
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={studioMode === 'catalog'}
            data-testid="studio-mode-catalog"
            onClick={() => setStudioMode('catalog')}
            className={`min-h-[38px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              studioMode === 'catalog'
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Legacy Palette Catalog &amp; JSON</span>
          </button>
        </div>
        <span className="text-[11px] font-medium text-zinc-500 px-2">
          Per-tenant menu customization · Live mobile preview
        </span>
      </div>

      {studioMode === 'appearance' ? (
        <MenuAppearanceStudio />
      ) : (
        <div className="space-y-8">
      {/* 1. Header Banner & Quick Stats */}
      <div className="bg-zinc-950 text-white rounded-2xl p-6 sm:p-8 shadow-lg border border-zinc-800 relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-mono">
              <Palette className="w-3.5 h-3.5 text-orange-400" />
              <span>Multi-Tenant Theme Engine</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              <span>Platform Theme & Background Studio</span>
              <span className="text-xs px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-400/40 rounded-full font-mono">
                v1.2 Engine
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Centrally inspect, verify contrast, simulate mobile QR viewpoints, and upload brand-new background themes.
              Any theme deployed here becomes instantly available for restaurant owners to select in their dashboard!
            </p>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              title="Download entire themes catalog as JSON backup"
            >
              <Download className="w-4 h-4 text-zinc-400" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => jsonFileInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-orange-700 hover:bg-orange-600 border border-orange-500/40 text-white text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              title="Upload themes JSON file directly"
            >
              <Upload className="w-4 h-4 text-zinc-200" />
              <span>Import JSON</span>
            </button>
            <input 
              ref={jsonFileInputRef}
              type="file" 
              accept=".json" 
              className="hidden" 
              onChange={handleJsonFileUpload} 
            />

            {liveTestThemeId && (
              <button
                type="button"
                onClick={handleResetTestMode}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-md animate-pulse"
                title="Reset browser preview back to active restaurant theme"
              >
                <RefreshCw className="w-4 h-4 text-slate-950" />
                <span>Reset Live Test</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-zinc-800 mt-6 text-xs font-dm">
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-zinc-400 text-[11px]">Total Themes</div>
            <div className="text-xl font-bold font-mono text-white mt-0.5">{Object.keys(allThemes).length}</div>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-zinc-400 text-[11px]">Built-in Curated</div>
            <div className="text-xl font-bold font-mono text-white mt-0.5">
              {Object.values(allThemes).filter(t => !t.isCustom).length}
            </div>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-zinc-400 text-[11px]">Developer Uploaded</div>
            <div className="text-xl font-bold font-mono text-amber-300 mt-0.5">
              {Object.values(allThemes).filter(t => t.isCustom).length}
            </div>
          </div>
          <div className="bg-white/5 rounded-2xl p-3 border border-white/10">
            <div className="text-zinc-400 text-[11px]">Active Preview</div>
            <div className="text-xs font-bold text-emerald-300 mt-1 truncate">
              {currentSelectedTheme.name}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Theme Gallery & Category Strip */}
      <div className="bg-white rounded-3xl border border-gold/30 shadow-sm p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-charcoal flex items-center gap-2">
              <Eye className="w-5 h-5 text-saffron" />
              <span>Registered Themes Catalog</span>
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Click any theme below to inspect contrast tokens, test live in device simulator, or test across your entire screen.
            </p>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'all', label: 'All Themes' },
              { id: 'heritage', label: '🏛️ Heritage' },
              { id: 'royal', label: '👑 Royal' },
              { id: 'nature', label: '🌿 Nature & Sage' },
              { id: 'dark', label: '🌙 Luxury Dark' },
              { id: 'minimal', label: '✨ Minimal' },
              { id: 'custom', label: '⚡ Custom Uploads' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategoryFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all whitespace-nowrap cursor-pointer ${
                  activeCategoryFilter === tab.id
                    ? 'bg-zinc-900 text-white shadow-xs'
                    : 'bg-parchment hover:bg-parchment-dark text-charcoal/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Theme Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredThemes.map(theme => {
            const isSelected = selectedThemeId === (theme.id || '');
            const isTestingLive = liveTestThemeId === (theme.id || '');

            return (
              <div
                key={theme.id}
                onClick={() => setSelectedThemeId(theme.id || '')}
                className={`relative rounded-2xl p-3.5 border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 text-left ${
                  isSelected 
                    ? 'border-orange-600 bg-orange-50/50 shadow-md ring-2 ring-orange-500/20' 
                    : 'border-gold/30 hover:border-gold/60 bg-white hover:bg-parchment/40'
                }`}
              >
                {/* Visual Swatch Strip */}
                <div 
                  className="w-full h-14 rounded-xl relative overflow-hidden border border-black/10 shadow-inner flex items-center justify-center"
                  style={{ backgroundColor: theme.background }}
                >
                  {/* Texture Pattern indicator */}
                  {theme.pattern && theme.pattern !== 'none' && (
                    <div className="absolute inset-0 opacity-20 pointer-events-none">
                      <JaliTexture variant={theme.pattern} opacity={0.3} />
                    </div>
                  )}

                  {/* Sample miniature dish card */}
                  <div 
                    className="relative z-10 px-3 py-1.5 rounded-lg border shadow-xs flex items-center gap-2 max-w-[85%]"
                    style={{ 
                      backgroundColor: theme.cardBg,
                      borderColor: theme.border || '#DDD'
                    }}
                  >
                    <div 
                      className="w-3 h-3 rounded-full shrink-0" 
                      style={{ backgroundColor: theme.primary }} 
                    />
                    <div className="text-[10px] font-bold font-dm truncate" style={{ color: theme.charcoal }}>
                      Sample Dish
                    </div>
                    <div 
                      className="text-[9px] font-mono px-1 py-0.2 rounded font-bold ml-auto"
                      style={{ backgroundColor: theme.primary, color: '#FFF' }}
                    >
                      ₹180
                    </div>
                  </div>
                </div>

                {/* Theme Title & Meta */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <h4 className="font-dm font-bold text-xs text-charcoal truncate" title={theme.name}>
                      {theme.name}
                    </h4>
                    {theme.isCustom && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold shrink-0">
                        Custom
                      </span>
                    )}
                    {theme.isDark && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[9px] font-bold shrink-0 flex items-center gap-0.5">
                        <Moon className="w-2.5 h-2.5" /> Dark
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted line-clamp-2 leading-relaxed">
                    {theme.description || 'SaaS digital menu theme'}
                  </p>
                </div>

                {/* Color chips preview */}
                <div className="flex items-center gap-1 pt-1 border-t border-gold/15">
                  <span className="text-[10px] text-muted font-mono">Palette:</span>
                  <div className="flex items-center -space-x-1 ml-auto">
                    <div className="w-4 h-4 rounded-full border border-white shadow-2xs" style={{ backgroundColor: theme.background }} title={`Background: ${theme.background}`} />
                    <div className="w-4 h-4 rounded-full border border-white shadow-2xs" style={{ backgroundColor: theme.cardBg }} title={`Card: ${theme.cardBg}`} />
                    <div className="w-4 h-4 rounded-full border border-white shadow-2xs" style={{ backgroundColor: theme.primary }} title={`Primary: ${theme.primary}`} />
                    <div className="w-4 h-4 rounded-full border border-white shadow-2xs" style={{ backgroundColor: theme.accent }} title={`Accent: ${theme.accent}`} />
                    <div className="w-4 h-4 rounded-full border border-white shadow-2xs" style={{ backgroundColor: theme.forest }} title={`Forest: ${theme.forest}`} />
                  </div>
                </div>

                {/* Quick Inspect & Screen Test buttons */}
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTestOnScreen(theme);
                    }}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-dm font-bold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                      isTestingLive 
                        ? 'bg-amber-500 text-slate-950 font-bold' 
                        : 'bg-parchment hover:bg-parchment-dark text-charcoal border border-gold/30'
                    }`}
                  >
                    <Zap className="w-3 h-3 text-amber-600" />
                    <span>{isTestingLive ? 'Live On Screen' : 'Test Full Screen'}</span>
                  </button>

                  {theme.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTheme(theme.id || '', theme.name);
                      }}
                      className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-all cursor-pointer"
                      title="Delete this custom theme"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Deep Inspector & Live Interactive Simulator ("Check the new theme") */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column (5 Cols): Color Tokens & Contrast Quality Auditor */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-gold/30 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-gold/20">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-900 text-[10px] font-bold font-mono">
                <span>Inspecting Theme</span>
              </div>
              <h3 className="font-serif text-lg font-bold text-charcoal mt-1">
                {currentSelectedTheme.name}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => handleTestOnScreen(currentSelectedTheme)}
              className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300" />
              <span>Apply to My Screen</span>
            </button>
          </div>

          {/* WCAG AA Contrast Audit Box */}
          <div className="p-4 rounded-2xl bg-parchment-light border border-gold/30 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-forest" />
                <span>WCAG 2.1 Accessibility Audit</span>
              </span>
              <span className="text-[11px] font-mono text-muted">Standard AA</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-dm">
              <div className="p-2.5 rounded-xl bg-white border border-gold/20 flex flex-col justify-between">
                <span className="text-[10px] text-muted">Page Bg ↔ Text</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="font-mono font-bold text-charcoal text-sm">{bgTextContrast}:1</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    bgTextContrast >= 4.5 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {bgTextContrast >= 7.0 ? 'AAA Pass' : bgTextContrast >= 4.5 ? 'AA Pass' : 'Low Contrast'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white border border-gold/20 flex flex-col justify-between">
                <span className="text-[10px] text-muted">Dish Card ↔ Text</span>
                <div className="flex items-baseline justify-between mt-1">
                  <span className="font-mono font-bold text-charcoal text-sm">{cardTextContrast}:1</span>
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                    cardTextContrast >= 4.5 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    {cardTextContrast >= 7.0 ? 'AAA Pass' : cardTextContrast >= 4.5 ? 'AA Pass' : 'Low Contrast'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Token Values List */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider">
              Color Tokens Breakdown (1-Click Copy)
            </h4>

            {[
              { label: 'Background Main', hex: currentSelectedTheme.background, token: '--color-parchment' },
              { label: 'Card Background', hex: currentSelectedTheme.cardBg, token: '--color-card' },
              { label: 'Primary (Saffron/Brand)', hex: currentSelectedTheme.primary, token: '--color-saffron' },
              { label: 'Accent (Temple Gold)', hex: currentSelectedTheme.accent, token: '--color-gold' },
              { label: 'Botanical Forest Green', hex: currentSelectedTheme.forest, token: '--color-forest' },
              { label: 'Main Charcoal Text', hex: currentSelectedTheme.charcoal, token: '--color-charcoal' },
              { label: 'Muted Subtitle Text', hex: currentSelectedTheme.muted, token: '--color-muted' }
            ].map(token => (
              <div 
                key={token.token}
                onClick={() => handleCopyHex(token.hex, token.label)}
                className="p-2.5 rounded-xl border border-gold/20 hover:border-gold/50 bg-parchment/40 hover:bg-parchment flex items-center justify-between cursor-pointer transition-all group"
              >
                <div className="flex items-center gap-2.5">
                  <div 
                    className="w-5 h-5 rounded-lg border border-black/10 shadow-2xs shrink-0"
                    style={{ backgroundColor: token.hex }}
                  />
                  <div>
                    <div className="text-xs font-dm font-bold text-charcoal group-hover:text-saffron transition-colors">
                      {token.label}
                    </div>
                    <div className="text-[10px] font-mono text-muted">
                      {token.token}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs font-mono text-charcoal/80">
                  <span>{token.hex}</span>
                  <Copy className="w-3.5 h-3.5 text-muted group-hover:text-charcoal" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (7 Cols): Live Interactive Device Simulator */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-gold/30 shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between pb-2 border-b border-gold/20">
            <div>
              <h3 className="font-serif text-lg font-bold text-charcoal flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-orange-600" />
                <span>Live Interactive Diner View Simulator</span>
              </h3>
              <p className="text-xs text-muted">
                See exactly how diner mobile cameras and digital menus render this background theme in production.
              </p>
            </div>

            {/* Device Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-parchment rounded-xl border border-gold/30">
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                  previewDevice === 'mobile' ? 'bg-white text-orange-700 shadow-2xs' : 'text-charcoal/60'
                }`}
                title="Mobile Screen View"
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                  previewDevice === 'desktop' ? 'bg-white text-orange-700 shadow-2xs' : 'text-charcoal/60'
                }`}
                title="Desktop Screen View"
              >
                <Monitor className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Screen Frame */}
          <div className="flex justify-center p-2 bg-slate-900/5 rounded-2xl border border-gold/20">
            <div 
              className={`transition-all duration-300 rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-800 relative ${
                previewDevice === 'mobile' 
                  ? 'w-full max-w-[340px] min-h-[520px]' 
                  : 'w-full min-h-[440px]'
              }`}
              style={{ 
                backgroundColor: currentSelectedTheme.background,
                backgroundImage: currentSelectedTheme.backgroundImage ? `url("${currentSelectedTheme.backgroundImage}")` : undefined
              }}
            >
              {/* Background texture overlay */}
              {currentSelectedTheme.pattern && currentSelectedTheme.pattern !== 'none' && (
                <div className="absolute inset-0 opacity-30 pointer-events-none">
                  <JaliTexture variant={currentSelectedTheme.pattern} opacity={0.3} />
                </div>
              )}

              {/* Simulated Diner Header */}
              <div 
                className="relative z-10 px-4 py-3 border-b flex items-center justify-between"
                style={{ 
                  backgroundColor: currentSelectedTheme.backgroundLight,
                  borderColor: currentSelectedTheme.border || '#DDD'
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-white p-1 border shadow-xs flex items-center justify-center">
                    <img 
                      src={activeTenant?.websiteConfig?.restaurantLogo || '/logo.png'} 
                      alt="Logo" 
                      className="w-full h-full object-contain" 
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold font-dm truncate" style={{ color: currentSelectedTheme.charcoal }}>
                      {getTenantDisplayName(activeTenant)}
                    </div>
                    <div className="text-[10px]" style={{ color: currentSelectedTheme.muted }}>
                      Table #04 • Pure Veg
                    </div>
                  </div>
                </div>

                <div 
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold font-dm shadow-xs"
                  style={{ 
                    backgroundColor: currentSelectedTheme.primary,
                    color: '#FFFFFF'
                  }}
                >
                  Digital Menu
                </div>
              </div>

              {/* Simulated Category Navigation Strip */}
              <div className="relative z-10 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {['Special Thali', 'Starters', 'Breads & Rice', 'Desserts'].map((cat, idx) => (
                  <div
                    key={cat}
                    className={`px-3 py-1 rounded-full text-[10px] font-dm font-bold shrink-0 transition-all ${
                      idx === 0 
                        ? 'shadow-xs text-white' 
                        : 'border'
                    }`}
                    style={{
                      backgroundColor: idx === 0 ? currentSelectedTheme.primary : currentSelectedTheme.cardBg,
                      borderColor: currentSelectedTheme.border || '#DDD',
                      color: idx === 0 ? '#FFFFFF' : currentSelectedTheme.charcoal
                    }}
                  >
                    {cat}
                  </div>
                ))}
              </div>

              {/* Simulated Dish Cards List */}
              <div className="relative z-10 p-3 space-y-3">
                {[
                  {
                    name: 'Royal Vrindavan Thali',
                    desc: 'A sacred feast with Dal Baati, Shahi Paneer, Churma, Ghee rotis & Kheer.',
                    price: '₹320',
                    badge: 'Chef Signature',
                    veg: 'veg' as const
                  },
                  {
                    name: 'Kashmiri Malai Paneer Tikka',
                    desc: 'Charcoal-grilled cottage cheese marinated in fresh cream & saffron curd.',
                    price: '₹240',
                    badge: 'High Prana',
                    veg: 'veg' as const
                  }
                ].map(dish => (
                  <div
                    key={dish.name}
                    className="p-3 rounded-2xl border shadow-sm space-y-2 transition-transform hover:scale-[1.01]"
                    style={{
                      backgroundColor: currentSelectedTheme.cardBg,
                      borderColor: currentSelectedTheme.border || '#E0E0E0'
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <VegDot type={dish.veg} />
                          <span 
                            className="font-dm font-bold text-xs"
                            style={{ color: currentSelectedTheme.charcoal }}
                          >
                            {dish.name}
                          </span>
                        </div>
                        <p 
                          className="text-[10px] leading-relaxed line-clamp-2"
                          style={{ color: currentSelectedTheme.muted }}
                        >
                          {dish.desc}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span 
                          className="font-bold font-mono text-xs"
                          style={{ color: currentSelectedTheme.primary }}
                        >
                          {dish.price}
                        </span>
                        <div 
                          className="text-[9px] px-1.5 py-0.5 rounded font-bold mt-1"
                          style={{ 
                            backgroundColor: currentSelectedTheme.forest, 
                            color: '#FFFFFF' 
                          }}
                        >
                          {dish.badge}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: `${currentSelectedTheme.border || '#DDD'}40` }}>
                      <span className="text-[10px]" style={{ color: currentSelectedTheme.muted }}>
                        Fresh Daily Batch
                      </span>
                      <button
                        type="button"
                        className="px-2.5 py-1 rounded-lg text-[10px] font-dm font-bold shadow-xs cursor-pointer"
                        style={{
                          backgroundColor: currentSelectedTheme.primary,
                          color: '#FFFFFF'
                        }}
                      >
                        Customize Dish
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* 4. Upload & Create New Theme ("from where I can upload or check the new theme") */}
      <div className="bg-white rounded-3xl border border-gold/30 shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 text-orange-900 text-xs font-bold font-mono">
              <Plus className="w-3.5 h-3.5 text-orange-700" />
              <span>Developer Theme Provisioning Engine</span>
            </div>
            <h3 className="font-serif text-2xl font-bold text-charcoal mt-1 flex items-center gap-2">
              <span>Upload / Register New Background Theme</span>
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Deploy your custom background theme to the central platform registry so every restaurant can use it immediately.
            </p>
          </div>

          {/* Creation Method Tabs */}
          <div className="flex items-center gap-2 p-1 bg-parchment rounded-2xl border border-gold/30">
            <button
              type="button"
              onClick={() => setActiveCreatorTab('visual')}
              className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeCreatorTab === 'visual' ? 'bg-white text-zinc-900 shadow-xs' : 'text-charcoal/70'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 text-orange-600" />
              <span>Visual Theme Builder & Uploader</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveCreatorTab('json')}
              className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeCreatorTab === 'json' ? 'bg-white text-zinc-900 shadow-xs' : 'text-charcoal/70'
              }`}
            >
              <FileCode className="w-3.5 h-3.5 text-orange-600" />
              <span>JSON Spec File Import</span>
            </button>
          </div>
        </div>

        {/* TAB 1: Visual Theme Builder & Wallpaper Uploader */}
        {activeCreatorTab === 'visual' ? (
          <form onSubmit={handleDeployNewTheme} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              
              {/* Theme ID */}
              <div className="space-y-1.5">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1">
                  <span>Theme Slug ID</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newThemeId}
                  onChange={(e) => setNewThemeId(e.target.value)}
                  placeholder="e.g. kashmir-saffron-valley"
                  className="w-full px-4 py-2.5 rounded-xl border border-gold/40 text-xs font-mono bg-parchment-light focus:outline-hidden focus:border-orange-600"
                  required
                />
                <span className="text-[10px] text-muted">Lower-case alphanumeric slug.</span>
              </div>

              {/* Theme Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1">
                  <span>Display Name</span>
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  placeholder="e.g. Kashmir Saffron & Almond"
                  className="w-full px-4 py-2.5 rounded-xl border border-gold/40 text-xs font-dm bg-parchment-light focus:outline-hidden focus:border-orange-600 font-bold"
                  required
                />
                <span className="text-[10px] text-muted">Shown to restaurant owners in settings.</span>
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-dm font-bold text-charcoal">
                  Category Classification
                </label>
                <select
                  value={newThemeCategory}
                  onChange={(e) => setNewThemeCategory(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gold/40 text-xs font-dm bg-white focus:outline-hidden focus:border-orange-600"
                >
                  <option value="heritage">🏛️ Traditional Heritage</option>
                  <option value="royal">👑 Royal Palatial</option>
                  <option value="coastal">🌊 Coastal & Earth</option>
                  <option value="nature">🌿 Ayurvedic Botanical</option>
                  <option value="dark">🌙 Luxury Dark Lounge</option>
                  <option value="minimal">✨ Modern Minimalist</option>
                  <option value="custom">⚡ Custom Developer Theme</option>
                </select>
              </div>

              {/* Description */}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-dm font-bold text-charcoal">
                  Theme Description & Narrative
                </label>
                <input
                  type="text"
                  value={newThemeDescription}
                  onChange={(e) => setNewThemeDescription(e.target.value)}
                  placeholder="e.g. Rich saffron valleys with soft almond parchment and walnut woodwork."
                  className="w-full px-4 py-2.5 rounded-xl border border-gold/40 text-xs font-dm bg-parchment-light focus:outline-hidden focus:border-orange-600"
                />
              </div>

              {/* Dark Theme Toggle */}
              <div className="space-y-1.5 flex flex-col justify-end">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center justify-between p-2.5 rounded-xl border border-gold/30 bg-parchment/40 cursor-pointer">
                  <span className="flex items-center gap-2">
                    {newThemeIsDark ? <Moon className="w-4 h-4 text-orange-600" /> : <Sun className="w-4 h-4 text-amber-500" />}
                    <span>Dark Mode Theme</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={newThemeIsDark}
                    onChange={(e) => {
                      setNewThemeIsDark(e.target.checked);
                      if (e.target.checked) {
                        setNewBackground('#18181B');
                        setNewCardBg('#242427');
                        setNewCharcoal('#F4F4F5');
                        setNewMuted('#A1A1AA');
                      } else {
                        setNewBackground('#F5EDD8');
                        setNewCardBg('#FFFFFF');
                        setNewCharcoal('#2C2C2A');
                        setNewMuted('#6B6B66');
                      }
                    }}
                    className="w-4 h-4 text-orange-600 rounded"
                  />
                </label>
              </div>
            </div>

            {/* Color Palette Controls */}
            <div className="p-5 rounded-2xl bg-parchment/40 border border-gold/30 space-y-4">
              <h4 className="text-xs font-dm font-bold text-charcoal flex items-center gap-2">
                <Palette className="w-4 h-4 text-orange-600" />
                <span>Color Palette Tokens & Hex Pickers</span>
              </h4>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                
                {/* Background Main */}
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-gold/20 shadow-2xs">
                  <label className="text-[11px] font-dm font-bold text-charcoal block">
                    Page Bg
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={newBackground}
                      onChange={(e) => {
                        setNewBackground(e.target.value);
                        setNewBackgroundLight(e.target.value);
                      }}
                      className="w-7 h-7 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newBackground}
                      onChange={(e) => setNewBackground(e.target.value)}
                      className="w-full text-xs font-mono px-1.5 py-1 rounded border border-gold/30"
                    />
                  </div>
                </div>

                {/* Card Background */}
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-gold/20 shadow-2xs">
                  <label className="text-[11px] font-dm font-bold text-charcoal block">
                    Card Bg
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={newCardBg}
                      onChange={(e) => setNewCardBg(e.target.value)}
                      className="w-7 h-7 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newCardBg}
                      onChange={(e) => setNewCardBg(e.target.value)}
                      className="w-full text-xs font-mono px-1.5 py-1 rounded border border-gold/30"
                    />
                  </div>
                </div>

                {/* Primary Brand Saffron */}
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-gold/20 shadow-2xs">
                  <label className="text-[11px] font-dm font-bold text-charcoal block">
                    Primary Saffron
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={newPrimary}
                      onChange={(e) => setNewPrimary(e.target.value)}
                      className="w-7 h-7 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newPrimary}
                      onChange={(e) => setNewPrimary(e.target.value)}
                      className="w-full text-xs font-mono px-1.5 py-1 rounded border border-gold/30"
                    />
                  </div>
                </div>

                {/* Accent Temple Gold */}
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-gold/20 shadow-2xs">
                  <label className="text-[11px] font-dm font-bold text-charcoal block">
                    Accent Gold
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={newAccent}
                      onChange={(e) => setNewAccent(e.target.value)}
                      className="w-7 h-7 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newAccent}
                      onChange={(e) => setNewAccent(e.target.value)}
                      className="w-full text-xs font-mono px-1.5 py-1 rounded border border-gold/30"
                    />
                  </div>
                </div>

                {/* Forest Green */}
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-gold/20 shadow-2xs">
                  <label className="text-[11px] font-dm font-bold text-charcoal block">
                    Forest Green
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={newForest}
                      onChange={(e) => setNewForest(e.target.value)}
                      className="w-7 h-7 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newForest}
                      onChange={(e) => setNewForest(e.target.value)}
                      className="w-full text-xs font-mono px-1.5 py-1 rounded border border-gold/30"
                    />
                  </div>
                </div>

                {/* Charcoal Text */}
                <div className="space-y-1 bg-white p-2.5 rounded-xl border border-gold/20 shadow-2xs">
                  <label className="text-[11px] font-dm font-bold text-charcoal block">
                    Text Charcoal
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={newCharcoal}
                      onChange={(e) => setNewCharcoal(e.target.value)}
                      className="w-7 h-7 rounded border border-gray-300 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={newCharcoal}
                      onChange={(e) => setNewCharcoal(e.target.value)}
                      className="w-full text-xs font-mono px-1.5 py-1 rounded border border-gold/30"
                    />
                  </div>
                </div>

              </div>
            </div>

            {/* Texture Pattern & Custom Wallpaper Upload */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-5 rounded-2xl bg-parchment-light border border-gold/30">
              
              {/* Pattern Selector */}
              <div className="space-y-2">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-orange-600" />
                  <span>Subtle Geometric Background Pattern</span>
                </label>
                <select
                  value={newPattern}
                  onChange={(e) => setNewPattern(e.target.value as any)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gold/40 text-xs font-dm bg-white focus:outline-hidden focus:border-orange-600"
                >
                  <option value="none">None (Clean Flat Color)</option>
                  <option value="jali">Traditional Jali Lattice</option>
                  <option value="lotus">Sacred Lotus Blossom</option>
                  <option value="leaves">Ayurvedic Tulsi Leaves</option>
                  <option value="waves">Flowing Yamuna Waves</option>
                  <option value="mandala">Spiritual Sacred Mandala</option>
                </select>
                <span className="text-[10px] text-muted">
                  Vector patterns dynamically adopt your primary and accent colors with gentle transparency.
                </span>
              </div>

              {/* Custom Image Wallpaper Uploader */}
              <div className="space-y-2">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-orange-600" />
                  <span>Upload Custom Wallpaper / Texture Image</span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2.5 rounded-xl bg-white border border-gold/40 hover:border-orange-600 text-orange-900 text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Choose Texture File</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleBgImageUpload}
                  />

                  {newBgImage ? (
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-10 h-10 rounded-lg border border-gold/40 shadow-xs bg-cover bg-center"
                        style={{ backgroundImage: `url("${newBgImage}")` }}
                      />
                      <button
                        type="button"
                        onClick={() => setNewBgImage('')}
                        className="text-xs text-rose-600 hover:underline font-dm cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted">
                      Optional repeating pattern or wallpaper.
                    </span>
                  )}
                </div>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-dm font-bold text-xs transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-amber-300" />
                <span>Publish Theme to Global Catalog</span>
              </button>
            </div>
          </form>
        ) : (
          /* TAB 2: JSON Spec File Import */
          <form onSubmit={handleJsonImport} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-orange-600" />
                  <span>Paste Theme Catalog JSON or Single Theme Object</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setJsonInput(JSON.stringify({
                      "myCustomTheme": {
                        "name": "Amber Saffron Sunset",
                        "description": "Warm golden hour restaurant palette with roasted chai and cinnamon.",
                        "category": "heritage",
                        "isDark": false,
                        "primary": "#D97706",
                        "background": "#FDFBF7",
                        "cardBg": "#FFFFFF",
                        "accent": "#B45309",
                        "forest": "#15803D",
                        "charcoal": "#1C1917",
                        "muted": "#78716C",
                        "pattern": "jali"
                      }
                    }, null, 2));
                  }}
                  className="text-xs text-orange-700 hover:underline font-dm cursor-pointer"
                >
                  Load Example JSON Spec
                </button>
              </div>

              <textarea
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value);
                  setJsonError(null);
                }}
                rows={10}
                placeholder='{\n  "customId": {\n    "name": "My New Theme",\n    "primary": "#C8650A",\n    "background": "#F5EDD8"\n  }\n}'
                className="w-full p-4 rounded-2xl border border-gold/40 text-xs font-mono bg-slate-950 text-emerald-400 focus:outline-hidden focus:border-orange-600 leading-relaxed"
              />

              {jsonError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-dm font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{jsonError}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-dm font-bold text-xs transition-all shadow-md flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-zinc-200" />
                <span>Parse & Deploy JSON Themes</span>
              </button>
            </div>
          </form>
        )}
      </div>

        </div>
      )}
    </div>
  );
};
