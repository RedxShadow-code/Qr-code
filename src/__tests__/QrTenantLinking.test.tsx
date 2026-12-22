import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
import { buildQrTargetUrl, parseQrScannedPayload } from '../utils/qrUtils';
import { buildTableMenuAccessUrl } from '../utils/tableQrUtility';
import { resolveActiveTenantFromLocation } from '../utils/tenantIsolation';

const mockActiveTenant = {
  id: 'tenant-spice-99',
  slug: 'spice-garden',
  name: 'Spice Garden Kitchen',
  subdomain: 'spice-garden',
  customDomain: 'menu.spicegarden.in',
  featureEntitlements: { qrScanner: true }
};

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    logoUrl: '/logo.png',
    restaurantName: mockActiveTenant.name,
    restaurantTagline: 'Fresh Regional Kitchen',
    isCameraAndQrLocked: false,
    activeTenant: mockActiveTenant
  })
}));

vi.mock('../components/QRScannerModal', () => ({
  QRScannerModal: () => null
}));

import { QRCodeModal } from '../components/QRCodeModal';

/**
 * Encodes a URL using the real `qrcode` library, rasterizes modules into an RGBA buffer,
 * and decodes the image back using `jsqr` to prove 100% camera-scannable round-trip fidelity.
 */
function encodeAndDecodeQrRoundTrip(payload: string): string | null {
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'H' });
  const moduleCount = qr.modules.size;
  const quietZone = 4;
  const scale = 6;
  const size = (moduleCount + quietZone * 2) * scale;
  const data = new Uint8ClampedArray(size * size * 4);

  // Fill white background
  data.fill(255);

  for (let row = 0; row < moduleCount; row++) {
    for (let col = 0; col < moduleCount; col++) {
      if (qr.modules.get(row, col)) {
        for (let dy = 0; dy < scale; dy++) {
          for (let dx = 0; dx < scale; dx++) {
            const x = (col + quietZone) * scale + dx;
            const y = (row + quietZone) * scale + dy;
            const idx = (y * size + x) * 4;
            data[idx] = 0x1e;     // R (#1E3D2F)
            data[idx + 1] = 0x3d; // G
            data[idx + 2] = 0x2f; // B
            data[idx + 3] = 255;  // A
          }
        }
      }
    }
  }

  const decoded = jsQR(data, size, size);
  return decoded?.data ?? null;
}

describe('QR Code Multi-Tenant Auto-Linking & Round-Trip Verification', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true,
      configurable: true
    });
  });

  it('builds tenant-linked URLs using custom domain, subdomain, table, and floor', () => {
    const customUrl = buildQrTargetUrl({
      route: 'menu',
      tenant: 'spice-garden',
      customDomain: 'menu.spicegarden.in',
      tableNumber: '07',
      floor: 'Rooftop'
    });
    const parsedCustom = new URL(customUrl);
    expect(parsedCustom.hostname).toBe('menu.spicegarden.in');
    expect(parsedCustom.pathname).toBe('/menu');
    expect(parsedCustom.searchParams.get('tenant')).toBe('spice-garden');
    expect(parsedCustom.searchParams.get('table')).toBe('07');
    expect(parsedCustom.searchParams.get('floor')).toBe('Rooftop');

    const tableUrl = buildTableMenuAccessUrl({
      tableNumber: '12',
      floorName: 'Garden Deck',
      tenantSlug: 'royal-thali',
      subdomain: 'royal-thali',
      route: 'menu'
    });
    const parsedTable = new URL(tableUrl);
    expect(parsedTable.hostname).toContain('royal-thali.');
    expect(parsedTable.searchParams.get('tenant')).toBe('royal-thali');
    expect(parsedTable.searchParams.get('table')).toBe('12');
    expect(parsedTable.searchParams.get('floor')).toBe('Garden Deck');
  });

  it('round-trips a real generated QR matrix through jsQR with zero URL loss', () => {
    const url = buildTableMenuAccessUrl({
      tableNumber: 'T-14',
      floorName: 'Courtyard Level 1',
      tenantSlug: 'spice-garden',
      customDomain: 'menu.spicegarden.in',
      route: 'menu'
    });

    const decodedPayload = encodeAndDecodeQrRoundTrip(url);
    expect(decodedPayload).toBe(url);

    const parsed = parseQrScannedPayload(decodedPayload!);
    expect(parsed.isValid).toBe(true);
    expect(parsed.tenant).toBe('spice-garden');
    expect(parsed.table).toBe('T-14');
    expect(parsed.floor).toBe('Courtyard Level 1');
    expect(parsed.route).toBe('menu');
  });

  it('extracts tenant slug from /qr/:slug, /menu/:slug, /m/:slug, /r/:slug, subdomains, and relative URLs', () => {
    expect(parseQrScannedPayload('https://foodiebite.app/qr/kashi-rasoi?table=05')).toMatchObject({
      isValid: true,
      tenant: 'kashi-rasoi',
      table: '05',
      route: 'qr/kashi-rasoi'
    });

    expect(parseQrScannedPayload('https://foodiebite.app/menu/deccan-spice?table=09&floor=Terrace')).toMatchObject({
      isValid: true,
      tenant: 'deccan-spice',
      table: '09',
      floor: 'Terrace',
      route: 'menu/deccan-spice'
    });

    expect(parseQrScannedPayload('https://foodiebite.app/m/malabar-bay?table=03')).toMatchObject({
      isValid: true,
      tenant: 'malabar-bay',
      table: '03',
      route: 'm/malabar-bay'
    });

    expect(parseQrScannedPayload('https://braj-bhog.foodiebite.app/welcome?table=02')).toMatchObject({
      isValid: true,
      tenant: 'braj-bhog',
      table: '02',
      route: 'welcome'
    });

    expect(parseQrScannedPayload('/menu/jaipur-haveli?table=11&floor=Hall')).toMatchObject({
      isValid: true,
      tenant: 'jaipur-haveli',
      table: '11',
      floor: 'Hall',
      route: 'menu/jaipur-haveli'
    });
  });

  it('resolves active tenant from QR path routes and branded subdomains on page load', () => {
    const cases: Array<{ href: string; expected: string }> = [
      { href: 'https://foodiebite.app/qr/spice-garden?table=04', expected: 'spice-garden' },
      { href: 'https://foodiebite.app/menu/lotus-cafe', expected: 'lotus-cafe' },
      { href: 'https://foodiebite.app/m/vedic-bowl', expected: 'vedic-bowl' },
      { href: 'https://foodiebite.app/r/old-route', expected: 'old-route' },
      { href: 'https://awadh-royal.foodiebite.app/welcome', expected: 'awadh-royal' },
      { href: 'https://foodiebite.app/welcome?tenant=query-tenant', expected: 'query-tenant' }
    ];

    for (const c of cases) {
      const parsed = new URL(c.href);
      Object.defineProperty(window, 'location', {
        value: parsed,
        writable: true,
        configurable: true
      });
      expect(resolveActiveTenantFromLocation('fallback-id')).toBe(c.expected);
    }
  });

  it('links QRCodeModal automatically to the active restaurant tenant and custom domain', async () => {
    render(<QRCodeModal isOpen={true} onClose={() => {}} initialTable="08" />);

    await waitFor(() => {
      expect(screen.getByText(/menu\.spicegarden\.in\/welcome/i)).toBeInTheDocument();
    });

    const urlNode = screen.getByText(/menu\.spicegarden\.in\/welcome/i);
    expect(urlNode.textContent).toContain('tenant=spice-garden');
    expect(urlNode.textContent).toContain('table=08');
  });
});
