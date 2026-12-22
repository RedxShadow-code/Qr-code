import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { menuData, Dish } from '../data/menuData';
import { isDishCompliant, DietaryPreference } from '../types/dietary';
import { Menu } from '../pages/Menu';

let sharedPrefs: DietaryPreference[] = [];

vi.mock('../context/MenuContext', () => ({
  useOptionalMenu: () => null,
  useMenu: () => ({
    dishes: menuData,
    whatsappNumber: '919876543210',
    activeTableNumber: null,
    setActiveTableNumber: vi.fn(),
    clearActiveTable: vi.fn(),
    categories: [
      { id: 'main-course', name: 'Main Course', subcategories: ['Royal Thali & Platters', 'Regional Curries & Sabzis', 'Sacred Rice & Grains'] },
      { id: 'breakfast', name: 'Breakfast', subcategories: ['Tiffins & Crepes', 'Steamed Savouries'] },
      { id: 'snacks-starters', name: 'Snacks', subcategories: ['Crispy Snacks'] },
      { id: 'sweets', name: 'Sweets', subcategories: ['Traditional Rabdi Sweets'] },
      { id: 'beverages', name: 'Beverages', subcategories: ['Digestives & Coolers'] },
    ],
    websiteConfig: { showDietaryFilterToggles: true },
    isCurrentTenantSuspended: false,
    activeTenant: {
      id: 'sri-harivansh',
      slug: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      status: 'active',
    },
    tenants: [],
    switchTenant: vi.fn(),
    isFullMenuPaused: false,
    pauseReason: '',
    selectedDietaryPreferences: sharedPrefs,
    toggleDietaryPreference: vi.fn(),
    clearDietaryPreferences: vi.fn(),
    isDishDietaryCompliant: (dish: Dish) => isDishCompliant(dish, sharedPrefs),
  }),
}));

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

describe('Menu Interactive Regional India Map Overlay', () => {
  beforeEach(() => {
    sharedPrefs = [];
  });

  it('opens the Regional Map overlay and filters menu dishes when clicking an Indian state on the map', async () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Menu />
      </MemoryRouter>
    );

    const openMapBtn = await waitFor(() => {
      const btn = document.getElementById('open-regional-map-btn');
      expect(btn).toBeInTheDocument();
      return btn!;
    });

    // Multiple states rendered initially
    expect(screen.getByText('Dal Baati Churma')).toBeInTheDocument();
    expect(screen.getByText('Udupi Temple Bisi Bele Bath')).toBeInTheDocument();

    // Open interactive map overlay
    fireEvent.click(openMapBtn);
    expect(await screen.findByText('Regional Map of India')).toBeInTheDocument();

    // Click Karnataka SVG pin node on map
    const kaNode = screen.getByTestId('map-state-node-ka');
    fireEvent.click(kaNode);

    // Overlay closes & Menu re-renders showing Karnataka dishes only
    await waitFor(
      () => {
        expect(screen.queryByText('Regional Map of India')).not.toBeInTheDocument();
        expect(screen.queryByText('Dal Baati Churma')).not.toBeInTheDocument();
      },
      { timeout: 4000 }
    );
    expect(screen.getByText('Udupi Temple Bisi Bele Bath')).toBeInTheDocument();
    expect(document.getElementById('regional-journey-toggle-karnataka')).toHaveAttribute('aria-pressed', 'true');
  }, 15000);
});
