import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SuperAdminTab } from '../components/admin/SuperAdminTab';
import { buildDynamicSitemapXml } from '../services/superAdminDatabaseService';
import type { TenantAccount } from '../data/tenantPresets';
import { defaultWebsiteConfig } from '../data/websiteConfigDefaults';

const dbServiceSpies = vi.hoisted(() => ({
  getSitemapConfig: vi.fn(),
  saveSitemapConfig: vi.fn(),
  listUsers: vi.fn(),
  updateUser: vi.fn(),
  listAdmins: vi.fn(),
  grantAdmin: vi.fn(),
  revokeAdmin: vi.fn(),
  listOrders: vi.fn(),
  updateOrderStatus: vi.fn(),
  listReservations: vi.fn(),
  createReservation: vi.fn(),
  updateReservationStatus: vi.fn(),
  deleteReservation: vi.fn(),
  listTableOccupancy: vi.fn(),
  updateTableOccupancy: vi.fn(),
  listStaffRoster: vi.fn(),
  upsertStaffMember: vi.fn(),
  deleteStaffMember: vi.fn(),
  getTenantMenu: vi.fn(),
  toggleDishStock: vi.fn(),
  listContentItems: vi.fn(),
  upsertContentItem: vi.fn(),
  deleteContentItem: vi.fn(),
  runEndpointProbe: vi.fn(),
}));

vi.mock('../services/superAdminDatabaseService', async () => {
  const actual = await vi.importActual<typeof import('../services/superAdminDatabaseService')>(
    '../services/superAdminDatabaseService'
  );
  return {
    ...actual,
    superAdminDatabaseService: dbServiceSpies,
  };
});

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

const SAMPLE_TENANTS: TenantAccount[] = [
  {
    id: 'sri-harivansh',
    slug: 'sri-harivansh',
    name: 'Sri Harivansh Kitchens',
    tagline: 'Sattvic Food. Pure Soul.',
    status: 'active',
    plan: 'pro',
    tableCount: 24,
    ownerEmail: 'owner.sriharivansh@gmail.com',
    ownerName: 'Acharya Harivansh',
    phone: '+91 98765 43210',
    whatsappNumber: '+91 98765 43210',
    qrScansCount: 120,
    menuViewsCount: 450,
    lastActive: '2026-11-19T10:00:00.000Z',
    websiteConfig: defaultWebsiteConfig,
    isOwnerVerified: true,
    createdAt: '2026-01-15T10:00:00.000Z',
    categories: [],
    dishes: [
      {
        id: 'd1',
        name: 'Dal Baati Churma',
        description: 'Classic Rajasthani baked wheat balls with lentils.',
        region: 'Rajasthan',
        category: ['main-course'],
        tags: ['Sattvic'],
        price: 220,
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        components: [],
        isAvailable: true,
      },
    ],
  },
];

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    tenants: SAMPLE_TENANTS,
    activeTenant: SAMPLE_TENANTS[0],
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
    setCameraAndQrLock: vi.fn(),
  }),
}));

// Lightweight child stubs so unrelated SuperAdmin tabs do not clutter unit assertions
vi.mock('../components/superadmin/PlatformFlowchartsView', () => ({
  PlatformFlowchartsView: () => <div>Flowcharts</div>,
}));
vi.mock('../components/superadmin/TestCredentialsManagerView', () => ({
  TestCredentialsManagerView: () => <div>Credentials</div>,
}));
vi.mock('../components/superadmin/ZeroDaySecurityAuditPanel', () => ({
  ZeroDaySecurityAuditPanel: () => <div>Security</div>,
}));
vi.mock('../components/admin/SuperAdminDesignStudio', () => ({
  SuperAdminDesignStudio: () => <div>Design Studio</div>,
}));
vi.mock('../components/admin/DynamicTableQrRenderer', () => ({
  DynamicTableQrRenderer: () => <div>Table QR</div>,
}));
vi.mock('../components/admin/super-admin/SuperAdminDesignDocsView', () => ({
  SuperAdminDesignDocsView: () => <div>Design Docs</div>,
}));
vi.mock('../components/pwa/ServiceWorkerHealthCheck', () => ({
  ServiceWorkerHealthCheck: () => <div>SW Health</div>,
}));

describe('Super Admin Top-Level Sitemap & Complete Backend DB Console', () => {
  beforeEach(() => {
    Object.values(dbServiceSpies).forEach(spy => spy.mockReset());
    dbServiceSpies.getSitemapConfig.mockResolvedValue({
      includeTenants: true,
      customPaths: [{ path: '/promo-sattvic', changefreq: 'weekly', priority: '0.9', label: 'Promo' }],
      updatedAt: '2026-11-19T10:00:00.000Z',
    });
    dbServiceSpies.saveSitemapConfig.mockImplementation(async cfg => ({
      ...cfg,
      updatedAt: '2026-11-19T12:00:00.000Z',
    }));
    dbServiceSpies.listUsers.mockResolvedValue([
      {
        uid: 'u-1',
        name: 'Acharya Owner',
        email: 'owner.sriharivansh@gmail.com',
        role: 'owner',
        tenantId: 'sri-harivansh',
        status: 'active',
      },
    ]);
    dbServiceSpies.getTenantMenu.mockResolvedValue({
      categories: [{ id: 'main', name: 'Main Course' }],
      dishes: [{ id: 'dish-dal', name: 'Dal Baati Churma', price: 220, category: 'main', isAvailable: true }],
    });
    dbServiceSpies.toggleDishStock.mockResolvedValue({
      id: 'dish-dal',
      name: 'Dal Baati Churma',
      price: 220,
      category: 'main',
      isAvailable: false,
    });
    dbServiceSpies.runEndpointProbe.mockResolvedValue({
      status: 200,
      ok: true,
      latencyMs: 14,
      payload: { status: 'healthy', database: 'connected' },
    });
  });

  it('generates valid XML sitemap including active tenants and custom paths', () => {
    const xml = buildDynamicSitemapXml('https://foodiebite.app', SAMPLE_TENANTS, {
      includeTenants: true,
      customPaths: [{ path: '/festive-thali', changefreq: 'daily', priority: '0.9' }],
      updatedAt: '2026-11-19T00:00:00.000Z',
    });

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<loc>https://foodiebite.app/menu?tenant=sri-harivansh</loc>');
    expect(xml).toContain('<loc>https://foodiebite.app/festive-thali</loc>');
  });

  it('renders Sitemap & SEO as a dedicated top-level Super Admin option with interactive route & XML controls', async () => {
    render(
      <MemoryRouter>
        <SuperAdminTab />
      </MemoryRouter>
    );

    const sitemapTabBtn = screen.getByRole('button', { name: /Sitemap & SEO/i });
    expect(sitemapTabBtn).toBeInTheDocument();
    fireEvent.click(sitemapTabBtn);

    expect(await screen.findByText('Platform Sitemap & Search Engine Architecture')).toBeInTheDocument();
    const preview = screen.getByTestId('sitemap-code-preview');
    expect(preview.textContent).toContain('/menu?tenant=sri-harivansh');

    // Add a custom route and verify saveSitemapConfig persistence
    const pathInput = screen.getByPlaceholderText('/menu?tenant=royal-biryani');
    fireEvent.change(pathInput, { target: { value: '/diwali-feast' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Custom URL to \/sitemap\.xml/i }));

    await waitFor(() => {
      expect(dbServiceSpies.saveSitemapConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          includeTenants: true,
          customPaths: expect.arrayContaining([
            expect.objectContaining({ path: '/diwali-feast' }),
          ]),
        })
      );
    });
  });

  it('renders Complete Backend & DB Console as a top-level Super Admin tab covering all backend collections and API probes', async () => {
    render(
      <MemoryRouter>
        <SuperAdminTab />
      </MemoryRouter>
    );

    const dbConsoleBtn = screen.getByRole('button', { name: /Backend & DB Console/i });
    expect(dbConsoleBtn).toBeInTheDocument();
    fireEvent.click(dbConsoleBtn);

    expect(await screen.findByText('Complete Backend & Database Command Console')).toBeInTheDocument();
    expect(await screen.findByText('Acharya Owner')).toBeInTheDocument();

    // Switch to Menu & 86 Stock and toggle a dish out of stock
    fireEvent.click(screen.getByRole('button', { name: /Menu & 86 Stock/i }));
    const toggleBtn = await screen.findByRole('button', { name: /In Stock \(Click to 86\)/i });
    fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(dbServiceSpies.toggleDishStock).toHaveBeenCalledWith('sri-harivansh', 'dish-dal', false);
    });

    // Switch to Backend API Runner and inspect health probe payload
    fireEvent.click(screen.getByRole('button', { name: /Backend API Runner/i }));
    await waitFor(() => {
      expect(dbServiceSpies.runEndpointProbe).toHaveBeenCalledWith('/api/health', 'GET');
    });
    expect(await screen.findByText(/HTTP 200 · 14ms/i)).toBeInTheDocument();
  });
});
