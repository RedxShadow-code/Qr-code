import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  buildDailyRevenueSeries,
  buildTopDishesSeries
} from '../utils/orderAnalyticsCharts';
import { OrderHistoryPage } from '../pages/OrderHistoryPage';
import type { DispatchOrder } from '../context/MenuContext';

const mockOrdersState = vi.hoisted(() => ({
  orders: [] as DispatchOrder[],
  role: 'manager' as string,
}));

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactElement }) => (
      <div style={{ width: 640, height: 240 }}>
        {React.isValidElement(children)
          ? React.cloneElement(children as React.ReactElement<any>, { width: 600, height: 240 })
          : children}
      </div>
    ),
  };
});

vi.mock('../services/firebaseSyncService', () => ({
  fetchAllOrdersFromFirestore: vi.fn().mockImplementation(async () => mockOrdersState.orders),
  fetchUserOrdersFromFirestore: vi.fn().mockImplementation(async () => mockOrdersState.orders),
  subscribeToUserOrders: vi.fn().mockImplementation((_uid: string, cb: (orders: DispatchOrder[]) => void) => {
    cb(mockOrdersState.orders);
    return () => {};
  }),
  saveOrderToFirestore: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../services/staffRosterService', () => ({
  getActiveStaffSession: () => null,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'mgr-01',
      name: 'Floor Manager',
      email: 'manager@sriharivansh.com',
      phone: '+91 98765 43210',
      role: mockOrdersState.role,
      isSuperAdmin: false,
      isVerified: true,
    },
    isSuperAdmin: false,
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
    dispatchOrders: mockOrdersState.orders,
    dishes: [],
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: vi.fn(),
    setIsCartOpen: vi.fn(),
    setOrderNotes: vi.fn(),
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  }),
}));

vi.mock('../components/DynamicSeoHead', () => ({
  DynamicSeoHead: () => null,
}));

vi.mock('../components/OrderTrackerModal', () => ({
  OrderTrackerModal: () => null,
}));

describe('OrderHistoryPage Recharts Analytics Integration', () => {
  beforeEach(() => {
    mockOrdersState.orders = [];
    mockOrdersState.role = 'manager';
  });

  it('aggregates chronological daily revenue series while excluding cancelled orders', () => {
    const sampleOrders: DispatchOrder[] = [
      {
        id: 'ORD-1',
        customerName: 'Guest A',
        phone: '9999999999',
        orderType: 'dine-in',
        itemsSummary: '1x Shahi Paneer',
        totalAmount: 420,
        status: 'delivered',
        createdAt: '2026-11-10T11:00:00.000Z',
      },
      {
        id: 'ORD-2',
        customerName: 'Guest B',
        phone: '9999999998',
        orderType: 'dine-in',
        itemsSummary: '1x Dal Baati',
        totalAmount: 280,
        status: 'preparing',
        createdAt: '2026-11-10T18:30:00.000Z',
      },
      {
        id: 'ORD-3',
        customerName: 'Guest C',
        phone: '9999999997',
        orderType: 'pickup',
        itemsSummary: '2x Masala Dosa',
        totalAmount: 320,
        status: 'delivered',
        createdAt: '2026-11-12T10:00:00.000Z',
      },
      {
        id: 'ORD-4',
        customerName: 'Guest D',
        phone: '9999999996',
        orderType: 'dine-in',
        itemsSummary: '1x Cancelled Item',
        totalAmount: 999,
        status: 'cancelled',
        createdAt: '2026-11-12T15:00:00.000Z',
      },
    ];

    const series = buildDailyRevenueSeries(sampleOrders);
    expect(series).toHaveLength(2);
    expect(series[0].dateKey).toBe('2026-11-10');
    expect(series[0].revenue).toBe(700);
    expect(series[0].ordersCount).toBe(2);
    expect(series[1].dateKey).toBe('2026-11-12');
    expect(series[1].revenue).toBe(320);
  });

  it('computes top-selling dishes breakdown with Other Dishes rollup above slice cap', () => {
    const sampleOrders: DispatchOrder[] = [
      {
        id: 'ORD-10',
        customerName: 'Guest',
        phone: '9999999999',
        orderType: 'dine-in',
        itemsSummary: 'Items',
        items: [
          { id: 'd1', name: 'Dal Baati Churma', price: 220, quantity: 4 },
          { id: 'd2', name: 'Shahi Paneer', price: 260, quantity: 3 },
          { id: 'd3', name: 'Masala Dosa', price: 160, quantity: 2 },
          { id: 'd4', name: 'Kesar Kheer', price: 140, quantity: 1 },
        ],
        totalAmount: 2120,
        status: 'delivered',
        createdAt: '2026-11-14T12:00:00.000Z',
      },
    ];

    const slices = buildTopDishesSeries(sampleOrders, 2);
    expect(slices).toHaveLength(3);
    expect(slices[0].name).toBe('Dal Baati Churma');
    expect(slices[0].quantity).toBe(4);
    expect(slices[1].name).toBe('Shahi Paneer');
    expect(slices[2].name).toBe('Other Dishes');
    expect(slices[2].quantity).toBe(3);
  });

  it('renders Recharts Daily Revenue Trend LineChart and Top-Selling Dishes PieChart on OrderHistoryPage', async () => {
    mockOrdersState.orders = [
      {
        id: 'ORD-CHART-1',
        customerName: 'Ananya',
        phone: '+91 98765 11111',
        orderType: 'dine-in',
        tableNumber: 4,
        itemsSummary: '2x Dal Baati Churma, 1x Masala Chai',
        items: [
          { id: 'dal', name: 'Dal Baati Churma', price: 220, quantity: 2 },
          { id: 'chai', name: 'Masala Chai', price: 40, quantity: 1 },
        ],
        totalAmount: 480,
        status: 'delivered',
        createdAt: '2026-11-18T12:00:00.000Z',
      },
      {
        id: 'ORD-CHART-2',
        customerName: 'Rohan',
        phone: '+91 98765 22222',
        orderType: 'pickup',
        itemsSummary: '1x Sattvic Shahi Paneer',
        items: [{ id: 'paneer', name: 'Sattvic Shahi Paneer', price: 260, quantity: 1 }],
        totalAmount: 260,
        status: 'preparing',
        createdAt: '2026-11-19T13:30:00.000Z',
      },
    ];

    render(
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>
    );

    const analyticsSection = await screen.findByTestId('order-history-analytics-charts');
    expect(analyticsSection).toBeInTheDocument();
    expect(screen.getByText('Daily Revenue Trend')).toBeInTheDocument();
    expect(screen.getByText('Top-Selling Dishes')).toBeInTheDocument();
    expect(screen.getByTestId('daily-revenue-line-chart-card')).toBeInTheDocument();
    expect(screen.getByTestId('top-dishes-pie-chart-card')).toBeInTheDocument();
    expect(within(analyticsSection).getByText('₹740')).toBeInTheDocument();
    expect(within(analyticsSection).getByText('2 Orders')).toBeInTheDocument();
  });

  it('shows clean empty analytics state when no non-cancelled orders exist', async () => {
    mockOrdersState.orders = [];

    render(
      <MemoryRouter>
        <OrderHistoryPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('No completed or live order data to chart yet')).toBeInTheDocument();
  });
});
