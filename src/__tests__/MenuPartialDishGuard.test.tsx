import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Menu } from '../pages/Menu';
import { ToastProvider } from '../context/ToastContext';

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

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (en: string) => en,
    setLanguage: vi.fn(),
    toggleLanguage: vi.fn(),
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cartItems: [],
    cartCount: 0,
    cartTotal: 0,
    orderNotes: '',
    isCartOpen: false,
    setIsCartOpen: vi.fn(),
    addToCart: vi.fn(),
    removeFromCart: vi.fn(),
    updateQuantity: vi.fn(),
    clearCart: vi.fn(),
    deliveryType: 'dine-in',
    setDeliveryType: vi.fn(),
    tableNumber: '01',
    setTableNumber: vi.fn(),
    customerName: '',
    setCustomerName: vi.fn(),
    customerPhone: '',
    setCustomerPhone: vi.fn(),
    pickupTime: '20-30 Mins',
    setPickupTime: vi.fn(),
    deliveryAddress: '',
    setDeliveryAddress: vi.fn(),
    setOrderNotes: vi.fn(),
    activeCartScope: 'tenant:test',
  }),
}));

const mockMenuValue = {
  dishes: [
    {
      id: 'partial-dish-1',
      name: 'Truffle Malai Paneer',
      region: 'Aether Kitchen',
      price: 349,
      hasSpiceLevel: false,
      hasSweetnessLevel: false,
      isAvailable: true,
      isActive: true,
    },
    {
      id: 'string-cat-dish-2',
      name: 'Wild Mushroom Kulcha',
      category: 'main-course',
      region: 'Aether Kitchen',
      price: 229,
      hasSpiceLevel: false,
      hasSweetnessLevel: false,
      isAvailable: true,
      isActive: true,
    },
  ],
  whatsappNumber: '+91 98765 43210',
  activeTableNumber: null,
  setActiveTableNumber: vi.fn(),
  clearActiveTable: vi.fn(),
  categories: [
    {
      id: 'main-course',
      name: 'Main Course',
      hindiName: 'मुख्य भोजन',
      description: 'Mains',
      subcategories: [],
      isAvailable: true,
    },
  ],
  websiteConfig: {
    restaurantName: 'Test Bistro',
    currencyCode: 'INR',
    currencySymbol: '₹',
  },
  isCurrentTenantSuspended: false,
  activeTenant: {
    id: 'test-bistro',
    slug: 'test-bistro',
    name: 'Test Bistro',
    status: 'active',
    featureEntitlements: {},
  },
  tenants: [],
  switchTenant: vi.fn(),
  isFullMenuPaused: false,
  pauseReason: '',
  selectedDietaryPreferences: [],
  toggleDietaryPreference: vi.fn(),
  clearDietaryPreferences: vi.fn(),
  isDishDietaryCompliant: () => true,
  isTableBlockedForOrders: () => ({ blocked: false }),
  cmsAnnouncements: [],
  menuBannerUrl: null,
};

vi.mock('../context/MenuContext', () => ({
  useMenu: () => mockMenuValue,
  useOptionalMenu: () => mockMenuValue,
}));

describe('Menu resilience against partial dish records', () => {
  it('renders cleanly and filters categories without TypeError when dishes lack category arrays', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(
        <MemoryRouter initialEntries={['/menu']}>
          <ToastProvider>
            <Menu />
          </ToastProvider>
        </MemoryRouter>
      );

      const gridSection = await waitFor(
        () => {
          const el = document.getElementById('menu-grid-section');
          expect(el).toBeInTheDocument();
          return el!;
        },
        { timeout: 3000 }
      );

      expect(errorSpy.mock.calls).toEqual([]);
      expect(document.getElementById('dish-card-partial-dish-1')).toBeInTheDocument();
      expect(document.getElementById('dish-card-string-cat-dish-2')).toBeInTheDocument();
      expect(gridSection.textContent).toContain('Truffle Malai Paneer');

      // Switch to Main Course category — must filter cleanly with no undefined.some crash
      const mainCourseBtn = screen.getByRole('button', { name: /Main Course/i });
      fireEvent.click(mainCourseBtn);

      await waitFor(() => {
        expect(document.getElementById('dish-card-string-cat-dish-2')).toBeInTheDocument();
        expect(gridSection.textContent).not.toContain('Truffle Malai Paneer');
      });
      expect(errorSpy.mock.calls).toEqual([]);
    } finally {
      errorSpy.mockRestore();
    }
  });
});
