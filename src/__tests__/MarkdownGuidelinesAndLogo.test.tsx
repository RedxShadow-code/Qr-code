import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseMarkdownGuidelines,
  getMasterDesignSystemGuidelines,
  auditComplianceAgainstGuidelines,
  type ComplianceAuditTarget,
} from '../utils/markdownGuidelinesParser';
import { FoodBiteLogo } from '../components/common/FoodBiteLogo';
import { FoodieBiteLogo } from '../components/common/FoodieBiteLogo';
import { PageLoadingFallback } from '../components/PageLoadingFallback';
import { Footer } from '../components/Footer';
import { SEED_TENANTS } from '../data/tenantPresets';

const sriHarivanshTenant = SEED_TENANTS.find((t) => t.slug === 'sri-harivansh')!;

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: sriHarivanshTenant,
    restaurantName: sriHarivanshTenant.name,
    restaurantTagline: sriHarivanshTenant.tagline,
    logoUrl: '/logo.png',
    brandHeroTitle: sriHarivanshTenant.websiteConfig.heroTitle,
    whatsappNumber: sriHarivanshTenant.whatsappNumber,
    contactPhone: sriHarivanshTenant.phone,
    websiteConfig: sriHarivanshTenant.websiteConfig,
  }),
  useOptionalMenu: () => null,
}));

vi.mock('../context/AuthContext', () => ({
  useOptionalAuth: () => null,
  isSuperAdminEmailAddress: () => false,
}));

describe('Markdown Formatting & Guideline Parser + Application Compliance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('parses STAFF_FRONTEND_ARCHITECTURE_AND_DESIGN_SYSTEM.md into sections, priority rules, 50-900 shade table, and constraints', () => {
    const parsed = getMasterDesignSystemGuidelines();

    expect(parsed.title).toContain('Staff Frontend Engineering & Design System Handbook');
    expect(parsed.metadata['Scope']).toContain('Multi-Tenant SaaS Design Systems');
    expect(parsed.priorityHierarchy.length).toBe(5);
    expect(parsed.priorityHierarchy[0].title).toContain('Correctness & Tenant Isolation');

    expect(parsed.colorShades.map((s) => s.shade)).toEqual([
      '50', '100', '200', '300', '400', '500', '600', '700', '800', '900',
    ]);

    expect(parsed.formattingConstraints.surfaceBudget.neutralPercent).toBe(60);
    expect(parsed.formattingConstraints.surfaceBudget.structuralPercent).toBe(30);
    expect(parsed.formattingConstraints.surfaceBudget.accentPercent).toBe(10);
    expect(parsed.formattingConstraints.touchTargetMinMobilePx).toBe(44);
    expect(parsed.formattingConstraints.mobileStickyCeilingPercent).toBe(15);
    expect(parsed.formattingConstraints.topBarMaxZones).toBe(3);
    expect(parsed.formattingConstraints.requireTabularNums).toBe(true);
    expect(parsed.formattingConstraints.supportedCurrencies).toEqual(
      expect.arrayContaining(['INR', 'USD', 'EUR', 'GBP', 'IRR', 'IRT'])
    );
    expect(parsed.formattingConstraints.bannedExternalHosts).toEqual(
      expect.arrayContaining(['unsplash.com', 'picsum.photos'])
    );
    expect(parsed.summary.mandatoryCount).toBeGreaterThan(5);
    expect(parsed.summary.prohibitedCount).toBeGreaterThan(4);
  });

  it('parses arbitrary custom Markdown guideline documents accurately', () => {
    const sampleMd = `
# Product UI Constitution

**Status**: Enforced

## 1. Visual Tokens & Rules
1. **Strict Typography**: Always use \`tabular-nums\` on billing metrics.
2. **Banned Accents**: Never apply \`border-l-4\` stripes to summary cards.

| Shade | Intent | Contrast Guidance |
| :--- | :--- | :--- |
| **50** | Soft tint | Dark 900 text |
| **600** | Primary CTA | White text |
`;

    const parsed = parseMarkdownGuidelines(sampleMd);
    expect(parsed.title).toBe('Product UI Constitution');
    expect(parsed.metadata['Status']).toBe('Enforced');
    expect(parsed.sections).toHaveLength(1);
    expect(parsed.rules).toHaveLength(2);
    expect(parsed.rules[0].severity).toBe('mandatory');
    expect(parsed.rules[1].severity).toBe('prohibited');
    expect(parsed.colorShades).toHaveLength(2);
    expect(parsed.formattingConstraints.bannedCssPatterns).toContain('border-l-4');
  });

  it('verifies strict application source compliance across core UI, logo, landing, and HTML config files', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const targets: ComplianceAuditTarget[] = [
      {
        name: 'src/components/common/FoodBiteLogo.tsx',
        kind: 'component',
        containsLogo: true,
        content: fs.readFileSync(path.join(rootDir, 'src/components/common/FoodBiteLogo.tsx'), 'utf-8'),
      },
      {
        name: 'src/components/common/FoodieBiteLogo.tsx',
        kind: 'component',
        containsLogo: true,
        content: fs.readFileSync(path.join(rootDir, 'src/components/common/FoodieBiteLogo.tsx'), 'utf-8'),
      },
      {
        name: 'src/components/Footer.tsx',
        kind: 'component',
        containsLogo: true,
        content: fs.readFileSync(path.join(rootDir, 'src/components/Footer.tsx'), 'utf-8'),
      },
      {
        name: 'src/pages/WelcomeLanding.tsx',
        kind: 'page',
        isPublicSurface: true,
        containsLogo: true,
        content: fs.readFileSync(path.join(rootDir, 'src/pages/WelcomeLanding.tsx'), 'utf-8'),
      },
      {
        name: 'src/pages/ProductLanding.tsx',
        kind: 'page',
        isPublicSurface: true,
        containsPriceOrMetric: true,
        content: fs.readFileSync(path.join(rootDir, 'src/pages/ProductLanding.tsx'), 'utf-8'),
      },
      {
        name: 'src/pages/Journal.tsx',
        kind: 'page',
        isPublicSurface: true,
        content: fs.readFileSync(path.join(rootDir, 'src/pages/Journal.tsx'), 'utf-8'),
      },
      {
        name: 'src/components/PageLoadingFallback.tsx',
        kind: 'component',
        containsLogo: true,
        content: fs.readFileSync(path.join(rootDir, 'src/components/PageLoadingFallback.tsx'), 'utf-8'),
      },
      {
        name: 'src/components/demo/DemoTopNavBar.tsx',
        kind: 'component',
        containsLogo: true,
        content: fs.readFileSync(path.join(rootDir, 'src/components/demo/DemoTopNavBar.tsx'), 'utf-8'),
      },
      {
        name: 'index.html',
        kind: 'html',
        isPublicSurface: true,
        content: fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8'),
      },
    ];

    const report = auditComplianceAgainstGuidelines(targets);
    expect(report.violations.filter((v) => v.severity === 'error')).toEqual([]);
    expect(report.compliant).toBe(true);
    expect(report.passedTargets).toBe(targets.length);
  });

  it('stores primary user logo as a balanced square PNG and configures index.html & manifests cleanly', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const logoPath = path.join(rootDir, 'public/logo.png');
    const logoBuffer = fs.readFileSync(logoPath);

    // Verify valid PNG magic bytes
    expect(logoBuffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true);
    // Read IHDR width and height (big-endian uint32 at bytes 16..24)
    const width = logoBuffer.readUInt32BE(16);
    const height = logoBuffer.readUInt32BE(20);
    expect(width).toBe(height);
    expect(width).toBeGreaterThanOrEqual(512);

    const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf-8');
    expect(html).toContain('href="/logo.png"');
    expect(html).toContain('href="/apple-touch-icon.png"');

    const manifestJson = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/manifest.json'), 'utf-8'));
    expect(manifestJson.icons.some((icon: { src: string }) => icon.src === '/logo.png')).toBe(true);

    const manifestWeb = JSON.parse(fs.readFileSync(path.join(rootDir, 'public/manifest.webmanifest'), 'utf-8'));
    expect(manifestWeb.icons.some((icon: { src: string }) => icon.src === '/logo.png')).toBe(true);
  });

  it('renders FoodBiteLogo, FoodieBiteLogo, and Footer with aligned square logo framing and zero SAAS pill clutter', () => {
    const { container } = render(
      <MemoryRouter>
        <FoodBiteLogo size="md" />
        <FoodieBiteLogo size="md" showTagline={false} />
        <Footer />
      </MemoryRouter>
    );

    const imgs = Array.from(container.querySelectorAll('img'));
    expect(imgs.length).toBeGreaterThanOrEqual(3);
    imgs.forEach((img) => {
      expect(img.getAttribute('src')).toBe('/logo.png');
      expect(img.getAttribute('width')).toBeTruthy();
      expect(img.getAttribute('height')).toBeTruthy();
      expect(img.className).toContain('object-contain');
      expect(img.className).toContain('rounded-full');
      expect(img.parentElement?.className).toContain('aspect-square');
    });

    expect(screen.queryByText('SAAS')).not.toBeInTheDocument();
  });

  it('renders PageLoadingFallback with accessible status semantics, square /logo.png framing, and SVG fallback on load error', () => {
    render(
      <PageLoadingFallback
        fullScreen
        message="Verifying security privileges..."
        sublabel="Checking role permissions"
      />
    );

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(status.getAttribute('aria-label')).toContain('Verifying security privileges...');

    const img = screen.getByRole('img', { name: /food bite logo/i });
    expect(img).toHaveAttribute('src', '/logo.png');
    expect(img).toHaveAttribute('width', '64');
    expect(img).toHaveAttribute('height', '64');
    expect(img.className).toContain('object-contain');
    expect(img.className).toContain('rounded-full');
    expect(img.parentElement?.className).toContain('aspect-square');

    // Verify graceful fallback when logo image fails to load
    fireEvent.error(img);
    expect(screen.queryByRole('img', { name: /food bite logo/i })).not.toBeInTheDocument();
    expect(status.querySelector('svg')).not.toBeNull();
  });

  it('aligns Navbar anchor targets, App QR context params, and RoleRouteGuard tenant isolation rules with WEBSITE_FLOW_AND_PAGE_CONNECTIONS.md', () => {
    const rootDir = path.resolve(__dirname, '../..');
    const navbarSrc = fs.readFileSync(path.join(rootDir, 'src/components/Navbar.tsx'), 'utf-8');
    const landingSrc = fs.readFileSync(path.join(rootDir, 'src/pages/ProductLanding.tsx'), 'utf-8');
    const appSrc = fs.readFileSync(path.join(rootDir, 'src/App.tsx'), 'utf-8');
    const guardSrc = fs.readFileSync(path.join(rootDir, 'src/components/auth/RoleRouteGuard.tsx'), 'utf-8');
    const flowDoc = fs.readFileSync(path.join(rootDir, 'WEBSITE_FLOW_AND_PAGE_CONNECTIONS.md'), 'utf-8');

    const simulatorSrc = fs.readFileSync(path.join(rootDir, 'src/components/landing/LandingInteractiveSimulator.tsx'), 'utf-8');
    expect(navbarSrc).not.toContain("handleAnchorClick('key-features')");
    expect(navbarSrc).toContain("handleAnchorClick('features')");
    expect(navbarSrc).toContain('aria-label="Return to previous page"');
    expect(landingSrc).toContain('id="features"');
    expect(landingSrc).toContain('LandingInteractiveSimulator');
    expect(simulatorSrc).toContain('id="demo"');

    // RootRedirect and AppContent diner QR parameter detection stay aligned
    expect(appSrc).toContain("routeSearchParams.get('tenant')");
    expect(appSrc).toContain("routeSearchParams.get('r')");
    expect(appSrc).toContain("routeSearchParams.get('table')");

    // Strict Super Admin tenant isolation preserved in both code and architecture doc
    expect(guardSrc).toContain('super_admin_tenant_isolation');
    expect(guardSrc).toContain('PageLoadingFallback');
    expect(flowDoc).toContain('super_admin_tenant_isolation');
  });
});
