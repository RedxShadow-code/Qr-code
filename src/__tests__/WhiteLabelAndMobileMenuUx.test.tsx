import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  getTenantDisplayName,
  getTenantSlug,
  getTenantGuestWifiSsid,
  NEUTRAL_TENANT_NAME,
  NEUTRAL_TENANT_SLUG,
} from '../utils/tenantDisplay';
import {
  optimizeImageUrl,
  buildResponsiveSrcSet,
  getShimmerPlaceholder,
} from '../utils/imageOptimizer';
import { OptimizedImage } from '../components/common/OptimizedImage';
import { EmptyMenuState } from '../components/EmptyState';
import { RegionalCuisineQuickFilterBar } from '../components/menu/RegionalCuisineQuickFilterBar';

describe('tenantDisplay white-label helpers', () => {
  it('resolves explicit and active tenant names with neutral fallback', () => {
    expect(getTenantDisplayName({ name: 'Lotus Courtyard' }, 'Override Bistro')).toBe('Override Bistro');
    expect(getTenantDisplayName({ name: 'Lotus Courtyard' })).toBe('Lotus Courtyard');
    expect(getTenantDisplayName(null, '')).toBe(NEUTRAL_TENANT_NAME);
    expect(getTenantDisplayName(undefined)).not.toMatch(/harivansh/i);
  });

  it('normalizes slugs and returns neutral slug when missing', () => {
    expect(getTenantSlug({ slug: 'Royal Spice!' })).toBe('royal-spice');
    expect(getTenantSlug({ id: 'dakshin_cafe' })).toBe('dakshin-cafe');
    expect(getTenantSlug(null)).toBe(NEUTRAL_TENANT_SLUG);
  });

  it('derives guest WiFi SSID from active tenant dynamically', () => {
    expect(getTenantGuestWifiSsid({ name: 'Saffron Table' })).toBe('Saffron Table Guest');
    expect(getTenantGuestWifiSsid(null)).toBe('Restaurant Guest WiFi');
  });
});

describe('imageOptimizer mobile optimizations', () => {
  it('resizes Unsplash and Pexels URLs and avoids double-transforming Cloudinary', () => {
    const unsplash = optimizeImageUrl('https://images.unsplash.com/photo-12345', { width: 540, height: 300 });
    expect(unsplash).toContain('w=540');
    expect(unsplash).toContain('h=300');
    expect(unsplash).toContain('auto=auto');

    const pexels = optimizeImageUrl('https://images.pexels.com/photos/1/food.jpeg', { width: 400, height: 300 });
    expect(pexels).toContain('w=400');
    expect(pexels).toContain('h=300');
    expect(pexels).toContain('auto=compress');

    const alreadyTransformed = 'https://res.cloudinary.com/demo/image/upload/c_crop,w_600/sample.jpg';
    expect(optimizeImageUrl(alreadyTransformed, { width: 400 })).toBe(alreadyTransformed);

    const rawCloudinary = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
    expect(optimizeImageUrl(rawCloudinary, { width: 400, height: 300 })).toContain('/upload/c_crop,w_400,h_300,q_75,f_auto/');
  });

  it('builds responsive srcSet entries for resizable CDNs and skips local assets', () => {
    const srcSet = buildResponsiveSrcSet('https://images.unsplash.com/photo-999', [360, 600, 960]);
    expect(srcSet).toContain('360w');
    expect(srcSet).toContain('600w');
    expect(srcSet).toContain('960w');
    expect(buildResponsiveSrcSet('/images/local-thali.webp')).toBeUndefined();
  });

  it('memoizes shimmer placeholders by dimension', () => {
    const first = getShimmerPlaceholder(540, 300);
    const second = getShimmerPlaceholder(540, 300);
    expect(first).toBe(second);
    expect(first.startsWith('data:image/svg+xml;base64,')).toBe(true);
  });
});

describe('OptimizedImage resilience', () => {
  it('shows shimmer initially, attaches responsive srcSet, and falls back to typographic card if both primary and fallback fail', () => {
    render(
      <OptimizedImage
        src="https://images.unsplash.com/broken-primary"
        fallbackSrc="https://images.unsplash.com/broken-fallback"
        alt="Gujarati Thali"
        fallbackLabel="Gujarati Thali"
        targetWidth={600}
        targetHeight={400}
      />
    );

    expect(screen.getByTestId('optimized-image-shimmer')).toBeTruthy();
    const img = screen.getByRole('img', { name: 'Gujarati Thali' }) as HTMLImageElement;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('decoding')).toBe('async');
    expect(img.getAttribute('srcset')).toContain('600w');

    // Primary fails -> swaps to fallbackSrc
    fireEvent.error(img);
    expect(img.getAttribute('src')).toBe('https://images.unsplash.com/broken-fallback');

    // Fallback also fails -> renders clean typographic card
    fireEvent.error(img);
    const fallbackCard = screen.getByTestId('optimized-image-fallback');
    expect(fallbackCard.textContent).toContain('Gujarati Thali');
  });
});

describe('EmptyMenuState and RegionalCuisineQuickFilterBar', () => {
  it('renders tenant/search/region context and triggers recovery actions', () => {
    const onClearFilters = vi.fn();
    const onClearSearch = vi.fn();
    const onSelectRegion = vi.fn();

    render(
      <EmptyMenuState
        restaurantName="Lotus Courtyard"
        searchQuery="Paneer"
        selectedRegion="Gujarat"
        isSattvic={true}
        onClearFilters={onClearFilters}
        onClearSearch={onClearSearch}
        onSelectRegion={onSelectRegion}
      />
    );

    expect(screen.getByTestId('empty-menu-state').textContent).toContain('Lotus Courtyard');
    expect(screen.getByTestId('empty-menu-state').textContent).toContain('Paneer');

    fireEvent.click(screen.getByTestId('empty-region-btn-rajasthan'));
    expect(onSelectRegion).toHaveBeenCalledWith('Rajasthan');

    fireEvent.click(screen.getByTestId('empty-clear-search-btn'));
    expect(onClearSearch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('empty-reset-filters-btn'));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });

  it('renders dietary illustration and quick recovery buttons when dietary and regional filters yield no dishes', () => {
    const onRemoveDietaryFilter = vi.fn();
    const onClearDietaryFilters = vi.fn();
    const onClearRegion = vi.fn();
    const onClearCategory = vi.fn();
    const onClearFilters = vi.fn();

    render(
      <EmptyMenuState
        restaurantName="Lotus Courtyard"
        selectedRegion="Gujarat"
        selectedCategoryName="Royal Thalis"
        activeDietaryFilters={['vegan', 'gluten-free']}
        isSattvic={true}
        onClearFilters={onClearFilters}
        onRemoveDietaryFilter={onRemoveDietaryFilter}
        onClearDietaryFilters={onClearDietaryFilters}
        onClearRegion={onClearRegion}
        onClearCategory={onClearCategory}
      />
    );

    expect(screen.getByTestId('empty-menu-illustration-dietary')).toBeTruthy();
    expect(screen.getByTestId('empty-quick-recovery-section')).toBeTruthy();

    fireEvent.click(screen.getByTestId('empty-remove-dietary-vegan'));
    expect(onRemoveDietaryFilter).toHaveBeenCalledWith('vegan');

    fireEvent.click(screen.getByTestId('empty-clear-all-dietary-btn'));
    expect(onClearDietaryFilters).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('empty-clear-region-btn'));
    expect(onClearRegion).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('empty-clear-category-btn'));
    expect(onClearCategory).toHaveBeenCalledTimes(1);
  });

  it('orders featured states first and toggles active state off when clicked again', () => {
    const onSelectRegion = vi.fn();
    render(
      <RegionalCuisineQuickFilterBar
        regionStats={[
          { region: 'Bengal', count: 2 },
          { region: 'Punjab', count: 4 },
          { region: 'Rajasthan', count: 5 },
          { region: 'Gujarat', count: 3 },
          { region: 'Maharashtra', count: 3 },
        ]}
        selectedRegion="Rajasthan"
        onSelectRegion={onSelectRegion}
      />
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons[0].textContent).toContain('All States');
    expect(buttons[1].textContent).toContain('Rajasthan');
    expect(buttons[2].textContent).toContain('Gujarat');
    expect(buttons[3].textContent).toContain('Punjab');
    expect(buttons[4].textContent).toContain('Maharashtra');
    expect(buttons[5].textContent).toContain('Bengal');

    const rajasthanBtn = screen.getByTestId('quick-region-rajasthan');
    expect(rajasthanBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(rajasthanBtn);
    expect(onSelectRegion).toHaveBeenCalledWith('all');
  });
});
