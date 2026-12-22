import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  matchesVisualDietaryFilter,
  matchesAllVisualDietaryFilters,
  getDishVisualDietaryLabels,
  isDishCompliant,
  DietaryPreference,
} from '../types/dietary';
import type { Dish } from '../data/menuData';
import { Menu } from '../pages/Menu';

const SAMPLE_DISHES: Dish[] = [
  {
    id: 'sattvic-jain-thali',
    name: 'Royal Dal Baati Churma',
    region: 'Rajasthan',
    category: ['main-course'],
    subcategory: 'Royal Thali & Platters',
    tags: ['no-onion-garlic', 'jain-friendly'],
    description: 'Slow-cooked lentils with baked wheat dumplings and pure cow ghee',
    price: 220,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
  },
  {
    id: 'all-four-pesarattu',
    name: 'Sprouted Moong Pesarattu',
    region: 'Andhra Pradesh',
    category: ['breakfast'],
    subcategory: 'Tiffins & Crepes',
    tags: ['sattvic', 'vegan', 'jain', 'gluten-free'],
    description: 'Clean green moong crepe with coconut chutney',
    price: 140,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
  },
  {
    id: 'vegan-gf-only',
    name: 'Spiced Millet Broth Bowl',
    region: 'Gujarat',
    category: ['snacks-starters'],
    subcategory: 'Warm Soups & Broths',
    tags: ['vegan', 'gluten-free'],
    description: 'Warm slow-simmered millet and herb broth',
    price: 160,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: false,
    hasSweetnessLevel: false,
  },
  {
    id: 'classic-dessert',
    name: 'Kesar Milk Rabdi',
    region: 'Uttar Pradesh',
    category: ['sweets'],
    subcategory: 'Traditional Rabdi Sweets',
    tags: ['gluten-free'],
    description: 'Saffron slow-reduced milk pudding',
    price: 180,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
  },
];

// Shared reactive dietary state mock for MenuContext so Menu & DietaryPreferenceSelector stay synced
let sharedPrefs: DietaryPreference[] = [];
const listeners = new Set<() => void>();

vi.mock('../context/MenuContext', () => {
  const React = require('react');
  return {
    useOptionalMenu: () => null,
    useMenu: () => {
      const [, forceUpdate] = React.useState(0);
      React.useEffect(() => {
        const cb = () => forceUpdate((n: number) => n + 1);
        listeners.add(cb);
        return () => {
          listeners.delete(cb);
        };
      }, []);

      const toggleDietaryPreference = (pref: DietaryPreference) => {
        sharedPrefs = sharedPrefs.includes(pref)
          ? sharedPrefs.filter((p) => p !== pref)
          : [...sharedPrefs, pref];
        listeners.forEach((fn) => fn());
      };

      const clearDietaryPreferences = () => {
        sharedPrefs = [];
        listeners.forEach((fn) => fn());
      };

      return {
        dishes: SAMPLE_DISHES,
        whatsappNumber: '919876543210',
        activeTableNumber: null,
        setActiveTableNumber: vi.fn(),
        clearActiveTable: vi.fn(),
        categories: [
          { id: 'main-course', name: 'Main Course', subcategories: ['Royal Thali & Platters'] },
          { id: 'breakfast', name: 'Breakfast', subcategories: ['Tiffins & Crepes'] },
          { id: 'snacks-starters', name: 'Snacks', subcategories: ['Warm Soups & Broths'] },
          { id: 'sweets', name: 'Sweets', subcategories: ['Traditional Rabdi Sweets'] },
        ],
        websiteConfig: { showDietaryFilterToggles: true },
        isCurrentTenantSuspended: false,
        activeTenant: { id: 'sri-harivansh', slug: 'sri-harivansh', name: 'Sri Harivansh Kitchens', status: 'active' },
        tenants: [],
        switchTenant: vi.fn(),
        isFullMenuPaused: false,
        pauseReason: '',
        selectedDietaryPreferences: sharedPrefs,
        toggleDietaryPreference,
        clearDietaryPreferences,
        isDishDietaryCompliant: (dish: Dish) => isDishCompliant(dish, sharedPrefs),
      };
    },
  };
});

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cartCount: 0,
    cartTotal: 0,
    orderNotes: '',
    isCartOpen: false,
    setIsCartOpen: vi.fn(),
    addToCart: vi.fn(),
  }),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string) => {
      const map: Record<string, string> = {
        'tag.nog': 'No Onion-Garlic',
        'menu.filter.vegan': 'Vegan',
        'menu.disclaimer.title': 'Purity Standard:',
        'menu.disclaimer.text': '100% Vegetarian.',
        'menu.catering.title': 'Custom Catering',
        'menu.catering.text': 'Reach out for event feasts.',
        'btn.order': 'Order on WhatsApp',
        'nutrition.title': 'Nutritional Info',
        'nutrition.hide': 'Hide Info',
        'nutrition.calories': 'Cal',
        'nutrition.protein': 'Protein',
        'nutrition.carbs': 'Carbs',
        'nutrition.fat': 'Fat',
        'btn.add_to_plate': 'Add to Plate',
        'btn.customize': 'Customize',
      };
      return map[key] || key;
    },
  }),
}));

vi.mock('../components/SattvicParticles', () => ({ SattvicParticles: () => null }));
vi.mock('../components/JaliTexture', () => ({ JaliTexture: () => null }));
vi.mock('../components/LotusDivider', () => ({ LotusDivider: () => null }));
vi.mock('../components/audio/DiningMusicPlayer', () => ({ DiningMusicPlayer: () => null }));
vi.mock('../components/voice/VoiceOrderAssistant', () => ({ VoiceOrderAssistant: () => null }));
vi.mock('../components/cms/CmsAnnouncementBanner', () => ({ CmsAnnouncementBanner: () => null }));
vi.mock('../components/ThaliPrintModal', () => ({ ThaliPrintModal: () => null }));
vi.mock('../components/TableServiceCallModal', () => ({ TableServiceCallModal: () => null }));
vi.mock('../components/OrderHistoryModal', () => ({ OrderHistoryModal: () => null }));
vi.mock('../components/ThemeSettingsModal', () => ({ ThemeSettingsModal: () => null }));
vi.mock('../components/OfflineBanner', () => ({ OfflineBanner: () => null }));

describe('Menu Visual Dietary Filtering System', () => {
  beforeEach(() => {
    sharedPrefs = [];
    listeners.clear();
  });

  it('matches dish metadata accurately for Sattvic, Vegan, Jain, and Gluten-Free', () => {
    const [thali, pesarattu, broth, rabdi] = SAMPLE_DISHES;

    expect(matchesVisualDietaryFilter(thali, 'sattvic')).toBe(true);
    expect(matchesVisualDietaryFilter(thali, 'jain')).toBe(true);
    expect(matchesVisualDietaryFilter(thali, 'vegan')).toBe(false);
    expect(matchesVisualDietaryFilter(thali, 'gluten-free')).toBe(false);

    expect(matchesAllVisualDietaryFilters(pesarattu, ['sattvic', 'vegan', 'jain', 'gluten-free'])).toBe(true);
    expect(matchesAllVisualDietaryFilters(broth, ['vegan', 'gluten-free'])).toBe(true);
    expect(matchesAllVisualDietaryFilters(broth, ['sattvic', 'vegan'])).toBe(false);

    expect(getDishVisualDietaryLabels(rabdi).map((l) => l.label)).toEqual(['Gluten-Free']);
  });

  it('toggles Sattvic, Vegan, Jain, and Gluten-Free filters and highlights matching card labels', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Menu />
      </MemoryRouter>
    );

    // Wait for initial 400ms hydration skeleton to finish
    await waitFor(
      () => {
        expect(screen.getByText('Royal Dal Baati Churma')).toBeInTheDocument();
      },
      { timeout: 2000 }
    );

    expect(screen.getByText('Sprouted Moong Pesarattu')).toBeInTheDocument();
    expect(screen.getByText('Spiced Millet Broth Bowl')).toBeInTheDocument();
    expect(screen.getByText('Kesar Milk Rabdi')).toBeInTheDocument();

    const sattvicBtn = document.getElementById('visual-dietary-toggle-sattvic')!;
    const veganBtn = document.getElementById('visual-dietary-toggle-vegan')!;
    const jainBtn = document.getElementById('visual-dietary-toggle-jain')!;
    const gfBtn = document.getElementById('visual-dietary-toggle-gluten-free')!;

    expect(sattvicBtn).toHaveAttribute('aria-pressed', 'false');

    // 1. Toggle Sattvic ON
    fireEvent.click(sattvicBtn);
    expect(sattvicBtn).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.queryByText('Spiced Millet Broth Bowl')).not.toBeInTheDocument();
      expect(screen.queryByText('Kesar Milk Rabdi')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Royal Dal Baati Churma')).toBeInTheDocument();
    expect(screen.getByText('Sprouted Moong Pesarattu')).toBeInTheDocument();

    // Matching label on dish card should be highlighted
    const thaliLabels = screen.getByTestId('dish-dietary-labels-sattvic-jain-thali');
    expect(within(thaliLabels).getByText('Sattvic').closest('[data-dietary-label="sattvic"]')).toHaveAttribute(
      'data-active-highlight',
      'true'
    );

    // 2. Also toggle Vegan ON (AND intersection -> only Sprouted Moong Pesarattu matches both)
    fireEvent.click(veganBtn);
    expect(veganBtn).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.queryByText('Royal Dal Baati Churma')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Sprouted Moong Pesarattu')).toBeInTheDocument();

    // 3. Clear and toggle Gluten-Free + Jain
    fireEvent.click(screen.getByRole('button', { name: /Clear Dietary/i }));
    await waitFor(() => {
      expect(screen.getByText('Kesar Milk Rabdi')).toBeInTheDocument();
    });

    fireEvent.click(gfBtn);
    expect(gfBtn).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.queryByText('Royal Dal Baati Churma')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Sprouted Moong Pesarattu')).toBeInTheDocument();
    expect(screen.getByText('Spiced Millet Broth Bowl')).toBeInTheDocument();
    expect(screen.getByText('Kesar Milk Rabdi')).toBeInTheDocument();

    fireEvent.click(jainBtn);
    expect(jainBtn).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.queryByText('Spiced Millet Broth Bowl')).not.toBeInTheDocument();
      expect(screen.queryByText('Kesar Milk Rabdi')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Sprouted Moong Pesarattu')).toBeInTheDocument();
  });

  it('allows toggling visibility of dietary labels on dish cards', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Menu />
      </MemoryRouter>
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('dish-dietary-labels-sattvic-jain-thali')).toBeInTheDocument();
      },
      { timeout: 2000 }
    );

    const visibilityBtn = screen.getByRole('button', { name: /Labels Visible/i });
    fireEvent.click(visibilityBtn);

    expect(screen.getByRole('button', { name: /Labels Hidden/i })).toBeInTheDocument();
    expect(screen.queryByTestId('dish-dietary-labels-sattvic-jain-thali')).not.toBeInTheDocument();
  });
});
