import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  buildHistoricalPrepStats,
  calculateOrderCompletionEstimate,
  parsePrepTimeMinutes,
} from '../utils/orderPrepEstimate';
import { OrderHistory } from '../components/orders/OrderHistory';
import type { DispatchOrder } from '../context/MenuContext';
import type { Dish } from '../data/menuData';

const mockState = vi.hoisted(() => ({
  orders: [] as DispatchOrder[],
  dishes: [] as Dish[],
}));

const cartSpies = vi.hoisted(() => ({
  addToCart: vi.fn(),
  setIsCartOpen: vi.fn(),
  setOrderNotes: vi.fn(),
}));

const toastSpies = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock('../services/firebaseSyncService', () => ({
  fetchUserOrdersFromFirestore: vi.fn().mockImplementation(async () => mockState.orders),
  subscribeToUserOrders: vi.fn().mockImplementation((_uid: string, cb: (orders: DispatchOrder[]) => void) => {
    cb(mockState.orders);
    return () => {};
  }),
  saveOrderToFirestore: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'diner-99',
      name: 'Meera Devi',
      email: 'meera@sriharivansh.com',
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
    dispatchOrders: mockState.orders,
    dishes: mockState.dishes,
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => cartSpies,
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => toastSpies,
}));

vi.mock('../components/OrderTrackerModal', () => ({
  OrderTrackerModal: () => null,
}));

describe('Order History Repeat Order & Estimated Completion Time', () => {
  beforeEach(() => {
    mockState.orders = [];
    mockState.dishes = [
      {
        id: 'dish-paneer',
        name: 'Royal Shahi Paneer',
        description: 'Rich sattvic gravy with housemade paneer.',
        region: 'Vrindavan',
        category: ['main-course'],
        tags: ['Sattvic'],
        price: 260,
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        components: [],
        prepTime: '18 mins',
        isAvailable: true,
      },
      {
        id: 'dish-chai',
        name: 'Masala Chai',
        description: 'Fresh ginger and cardamom Assam tea.',
        region: 'Vrindavan',
        category: ['beverages'],
        tags: ['Sattvic'],
        price: 40,
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        components: [],
        prepTime: '6 mins',
        isAvailable: true,
      },
      {
        id: 'dish-soldout',
        name: 'Saffron Malai Ghevar',
        description: 'Traditional festive dessert with saffron syrup.',
        region: 'Braj',
        category: ['sweets'],
        tags: ['Sattvic'],
        price: 180,
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        components: [],
        isAvailable: false,
        stockCount: 0,
      },
    ];
    cartSpies.addToCart.mockReset();
    cartSpies.setIsCartOpen.mockReset();
    cartSpies.setOrderNotes.mockReset();
    toastSpies.success.mockReset();
    toastSpies.error.mockReset();
    toastSpies.info.mockReset();
  });

  it('calculates Estimated Completion Time from average item prep time and historical kitchen averages', () => {
    expect(parsePrepTimeMinutes('14-18 mins')).toBe(16);
    expect(parsePrepTimeMinutes(12)).toBe(12);

    const historicalCompleted: DispatchOrder = {
      id: 'SHK-HIST-1',
      customerName: 'Guest',
      phone: '+91 90000 00000',
      orderType: 'dine-in',
      itemsSummary: '1x Kesar Kheer',
      items: [{ id: 'dish-kheer', dishId: 'dish-kheer', name: 'Kesar Kheer', price: 135, quantity: 1 }],
      totalAmount: 135,
      status: 'delivered',
      createdAt: '2026-11-10T10:00:00.000Z',
      readyAt: '2026-11-10T10:10:00.000Z',
    };

    const stats = buildHistoricalPrepStats([historicalCompleted], mockState.dishes);
    expect(stats.byDishId.get('dish-kheer')).toBe(10);

    // Order has 18m (Royal Shahi Paneer), 6m (Masala Chai), and 10m historical (Kesar Kheer)
    // Average item prep time = (18 + 6 + 10) / 3 = 11.3 -> 11 mins
    const targetOrder: DispatchOrder = {
      id: 'SHK-EST-1',
      customerName: 'Meera Devi',
      phone: '+91 98765 43210',
      orderType: 'dine-in',
      itemsSummary: '1x Royal Shahi Paneer, 1x Masala Chai, 1x Kesar Kheer',
      items: [
        { id: 'dish-paneer', dishId: 'dish-paneer', name: 'Royal Shahi Paneer', price: 260, quantity: 1 },
        { id: 'dish-chai', dishId: 'dish-chai', name: 'Masala Chai', price: 40, quantity: 1 },
        { id: 'dish-kheer', dishId: 'dish-kheer', name: 'Kesar Kheer', price: 135, quantity: 1 },
      ],
      totalAmount: 435,
      status: 'preparing',
      createdAt: '2026-11-12T12:00:00.000Z',
    };

    const estimate = calculateOrderCompletionEstimate(targetOrder, mockState.dishes, stats);
    expect(estimate.avgItemPrepMinutes).toBeCloseTo(11.3, 1);
    expect(estimate.estimatedPrepMinutes).toBe(11);
    expect(estimate.estimatedCompletionDate?.toISOString()).toBe('2026-11-12T12:11:00.000Z');
  });

  it('displays Estimated Completion Time in both Table and Cards views and adds items to cart when Repeat Order is clicked', async () => {
    mockState.orders = [
      {
        id: 'SHK-REPEAT-101',
        customerName: 'Meera Devi',
        phone: '+91 98765 43210',
        orderType: 'dine-in',
        tableNumber: 3,
        itemsSummary: '2x Royal Shahi Paneer, 1x Masala Chai, 1x Saffron Malai Ghevar',
        items: [
          {
            id: 'dish-paneer',
            dishId: 'dish-paneer',
            name: 'Royal Shahi Paneer',
            price: 250,
            quantity: 2,
            spiceLevel: 'Mild',
            notes: 'Extra tulsi leaf',
          },
          {
            id: 'dish-chai',
            dishId: 'dish-chai',
            name: 'Masala Chai',
            price: 40,
            quantity: 1,
          },
          {
            id: 'dish-soldout',
            dishId: 'dish-soldout',
            name: 'Saffron Malai Ghevar',
            price: 180,
            quantity: 1,
          },
        ],
        notes: 'No onion or garlic please',
        totalAmount: 720,
        status: 'delivered',
        paymentMethod: 'UPI',
        createdAt: '2026-11-12T10:00:00.000Z',
      },
    ];

    render(<OrderHistory />);

    // Table view shows Estimated Completion Time header and calculated prep average
    expect(await screen.findByText('Estimated Completion Time')).toBeInTheDocument();
    expect(screen.getByText(/~10 min avg prep/i)).toBeInTheDocument();

    // Switch to Cards view and verify Estimated Completion Time & Repeat Order button render cleanly
    fireEvent.click(screen.getByRole('button', { name: /^Cards$/i }));
    expect(await screen.findByText(/Estimated Completion Time:/i)).toBeInTheDocument();

    const repeatBtn = screen.getByRole('button', { name: /^Repeat Order$/i });
    fireEvent.click(repeatBtn);

    // Should add the 2 available items with catalog pricing & original quantities/notes, skipping sold-out item
    expect(cartSpies.addToCart).toHaveBeenCalledTimes(2);
    expect(cartSpies.addToCart).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        dishId: 'dish-paneer',
        name: 'Royal Shahi Paneer',
        basePrice: 260,
        quantity: 2,
        spiceLevel: 'Mild',
        specialRequest: 'Extra tulsi leaf',
      })
    );
    expect(cartSpies.addToCart).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        dishId: 'dish-chai',
        name: 'Masala Chai',
        basePrice: 40,
        quantity: 1,
      })
    );
    expect(cartSpies.setOrderNotes).toHaveBeenCalledWith('No onion or garlic please');
    expect(cartSpies.setIsCartOpen).toHaveBeenCalledWith(true);
    expect(toastSpies.success).toHaveBeenCalledWith(
      expect.stringContaining('Added 3 items from #SHK-REPEAT-101')
    );
    expect(toastSpies.success).toHaveBeenCalledWith(
      expect.stringContaining('Saffron Malai Ghevar currently sold out')
    );
  });
});
