import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  convertCurrencyAmount,
  convertSaasPlanPrice,
  formatCurrencyAmount,
  formatSaasMoneyAmount,
} from '../utils/currency';
import {
  resetCurrencyStore,
  setBaseMenuCurrency,
  setDisplayMenuCurrency,
  formatMenuMoney,
} from '../utils/currencyStore';
import { SuperAdminTab } from '../components/admin/SuperAdminTab';
import { ProductLanding } from '../pages/ProductLanding';
import { StepPlanSelection } from '../components/registration/StepPlanSelection';
import { DishCard } from '../components/DishCard';
import { CartDrawer } from '../components/CartDrawer';
import { CartProvider, useCart } from '../context/CartContext';
import { LanguageProvider } from '../context/LanguageContext';
import type { TenantAccount } from '../data/tenantPresets';
import { defaultWebsiteConfig } from '../data/websiteConfigDefaults';
import type { Dish } from '../data/menuData';

const createTenantSpy = vi.fn();
const switchTenantSpy = vi.fn();
const logAuditSpy = vi.fn();
const provisionTenantDbSpy = vi.fn();

const EXISTING_TENANTS: TenantAccount[] = [
  {
    id: 'sri-harivansh',
    slug: 'sri-harivansh',
    name: 'Sri Harivansh Kitchens',
    tagline: 'Pure Sattvic Dining',
    status: 'active',
    plan: 'pro',
    tableCount: 16,
    ownerEmail: 'owner@sriharivansh.in',
    ownerName: 'Acharya Sharma',
    phone: '+91 98765 00001',
    whatsappNumber: '+91 98765 00001',
    qrScansCount: 120,
    menuViewsCount: 540,
    lastActive: '2026-12-01T00:00:00.000Z',
    websiteConfig: defaultWebsiteConfig,
    isOwnerVerified: true,
    createdAt: '2026-01-10T00:00:00.000Z',
    categories: [],
    dishes: [],
  },
];

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'root-admin-1',
      name: 'Gungun Gupta',
      email: 'officialgungungupta13@gmail.com',
      role: 'super-admin',
      isSuperAdmin: true,
      isVerified: true,
    },
  }),
}));

const mockMenuValue = {
  tenants: EXISTING_TENANTS,
  activeTenant: EXISTING_TENANTS[0],
  activeTenantId: 'sri-harivansh',
  switchTenant: switchTenantSpy,
  createTenant: createTenantSpy,
  suspendTenant: vi.fn(),
  reactivateTenant: vi.fn(),
  deleteTenant: vi.fn(),
  updateTenant: vi.fn(),
  updateTenantFeatureEntitlements: vi.fn(),
  auditLogs: [],
  logAuditEvent: logAuditSpy,
  isFirestoreConnected: true,
  triggerManualFirestoreSync: vi.fn().mockResolvedValue(undefined),
  dishes: [],
  categories: [],
  isCameraAndQrLocked: true,
  setCameraAndQrLock: vi.fn(),
  orderStatus: 'none',
  setOrderStatus: vi.fn(),
  activeOrderId: null,
  startOrderTracking: vi.fn(() => 'ORD-CURR-101'),
  clearOrderTracking: vi.fn(),
  whatsappNumber: '919876543210',
  addDispatchOrder: vi.fn(),
  activeTableNumber: '04',
  selectedDietaryPreferences: [],
};

vi.mock('../context/MenuContext', () => ({
  useMenu: () => mockMenuValue,
  useOptionalMenu: () => mockMenuValue,
}));

vi.mock('../services/firebaseSyncService', () => ({
  provisionTenantDatabaseInFirestore: (...args: unknown[]) => provisionTenantDbSpy(...args),
}));

vi.mock('../components/superadmin/PlatformFlowchartsView', () => ({ PlatformFlowchartsView: () => null }));
vi.mock('../components/superadmin/TestCredentialsManagerView', () => ({ TestCredentialsManagerView: () => null }));
vi.mock('../components/superadmin/ZeroDaySecurityAuditPanel', () => ({ ZeroDaySecurityAuditPanel: () => null }));
vi.mock('../components/admin/SuperAdminDesignStudio', () => ({ SuperAdminDesignStudio: () => null }));
vi.mock('../components/admin/DynamicTableQrRenderer', () => ({ DynamicTableQrRenderer: () => null }));
vi.mock('../components/admin/super-admin/SuperAdminDesignDocsView', () => ({ SuperAdminDesignDocsView: () => null }));
vi.mock('../components/pwa/ServiceWorkerHealthCheck', () => ({ ServiceWorkerHealthCheck: () => null }));
vi.mock('../components/common/WelcomeRegionalSection', () => ({
  WelcomeRegionalSection: () => <div data-testid="welcome-showcase-stub" />,
}));

const SAMPLE_DISH: Dish = {
  id: 'dish-shahi-paneer',
  name: 'Royal Shahi Paneer',
  category: ['main-course'],
  region: 'North India',
  price: 310,
  description: 'Creamy saffron cottage cheese curry.',
  image: '/images/shahi-paneer.jpg',
  isSignature: true,
  isAvailable: true,
  hasSpiceLevel: true,
  hasSweetnessLevel: false,
  spiceLevel: 'Mild',
  components: [],
  tags: ['no-onion-garlic', 'jain-friendly'],
};

const SeededCartHarness: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToCart, cartItems } = useCart();

  React.useEffect(() => {
    if (cartItems.length === 0) {
      addToCart({
        dishId: 'dish-paneer-checkout',
        name: 'Royal Shahi Paneer',
        region: 'North India',
        basePrice: 500,
        quantity: 2,
        spiceLevel: 'Mild',
        components: [],
        specialRequest: '',
      });
    }
  }, [addToCart, cartItems.length]);

  return <>{children}</>;
};

describe('Super-Admin Onboarding Wizard & Dynamic Multi-Currency Switcher', () => {
  beforeEach(() => {
    localStorage.clear();
    resetCurrencyStore();
    createTenantSpy.mockReset();
    switchTenantSpy.mockReset();
    logAuditSpy.mockReset();
    provisionTenantDbSpy.mockReset();
    vi.restoreAllMocks();
  });

  it('converts and formats INR, USD, EUR, GBP, IRR, and IRT accurately without distorting native international base tenants', () => {
    expect(convertCurrencyAmount(1000, 'INR', 'USD')).toBe(12);
    expect(convertCurrencyAmount(1000, 'INR', 'EUR')).toBe(11);
    expect(convertCurrencyAmount(1000, 'INR', 'GBP')).toBe(9.5);
    expect(convertCurrencyAmount(1000, 'INR', 'IRR')).toBe(500000);
    expect(convertCurrencyAmount(1000, 'INR', 'IRT')).toBe(50000);
    expect(convertCurrencyAmount(15.5, 'GBP', 'GBP')).toBe(15.5);

    expect(convertSaasPlanPrice(1499, 'INR')).toBe(1499);
    expect(convertSaasPlanPrice(1499, 'USD')).toBe(18);
    expect(formatCurrencyAmount(310, 'USD', { fromCode: 'INR' })).toBe('$3.72');
    expect(formatCurrencyAmount(310, 'IRT', { fromCode: 'INR' })).toBe('15,500 Toman');
    expect(formatSaasMoneyAmount(1499, 'EUR')).toBe('€16');

    setBaseMenuCurrency('GBP');
    expect(formatMenuMoney(15.5)).toBe('£15.50');

    setBaseMenuCurrency('IRT');
    expect(formatMenuMoney(450000)).toBe('450,000 Toman');

    setDisplayMenuCurrency('USD');
    expect(formatMenuMoney(450000)).toMatch(/^\$/);
  });

  it('provisions a new international restaurant tenant, slug, custom categories, and database via the Super-Admin Onboarding Wizard', async () => {
    createTenantSpy.mockImplementation((input) => ({
      ...input,
      subdomain: `${input.slug}.foodiebite.in`,
      qrScansCount: 0,
      menuViewsCount: 0,
      lastActive: '2026-12-12T00:00:00.000Z',
      createdAt: '2026-12-12T00:00:00.000Z',
    }));

    provisionTenantDbSpy.mockResolvedValue({
      syncedToCloud: true,
      tenantDocPath: 'tenants/kyoto-ramen',
      categoriesWritten: 5,
      dishesWritten: 8,
      scheduleInitialized: true,
    });

    render(
      <MemoryRouter>
        <SuperAdminTab />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Onboard Restaurant/i }));
    expect(await screen.findByTestId('superadmin-onboarding-wizard')).toBeInTheDocument();

    // Duplicate slug validation check
    fireEvent.change(screen.getByLabelText(/Restaurant Legal Name/i), {
      target: { value: 'Sri Harivansh' },
    });
    expect(screen.getByText(/Slug already registered/i)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('wizard-next-btn'));
    expect(screen.getByRole('alert')).toHaveTextContent(/already assigned/i);

    // Valid new international restaurant in USD
    fireEvent.change(screen.getByLabelText(/Restaurant Legal Name/i), {
      target: { value: 'Kyoto Ramen' },
    });
    expect((screen.getByLabelText(/Tenant Database ID \/ URL Slug/i) as HTMLInputElement).value).toBe('kyoto-ramen');

    fireEvent.click(screen.getByTestId('wizard-currency-USD'));
    fireEvent.click(screen.getByTestId('wizard-next-btn'));

    // Step 2: Add custom menu category
    expect(await screen.findByText(/Customized Menu Category Architecture/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('New category name'), {
      target: { value: 'Ramen Bowls' },
    });
    fireEvent.change(screen.getByLabelText('New category subcategories'), {
      target: { value: 'Tonkotsu, Shoyu' },
    });
    fireEvent.click(screen.getByTestId('wizard-add-category-btn'));
    expect(screen.getByTestId('wizard-category-row-ramen-bowls')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('wizard-next-btn'));

    // Step 3: Verify database manifest and provision
    expect(await screen.findByText(/tenants\/kyoto-ramen\/categories\/\*/i)).toBeInTheDocument();
    expect(screen.getByText(/tenants\/kyoto-ramen\/menu_schedules\/default/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('wizard-provision-btn'));

    await waitFor(() => {
      expect(createTenantSpy).toHaveBeenCalledTimes(1);
      expect(provisionTenantDbSpy).toHaveBeenCalledTimes(1);
    });

    const createdPayload = createTenantSpy.mock.calls[0][0];
    expect(createdPayload.slug).toBe('kyoto-ramen');
    expect(createdPayload.websiteConfig.currencyCode).toBe('USD');
    expect(createdPayload.websiteConfig.currencySymbol).toBe('$');
    expect(
      createdPayload.categories.some(
        (c: { name: string; subcategories?: string[] }) =>
          c.name === 'Ramen Bowls' && c.subcategories?.includes('Tonkotsu')
      )
    ).toBe(true);
    expect(createdPayload.dishes.length).toBeGreaterThan(0);

    // Step 4 confirmation screen
    expect(await screen.findByTestId('wizard-provisioning-success')).toBeInTheDocument();
    expect(screen.getByText(/\/welcome\?tenant=kyoto-ramen/i)).toBeInTheDocument();
    expect(logAuditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        actionType: 'tenant_create',
        tenantId: 'kyoto-ramen',
      })
    );
  });

  it('switches SaaS pricing currencies dynamically across INR, USD, EUR, GBP, IRR, and IRT on ProductLanding and StepPlanSelection', () => {
    render(
      <MemoryRouter>
        <ProductLanding />
        <StepPlanSelection
          selectedPlan="pro"
          billingCycle="monthly"
          restaurantName="Bistro Demo"
          slug="bistro-demo"
          ownerName="Aria"
          tableCount={12}
          currencySymbol="₹"
          isSubmitting={false}
          onSelectPlan={vi.fn()}
          onSelectBillingCycle={vi.fn()}
          onPrev={vi.fn()}
          onSubmit={vi.fn()}
        />
      </MemoryRouter>
    );

    // Default INR pricing
    expect(screen.getAllByText(/₹1,499/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/₹4,999/).length).toBeGreaterThan(0);

    // Switch via Landing pricing switcher to USD -> updates both Landing & StepPlanSelection
    fireEvent.click(screen.getByTestId('landing-currency-USD'));
    expect(screen.getAllByText(/\$18/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/\$60/).length).toBeGreaterThan(0);

    // Switch via Registration switcher to EUR
    fireEvent.click(screen.getByTestId('register-currency-EUR'));
    expect(screen.getAllByText(/€16/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/€55/).length).toBeGreaterThan(0);

    // Switch to GBP
    fireEvent.click(screen.getByTestId('landing-currency-GBP'));
    expect(screen.getAllByText(/£14/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/£47/).length).toBeGreaterThan(0);

    // Switch to Iranian Toman (IRT)
    fireEvent.click(screen.getByTestId('register-currency-IRT'));
    expect(screen.getAllByText(/74,950 Toman/).length).toBeGreaterThan(0);

    // Back to INR
    fireEvent.click(screen.getByTestId('landing-currency-INR'));
    expect(screen.getAllByText(/₹1,499/).length).toBeGreaterThan(0);
  });

  it('keeps diner DishCard and CartDrawer strictly locked to restaurant admin accepted currency without guest currency switcher', async () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <CartProvider>
            <SeededCartHarness>
              <DishCard dish={SAMPLE_DISH} index={0} />
              <CartDrawer />
            </SeededCartHarness>
          </CartProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    // Default INR prices on dish card (₹310) and seeded 2x500 cart subtotal (₹1,000)
    expect(await screen.findByTestId('cart-subtotal-value')).toHaveTextContent('₹1,000');
    expect(screen.getByText('₹310')).toBeInTheDocument();

    // Diner currency switcher controls are NOT exposed in CartDrawer
    expect(screen.queryByTestId('cart-currency-USD')).not.toBeInTheDocument();
    expect(screen.queryByTestId('cart-currency-EUR')).not.toBeInTheDocument();
    expect(screen.getByTestId('cart-accepted-currency')).toHaveTextContent('INR');

    // Admin updates restaurant's accepted billing currency to GBP -> updates DishCard & CartDrawer
    act(() => {
      setBaseMenuCurrency('GBP');
    });
    await waitFor(() => {
      expect(screen.getByTestId('cart-subtotal-value')).toHaveTextContent('£1,000.00');
      expect(screen.getByText('£310.00')).toBeInTheDocument();
      expect(screen.getByTestId('cart-accepted-currency')).toHaveTextContent('GBP');
    });

    // Admin updates restaurant's accepted billing currency to Iranian Toman (IRT)
    act(() => {
      setBaseMenuCurrency('IRT');
    });
    await waitFor(() => {
      expect(screen.getByTestId('cart-subtotal-value')).toHaveTextContent('1,000 Toman');
      expect(screen.getByText('310 Toman')).toBeInTheDocument();
      expect(screen.getByTestId('cart-accepted-currency')).toHaveTextContent('IRT');
    });
  });
});
