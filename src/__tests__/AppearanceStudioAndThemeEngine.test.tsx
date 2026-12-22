import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  BRAND_KIT_PRESETS,
  CARD_LAYOUT_OPTIONS,
  DISH_TITLE_FONT_OPTIONS,
  ICON_SET_OPTIONS,
  loadTenantAppearance,
} from '../types/appearance';
import {
  applySaasPlatformTheme,
  applyTenantAppearanceToDocument,
} from '../styles/themeEngine';
import { MenuAppearanceStudio } from '../components/appearance/MenuAppearanceStudio';

const mockToastSuccess = vi.fn();
const mockToastInfo = vi.fn();
const mockLogAuditEvent = vi.fn();

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: { id: 'bistro-demo', slug: 'bistro-demo', name: 'Bistro Demo' },
    logAuditEvent: mockLogAuditEvent,
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    info: mockToastInfo,
    error: vi.fn(),
  }),
}));

describe('Menu Appearance Studio & SaaS Theme Engine', () => {
  beforeEach(() => {
    localStorage.clear();
    mockToastSuccess.mockClear();
    mockToastInfo.mockClear();
    mockLogAuditEvent.mockClear();
  });

  it('provides starter brand kits, dish-name fonts, card layouts, and icon packs', () => {
    expect(BRAND_KIT_PRESETS.length).toBeGreaterThanOrEqual(6);
    expect(DISH_TITLE_FONT_OPTIONS.length).toBeGreaterThanOrEqual(8);
    expect(CARD_LAYOUT_OPTIONS.length).toBe(6);
    expect(ICON_SET_OPTIONS.length).toBe(5);
  });

  it('applies runtime typography, radius, layout, and SaaS platform tokens cleanly', () => {
    const fineDining = BRAND_KIT_PRESETS.find((k) => k.id === 'fine-dining-dark')!.config;
    applyTenantAppearanceToDocument(fineDining);

    const root = document.documentElement;
    expect(root.style.getPropertyValue('--font-dish-title')).toContain('Playfair Display');
    expect(root.dataset.cardLayout).toBe('editorial-text');
    expect(root.dataset.iconSet).toBe('text-only');
    expect(root.classList.contains('theme-dark')).toBe(true);

    applySaasPlatformTheme();
    expect(root.style.getPropertyValue('--color-saffron')).toBe('#C2410C');
    expect(root.style.getPropertyValue('--color-parchment')).toBe('#FAFAFA');
    expect(root.classList.contains('theme-dark')).toBe(false);
  });

  it('switches brand kits, fonts, card layouts, and icon sets live and publishes per tenant', () => {
    render(<MenuAppearanceStudio />);

    const preview = screen.getByTestId('appearance-live-preview');
    expect(preview).toHaveAttribute('data-card-layout', 'compact-list');

    // Switch Starter Brand Kit
    fireEvent.click(screen.getByTestId('brand-kit-artisan-cafe'));
    expect(preview).toHaveAttribute('data-card-layout', 'photo-grid-2');
    expect(preview).toHaveAttribute('data-dish-font', 'fraunces');

    // Pick a custom Dish Name font
    fireEvent.click(screen.getByTestId('appearance-tab-fonts'));
    fireEvent.click(screen.getByTestId('dish-font-space-grotesk'));
    expect(preview).toHaveAttribute('data-dish-font', 'space-grotesk');

    // Switch card layout
    fireEvent.click(screen.getByTestId('appearance-tab-cards'));
    fireEvent.click(screen.getByTestId('card-layout-price-table'));
    expect(preview).toHaveAttribute('data-card-layout', 'price-table');

    // Switch icon pack
    fireEvent.click(screen.getByTestId('appearance-tab-icons'));
    fireEvent.click(screen.getByTestId('icon-set-classic-indian-square'));
    expect(preview).toHaveAttribute('data-icon-set', 'classic-indian-square');

    // Publish and verify persistence
    fireEvent.click(screen.getByTestId('appearance-publish-btn'));
    const saved = loadTenantAppearance('bistro-demo');
    expect(saved.fonts.dishTitle).toBe('space-grotesk');
    expect(saved.cardLayout).toBe('price-table');
    expect(saved.iconSet).toBe('classic-indian-square');
    expect(mockToastSuccess).toHaveBeenCalledTimes(1);
    expect(mockLogAuditEvent).toHaveBeenCalledTimes(1);
  });
});
