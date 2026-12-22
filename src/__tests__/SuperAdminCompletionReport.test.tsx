import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SuperAdminTab } from '../components/admin/SuperAdminTab';
import {
  SuperAdminCompletionReport,
  COMPLETION_REPORT_ITEMS,
  buildMarkdownReport
} from '../components/superadmin/SuperAdminCompletionReport';
import type { TenantAccount } from '../data/tenantPresets';
import { defaultWebsiteConfig } from '../data/websiteConfigDefaults';

const firebaseSpies = vi.hoisted(() => ({
  testFirestoreConnection: vi.fn()
}));

vi.mock('../lib/firebase', () => ({
  db: {},
  auth: { currentUser: null },
  testFirestoreConnection: firebaseSpies.testFirestoreConnection,
  signInWithGoogle: vi.fn(),
  logoutUser: vi.fn()
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'root-admin-1',
      name: 'Gungun Gupta',
      email: 'officialgungungupta13@gmail.com',
      role: 'super-admin',
      isSuperAdmin: true,
      isVerified: true
    }
  })
}));

const SAMPLE_TENANT: TenantAccount = {
  id: 'sri-harivansh',
  slug: 'sri-harivansh',
  name: 'Sri Harivansh Kitchens',
  tagline: 'Sattvic Food. Pure Soul.',
  status: 'active',
  plan: 'pro',
  tableCount: 16,
  ownerEmail: 'owner.sriharivansh@gmail.com',
  ownerName: 'Acharya Harivansh',
  phone: '+91 98765 43210',
  whatsappNumber: '+91 98765 43210',
  qrScansCount: 50,
  menuViewsCount: 200,
  lastActive: '2026-11-20T00:00:00.000Z',
  websiteConfig: defaultWebsiteConfig,
  isOwnerVerified: true,
  createdAt: '2026-01-15T10:00:00.000Z',
  categories: [],
  dishes: []
};

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    tenants: [SAMPLE_TENANT],
    activeTenant: SAMPLE_TENANT,
    activeTenantId: 'sri-harivansh',
    switchTenant: vi.fn(),
    createTenant: vi.fn(),
    suspendTenant: vi.fn(),
    reactivateTenant: vi.fn(),
    deleteTenant: vi.fn(),
    updateTenant: vi.fn(),
    updateTenantFeatureEntitlements: vi.fn(),
    auditLogs: [],
    logAuditEvent: vi.fn(),
    isFirestoreConnected: true,
    triggerManualFirestoreSync: vi.fn().mockResolvedValue(undefined),
    dishes: [],
    categories: [],
    isCameraAndQrLocked: true,
    setCameraAndQrLock: vi.fn()
  })
}));

vi.mock('../components/superadmin/PlatformFlowchartsView', () => ({
  PlatformFlowchartsView: () => <div>Flowcharts</div>
}));
vi.mock('../components/superadmin/TestCredentialsManagerView', () => ({
  TestCredentialsManagerView: () => <div>Credentials</div>
}));
vi.mock('../components/superadmin/ZeroDaySecurityAuditPanel', () => ({
  ZeroDaySecurityAuditPanel: () => <div>Security</div>
}));
vi.mock('../components/admin/SuperAdminDesignStudio', () => ({
  SuperAdminDesignStudio: () => <div>Design Studio</div>
}));
vi.mock('../components/admin/DynamicTableQrRenderer', () => ({
  DynamicTableQrRenderer: () => <div>Table QR</div>
}));
vi.mock('../components/admin/super-admin/SuperAdminDesignDocsView', () => ({
  SuperAdminDesignDocsView: () => <div>Design Docs</div>
}));
vi.mock('../components/pwa/ServiceWorkerHealthCheck', () => ({
  ServiceWorkerHealthCheck: () => <div>SW Health</div>
}));

describe('Super Admin Monochrome System Completion Report', () => {
  beforeEach(() => {
    firebaseSpies.testFirestoreConnection.mockReset();
    firebaseSpies.testFirestoreConnection.mockResolvedValue(true);
    vi.restoreAllMocks();
  });

  it('opens System Completion Report from the Super Admin Panel tab bar', async () => {
    render(
      <MemoryRouter>
        <SuperAdminTab />
      </MemoryRouter>
    );

    const reportTabBtn = screen.getByRole('button', { name: /System Completion Report/i });
    expect(reportTabBtn).toBeInTheDocument();
    fireEvent.click(reportTabBtn);

    expect(
      await screen.findByText('System Completion & Readiness Report')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Not Working Completely \/ Partial & External Dependencies/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Complete & Verified Modules/i)).toBeInTheDocument();
  });

  it('enforces strictly black-and-white monochrome palette inside the report container', () => {
    render(<SuperAdminCompletionReport />);
    const root = screen.getByTestId('superadmin-completion-report');
    const html = root.outerHTML;

    const forbiddenColorPattern =
      /\b(bg|text|border)-(red|rose|pink|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia)-|#2563EB|#EBF3FA|#DCE9F6|#12161C/i;
    expect(html).not.toMatch(forbiddenColorPattern);
    expect(root.className).toContain('bg-white');
    expect(root.className).toContain('text-black');
    expect(root.className).toContain('border-black');
  });

  it('filters between Complete Only, Incomplete/Partial Only, and Search query', () => {
    render(<SuperAdminCompletionReport />);

    const completeOnlyBtn = screen.getByRole('button', { name: /Complete Only/i });
    fireEvent.click(completeOnlyBtn);
    expect(screen.getByText(/Complete & Verified Modules/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Not Working Completely \/ Partial & External Dependencies/i)
    ).not.toBeInTheDocument();

    const incompleteOnlyBtn = screen.getByRole('button', {
      name: /Incomplete \/ Partial Only/i
    });
    fireEvent.click(incompleteOnlyBtn);
    expect(
      screen.getByText(/Not Working Completely \/ Partial & External Dependencies/i)
    ).toBeInTheDocument();
    expect(screen.queryByText(/Complete & Verified Modules/i)).not.toBeInTheDocument();

    const allBtn = screen.getByRole('button', { name: /^All \(/i });
    fireEvent.click(allBtn);

    const searchInput = screen.getByLabelText('Search completion report');
    fireEvent.change(searchInput, { target: { value: 'Razorpay' } });
    expect(
      screen.getByText(/Live Payment Gateway Auto-Capture & Webhooks/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Kitchen Display System \(KDS\) Priority SLA/i)
    ).not.toBeInTheDocument();
  });

  it('runs live runtime verification probes cleanly and renders PASS/AUTH_REQ results', async () => {
    const fetchMock = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.includes('/api/admin/users')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<SuperAdminCompletionReport />);

    const runBtn = screen.getByRole('button', { name: /Run Live Probes/i });
    fireEvent.click(runBtn);

    await waitFor(() => {
      expect(firebaseSpies.testFirestoreConnection).toHaveBeenCalledTimes(1);
    });

    expect(await screen.findByText(/RBAC guard active \(HTTP 401\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Firestore read check succeeded/i)).toBeInTheDocument();
    expect(screen.getAllByText('PASS').length).toBeGreaterThanOrEqual(6);
    expect(screen.getByText('AUTH_REQ')).toBeInTheDocument();
  });

  it('copies markdown summary report to clipboard', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    render(<SuperAdminCompletionReport />);

    const copyBtn = screen.getByRole('button', { name: /Copy Markdown/i });
    fireEvent.click(copyBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain('# System Completion & Readiness Report');
    expect(copied).toContain('## Complete & Working');
    expect(copied).toContain('## Not Working Completely / Partial / External Dependencies');
    expect(buildMarkdownReport(COMPLETION_REPORT_ITEMS, [])).toContain('Razorpay / Stripe');
  });
});
