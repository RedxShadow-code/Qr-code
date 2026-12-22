/**
 * Dynamic Theme Engine
 * Applies tenant color schemes, background textures, typography, card geometry,
 * icon sets, and layout tokens at runtime.
 */

import { SAAS_COLOR_PALETTES, ColorPalette, getGlobalThemePalettes } from './themeColors';
import {
  TenantThemeConfig,
  DENSITY_PADDING,
  ELEVATION_VALUES,
  RADIUS_VALUES,
  TITLE_SCALE_VALUES,
  getDishTitleFontCss,
  getMenuBodyFontCss,
} from '../types/appearance';

export function applyThemeToDocument(paletteNameOrColors: string | ColorPalette): void {
  const globalPalettes = getGlobalThemePalettes();
  const palette: ColorPalette = typeof paletteNameOrColors === 'string'
    ? (globalPalettes[paletteNameOrColors] || SAAS_COLOR_PALETTES.sattvicVrindavan)
    : paletteNameOrColors;

  const root = document.documentElement;

  root.style.setProperty('--color-saffron', palette.primary);
  root.style.setProperty('--color-saffron-light', palette.primaryLight || '#F5E6D3');
  root.style.setProperty('--color-saffron-dark', palette.primaryDark || '#A0500A');

  root.style.setProperty('--color-parchment', palette.background);
  root.style.setProperty('--color-parchment-light', palette.backgroundLight || palette.background);
  root.style.setProperty('--color-parchment-dark', palette.backgroundDark || palette.background);

  root.style.setProperty('--color-forest', palette.forest || '#4A7C3F');
  root.style.setProperty('--color-forest-light', palette.forestLight || '#E8F5E1');
  root.style.setProperty('--color-forest-dark', palette.forestDark || '#3A6632');

  root.style.setProperty('--color-gold', palette.accent || '#B8860B');
  root.style.setProperty('--color-gold-light', palette.accentLight || '#F5F0E0');

  root.style.setProperty('--color-charcoal', palette.charcoal || '#2C2C2A');
  root.style.setProperty('--color-muted', palette.muted || '#6B6B66');
  root.style.setProperty('--color-card', palette.cardBg || '#FFFFFF');

  if (palette.border) {
    root.style.setProperty('--color-theme-border', palette.border);
  }

  if (palette.backgroundImage) {
    root.style.setProperty('--theme-bg-image', `url("${palette.backgroundImage}")`);
  } else {
    root.style.setProperty('--theme-bg-image', 'none');
  }

  // Toggle dark mode class on <html> for CSS contrast overrides
  if (palette.isDark) {
    root.classList.add('theme-dark');
  } else {
    root.classList.remove('theme-dark');
  }

  // Sync mobile browser status bar theme color
  if (typeof document !== 'undefined') {
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', palette.background);
    }
  }
}

/**
 * Applies a full per-tenant Menu Appearance Studio configuration (colors,
 * dish-name & body fonts, card layout, icon set, dietary badge style, radius,
 * elevation, density, and header preset) directly to document root tokens.
 */
export function applyTenantAppearanceToDocument(config: TenantThemeConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const elevation = ELEVATION_VALUES[config.elevation];

  // Palette tokens
  root.style.setProperty('--color-saffron', config.palette.primary);
  root.style.setProperty('--color-saffron-dark', config.palette.primaryDark);
  root.style.setProperty('--color-parchment', config.palette.surface);
  root.style.setProperty('--color-card', config.palette.card);
  root.style.setProperty('--color-charcoal', config.palette.text);
  root.style.setProperty('--color-muted', config.palette.muted);
  root.style.setProperty('--color-theme-border', config.palette.border);

  // Typography tokens
  root.style.setProperty('--font-dish-title', getDishTitleFontCss(config.fonts.dishTitle));
  root.style.setProperty('--font-menu-body', getMenuBodyFontCss(config.fonts.body));
  root.style.setProperty(
    '--menu-title-case',
    config.fonts.titleCase === 'uppercase' ? 'uppercase' : 'none'
  );
  root.style.setProperty('--menu-title-scale', TITLE_SCALE_VALUES[config.fonts.scale]);

  // Surface shape & spacing tokens
  root.style.setProperty('--menu-card-radius', RADIUS_VALUES[config.radius]);
  root.style.setProperty('--menu-card-shadow', elevation.shadow);
  root.style.setProperty('--menu-card-border-width', elevation.borderWidth);
  root.style.setProperty('--menu-card-padding', DENSITY_PADDING[config.density]);

  // Data attributes for layout & icon switching across components
  root.dataset.cardLayout = config.cardLayout;
  root.dataset.iconSet = config.iconSet;
  root.dataset.dietaryStyle = config.dietaryBadgeStyle;
  root.dataset.headerStyle = config.headerStyle;
  root.dataset.priceStyle = config.fonts.priceStyle;
  root.dataset.categoryIcons = config.categoryIconsEnabled ? 'on' : 'off';

  if (config.palette.isDark) {
    root.classList.add('theme-dark');
  } else {
    root.classList.remove('theme-dark');
  }

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', config.palette.surface);
  }
}

/**
 * Applies the grounded Hospitality SaaS platform palette (Obsidian ink,
 * pure white/zinc surfaces, crisp burnt-orange accent — zero purple/AI glow).
 */
export function applySaasPlatformTheme(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('theme-dark');
  root.style.setProperty('--color-parchment', '#FAFAFA');
  root.style.setProperty('--color-parchment-light', '#FFFFFF');
  root.style.setProperty('--color-parchment-dark', '#F4F4F5');
  root.style.setProperty('--color-card', '#FFFFFF');
  root.style.setProperty('--color-charcoal', '#18181B');
  root.style.setProperty('--color-muted', '#52525B');
  root.style.setProperty('--color-saffron', '#C2410C');
  root.style.setProperty('--color-saffron-dark', '#9A3412');
  root.style.setProperty('--color-saffron-light', '#FFF7ED');
  root.style.setProperty('--theme-bg-image', 'none');

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', '#18181B');
  }
}
