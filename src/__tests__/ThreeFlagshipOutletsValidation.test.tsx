import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SEED_TENANTS } from '../data/tenantPresets';
import { menuData } from '../data/menuData';
import { getTenantDefaultCustomBoxConfig } from '../data/websiteConfigDefaults';
import { Home } from '../pages/Home';

const mockUseMenu = vi.fn();

vi.mock('../context/MenuContext', () => ({
  useMenu: () => mockUseMenu(),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: vi.fn(),
    cartItems: [],
    cartCount: 0,
    cartTotal: 0,
    setIsCartOpen: vi.fn(),
  }),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: vi.fn(),
    t: (key: string) => key,
  }),
}));

vi.mock('../components/SattvicParticles', () => ({ SattvicParticles: () => null }));
vi.mock('../components/ClimbingRoseVine', () => ({ ClimbingRoseVine: () => null }));
vi.mock('../components/JaliTexture', () => ({ JaliTexture: () => null }));
vi.mock('../components/LotusDivider', () => ({ LotusDivider: () => null }));
vi.mock('../components/cms/CmsAnnouncementBanner', () => ({ CmsAnnouncementBanner: () => null }));
vi.mock('../components/cms/CmsStoriesGrid', () => ({ CmsStoriesGrid: () => null }));
vi.mock('../components/AyurvedicRecommender', () => ({
  AyurvedicRecommender: () => <div data-testid="ayurvedic-recommender-stub" />,
}));

describe('Three Consolidated Flagship Outlets Completeness & Isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('consolidates SEED_TENANTS to exactly 3 distinct flagship outlets with complete categories, subcategories, dishes, themes, floors, and lunch box configs', () => {
    expect(SEED_TENANTS).toHaveLength(3);
    expect(SEED_TENANTS.map((t) => t.slug)).toEqual([
      'sri-harivansh',
      'royal-biryani',
      'trattoria-bella',
    ]);

    const palettes = new Set(SEED_TENANTS.map((t) => t.themePalette));
    expect(palettes.size).toBe(3);

    SEED_TENANTS.forEach((tenant) => {
      const effectiveDishes = tenant.id === 'sri-harivansh' ? menuData : tenant.dishes;
      expect(effectiveDishes.length).toBeGreaterThanOrEqual(10);
      expect(tenant.categories.length).toBeGreaterThanOrEqual(4);
      expect(tenant.floors && tenant.floors.length).toBeGreaterThanOrEqual(2);

      // Every category and subcategory must have at least one dish
      tenant.categories.forEach((cat) => {
        const catDishes = effectiveDishes.filter((d) => d.category.includes(cat.id));
        expect(catDishes.length).toBeGreaterThanOrEqual(1);

        (cat.subcategories || []).forEach((sub) => {
          const subDishes = catDishes.filter((d) => d.subcategory === sub);
          expect(subDishes.length).toBeGreaterThanOrEqual(1);
        });
      });

      // Every dish must have valid image, positive price, and tags
      effectiveDishes.forEach((dish) => {
        expect(dish.price).toBeGreaterThan(0);
        expect(dish.image).toBeTruthy();
        expect(Array.isArray(dish.tags)).toBe(true);
      });

      // Every outlet must have its own 5-compartment lunch box catalog
      const boxCfg = tenant.customBoxConfig || getTenantDefaultCustomBoxConfig(tenant.id);
      expect(boxCfg.items.length).toBeGreaterThanOrEqual(5);
      (['grain', 'dal', 'curry', 'side', 'sweet'] as const).forEach((catKey) => {
        expect(boxCfg.items.some((item) => item.category === catKey)).toBe(true);
      });
    });

    // Non-Sattvic outlets must disable Sattvic/Ayurvedic modules by default
    const royal = SEED_TENANTS.find((t) => t.slug === 'royal-biryani')!;
    const trattoria = SEED_TENANTS.find((t) => t.slug === 'trattoria-bella')!;
    expect(royal.websiteConfig.showAyurvedicRecommender).toBe(false);
    expect(royal.websiteConfig.showAyurvedaWisdomBanner).toBe(false);
    expect(trattoria.websiteConfig.showAyurvedicRecommender).toBe(false);
    expect(trattoria.websiteConfig.showAyurvedaWisdomBanner).toBe(false);
  });

  it('renders Royal Biryani Home view with outlet-authentic slides and zero Sattvic Ayurveda leaks', () => {
    const royal = SEED_TENANTS.find((t) => t.slug === 'royal-biryani')!;
    mockUseMenu.mockReturnValue({
      whatsappNumber: royal.whatsappNumber,
      contactPhone: royal.phone,
      websiteConfig: royal.websiteConfig,
      dishes: royal.dishes,
      activeTenant: royal,
      addTableBooking: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/demo?view=home&tenant=royal-biryani']}>
        <Home isDemoMode={true} />
      </MemoryRouter>
    );

    expect(screen.getByText('Slow Cooked. Royal Flavors.')).toBeInTheDocument();
    expect(screen.getByTestId('welcome-carousel-active-title')).toHaveTextContent(
      'Shahi Awadhi Mutton Dum Biryani'
    );
    expect(screen.queryByText(/Marwari Royal Bati Thali/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pillars of Sattvic Ayurveda/i)).not.toBeInTheDocument();
    expect(screen.queryByTestId('ayurvedic-recommender-stub')).not.toBeInTheDocument();
    expect(document.getElementById('welcome-view-menu-cta')?.getAttribute('href')).toBe(
      '/demo?view=menu&tenant=royal-biryani'
    );
  });

  it('renders Trattoria Bella Napoli Home view with Neapolitan slides and zero Sattvic leaks', () => {
    const trattoria = SEED_TENANTS.find((t) => t.slug === 'trattoria-bella')!;
    mockUseMenu.mockReturnValue({
      whatsappNumber: trattoria.whatsappNumber,
      contactPhone: trattoria.phone,
      websiteConfig: trattoria.websiteConfig,
      dishes: trattoria.dishes,
      activeTenant: trattoria,
      addTableBooking: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/demo?view=home&tenant=trattoria-bella']}>
        <Home isDemoMode={true} />
      </MemoryRouter>
    );

    expect(screen.getByText('Handmade Pasta. Woodfired Pizza.')).toBeInTheDocument();
    expect(screen.getByTestId('welcome-carousel-active-title')).toHaveTextContent(
      'Pizza Margherita D.O.P.'
    );
    expect(screen.queryByText(/Marwari Royal Bati Thali/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pillars of Sattvic Ayurveda/i)).not.toBeInTheDocument();
    expect(document.getElementById('welcome-view-menu-cta')?.getAttribute('href')).toBe(
      '/demo?view=menu&tenant=trattoria-bella'
    );
  });
});
