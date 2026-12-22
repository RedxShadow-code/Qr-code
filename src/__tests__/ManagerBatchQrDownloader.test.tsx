import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  buildTableQrCsvManifest,
  buildZipArchive,
  crc32,
  escapeHtml,
  getTenantInitials,
  sanitizeFilenameSegment
} from '../utils/batchQrDownloader';
import { ManagerQrTableGenerator } from '../components/manager/ManagerQrTableGenerator';
import { BatchQrPrintModal } from '../components/admin/BatchQrPrintModal';

vi.mock('../utils/qrUtils', async () => {
  const actual = await vi.importActual<typeof import('../utils/qrUtils')>('../utils/qrUtils');
  return {
    ...actual,
    generateQrDataUrl: vi.fn().mockResolvedValue('data:image/png;base64,MOCKQRDATA')
  };
});

const menuMock = vi.hoisted(() => ({
  restaurantName: 'Spice Courtyard',
  restaurantTagline: 'Freshly crafted dining',
  logoUrl: '',
  activeTenant: {
    id: 'spice-courtyard',
    slug: 'spice-courtyard',
    name: 'Spice Courtyard'
  },
  floors: [
    { id: 'main', name: 'Main Hall', tables: ['01', '02', '03'] },
    { id: 'roof', name: 'Rooftop', tables: ['R1', 'R2'] }
  ],
  addTableToFloor: vi.fn(),
  removeTableFromFloor: vi.fn(),
  generateTablesForFloor: vi.fn(),
  dishes: [
    { id: 'd1', name: 'Grilled Chicken Bowl', tags: ['Non-Veg', 'Gluten-Free'] }
  ],
  contactPhone: '',
  whatsappNumber: '',
  currencySymbol: '₹'
}));

vi.mock('../context/MenuContext', () => ({
  useMenu: () => menuMock
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  })
}));

vi.mock('../context/ConfirmDialogContext', () => ({
  useConfirmDialog: () => ({ confirm: vi.fn().mockResolvedValue(true) })
}));

describe('Manager Table QR Batch Downloader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('produces valid ZIP binary headers, CRC32 checksums, and safe filenames', () => {
    expect(sanitizeFilenameSegment('Rooftop / VIP #1!')).toBe('Rooftop_VIP_1');
    expect(escapeHtml('<script>"test" & \'x\'</script>')).toBe(
      '&lt;script&gt;&quot;test&quot; &amp; &#39;x&#39;&lt;/script&gt;'
    );
    expect(getTenantInitials('Spice Courtyard')).toBe('SC');
    expect(getTenantInitials('Tandoor')).toBe('TA');
    expect(getTenantInitials('')).toBe('QR');

    // Standard CRC-32 test vector: "123456789" -> 0xCBF43926
    const vector = new TextEncoder().encode('123456789');
    expect(crc32(vector)).toBe(0xcbf43926);

    const payload = new TextEncoder().encode('hello-table-qr');
    const zip = buildZipArchive([{ name: 'table_01.txt', data: payload }]);
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);

    // Local file header signature: PK\x03\x04
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // Contains central directory signature somewhere after header
    const hasCentralDir = Array.from({ length: zip.length - 4 }, (_, i) => view.getUint32(i, true)).includes(
      0x02014b50
    );
    expect(hasCentralDir).toBe(true);
    // Ends with EOCD signature: PK\x05\x06 at length - 22
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    // Entry count = 1
    expect(view.getUint16(zip.length - 12, true)).toBe(1);
  });

  it('generates RFC-4180 CSV manifests for dining tables', () => {
    const csv = buildTableQrCsvManifest(
      [
        { tableNumber: '01', floorId: 'main', floorName: 'Main Hall' },
        { tableNumber: 'R1', floorId: 'roof', floorName: 'Rooftop, East' }
      ],
      {
        restaurantName: 'Spice Courtyard',
        tenantSlug: 'spice-courtyard',
        baseUrl: 'https://menu.example.com',
        route: 'menu'
      }
    );

    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe('Table Number,Floor,Route,Scan URL');
    expect(lines[1]).toContain('01,Main Hall,menu,https://menu.example.com');
    expect(lines[2]).toContain('"Rooftop, East"');
  });

  it('supports table search, multi-select targeting, and batch download controls in ManagerQrTableGenerator', async () => {
    render(<ManagerQrTableGenerator />);

    // Default monogram uses dynamic tenant initials ("SC") instead of hardcoded "SH"
    await waitFor(() => {
      expect(screen.getByText('SC')).toBeInTheDocument();
    });
    expect(screen.getByTestId('manager-qr-batch-zip-btn')).toHaveTextContent('Download All ZIP (5)');

    // Search filters visible tables
    const searchInput = screen.getByTestId('manager-qr-table-search');
    fireEvent.change(searchInput, { target: { value: 'R1' } });
    expect(screen.getByText('T-R1')).toBeInTheDocument();
    expect(screen.queryByText('T-01')).not.toBeInTheDocument();

    // Selecting visible targets only R1
    fireEvent.click(screen.getByRole('button', { name: 'Select Visible' }));
    expect(screen.getByTestId('manager-qr-batch-zip-btn')).toHaveTextContent('Download ZIP (1 Selected)');
    expect(screen.getByText(/Batch Table QR Downloader — 1 Table Targeted/i)).toBeInTheDocument();

    // Clear selection returns to all 5 dining tables
    fireEvent.click(screen.getByRole('button', { name: /Clear \(1\)/i }));
    expect(screen.getByTestId('manager-qr-batch-zip-btn')).toHaveTextContent('Download All ZIP (5)');
    expect(screen.getByTestId('manager-qr-batch-pngs-btn')).toBeInTheDocument();
    expect(screen.getByTestId('manager-qr-batch-html-btn')).toBeInTheDocument();
    expect(screen.getByTestId('manager-qr-batch-csv-btn')).toBeInTheDocument();
  });

  it('uses tenant-dynamic branding/dietary badges and exposes ZIP, A4 Sheet, and CSV in BatchQrPrintModal', async () => {
    render(<BatchQrPrintModal isOpen={true} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(screen.getByTestId('batch-modal-zip-btn')).toBeInTheDocument();
    });
    expect(screen.getByTestId('batch-modal-html-btn')).toBeInTheDocument();
    expect(screen.getByTestId('batch-modal-csv-btn')).toBeInTheDocument();

    // Must NOT leak hardcoded Sri Harivansh / Ahimsa Veg / fake phone for a non-veg tenant
    expect(screen.queryByText(/Ahimsa Veg/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/No Onion\/Garlic/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sri Harivansh/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/\+91 98765 43210/)).not.toBeInTheDocument();

    // Custom standee footer overrides dietary chips cleanly
    fireEvent.change(screen.getByLabelText('Custom standee footer text'), {
      target: { value: 'Happy Hour 4-7 PM Daily' }
    });
    await waitFor(() => {
      expect(screen.getAllByText('Happy Hour 4-7 PM Daily').length).toBeGreaterThan(0);
    });
  });
});
