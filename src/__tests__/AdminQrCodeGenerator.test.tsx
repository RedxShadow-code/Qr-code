import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QrCodeGeneratorUtility } from '../components/admin/QrCodeGeneratorUtility';

const mockGenerateQrDataUrl = vi.fn().mockResolvedValue('data:image/png;base64,FAKE_QR_PNG');
const mockGenerateQrSvg = vi.fn().mockResolvedValue('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const mockDownloadQrCodePng = vi.fn().mockResolvedValue(undefined);

vi.mock('../utils/qrUtils', async () => {
  const actual = await vi.importActual<typeof import('../utils/qrUtils')>('../utils/qrUtils');
  return {
    ...actual,
    generateQrDataUrl: (...args: any[]) => mockGenerateQrDataUrl(...args),
    generateQrSvg: (...args: any[]) => mockGenerateQrSvg(...args),
    downloadQrCodePng: (...args: any[]) => mockDownloadQrCodePng(...args)
  };
});

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: {
      id: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      slug: 'sri-harivansh',
      websiteConfig: {
        primaryColor: '#1E3D2F',
        secondaryColor: '#E06D14'
      }
    },
    floors: [
      {
        id: 'floor-main',
        name: 'Main Dining Hall',
        level: 'Ground',
        tables: ['01', '02', 'VIP-1'],
        capacity: 12
      },
      {
        id: 'floor-rooftop',
        name: 'Rooftop Terrace',
        level: 'Terrace',
        tables: ['RT-01'],
        capacity: 4
      }
    ],
    logoUrl: '',
    restaurantName: 'Sri Harivansh Kitchens',
    isTableBlockedForOrders: (tbl?: string | null) =>
      tbl === '02'
        ? { blocked: true, status: 'closed' as const, reason: 'Table 02 is closed.' }
        : { blocked: false }
  })
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  })
}));

describe('Admin QR Code Generator Utility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock-svg');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    }
  });

  it('generates unique brand-styled QR codes for specific dining tables and regenerates unique QR tokens', async () => {
    render(<QrCodeGeneratorUtility />);

    expect(screen.getByText('QR Code Generator')).toBeInTheDocument();

    const urlNode = screen.getByTestId('qr-generated-url');
    const initialUrl = urlNode.textContent || '';
    expect(initialUrl).toContain('table=01');
    expect(initialUrl).toContain('qrRef=QR-');

    await waitFor(() => {
      expect(mockGenerateQrDataUrl).toHaveBeenCalledWith(
        expect.stringContaining('table=01'),
        expect.objectContaining({ color: '#1E3D2F' })
      );
    });

    // Switch brand ink color and select Table VIP-1
    fireEvent.click(screen.getByRole('button', { name: /Brand Secondary/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Table VIP-1$/i }));

    await waitFor(() => {
      expect(screen.getByTestId('qr-generated-url').textContent).toContain('table=VIP-1');
      expect(mockGenerateQrDataUrl).toHaveBeenCalledWith(
        expect.stringContaining('table=VIP-1'),
        expect.objectContaining({ color: '#E06D14' })
      );
    });

    // Regenerate unique ID
    const beforeTokenUrl = screen.getByTestId('qr-generated-url').textContent;
    fireEvent.click(screen.getByRole('button', { name: /Regenerate Unique ID/i }));
    const afterTokenUrl = screen.getByTestId('qr-generated-url').textContent;
    expect(afterTokenUrl).not.toEqual(beforeTokenUrl);
  });

  it('supports service areas (custom and preset) and downloads both PNG and SVG', async () => {
    render(<QrCodeGeneratorUtility />);

    // Switch to Service Area mode
    fireEvent.click(screen.getByRole('button', { name: /Service Area/i }));
    fireEvent.click(screen.getByRole('button', { name: /Takeaway & Express Pickup/i }));

    await waitFor(() => {
      const encoded = screen.getByTestId('qr-generated-url').textContent || '';
      expect(encoded).toContain('area=PICKUP-01');
      expect(encoded).not.toContain('table=');
    });

    // Download raw PNG
    fireEvent.click(screen.getByRole('button', { name: /^Download PNG$/i }));
    await waitFor(() => {
      expect(mockDownloadQrCodePng).toHaveBeenCalledWith(
        expect.stringContaining('area=PICKUP-01'),
        expect.stringMatching(/Sri_Harivansh_Kitchens_Takeaway_Express_Pickup.*\.png$/),
        expect.any(Object)
      );
    });

    // Download SVG
    fireEvent.click(screen.getByRole('button', { name: /^Download SVG$/i }));
    await waitFor(() => {
      expect(mockGenerateQrSvg).toHaveBeenCalledWith(
        expect.stringContaining('area=PICKUP-01'),
        expect.any(Object)
      );
    });
  });

  it('shows closed table status badge in quick export registry and filters by search query', () => {
    render(<QrCodeGeneratorUtility />);

    const registryTable = screen.getByRole('table');
    expect(within(registryTable).getByText('Closed')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Filter tables and service areas/i);
    fireEvent.change(searchInput, { target: { value: 'Rooftop' } });

    expect(within(registryTable).getByText(/Table RT-01/i)).toBeInTheDocument();
    expect(within(registryTable).queryByText(/Table VIP-1/i)).not.toBeInTheDocument();
  });

  it('triggers window.print() with POS thermal printing CSS classes when Print to Thermal is clicked', async () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(<QrCodeGeneratorUtility />);

    await waitFor(() => {
      expect(mockGenerateQrDataUrl).toHaveBeenCalledWith(
        expect.stringContaining('table=01'),
        expect.objectContaining({ color: '#000000' })
      );
    });

    const thermalSlip = screen.getByTestId('qr-thermal-print-label');
    expect(thermalSlip).toHaveClass('thermal-print-slip');
    expect(thermalSlip).toHaveClass('printable-receipt-target');
    expect(within(thermalSlip).getByText('Table 01')).toBeInTheDocument();

    // Toggle 80mm preview mode
    fireEvent.click(screen.getByTestId('qr-thermal-preview-toggle'));
    expect(thermalSlip).toHaveClass('thermal-preview-container');

    // Trigger POS thermal print
    fireEvent.click(screen.getByTestId('qr-print-thermal-btn'));
    expect(printSpy).toHaveBeenCalledTimes(1);

    printSpy.mockRestore();
  });
});
