import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  isOrderInTimeRange,
  buildSalesTrendByRange,
  buildOccupancySeriesByRange,
  build7DayOrderingHeatmap
} from '../utils/tableOccupancyAnalytics';
import { TableOccupancy24hSummaryCard } from '../components/manager/TableOccupancy24hSummaryCard';
import { AnalyticsDashboardTab } from '../components/admin/AnalyticsDashboardTab';
import type { DispatchOrder } from '../context/MenuContext';
import type { FloorSection } from '../data/tenantPresets';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) => (
      <div data-testid="recharts-responsive-mock" style={{ width: 640, height: 240 }}>
        {React.isValidElement(children)
          ? React.cloneElement(children as React.ReactElement<any>, { width: 640, height: 240 })
          : children}
      </div>
    )
  };
});

function localIsoForDaysAgo(daysAgo: number, hour = 13, minute = 15, nowBase = new Date()): string {
  const d = new Date(nowBase);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

const NOW_FIXED = new Date(2026, 10, 23, 18, 0, 0, 0); // Nov 23, 2026 (23rd of month)

const FIXED_TEST_ORDERS: DispatchOrder[] = [
  // Today: ₹500
  {
    id: 'ORD-TODAY-1',
    tableNumber: '01',
    orderType: 'dine-in',
    customerName: 'Today Guest',
    phone: '9999999991',
    itemsSummary: 'Royal Thali x 1',
    totalAmount: 500,
    status: 'delivered',
    createdAt: localIsoForDaysAgo(0, 12, 30, NOW_FIXED)
  },
  // 3 days ago (This Week & This Month): ₹700
  {
    id: 'ORD-WEEK-1',
    tableNumber: '02',
    orderType: 'dine-in',
    customerName: 'Week Guest',
    phone: '9999999992',
    itemsSummary: 'Royal Thali x 1',
    totalAmount: 700,
    status: 'delivered',
    createdAt: localIsoForDaysAgo(3, 19, 15, NOW_FIXED)
  },
  // 15 days ago (Nov 8 - This Month only, NOT Today or This Week): ₹1200
  {
    id: 'ORD-MONTH-1',
    tableNumber: '03',
    orderType: 'delivery',
    customerName: 'Month Guest',
    phone: '9999999993',
    itemsSummary: 'Feast Platter x 2',
    totalAmount: 1200,
    status: 'delivered',
    createdAt: localIsoForDaysAgo(15, 20, 0, NOW_FIXED)
  },
  // 35 days ago (Last Month - excluded from Today, Week, Month): ₹3000
  {
    id: 'ORD-OLD-1',
    tableNumber: '04',
    orderType: 'dine-in',
    customerName: 'Old Guest',
    phone: '9999999994',
    itemsSummary: 'Royal Thali x 5',
    totalAmount: 3000,
    status: 'delivered',
    createdAt: localIsoForDaysAgo(35, 19, 0, NOW_FIXED)
  }
];

const MOCK_FLOORS: FloorSection[] = [
  {
    id: 'floor-main',
    name: 'Main Hall',
    level: 'Ground',
    tables: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'],
    capacity: 40
  }
];

// Dynamic relative-to-current-date orders for live UI toggle tests (which use current wall clock)
const LIVE_NOW = new Date();
const CURRENT_MONTH_EARLY_DAY = LIVE_NOW.getDate() >= 12 ? LIVE_NOW.getDate() - 10 : 0;

const LIVE_UI_ORDERS: DispatchOrder[] = [
  {
    id: 'LIVE-TODAY',
    tableNumber: '01',
    orderType: 'dine-in',
    customerName: 'Live Today',
    phone: '9000000001',
    itemsSummary: 'Royal Thali x 1',
    totalAmount: 450,
    status: 'delivered',
    createdAt: localIsoForDaysAgo(0, 12, 15, LIVE_NOW)
  },
  {
    id: 'LIVE-WEEK',
    tableNumber: '02',
    orderType: 'dine-in',
    customerName: 'Live Week',
    phone: '9000000002',
    itemsSummary: 'Royal Thali x 2',
    totalAmount: 900,
    status: 'delivered',
    createdAt: localIsoForDaysAgo(3, 19, 30, LIVE_NOW)
  },
  ...(CURRENT_MONTH_EARLY_DAY > 0
    ? [
        {
          id: 'LIVE-MONTH',
          tableNumber: '03',
          orderType: 'delivery' as const,
          customerName: 'Live Month',
          phone: '9000000003',
          itemsSummary: 'Feast Box x 2',
          totalAmount: 1650,
          status: 'delivered' as const,
          createdAt: localIsoForDaysAgo(10, 20, 10, LIVE_NOW)
        }
      ]
    : [])
];

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    dishes: [
      {
        id: 'dish-1',
        name: 'Royal Thali',
        price: 450,
        category: 'thali',
        region: 'Rajasthan',
        image: '',
        description: 'Royal Thali',
        isAvailable: true,
        soldThisMonth: 120
      },
      {
        id: 'dish-2',
        name: 'Feast Box',
        price: 825,
        category: 'combo',
        region: 'Gujarat',
        image: '',
        description: 'Feast Box',
        isAvailable: true,
        soldThisMonth: 60
      }
    ],
    dispatchOrders: LIVE_UI_ORDERS,
    floors: MOCK_FLOORS,
    tableOccupancy: [],
    activeTenant: { id: 'sri-harivansh', name: 'Sri Harivansh Kitchens' },
    categories: [
      { id: 'thali', name: 'Royal Thalis' },
      { id: 'combo', name: 'Feast Boxes' }
    ],
    toggleDishAvailability: vi.fn(),
    currencySymbol: '₹'
  })
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'owner-1', name: 'Owner', role: 'owner' },
    isSuperAdmin: false
  })
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    error: vi.fn(),
    success: vi.fn(),
    info: vi.fn()
  })
}));

describe('Dashboard Analytics Today / This Week / This Month Filters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('accurately scopes sales trend, occupancy, and heatmap metrics across Today, This Week, and This Month', () => {
    // Timestamp checks
    expect(isOrderInTimeRange(FIXED_TEST_ORDERS[0].createdAt, 'today', NOW_FIXED)).toBe(true);
    expect(isOrderInTimeRange(FIXED_TEST_ORDERS[1].createdAt, 'today', NOW_FIXED)).toBe(false);
    expect(isOrderInTimeRange(FIXED_TEST_ORDERS[1].createdAt, 'week', NOW_FIXED)).toBe(true);
    expect(isOrderInTimeRange(FIXED_TEST_ORDERS[2].createdAt, 'week', NOW_FIXED)).toBe(false);
    expect(isOrderInTimeRange(FIXED_TEST_ORDERS[2].createdAt, 'month', NOW_FIXED)).toBe(true);
    expect(isOrderInTimeRange(FIXED_TEST_ORDERS[3].createdAt, 'month', NOW_FIXED)).toBe(false);

    // Sales trends
    const salesToday = buildSalesTrendByRange({
      orders: FIXED_TEST_ORDERS,
      timeRange: 'today',
      referenceNow: NOW_FIXED
    });
    expect(salesToday.series).toHaveLength(24);
    expect(salesToday.summary.total7DayRevenue).toBe(500);
    expect(salesToday.summary.total7DayOrders).toBe(1);

    const salesWeek = buildSalesTrendByRange({
      orders: FIXED_TEST_ORDERS,
      timeRange: 'week',
      referenceNow: NOW_FIXED
    });
    expect(salesWeek.series).toHaveLength(7);
    expect(salesWeek.summary.total7DayRevenue).toBe(1200);
    expect(salesWeek.summary.total7DayOrders).toBe(2);

    const salesMonth = buildSalesTrendByRange({
      orders: FIXED_TEST_ORDERS,
      timeRange: 'month',
      referenceNow: NOW_FIXED
    });
    expect(salesMonth.series).toHaveLength(23);
    expect(salesMonth.summary.total7DayRevenue).toBe(2400);
    expect(salesMonth.summary.total7DayOrders).toBe(3);

    // Occupancy trends
    const occToday = buildOccupancySeriesByRange({
      orders: FIXED_TEST_ORDERS,
      floors: MOCK_FLOORS,
      timeRange: 'today',
      referenceNow: NOW_FIXED
    });
    expect(occToday.summary.total24hDineInSessions).toBe(1);

    const occMonth = buildOccupancySeriesByRange({
      orders: FIXED_TEST_ORDERS,
      floors: MOCK_FLOORS,
      timeRange: 'month',
      referenceNow: NOW_FIXED
    });
    expect(occMonth.series).toHaveLength(23);
    expect(occMonth.summary.total24hDineInSessions).toBe(2); // 2 dine-in orders in month

    // Heatmap rows count scales with range
    const heatToday = build7DayOrderingHeatmap({
      orders: FIXED_TEST_ORDERS,
      timeRange: 'today',
      referenceNow: NOW_FIXED
    });
    expect(heatToday.rows).toHaveLength(1);
    expect(heatToday.summary.total7DayOrders).toBe(1);

    const heatMonth = build7DayOrderingHeatmap({
      orders: FIXED_TEST_ORDERS,
      timeRange: 'month',
      referenceNow: NOW_FIXED
    });
    expect(heatMonth.rows).toHaveLength(23);
    expect(heatMonth.summary.total7DayOrders).toBe(3);
  });

  it('switches TableOccupancy24hSummaryCard charts and KPIs when clicking Today, This Week, and This Month buttons', () => {
    render(
      <TableOccupancy24hSummaryCard
        orders={LIVE_UI_ORDERS}
        floors={MOCK_FLOORS}
        occupancyRecords={[]}
      />
    );

    const todayBtn = screen.getByTestId('summary-range-today');
    const weekBtn = screen.getByTestId('summary-range-week');
    const monthBtn = screen.getByTestId('summary-range-month');

    expect(todayBtn).toHaveTextContent('Today');
    expect(weekBtn).toHaveTextContent('This Week');
    expect(monthBtn).toHaveTextContent('This Month');

    // Default: This Week = Today (450) + Week (900) = 1350
    expect(weekBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('sales-7d-total-revenue')).toHaveTextContent('₹1,350');

    // Switch to Today -> 450
    fireEvent.click(todayBtn);
    expect(todayBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('sales-7d-total-revenue')).toHaveTextContent('₹450');
    expect(screen.getByText('Total Sales Revenue Trend (Today Hourly)')).toBeInTheDocument();

    // Switch to This Month -> includes LIVE-MONTH if current day >= 12
    fireEvent.click(monthBtn);
    expect(monthBtn).toHaveAttribute('aria-pressed', 'true');
    const expectedMonthRevenue = CURRENT_MONTH_EARLY_DAY > 0 ? '₹3,000' : '₹1,350';
    expect(screen.getByTestId('sales-7d-total-revenue')).toHaveTextContent(expectedMonthRevenue);
    expect(screen.getByText('Total Sales Revenue Trend (This Month)')).toBeInTheDocument();
  });

  it('switches AnalyticsDashboardTab KPIs and Heatmap when toggling Today, This Week, and This Month', () => {
    render(<AnalyticsDashboardTab />);

    const todayBtn = screen.getByTestId('analytics-tab-range-today');
    const weekBtn = screen.getByTestId('analytics-tab-range-week');
    const monthBtn = screen.getByTestId('analytics-tab-range-month');

    expect(weekBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('analytics-tab-total-orders')).toHaveTextContent('2 Orders');
    expect(screen.getByTestId('analytics-tab-period-revenue')).toHaveTextContent('₹1,350');
    expect(screen.getByText('Last 7 Days Sales')).toBeInTheDocument();

    // Click Today
    fireEvent.click(todayBtn);
    expect(todayBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('analytics-tab-total-orders')).toHaveTextContent('1 Orders');
    expect(screen.getByTestId('analytics-tab-period-revenue')).toHaveTextContent('₹450');
    expect(screen.getByText("Today's Sales")).toBeInTheDocument();

    // Click This Month
    fireEvent.click(monthBtn);
    expect(monthBtn).toHaveAttribute('aria-pressed', 'true');
    const expectedOrders = CURRENT_MONTH_EARLY_DAY > 0 ? '3 Orders' : '2 Orders';
    const expectedRev = CURRENT_MONTH_EARLY_DAY > 0 ? '₹3,000' : '₹1,350';
    expect(screen.getByTestId('analytics-tab-total-orders')).toHaveTextContent(expectedOrders);
    expect(screen.getByTestId('analytics-tab-period-revenue')).toHaveTextContent(expectedRev);
    expect(screen.getByText('This Month Sales')).toBeInTheDocument();
  });
});
