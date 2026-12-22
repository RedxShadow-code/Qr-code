import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import { UNIFIED_COLOR_SCALES, SAAS_COLOR_PALETTES } from '../styles/themeColors';
import { ProductLanding } from '../pages/ProductLanding';
import { RoleRouteGuard } from '../components/auth/RoleRouteGuard';
import { TestCredentialsSuite } from '../pages/TestCredentialsSuite';
import { auditComplianceAgainstGuidelines } from '../utils/markdownGuidelinesParser';

let mockAuthState = {
  user: null as any,
  loading: false,
  isFirebaseReady: true,
  isSuperAdmin: false,
  isAuthenticated: false,
  staffRoleId: null as string | null,
};

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    ...mockAuthState,
    loginWithEmail: vi.fn(),
    loginWithGoogle: vi.fn(),
    logout: vi.fn(),
    signInWithTestCredential: vi.fn(),
    activeTestCredential: null,
  }),
}));

vi.mock('../context/MenuContext', () => ({
  useOptionalMenu: () => null,
  useMenu: () => ({
    tenants: [],
    activeTenant: null,
    switchTenant: vi.fn(),
    addDispatchOrder: vi.fn(),
    activeTableNumber: '04',
    activeFloor: 'Main Hall',
    restaurantName: 'Food Bite Demo',
    staffDirectory: [],
  }),
}));

describe('Unified 50-900 Palette & Super-Admin Credential Security', () => {
  beforeEach(() => {
    localStorage.clear();
    mockAuthState = {
      user: null,
      loading: false,
      isFirebaseReady: true,
      isSuperAdmin: false,
      isAuthenticated: false,
      staffRoleId: null,
    };
  });

  it('provides complete 50-900 shade scales across saffron, warm, gold, and crimson with zero green on sattvicGold', () => {
    const requiredShades = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
    (['saffron', 'warm', 'gold', 'crimson'] as const).forEach((ramp) => {
      requiredShades.forEach((shade) => {
        expect(UNIFIED_COLOR_SCALES[ramp][shade]).toMatch(/^#[0-9A-F]{6}$/i);
      });
    });

    const sattvic = SAAS_COLOR_PALETTES.sattvicGold;
    expect(sattvic.forest).toBe(UNIFIED_COLOR_SCALES.saffron[700]);
    expect(sattvic.forest).not.toMatch(/3F6E38|1E3D2F|16A34A|10B981/i);
  });

  it('removes all Test Credentials links and green utility classes from ProductLanding and trims FAQs', () => {
    const { container } = render(
      <MemoryRouter>
        <ProductLanding />
      </MemoryRouter>
    );

    const links = Array.from(container.querySelectorAll('a'));
    const credentialLinks = links.filter((a) =>
      (a.getAttribute('href') || '').includes('/credentials')
    );
    expect(credentialLinks).toHaveLength(0);
    expect(screen.queryByText(/Test Credentials/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Test Accounts/i)).not.toBeInTheDocument();

    // Ensure zero green classes appear anywhere on the SaaS landing page
    expect(container.innerHTML).not.toMatch(/\b(?:text|bg|border)-(?:forest|emerald|green)(?:-\d+)?\b/);

    // Ensure concise FAQ tab count matches trimmed 8-item list
    expect(screen.getByRole('button', { name: 'All (8)' })).toBeInTheDocument();

    // Verify FAQ section anchor, glassmorphic cards, geometric SVG backdrop, and core owner FAQ topics
    expect(container.querySelector('#faq')).toBeInTheDocument();
    expect(container.querySelector('svg pattern')).toBeInTheDocument();
    expect(container.innerHTML).toContain('backdrop-blur-xl');

    const syncFaqBtn = screen.getByRole('button', {
      name: /real-time 86 kitchen sync/i,
    });
    expect(syncFaqBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(syncFaqBtn);
    expect(syncFaqBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/every open table QR menu reflects the 86 out-of-stock state/i)
    ).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: /QR menu setup/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /zero commission rates/i })
    ).toBeInTheDocument();

    // Live search filter above FAQ accordion
    const searchInput = screen.getByRole('searchbox', {
      name: /Search FAQ answers by keyword/i,
    });
    fireEvent.change(searchInput, { target: { value: 'commission' } });
    expect(screen.getByText(/1 of 8/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /zero commission rates/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /QR menu setup/i })
    ).not.toBeInTheDocument();

    // Non-matching query displays clean empty state and resets properly
    fireEvent.change(searchInput, { target: { value: 'nonexistent-query-xyz' } });
    expect(screen.getByText(/No FAQ answers match/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset Search & Filters/i }));
    expect(
      screen.getByRole('button', { name: /QR menu setup/i })
    ).toBeInTheDocument();
  });

  it('passes master design system compliance check across landing components', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const files = [
      'src/pages/ProductLanding.tsx',
      'src/components/landing/LandingFaqSection.tsx',
      'src/components/landing/LandingInteractiveSimulator.tsx',
      'src/components/landing/LandingPricingSection.tsx',
      'src/components/landing/WelcomeRegionalSection.tsx',
      'src/components/landing/TableQrAndScalabilityShowcase.tsx',
      'src/components/landing/LandingAmbientBackdrop.tsx',
    ];
    const report = auditComplianceAgainstGuidelines(
      files.map((rel) => ({
        name: rel,
        kind: rel.includes('/pages/') ? 'page' : 'component',
        isPublicSurface: true,
        containsPriceOrMetric: true,
        content: fs.readFileSync(path.join(rootDir, rel), 'utf-8'),
      }))
    );
    expect(report.violations.filter((v) => v.severity === 'error')).toEqual([]);
    expect(report.compliant).toBe(true);
  });

  it('blocks unauthenticated or non-super-admin access to /credentials via RoleRouteGuard', () => {
    render(
      <MemoryRouter initialEntries={['/credentials']}>
        <Routes>
          <Route
            path="/credentials"
            element={
              <RoleRouteGuard allowedRoles={['super-admin']}>
                <TestCredentialsSuite />
              </RoleRouteGuard>
            }
          />
          <Route path="/admin" element={<div>Owner Sign-In Gate</div>} />
          <Route path="/access-denied" element={<div>Access Denied Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText(/10 Pre-Configured Test Credentials/i)).not.toBeInTheDocument();
    expect(screen.getByText('Access Denied Screen')).toBeInTheDocument();
  });

  it('hardens SuperAdminDashboard auth gate, unifies Navbar tokens, and removes unused KeyFeaturesGrid', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const superAdminSrc = fs.readFileSync(
      path.join(rootDir, 'src/pages/admin/super-admin/SuperAdminDashboard.tsx'),
      'utf-8'
    );
    const navbarSrc = fs.readFileSync(
      path.join(rootDir, 'src/components/Navbar.tsx'),
      'utf-8'
    );

    // No hardcoded client-side Master PINs or leaked PIN hints
    expect(superAdminSrc).not.toContain("'9999'");
    expect(superAdminSrc).not.toContain("'1234'");
    expect(superAdminSrc).not.toContain('Default platform Master PIN');
    expect(superAdminSrc).toContain('signInWithGooglePopup');

    // Unified warm Navbar tokens (zero legacy emerald/blue/#335E47)
    expect(navbarSrc).not.toContain('#335E47');
    expect(navbarSrc).not.toMatch(/\b(?:text|bg|border)-(?:emerald|teal|blue)-\d+\b/);
    expect(navbarSrc).toContain('aria-haspopup="menu"');

    // Dead unused KeyFeaturesGrid removed
    expect(fs.existsSync(path.join(rootDir, 'src/components/landing/KeyFeaturesGrid.tsx'))).toBe(false);
  });

  it('eliminates exposed PIN hints, native alert/confirm dialogs, and mixed palettes on core admin/auth views', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const read = (rel: string) => fs.readFileSync(path.join(rootDir, rel), 'utf-8');

    // No exposed default PINs or sample passwords
    expect(read('src/components/admin/AdminPortalLayout.tsx')).not.toMatch(/Try '1234'|e\.g\. 1234/);
    expect(read('src/components/admin/KnowledgeBaseSection.tsx')).not.toMatch(/default 1234|default:.*1234|0000.*Kitchen/);
    expect(read('src/components/admin/super-admin/designSvgLibrary.ts')).not.toMatch(/SuperAdmin@2026|Harivansh@2026|PIN:\s*(?:9999|1234|4321)/);

    // Iframe-safe ConfirmDialogProvider mounted at app root
    expect(read('src/App.tsx')).toContain('ConfirmDialogProvider');
    expect(read('src/context/ConfirmDialogContext.tsx')).toContain('role="alertdialog"');

    // Zero native browser alert/confirm calls in refactored admin tabs & modals
    [
      'src/components/admin/WelcomeStudioTab.tsx',
      'src/components/admin/QRCodeTab.tsx',
      'src/components/admin/MenuCatalogTab.tsx',
      'src/components/admin/HeroManagerTab.tsx',
      'src/components/admin/GatewayCardsManagerTab.tsx',
      'src/components/admin/StaffRosterManagerTab.tsx',
      'src/components/admin/ThemeStudioTab.tsx',
      'src/components/admin/RestaurantSettingsTab.tsx',
      'src/components/admin/OfficeBoxConfigTab.tsx',
      'src/components/admin/OrderHistoryTab.tsx',
      'src/components/superadmin/TestCredentialsManagerView.tsx',
      'src/components/ThaliPrintModal.tsx',
      'src/pages/Journal.tsx',
    ].forEach((rel) => {
      expect(read(rel)).not.toMatch(/\bwindow\.confirm\s*\(|\balert\s*\(/);
    });

    // Core owner, auth, and approval screens harmonized to warm saffron/gold/amber tokens
    [
      'src/components/AuthModal.tsx',
      'src/pages/Dashboard.tsx',
      'src/components/superadmin/RestaurantSignupsApprovalView.tsx',
      'src/components/admin/TenantModuleAllotmentModal.tsx',
    ].forEach((rel) => {
      expect(read(rel)).not.toMatch(/\b(?:emerald|teal|blue|indigo)-\d+\b/);
    });
  });
});
