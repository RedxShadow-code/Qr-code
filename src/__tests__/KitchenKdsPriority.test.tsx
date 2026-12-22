import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  computeAveragePrepThresholdMinutes,
  getOrderElapsedMinutes,
  isOrderExceedingPrepThreshold,
} from '../utils/kitchenPrepThreshold';
import { KitchenKds } from '../pages/KitchenKds';
import type { DispatchOrder } from '../context/MenuContext';

const mockOrdersHolder = vi.hoisted(() => ({
  orders: [] as DispatchOrder[],
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  query: (...args: unknown[]) => args,
  orderBy: (...args: unknown[]) => args,
  updateDoc: vi.fn().mockResolvedValue(undefined),
  setDoc: vi.fn().mockResolvedValue(undefined),
  onSnapshot: (_ref: unknown, onNext: (snap: { forEach: (cb: (d: { id: string; data: () => DispatchOrder }) => void) => void }) => void) => {
    onNext({
      forEach: (cb) => {
        mockOrdersHolder.orders.forEach((order) => {
          cb({ id: order.id, data: () => order });
        });
      },
    });
    return () => {};
  },
}));

vi.mock('../lib/firebase', () => ({
  db: { type: 'mock-db' },
  auth: { currentUser: null },
  googleProvider: {},
}));

const menuMock = vi.hoisted(() => ({
  restaurantName: 'Sri Harivansh Kitchens',
  activeTenant: { id: 'sri-harivansh', name: 'Sri Harivansh Kitchens' },
  activeTenantId: 'sri-harivansh',
  currencySymbol: '₹',
  dishes: [],
  categories: [],
}));

const toastMock = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

const authMock = vi.hoisted(() => ({
  user: {
    uid: 'chef-1',
    name: 'Chef Govind',
    email: 'govind.chef@gmail.com',
    role: 'kitchen' as const,
    isSuperAdmin: false,
    isVerified: true,
  },
  isSuperAdmin: false,
}));

vi.mock('../context/MenuContext', () => ({
  useMenu: () => menuMock,
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => toastMock,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => authMock,
}));

vi.mock('../components/kitchen/KitchenPerformanceChart', () => ({
  KitchenPerformanceChart: () => <div data-testid="mock-perf-chart" />,
}));

vi.mock('../components/OfflineIndicator', () => ({
  OfflineIndicator: () => null,
}));

describe('KitchenKds Priority threshold & visual indicator', () => {
  beforeEach(() => {
    localStorage.clear();
    mockOrdersHolder.orders = [];
  });

  it('computes average prep threshold from completed orders and falls back cleanly to 15m SLA', () => {
    const fallback = computeAveragePrepThresholdMinutes([]);
    expect(fallback.thresholdMinutes).toBe(15);
    expect(fallback.source).toBe('default-sla');

    const now = Date.now();
    const completedOrders: DispatchOrder[] = [
      {
        id: 'C1',
        customerName: 'Guest 1',
        phone: '9999999999',
        orderType: 'dine-in',
        itemsSummary: '1x Thali',
        totalAmount: 300,
        status: 'dispatched',
        createdAt: new Date(now - 10 * 60000).toISOString(),
        readyAt: new Date(now).toISOString(),
      },
      {
        id: 'C2',
        customerName: 'Guest 2',
        phone: '9999999999',
        orderType: 'dine-in',
        itemsSummary: '1x Dosa',
        totalAmount: 200,
        status: 'delivered',
        createdAt: new Date(now - 16 * 60000).toISOString(),
        prepStartedAt: new Date(now - 14 * 60000).toISOString(),
        readyAt: new Date(now).toISOString(),
      },
    ];

    const computed = computeAveragePrepThresholdMinutes(completedOrders);
    // (10 + 14) / 2 = 12 minutes
    expect(computed.thresholdMinutes).toBe(12);
    expect(computed.sampleCount).toBe(2);
    expect(computed.source).toBe('completed-orders');

    expect(
      isOrderExceedingPrepThreshold(
        { status: 'preparing', createdAt: new Date(now - 15 * 60000).toISOString() },
        12,
        now
      )
    ).toBe(true);

    expect(
      isOrderExceedingPrepThreshold(
        { status: 'preparing', createdAt: new Date(now - 8 * 60000).toISOString() },
        12,
        now
      )
    ).toBe(false);

    // Completed/dispatched tickets never trigger active priority alerts
    expect(
      isOrderExceedingPrepThreshold(
        { status: 'dispatched', createdAt: new Date(now - 40 * 60000).toISOString() },
        12,
        now
      )
    ).toBe(false);

    expect(getOrderElapsedMinutes({ createdAt: new Date(now - 19 * 60000).toISOString() }, now)).toBe(19);
  });

  it('highlights only orders exceeding the average prep threshold with a pulsing red border and Priority label', async () => {
    const now = Date.now();
    mockOrdersHolder.orders = [
      // Completed baseline order establishing 12m average threshold
      {
        id: 'DONE-12M',
        customerName: 'Completed Baseline',
        phone: '9811111111',
        orderType: 'dine-in',
        itemsSummary: '1x Marwari Thali',
        totalAmount: 350,
        status: 'delivered',
        createdAt: new Date(now - 12 * 60000).toISOString(),
        readyAt: new Date(now).toISOString(),
      },
      // Fast active order (5m <= 12m threshold)
      {
        id: 'KDS-FAST',
        customerName: 'On-Time Table',
        phone: '9811111112',
        orderType: 'dine-in',
        itemsSummary: '1x Masala Chai',
        totalAmount: 80,
        status: 'received',
        createdAt: new Date(now - 5 * 60000).toISOString(),
      },
      // Delayed queued order (19m > 12m threshold)
      {
        id: 'KDS-DELAYED-Q',
        customerName: 'Delayed Queued Guest',
        phone: '9811111113',
        orderType: 'dine-in',
        itemsSummary: '2x Paneer Lababdar',
        totalAmount: 560,
        status: 'received',
        createdAt: new Date(now - 19 * 60000).toISOString(),
      },
      // Delayed cooking order (24m > 12m threshold)
      {
        id: 'KDS-DELAYED-COOK',
        customerName: 'Delayed Cooking Guest',
        phone: '9811111114',
        orderType: 'delivery',
        itemsSummary: '1x Dal Baati Churma',
        totalAmount: 420,
        status: 'preparing',
        createdAt: new Date(now - 24 * 60000).toISOString(),
        prepStartedAt: new Date(now - 20 * 60000).toISOString(),
      },
    ];

    render(
      <MemoryRouter>
        <KitchenKds />
      </MemoryRouter>
    );

    // Threshold calculated dynamically from DONE-12M = 12m
    expect(await screen.findByText(/Avg Prep Threshold:/i)).toBeInTheDocument();
    expect(screen.getByText('12m')).toBeInTheDocument();

    // Fast order must NOT show pulsing red border or Priority label
    const fastCard = screen.getByTestId('kds-order-card-KDS-FAST');
    expect(within(fastCard).queryByTestId('priority-label-KDS-FAST')).not.toBeInTheDocument();
    expect(within(fastCard).queryByTestId('pulsing-red-border-KDS-FAST')).not.toBeInTheDocument();

    // Delayed queued order MUST show explicit 'Priority' label + pulsing red border
    const delayedQueuedCard = screen.getByTestId('kds-order-card-KDS-DELAYED-Q');
    const queuedPriority = within(delayedQueuedCard).getByTestId('priority-label-KDS-DELAYED-Q');
    expect(queuedPriority).toHaveTextContent('Priority');
    const queuedBorder = within(delayedQueuedCard).getByTestId('pulsing-red-border-KDS-DELAYED-Q');
    expect(queuedBorder.className).toContain('border-red-500');
    expect(queuedBorder.className).toContain('animate-pulse');

    // Delayed cooking order MUST show explicit 'Priority' label + pulsing red border
    const delayedCookingCard = screen.getByTestId('kds-order-card-KDS-DELAYED-COOK');
    const cookingPriority = within(delayedCookingCard).getByTestId('priority-label-KDS-DELAYED-COOK');
    expect(cookingPriority).toHaveTextContent('Priority');
    const cookingBorder = within(delayedCookingCard).getByTestId('pulsing-red-border-KDS-DELAYED-COOK');
    expect(cookingBorder.className).toContain('border-red-500');
    expect(cookingBorder.className).toContain('animate-pulse');
  });
});
