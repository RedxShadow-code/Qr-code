import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import { RealTimeTableOccupancy } from '../components/manager/RealTimeTableOccupancy';
import type { TableOccupancyRecord } from '../services/firebaseSyncService';

const mockSetTableOccupancyStatusInFirestore = vi.fn().mockResolvedValue({
  id: 'floor-main__01',
  tenantId: 'sri-harivansh',
  tableNumber: '01',
  status: 'seated',
  updatedAt: new Date().toISOString()
});

let latestSubscriptionCallback: ((records: TableOccupancyRecord[]) => void) | null = null;

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToTableOccupancy: vi.fn((_tenantId, onUpdated) => {
      latestSubscriptionCallback = onUpdated;
      onUpdated([
        {
          id: 'floor-main__01',
          tenantId: 'sri-harivansh',
          tableNumber: '01',
          floorId: 'floor-main',
          floorName: 'Main Dining Hall',
          status: 'seated',
          guestCount: 4,
          guestName: 'Verma Family',
          billAmount: 960,
          seatedAt: new Date(Date.now() - 12 * 60000).toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'floor-main__02',
          tenantId: 'sri-harivansh',
          tableNumber: '02',
          floorId: 'floor-main',
          floorName: 'Main Dining Hall',
          status: 'awaiting_bill',
          guestCount: 2,
          guestName: 'Meera & Guest',
          activeOrderId: 'ORD-778',
          billAmount: 1450,
          billRequestedAt: new Date(Date.now() - 5 * 60000).toISOString(),
          updatedAt: new Date().toISOString()
        }
      ]);
      return vi.fn();
    }),
    setTableOccupancyStatusInFirestore: (...args: any[]) =>
      mockSetTableOccupancyStatusInFirestore(...args)
  };
});

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: {
      id: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      slug: 'sri-harivansh'
    },
    floors: [
      {
        id: 'floor-main',
        name: 'Main Dining Hall',
        tables: ['01', '02', '03', '04']
      },
      {
        id: 'floor-rooftop',
        name: 'Rooftop Terrace',
        tables: ['RT-01']
      }
    ],
    dispatchOrders: [
      {
        id: 'ORD-RT-101',
        tableNumber: 'RT-01',
        customerName: 'Raghav',
        items: [],
        totalAmount: 720,
        status: 'preparing',
        createdAt: new Date().toISOString()
      }
    ],
    currencySymbol: '₹'
  })
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  })
}));

describe('RealTimeTableOccupancy Dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    latestSubscriptionCallback = null;
  });

  it('displays seated, waiting for bill settlement, and empty tables with live Firestore counts', () => {
    render(<RealTimeTableOccupancy />);

    expect(screen.getByText('Real-Time Table Occupancy')).toBeInTheDocument();
    expect(screen.getByText('Firestore Live Sync')).toBeInTheDocument();

    const table01 = screen.getByTestId('occupancy-table-01');
    const table02 = screen.getByTestId('occupancy-table-02');
    const table03 = screen.getByTestId('occupancy-table-03');
    const tableRt01 = screen.getByTestId('occupancy-table-RT-01');

    expect(within(table01).getByText('Seated')).toBeInTheDocument();
    expect(within(table01).getByText('4 Guests')).toBeInTheDocument();
    expect(within(table01).getByText('₹960')).toBeInTheDocument();

    expect(within(table02).getByText('Awaiting Bill')).toBeInTheDocument();
    expect(within(table02).getByText('₹1,450')).toBeInTheDocument();

    expect(within(table03).getByText('Empty')).toBeInTheDocument();

    // Live kitchen order automatically marks RT-01 as seated
    expect(within(tableRt01).getByText('Seated')).toBeInTheDocument();
    expect(within(tableRt01).getByText('₹720')).toBeInTheDocument();
  });

  it('filters tables by status (Waiting for Bill / Empty / Seated)', () => {
    render(<RealTimeTableOccupancy />);

    fireEvent.click(screen.getByRole('button', { name: /Waiting for Bill/i }));
    expect(screen.getByTestId('occupancy-table-02')).toBeInTheDocument();
    expect(screen.queryByTestId('occupancy-table-03')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Empty/i }));
    expect(screen.getByTestId('occupancy-table-03')).toBeInTheDocument();
    expect(screen.getByTestId('occupancy-table-04')).toBeInTheDocument();
    expect(screen.queryByTestId('occupancy-table-02')).not.toBeInTheDocument();
  });

  it('persists status transitions to Firestore when requesting bill, settling, or seating guests', async () => {
    render(<RealTimeTableOccupancy />);

    // Request bill on seated Table 01
    const table01 = screen.getByTestId('occupancy-table-01');
    fireEvent.click(within(table01).getByRole('button', { name: /Request Bill/i }));

    await waitFor(() => {
      expect(mockSetTableOccupancyStatusInFirestore).toHaveBeenCalledWith(
        'sri-harivansh',
        expect.objectContaining({
          tableNumber: '01',
          status: 'awaiting_bill'
        })
      );
    });

    // Settle & mark empty on awaiting_bill Table 02
    const table02 = screen.getByTestId('occupancy-table-02');
    fireEvent.click(within(table02).getByRole('button', { name: /Settle & Mark Empty/i }));

    await waitFor(() => {
      expect(mockSetTableOccupancyStatusInFirestore).toHaveBeenCalledWith(
        'sri-harivansh',
        expect.objectContaining({
          tableNumber: '02',
          status: 'empty',
          billAmount: 0
        })
      );
    });

    // Seat guests on Empty Table 03 via dialog
    const table03 = screen.getByTestId('occupancy-table-03');
    fireEvent.click(within(table03).getByRole('button', { name: /Seat Guests/i }));

    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: '6' }));
    fireEvent.change(within(dialog).getByPlaceholderText(/Sharma Family/i), {
      target: { value: 'Kapoor Party' }
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Confirm Seating/i }));

    await waitFor(() => {
      expect(mockSetTableOccupancyStatusInFirestore).toHaveBeenCalledWith(
        'sri-harivansh',
        expect.objectContaining({
          tableNumber: '03',
          status: 'seated',
          guestCount: 6,
          guestName: 'Kapoor Party'
        })
      );
    });
  });

  it('reacts immediately when Firestore pushes a new table snapshot', async () => {
    render(<RealTimeTableOccupancy />);
    expect(latestSubscriptionCallback).not.toBeNull();

    act(() => {
      latestSubscriptionCallback!([
        {
          id: 'floor-main__04',
          tenantId: 'sri-harivansh',
          tableNumber: '04',
          floorId: 'floor-main',
          floorName: 'Main Dining Hall',
          status: 'awaiting_bill',
          guestCount: 5,
          billAmount: 2150,
          updatedAt: new Date().toISOString()
        }
      ]);
    });

    await waitFor(() => {
      const table04 = screen.getByTestId('occupancy-table-04');
      expect(within(table04).getByText('Awaiting Bill')).toBeInTheDocument();
      expect(within(table04).getByText('₹2,150')).toBeInTheDocument();
    });
  });
});
