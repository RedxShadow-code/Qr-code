import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  build24HourOccupancySeries,
  build7DaySalesRevenueSeries,
  buildOccupancyAndRevenueCsv
} from '../utils/tableOccupancyAnalytics';
import { TableOccupancy24hSummaryCard } from '../components/manager/TableOccupancy24hSummaryCard';
import type { DispatchOrder } from '../context/MenuContext';
import type { FloorSection } from '../data/tenantPresets';
import type { TableOccupancyRecord } from '../services/firebaseSyncService';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) => (
      <div data-testid="recharts-responsive-mock" style={{ width: 640, height: 228 }}>
        {React.isValidElement(children)
          ? React.cloneElement(children as React.ReactElement<any>, { width: 640, height: 228 })
          : children}
      </div>
    )
  };
});

const MOCK_FLOORS: FloorSection[] = [
  {
    id: 'floor-main',
    name: 'Main Dining Hall',
    level: 'Ground',
    tables: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'],
    capacity: 40
  }
];

const referenceNow = new Date('2026-11-23T21:30:00.000Z');

const MOCK_ORDERS: DispatchOrder[] = [
  // Peak hour cluster at 19:15 UTC (7 PM) across 6 tables
  ...['01', '02', '03', '04', '05', '06'].map((tbl, idx) => ({
    id: `ORD-PEAK-${idx}`,
    tableNumber: tbl,
    orderType: 'dine-in' as const,
    customerName: `Guest ${tbl}`,
    phone: '9999999999',
    itemsSummary: 'Royal Thali x 2',
    totalAmount: 760,
    status: 'delivered' as const,
    createdAt: '2026-11-23T19:10:00.000Z',
    updatedAt: '2026-11-23T19:55:00.000Z'
  })),
  // Moderate afternoon cluster at 13:15 UTC across 2 tables
  ...['01', '02'].map((tbl, idx) => ({
    id: `ORD-LUNCH-${idx}`,
    tableNumber: tbl,
    orderType: 'dine-in' as const,
    customerName: `Lunch ${tbl}`,
    phone: '9999999999',
    itemsSummary: 'Mini Thali x 1',
    totalAmount: 320,
    status: 'delivered' as const,
    createdAt: '2026-11-23T13:10:00.000Z',
    updatedAt: '2026-11-23T13:50:00.000Z'
  })),
  // Cancelled order should not inflate occupancy
  {
    id: 'ORD-CANCELLED',
    tableNumber: '09',
    orderType: 'dine-in',
    customerName: 'Cancelled',
    phone: '9999999999',
    itemsSummary: 'Thali x 1',
    totalAmount: 380,
    status: 'cancelled',
    createdAt: '2026-11-23T19:20:00.000Z'
  }
];

const MOCK_RECORDS: TableOccupancyRecord[] = [
  {
    id: 'floor-main__01',
    tenantId: 'sri-harivansh',
    tableNumber: '01',
    floorId: 'floor-main',
    floorName: 'Main Dining Hall',
    status: 'seated',
    isActive: true,
    seatedAt: '2026-11-23T21:05:00.000Z',
    updatedAt: '2026-11-23T21:05:00.000Z'
  },
  {
    id: 'floor-main__10',
    tenantId: 'sri-harivansh',
    tableNumber: '10',
    floorId: 'floor-main',
    floorName: 'Main Dining Hall',
    status: 'closed',
    isActive: false,
    updatedAt: '2026-11-23T18:00:00.000Z'
  }
];

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    floors: MOCK_FLOORS,
    dispatchOrders: MOCK_ORDERS,
    tableOccupancy: MOCK_RECORDS
  })
}));

describe('24-Hour Table Occupancy & Peak Seating Summary Card', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('aggregates 24 discrete hourly buckets and identifies the peak seating hour excluding closed tables', () => {
    const { series, summary } = build24HourOccupancySeries({
      orders: MOCK_ORDERS,
      occupancyRecords: MOCK_RECORDS,
      floors: MOCK_FLOORS,
      referenceNow
    });

    expect(series).toHaveLength(24);
    // 10 configured tables - 1 closed table ('10') = 9 active capacity
    expect(summary.activeCapacity).toBe(9);
    // 6 tables occupied out of 9 active capacity -> 67% peak
    expect(summary.peakOccupiedTables).toBe(6);
    expect(summary.peakRatePct).toBe(67);
    expect(summary.hasPeakData).toBe(true);
    expect(summary.total24hDineInSessions).toBe(8);
    expect(summary.currentOccupiedTables).toBe(1);
    expect(summary.currentRatePct).toBe(11);
  });

  it('handles zero dine-in traffic gracefully with 0% baseline', () => {
    const { series, summary } = build24HourOccupancySeries({
      orders: [],
      occupancyRecords: [],
      floors: MOCK_FLOORS,
      referenceNow
    });

    expect(series).toHaveLength(24);
    expect(summary.peakRatePct).toBe(0);
    expect(summary.hasPeakData).toBe(false);
    expect(summary.averageRatePct).toBe(0);
  });

  it('renders Recharts summary card and switches between Area Curve and Hourly Bars', async () => {
    const recentNow = new Date();
    const oneHourAgo = new Date(recentNow.getTime() - 45 * 60 * 1000).toISOString();

    render(
      <TableOccupancy24hSummaryCard
        floors={MOCK_FLOORS}
        orders={[
          {
            id: 'ORD-LIVE-1',
            tableNumber: '01',
            orderType: 'dine-in',
            customerName: 'Aarav',
            phone: '9999999999',
            itemsSummary: 'Royal Thali x 1',
            totalAmount: 420,
            status: 'preparing',
            createdAt: oneHourAgo
          },
          {
            id: 'ORD-LIVE-2',
            tableNumber: '02',
            orderType: 'dine-in',
            customerName: 'Diya',
            phone: '9999999999',
            itemsSummary: 'Royal Thali x 1',
            totalAmount: 420,
            status: 'preparing',
            createdAt: oneHourAgo
          }
        ]}
        occupancyRecords={[]}
      />
    );

    expect(screen.getByTestId('table-occupancy-24h-card')).toBeInTheDocument();
    expect(screen.getByText('24-Hour Table Occupancy & 7-Day Sales Revenue')).toBeInTheDocument();
    expect(screen.getByTestId('occupancy-24h-peak-rate')).toHaveTextContent('20%');
    expect(screen.getByTestId('occupancy-24h-chart-container')).toBeInTheDocument();
    expect(screen.getByTestId('sales-revenue-7d-chart-card')).toBeInTheDocument();
    expect(screen.getByTestId('sales-7d-total-revenue')).toHaveTextContent('₹840');

    // Toggle to Hourly Bars
    const barsBtn = screen.getByRole('button', { name: /Hourly Bars/i });
    fireEvent.click(barsBtn);

    await waitFor(() => {
      expect(barsBtn).toHaveAttribute('aria-pressed', 'true');
    });

    // Click Export to CSV button and verify download URL creation + feedback label
    if (!URL.createObjectURL) {
      URL.createObjectURL = vi.fn(() => 'blob:mock-csv');
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = vi.fn();
    }
    const urlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:occupancy-revenue-csv');

    const exportBtn = screen.getByTestId('export-summary-csv-btn');
    fireEvent.click(exportBtn);

    expect(urlSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Exported CSV')).toBeInTheDocument();

    urlSpy.mockRestore();
  });

  it('aggregates 7-day sales revenue trend and builds formula-safe unified CSV export', () => {
    const day0 = new Date(referenceNow);
    const dayMinus2 = new Date(referenceNow);
    dayMinus2.setDate(dayMinus2.getDate() - 2);
    const dayOutOfRange = new Date(referenceNow);
    dayOutOfRange.setDate(dayOutOfRange.getDate() - 10);

    const salesOrders: DispatchOrder[] = [
      {
        id: 'S-1',
        tableNumber: '01',
        orderType: 'dine-in',
        customerName: 'A',
        phone: '9999999999',
        itemsSummary: 'Thali x 2',
        totalAmount: 1200,
        status: 'delivered',
        createdAt: day0.toISOString()
      },
      {
        id: 'S-2',
        tableNumber: '02',
        orderType: 'delivery',
        customerName: 'B',
        phone: '9999999999',
        itemsSummary: 'Thali x 1',
        totalAmount: 550,
        status: 'delivered',
        createdAt: dayMinus2.toISOString()
      },
      {
        id: 'S-VOID',
        tableNumber: '03',
        orderType: 'dine-in',
        customerName: 'C',
        phone: '9999999999',
        itemsSummary: 'Thali x 1',
        totalAmount: 900,
        status: 'cancelled',
        createdAt: day0.toISOString()
      },
      {
        id: 'S-OLD',
        tableNumber: '04',
        orderType: 'dine-in',
        customerName: 'D',
        phone: '9999999999',
        itemsSummary: 'Thali x 1',
        totalAmount: 800,
        status: 'delivered',
        createdAt: dayOutOfRange.toISOString()
      }
    ];

    const occ = build24HourOccupancySeries({
      orders: MOCK_ORDERS,
      occupancyRecords: MOCK_RECORDS,
      floors: MOCK_FLOORS,
      referenceNow
    });
    const sales = build7DaySalesRevenueSeries({ orders: salesOrders, referenceNow });

    expect(sales.series).toHaveLength(7);
    expect(sales.summary.total7DayRevenue).toBe(1750);
    expect(sales.summary.total7DayOrders).toBe(2);
    expect(sales.summary.bestDayRevenue).toBe(1200);
    expect(sales.summary.hasSalesData).toBe(true);

    const csv = buildOccupancyAndRevenueCsv({
      occupancySeries: occ.series,
      salesSeries: sales.series,
      currencyCode: 'INR',
      restaurantName: '=MALICIOUS'
    });

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('24h Table Occupancy');
    expect(csv).toContain('7-Day Sales Revenue');
    expect(csv).toContain("'=MALICIOUS");
    expect(csv).toContain('1200.00');
  });
});
