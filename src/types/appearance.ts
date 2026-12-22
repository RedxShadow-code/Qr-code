/**
 * Per-Tenant Menu Appearance & Customization Schema
 *
 * Powers fonts (dish names, body, prices), 6 card layout presets, 5 icon packs,
 * dietary badge styles, surface shape/elevation/density, header presets, and
 * 6 one-click industry starter brand kits.
 */

export type DishTitleFontId =
  | 'inter'
  | 'plus-jakarta'
  | 'playfair'
  | 'dm-serif'
  | 'fraunces'
  | 'space-grotesk'
  | 'bricolage'
  | 'poppins'
  | 'yatra';

export type MenuBodyFontId = 'inter' | 'dm-sans' | 'nunito' | 'plus-jakarta';

export type CardLayoutId =
  | 'compact-list'
  | 'photo-grid-2'
  | 'editorial-text'
  | 'hero-feature'
  | 'magazine-split'
  | 'price-table';

export type IconSetId =
  | 'lucide-outline'
  | 'solid-filled'
  | 'soft-duotone'
  | 'classic-indian-square'
  | 'text-only';

export type DietaryBadgeStyleId =
  | 'soft-pill'
  | 'outlined'
  | 'solid-dot'
  | 'compact-icon';

export type CardRadiusId = 'sharp' | 'modern' | 'rounded' | 'pill';
export type CardElevationId = 'flat' | 'border' | 'shadow' | 'soft-tint';
export type MenuDensityId = 'cozy' | 'compact';
export type MenuHeaderStyleId = 'hero-cover' | 'centered-logo' | 'minimal-sticky';
export type PriceStyleId = 'tabular-sans' | 'serif-classic' | 'bold-pill';
export type TitleScaleId = 'compact' | 'standard' | 'large';
export type BrandKitId =
  | 'modern-bistro'
  | 'artisan-cafe'
  | 'fine-dining-dark'
  | 'street-food-bold'
  | 'clean-minimal'
  | 'heritage-indian';

export interface TenantThemeConfig {
  brandKitId: BrandKitId;
  palette: {
    primary: string;
    primaryDark: string;
    surface: string;
    card: string;
    text: string;
    muted: string;
    border: string;
    isDark: boolean;
  };
  fonts: {
    dishTitle: DishTitleFontId;
    body: MenuBodyFontId;
    priceStyle: PriceStyleId;
    titleCase: 'normal' | 'uppercase';
    scale: TitleScaleId;
  };
  cardLayout: CardLayoutId;
  iconSet: IconSetId;
  categoryIconsEnabled: boolean;
  dietaryBadgeStyle: DietaryBadgeStyleId;
  radius: CardRadiusId;
  elevation: CardElevationId;
  density: MenuDensityId;
  headerStyle: MenuHeaderStyleId;
}

export interface FontOptionMeta<T extends string> {
  id: T;
  label: string;
  cssFamily: string;
  sample: string;
  vibe: string;
}

export const DISH_TITLE_FONT_OPTIONS: readonly FontOptionMeta<DishTitleFontId>[] = [
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
    sample: 'Truffle Mushroom Flatbread',
    vibe: 'Crisp SaaS & Modern Bistro',
  },
  {
    id: 'inter',
    label: 'Inter',
    cssFamily: '"Inter", system-ui, sans-serif',
    sample: 'Smoked Paneer Tikka Bowl',
    vibe: 'Clean & High-Readability',
  },
  {
    id: 'playfair',
    label: 'Playfair Display',
    cssFamily: '"Playfair Display", Georgia, serif',
    sample: 'Saffron Risotto & Aged Herb Oil',
    vibe: 'Fine Dining & Wine Bars',
  },
  {
    id: 'dm-serif',
    label: 'DM Serif Display',
    cssFamily: '"DM Serif Display", Georgia, serif',
    sample: 'Roasted Heirloom Tomato Burrata',
    vibe: 'Editorial Restaurant Menus',
  },
  {
    id: 'fraunces',
    label: 'Fraunces',
    cssFamily: '"Fraunces", Georgia, serif',
    sample: 'Cardamom Honey Croissant',
    vibe: 'Artisan Café & Bakery',
  },
  {
    id: 'space-grotesk',
    label: 'Space Grotesk',
    cssFamily: '"Space Grotesk", "Inter", sans-serif',
    sample: 'Crispy Lotus Stem Bao',
    vibe: 'Contemporary Asian & Cocktail',
  },
  {
    id: 'bricolage',
    label: 'Bricolage Grotesque',
    cssFamily: '"Bricolage Grotesque", "Inter", sans-serif',
    sample: 'Double Smash Cheese Burger',
    vibe: 'Bold Street Food & QSR',
  },
  {
    id: 'poppins',
    label: 'Poppins',
    cssFamily: '"Poppins", "Inter", sans-serif',
    sample: 'Matcha Oat Iced Latte',
    vibe: 'Friendly Fast-Casual & Cloud',
  },
  {
    id: 'yatra',
    label: 'Yatra One',
    cssFamily: '"Yatra One", "Cormorant Garamond", serif',
    sample: 'Royal Marwari Dal Baati Thali',
    vibe: 'Heritage Indian & Sattvic',
  },
];

export const MENU_BODY_FONT_OPTIONS: readonly FontOptionMeta<MenuBodyFontId>[] = [
  {
    id: 'inter',
    label: 'Inter',
    cssFamily: '"Inter", system-ui, sans-serif',
    sample: 'Slow-simmered in cold-pressed oil with toasted spices.',
    vibe: 'Sharp & neutral',
  },
  {
    id: 'dm-sans',
    label: 'DM Sans',
    cssFamily: '"DM Sans", "Inter", sans-serif',
    sample: 'Slow-simmered in cold-pressed oil with toasted spices.',
    vibe: 'Geometric & balanced',
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", "Inter", sans-serif',
    sample: 'Slow-simmered in cold-pressed oil with toasted spices.',
    vibe: 'Modern hospitality',
  },
  {
    id: 'nunito',
    label: 'Nunito',
    cssFamily: '"Nunito", "Inter", sans-serif',
    sample: 'Slow-simmered in cold-pressed oil with toasted spices.',
    vibe: 'Warm & approachable',
  },
];

export interface CardLayoutMeta {
  id: CardLayoutId;
  label: string;
  description: string;
  bestFor: string;
}

export const CARD_LAYOUT_OPTIONS: readonly CardLayoutMeta[] = [
  {
    id: 'compact-list',
    label: 'Compact List',
    description: 'Text left, crisp thumbnail right. Fastest thumb scrolling on mobile.',
    bestFor: 'Fast QR dining & large menus',
  },
  {
    id: 'photo-grid-2',
    label: 'Photo Grid (2-Col)',
    description: 'Visual two-column cards putting dish photography front and center.',
    bestFor: 'Cafés, bakeries & desserts',
  },
  {
    id: 'editorial-text',
    label: 'Editorial Text-Only',
    description: 'Clean typographic menu rows with dotted leaders and no photo clutter.',
    bestFor: 'Fine dining & wine lists',
  },
  {
    id: 'hero-feature',
    label: 'Hero Feature Card',
    description: 'Wide full-bleed photo cards highlighting signature plates and thalis.',
    bestFor: 'Chef specials & platters',
  },
  {
    id: 'magazine-split',
    label: 'Magazine Split',
    description: 'Balanced side-by-side image and storytelling description layout.',
    bestFor: 'Boutique kitchens & bistros',
  },
  {
    id: 'price-table',
    label: 'Price-Forward Rows',
    description: 'Ultra-scannable menu rows with bold aligned prices for quick orders.',
    bestFor: 'Bars, QSR & food courts',
  },
];

export interface IconSetMeta {
  id: IconSetId;
  label: string;
  description: string;
}

export const ICON_SET_OPTIONS: readonly IconSetMeta[] = [
  {
    id: 'lucide-outline',
    label: 'Minimal Outline',
    description: 'Crisp single-stroke line icons for a refined software feel.',
  },
  {
    id: 'solid-filled',
    label: 'Filled Solid',
    description: 'Bold filled icon badges that stand out at small mobile sizes.',
  },
  {
    id: 'soft-duotone',
    label: 'Soft Duotone',
    description: 'Tinted icon wells blending gently with your brand accent color.',
  },
  {
    id: 'classic-indian-square',
    label: 'Classic Veg/Diet Marks',
    description: 'Traditional square dot symbols alongside dietary indicators.',
  },
  {
    id: 'text-only',
    label: 'Text-Only Minimal',
    description: 'Pure typographic dietary labels without decorative icons.',
  },
];

export interface DietaryBadgeStyleMeta {
  id: DietaryBadgeStyleId;
  label: string;
  description: string;
}

export const DIETARY_BADGE_STYLE_OPTIONS: readonly DietaryBadgeStyleMeta[] = [
  { id: 'soft-pill', label: 'Soft Tinted Tag', description: 'Gentle colored background with dark readable label' },
  { id: 'outlined', label: 'Crisp Outlined', description: 'Clean white fill with bold colored hairline border' },
  { id: 'solid-dot', label: 'Minimal Dot + Label', description: 'Neutral chip with a bright status indicator dot' },
  { id: 'compact-icon', label: 'Compact Icon Chip', description: 'Space-saving icon-first badge for dense grids' },
];

export const RADIUS_VALUES: Record<CardRadiusId, string> = {
  sharp: '2px',
  modern: '10px',
  rounded: '18px',
  pill: '26px',
};

export const ELEVATION_VALUES: Record<CardElevationId, { shadow: string; borderWidth: string }> = {
  flat: { shadow: 'none', borderWidth: '0px' },
  border: { shadow: 'none', borderWidth: '1px' },
  shadow: { shadow: '0 8px 24px -6px rgba(15, 23, 42, 0.12)', borderWidth: '1px' },
  'soft-tint': { shadow: '0 2px 10px -2px rgba(15, 23, 42, 0.06)', borderWidth: '1px' },
};

export const DENSITY_PADDING: Record<MenuDensityId, string> = {
  cozy: '18px',
  compact: '12px',
};

export const TITLE_SCALE_VALUES: Record<TitleScaleId, string> = {
  compact: '0.92',
  standard: '1',
  large: '1.14',
};

export interface BrandKitPreset {
  id: BrandKitId;
  name: string;
  category: string;
  tagline: string;
  config: TenantThemeConfig;
}

export const BRAND_KIT_PRESETS: readonly BrandKitPreset[] = [
  {
    id: 'modern-bistro',
    name: 'Modern Bistro',
    category: 'SaaS Default',
    tagline: 'Crisp white & zinc surfaces, charcoal ink, burnt-orange accent.',
    config: {
      brandKitId: 'modern-bistro',
      palette: {
        primary: '#C2410C',
        primaryDark: '#9A3412',
        surface: '#FAFAFA',
        card: '#FFFFFF',
        text: '#18181B',
        muted: '#52525B',
        border: '#E4E4E7',
        isDark: false,
      },
      fonts: {
        dishTitle: 'plus-jakarta',
        body: 'inter',
        priceStyle: 'tabular-sans',
        titleCase: 'normal',
        scale: 'standard',
      },
      cardLayout: 'compact-list',
      iconSet: 'lucide-outline',
      categoryIconsEnabled: true,
      dietaryBadgeStyle: 'soft-pill',
      radius: 'modern',
      elevation: 'border',
      density: 'cozy',
      headerStyle: 'minimal-sticky',
    },
  },
  {
    id: 'artisan-cafe',
    name: 'Artisan Café',
    category: 'Bakery & Coffee',
    tagline: 'Soft espresso ink, Fraunces display serif, 2-col photo cards.',
    config: {
      brandKitId: 'artisan-cafe',
      palette: {
        primary: '#B45309',
        primaryDark: '#78350F',
        surface: '#FAFAF9',
        card: '#FFFFFF',
        text: '#1C1917',
        muted: '#57534E',
        border: '#E7E5E4',
        isDark: false,
      },
      fonts: {
        dishTitle: 'fraunces',
        body: 'nunito',
        priceStyle: 'serif-classic',
        titleCase: 'normal',
        scale: 'standard',
      },
      cardLayout: 'photo-grid-2',
      iconSet: 'soft-duotone',
      categoryIconsEnabled: true,
      dietaryBadgeStyle: 'outlined',
      radius: 'rounded',
      elevation: 'shadow',
      density: 'cozy',
      headerStyle: 'centered-logo',
    },
  },
  {
    id: 'fine-dining-dark',
    name: 'Fine Dining Noir',
    category: 'Luxury & Wine',
    tagline: 'Obsidian dark canvas, champagne accent, editorial text rows.',
    config: {
      brandKitId: 'fine-dining-dark',
      palette: {
        primary: '#D4AF37',
        primaryDark: '#B48E24',
        surface: '#0B1120',
        card: '#111827',
        text: '#F8FAFC',
        muted: '#94A3B8',
        border: '#1E293B',
        isDark: true,
      },
      fonts: {
        dishTitle: 'playfair',
        body: 'dm-sans',
        priceStyle: 'serif-classic',
        titleCase: 'normal',
        scale: 'large',
      },
      cardLayout: 'editorial-text',
      iconSet: 'text-only',
      categoryIconsEnabled: false,
      dietaryBadgeStyle: 'solid-dot',
      radius: 'sharp',
      elevation: 'border',
      density: 'cozy',
      headerStyle: 'centered-logo',
    },
  },
  {
    id: 'street-food-bold',
    name: 'Street Food Bold',
    category: 'Burgers & QSR',
    tagline: 'High-energy vermilion accent, punchy display type, fast price rows.',
    config: {
      brandKitId: 'street-food-bold',
      palette: {
        primary: '#EA580C',
        primaryDark: '#C2410C',
        surface: '#FFFFFF',
        card: '#F4F4F5',
        text: '#18181B',
        muted: '#52525B',
        border: '#E4E4E7',
        isDark: false,
      },
      fonts: {
        dishTitle: 'bricolage',
        body: 'inter',
        priceStyle: 'bold-pill',
        titleCase: 'uppercase',
        scale: 'standard',
      },
      cardLayout: 'price-table',
      iconSet: 'solid-filled',
      categoryIconsEnabled: true,
      dietaryBadgeStyle: 'compact-icon',
      radius: 'rounded',
      elevation: 'flat',
      density: 'compact',
      headerStyle: 'minimal-sticky',
    },
  },
  {
    id: 'clean-minimal',
    name: 'Clean Minimal',
    category: 'Asian & Health',
    tagline: 'Pure monochrome with emerald accent, Space Grotesk clarity.',
    config: {
      brandKitId: 'clean-minimal',
      palette: {
        primary: '#059669',
        primaryDark: '#047857',
        surface: '#FFFFFF',
        card: '#F9FAFB',
        text: '#111827',
        muted: '#6B7280',
        border: '#E5E7EB',
        isDark: false,
      },
      fonts: {
        dishTitle: 'space-grotesk',
        body: 'plus-jakarta',
        priceStyle: 'tabular-sans',
        titleCase: 'normal',
        scale: 'standard',
      },
      cardLayout: 'magazine-split',
      iconSet: 'lucide-outline',
      categoryIconsEnabled: true,
      dietaryBadgeStyle: 'solid-dot',
      radius: 'sharp',
      elevation: 'border',
      density: 'cozy',
      headerStyle: 'minimal-sticky',
    },
  },
  {
    id: 'heritage-indian',
    name: 'Heritage Indian',
    category: 'Thali & Regional',
    tagline: 'Warm parchment, saffron accent, classic Indian veg squares.',
    config: {
      brandKitId: 'heritage-indian',
      palette: {
        primary: '#C85D1A',
        primaryDark: '#A84A0E',
        surface: '#FDFBF7',
        card: '#FFFFFF',
        text: '#1F1A15',
        muted: '#6B5B47',
        border: '#E6D7B8',
        isDark: false,
      },
      fonts: {
        dishTitle: 'yatra',
        body: 'dm-sans',
        priceStyle: 'tabular-sans',
        titleCase: 'normal',
        scale: 'standard',
      },
      cardLayout: 'hero-feature',
      iconSet: 'classic-indian-square',
      categoryIconsEnabled: true,
      dietaryBadgeStyle: 'soft-pill',
      radius: 'rounded',
      elevation: 'shadow',
      density: 'cozy',
      headerStyle: 'hero-cover',
    },
  },
];

export const DEFAULT_TENANT_APPEARANCE: TenantThemeConfig = BRAND_KIT_PRESETS[0].config;

export const TENANT_APPEARANCE_STORAGE_PREFIX = 'tenant_appearance_v1_';
export const TENANT_APPEARANCE_EVENT = 'tenant_appearance_updated';

export function getDishTitleFontCss(id: DishTitleFontId): string {
  return DISH_TITLE_FONT_OPTIONS.find((f) => f.id === id)?.cssFamily || DISH_TITLE_FONT_OPTIONS[0].cssFamily;
}

export function getMenuBodyFontCss(id: MenuBodyFontId): string {
  return MENU_BODY_FONT_OPTIONS.find((f) => f.id === id)?.cssFamily || MENU_BODY_FONT_OPTIONS[0].cssFamily;
}

export function getBrandKitPreset(id: BrandKitId): BrandKitPreset {
  return BRAND_KIT_PRESETS.find((k) => k.id === id) || BRAND_KIT_PRESETS[0];
}

export function loadTenantAppearance(tenantSlug: string): TenantThemeConfig {
  if (typeof window === 'undefined') return DEFAULT_TENANT_APPEARANCE;
  try {
    const key = `${TENANT_APPEARANCE_STORAGE_PREFIX}${tenantSlug || 'default'}`;
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_TENANT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<TenantThemeConfig>;
    return {
      ...DEFAULT_TENANT_APPEARANCE,
      ...parsed,
      palette: { ...DEFAULT_TENANT_APPEARANCE.palette, ...(parsed.palette || {}) },
      fonts: { ...DEFAULT_TENANT_APPEARANCE.fonts, ...(parsed.fonts || {}) },
    };
  } catch {
    return DEFAULT_TENANT_APPEARANCE;
  }
}

export function saveTenantAppearance(tenantSlug: string, config: TenantThemeConfig): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${TENANT_APPEARANCE_STORAGE_PREFIX}${tenantSlug || 'default'}`;
    window.localStorage.setItem(key, JSON.stringify(config));
    window.dispatchEvent(
      new CustomEvent(TENANT_APPEARANCE_EVENT, {
        detail: { tenantSlug: tenantSlug || 'default', config },
      })
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetTenantAppearance(tenantSlug: string): TenantThemeConfig {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${TENANT_APPEARANCE_STORAGE_PREFIX}${tenantSlug || 'default'}`);
      window.dispatchEvent(
        new CustomEvent(TENANT_APPEARANCE_EVENT, {
          detail: { tenantSlug: tenantSlug || 'default', config: DEFAULT_TENANT_APPEARANCE },
        })
      );
    } catch {
      // Ignore storage access errors
    }
  }
  return DEFAULT_TENANT_APPEARANCE;
}
