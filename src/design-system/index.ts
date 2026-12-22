import tokensJson from './tokens.json';

export interface ColorToken {
  value: string;
  type: string;
  description: string;
}

export interface DesignTokens {
  name: string;
  version: string;
  description: string;
  color: {
    forest: Record<string, ColorToken>;
    saffron: Record<string, ColorToken>;
    parchment: Record<string, ColorToken>;
    gold: Record<string, ColorToken>;
    system: Record<string, ColorToken>;
  };
  typography: {
    fontFamilies: Record<string, { value: string; type: string; description: string }>;
    fontSize: Record<string, { value: string; type: string }>;
    lineHeight: Record<string, { value: string; type: string }>;
    letterSpacing: Record<string, { value: string; type: string }>;
    fontWeight: Record<string, { value: number; type: string }>;
  };
  spacing: Record<string, { value: string; type: string; description?: string }>;
  radii: Record<string, { value: string; type: string }>;
  elevation: Record<string, { value: string; type: string }>;
  svgExport: {
    viewport: { standardWidth: number; standardHeight: number; aspectRatio: string };
    grid: { columns: number; margin: number; gutter: number; threeColumnSpans: number[] };
    defaultStroke: { hairline: number; emphasis: number };
  };
}

export const designTokens = tokensJson as unknown as DesignTokens;

export interface TokenExportOptions {
  includeColors: boolean;
  includeTypography: boolean;
  includeSpacing: boolean;
  prefix?: string;
}

export type DesignThemePresetId =
  | 'sattvic-heritage'
  | 'royal-forest-dark'
  | 'spiced-saffron-warm'
  | 'emerald-parchment';

export interface DesignThemePreset {
  id: DesignThemePresetId;
  name: string;
  family: 'Forest' | 'Saffron' | 'Balanced';
  mode: 'light' | 'dark';
  description: string;
  swatches: [string, string, string, string];
  tokens: {
    canvasBg: string;
    surfaceBg: string;
    surfaceAltBg: string;
    borderColor: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    primaryBg: string;
    primaryHoverBg: string;
    primaryText: string;
    accentBg: string;
    accentText: string;
    accentSoftBg: string;
    accentBorder: string;
    goldHighlight: string;
  };
}

export const DESIGN_THEME_PRESETS: Record<DesignThemePresetId, DesignThemePreset> = {
  'sattvic-heritage': {
    id: 'sattvic-heritage',
    name: 'Sattvic Heritage (Forest & Saffron)',
    family: 'Balanced',
    mode: 'light',
    description: 'Signature Deep Forest anchor paired with Saffron action CTAs on a Warm Parchment canvas.',
    swatches: [
      designTokens.color.forest['800'].value,
      designTokens.color.saffron['600'].value,
      designTokens.color.parchment['50'].value,
      designTokens.color.gold['500'].value,
    ],
    tokens: {
      canvasBg: designTokens.color.parchment['50'].value,
      surfaceBg: designTokens.color.parchment['white'].value,
      surfaceAltBg: designTokens.color.parchment['100'].value,
      borderColor: designTokens.color.parchment['300'].value,
      textPrimary: designTokens.color.parchment['900'].value,
      textSecondary: designTokens.color.parchment['700'].value,
      textMuted: designTokens.color.parchment['500'].value,
      primaryBg: designTokens.color.forest['800'].value,
      primaryHoverBg: designTokens.color.forest['700'].value,
      primaryText: '#FFFFFF',
      accentBg: designTokens.color.saffron['600'].value,
      accentText: '#FFFFFF',
      accentSoftBg: designTokens.color.saffron['50'].value,
      accentBorder: designTokens.color.saffron['200'].value,
      goldHighlight: designTokens.color.gold['500'].value,
    },
  },
  'royal-forest-dark': {
    id: 'royal-forest-dark',
    name: 'Royal Forest Command (Dark)',
    family: 'Forest',
    mode: 'dark',
    description: 'Deep midnight Forest terminal shell with soft sage structural lines and glowing Saffron CTAs.',
    swatches: [
      designTokens.color.forest['950'].value,
      designTokens.color.forest['900'].value,
      designTokens.color.forest['400'].value,
      designTokens.color.saffron['500'].value,
    ],
    tokens: {
      canvasBg: designTokens.color.forest['950'].value,
      surfaceBg: designTokens.color.forest['900'].value,
      surfaceAltBg: '#153124',
      borderColor: designTokens.color.forest['700'].value,
      textPrimary: designTokens.color.parchment['50'].value,
      textSecondary: designTokens.color.forest['200'].value,
      textMuted: designTokens.color.forest['300'].value,
      primaryBg: designTokens.color.saffron['600'].value,
      primaryHoverBg: designTokens.color.saffron['500'].value,
      primaryText: '#FFFFFF',
      accentBg: designTokens.color.forest['500'].value,
      accentText: '#FFFFFF',
      accentSoftBg: '#132D21',
      accentBorder: designTokens.color.forest['600'].value,
      goldHighlight: designTokens.color.gold['300'].value,
    },
  },
  'spiced-saffron-warm': {
    id: 'spiced-saffron-warm',
    name: 'Spiced Saffron Dawn',
    family: 'Saffron',
    mode: 'light',
    description: 'Sunlit Saffron parchment warmth with roasted spice CTAs and deep Forest typography anchors.',
    swatches: [
      designTokens.color.saffron['50'].value,
      designTokens.color.saffron['700'].value,
      designTokens.color.saffron['600'].value,
      designTokens.color.forest['800'].value,
    ],
    tokens: {
      canvasBg: designTokens.color.saffron['50'].value,
      surfaceBg: '#FFFFFF',
      surfaceAltBg: designTokens.color.saffron['100'].value,
      borderColor: designTokens.color.saffron['200'].value,
      textPrimary: designTokens.color.saffron['950'].value,
      textSecondary: designTokens.color.saffron['900'].value,
      textMuted: designTokens.color.saffron['800'].value,
      primaryBg: designTokens.color.saffron['700'].value,
      primaryHoverBg: designTokens.color.saffron['800'].value,
      primaryText: '#FFFFFF',
      accentBg: designTokens.color.forest['800'].value,
      accentText: '#FFFFFF',
      accentSoftBg: designTokens.color.forest['50'].value,
      accentBorder: designTokens.color.forest['200'].value,
      goldHighlight: designTokens.color.saffron['500'].value,
    },
  },
  'emerald-parchment': {
    id: 'emerald-parchment',
    name: 'Forest & Crisp Parchment Editorial',
    family: 'Forest',
    mode: 'light',
    description: 'High-contrast botanical editorial palette using Forest 700/800 surfaces and clean hairline rules.',
    swatches: [
      designTokens.color.forest['50'].value,
      designTokens.color.forest['700'].value,
      designTokens.color.forest['200'].value,
      designTokens.color.gold['700'].value,
    ],
    tokens: {
      canvasBg: designTokens.color.forest['50'].value,
      surfaceBg: '#FFFFFF',
      surfaceAltBg: designTokens.color.forest['100'].value,
      borderColor: designTokens.color.forest['200'].value,
      textPrimary: designTokens.color.forest['950'].value,
      textSecondary: designTokens.color.forest['800'].value,
      textMuted: designTokens.color.forest['600'].value,
      primaryBg: designTokens.color.forest['700'].value,
      primaryHoverBg: designTokens.color.forest['800'].value,
      primaryText: '#FFFFFF',
      accentBg: designTokens.color.gold['700'].value,
      accentText: '#FFFFFF',
      accentSoftBg: designTokens.color.gold['100'].value,
      accentBorder: designTokens.color.gold['300'].value,
      goldHighlight: designTokens.color.gold['700'].value,
    },
  },
};

/**
 * Generates formatted CSS custom properties from the design tokens configuration.
 */
export function getDesignTokensCssVariables(
  options: TokenExportOptions = {
    includeColors: true,
    includeTypography: true,
    includeSpacing: true,
    prefix: '',
  }
): string {
  const p = options.prefix ? `${options.prefix.replace(/[^a-zA-Z0-9_-]/g, '')}-` : '';
  const sections: string[] = [];

  if (options.includeColors) {
    const colorVars: string[] = ['  /* Color Palettes: Forest, Saffron, Parchment, Gold & System */'];
    Object.entries(designTokens.color.forest).forEach(([key, val]) => {
      colorVars.push(`  --${p}color-forest-${key}: ${val.value};`);
    });
    Object.entries(designTokens.color.saffron).forEach(([key, val]) => {
      colorVars.push(`  --${p}color-saffron-${key}: ${val.value};`);
    });
    Object.entries(designTokens.color.parchment).forEach(([key, val]) => {
      colorVars.push(`  --${p}color-parchment-${key}: ${val.value};`);
    });
    Object.entries(designTokens.color.gold).forEach(([key, val]) => {
      colorVars.push(`  --${p}color-gold-${key}: ${val.value};`);
    });
    Object.entries(designTokens.color.system).forEach(([key, val]) => {
      colorVars.push(`  --${p}color-system-${key}: ${val.value};`);
    });
    sections.push(colorVars.join('\n'));
  }

  if (options.includeTypography) {
    const typeVars: string[] = ['  /* Typography Families, Scales, Line Heights & Tracking */'];
    Object.entries(designTokens.typography.fontFamilies).forEach(([key, val]) => {
      typeVars.push(`  --${p}font-family-${key}: ${val.value};`);
    });
    Object.entries(designTokens.typography.fontSize).forEach(([key, val]) => {
      typeVars.push(`  --${p}font-size-${key}: ${val.value};`);
    });
    Object.entries(designTokens.typography.lineHeight).forEach(([key, val]) => {
      typeVars.push(`  --${p}line-height-${key}: ${val.value};`);
    });
    Object.entries(designTokens.typography.letterSpacing).forEach(([key, val]) => {
      typeVars.push(`  --${p}letter-spacing-${key}: ${val.value};`);
    });
    Object.entries(designTokens.typography.fontWeight).forEach(([key, val]) => {
      typeVars.push(`  --${p}font-weight-${key}: ${val.value};`);
    });
    sections.push(typeVars.join('\n'));
  }

  if (options.includeSpacing) {
    const spacingVars: string[] = ['  /* 4px Spatial Progression, Radii & Elevation */'];
    Object.entries(designTokens.spacing).forEach(([key, val]) => {
      spacingVars.push(`  --${p}spacing-${key}: ${val.value};`);
    });
    Object.entries(designTokens.radii).forEach(([key, val]) => {
      spacingVars.push(`  --${p}radius-${key}: ${val.value};`);
    });
    Object.entries(designTokens.elevation).forEach(([key, val]) => {
      spacingVars.push(`  --${p}shadow-${key}: ${val.value};`);
    });
    sections.push(spacingVars.join('\n'));
  }

  const header = `/**\n * ${designTokens.name} (v${designTokens.version})\n * Generated CSS Custom Properties for External Marketing & Web Assets\n */\n`;
  return `${header}:root {\n${sections.join('\n\n')}\n}\n`;
}

/**
 * Generates filtered JSON string from design tokens configuration.
 */
export function getDesignTokensJsonString(
  options: TokenExportOptions = {
    includeColors: true,
    includeTypography: true,
    includeSpacing: true,
  }
): string {
  const payload: Record<string, unknown> = {
    $schema: 'https://tr.designtokens.org/format/draft-2023-01/',
    name: designTokens.name,
    version: designTokens.version,
    description: designTokens.description,
  };

  if (options.includeColors) {
    payload.color = designTokens.color;
  }
  if (options.includeTypography) {
    payload.typography = designTokens.typography;
  }
  if (options.includeSpacing) {
    payload.spacing = designTokens.spacing;
    payload.radii = designTokens.radii;
    payload.elevation = designTokens.elevation;
  }

  return JSON.stringify(payload, null, 2);
}

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = url;
  downloadAnchor.download = filename;
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Trigger browser file download of the design system tokens JSON
 */
export function downloadDesignTokensJson(options?: TokenExportOptions, filename = 'foodiebite-design-tokens.json') {
  const jsonContent = options ? getDesignTokensJsonString(options) : JSON.stringify(designTokens, null, 2);
  triggerFileDownload(filename, jsonContent, 'application/json;charset=utf-8');
}

/**
 * Trigger browser file download of the design system CSS custom properties
 */
export function downloadDesignTokensCss(options?: TokenExportOptions, filename = 'foodiebite-design-tokens.css') {
  const cssContent = getDesignTokensCssVariables(options);
  triggerFileDownload(filename, cssContent, 'text/css;charset=utf-8');
}
