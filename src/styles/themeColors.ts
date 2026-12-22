/**
 * Theme & Color Tokens Definition
 * Centralized color palettes, typography, and contrast rules for the SaaS platform.
 */

export interface ShadeScale {
  50: string;
  100: string;
  200: string;
  300: string;
  400: string;
  500: string;
  600: string;
  700: string;
  800: string;
  900: string;
}

export const UNIFIED_COLOR_SCALES: Record<'saffron' | 'warm' | 'gold' | 'crimson', ShadeScale> = {
  saffron: {
    50: '#FFF8F1',
    100: '#FBEFE3',
    200: '#F6D8BE',
    300: '#EEB88E',
    400: '#E38B4F',
    500: '#C85D1A',
    600: '#A84A0E',
    700: '#863809',
    800: '#6B2C0A',
    900: '#4C1E07',
  },
  warm: {
    50: '#FDFBF7',
    100: '#F6F0E6',
    200: '#EAE0CE',
    300: '#D8C7AE',
    400: '#B5A082',
    500: '#8C775C',
    600: '#6B5B47',
    700: '#4F4234',
    800: '#332B23',
    900: '#1F1A15',
  },
  gold: {
    50: '#FCF9F0',
    100: '#F7EED8',
    200: '#EDE0BE',
    300: '#DEC994',
    400: '#CEB06A',
    500: '#B89242',
    600: '#98742D',
    700: '#785921',
    800: '#5B4218',
    900: '#3E2D10',
  },
  crimson: {
    50: '#FEF4F2',
    100: '#FDE5E0',
    200: '#FBC8BE',
    300: '#F59E8E',
    400: '#E86A54',
    500: '#D1432A',
    600: '#B3321C',
    700: '#912615',
    800: '#732013',
    900: '#54170E',
  },
};

export interface ColorPalette {
  id?: string;
  name?: string;
  description?: string;
  category?: 'heritage' | 'royal' | 'coastal' | 'nature' | 'dark' | 'minimal' | 'custom';
  isDark?: boolean;
  primary: string;
  primaryLight: string;
  primaryDark: string;
  background: string;
  backgroundLight: string;
  backgroundDark: string;
  accent: string;
  accentLight: string;
  forest: string;
  forestLight: string;
  forestDark: string;
  charcoal: string;
  muted: string;
  cardBg: string;
  border?: string;
  pattern?: 'none' | 'jali' | 'lotus' | 'leaves' | 'waves' | 'mandala';
  backgroundImage?: string;
  isCustom?: boolean;
  createdAt?: string;
  uploadedBy?: string;
}

export const SAAS_COLOR_PALETTES: Record<string, ColorPalette> = {
  minimalistBrutalist: {
    id: 'minimalistBrutalist',
    name: 'Minimalist Brutalist Charcoal & Sunflower',
    description: 'High-contrast architectural minimalism: stark charcoal and chalk white with purposeful sunflower yellow and orange accents.',
    category: 'minimal',
    isDark: false,
    primary: '#EA580C',       // Purposeful Warm Orange
    primaryLight: '#FFEDD5',
    primaryDark: '#C2410C',
    background: '#F8F8F6',    // Architectural Chalk Canvas
    backgroundLight: '#FFFFFF',
    backgroundDark: '#F4F4F0',
    accent: '#EAB308',        // Sunflower Gold
    accentLight: '#FEF9C3',
    forest: '#111111',        // Bold Charcoal Black
    forestLight: '#F5F5F5',
    forestDark: '#0A0A0A',
    charcoal: '#111111',      // Deep Stark Charcoal
    muted: '#737373',        // Muted Architectural Gray
    cardBg: '#FFFFFF',
    border: '#111111',
    pattern: 'none'
  },
  sattvicGold: {
    id: 'sattvicGold',
    name: 'Sattvic Saffron & Warm Cream (50–900)',
    description: 'Unified 50–900 hospitality palette with saffron amber accents, antique brass trim, warm cream canvas, and espresso charcoal ink.',
    category: 'heritage',
    isDark: false,
    primary: UNIFIED_COLOR_SCALES.saffron[500],
    primaryLight: UNIFIED_COLOR_SCALES.saffron[100],
    primaryDark: UNIFIED_COLOR_SCALES.saffron[600],
    background: UNIFIED_COLOR_SCALES.warm[50],
    backgroundLight: '#FFFFFF',
    backgroundDark: UNIFIED_COLOR_SCALES.warm[100],
    accent: UNIFIED_COLOR_SCALES.gold[500],
    accentLight: UNIFIED_COLOR_SCALES.gold[100],
    forest: UNIFIED_COLOR_SCALES.saffron[700],
    forestLight: UNIFIED_COLOR_SCALES.saffron[50],
    forestDark: UNIFIED_COLOR_SCALES.saffron[800],
    charcoal: UNIFIED_COLOR_SCALES.warm[900],
    muted: UNIFIED_COLOR_SCALES.warm[600],
    cardBg: '#FFFFFF',
    border: UNIFIED_COLOR_SCALES.warm[200],
    pattern: 'jali'
  },
  emeraldForest: {
    id: 'emeraldForest',
    name: 'Emerald Forest',
    description: 'Lush Ayurvedic wellness theme with deep evergreen foliage, soothing herbal sage, and radiant bamboo accents.',
    category: 'nature',
    isDark: false,
    primary: '#15803D',       // Lush Emerald Green
    primaryLight: '#DCFCE7',
    primaryDark: '#14532D',
    background: '#F0F6EE',    // Soft Sage Mist
    backgroundLight: '#F7FAF5',
    backgroundDark: '#E2ECE0',
    accent: '#B45309',        // Ochre Gold
    accentLight: '#FEF3C7',
    forest: '#166534',        // Deep Evergreen
    forestLight: '#BBF7D0',
    forestDark: '#0E3A1D',
    charcoal: '#17251B',
    muted: '#526959',
    cardBg: '#FFFFFF',
    border: '#D0DEC9',
    pattern: 'leaves'
  },
  minimalistSlate: {
    id: 'minimalistSlate',
    name: 'Minimalist Slate',
    description: 'Contemporary Scandinavian minimalism with crisp porcelain surfaces, refined slate charcoal, and subtle saffron warmth.',
    category: 'minimal',
    isDark: false,
    primary: '#475569',       // Refined Slate Blue
    primaryLight: '#F1F5F9',
    primaryDark: '#1E293B',
    background: '#F8FAFC',    // Cool Slate Porcelain
    backgroundLight: '#FFFFFF',
    backgroundDark: '#E2E8F0',
    accent: '#C8650A',        // Warm Saffron Gold
    accentLight: '#FEF3C7',
    forest: '#0F766E',        // Teal Slate
    forestLight: '#CCFBF1',
    forestDark: '#115E59',
    charcoal: '#0F172A',      // Deep Slate Charcoal
    muted: '#64748B',        // Slate Gray
    cardBg: '#FFFFFF',
    border: '#CBD5E1',
    pattern: 'none'
  },
  sattvicVrindavan: {
    id: 'sattvicVrindavan',
    name: 'Vedic Saffron & Warm Parchment',
    description: 'Sacred temple heritage with warm creamy parchment, saffron embers, basil green, and brass gold.',
    category: 'heritage',
    isDark: false,
    primary: '#C8650A',       // Saffron
    primaryLight: '#F5E6D3',
    primaryDark: '#A0500A',
    background: '#F5EDD8',    // Warm Parchment
    backgroundLight: '#FAF6EB',
    backgroundDark: '#EDE0C4',
    accent: '#B8860B',        // Temple Gold
    accentLight: '#F5F0E0',
    forest: '#4A7C3F',        // Basil Forest Green
    forestLight: '#E8F5E1',
    forestDark: '#3A6632',
    charcoal: '#2C2C2A',
    muted: '#6B6B66',
    cardBg: '#FFFFFF',
    border: '#E6D7B8',
    pattern: 'jali'
  },
  royalMughal: {
    id: 'royalMughal',
    name: 'Royal Awadhi Ivory & Crimson',
    description: 'Palatial Awadh fine dining with polished ivory marble, royal crimson, emerald, and regal brass gold.',
    category: 'royal',
    isDark: false,
    primary: '#9A2A2A',       // Royal Crimson
    primaryLight: '#FBE8E8',
    primaryDark: '#751B1B',
    background: '#F8F4EF',    // Ivory Marble
    backgroundLight: '#FCFAF7',
    backgroundDark: '#EFE8DE',
    accent: '#C5A059',        // Regal Brass Gold
    accentLight: '#FAF3E3',
    forest: '#2E5A44',        // Deep Emerald
    forestLight: '#E1EFE7',
    forestDark: '#1E3E2E',
    charcoal: '#212121',
    muted: '#666666',
    cardBg: '#FFFFFF',
    border: '#E8DFD3',
    pattern: 'lotus'
  },
  coastalSpice: {
    id: 'coastalSpice',
    name: 'Coastal Spice & Terracotta Sand',
    description: 'Warm sandy sandstone with spicy terracotta, lush coastal palm green, and turmeric saffron.',
    category: 'coastal',
    isDark: false,
    primary: '#D35400',       // Terracotta Spice
    primaryLight: '#FBEBE1',
    primaryDark: '#A04000',
    background: '#F7F6F2',    // Sand Parchment
    backgroundLight: '#FCFCF9',
    backgroundDark: '#ECEAE2',
    accent: '#D4AC0D',        // Turmeric Gold
    accentLight: '#FCF3CF',
    forest: '#1E8449',        // Palm Green
    forestLight: '#D5F5E3',
    forestDark: '#145A32',
    charcoal: '#2C3E50',
    muted: '#7F8C8D',
    cardBg: '#FFFFFF',
    border: '#E2DFD2',
    pattern: 'waves'
  },
  vedicSage: {
    id: 'vedicSage',
    name: 'Vedic Herbal Sage & Bamboo',
    description: 'Peaceful Ayurvedic wellness aesthetic with herbal matcha background, cedar pine, and gentle ochre.',
    category: 'nature',
    isDark: false,
    primary: '#2E7D32',       // Herbal Emerald
    primaryLight: '#E8F5E9',
    primaryDark: '#1B5E20',
    background: '#EEF4EC',    // Soft Sage Cream
    backgroundLight: '#F6FAF4',
    backgroundDark: '#E0EBE0',
    accent: '#C0841D',        // Ochre Amber
    accentLight: '#FBF3E3',
    forest: '#1B5E20',        // Deep Herbal Pine
    forestLight: '#C8E6C9',
    forestDark: '#0D3813',
    charcoal: '#1E2922',
    muted: '#52665B',
    cardBg: '#FFFFFF',
    border: '#D1DFCF',
    pattern: 'leaves'
  },
  sunsetChai: {
    id: 'sunsetChai',
    name: 'Sunset Chai & Roasted Amber',
    description: 'Rich evening dhaba ambiance with warm toasted almond background, cinnamon amber, and aged teak.',
    category: 'heritage',
    isDark: false,
    primary: '#B45309',       // Roasted Amber
    primaryLight: '#FEF3C7',
    primaryDark: '#78350F',
    background: '#F9F1E8',    // Toasted Almond
    backgroundLight: '#FDF9F4',
    backgroundDark: '#EFE2D2',
    accent: '#D97706',        // Golden Amber
    accentLight: '#FFFBEB',
    forest: '#047857',        // Rich Bay Leaf
    forestLight: '#D1FAE5',
    forestDark: '#064E3B',
    charcoal: '#291E15',
    muted: '#6E5D4F',
    cardBg: '#FFFFFF',
    border: '#EBDCCE',
    pattern: 'mandala'
  },
  varanasiSilk: {
    id: 'varanasiSilk',
    name: 'Varanasi Silk Maroon & Gold',
    description: 'Venerable ghats and banarasi brocade with warm rosewater ivory, imperial maroon, and vintage zari gold.',
    category: 'royal',
    isDark: false,
    primary: '#881337',       // Banarasi Maroon
    primaryLight: '#FFE4E6',
    primaryDark: '#4C0519',
    background: '#FAF3F0',    // Rosewater Ivory
    backgroundLight: '#FCF8F6',
    backgroundDark: '#F2E4DE',
    accent: '#CA8A04',        // Zari Brocade Gold
    accentLight: '#FEF08A',
    forest: '#15803D',        // Sacred Tulsi Green
    forestLight: '#DCFCE7',
    forestDark: '#14532D',
    charcoal: '#261C1E',
    muted: '#71585F',
    cardBg: '#FFFFFF',
    border: '#EED9D3',
    pattern: 'lotus'
  },
  midnightNoir: {
    id: 'midnightNoir',
    name: 'Midnight Obsidian & Champagne Gold',
    description: 'Ultra-luxury dark lounge and evening dining with deep obsidian slate, champagne gold, and charcoal cards.',
    category: 'dark',
    isDark: true,
    primary: '#F59E0B',       // Champagne Amber
    primaryLight: '#FDE68A',
    primaryDark: '#B45309',
    background: '#141416',    // Deep Obsidian
    backgroundLight: '#1E1E22',
    backgroundDark: '#0D0D0E',
    accent: '#EAB308',        // Champagne Gold
    accentLight: '#FEF08A',
    forest: '#10B981',        // Emerald Glow
    forestLight: '#A7F3D0',
    forestDark: '#047857',
    charcoal: '#F3F4F6',      // Light text
    muted: '#9CA3AF',        // Medium gray
    cardBg: '#1E1E22',        // Charcoal card
    border: '#2E2E36',
    pattern: 'none'
  },
  jaipurHaveli: {
    id: 'jaipurHaveli',
    name: 'Jaipur Haveli Pink Terracotta',
    description: 'Pink City haveli heritage with subtle warm terracotta wash, burnt clay saffron, and antique brass.',
    category: 'heritage',
    isDark: false,
    primary: '#C2410C',       // Burnt Clay
    primaryLight: '#FFEDD5',
    primaryDark: '#7C2D12',
    background: '#F9EFE9',    // Haveli Terracotta Wash
    backgroundLight: '#FDF8F5',
    backgroundDark: '#EFE0D5',
    accent: '#D97706',        // Antique Brass
    accentLight: '#FEF3C7',
    forest: '#059669',        // Jade Sage
    forestLight: '#D1FAE5',
    forestDark: '#065F46',
    charcoal: '#29221F',
    muted: '#6E615B',
    cardBg: '#FFFFFF',
    border: '#E8D5C8',
    pattern: 'jali'
  },
  modernPearl: {
    id: 'modernPearl',
    name: 'Pure Pearl & Slate Minimalist',
    description: 'Clean Scandinavian-meets-contemporary cafe with pure cool porcelain, deep slate, and vivid saffron pop.',
    category: 'minimal',
    isDark: false,
    primary: '#EA580C',       // Saffron Pop
    primaryLight: '#FFEDD5',
    primaryDark: '#9A3412',
    background: '#F8FAFC',    // Cool Porcelain
    backgroundLight: '#FFFFFF',
    backgroundDark: '#F1F5F9',
    accent: '#EAB308',        // Warm Yellow
    accentLight: '#FEF08A',
    forest: '#0D9488',        // Teal Slate
    forestLight: '#CCFBF1',
    forestDark: '#115E59',
    charcoal: '#0F172A',      // Slate Charcoal
    muted: '#64748B',        // Cool Slate
    cardBg: '#FFFFFF',
    border: '#E2E8F0',
    pattern: 'none'
  },
  bananaLeaf: {
    id: 'bananaLeaf',
    name: 'South Indian Banana Leaf & Teak',
    description: 'Southern temple dining on a fresh plantain leaf with rich forest green, golden turmeric, and aged teak.',
    category: 'nature',
    isDark: false,
    primary: '#15803D',       // Banana Leaf Green
    primaryLight: '#DCFCE7',
    primaryDark: '#14532D',
    background: '#F5F7EE',    // Plantain Cream
    backgroundLight: '#FAFCF5',
    backgroundDark: '#E9EEDE',
    accent: '#CA8A04',        // Turmeric Gold
    accentLight: '#FEF08A',
    forest: '#166534',        // Deep Palm
    forestLight: '#BBF7D0',
    forestDark: '#052E16',
    charcoal: '#1C241D',
    muted: '#526154',
    cardBg: '#FFFFFF',
    border: '#D8E2CD',
    pattern: 'leaves'
  },
  modernMinimalDark: {
    id: 'modernMinimalDark',
    name: 'Midnight Minimalist Charcoal',
    description: 'Sleek dark mode interface for modern bistros and evening service with orange accents.',
    category: 'dark',
    isDark: true,
    primary: '#E67E22',
    primaryLight: '#FAD7A0',
    primaryDark: '#B95E09',
    background: '#1A1A1A',
    backgroundLight: '#242424',
    backgroundDark: '#121212',
    accent: '#F1C40F',
    accentLight: '#F9E79F',
    forest: '#27AE60',
    forestLight: '#2ECC71',
    forestDark: '#1E8449',
    charcoal: '#F5F5F5',
    muted: '#AAAAAA',
    cardBg: '#222222',
    border: '#333333',
    pattern: 'none'
  }
};

export const DEFAULT_THEME_COLORS = SAAS_COLOR_PALETTES.sattvicVrindavan;

const CUSTOM_THEMES_STORAGE_KEY = 'sri_harivansh_custom_themes';

/**
 * Retrieves all developer/admin custom uploaded themes from local storage.
 */
export function getStoredCustomThemes(): Record<string, ColorPalette> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CUSTOM_THEMES_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[ThemeRegistry] Failed to parse custom themes from storage:', err);
    return {};
  }
}

/**
 * Returns merged dictionary of built-in curated themes + developer uploaded custom themes.
 */
export function getGlobalThemePalettes(): Record<string, ColorPalette> {
  const custom = getStoredCustomThemes();
  return { ...SAAS_COLOR_PALETTES, ...custom };
}

/**
 * Registers a new theme created or uploaded in the Developer Admin Panel.
 */
export function saveCustomTheme(theme: ColorPalette): ColorPalette {
  const existing = getStoredCustomThemes();
  const id = (theme.id || `theme-${Date.now()}`).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const prepared: ColorPalette = {
    ...theme,
    id,
    isCustom: true,
    createdAt: theme.createdAt || new Date().toISOString()
  };
  existing[id] = prepared;
  if (typeof window !== 'undefined') {
    localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(existing));
    window.dispatchEvent(new CustomEvent('platform_themes_updated', { detail: { themeId: id, theme: prepared } }));
  }
  return prepared;
}

/**
 * Deletes a developer uploaded custom theme.
 */
export function deleteCustomTheme(themeId: string): boolean {
  const existing = getStoredCustomThemes();
  if (existing[themeId]) {
    delete existing[themeId];
    if (typeof window !== 'undefined') {
      localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(existing));
      window.dispatchEvent(new CustomEvent('platform_themes_updated', { detail: { themeId } }));
    }
    return true;
  }
  return false;
}

/**
 * Exports all registered platform themes as a beautified JSON string.
 */
export function exportThemeCatalogJSON(): string {
  const all = getGlobalThemePalettes();
  return JSON.stringify(all, null, 2);
}

/**
 * Imports theme definitions from a JSON file string.
 */
export function importThemesFromJSON(jsonString: string): { success: boolean; count: number; error?: string } {
  try {
    const parsed = JSON.parse(jsonString);
    if (typeof parsed !== 'object' || parsed === null) {
      return { success: false, count: 0, error: 'File did not contain a valid JSON object' };
    }
    const existing = getStoredCustomThemes();
    let count = 0;
    Object.entries(parsed).forEach(([key, val]) => {
      const palette = val as Partial<ColorPalette>;
      if (palette.background && palette.primary) {
        const id = (palette.id || key).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
        existing[id] = {
          id,
          name: palette.name || `Theme ${id}`,
          description: palette.description || 'Imported custom platform theme',
          category: palette.category || 'custom',
          isDark: Boolean(palette.isDark),
          primary: palette.primary,
          primaryLight: palette.primaryLight || '#F5E6D3',
          primaryDark: palette.primaryDark || '#A0500A',
          background: palette.background,
          backgroundLight: palette.backgroundLight || palette.background,
          backgroundDark: palette.backgroundDark || palette.background,
          accent: palette.accent || '#B8860B',
          accentLight: palette.accentLight || '#F5F0E0',
          forest: palette.forest || '#4A7C3F',
          forestLight: palette.forestLight || '#E8F5E1',
          forestDark: palette.forestDark || '#3A6632',
          charcoal: palette.charcoal || '#2C2C2A',
          muted: palette.muted || '#6B6B66',
          cardBg: palette.cardBg || '#FFFFFF',
          border: palette.border || '#E6D7B8',
          pattern: palette.pattern || 'none',
          backgroundImage: palette.backgroundImage,
          isCustom: true,
          createdAt: new Date().toISOString()
        };
        count++;
      }
    });
    if (typeof window !== 'undefined') {
      localStorage.setItem(CUSTOM_THEMES_STORAGE_KEY, JSON.stringify(existing));
      window.dispatchEvent(new CustomEvent('platform_themes_updated', { detail: { count } }));
    }
    return { success: true, count };
  } catch (err: any) {
    return { success: false, count: 0, error: err.message || 'JSON parsing error' };
  }
}

export interface TypographyTokens {
  displayHeading: string;
  serifSubheading: string;
  sansBody: string;
}

export const THEME_FONTS: TypographyTokens = {
  displayHeading: '"Yatra One", "cursive"',
  serifSubheading: '"Cormorant Garamond", "serif"',
  sansBody: '"DM Sans", "sans-serif"'
};

