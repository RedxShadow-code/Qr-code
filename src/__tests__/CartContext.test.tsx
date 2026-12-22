import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { CartProvider, useCart } from '../context/CartContext';
import { offlineOrderSync } from '../services/offlineOrderSync';

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <CartProvider>{children}</CartProvider>
);

function setNetworkOnline(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  });
  window.dispatchEvent(new Event(online ? 'online' : 'offline'));
}

describe('CartContext state & offline-to-online transitions', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState({}, '', '/menu');
    setNetworkOnline(true);
    vi.restoreAllMocks();
  });

  it('throws a clear error when useCart is used outside CartProvider', () => {
    const consoleErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useCart())).toThrow(
      'useCart must be used within a CartProvider'
    );
    consoleErr.mockRestore();
  });

  it('hydrates initial table number from query string or hash fallback and defaults to 01', () => {
    window.history.replaceState({}, '', '/menu?table=09');
    const { result: queryResult } = renderHook(() => useCart(), { wrapper });
    expect(queryResult.current.tableNumber).toBe('09');

    window.history.replaceState({}, '', '/#/menu?table=14');
    const { result: hashResult } = renderHook(() => useCart(), { wrapper });
    expect(hashResult.current.tableNumber).toBe('14');

    window.history.replaceState({}, '', '/menu');
    const { result: defaultResult } = renderHook(() => useCart(), { wrapper });
    expect(defaultResult.current.tableNumber).toBe('01');
  });

  it('calculates totals accurately, merges identical items, separates customizations, and supports Unicode notes', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addToCart({
        dishId: 'dish-thali',
        name: 'शाही मारवाड़ी थाली (Marwari Thali)',
        region: 'Rajasthan',
        basePrice: 320,
        quantity: 2,
        spiceLevel: 'Medium',
        components: [
          { name: 'Extra Ghee', countAdjustment: 2, extraPrice: 30 },
          { name: 'Salad', countAdjustment: -1, extraPrice: 20 },
        ],
        specialRequest: 'बिना लहसुन प्याज · No onion/garlic',
      });
    });

    // (320 + 2*30) * 2 = 380 * 2 = 760
    expect(result.current.cartCount).toBe(2);
    expect(result.current.cartTotal).toBe(760);
    expect(result.current.isCartOpen).toBe(true);

    // Adding exact same configuration merges and sums quantities
    act(() => {
      result.current.addToCart({
        dishId: 'dish-thali',
        name: 'शाही मारवाड़ी थाली (Marwari Thali)',
        region: 'Rajasthan',
        basePrice: 320,
        quantity: 1,
        spiceLevel: 'Medium',
        components: [
          { name: 'Extra Ghee', countAdjustment: 2, extraPrice: 30 },
          { name: 'Salad', countAdjustment: -1, extraPrice: 20 },
        ],
        specialRequest: 'बिना लहसुन प्याज · No onion/garlic',
      });
    });

    expect(result.current.cartItems).toHaveLength(1);
    expect(result.current.cartCount).toBe(3);
    expect(result.current.cartTotal).toBe(1140);

    // Adding different customization creates a distinct line item
    act(() => {
      result.current.addToCart({
        dishId: 'dish-thali',
        name: 'शाही मारवाड़ी थाली (Marwari Thali)',
        region: 'Rajasthan',
        basePrice: 320,
        quantity: 1,
        spiceLevel: 'Mild',
        components: [],
        specialRequest: 'Less spice',
      });
    });

    expect(result.current.cartItems).toHaveLength(2);
    expect(result.current.cartCount).toBe(4);
    expect(result.current.cartTotal).toBe(1460);

    // updateQuantity never drops below 1
    const firstId = result.current.cartItems[0].id;
    act(() => {
      result.current.updateQuantity(firstId, -10);
    });
    expect(result.current.cartItems[0].quantity).toBe(1);
    expect(result.current.cartItems[0].itemTotal).toBe(380);
    expect(result.current.cartTotal).toBe(700);

    act(() => {
      result.current.removeFromCart(firstId);
    });
    expect(result.current.cartItems).toHaveLength(1);
    expect(result.current.cartTotal).toBe(320);

    act(() => {
      result.current.clearCart();
    });
    expect(result.current.cartItems).toHaveLength(0);
    expect(result.current.cartCount).toBe(0);
    expect(result.current.cartTotal).toBe(0);
  });

  it('keeps cart state and queued offline orders completely stable across offline-to-online transitions', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, orderId: 'ORD-SYNCED-1' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const { result } = renderHook(() => useCart(), { wrapper });

    // Transition to offline
    act(() => {
      setNetworkOnline(false);
      result.current.setDeliveryType('dine-in');
      result.current.setTableNumber('05');
      result.current.setCustomerName('Ananya Sharma');
      result.current.setCustomerPhone('+91 98111 22334');
      result.current.addToCart({
        dishId: 'dish-paneer',
        name: 'Paneer Lababdar',
        region: 'North India',
        basePrice: 280,
        quantity: 2,
        spiceLevel: 'Medium',
        components: [],
        specialRequest: 'Serve piping hot',
      });
    });

    expect(result.current.cartCount).toBe(2);
    expect(result.current.cartTotal).toBe(560);
    expect(result.current.tableNumber).toBe('05');

    // Queue order offline while disconnected
    await act(async () => {
      await offlineOrderSync.queueOrder({
        id: 'ORD-OFFLINE-CART-1',
        tenantId: 'sri-harivansh',
        tenantName: 'Sri Harivansh Kitchens',
        tableNumber: result.current.tableNumber,
        items: result.current.cartItems,
        totalAmount: result.current.cartTotal,
        customerName: result.current.customerName,
        customerPhone: result.current.customerPhone,
        deliveryType: result.current.deliveryType,
        deliveryAddress: 'Table 05',
      });
    });

    expect(offlineOrderSync.getPendingOrders()).toHaveLength(1);
    // Cart stays intact until explicit submission/clear
    expect(result.current.cartItems).toHaveLength(1);
    expect(result.current.cartTotal).toBe(560);

    // Transition back online: triggers OfflineOrderSyncService 'online' listener cleanly
    const syncedListener = vi.fn();
    window.addEventListener('offline-orders-synced', syncedListener);

    act(() => {
      setNetworkOnline(true);
    });

    await waitFor(() => {
      expect(offlineOrderSync.getPendingOrders()).toHaveLength(0);
    });

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders',
      expect.objectContaining({ method: 'POST' })
    );
    expect(syncedListener).toHaveBeenCalled();

    // Cart state remains valid across rapid online -> offline -> online oscillation
    act(() => {
      result.current.updateQuantity(result.current.cartItems[0].id, 1);
      setNetworkOnline(false);
      setNetworkOnline(true);
    });

    expect(result.current.cartCount).toBe(3);
    expect(result.current.cartTotal).toBe(840);
    expect(result.current.customerName).toBe('Ananya Sharma');
    expect(result.current.deliveryType).toBe('dine-in');

    window.removeEventListener('offline-orders-synced', syncedListener);
  });
});
