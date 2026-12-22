import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { menuData, Dish } from '../data/menuData';
import { isDishCompliant, DietaryPreference } from '../types/dietary';
import { Menu } from '../pages/Menu';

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
        dishes: menuData,
        whatsappNumber: '919876543210',
        activeTableNumber: null,
        setActiveTableNumber: vi.fn(),
        clearActiveTable: vi.fn(),
        categories: [
          { id: 'main-course', name: 'Main Course', subcategories: ['Royal Thali & Platters', 'Regional Curries & Sabzis', 'Sacred Rice & Grains', 'Poori & Breads'] },
          { id: 'breakfast', name: 'Breakfast', subcategories: ['Tiffins & Crepes', 'Steamed Savouries', 'Vrat & Fasting Specials', 'Poori & Breads', 'Sacred Rice & Grains'] },
          { id: 'snacks-starters', name: 'Snacks', subcategories: ['Crispy Snacks', 'Warm Soups & Broths', 'Steamed Savouries', 'Chutneys & Accompaniments'] },
          { id: 'sweets', name: 'Sweets', subcategories: ['Traditional Rabdi Sweets', 'Cottage Cheese Sweets', 'Yogurt & Puddings', 'Stuffed Sweet Breads'] },
          { id: 'beverages', name: 'Beverages', subcategories: ['Spiced Milk & Elixirs', 'Digestives & Coolers', 'Artisan Brews'] },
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
    t: (key: string) => key,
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

describe('Menu Regional Journey Filter (15+ Indian States)', () => {
  beforeEach(() => {
    sharedPrefs = [];
    listeners.clear();
  });

  it('represents 15+ unique Indian states in the default Sattvic menu dataset', () => {
    const distinctStates = new Set(menuData.map((d) => d.region.trim()));
    expect(distinctStates.size).toBeGreaterThanOrEqual(15);
  });

  it('renders Regional Journey filter buttons for 15+ Indian states and dynamically filters dish cards', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Menu />
      </MemoryRouter>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Regional Thali & State Filter')).toBeInTheDocument();
      },
      { timeout: 2000 }
    );

    const filterRegion = document.getElementById('regional-journey-filter')!;
    expect(filterRegion).toBeInTheDocument();

    const stateButtons = filterRegion.querySelectorAll('button[data-region]:not([data-region="all"])');
    expect(stateButtons.length).toBeGreaterThanOrEqual(15);

    const allBtn = document.getElementById('regional-journey-toggle-all')!;
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');

    // Verify dishes from multiple states are initially shown
    expect(screen.getByText('Dal Baati Churma')).toBeInTheDocument();
    expect(screen.getByText('Udupi Temple Bisi Bele Bath')).toBeInTheDocument();

    // Select Karnataka
    const karnatakaBtn = document.getElementById('regional-journey-toggle-karnataka')!;
    expect(karnatakaBtn).toBeInTheDocument();
    fireEvent.click(karnatakaBtn);

    expect(karnatakaBtn).toHaveAttribute('aria-pressed', 'true');
    expect(allBtn).toHaveAttribute('aria-pressed', 'false');

    await waitFor(() => {
      expect(screen.queryByText('Dal Baati Churma')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Udupi Temple Bisi Bele Bath')).toBeInTheDocument();

    // Switch to Odisha
    const odishaBtn = document.getElementById('regional-journey-toggle-odisha')!;
    fireEvent.click(odishaBtn);
    expect(odishaBtn).toHaveAttribute('aria-pressed', 'true');
    expect(karnatakaBtn).toHaveAttribute('aria-pressed', 'false');

    await waitFor(() => {
      expect(screen.queryByText('Udupi Temple Bisi Bele Bath')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Puri Temple Kanika & Dalma')).toBeInTheDocument();

    // Clicking active state again toggles back to All States
    fireEvent.click(odishaBtn);
    expect(allBtn).toHaveAttribute('aria-pressed', 'true');
    await waitFor(() => {
      expect(screen.getByText('Dal Baati Churma')).toBeInTheDocument();
      expect(screen.getByText('Puri Temple Kanika & Dalma')).toBeInTheDocument();
    });
  }, 15000);

  it('pre-selects regional filter when navigated with ?region= query parameter', async () => {
    render(
      <MemoryRouter initialEntries={['/menu?region=Assam']}>
        <Menu />
      </MemoryRouter>
    );

    await waitFor(
      () => {
        expect(screen.getByText('Kamakhya Sattvic Khar & Joha Rice')).toBeInTheDocument();
      },
      { timeout: 2000 }
    );

    expect(screen.queryByText('Dal Baati Churma')).not.toBeInTheDocument();
    const assamBtn = document.getElementById('regional-journey-toggle-assam')!;
    expect(assamBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('filters authentic meals by Indian state (Rajasthan, Gujarat, Punjab, Andhra Pradesh) and toggles Thalis & Platters Only', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Menu />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('regional-thali-only-toggle')).toBeInTheDocument();
    });

    // Check key regional state buttons exist
    expect(document.getElementById('regional-journey-toggle-rajasthan')).toBeInTheDocument();
    expect(document.getElementById('regional-journey-toggle-gujarat')).toBeInTheDocument();
    expect(document.getElementById('regional-journey-toggle-punjab')).toBeInTheDocument();
    expect(document.getElementById('regional-journey-toggle-andhra-pradesh')).toBeInTheDocument();

    const thaliToggle = screen.getByTestId('regional-thali-only-toggle');
    expect(thaliToggle).toHaveAttribute('aria-pressed', 'false');

    // Enable Thalis & Platters Only
    fireEvent.click(thaliToggle);
    expect(thaliToggle).toHaveAttribute('aria-pressed', 'true');

    // Non-thali snacks/beverages should be filtered out, while Royal Thali items remain
    await waitFor(() => {
      expect(screen.queryByText('Udupi Temple Bisi Bele Bath')).not.toBeInTheDocument();
    });

    // Filter to Rajasthan while Thalis & Platters Only is active
    fireEvent.click(document.getElementById('regional-journey-toggle-rajasthan')!);
    expect(document.getElementById('regional-journey-toggle-rajasthan')).toHaveAttribute('aria-pressed', 'true');
  });
});
