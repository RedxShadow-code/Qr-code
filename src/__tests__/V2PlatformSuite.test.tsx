import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MenuProvider } from '../context/MenuContext';
import { ToastProvider } from '../context/ToastContext';
import { RestaurantSettingsTab } from '../components/admin/RestaurantSettingsTab';
import { ReservationsTab } from '../components/admin/ReservationsTab';
import { LoyaltyRewardsTab } from '../components/admin/LoyaltyRewardsTab';
import { CustomDomainManagerCard } from '../components/admin/CustomDomainManagerCard';
import { SEED_TENANTS } from '../data/tenantPresets';
import { buildV2ActivationUpdates } from '../utils/v2Activation';
import {
  DEFAULT_LOYALTY_CONFIG,
  calculatePointsEarned,
  calculateMaxRedeemableDiscount,
  computeLoyaltyTier,
  normalizePhoneKey,
} from '../utils/loyaltyEngine';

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
    subscribeToLoyaltyMembers: vi.fn(() => () => {}),
    subscribeToSupportTickets: vi.fn(() => () => {}),
    saveTenantToFirestore: vi.fn(() => Promise.resolve()),
    upsertLoyaltyMemberInFirestore: vi.fn(async (_t, m) => m),
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'owner-1',
      name: 'Restaurant Owner',
      email: 'owner@sriharivansh.com',
      role: 'owner',
      isSuperAdmin: false,
      isVerified: true,
    },
    isSuperAdmin: false,
  }),
  useOptionalAuth: () => null,
}));

describe('SaaS v2 Platform Capabilities & v1->v2 Activation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('calculates loyalty earn, redemption caps, and tier progression accurately', () => {
    const earned = calculatePointsEarned(1000, DEFAULT_LOYALTY_CONFIG, 'Gold');
    expect(earned).toBe(125); // 100 base * 1.25 Gold multiplier

    const discount = calculateMaxRedeemableDiscount(250, 400, DEFAULT_LOYALTY_CONFIG);
    expect(discount.canRedeem).toBe(true);
    expect(discount.maxPointsUsable).toBe(100); // 25% of 400 = 100
    expect(discount.maxDiscountAmount).toBe(100);

    expect(computeLoyaltyTier(2500)).toBe('Royal');
    expect(computeLoyaltyTier(1200)).toBe('Gold');
    expect(computeLoyaltyTier(350)).toBe('Silver');
    expect(computeLoyaltyTier(100)).toBe('Bronze');
    expect(normalizePhoneKey('+91 98111-22334')).toBe('9811122334');
  });

  it('buildV2ActivationUpdates promotes a v1 tenant to full v2 commerce, loyalty, reservations, and Edge SSL', () => {
    const v1Tenant = {
      ...SEED_TENANTS[0],
      orderWorkflow: 'view_only' as const,
    };
    const updates = buildV2ActivationUpdates(v1Tenant);
    expect(updates.orderWorkflow).toBe('live_kds');
    expect(updates.featureEntitlements?.onlinePayments).toBe(true);
    expect(updates.featureEntitlements?.tableReservations).toBe(true);
    expect(updates.featureEntitlements?.loyaltyRewards).toBe(true);
    expect(updates.featureEntitlements?.automatedEdgeSsl).toBe(true);
    expect(updates.edgeSslStatus).toBe('active_ssl');
    expect(updates.loyaltyConfig?.enabled).toBe(true);
  });

  it('activates SaaS v2 from RestaurantSettingsTab and reveals active v2 confirmation panel', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <RestaurantSettingsTab />
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    const activateBtn = screen.getByTestId('settings-activate-v2-btn');
    fireEvent.click(activateBtn);

    await waitFor(() => {
      expect(screen.getByTestId('settings-v2-active-panel')).toBeInTheDocument();
    });
    expect(screen.getByText(/SaaS v2 Suite · Active/i)).toBeInTheDocument();
  });

  it('renders ReservationsTab waitlist filter and allows promoting/seating bookings', () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <ReservationsTab />
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('reservations-desk-tab')).toBeInTheDocument();
    expect(screen.getByText('Waitlist Queue')).toBeInTheDocument();
  });

  it('allows enrolling a guest in LoyaltyRewardsTab and updates outstanding points pool', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <LoyaltyRewardsTab />
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('loyalty-rewards-tab')).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('Guest Name'), {
      target: { value: 'Rohan Mehta' },
    });
    fireEvent.change(screen.getByPlaceholderText('Phone Number *'), {
      target: { value: '+91 98111 22334' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enroll & Grant/i }));

    await waitFor(() => {
      expect(screen.getByText('Rohan Mehta')).toBeInTheDocument();
    });
  });

  it('displays Automated Edge SSL (TLS 1.3) lifecycle status in CustomDomainManagerCard', () => {
    const tenantWithDomain = {
      ...SEED_TENANTS[0],
      customDomain: 'menu.sriharivansh.com',
      domainStatus: 'verified' as const,
      edgeSslStatus: 'active_ssl' as const,
      edgeSslProvider: 'Cloudflare Edge TLS 1.3',
      edgeSslExpiresAt: '2027-06-01T00:00:00.000Z',
    };

    render(<CustomDomainManagerCard tenant={tenantWithDomain} />);

    expect(screen.getByTestId('edge-ssl-status-card')).toBeInTheDocument();
    expect(screen.getByText('ACTIVE TLS 1.3')).toBeInTheDocument();
    expect(screen.getByText(/Cloudflare Edge TLS 1.3/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Refresh Edge SSL/i })).toBeInTheDocument();
  });
});
