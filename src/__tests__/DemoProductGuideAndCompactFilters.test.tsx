import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Dish } from '../data/menuData';
import { isDishCompliant, DietaryPreference } from '../types/dietary';
import { Menu } from '../pages/Menu';
import { DemoSandbox } from '../pages/DemoSandbox';
import { DemoTopNavBar } from '../components/demo/DemoTopNavBar';
import { CartProvider } from '../context/CartContext';
import { clearDemoOrders } from '../utils/demoOrderSession';

const SAMPLE_DISHES: Dish[] = [
  {
    id: 'thali-1',
    name: 'Royal Dal Baati Churma',
    region: 'Rajasthan',
    category: ['main-course'],
    subcategory: 'Royal Thali & Platters',
    tags: ['sattvic', 'jain'],
    description: 'Slow-cooked lentils with baked wheat dumplings',
    price: 220,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
  },
  {
    id: 'crepe-1',
    name: 'Sprouted Moong Pesarattu',
    region: 'Andhra Pradesh',
    category: ['breakfast'],
    subcategory: 'Tiffins & Crepes',
    tags: ['vegan', 'gluten-free', 'sattvic'],
    description: 'Clean moong crepe with coconut chutney',
    price: 140,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
  },
];

const MIXED_OUTLET_DISHES: Dish[] = [
  {
    id: 'biryani-nv',
    name: 'Chicken Hyderabadi Dum Biryani',
    region: 'Telangana',
    category: ['biryani'],
    subcategory: 'Dum Biryanis',
    tags: ['non-veg', 'gluten-free'],
    description: 'Long-grain basmati slow cooked with saffron chicken',
    price: 380,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
  },
  {
    id: 'paneer-v',
    name: 'Angaara Tandoori Paneer Tikka',
    region: 'Punjab',
    category: ['kebabs'],
    subcategory: 'Charcoal Kebabs',
    tags: ['veg', 'gluten-free'],
    description: 'Charcoal smoked cottage cheese skewers',
    price: 290,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
  },
];

let sharedPrefs: DietaryPreference[] = [];
let mockTenantOverride: any = null;
let mockDishesOverride: Dish[] | null = null;
let mockCategoriesOverride: any[] | null = null;
let mockWebsiteConfigOverride: any = null;

vi.mock('../context/MenuContext', () => ({
  defaultCustomBoxConfig: {
    minDishes: 3,
    maxDishes: 5,
    items: [
      {
        id: 'box-rice',
        name: 'Jeera Basmati Rice',
        category: 'grain',
        desc: 'Steamed aged basmati rice with cumin',
        color: '#C8650A',
      },
      {
        id: 'box-dal',
        name: 'Slow-Simmered Dal',
        category: 'dal',
        desc: 'Spiced signature lentil',
        color: '#2F5233',
      },
      {
        id: 'box-curry',
        name: 'Paneer Tikka Masala',
        category: 'curry',
        desc: 'Charcoal paneer in spiced tomato gravy',
        color: '#8B4513',
      },
    ],
  },
  useOptionalMenu: () => null,
  useMenu: () => ({
    dishes: mockDishesOverride || SAMPLE_DISHES,
    whatsappNumber: '919876543210',
    activeTableNumber: '04',
    setActiveTableNumber: vi.fn(),
    clearActiveTable: vi.fn(),
    activeFloor: 'Main Hall',
    setActiveFloor: vi.fn(),
    restaurantName: mockTenantOverride?.name || 'Sri Harivansh Kitchens',
    restaurantTagline: mockTenantOverride?.tagline || 'Pure Sattvic Dining',
    logoUrl: '/logo.png',
    categories: mockCategoriesOverride || [
      { id: 'main-course', name: 'Main Course', subcategories: ['Royal Thali & Platters'] },
      { id: 'breakfast', name: 'Breakfast', subcategories: ['Tiffins & Crepes'] },
    ],
    websiteConfig: mockWebsiteConfigOverride || { showDietaryFilterToggles: true },
    isCurrentTenantSuspended: false,
    activeTenant: mockTenantOverride || {
      id: 'sri-harivansh',
      slug: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      status: 'active',
      featureEntitlements: {
        serviceBell: true,
        dietaryFilters: true,
        regionalMap: true,
        customizeThali: true,
      },
    },
    tenants: [
      {
        id: 'sri-harivansh',
        slug: 'sri-harivansh',
        name: 'Sri Harivansh Kitchens',
        status: 'active',
        websiteConfig: { dietaryModel: 'pure-sattvic' },
      },
      {
        id: 'royal-biryani',
        slug: 'royal-biryani',
        name: 'The Royal Biryani House',
        status: 'active',
        websiteConfig: { dietaryModel: 'non-veg' },
      },
    ],
    switchTenant: vi.fn(),
    startOrderTracking: vi.fn(() => 'ORD-DEMO-101'),
    customBoxConfig: {
      minDishes: 3,
      maxDishes: 5,
      items: [
        {
          id: 'box-rice',
          name: 'Jeera Basmati Rice',
          category: 'grain',
          desc: 'Steamed aged basmati rice with cumin',
          color: '#C8650A',
        },
        {
          id: 'box-dal',
          name: 'Slow-Simmered Dal',
          category: 'dal',
          desc: 'Spiced signature lentil',
          color: '#2F5233',
        },
        {
          id: 'box-curry',
          name: 'Paneer Tikka Masala',
          category: 'curry',
          desc: 'Charcoal paneer in spiced tomato gravy',
          color: '#8B4513',
        },
      ],
    },
    isFullMenuPaused: false,
    pauseReason: '',
    selectedDietaryPreferences: sharedPrefs,
    toggleDietaryPreference: vi.fn(),
    clearDietaryPreferences: vi.fn(),
    isDishDietaryCompliant: (dish: Dish) => isDishCompliant(dish, sharedPrefs),
    isTableBlockedForOrders: () => ({ blocked: false }),
  }),
}));

vi.mock('../context/CartContext', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../context/CartContext')>();
  return {
    ...actual,
    useCart: () => ({
      cartCount: 0,
      cartTotal: 0,
      cartItems: [],
      orderNotes: '',
      isCartOpen: false,
      setIsCartOpen: vi.fn(),
      addToCart: vi.fn(),
      clearCart: vi.fn(),
    }),
  };
});

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: vi.fn(),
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
vi.mock('../components/offline/OfflineBanner', () => ({ OfflineBanner: () => null }));
vi.mock('../components/OfflineBanner', () => ({ OfflineBanner: () => null }));
vi.mock('../components/menu/PostMealFeedbackWidget', () => ({ PostMealFeedbackWidget: () => null }));
vi.mock('../components/menu/RegionalIndiaMapOverlay', () => ({ RegionalIndiaMapOverlay: () => null }));

describe('Full Website Demo Sandbox, Filter Accuracy, Tenant Isolation & Live Order KOT Simulator', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    sharedPrefs = [];
    mockTenantOverride = null;
    mockDishesOverride = null;
    mockCategoriesOverride = null;
    mockWebsiteConfigOverride = null;
    clearDemoOrders();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 1024,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    });
  });

  it('omits DemoProductGuide tour, diner Theme Palette button, and diner currency switcher on Menu', async () => {
    render(
      <MemoryRouter initialEntries={['/demo?view=menu']}>
        <Menu isDemoMode={true} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Royal Dal Baati Churma')).toBeInTheDocument();
    });

    expect(screen.queryByTestId('demo-product-guide')).not.toBeInTheDocument();
    expect(document.getElementById('open-theme-palette-btn')).toBeNull();
    expect(screen.queryByTestId('menu-currency-USD')).not.toBeInTheDocument();
  });

  it('combines both dietary bars, schedule, and regional filter inside one unified container', async () => {
    render(
      <MemoryRouter initialEntries={['/demo?view=menu']}>
        <Menu isDemoMode={true} />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Royal Dal Baati Churma')).toBeInTheDocument();
    });

    const unifiedBar = document.getElementById('unified-menu-controls-bar');
    expect(unifiedBar).not.toBeNull();

    expect(within(unifiedBar!).getByRole('region', { name: /Visual dietary label filters/i })).toBeInTheDocument();
    expect(unifiedBar!.querySelector('#regional-journey-filter')).not.toBeNull();

    expect(document.getElementById('voice-order-btn')).toBeNull();
    expect(screen.queryByText(/^Voice Order$/)).not.toBeInTheDocument();

    const collapseBtn = screen.getByTestId('toggle-menu-filters-btn');
    fireEvent.click(collapseBtn);
    expect(unifiedBar!.querySelector('#regional-journey-filter')).toBeNull();

    fireEvent.click(collapseBtn);
    expect(unifiedBar!.querySelector('#regional-journey-filter')).not.toBeNull();
  });

  it('renders DemoTopNavBar with full website navigation tabs (Welcome, Home, Menu, Lunch Box, Reserve, Order Sim) and warm palette', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/demo']}>
        <DemoTopNavBar />
      </MemoryRouter>
    );

    expect(screen.getByTestId('demo-step-welcome-btn')).toBeInTheDocument();
    expect(screen.getByTestId('demo-step-home-btn')).toBeInTheDocument();
    expect(screen.getByTestId('demo-step-menu-btn')).toBeInTheDocument();
    expect(screen.getByTestId('demo-step-lunchbox-btn')).toBeInTheDocument();
    expect(screen.getByTestId('demo-step-reserve-btn')).toBeInTheDocument();
    expect(screen.getByTestId('demo-step-order-btn')).toBeInTheDocument();

    const switcher = screen.getByTestId('demo-outlet-switcher');
    expect(switcher).toBeInTheDocument();
    expect(switcher.className).not.toContain('hidden');
    expect(switcher.textContent).toContain('Non-Veg & Veg');

    const html = container.innerHTML;
    expect(html).not.toContain('#3D6147');
    expect(html).not.toContain('#EDF2EC');
    expect(html).not.toContain('#2D4E37');
  });

  it('hides zero-count Vegan, Sattvic, and Jain dietary filters on non-veg menus and keeps Sattvic/Ekadashi content isolated', async () => {
    mockTenantOverride = {
      id: 'royal-biryani',
      slug: 'royal-biryani',
      name: 'The Royal Biryani House',
      tagline: 'Wood-Fired Hyderabadi & Awadhi Dum Biryani',
      status: 'active',
      featureEntitlements: {
        serviceBell: true,
        dietaryFilters: true,
        regionalMap: true,
        customizeThali: false,
      },
    };
    mockDishesOverride = MIXED_OUTLET_DISHES;
    mockCategoriesOverride = [
      { id: 'biryani', name: 'Royal Dum Biryani', subcategories: ['Dum Biryanis'] },
      { id: 'kebabs', name: 'Charcoal Kebabs', subcategories: ['Charcoal Kebabs'] },
    ];
    mockWebsiteConfigOverride = {
      showDietaryFilterToggles: true,
      dietaryModel: 'non-veg',
      dietaryBadgeLabel: 'Halal & Pure Veg Kitchens',
      restaurantType: 'Heritage Mughlai & Biryani',
      cuisineTypes: ['Hyderabadi', 'Awadhi', 'Mughlai'],
    };

    render(
      <MemoryRouter initialEntries={['/demo?table=04']}>
        <Routes>
          <Route
            path="/demo"
            element={
              <CartProvider>
                <DemoTopNavBar />
                <DemoSandbox />
              </CartProvider>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    // Step 1: Guest Welcome Landing shows non-Sattvic outlet accurately without demo walkthrough banner
    expect(await screen.findByTestId('welcome-restaurant-name')).toHaveTextContent('The Royal Biryani House');
    expect(screen.getByText('Heritage Mughlai & Biryani')).toBeInTheDocument();
    expect(screen.queryByTestId('welcome-demo-walkthrough-banner')).not.toBeInTheDocument();

    // Navigate to Menu
    fireEvent.click(screen.getByRole('button', { name: /Explore Digital Menu/i }));

    await waitFor(() => {
      expect(screen.getByTestId('menu-restaurant-heading')).toHaveTextContent('The Royal Biryani House');
    });

    // Zero-count filters (Vegan, Pure Sattvic, Jain Friendly) are NOT shown because Royal Biryani has 0 matching dishes
    expect(screen.queryByRole('button', { name: /^Vegan/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pure Sattvic/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Jain Friendly/i })).not.toBeInTheDocument();

    // Veg & Non-Veg toggles + Gluten-Free (which has count 2) ARE shown and filter accurately
    const vegBtn = screen.getByTestId('dietary-foodtype-veg-btn');
    const nonVegBtn = screen.getByTestId('dietary-foodtype-nonveg-btn');
    expect(screen.getAllByRole('button', { name: /Gluten-Free/i }).length).toBeGreaterThan(0);

    fireEvent.click(nonVegBtn);
    expect(screen.getByText('Chicken Hyderabadi Dum Biryani')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Angaara Tandoori Paneer Tikka')).not.toBeInTheDocument();
    });

    fireEvent.click(vegBtn);
    await waitFor(() => {
      expect(screen.queryByText('Chicken Hyderabadi Dum Biryani')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Angaara Tandoori Paneer Tikka')).toBeInTheDocument();

    // Navigate to Lunch Box inside /demo -> renders multi-tenant corporate boxes without Hyderabad/Sattvic audit
    fireEvent.click(screen.getByTestId('demo-step-lunchbox-btn'));
    expect(await screen.findByTestId('office-box-hero-heading')).toHaveTextContent(
      'Fresh Corporate Boxes from The Royal Biryani House'
    );
    expect(screen.queryByText(/Sacred Sattvic Boxes/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Hyderabad Area/i)).not.toBeInTheDocument();
  });

  it('defaults menu filters to collapsed on mobile phone viewports (< 768px)', async () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });

    render(
      <MemoryRouter initialEntries={['/demo?view=menu']}>
        <Menu isDemoMode={true} />
      </MemoryRouter>
    );

    const filtersToggle = await screen.findByTestId('toggle-menu-filters-btn');
    expect(filtersToggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.getElementById('regional-journey-filter')).toBeNull();

    // Tapping expand opens filters cleanly on mobile
    fireEvent.click(filtersToggle);
    expect(filtersToggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('regional-journey-filter')).not.toBeNull();
  });

  it('simulates full checkout to Kitchen KOT and updates Guest Live Order Tracker stages in /demo?view=order', async () => {
    render(
      <MemoryRouter initialEntries={['/demo?view=order&table=04']}>
        <Routes>
          <Route
            path="/demo"
            element={
              <CartProvider>
                <DemoTopNavBar />
                <DemoSandbox />
              </CartProvider>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByTestId('demo-order-simulator')).toBeInTheDocument();

    // Empty state offers instant sample kitchen ticket generator
    fireEvent.click(screen.getByTestId('demo-sim-empty-seed-btn'));

    expect(await screen.findByTestId('demo-guest-tracker-card')).toBeInTheDocument();
    expect(screen.getByTestId('demo-kds-ticket-card')).toBeInTheDocument();
    expect(screen.getByTestId('demo-order-status-label')).toHaveTextContent('Received');

    // Kitchen clicks Advance Stage -> Received -> Preparing -> Ready -> Served
    const advanceBtn = screen.getByTestId('demo-kds-advance-btn');
    fireEvent.click(advanceBtn);
    expect(screen.getByTestId('demo-order-status-label')).toHaveTextContent('Preparing');

    fireEvent.click(screen.getByTestId('demo-kds-advance-btn'));
    expect(screen.getByTestId('demo-order-status-label')).toHaveTextContent('Ready');

    fireEvent.click(screen.getByTestId('demo-kds-advance-btn'));
    expect(screen.getByTestId('demo-order-status-label')).toHaveTextContent('Served');
  });
});
