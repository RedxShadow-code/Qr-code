/**
 * Background Textures & Jali Patterns Definition
 * Separate texture assets and SVG pattern generators for easy customization and debugging.
 */

export type TextureVariant = 'jali' | 'lotus' | 'geometric' | 'mandala' | 'dots' | 'waves';

export interface TextureConfig {
  id: TextureVariant;
  name: string;
  description: string;
  svgPatternUrl?: string;
  defaultOpacity: number;
  blendMode: 'overlay' | 'multiply' | 'soft-light' | 'normal';
}

export const TEXTURE_PRESETS: Record<TextureVariant, TextureConfig> = {
  jali: {
    id: 'jali',
    name: 'Heritage Rajasthani Jali',
    description: 'Traditional carved lattice screen geometric pattern evoking heritage royal courtyards.',
    defaultOpacity: 0.20,
    blendMode: 'multiply'
  },
  lotus: {
    id: 'lotus',
    name: 'Sacred Lotus Petals',
    description: 'Delicate floral motif representing pure sattvic offering and sacred hospitality.',
    defaultOpacity: 0.15,
    blendMode: 'soft-light'
  },
  geometric: {
    id: 'geometric',
    name: 'Vedic Mandala Geometry',
    description: 'Interlocking diamond star geometry creating balanced, symmetrical depth.',
    defaultOpacity: 0.18,
    blendMode: 'multiply'
  },
  mandala: {
    id: 'mandala',
    name: 'Radial Sun Mandala',
    description: 'Circular cosmic wheel texture radiating warmth and harmony.',
    defaultOpacity: 0.12,
    blendMode: 'overlay'
  },
  dots: {
    id: 'dots',
    name: 'Subtle Spice Grain Grid',
    description: 'Clean modern dot grid with organic parchment texture tone.',
    defaultOpacity: 0.10,
    blendMode: 'multiply'
  },
  waves: {
    id: 'waves',
    name: 'Yamuna River Waves',
    description: 'Fluid undulating water lines evoking tranquil riverbanks of Vrindavan.',
    defaultOpacity: 0.14,
    blendMode: 'soft-light'
  }
};

/**
 * Returns inline SVG data URI for pure CSS background textures without external assets.
 */
export function getTextureSvgUri(variant: TextureVariant, strokeColor = '#B8860B'): string {
  switch (variant) {
    case 'jali':
      return `data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M20 0 L40 20 L20 40 L0 20 Z' fill='none' stroke='${encodeURIComponent(strokeColor)}' stroke-width='1' stroke-opacity='0.4'/%3E%3Ccircle cx='20' cy='20' r='4' fill='none' stroke='${encodeURIComponent(strokeColor)}' stroke-width='0.8' stroke-opacity='0.5'/%3E%3C/svg%3E`;
    case 'lotus':
      return `data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 10 Q40 25 30 40 Q20 25 30 10 Z' fill='none' stroke='${encodeURIComponent(strokeColor)}' stroke-width='1' stroke-opacity='0.35'/%3E%3Cpath d='M10 30 Q25 40 40 30 Q25 20 10 30 Z' fill='none' stroke='${encodeURIComponent(strokeColor)}' stroke-width='1' stroke-opacity='0.35'/%3E%3C/svg%3E`;
    case 'geometric':
      return `data:image/svg+xml,%3Csvg width='32' height='32' viewBox='0 0 32 32' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 16 L16 0 L32 16 L16 32 Z' fill='none' stroke='${encodeURIComponent(strokeColor)}' stroke-width='0.75' stroke-opacity='0.3'/%3E%3C/svg%3E`;
    default:
      return `data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Ccircle cx='10' cy='10' r='1.5' fill='${encodeURIComponent(strokeColor)}' fill-opacity='0.25'/%3E%3C/svg%3E`;
  }
}
