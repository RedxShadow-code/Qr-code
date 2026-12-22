import React, { useEffect } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MenuProvider, useMenu } from '../context/MenuContext';
import { ToastProvider } from '../context/ToastContext';
import { RestaurantAdminSidebar } from '../components/admin/RestaurantAdminSidebar';
import { RestaurantSettingsTab } from '../components/admin/RestaurantSettingsTab';
import { V2LockedFeaturePanel } from '../components/common/V2LockedFeaturePanel';
import { SEED_TENANTS } from '../data/tenantPresets';

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToDishes: vi.fn(() => () => {}),
    subscribeToCategories: vi.fn(() => () => {}),
    subscribeToOrders: vi.fn(() => () => {}),
    subscribeToWebsiteConfig: vi.fn(() => () => {}),
    subscribeToMenuSchedule: vi.fn(() => () => {}),
    subscribeToTableOccupancy: vi.fn(() => () => {}),
    subscribeToAllTenants: vi.fn(() => () => {}),
    saveTenantToFirestore: vi.fn(() => Promise.resolve()),
    saveCategoryToFirestore: vi.fn(() => Promise.resolve()),
    saveDishToFirestore: vi.fn(() => Promise.resolve()),
  };
});

let mockAuthValue: any = null;
vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockAuthValue,
  useOptionalAuth: () => mockAuthValue,
  isSuperAdminEmailAddress: (email?: string | null) =>
    Boolean(email && email.toLowerCase() === 'admin@foodbite.app'),
}));

const CreateTenantProbe: React.FC<{ onCreated: (t: any) => void }> = ({ onCreated }) => {
  const { createTenant } = useMenu();
  useEffect(() => {
    const created = createTenant({
      name: 'Urban Bistro Express',
      slug: 'urban-bistro-express',
      plan: 'pro',
      websiteConfig: {
        ...SEED_TENANTS[0].websiteConfig,
        restaurantName: 'Urban Bistro Express',
        dietaryModel: 'veg-nonveg',
      },
    });
    onCreated(created);
  }, []);
  return null;
};

describe('SaaS v1 Streamlined Defaults & v2 Feature Locks', () => {
  beforeEach(() => {
    localStorage.clear();
    mockAuthValue = {
      user: {
        uid: 'owner-1',
        name: 'Bistro Owner',
        email: 'owner@urbanbistro.com',
        role: 'owner',
        isSuperAdmin: false,
        isVerified: true,
      },
      isSuperAdmin: false,
    };
  });

  it('provisions new non-Sattvic SaaS tenants in view_only v1 QR Menu mode with niche modules disabled', () => {
    let createdTenant: any = null;

    render(
      <MemoryRouter>
        <MenuProvider>
          <CreateTenantProbe onCreated={(t) => { createdTenant = t; }} />
        </MenuProvider>
      </MemoryRouter>
    );

    expect(createdTenant).toBeTruthy();
    expect(createdTenant.orderWorkflow).toBe('view_only');
    expect(createdTenant.featureEntitlements.ayurvedicRecommender).toBe(false);
    expect(createdTenant.featureEntitlements.regionalMap).toBe(false);
    expect(createdTenant.featureEntitlements.officeBoxService).toBe(false);
    expect(createdTenant.featureEntitlements.cartOrdering).toBe(false);
    expect(createdTenant.featureEntitlements.liveOrderTracker).toBe(false);
    expect(createdTenant.websiteConfig.showOrderTracker).toBe(false);
    expect(createdTenant.websiteConfig.showCartButton).toBe(false);
  });

  it('locks v2 workflows with v2 badges and hides internal diagnostics/Figma links for regular restaurant owners', () => {
    const baseTenant = SEED_TENANTS[0];
    const viewOnlyTenant = {
      ...baseTenant,
      id: 'coastal-bistro',
      slug: 'coastal-bistro',
      name: 'Coastal Bistro',
      orderWorkflow: 'view_only' as const,
      customRoles: [
        {
          id: 'role-owner',
          name: 'Restaurant Owner / Manager',
          description: 'Owner access',
          roleType: 'owner' as const,
          isDefault: true,
          passcode: '1234',
          allowedFeatures: [
            'live-orders',
            'completed-orders',
            'menu-catalog',
            'table-dispatch',
            'table-occupancy',
            'qr-codes',
            'office-box',
            'restaurant-profile',
            'figma-export',
          ],
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      featureEntitlements: {
        ...baseTenant.featureEntitlements,
        officeBoxService: false,
        cartOrdering: false,
        liveOrderTracker: false,
      },
    };
    localStorage.setItem('saas_tenants', JSON.stringify([viewOnlyTenant]));
    localStorage.setItem('saas_active_tenant_id', 'coastal-bistro');

    const { rerender } = render(
      <MemoryRouter>
        <MenuProvider>
          <RestaurantAdminSidebar
            activeTab="menu-catalog"
            onSelectTab={vi.fn()}
            activeOrdersCount={0}
          />
        </MenuProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Coastal Bistro')).toBeInTheDocument();
    expect(screen.queryByText('Pre-Launch Diagnostics')).not.toBeInTheDocument();
    expect(screen.queryByText(/Scalability & Firebase Limits/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Figma Design Exporter')).not.toBeInTheDocument();
    expect(screen.getAllByText('v2').length).toBeGreaterThanOrEqual(4);

    // Switch to Super Admin and confirm diagnostics links appear
    mockAuthValue = {
      user: {
        uid: 'sa-1',
        name: 'Platform Super Admin',
        email: 'admin@foodbite.app',
        role: 'super-admin',
        isSuperAdmin: true,
        isVerified: true,
      },
      isSuperAdmin: true,
    };

    rerender(
      <MemoryRouter>
        <MenuProvider>
          <RestaurantAdminSidebar
            activeTab="menu-catalog"
            onSelectTab={vi.fn()}
            activeOrdersCount={0}
          />
        </MenuProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Pre-Launch Diagnostics')).toBeInTheDocument();
    expect(screen.getByText(/Scalability & Firebase Limits/i)).toBeInTheDocument();
    expect(screen.getByText('Figma Design Exporter')).toBeInTheDocument();
  });

  it('renders V2LockedFeaturePanel action and SaaS v2 Roadmap cards in RestaurantSettingsTab', () => {
    const onPrimaryAction = vi.fn();

    render(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <V2LockedFeaturePanel
              title="Live Kitchen Ordering & KDS Queue"
              subtitle="Locked until SaaS v2 activation."
              v2Capabilities={[
                'Real-time diner cart & ticket dispatch',
                'Kitchen Display chimes & timers',
                'Online payment capture',
              ]}
              primaryActionLabel="Return to Menu Catalog"
              onPrimaryAction={onPrimaryAction}
            />
            <RestaurantSettingsTab />
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Locked · Coming in v2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Return to Menu Catalog/i }));
    expect(onPrimaryAction).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/Platform Roadmap · Locked Until SaaS v2/i)).toBeInTheDocument();
    expect(screen.getByText('Online Payment Capture')).toBeInTheDocument();
    expect(screen.getByText('Table Reservations Engine')).toBeInTheDocument();
    expect(screen.getByText('Guest Loyalty & Rewards')).toBeInTheDocument();
    expect(screen.getByText('Automated Edge SSL')).toBeInTheDocument();
  });
});
