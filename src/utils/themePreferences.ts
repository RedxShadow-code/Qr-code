/**
 * User Theme Preferences Manager
 * Persists and applies diner & user theme selections across sessions using localStorage.
 */

import { useState, useEffect, useCallback } from 'react';
import { SAAS_COLOR_PALETTES, ColorPalette, getGlobalThemePalettes } from '../styles/themeColors';
import { applyThemeToDocument } from '../styles/themeEngine';
import { triggerHaptic } from './haptics';

export const USER_THEME_STORAGE_KEY = 'user_selected_theme_palette';
export const THEME_CHANGE_EVENT = 'foodie_bite_theme_changed';

/**
 * Gets the user's stored theme choice from localStorage
 */
export function getStoredThemePalette(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(USER_THEME_STORAGE_KEY);
  } catch (err) {
    console.warn('[Theme] Could not read user theme preference:', err);
    return null;
  }
}

/**
 * Stores and immediately applies the theme choice to the document root
 */
export function setStoredThemePalette(paletteId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const allPalettes = getGlobalThemePalettes();
    const palette = allPalettes[paletteId] || SAAS_COLOR_PALETTES.sattvicGold;

    localStorage.setItem(USER_THEME_STORAGE_KEY, paletteId);
    applyThemeToDocument(palette);

    // Notify all active React components
    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, {
      detail: { paletteId, palette }
    }));

    triggerHaptic('light');
  } catch (err) {
    console.warn('[Theme] Could not save user theme preference:', err);
  }
}

/**
 * Clears user custom preference, reverting back to the restaurant's default palette
 */
export function resetStoredThemePalette(fallbackPaletteId: string = 'sattvicGold'): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(USER_THEME_STORAGE_KEY);
    const allPalettes = getGlobalThemePalettes();
    const palette = allPalettes[fallbackPaletteId] || SAAS_COLOR_PALETTES.sattvicGold;
    applyThemeToDocument(palette);

    window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, {
      detail: { paletteId: fallbackPaletteId, palette, isReset: true }
    }));

    triggerHaptic('medium');
  } catch (err) {
    console.warn('[Theme] Could not reset theme preference:', err);
  }
}

/**
 * Initializes the theme on application bootstrap
 */
export function initializeThemePreference(defaultTenantPaletteId?: string): void {
  if (typeof window === 'undefined') return;
  const stored = getStoredThemePalette();
  const effectiveId = stored || defaultTenantPaletteId || 'sattvicGold';
  const allPalettes = getGlobalThemePalettes();
  const palette = allPalettes[effectiveId] || SAAS_COLOR_PALETTES.sattvicGold;
  applyThemeToDocument(palette);
}

/**
 * React Hook for consuming and mutating theme preferences in any component
 */
export function useThemePreferences(tenantDefaultPaletteId: string = 'sattvicGold') {
  const [currentPaletteId, setCurrentPaletteId] = useState<string>(() => {
    return getStoredThemePalette() || tenantDefaultPaletteId;
  });

  useEffect(() => {
    const handleThemeChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ paletteId: string }>;
      if (customEvent.detail?.paletteId) {
        setCurrentPaletteId(customEvent.detail.paletteId);
      }
    };

    window.addEventListener(THEME_CHANGE_EVENT, handleThemeChange);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, handleThemeChange);
  }, []);

  const allPalettes = getGlobalThemePalettes();
  const currentPalette: ColorPalette = allPalettes[currentPaletteId] || SAAS_COLOR_PALETTES.sattvicGold;

  const changePalette = useCallback((id: string) => {
    setStoredThemePalette(id);
    setCurrentPaletteId(id);
  }, []);

  const resetToDefault = useCallback(() => {
    resetStoredThemePalette(tenantDefaultPaletteId);
    setCurrentPaletteId(tenantDefaultPaletteId);
  }, [tenantDefaultPaletteId]);

  return {
    currentPaletteId,
    currentPalette,
    availablePalettes: allPalettes,
    changePalette,
    resetToDefault,
    isCustomized: Boolean(getStoredThemePalette())
  };
}
