import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Flame,
  Flower2,
  LayoutGrid,
  Leaf,
  Moon,
  Palette,
  RefreshCw,
  Save,
  Sparkles,
  Sun,
  Type,
  Utensils,
  WheatOff,
  Coffee,
  Soup,
  CakeSlice,
  Smartphone,
  SlidersHorizontal,
} from 'lucide-react';
import {
  BRAND_KIT_PRESETS,
  CARD_LAYOUT_OPTIONS,
  DIETARY_BADGE_STYLE_OPTIONS,
  DISH_TITLE_FONT_OPTIONS,
  DENSITY_PADDING,
  ELEVATION_VALUES,
  ICON_SET_OPTIONS,
  MENU_BODY_FONT_OPTIONS,
  RADIUS_VALUES,
  TITLE_SCALE_VALUES,
  BrandKitId,
  CardElevationId,
  CardLayoutId,
  CardRadiusId,
  DietaryBadgeStyleId,
  IconSetId,
  MenuDensityId,
  MenuHeaderStyleId,
  PriceStyleId,
  TenantThemeConfig,
  TitleScaleId,
  getDishTitleFontCss,
  getMenuBodyFontCss,
  loadTenantAppearance,
  resetTenantAppearance,
  saveTenantAppearance,
} from '../../types/appearance';
import { applyTenantAppearanceToDocument } from '../../styles/themeEngine';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { useMenu } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';

type StudioTab = 'kits' | 'colors' | 'fonts' | 'cards' | 'icons';

const PREVIEW_DISHES = [
  {
    id: 'p1',
    name: 'Truffle Paneer Tikka Bowl',
    desc: 'Char-roasted cottage cheese, saffron rice & smoked herb oil.',
    price: 340,
    tags: ['jain', 'gluten-free'] as const,
    emoji: '🍛',
  },
  {
    id: 'p2',
    name: 'Charred Avocado Sourdough',
    desc: 'Toasted country loaf, micro cilantro, chili crunch & sea salt.',
    price: 290,
    tags: ['vegan'] as const,
    emoji: '🥑',
  },
  {
    id: 'p3',
    name: 'Cardamom Cold Brew Tonic',
    desc: 'Slow-steeped arabica, citrus zest & crushed green cardamom.',
    price: 210,
    tags: ['vegan', 'gluten-free'] as const,
    emoji: '☕',
  },
];

const PREVIEW_CATEGORIES = [
  { id: 'all', label: 'All', Icon: Utensils },
  { id: 'mains', label: 'Mains', Icon: Soup },
  { id: 'cafe', label: 'Coffee', Icon: Coffee },
  { id: 'sweets', label: 'Desserts', Icon: CakeSlice },
];

const DIETARY_META = {
  jain: { label: 'Jain', color: '#6D28D9', bg: '#F5F3FF', border: '#C4B5FD', Icon: Flower2 },
  vegan: { label: 'Vegan', color: '#047857', bg: '#ECFDF5', border: '#6EE7B7', Icon: Leaf },
  'gluten-free': { label: 'GF', color: '#B45309', bg: '#FFFBEB', border: '#FCD34D', Icon: WheatOff },
} as const;

const STUDIO_TABS: { id: StudioTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'kits', label: 'Brand Kits', Icon: Sparkles },
  { id: 'colors', label: 'Colors', Icon: Palette },
  { id: 'fonts', label: 'Fonts & Titles', Icon: Type },
  { id: 'cards', label: 'Cards & Layout', Icon: LayoutGrid },
  { id: 'icons', label: 'Icons & Badges', Icon: SlidersHorizontal },
];

const CardLayoutWireframe: React.FC<{ id: CardLayoutId; active: boolean }> = ({ id, active }) => {
  const bar = active ? 'bg-orange-600/50' : 'bg-zinc-300';
  const line = active ? 'bg-orange-300' : 'bg-zinc-200';
  const img = active ? 'bg-orange-200' : 'bg-zinc-200';

  if (id === 'photo-grid-2') {
    return (
      <div className="grid grid-cols-2 gap-1.5 w-full h-14 p-1">
        {[0, 1].map((k) => (
          <div key={k} className="rounded-md bg-white border border-zinc-200 overflow-hidden flex flex-col">
            <div className={`h-7 w-full ${img}`} />
            <div className="p-1 space-y-1">
              <div className={`h-1.5 w-4/5 rounded ${bar}`} />
              <div className={`h-1 w-1/2 rounded ${line}`} />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (id === 'editorial-text') {
    return (
      <div className="w-full h-14 p-2 space-y-2 flex flex-col justify-center">
        {[0, 1].map((k) => (
          <div key={k} className="space-y-1 border-b border-dashed border-zinc-300 pb-1 last:border-0">
            <div className="flex justify-between gap-2">
              <div className={`h-1.5 w-2/3 rounded ${bar}`} />
              <div className={`h-1.5 w-5 rounded ${bar}`} />
            </div>
            <div className={`h-1 w-4/5 rounded ${line}`} />
          </div>
        ))}
      </div>
    );
  }
  if (id === 'hero-feature') {
    return (
      <div className="w-full h-14 p-1">
        <div className={`relative w-full h-full rounded-md ${img} flex flex-col justify-end p-1.5`}>
          <div className={`h-1.5 w-2/3 rounded ${active ? 'bg-zinc-800' : 'bg-zinc-500/40'}`} />
        </div>
      </div>
    );
  }
  if (id === 'magazine-split') {
    return (
      <div className="w-full h-14 p-1.5 flex gap-2 items-center">
        <div className={`w-1/2 h-full rounded-md ${img}`} />
        <div className="w-1/2 space-y-1.5">
          <div className={`h-1.5 w-4/5 rounded ${bar}`} />
          <div className={`h-1 w-full rounded ${line}`} />
          <div className={`h-1.5 w-8 rounded ${bar}`} />
        </div>
      </div>
    );
  }
  if (id === 'price-table') {
    return (
      <div className="w-full h-14 p-2 space-y-1.5 flex flex-col justify-center">
        {[0, 1, 2].map((k) => (
          <div key={k} className="flex items-center justify-between gap-2">
            <div className={`h-1.5 w-3/5 rounded ${bar}`} />
            <div className={`h-2.5 w-7 rounded-full ${active ? 'bg-orange-600/60' : 'bg-zinc-300'}`} />
          </div>
        ))}
      </div>
    );
  }
  // compact-list default
  return (
    <div className="w-full h-14 p-1.5 space-y-1.5 flex flex-col justify-center">
      {[0, 1].map((k) => (
        <div key={k} className="flex items-center justify-between gap-2">
          <div className="space-y-1 flex-1">
            <div className={`h-1.5 w-3/4 rounded ${bar}`} />
            <div className={`h-1 w-1/2 rounded ${line}`} />
          </div>
          <div className={`w-5 h-5 rounded ${img} shrink-0`} />
        </div>
      ))}
    </div>
  );
};

export const MenuAppearanceStudio: React.FC = () => {
  const { activeTenant, logAuditEvent } = useMenu();
  const { success: toastSuccess, info: toastInfo } = useToast();
  const tenantSlug = getTenantSlug(activeTenant);
  const tenantName = getTenantDisplayName(activeTenant);

  const [config, setConfig] = useState<TenantThemeConfig>(() => loadTenantAppearance(tenantSlug));
  const [activeTab, setActiveTab] = useState<StudioTab>('kits');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    setConfig(loadTenantAppearance(tenantSlug));
    setHasUnsavedChanges(false);
  }, [tenantSlug]);

  const updateConfig = (updater: (prev: TenantThemeConfig) => TenantThemeConfig) => {
    setConfig((prev) => updater(prev));
    setHasUnsavedChanges(true);
  };

  const applyKit = (kitId: BrandKitId) => {
    const found = BRAND_KIT_PRESETS.find((k) => k.id === kitId);
    if (!found) return;
    setConfig({
      ...found.config,
      palette: { ...found.config.palette },
      fonts: { ...found.config.fonts },
    });
    setHasUnsavedChanges(true);
    toastInfo(`Applied "${found.name}" brand kit — preview on right.`);
  };

  const handleSavePublish = () => {
    saveTenantAppearance(tenantSlug, config);
    applyTenantAppearanceToDocument(config);
    setHasUnsavedChanges(false);
    logAuditEvent?.({
      actorName: tenantName,
      actorRole: 'owner',
      actionType: 'theme_palette_change',
      actionTitle: 'Menu Appearance Published',
      targetEntity: tenantName,
      summary: `Published Menu Appearance (${config.brandKitId}, font: ${config.fonts.dishTitle}, card: ${config.cardLayout}, icons: ${config.iconSet}) for ${tenantName}`,
      severity: 'info',
    });
    toastSuccess(`Published appearance for ${tenantName}`);
  };

  const handleReset = () => {
    const def = resetTenantAppearance(tenantSlug);
    setConfig(def);
    setHasUnsavedChanges(false);
    toastInfo('Reset to Modern Bistro default appearance.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${tenantSlug}-menu-appearance.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toastSuccess('Exported menu appearance JSON');
  };

  const previewTitleFont = useMemo(() => getDishTitleFontCss(config.fonts.dishTitle), [config.fonts.dishTitle]);
  const previewBodyFont = useMemo(() => getMenuBodyFontCss(config.fonts.body), [config.fonts.body]);
  const previewElevation = ELEVATION_VALUES[config.elevation];
  const previewRadius = RADIUS_VALUES[config.radius];
  const previewPadding = DENSITY_PADDING[config.density];
  const previewTitleScale = Number(TITLE_SCALE_VALUES[config.fonts.scale]);

  const renderDietaryTag = (tagId: keyof typeof DIETARY_META) => {
    const meta = DIETARY_META[tagId];
    const TagIcon = meta.Icon;

    if (config.iconSet === 'classic-indian-square') {
      return (
        <span
          key={tagId}
          className="inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded border"
          style={{ borderColor: meta.border, color: meta.color, backgroundColor: meta.bg }}
        >
          <span
            className="w-2.5 h-2.5 border flex items-center justify-center rounded-[2px]"
            style={{ borderColor: meta.color }}
          >
            <span className="w-1 h-1 rounded-full" style={{ backgroundColor: meta.color }} />
          </span>
          {meta.label}
        </span>
      );
    }

    if (config.dietaryBadgeStyle === 'solid-dot') {
      return (
        <span
          key={tagId}
          className="inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-full border"
          style={{
            borderColor: config.palette.border,
            color: config.palette.text,
            backgroundColor: config.palette.isDark ? '#1E293B' : '#FFFFFF',
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
          {meta.label}
        </span>
      );
    }

    if (config.dietaryBadgeStyle === 'compact-icon' && config.iconSet !== 'text-only') {
      return (
        <span
          key={tagId}
          title={meta.label}
          className="inline-flex items-center justify-center w-5 h-5 rounded-md border"
          style={{ borderColor: meta.border, color: meta.color, backgroundColor: meta.bg }}
        >
          <TagIcon className="w-2.5 h-2.5" aria-hidden="true" />
        </span>
      );
    }

    const outlined = config.dietaryBadgeStyle === 'outlined';
    return (
      <span
        key={tagId}
        className="inline-flex items-center gap-1 text-[9px] font-semibold px-1.5 py-0.5 rounded-md border"
        style={{
          borderColor: outlined ? meta.color : meta.border,
          color: meta.color,
          backgroundColor: outlined ? 'transparent' : meta.bg,
        }}
      >
        {config.iconSet !== 'text-only' && <TagIcon className="w-2.5 h-2.5" aria-hidden="true" />}
        <span>{meta.label}</span>
      </span>
    );
  };

  const renderPrice = (price: number) => {
    const label = `₹${price}`;
    if (config.fonts.priceStyle === 'bold-pill') {
      return (
        <span
          className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white tabular-nums shrink-0"
          style={{ backgroundColor: config.palette.primary }}
        >
          {label}
        </span>
      );
    }
    return (
      <span
        className={`text-xs font-bold tabular-nums shrink-0 ${
          config.fonts.priceStyle === 'serif-classic' ? 'font-serif italic' : ''
        }`}
        style={{ color: config.palette.primary }}
      >
        {label}
      </span>
    );
  };

  const renderCard = (dish: (typeof PREVIEW_DISHES)[number]) => {
    const cardStyle: React.CSSProperties = {
      backgroundColor: config.palette.card,
      borderColor: config.palette.border,
      borderRadius: previewRadius,
      boxShadow: previewElevation.shadow,
      borderWidth: previewElevation.borderWidth,
      borderStyle: 'solid',
      padding: previewPadding,
    };

    const titleStyle: React.CSSProperties = {
      fontFamily: previewTitleFont,
      textTransform: config.fonts.titleCase === 'uppercase' ? 'uppercase' : 'none',
      color: config.palette.text,
      fontSize: `${0.82 * previewTitleScale}rem`,
      lineHeight: 1.25,
    };

    const thumb = (
      <div
        className="flex items-center justify-center text-lg shrink-0 select-none"
        style={{
          backgroundColor: config.palette.isDark ? '#1E293B' : '#F1F5F9',
          borderRadius: `calc(${previewRadius} * 0.65)`,
          width: config.cardLayout === 'hero-feature' ? '100%' : config.cardLayout === 'photo-grid-2' ? '100%' : '52px',
          height: config.cardLayout === 'hero-feature' ? '82px' : config.cardLayout === 'photo-grid-2' ? '62px' : '52px',
        }}
      >
        {dish.emoji}
      </div>
    );

    if (config.cardLayout === 'price-table') {
      return (
        <div key={dish.id} style={cardStyle} className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold truncate" style={titleStyle}>{dish.name}</p>
            <div className="flex items-center gap-1 mt-1">{dish.tags.map(renderDietaryTag)}</div>
          </div>
          {renderPrice(dish.price)}
        </div>
      );
    }

    if (config.cardLayout === 'editorial-text') {
      return (
        <div
          key={dish.id}
          className="py-2 border-b border-dashed last:border-b-0"
          style={{ borderColor: config.palette.border }}
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold" style={titleStyle}>{dish.name}</p>
            {renderPrice(dish.price)}
          </div>
          <p className="text-[10px] mt-0.5 leading-snug" style={{ color: config.palette.muted }}>
            {dish.desc}
          </p>
          <div className="flex items-center gap-1 mt-1.5">{dish.tags.map(renderDietaryTag)}</div>
        </div>
      );
    }

    if (config.cardLayout === 'photo-grid-2' || config.cardLayout === 'hero-feature') {
      return (
        <div key={dish.id} style={cardStyle} className="flex flex-col gap-2">
          {thumb}
          <div className="space-y-1">
            <div className="flex items-start justify-between gap-1.5">
              <p className="font-semibold" style={titleStyle}>{dish.name}</p>
              {renderPrice(dish.price)}
            </div>
            {config.cardLayout === 'hero-feature' && (
              <p className="text-[10px] leading-snug" style={{ color: config.palette.muted }}>
                {dish.desc}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-1 pt-0.5">{dish.tags.map(renderDietaryTag)}</div>
          </div>
        </div>
      );
    }

    if (config.cardLayout === 'magazine-split') {
      return (
        <div key={dish.id} style={cardStyle} className="flex items-center gap-2.5">
          {thumb}
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-semibold truncate" style={titleStyle}>{dish.name}</p>
            <p className="text-[9.5px] line-clamp-2 leading-snug" style={{ color: config.palette.muted }}>
              {dish.desc}
            </p>
            <div className="flex items-center justify-between gap-1 pt-0.5">
              <div className="flex items-center gap-1">{dish.tags.map(renderDietaryTag)}</div>
              {renderPrice(dish.price)}
            </div>
          </div>
        </div>
      );
    }

    // compact-list default
    return (
      <div key={dish.id} style={cardStyle} className="flex items-start justify-between gap-2.5">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5">{dish.tags.map(renderDietaryTag)}</div>
          <p className="font-semibold" style={titleStyle}>{dish.name}</p>
          <p className="text-[10px] line-clamp-2 leading-snug" style={{ color: config.palette.muted }}>
            {dish.desc}
          </p>
          <div className="pt-0.5">{renderPrice(dish.price)}</div>
        </div>
        {thumb}
      </div>
    );
  };

  return (
    <div id="menu-appearance-studio" data-testid="menu-appearance-studio" className="space-y-6 font-sans">
      {/* Crisp Indigo SaaS Studio Header */}
      <div className="bg-zinc-950 text-white rounded-2xl p-6 border border-zinc-800 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-orange-400">
            Menu Appearance Studio · {tenantName}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Customize Fonts, Card Layouts, Icons &amp; Colors
          </h2>
          <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
            Pick a one-click starter kit or fine-tune dish-name fonts, card layouts, icon sets, badge styles, and surface colors — preview changes live inside the phone frame before publishing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[38px] px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[38px] px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            data-testid="appearance-publish-btn"
            onClick={handleSavePublish}
            className="min-h-[38px] px-4 py-2 rounded-lg bg-orange-700 hover:bg-orange-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm shadow-orange-700/25 transition-colors"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {hasUnsavedChanges ? 'Publish Changes' : 'Published'}
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Controls (Left) + Sticky Mobile Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-5">
          {/* Focused Sub-Tab Bar */}
          <div
            role="tablist"
            aria-label="Appearance customization sections"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-zinc-100 p-1.5 rounded-xl border border-zinc-200"
          >
            {STUDIO_TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  data-testid={`appearance-tab-${id}`}
                  onClick={() => setActiveTab(id)}
                  className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-all ${
                    active
                      ? 'bg-white text-orange-800 shadow-xs border border-zinc-200'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panel Content */}
          <div className="bg-white rounded-2xl border border-zinc-200 shadow-xs p-5 sm:p-6">
            {activeTab === 'kits' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-zinc-900">One-Click Starter Brand Kits</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Instantly configure matching fonts, colors, card layout, icon style, and header layout for your restaurant type.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {BRAND_KIT_PRESETS.map((kit) => {
                    const isActive = config.brandKitId === kit.id;
                    return (
                      <button
                        key={kit.id}
                        type="button"
                        data-testid={`brand-kit-${kit.id}`}
                        aria-pressed={isActive}
                        onClick={() => applyKit(kit.id)}
                        className={`text-left p-4 rounded-xl border transition-all cursor-pointer space-y-3 ${
                          isActive
                            ? 'border-orange-700 ring-2 ring-orange-600/20 bg-orange-50'
                            : 'border-zinc-200 hover:border-zinc-300 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-5 h-5 rounded-md border border-black/10"
                              style={{ backgroundColor: kit.config.palette.primary }}
                            />
                            <span
                              className="w-5 h-5 rounded-md border border-black/10"
                              style={{ backgroundColor: kit.config.palette.surface }}
                            />
                            <span
                              className="w-5 h-5 rounded-md border border-black/10"
                              style={{ backgroundColor: kit.config.palette.text }}
                            />
                          </div>
                          {isActive && (
                            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-700 text-white">
                              <Check className="w-3 h-3" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                            {kit.category}
                          </p>
                          <p
                            className="text-base font-bold text-zinc-900 mt-0.5"
                            style={{ fontFamily: getDishTitleFontCss(kit.config.fonts.dishTitle) }}
                          >
                            {kit.name}
                          </p>
                          <p className="text-xs text-zinc-500 mt-1 leading-snug">{kit.tagline}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">Menu Color Tokens</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Customize your restaurant&apos;s public QR menu colors independently of the SaaS dashboard.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((prev) => {
                        const nextDark = !prev.palette.isDark;
                        return {
                          ...prev,
                          palette: {
                            ...prev.palette,
                            isDark: nextDark,
                            surface: nextDark ? '#0B1120' : '#F8FAFC',
                            card: nextDark ? '#111827' : '#FFFFFF',
                            text: nextDark ? '#F8FAFC' : '#0F172A',
                            muted: nextDark ? '#94A3B8' : '#475569',
                            border: nextDark ? '#1E293B' : '#E2E8F0',
                          },
                        };
                      })
                    }
                    className="min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {config.palette.isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    {config.palette.isDark ? 'Switch to Light Canvas' : 'Switch to Dark Mode'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(
                    [
                      ['primary', 'Brand Accent'],
                      ['surface', 'Page Background'],
                      ['card', 'Dish Card Fill'],
                      ['text', 'Primary Ink'],
                      ['muted', 'Description Ink'],
                      ['border', 'Card Border'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 bg-zinc-50/60"
                    >
                      <div>
                        <span className="text-xs font-semibold text-zinc-900 block">{label}</span>
                        <span className="text-[11px] font-mono text-zinc-500 uppercase">
                          {config.palette[key]}
                        </span>
                      </div>
                      <input
                        type="color"
                        value={config.palette[key]}
                        onChange={(e) => {
                          const val = e.target.value;
                          updateConfig((prev) => ({
                            ...prev,
                            palette: {
                              ...prev.palette,
                              [key]: val,
                              ...(key === 'primary' ? { primaryDark: val } : {}),
                            },
                          }));
                        }}
                        className="w-9 h-9 rounded-lg border border-zinc-300 cursor-pointer bg-transparent"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'fonts' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">Dish Name Font</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Choose the exact typeface used to write dish titles across your QR menu.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {DISH_TITLE_FONT_OPTIONS.map((font) => {
                      const active = config.fonts.dishTitle === font.id;
                      return (
                        <button
                          key={font.id}
                          type="button"
                          data-testid={`dish-font-${font.id}`}
                          aria-pressed={active}
                          onClick={() =>
                            updateConfig((prev) => ({
                              ...prev,
                              fonts: { ...prev.fonts, dishTitle: font.id },
                            }))
                          }
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                            active
                              ? 'border-orange-700 bg-orange-50 ring-2 ring-orange-600/20'
                              : 'border-zinc-200 hover:border-zinc-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-zinc-600">{font.label}</span>
                            {active && <Check className="w-3.5 h-3.5 text-orange-700" aria-hidden="true" />}
                          </div>
                          <p
                            className="text-base font-bold text-zinc-900 leading-snug"
                            style={{ fontFamily: font.cssFamily }}
                          >
                            {font.sample}
                          </p>
                          <p className="text-[10px] text-zinc-500">{font.vibe}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-zinc-200">
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">Description Font</h4>
                    <div className="grid grid-cols-2 gap-2">
                      {MENU_BODY_FONT_OPTIONS.map((font) => {
                        const active = config.fonts.body === font.id;
                        return (
                          <button
                            key={font.id}
                            type="button"
                            onClick={() =>
                              updateConfig((prev) => ({
                                ...prev,
                                fonts: { ...prev.fonts, body: font.id },
                              }))
                            }
                            className={`text-left px-3 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              active
                                ? 'border-orange-700 bg-orange-50 text-orange-800'
                                : 'border-zinc-200 text-zinc-700 hover:border-zinc-300'
                            }`}
                            style={{ fontFamily: font.cssFamily }}
                          >
                            {font.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                      Title Size, Case &amp; Price Style
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {(['compact', 'standard', 'large'] as TitleScaleId[]).map((scale) => (
                        <button
                          key={scale}
                          type="button"
                          onClick={() =>
                            updateConfig((prev) => ({ ...prev, fonts: { ...prev.fonts, scale } }))
                          }
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                            config.fonts.scale === scale
                              ? 'border-orange-700 bg-orange-700 text-white'
                              : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                          }`}
                        >
                          {scale}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateConfig((prev) => ({
                            ...prev,
                            fonts: {
                              ...prev.fonts,
                              titleCase: prev.fonts.titleCase === 'uppercase' ? 'normal' : 'uppercase',
                            },
                          }))
                        }
                        className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                          config.fonts.titleCase === 'uppercase'
                            ? 'border-orange-700 bg-orange-700 text-white'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                        }`}
                      >
                        {config.fonts.titleCase === 'uppercase' ? 'UPPERCASE' : 'Title Case'}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(
                        [
                          ['tabular-sans', 'Clean ₹340'],
                          ['serif-classic', 'Classic ₹340'],
                          ['bold-pill', 'Pill Badge'],
                        ] as [PriceStyleId, string][]
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            updateConfig((prev) => ({
                              ...prev,
                              fonts: { ...prev.fonts, priceStyle: id },
                            }))
                          }
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                            config.fonts.priceStyle === id
                              ? 'border-orange-700 bg-orange-50 text-orange-800'
                              : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'cards' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">Dish Card Layout</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Select how every dish card renders across smartphones and tablets.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {CARD_LAYOUT_OPTIONS.map((opt) => {
                      const active = config.cardLayout === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`card-layout-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => updateConfig((prev) => ({ ...prev, cardLayout: opt.id }))}
                          className={`text-left p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                            active
                              ? 'border-orange-700 bg-orange-50 ring-2 ring-orange-600/20'
                              : 'border-zinc-200 hover:border-zinc-300 bg-white'
                          }`}
                        >
                          <div className="rounded-lg bg-zinc-50 border border-zinc-200 overflow-hidden">
                            <CardLayoutWireframe id={opt.id} active={active} />
                          </div>
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-zinc-900">{opt.label}</span>
                              {active && <Check className="w-3.5 h-3.5 text-orange-700" aria-hidden="true" />}
                            </div>
                            <p className="text-[11px] text-zinc-500 leading-snug mt-0.5">{opt.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-zinc-200">
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold text-zinc-700 uppercase tracking-wide">Corner Radius</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(['sharp', 'modern', 'rounded', 'pill'] as CardRadiusId[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => updateConfig((prev) => ({ ...prev, radius: r }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                            config.radius === r
                              ? 'bg-orange-700 text-white border-orange-700'
                              : 'border-zinc-200 text-zinc-700'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold text-zinc-700 uppercase tracking-wide">Elevation</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(['flat', 'border', 'shadow', 'soft-tint'] as CardElevationId[]).map((e) => (
                        <button
                          key={e}
                          type="button"
                          onClick={() => updateConfig((prev) => ({ ...prev, elevation: e }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                            config.elevation === e
                              ? 'bg-orange-700 text-white border-orange-700'
                              : 'border-zinc-200 text-zinc-700'
                          }`}
                        >
                          {e.replace('-', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold text-zinc-700 uppercase tracking-wide">Density</h4>
                    <div className="flex gap-1.5">
                      {(['cozy', 'compact'] as MenuDensityId[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => updateConfig((prev) => ({ ...prev, density: d }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                            config.density === d
                              ? 'bg-orange-700 text-white border-orange-700'
                              : 'border-zinc-200 text-zinc-700'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold text-zinc-700 uppercase tracking-wide">Header Style</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          ['minimal-sticky', 'Minimal'],
                          ['centered-logo', 'Centered'],
                          ['hero-cover', 'Hero Cover'],
                        ] as [MenuHeaderStyleId, string][]
                      ).map(([h, label]) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => updateConfig((prev) => ({ ...prev, headerStyle: h }))}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                            config.headerStyle === h
                              ? 'bg-orange-700 text-white border-orange-700'
                              : 'border-zinc-200 text-zinc-700'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'icons' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900">Icon Set Style</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Choose how category and dietary icons render across cards and filter bars.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {ICON_SET_OPTIONS.map((opt) => {
                      const active = config.iconSet === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`icon-set-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => updateConfig((prev) => ({ ...prev, iconSet: opt.id }))}
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                            active
                              ? 'border-orange-700 bg-orange-50 ring-2 ring-orange-600/20'
                              : 'border-zinc-200 hover:border-zinc-300 bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              {opt.id === 'solid-filled' ? (
                                <span className="p-1.5 rounded-lg bg-zinc-900 text-white">
                                  <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                              ) : opt.id === 'soft-duotone' ? (
                                <span className="p-1.5 rounded-lg bg-orange-100 text-orange-800">
                                  <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                              ) : opt.id === 'classic-indian-square' ? (
                                <span className="w-6 h-6 border-2 border-emerald-600 rounded flex items-center justify-center">
                                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                                </span>
                              ) : opt.id === 'text-only' ? (
                                <span className="px-2 py-0.5 rounded bg-zinc-100 text-[10px] font-bold text-zinc-700">
                                  AA
                                </span>
                              ) : (
                                <span className="p-1.5 rounded-lg border border-zinc-300 text-zinc-700">
                                  <Utensils className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                            {active && <Check className="w-3.5 h-3.5 text-orange-700" aria-hidden="true" />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-zinc-900">{opt.label}</p>
                            <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{opt.description}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-zinc-200">
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                      Dietary Badge Style
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DIETARY_BADGE_STYLE_OPTIONS.map((styleOpt) => {
                        const active = config.dietaryBadgeStyle === styleOpt.id;
                        return (
                          <button
                            key={styleOpt.id}
                            type="button"
                            onClick={() =>
                              updateConfig((prev) => ({
                                ...prev,
                                dietaryBadgeStyle: styleOpt.id,
                              }))
                            }
                            className={`text-left p-2.5 rounded-lg border cursor-pointer ${
                              active
                                ? 'border-orange-700 bg-orange-50 text-orange-900'
                                : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            <p className="text-xs font-bold">{styleOpt.label}</p>
                            <p className="text-[10px] text-zinc-500">{styleOpt.description}</p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-zinc-900 uppercase tracking-wide">
                      Category Navigation Icons
                    </h4>
                    <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50 cursor-pointer">
                      <div>
                        <p className="text-xs font-bold text-zinc-900">Show icons beside categories</p>
                        <p className="text-[11px] text-zinc-500">
                          Toggle icons next to Mains, Coffee, Desserts, and Dietary pills.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={config.categoryIconsEnabled}
                        onChange={(e) =>
                          updateConfig((prev) => ({
                            ...prev,
                            categoryIconsEnabled: e.target.checked,
                          }))
                        }
                        className="w-4 h-4 accent-orange-700 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Live Mobile Phone Frame Preview */}
        <div className="xl:col-span-4 xl:sticky xl:top-6">
          <div className="bg-zinc-100 border border-zinc-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-zinc-900 inline-flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-orange-700" aria-hidden="true" />
                Live Mobile Preview
              </span>
              <span className="text-[11px] font-mono text-zinc-500">360px</span>
            </div>

            <div
              data-testid="appearance-live-preview"
              data-card-layout={config.cardLayout}
              data-icon-set={config.iconSet}
              data-dish-font={config.fonts.dishTitle}
              className="mx-auto max-w-[320px] rounded-[28px] border-[6px] border-zinc-900 overflow-hidden shadow-xl transition-colors"
              style={{ backgroundColor: config.palette.surface, fontFamily: previewBodyFont }}
            >
              {/* Simulated Phone Header */}
              <div
                className="px-4 py-3 border-b"
                style={{
                  backgroundColor:
                    config.headerStyle === 'hero-cover'
                      ? config.palette.primary
                      : config.palette.card,
                  borderColor: config.palette.border,
                  textAlign: config.headerStyle === 'centered-logo' ? 'center' : 'left',
                  color: config.headerStyle === 'hero-cover' ? '#FFFFFF' : config.palette.text,
                }}
              >
                <p
                  className="text-sm font-bold leading-tight"
                  style={{ fontFamily: previewTitleFont }}
                >
                  {tenantName}
                </p>
                <p
                  className="text-[10px] opacity-80 mt-0.5"
                  style={{
                    color:
                      config.headerStyle === 'hero-cover' ? '#FFFFFF' : config.palette.muted,
                  }}
                >
                  Digital QR Menu · Table 04
                </p>
              </div>

              {/* Category Chips */}
              <div
                className="px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b"
                style={{ borderColor: config.palette.border }}
              >
                {PREVIEW_CATEGORIES.map(({ id, label, Icon }, idx) => (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0"
                    style={
                      idx === 0
                        ? { backgroundColor: config.palette.primary, color: '#FFFFFF' }
                        : {
                            backgroundColor: config.palette.card,
                            color: config.palette.muted,
                            border: `1px solid ${config.palette.border}`,
                          }
                    }
                  >
                    {config.categoryIconsEnabled && config.iconSet !== 'text-only' && (
                      <Icon className="w-2.5 h-2.5" aria-hidden="true" />
                    )}
                    {label}
                  </span>
                ))}
              </div>

              {/* Dishes Preview Container */}
              <div
                className={
                  config.cardLayout === 'photo-grid-2'
                    ? 'p-3 grid grid-cols-2 gap-2.5'
                    : config.cardLayout === 'editorial-text'
                    ? 'px-3 py-2'
                    : 'p-3 space-y-2.5'
                }
              >
                {PREVIEW_DISHES.map(renderCard)}
              </div>
            </div>

            <p className="text-[11px] text-center text-zinc-500">
              Font: <strong className="text-zinc-700">{config.fonts.dishTitle}</strong> · Card:{' '}
              <strong className="text-zinc-700">{config.cardLayout}</strong> · Icons:{' '}
              <strong className="text-zinc-700">{config.iconSet}</strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
