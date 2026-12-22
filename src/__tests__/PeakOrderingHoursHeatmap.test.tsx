import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { build7DayOrderingHeatmap } from '../utils/tableOccupancyAnalytics';
import { PeakOrderingHoursHeatmap } from '../components/analytics/PeakOrderingHoursHeatmap';
import type { DispatchOrder } from '../context/MenuContext';

function makeLocalIso(year: number, monthIndex: number, day: number, hour: number, minute = 15): string {
  return new Date(year, monthIndex, day, hour, minute, 0, 0).toISOString();
}

function toKey(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

const REFERENCE_NOW = new Date(2026, 10, 23, 22, 0, 0, 0); // Nov 23, 2026 22:00 local

const SAMPLE_ORDERS: DispatchOrder[] = [
  // Peak dinner rush on Nov 22 at 8 PM (20:00) -> 4 orders totaling 3200
  ...['01', '02', '03', '04'].map((tbl, idx) => ({
    id: `ORD-PEAK-SUN-${idx}`,
    tableNumber: tbl,
    orderType: 'dine-in' as const,
    customerName: `Dinner Guest ${idx}`,
    phone: '9876543210',
    itemsSummary: 'Maharaja Thali x 2',
    totalAmount: 800,
    status: 'delivered' as const,
    createdAt: makeLocalIso(2026, 10, 22, 20, 10 + idx)
  })),
  // Additional orders at 8 PM on Nov 23 (Today) -> 2 orders totaling 1200 (making 8 PM the busiest hour across the week = 6 orders)
  {
    id: 'ORD-TODAY-20-A',
    tableNumber: '05',
    orderType: 'dine-in',
    customerName: 'Aarav',
    phone: '9876543211',
    itemsSummary: 'Royal Thali x 1',
    totalAmount: 600,
    status: 'preparing',
    createdAt: makeLocalIso(2026, 10, 23, 20, 5)
  },
  {
    id: 'ORD-TODAY-20-B',
    tableNumber: '06',
    orderType: 'delivery',
    customerName: 'Meera',
    phone: '9876543212',
    itemsSummary: 'Deluxe Combo x 1',
    totalAmount: 600,
    status: 'dispatched',
    createdAt: makeLocalIso(2026, 10, 23, 20, 35)
  },
  // Lunch cluster on Nov 21 at 1 PM (13:00) -> 2 orders with high corporate order revenue (2500 each = 5000 total)
  {
    id: 'ORD-LUNCH-REV-A',
    tableNumber: '02',
    orderType: 'office-box',
    customerName: 'Tech Park Corporate',
    phone: '9876543213',
    itemsSummary: 'Corporate Platter x 5',
    totalAmount: 2500,
    status: 'delivered',
    createdAt: makeLocalIso(2026, 10, 21, 13, 15)
  },
  {
    id: 'ORD-LUNCH-REV-B',
    tableNumber: '03',
    orderType: 'dine-in',
    customerName: 'Family Table',
    phone: '9876543214',
    itemsSummary: 'Feast Box x 5',
    totalAmount: 2500,
    status: 'delivered',
    createdAt: makeLocalIso(2026, 10, 21, 13, 45)
  },
  // Cancelled order at 8 PM should be excluded completely
  {
    id: 'ORD-CANCELLED-20',
    tableNumber: '07',
    orderType: 'dine-in',
    customerName: 'Cancelled Order',
    phone: '9876543215',
    itemsSummary: 'Thali x 1',
    totalAmount: 9999,
    status: 'cancelled',
    createdAt: makeLocalIso(2026, 10, 22, 20, 50)
  },
  // Order older than 7 days (Nov 15) should be excluded from rolling 7-day heatmap
  {
    id: 'ORD-OUTSIDE-WINDOW',
    tableNumber: '08',
    orderType: 'dine-in',
    customerName: 'Old Guest',
    phone: '9876543216',
    itemsSummary: 'Thali x 1',
    totalAmount: 1500,
    status: 'delivered',
    createdAt: makeLocalIso(2026, 10, 15, 20, 20)
  }
];

describe('7-Day Peak Ordering Hours Heatmap', () => {
  it('builds a complete 7-day x 24-hour matrix excluding cancelled and >7-day old orders', () => {
    const result = build7DayOrderingHeatmap({
      orders: SAMPLE_ORDERS,
      referenceNow: REFERENCE_NOW
    });

    expect(result.rows).toHaveLength(7);
    result.rows.forEach((row) => {
      expect(row.cells).toHaveLength(24);
    });

    // 4 + 2 + 2 = 8 valid orders (cancelled and Nov 15 excluded)
    expect(result.summary.hasOrderData).toBe(true);
    expect(result.summary.total7DayOrders).toBe(8);
    expect(result.summary.total7DayRevenue).toBe(9400);

    // Busiest hour across week by order volume is 8 PM (20:00 -> 6 orders)
    expect(result.summary.busiestHour24).toBe(20);
    expect(result.summary.busiestHourOrders).toBe(6);

    // Single busiest slot by volume is Nov 22 8 PM (4 orders)
    const nov22Key = toKey(new Date(2026, 10, 22));
    expect(result.summary.peakSlotDateKey).toBe(nov22Key);
    expect(result.summary.peakSlotHour24).toBe(20);
    expect(result.summary.peakSlotOrders).toBe(4);

    const nov22PeakCell = result.rows.find((r) => r.dateKey === nov22Key)!.cells[20];
    expect(nov22PeakCell.intensityByOrders).toBe(4);
    expect(nov22PeakCell.isPeakOrdersSlot).toBe(true);
    expect(nov22PeakCell.revenue).toBe(3200);

    // Nov 21 at 13:00 is highest single-cell revenue (5000) -> revenue intensity 4
    const nov21Key = toKey(new Date(2026, 10, 21));
    const nov21LunchCell = result.rows.find((r) => r.dateKey === nov21Key)!.cells[13];
    expect(nov21LunchCell.revenue).toBe(5000);
    expect(nov21LunchCell.intensityByRevenue).toBe(4);
    expect(nov21LunchCell.isPeakRevenueSlot).toBe(true);
  });

  it('returns an empty-data 7x24 matrix safely when no valid orders exist', () => {
    const result = build7DayOrderingHeatmap({
      orders: [],
      referenceNow: REFERENCE_NOW
    });

    expect(result.rows).toHaveLength(7);
    expect(result.summary.hasOrderData).toBe(false);
    expect(result.summary.total7DayOrders).toBe(0);
    expect(result.summary.total7DayRevenue).toBe(0);
    expect(result.rows.every((r) => r.cells.every((c) => c.intensityByOrders === 0))).toBe(true);
  });

  it('renders the interactive heatmap grid, updates slot inspector on click, and toggles Order Volume vs Sales Revenue', () => {
    render(
      <PeakOrderingHoursHeatmap
        orders={SAMPLE_ORDERS}
        currencySymbol="₹"
        referenceNow={REFERENCE_NOW}
      />
    );

    expect(screen.getByTestId('peak-ordering-heatmap-card')).toBeTruthy();
    expect(screen.getByText('Peak Ordering Hours Heat Map')).toBeTruthy();
    expect(screen.getByTestId('heatmap-summary-busiest-window').textContent).toContain('8 PM – 9 PM');
    expect(screen.getByTestId('heatmap-summary-7day-totals').textContent).toContain('8 orders');

    // Verify all 7 daily rows render inside grid
    const grid = screen.getByTestId('peak-ordering-heatmap-grid');
    expect(grid.querySelectorAll('[role="row"]').length).toBe(7);

    // Peak cell on Nov 22 8 PM has peak intensity 4
    const nov22Key = toKey(new Date(2026, 10, 22));
    const nov21Key = toKey(new Date(2026, 10, 21));

    const peakOrderCell = screen.getByTestId(`heatmap-cell-${nov22Key}-20`);
    expect(peakOrderCell.getAttribute('data-intensity')).toBe('4');

    // Click Nov 21 1 PM cell -> updates slot inspector to show 1 PM – 2 PM & 2 orders & ₹5,000
    const lunchCell = screen.getByTestId(`heatmap-cell-${nov21Key}-13`);
    fireEvent.click(lunchCell);

    const inspector = screen.getByTestId('heatmap-slot-inspector');
    expect(inspector.textContent).toContain('1 PM – 2 PM');
    expect(inspector.textContent).toContain('2 orders');
    expect(inspector.textContent).toContain('5,000');

    // Switch metric mode to Sales Revenue -> peak window switches to 1 PM – 2 PM (₹5,000 > ₹4,400 at 8 PM)
    fireEvent.click(screen.getByTestId('heatmap-metric-revenue'));
    expect(screen.getByTestId('heatmap-summary-busiest-window').textContent).toContain('1 PM – 2 PM');
    expect(screen.getByTestId(`heatmap-cell-${nov21Key}-13`).getAttribute('data-intensity')).toBe('4');
  });
});
