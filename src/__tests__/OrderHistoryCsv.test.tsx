import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  buildOrdersAccountingCsv,
  computeOrderAccountingRow,
  escapeCsvCell,
} from '../utils/orderCsvExport';
import { OrderHistory } from '../components/orders/OrderHistory';
import type { DispatchOrder } from '../context/MenuContext';

const mockUserOrders = vi.hoisted(() => ({
  orders: [] as DispatchOrder[],
}));

vi.mock('../services/firebaseSyncService', () => ({
  fetchUserOrdersFromFirestore: vi.fn().mockImplementation(async () => mockUserOrders.orders),
  subscribeToUserOrders: vi.fn().mockImplementation((_uid: string, cb: (orders: DispatchOrder[]) => void) => {
    cb(mockUserOrders.orders);
    return () => {};
  }),
  saveOrderToFirestore: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'diner-1',
      name: 'Radha Raman',
      email: 'radha@sriharivansh.com',
      phone: '+91 98765 43210',
      role: 'user',
      isSuperAdmin: false,
      isVerified: true,
    },
    isAuthModalOpen: false,
    setIsAuthModalOpen: vi.fn(),
  }),
}));

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: { id: 'sri-harivansh', name: 'Sri Harivansh Kitchens' },
    restaurantName: 'Sri Harivansh Kitchens',
    currencySymbol: '₹',
    startOrderTracking: vi.fn(),
    whatsappNumber: '919999999999',
    dispatchOrders: mockUserOrders.orders,
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: vi.fn(),
    setIsCartOpen: vi.fn(),
  }),
}));

const toastSpies = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => toastSpies,
}));

vi.mock('../components/OrderTrackerModal', () => ({
  OrderTrackerModal: () => null,
}));

describe('Order History accounting CSV export & displayed table data', () => {
  beforeEach(() => {
    mockUserOrders.orders = [];
    toastSpies.success.mockReset();
    toastSpies.error.mockReset();
    toastSpies.info.mockReset();
    vi.restoreAllMocks();
  });

  it('escapes RFC-4180 CSV cells, neutralizes spreadsheet formula injection, and balances GST accounting fields', () => {
    expect(escapeCsvCell('Paneer, Extra "Ghee"')).toBe('"Paneer, Extra ""Ghee"""');
    expect(escapeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(escapeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell(420.5)).toBe('420.5');

    const sampleOrder: DispatchOrder = {
      id: 'SHK-9001',
      restaurantName: 'Sri Harivansh Kitchens',
      customerName: 'Ananya, VIP',
      phone: '+91 98111 22334',
      orderType: 'dine-in',
      tableNumber: 7,
      itemsSummary: '2x Shahi Thali, 1x Kesar Kheer',
      totalAmount: 1000,
      status: 'delivered',
      paymentMethod: 'UPI',
      paymentStatus: 'paid',
      createdAt: '2026-11-10T14:30:00.000Z',
    };

    const row = computeOrderAccountingRow(sampleOrder);
    expect(row.taxableSubtotal).toBe(950);
    expect(row.cgst).toBe(25);
    expect(row.sgst).toBe(25);
    expect(row.totalGst).toBe(50);
    expect(row.taxableSubtotal + row.cgst + row.sgst).toBe(row.grandTotal);
    expect(row.accountingClassification).toBe('Recognized Revenue');
    expect(row.itemCount).toBe(3);

    const csv = buildOrdersAccountingCsv([sampleOrder], { currencyCode: 'INR' });
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('Order ID,Order Date (ISO),Order Date (Local)');
    expect(csv).toContain('Taxable Subtotal,CGST (2.5%),SGST (2.5%),Total GST,Grand Total,Currency,Accounting Classification');
    expect(csv).toContain('SHK-9001');
    expect(csv).toContain('"Ananya, VIP"');
    expect(csv).toContain('950.00,25.00,25.00,50.00,1000.00,INR,Recognized Revenue');
  });

  it('exports strictly the currently displayed filtered table rows when Download CSV is clicked', async () => {
    mockUserOrders.orders = [
      {
        id: 'ORD-DONE-1',
        customerName: 'Radha Raman',
        phone: '+91 98765 43210',
        orderType: 'dine-in',
        tableNumber: 4,
        itemsSummary: '1x Royal Shahi Paneer',
        totalAmount: 500,
        status: 'delivered',
        paymentMethod: 'UPI',
        createdAt: '2026-11-10T12:00:00.000Z',
      },
      {
        id: 'ORD-VOID-2',
        customerName: 'Radha Raman',
        phone: '+91 98765 43210',
        orderType: 'pickup',
        itemsSummary: '2x Masala Dosa',
        totalAmount: 300,
        status: 'cancelled',
        paymentMethod: 'Cash',
        createdAt: '2026-11-09T10:00:00.000Z',
      },
    ];

    const createdBlobs: Blob[] = [];
    const origBlob = globalThis.Blob;
    vi.spyOn(globalThis, 'Blob').mockImplementation(function (parts?: BlobPart[], opts?: BlobPropertyBag) {
      const b = new origBlob(parts, opts);
      createdBlobs.push(b);
      return b;
    } as unknown as typeof Blob);

    const createObjectUrlSpy = vi.fn(() => 'blob:mock-csv-url');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectUrlSpy });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectUrlSpy });
    const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<OrderHistory />);

    // Both records displayed in Table View initially
    expect(await screen.findByText('#ORD-DONE-1')).toBeInTheDocument();
    expect(screen.getByText('#ORD-VOID-2')).toBeInTheDocument();

    // Filter to only Completed orders so table displays strictly #ORD-DONE-1
    fireEvent.click(screen.getByRole('button', { name: 'Completed' }));

    await waitFor(() => {
      expect(screen.getByText('#ORD-DONE-1')).toBeInTheDocument();
      expect(screen.queryByText('#ORD-VOID-2')).not.toBeInTheDocument();
    });

    // Click Download CSV button
    const downloadBtn = screen.getByRole('button', { name: /^Download CSV$/i });
    fireEvent.click(downloadBtn);

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(createdBlobs).toHaveLength(1);

    const exportedText = await createdBlobs[0].text();
    expect(exportedText).toContain('ORD-DONE-1');
    expect(exportedText).not.toContain('ORD-VOID-2');
    expect(exportedText).toContain('475.00,12.50,12.50,25.00,500.00,INR,Recognized Revenue');
    expect(toastSpies.success).toHaveBeenCalledWith(expect.stringContaining('Downloaded 1 order'));
  });
});
