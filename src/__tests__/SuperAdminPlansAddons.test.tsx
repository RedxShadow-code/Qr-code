import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  calculateTenantBillingSummary,
  DEFAULT_ENTITLEMENTS_CATALOG,
  resolveEffectiveEntitlements,
  toBooleanEntitlements,
} from '../types/entitlements';
import { SuperAdminTab } from '../components/admin/SuperAdminTab';
import type { TenantAccount } from '../data/tenantPresets';
import { defaultWebsiteConfig } from '../data/websiteConfigDefaults';

const updateTenantSpy = vi.fn();
const logAuditSpy = vi.fn();

const MOCK_TENANTS: TenantAccount[] = [
  {
    id: 'tenant-1',
    slug: 'kashi-rasoi',
    name: 'Kashi Annapurna Rasoi',
    tagline: 'Heritage Prasadam Kitchen',
    status: 'active',
    plan: 'starter',
    tableCount: 10,
    ownerEmail: 'owner@kashi.in',
    ownerName: 'Pandit Sharma',
    phone: '+91 98765 00001',
    whatsappNumber: '+91 98765 00001',
    qrScansCount: 42,
    menuViewsCount: 210,
    lastActive: '2026-11-20T00:00:00.000Z',
    websiteConfig: defaultWebsiteConfig,
    isOwnerVerified: true,
    createdAt: '2026-02-10T00:00:00.000Z',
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

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    tenants: MOCK_TENANTS,
    activeTenant: MOCK_TENANTS[0],
    activeTenantId: 'tenant-1',
    switchTenant: vi.fn(),
    createTenant: vi.fn(),
    suspendTenant: vi.fn(),
    reactivateTenant: vi.fn(),
    deleteTenant: vi.fn(),
    updateTenant: updateTenantSpy,
    updateTenantFeatureEntitlements: vi.fn(),
    auditLogs: [],
    logAuditEvent: logAuditSpy,
    isFirestoreConnected: true,
    triggerManualFirestoreSync: vi.fn().mockResolvedValue(undefined),
    dishes: [],
    categories: [],
    isCameraAndQrLocked: true,
    setCameraAndQrLock: vi.fn(),
  }),
}));

vi.mock('../components/superadmin/PlatformFlowchartsView', () => ({ PlatformFlowchartsView: () => null }));
vi.mock('../components/superadmin/TestCredentialsManagerView', () => ({ TestCredentialsManagerView: () => null }));
vi.mock('../components/superadmin/ZeroDaySecurityAuditPanel', () => ({ ZeroDaySecurityAuditPanel: () => null }));
vi.mock('../components/admin/SuperAdminDesignStudio', () => ({ SuperAdminDesignStudio: () => null }));
vi.mock('../components/admin/DynamicTableQrRenderer', () => ({ DynamicTableQrRenderer: () => null }));
vi.mock('../components/admin/super-admin/SuperAdminDesignDocsView', () => ({ SuperAdminDesignDocsView: () => null }));
vi.mock('../components/pwa/ServiceWorkerHealthCheck', () => ({ ServiceWorkerHealthCheck: () => null }));

describe('Super Admin Plans, Paid Add-Ons & Per-Tenant Entitlements Engine', () => {
  beforeEach(() => {
    updateTenantSpy.mockReset();
    logAuditSpy.mockReset();
    vi.restoreAllMocks();
  });

  it('resolves plan baselines, paid add-on unlocks, custom INR price overrides, and explicit feature overrides accurately', () => {
    const resolved = resolveEffectiveEntitlements(
      {
        plan: 'starter',
        tableCount: 10,
        billingCycle: 'monthly',
        purchasedAddonIds: ['addon-regional-map'],
        addonPriceOverrides: { 'addon-regional-map': 250 },
        featureOverrides: { dietaryFilters: false, revenueAnalytics: true },
      },
      DEFAULT_ENTITLEMENTS_CATALOG
    );

    // Regional Map locked in Starter by default -> unlocked via Paid Add-On
    expect(resolved.regionalMap.enabled).toBe(true);
    expect(resolved.regionalMap.source).toBe('addon');

    // Dietary Filters included in Starter -> forced OFF by Super Admin override
    expect(resolved.dietaryFilters.enabled).toBe(false);
    expect(resolved.dietaryFilters.source).toBe('override_off');

    // Revenue Analytics forced ON -> override_on
    expect(resolved.revenueAnalytics.enabled).toBe(true);
    expect(resolved.revenueAnalytics.source).toBe('override_on');

    const bools = toBooleanEntitlements(resolved);
    expect(bools.regionalMap).toBe(true);
    expect(bools.dietaryFilters).toBe(false);

    // Billing summary uses custom ₹250 negotiated override on Starter ₹499/mo
    const billing = calculateTenantBillingSummary(
      {
        plan: 'starter',
        tableCount: 10,
        billingCycle: 'monthly',
        purchasedAddonIds: ['addon-regional-map'],
        addonPriceOverrides: { 'addon-regional-map': 250 },
      },
      DEFAULT_ENTITLEMENTS_CATALOG
    );

    expect(billing.basePlanAmount).toBe(499);
    expect(billing.addonsTotal).toBe(250);
    expect(billing.totalAmount).toBe(749);
    expect(billing.purchasedAddons[0].isCustomAmount).toBe(true);
  });

  it('controls plan features, sets paid add-on prices, and assigns plan & add-ons to a restaurant from Super Admin Panel', async () => {
    let serverCatalog = JSON.parse(JSON.stringify(DEFAULT_ENTITLEMENTS_CATALOG));
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const path = String(url);
      if (path === '/api/sa/entitlements-config' || path === '/api/entitlements-config') {
        return new Response(JSON.stringify({ success: true, data: serverCatalog }), { status: 200 });
      }
      if (path.startsWith('/api/sa/plans/starter') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        serverCatalog.plans.starter = { ...serverCatalog.plans.starter, ...body };
        return new Response(JSON.stringify({ success: true, data: serverCatalog, syncedTenants: 1 }), { status: 200 });
      }
      if (path === '/api/sa/addons' && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        const addon = { id: 'addon-custom-branding', ...body, updatedAt: '2026-11-23T00:00:00.000Z' };
        serverCatalog.addons.push(addon);
        return new Response(JSON.stringify({ success: true, addon, data: serverCatalog }), { status: 201 });
      }
      if (path.includes('/api/sa/tenants/tenant-1/entitlements') && init?.method === 'PUT') {
        const body = JSON.parse(String(init.body));
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              tenant: { ...MOCK_TENANTS[0], ...body, planAmount: 350 },
              resolvedFeatures: {},
              billingSummary: { totalAmount: 350, billingCycle: 'monthly' },
            },
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <SuperAdminTab />
      </MemoryRouter>
    );

    // Navigate to Plans & Paid Add-Ons tab
    fireEvent.click(screen.getByRole('button', { name: /Plans & Paid Add-Ons/i }));
    expect(await screen.findByTestId('superadmin-plans-addons-panel')).toBeInTheDocument();

    // 1. Select Starter Plan, set monthly price to ₹299, toggle Regional Map ON, and save
    fireEvent.click(screen.getByRole('button', { name: /Starter Plan/i }));
    const monthlyInput = screen.getByLabelText('Plan Monthly Price INR');
    fireEvent.change(monthlyInput, { target: { value: '299' } });

    const mapToggle = screen.getByRole('switch', { name: /Toggle Interactive Regional India Map in Starter Plan/i });
    expect(mapToggle).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(mapToggle);
    expect(mapToggle).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(screen.getByRole('button', { name: /Save Plan & Sync Restaurants/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/sa/plans/starter',
        expect.objectContaining({ method: 'PUT' })
      );
      expect(updateTenantSpy).toHaveBeenCalledWith(
        'tenant-1',
        expect.objectContaining({
          featureEntitlements: expect.objectContaining({ regionalMap: true }),
          planAmount: 299,
        })
      );
    });

    // 2. Switch to Paid Add-Ons & Pricing, create custom INR add-on
    fireEvent.click(screen.getByRole('button', { name: /2\. Paid Add-Ons & Pricing/i }));
    fireEvent.change(screen.getByPlaceholderText('e.g. Custom Brand Theme Studio'), {
      target: { value: 'White-Label Brand Unlock' },
    });
    fireEvent.change(screen.getByLabelText('New add-on feature key'), {
      target: { value: 'customBrandingTheme' },
    });
    fireEvent.change(screen.getByLabelText('New add-on amount'), {
      target: { value: '950' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Create Paid Add-On/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/sa/addons',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('"amount":950'),
        })
      );
    });
    expect(await screen.findByText('White-Label Brand Unlock')).toBeInTheDocument();

    // 3. Switch to Restaurant Plan & Add-On Assignment and assign add-on with custom INR override
    fireEvent.click(screen.getByRole('button', { name: /3\. Restaurant Plan & Add-On Assignment/i }));
    const addonCheckbox = screen.getByRole('checkbox', { name: /Customize Thali Sides & Portion Studio/i });
    fireEvent.click(addonCheckbox);

    const customOverrideInput = await screen.findByLabelText(/Custom amount override for Customize Thali Sides & Portion Studio/i);
    fireEvent.change(customOverrideInput, { target: { value: '150' } });

    // Starter base ₹299 + custom ₹150 = ₹449/mo live ledger
    expect(screen.getByTestId('tenant-billing-total').textContent).toContain('449');

    fireEvent.click(screen.getByRole('button', { name: /Save Restaurant Entitlements/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/sa/tenants/tenant-1/entitlements',
        expect.objectContaining({
          method: 'PUT',
          body: expect.stringContaining('"addon-customize-thali"'),
        })
      );
    });
  });
});
