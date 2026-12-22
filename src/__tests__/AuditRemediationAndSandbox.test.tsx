import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  DEFAULT_PLAN_CONFIGS,
  DEFAULT_ENTITLEMENTS_CATALOG,
  canAddDishToTenant,
  canAddTablesToTenant,
  resolveEffectiveEntitlements,
} from '../types/entitlements';
import { StepOwnerVerification } from '../components/registration/StepOwnerVerification';
import { StepPlanSelection } from '../components/registration/StepPlanSelection';
import { StepIdentity } from '../components/registration/StepIdentity';
import { StepSuccess } from '../components/registration/StepSuccess';
import { PostMealFeedbackWidget } from '../components/menu/PostMealFeedbackWidget';
import { TableServiceCallModal } from '../components/TableServiceCallModal';
import { ProductLanding } from '../pages/ProductLanding';

const mockAddDispatchOrder = vi.fn();

vi.mock('../context/MenuContext', () => ({
  useOptionalMenu: () => null,
  useMenu: () => ({
    activeTableNumber: '04',
    activeFloor: 'Main Dining Hall',
    addDispatchOrder: mockAddDispatchOrder,
    restaurantName: 'Malabar Coastal Kitchen',
    tenants: [],
    activeTenant: null,
    switchTenant: vi.fn(),
  }),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    signInWithGooglePopup: vi.fn().mockResolvedValue({ success: false, error: 'Popup blocked' }),
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToCustomerFeedback: () => () => {},
    upsertCustomerFeedbackInFirestore: vi.fn().mockResolvedValue({}),
  };
});

describe('Plan Limits, Hardened Registration & Sandbox Isolation', () => {
  beforeEach(() => {
    localStorage.clear();
    mockAddDispatchOrder.mockReset();
  });

  it('enforces Starter 15 table and 100 dish caps while keeping Pro unlimited dishes', () => {
    expect(DEFAULT_PLAN_CONFIGS.starter.tableLimit).toBe(15);
    expect(DEFAULT_PLAN_CONFIGS.starter.dishLimit).toBe(100);
    expect(DEFAULT_PLAN_CONFIGS.pro.tableLimit).toBe(40);
    expect(DEFAULT_PLAN_CONFIGS.pro.dishLimit).toBeNull();
    expect(DEFAULT_PLAN_CONFIGS.enterprise.tableLimit).toBe(200);

    const dishAllowed = canAddDishToTenant({ plan: 'starter' }, 99, 1);
    expect(dishAllowed.allowed).toBe(true);

    const dishBlocked = canAddDishToTenant({ plan: 'starter' }, 100, 1);
    expect(dishBlocked.allowed).toBe(false);
    expect(dishBlocked.reason).toContain('100');

    const proDishAllowed = canAddDishToTenant({ plan: 'pro' }, 500, 10);
    expect(proDishAllowed.allowed).toBe(true);

    const tableBlocked = canAddTablesToTenant({ plan: 'starter' }, 14, 2);
    expect(tableBlocked.allowed).toBe(false);
    expect(tableBlocked.reason).toContain('15');

    const starterEntitlements = resolveEffectiveEntitlements({ plan: 'starter' }, DEFAULT_ENTITLEMENTS_CATALOG);
    expect(starterEntitlements.menuScheduling.enabled).toBe(false);
    expect(starterEntitlements.serviceBell.enabled).toBe(false);

    const proEntitlements = resolveEffectiveEntitlements({ plan: 'pro' }, DEFAULT_ENTITLEMENTS_CATALOG);
    expect(proEntitlements.menuScheduling.enabled).toBe(true);
    expect(proEntitlements.serviceBell.enabled).toBe(true);
  });

  it('removes spoofing bypass and hardcoded emails from StepOwnerVerification and exposes real Business Email signup', () => {
    const onVerified = vi.fn();
    render(
      <StepOwnerVerification
        verifiedData={null}
        onVerificationSuccess={onVerified}
        onNext={vi.fn()}
      />
    );

    expect(screen.queryByText(/officialgungungupta13@gmail\.com/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Instant 1-Click Verification/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/123456/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Business Email/i }));

    fireEvent.change(screen.getByPlaceholderText(/Aarav Kulkarni/i), {
      target: { value: 'Aarav Rao' },
    });
    fireEvent.change(screen.getByPlaceholderText(/owner@yourrestaurant\.com/i), {
      target: { value: 'aarav@coastalkitchen.in' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Enter a strong dashboard password/i), {
      target: { value: 'secret123' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Business Email/i }));

    expect(onVerified).toHaveBeenCalledWith(
      expect.objectContaining({
        verificationMethod: 'email',
        ownerEmail: 'aarav@coastalkitchen.in',
        ownerName: 'Aarav Rao',
        suggestedPassword: 'secret123',
      })
    );
  });

  it('syncs StepPlanSelection copy with Starter limits and valid /legal links', () => {
    render(
      <MemoryRouter>
        <StepPlanSelection
          selectedPlan="starter"
          billingCycle="monthly"
          restaurantName="Malabar Spice"
          slug="malabar-spice"
          ownerName="Aarav Rao"
          tableCount={20}
          currencySymbol="₹"
          isSubmitting={false}
          onSelectPlan={vi.fn()}
          onSelectBillingCycle={vi.fn()}
          onPrev={vi.fn()}
          onSubmit={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.getByText(/Up to 15 dining tables/i)).toBeInTheDocument();
    expect(screen.getByText(/Up to 100 menu dishes/i)).toBeInTheDocument();

    const termsLink = screen.getByRole('link', { name: /Terms of Service/i });
    const privacyLink = screen.getByRole('link', { name: /Privacy Policy/i });
    expect(termsLink).toHaveAttribute('href', '/legal?tab=terms');
    expect(privacyLink).toHaveAttribute('href', '/legal?tab=privacy');
  });

  it('renders custom domain DNS preview in StepIdentity and avoids hardcoded credentials in StepSuccess', () => {
    render(
      <StepIdentity
        restaurantName="Malabar Spice"
        slug="malabar-spice"
        isSlugTaken={false}
        customDomain="menu.malabarspice.in"
        tagline="Coastal Flavors"
        restaurantCategory="Fine Dining"
        dietaryModel="multi-cuisine"
        cuisineSpecialties={[]}
        logoUrl="https://example.com/logo.png"
        bannerUrl="https://example.com/banner.png"
        onNameChange={vi.fn()}
        onSlugChange={vi.fn()}
        onCustomDomainChange={vi.fn()}
        onTaglineChange={vi.fn()}
        onCategoryChange={vi.fn()}
        onDietaryModelChange={vi.fn()}
        onCuisineToggle={vi.fn()}
        onLogoUrlChange={vi.fn()}
        onBannerUrlChange={vi.fn()}
        onNext={vi.fn()}
      />
    );

    const dnsPreview = screen.getByTestId('registration-dns-preview');
    expect(dnsPreview).toBeInTheDocument();
    expect(dnsPreview).toHaveTextContent('CNAME');
    expect(dnsPreview).toHaveTextContent('TXT');

    render(
      <MemoryRouter>
        <StepSuccess
          createdAccount={{
            id: 'malabar-spice',
            slug: 'malabar-spice',
            name: 'Malabar Spice',
            tagline: 'Coastal Flavors',
            ownerEmail: 'aarav@coastalkitchen.in',
            ownerName: 'Aarav Rao',
            phone: '+91 9876543210',
            whatsappNumber: '+91 9876543210',
            status: 'active',
            plan: 'pro',
            tableCount: 12,
            qrScansCount: 0,
            menuViewsCount: 0,
            createdAt: new Date().toISOString(),
            lastActive: new Date().toISOString(),
            websiteConfig: {} as any,
            categories: [],
            dishes: [],
          }}
          qrPreviewUrl=""
          copiedCustomerLink={false}
          copiedAdminLink={false}
          ownerPassword="CustomPass!99"
          staffPin="7391"
          onCopyCustomerUrl={vi.fn()}
          onCopyAdminUrl={vi.fn()}
          onEnterDashboard={vi.fn()}
          onDownloadQrCode={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(screen.queryByText('Owner@2026')).not.toBeInTheDocument();
    expect(screen.queryByText('1234')).not.toBeInTheDocument();
    expect(screen.getByText(/CustomPass!99/)).toBeInTheDocument();
    expect(screen.getByText(/7391/)).toBeInTheDocument();
  });

  it('isolates /demo PostMealFeedbackWidget and TableServiceCallModal from live Firestore/localStorage writes', () => {
    const onFeedbackSubmitted = vi.fn();
    render(
      <PostMealFeedbackWidget
        tenantId="malabar-cove"
        restaurantName="Malabar Coastal Kitchen"
        tableNumber="04"
        isDemoMode={true}
        onFeedbackSubmitted={onFeedbackSubmitted}
      />
    );

    fireEvent.click(screen.getByTestId('feedback-overall-star-5'));
    fireEvent.change(screen.getByTestId('feedback-comment-input'), {
      target: { value: 'Sandbox note should stay purely in memory.' },
    });
    fireEvent.click(screen.getByTestId('feedback-submit-btn'));

    expect(onFeedbackSubmitted).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('feedback-confirmation-panel')).toHaveTextContent(/Sandbox Preview/i);
    // Must not write to customer feedback localStorage key
    expect(localStorage.getItem('shk_customer_feedback_v1_malabar-cove')).toBeNull();

    render(
      <TableServiceCallModal
        isOpen={true}
        onClose={vi.fn()}
        tableNumber="04"
        isDemoMode={true}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Notify Floor Staff/i }));
    expect(mockAddDispatchOrder).not.toHaveBeenCalled();
  });

  it('exposes Sandbox preview links and unified plan capacities on ProductLanding', () => {
    render(
      <MemoryRouter>
        <ProductLanding />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /Ops Admin Sandbox/i })).toHaveAttribute(
      'href',
      '/admin?preview=sandbox'
    );
    expect(screen.getByRole('link', { name: /Kitchen KDS Sandbox/i })).toHaveAttribute(
      'href',
      '/kitchen-kds?demo=true'
    );
    expect(screen.getAllByText(/15 Tables/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/100 Dishes/i).length).toBeGreaterThan(0);
  });
});
