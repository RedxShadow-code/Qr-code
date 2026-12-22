import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { Dish, MenuCategoryMeta } from '../data/menuData';
import {
  applyStandardRestaurantDaypartPreset,
  createDefaultMenuSchedule,
  evaluateCategoryVisibility,
  evaluateDishVisibility,
  getActiveScheduleDayparts,
  isMinutesWithinTimeWindow,
  parseTimeToMinutes,
  summarizeMenuScheduleImpact
} from '../utils/menuScheduling';
import { saveCachedMenuSchedule } from '../services/menuScheduleService';
import { MenuSchedulingWidget } from '../components/manager/MenuSchedulingWidget';
import { Menu } from '../pages/Menu';

vi.mock('../services/firebaseSyncService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/firebaseSyncService')>();
  return {
    ...actual,
    subscribeToMenuSchedule: vi.fn(() => () => {}),
    upsertMenuScheduleInFirestore: vi.fn(async (_tenantId: string, config: any) => config)
  };
});

const TEST_CATEGORIES: MenuCategoryMeta[] = [
  {
    id: 'breakfast',
    name: 'Morning Breakfast & Tiffins',
    subcategories: ['Tiffins & Crepes']
  },
  {
    id: 'main-course',
    name: 'Main Course & Royal Thalis',
    subcategories: ['Royal Thali & Platters']
  },
  {
    id: 'sweets',
    name: 'Artisan Sweets & Desserts',
    subcategories: ['Traditional Rabdi Sweets']
  }
];

const TEST_DISHES: Dish[] = [
  {
    id: 'masala-dosa',
    name: 'Crispy Masala Dosa',
    region: 'Karnataka',
    category: ['breakfast'],
    subcategory: 'Tiffins & Crepes',
    tags: ['no-onion-garlic', 'gluten-free'],
    description: 'Golden fermented rice crepe',
    price: 150,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false
  },
  {
    id: 'royal-thali',
    name: 'Shahi Rajbhog Thali',
    region: 'Rajasthan',
    category: ['main-course'],
    subcategory: 'Royal Thali & Platters',
    tags: ['no-onion-garlic'],
    description: 'Signature lunch and dinner thali',
    price: 380,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: true,
    hasSweetnessLevel: false
  },
  {
    id: 'midnight-rabdi',
    name: 'Kesar Claypot Rabdi',
    region: 'Uttar Pradesh',
    category: ['sweets'],
    subcategory: 'Traditional Rabdi Sweets',
    tags: ['no-onion-garlic'],
    description: 'Slow-reduced saffron dessert',
    price: 180,
    isAvailable: true,
    isActive: true,
    components: [],
    hasSpiceLevel: false,
    hasSweetnessLevel: true
  }
];

vi.mock('../context/MenuContext', () => ({
  useOptionalMenu: () => null,
  useMenu: () => ({
    dishes: TEST_DISHES,
    whatsappNumber: '919876543210',
    activeTableNumber: null,
    setActiveTableNumber: vi.fn(),
    clearActiveTable: vi.fn(),
    categories: TEST_CATEGORIES,
    websiteConfig: { showDietaryFilterToggles: false },
    isCurrentTenantSuspended: false,
    activeTenant: {
      id: 'tenant-sched-test',
      slug: 'tenant-sched-test',
      name: 'Vedic Kitchens Test',
      status: 'active',
      featureEntitlements: { dietaryFilters: false, regionalMap: false, customizeThali: false }
    },
    tenants: [],
    switchTenant: vi.fn(),
    isFullMenuPaused: false,
    pauseReason: '',
    selectedDietaryPreferences: [],
    toggleDietaryPreference: vi.fn(),
    clearDietaryPreferences: vi.fn(),
    isDishDietaryCompliant: () => true,
    isTableBlockedForOrders: () => ({ blocked: false })
  })
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cartCount: 0,
    cartTotal: 0,
    orderNotes: '',
    isCartOpen: false,
    setIsCartOpen: vi.fn(),
    addToCart: vi.fn(),
    items: []
  })
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: vi.fn(),
    t: (key: string) => key
  })
}));

describe('Menu Scheduling Logic & Time-of-Day Evaluators', () => {
  it('parses HH:MM strings and checks standard & overnight windows accurately', () => {
    expect(parseTimeToMinutes('06:30')).toBe(390);
    expect(parseTimeToMinutes('23:45')).toBe(1425);
    expect(parseTimeToMinutes('invalid')).toBeNull();

    // Standard daytime window
    expect(isMinutesWithinTimeWindow(9 * 60, '06:30', '11:30')).toBe(true);
    expect(isMinutesWithinTimeWindow(12 * 60, '06:30', '11:30')).toBe(false);

    // Overnight late-night window (22:00 - 02:00)
    expect(isMinutesWithinTimeWindow(23 * 60, '22:00', '02:00')).toBe(true);
    expect(isMinutesWithinTimeWindow(1 * 60, '22:00', '02:00')).toBe(true);
    expect(isMinutesWithinTimeWindow(14 * 60, '22:00', '02:00')).toBe(false);
  });

  it('determines active meal dayparts for breakfast, lunch, and dinner hours', () => {
    const config = createDefaultMenuSchedule('tenant-sched-test');

    const breakfastTime = new Date(2026, 6, 10, 8, 30, 0);
    const lunchTime = new Date(2026, 6, 10, 13, 15, 0);
    const dinnerTime = new Date(2026, 6, 10, 20, 45, 0);
    const offPeakTime = new Date(2026, 6, 10, 17, 0, 0);

    expect(getActiveScheduleDayparts(config, breakfastTime)).toEqual(['breakfast']);
    expect(getActiveScheduleDayparts(config, lunchTime)).toEqual(['lunch']);
    expect(getActiveScheduleDayparts(config, dinnerTime)).toEqual(['dinner']);
    expect(getActiveScheduleDayparts(config, offPeakTime)).toEqual([]);
  });

  it('enforces category and dish visibility rules based on time of day', () => {
    const base = createDefaultMenuSchedule('tenant-sched-test');
    const configured = applyStandardRestaurantDaypartPreset(base, TEST_CATEGORIES, TEST_DISHES);

    // Restrict dessert dish specifically to Dinner only
    configured.dishRules['midnight-rabdi'] = {
      allowedDayparts: ['dinner'],
      autoHideOutsideWindow: true
    };

    const breakfastTime = new Date(2026, 6, 10, 8, 30, 0);
    const lunchTime = new Date(2026, 6, 10, 13, 0, 0);
    const dinnerTime = new Date(2026, 6, 10, 20, 30, 0);

    // Breakfast: Dosa visible, Thali & Rabdi hidden
    expect(evaluateCategoryVisibility('breakfast', configured, breakfastTime).visible).toBe(true);
    expect(evaluateCategoryVisibility('main-course', configured, breakfastTime).visible).toBe(false);
    expect(evaluateDishVisibility(TEST_DISHES[0], configured, breakfastTime).visible).toBe(true);
    expect(evaluateDishVisibility(TEST_DISHES[1], configured, breakfastTime).visible).toBe(false);
    expect(evaluateDishVisibility(TEST_DISHES[2], configured, breakfastTime).visible).toBe(false);

    // Lunch: Thali visible, Dosa & Rabdi hidden
    expect(evaluateDishVisibility(TEST_DISHES[0], configured, lunchTime).visible).toBe(false);
    expect(evaluateDishVisibility(TEST_DISHES[1], configured, lunchTime).visible).toBe(true);
    expect(evaluateDishVisibility(TEST_DISHES[2], configured, lunchTime).visible).toBe(false);

    // Dinner: Thali & Rabdi visible, Dosa hidden
    expect(evaluateDishVisibility(TEST_DISHES[0], configured, dinnerTime).visible).toBe(false);
    expect(evaluateDishVisibility(TEST_DISHES[1], configured, dinnerTime).visible).toBe(true);
    expect(evaluateDishVisibility(TEST_DISHES[2], configured, dinnerTime).visible).toBe(true);

    // Pausing auto-schedule exposes everything
    const paused = { ...configured, autoScheduleEnabled: false };
    expect(evaluateDishVisibility(TEST_DISHES[0], paused, dinnerTime).visible).toBe(true);
    expect(evaluateDishVisibility(TEST_DISHES[2], paused, breakfastTime).visible).toBe(true);

    const summaryDinner = summarizeMenuScheduleImpact(configured, TEST_CATEGORIES, TEST_DISHES, dinnerTime);
    expect(summaryDinner.visibleDishCount).toBe(2);
    expect(summaryDinner.hiddenDishCount).toBe(1);
  });
});

describe('MenuSchedulingWidget (Manager Panel UI)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('allows managers to assign Breakfast/Lunch/Dinner rules to categories and individual dishes and simulate times', () => {
    const onConfigChange = vi.fn();

    render(
      <MenuSchedulingWidget
        tenantId="tenant-widget-1"
        categories={TEST_CATEGORIES}
        dishes={TEST_DISHES}
        onConfigChange={onConfigChange}
      />
    );

    expect(screen.getByTestId('menu-scheduling-widget')).toBeInTheDocument();
    expect(screen.getByTestId('meal-window-card-breakfast')).toBeInTheDocument();
    expect(screen.getByTestId('meal-window-card-lunch')).toBeInTheDocument();
    expect(screen.getByTestId('meal-window-card-dinner')).toBeInTheDocument();

    // Schedule 'breakfast' category to Breakfast only
    fireEvent.click(screen.getByTestId('cat-breakfast-daypart-breakfast'));

    // Simulate Dinner -> Breakfast category row should show Hidden
    fireEvent.click(screen.getByTestId('preview-slot-dinner'));
    const breakfastRowAtDinner = screen.getByTestId('category-schedule-row-breakfast');
    expect(within(breakfastRowAtDinner).getByText('Hidden')).toBeInTheDocument();

    // Simulate Breakfast -> Breakfast category row should show Visible
    fireEvent.click(screen.getByTestId('preview-slot-breakfast'));
    expect(within(screen.getByTestId('category-schedule-row-breakfast')).getByText('Visible')).toBeInTheDocument();

    // Switch to Individual Dishes tab and set Shahi Rajbhog Thali to Dinner only
    fireEvent.click(screen.getByTestId('schedule-tab-dishes'));
    fireEvent.click(screen.getByTestId('dish-royal-thali-daypart-dinner'));

    // At Breakfast simulation, Shahi Rajbhog Thali is Hidden; at Dinner simulation, Visible
    const thaliAtBreakfast = screen.getByTestId('dish-schedule-row-royal-thali');
    expect(within(thaliAtBreakfast).getByText('Hidden')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('preview-slot-dinner'));
    const thaliAtDinner = screen.getByTestId('dish-schedule-row-royal-thali');
    expect(within(thaliAtDinner).getByText('Visible')).toBeInTheDocument();

    // Verify localStorage persistence updated
    const savedRaw = localStorage.getItem('shk_menu_schedule_v1_tenant-widget-1');
    expect(savedRaw).toBeTruthy();
    const saved = JSON.parse(savedRaw!);
    expect(saved.categoryRules.breakfast.allowedDayparts).toEqual(['breakfast']);
    expect(saved.dishRules['royal-thali'].allowedDayparts).toEqual(['dinner']);
  });
});

describe('Menu Page Automatic Time-of-Day Enforcement', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    // Fix simulated clock to Dinner time (20:30 local)
    vi.setSystemTime(new Date(2026, 6, 10, 20, 30, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('hides breakfast-only categories and dishes during dinner hours and allows breakfast/all-day preview', async () => {
    const base = createDefaultMenuSchedule('tenant-sched-test', new Date(2026, 6, 10, 20, 30, 0));
    const configured = applyStandardRestaurantDaypartPreset(base, TEST_CATEGORIES, TEST_DISHES);
    saveCachedMenuSchedule('tenant-sched-test', configured);

    render(
      <MemoryRouter>
        <Menu />
      </MemoryRouter>
    );

    // At 20:30 Dinner, Shahi Rajbhog Thali (lunch & dinner) and Rabdi (all day) are visible; Crispy Masala Dosa (breakfast) is auto-hidden
    expect(await screen.findByText('Shahi Rajbhog Thali')).toBeInTheDocument();
    expect(screen.getByText('Kesar Claypot Rabdi')).toBeInTheDocument();
    expect(screen.queryByText('Crispy Masala Dosa')).not.toBeInTheDocument();

    // Clicking Breakfast filter shows Crispy Masala Dosa and hides Lunch/Dinner-only Thali
    fireEvent.click(screen.getByTestId('menu-shift-breakfast-btn'));
    expect(await screen.findByText('Crispy Masala Dosa')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Shahi Rajbhog Thali')).not.toBeInTheDocument();
    });

    // Clicking All Day shows everything
    fireEvent.click(screen.getByTestId('menu-shift-all-btn'));
    expect(await screen.findByText('Crispy Masala Dosa')).toBeInTheDocument();
    expect(await screen.findByText('Shahi Rajbhog Thali')).toBeInTheDocument();
    expect(await screen.findByText('Kesar Claypot Rabdi')).toBeInTheDocument();
  });
});
