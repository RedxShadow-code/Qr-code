import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { RealTimeTableOccupancy } from '../components/manager/RealTimeTableOccupancy';
import { CartDrawer } from '../components/CartDrawer';
import { Menu } from '../pages/Menu';
import { firestoreDatabaseService } from '../server/services/firestoreDatabase.service';
import type { TableOccupancyRecord } from '../services/firebaseSyncService';

const mockSetTableOccupancyStatusInFirestore = vi.fn(async (_tenantId: string, payload: any) => ({
  id: payload.id || `floor-main__${payload.tableNumber}`,
  tenantId: _tenantId,
  ...payload,
  updatedAt: new Date().toISOString()
}));

const mockState = {
  blockedTables: new Set<string>(['02'])
};

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToTableOccupancy: vi.fn((_tenantId, onUpdated) => {
      const initial: TableOccupancyRecord[] = [
        {
          id: 'floor-main__01',
          tenantId: 'sri-harivansh',
          tableNumber: '01',
          floorId: 'floor-main',
          floorName: 'Main Dining Hall',
          status: 'empty',
          isActive: true,
          updatedAt: new Date().toISOString()
        },
        {
          id: 'floor-main__02',
          tenantId: 'sri-harivansh',
          tableNumber: '02',
          floorId: 'floor-main',
          floorName: 'Main Dining Hall',
          status: 'closed',
          isActive: false,
          updatedAt: new Date().toISOString()
        }
      ];
      onUpdated(initial);
      return vi.fn();
    }),
    setTableOccupancyStatusInFirestore: (tenantId: string, payload: any) =>
      mockSetTableOccupancyStatusInFirestore(tenantId, payload)
  };
});

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    activeTenant: {
      id: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      slug: 'sri-harivansh',
      featureEntitlements: {
        dietaryFilters: true,
        regionalMap: true,
        customizeThali: true
      }
    },
    tenants: [
      {
        id: 'sri-harivansh',
        name: 'Sri Harivansh Kitchens',
        slug: 'sri-harivansh',
        status: 'active'
      }
    ],
    floors: [
      {
        id: 'floor-main',
        name: 'Main Dining Hall',
        tables: ['01', '02']
      }
    ],
    dishes: [
      {
        id: 'dish-1',
        name: 'Rajasthani Sattvic Thali',
        region: 'Rajasthan',
        price: 380,
        category: ['Thali'],
        subcategory: 'Royal Thali',
        tags: ['sattvic'],
        description: 'Traditional thali',
        components: ['Dal', 'Bati', 'Churma'],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        image: '/images/thali.jpg',
        isAvailable: true,
        isActive: true
      }
    ],
    categories: [
      {
        id: 'thali',
        name: 'Thali',
        subcategories: [],
        isAvailable: true
      }
    ],
    dispatchOrders: [],
    currencySymbol: '₹',
    whatsappNumber: '919999999999',
    orderStatus: 'none',
    setOrderStatus: vi.fn(),
    activeOrderId: null,
    startOrderTracking: vi.fn(() => 'ORD-TEST-1'),
    clearOrderTracking: vi.fn(),
    addDispatchOrder: vi.fn(),
    activeTableNumber: '02',
    setActiveTableNumber: vi.fn(),
    clearActiveTable: vi.fn(),
    websiteConfig: { showDietaryFilterToggles: true },
    isCurrentTenantSuspended: false,
    switchTenant: vi.fn(),
    isFullMenuPaused: false,
    pauseReason: '',
    selectedDietaryPreferences: [],
    toggleDietaryPreference: vi.fn(),
    clearDietaryPreferences: vi.fn(),
    isDishDietaryCompliant: () => true,
    isTableBlockedForOrders: (tableNum?: string | null) => {
      const clean = String(tableNum || '').trim();
      if (mockState.blockedTables.has(clean)) {
        return {
          blocked: true,
          status: 'closed' as const,
          reason: `Table ${clean} is currently closed and not accepting new orders.`
        };
      }
      return { blocked: false };
    }
  })
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null })
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (k: string) => k })
}));

const mockSetDeliveryType = vi.fn();
vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cartItems: [
      {
        id: 'cart-1',
        dishId: 'dish-1',
        name: 'Rajasthani Sattvic Thali',
        region: 'Rajasthan',
        basePrice: 380,
        quantity: 1,
        itemTotal: 380,
        components: []
      }
    ],
    isCartOpen: true,
    setIsCartOpen: vi.fn(),
    updateQuantity: vi.fn(),
    removeFromCart: vi.fn(),
    cartTotal: 380,
    cartCount: 1,
    deliveryType: 'dine-in',
    setDeliveryType: mockSetDeliveryType,
    deliveryAddress: '',
    setDeliveryAddress: vi.fn(),
    tableNumber: '02',
    setTableNumber: vi.fn(),
    customerName: '',
    setCustomerName: vi.fn(),
    customerPhone: '',
    setCustomerPhone: vi.fn(),
    pickupTime: 'In 15–20 mins',
    setPickupTime: vi.fn(),
    orderNotes: '',
    setOrderNotes: vi.fn(),
    clearCart: vi.fn()
  })
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  })
}));

describe('Table Occupancy Real-Time Toggle & Order Prevention', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockState.blockedTables = new Set(['02']);
  });

  it('toggles a table between active and closed in Firestore from the Admin Table Occupancy panel', async () => {
    render(<RealTimeTableOccupancy />);

    const table01Toggle = screen.getByTestId('table-active-toggle-01');
    expect(table01Toggle).toHaveAttribute('aria-checked', 'true');

    // Close active Table 01 via real-time switch
    fireEvent.click(table01Toggle);

    await waitFor(() => {
      expect(mockSetTableOccupancyStatusInFirestore).toHaveBeenCalledWith(
        'sri-harivansh',
        expect.objectContaining({
          tableNumber: '01',
          status: 'closed',
          isActive: false
        })
      );
    });

    // Reopen closed Table 02 via Reopen button
    const table02Card = screen.getByTestId('occupancy-table-02');
    expect(within(table02Card).getByText(/Orders Blocked/i)).toBeInTheDocument();

    fireEvent.click(within(table02Card).getByRole('button', { name: /Reopen Table/i }));

    await waitFor(() => {
      expect(mockSetTableOccupancyStatusInFirestore).toHaveBeenCalledWith(
        'sri-harivansh',
        expect.objectContaining({
          tableNumber: '02',
          status: 'empty',
          isActive: true
        })
      );
    });
  });

  it('prevents placing new dine-in orders in CartDrawer when target table is closed', () => {
    render(
      <MemoryRouter>
        <CartDrawer />
      </MemoryRouter>
    );

    expect(screen.getByTestId('cart-table-blocked-alert')).toBeInTheDocument();
    expect(screen.getByText(/Table 02 is currently closed/i)).toBeInTheDocument();

    const placeOrderBtn = document.getElementById('place-table-order-btn') as HTMLButtonElement;
    const upiBtn = document.getElementById('pay-via-upi-btn') as HTMLButtonElement;
    const payOnlineBtn = document.getElementById('pay-online-btn') as HTMLButtonElement;
    const waBtn = document.getElementById('checkout-wa-btn') as HTMLButtonElement;

    expect(placeOrderBtn).toBeDisabled();
    expect(upiBtn).toBeDisabled();
    expect(payOnlineBtn).toBeDisabled();
    expect(waBtn).toBeDisabled();
  });

  it('displays a table-closed banner on the guest Menu page when a closed table is active', async () => {
    render(
      <MemoryRouter initialEntries={['/menu?table=02']}>
        <Menu />
      </MemoryRouter>
    );

    await waitFor(
      () => {
        expect(screen.getByTestId('menu-table-blocked-alert')).toBeInTheDocument();
      },
      { timeout: 1500 }
    );

    expect(screen.getByText(/Table 02 is currently Closed — New Orders Paused/i)).toBeInTheDocument();
  });

  it('blocks server order creation when table is inactive/closed and permits orders once reopened', async () => {
    await firestoreDatabaseService.upsertTableOccupancy('sri-harivansh', {
      id: 'floor-main__05',
      tableNumber: '05',
      floorId: 'floor-main',
      floorName: 'Main Dining Hall',
      status: 'closed',
      isActive: false
    });

    await expect(
      firestoreDatabaseService.createOrder({
        tenantId: 'sri-harivansh',
        tableNumber: '05',
        orderType: 'dine-in',
        items: [
          {
            id: 'sh-1',
            name: 'Dal Bati Churma Thali',
            price: 380,
            quantity: 1
          }
        ]
      })
    ).rejects.toThrow(/not accepting new orders/i);

    // Reopen Table 05 and confirm order succeeds
    await firestoreDatabaseService.upsertTableOccupancy('sri-harivansh', {
      id: 'floor-main__05',
      tableNumber: '05',
      floorId: 'floor-main',
      floorName: 'Main Dining Hall',
      status: 'empty',
      isActive: true
    });

    const created = await firestoreDatabaseService.createOrder({
      tenantId: 'sri-harivansh',
      tableNumber: '05',
      orderType: 'dine-in',
      items: [
        {
          id: 'sh-1',
          name: 'Dal Bati Churma Thali',
          price: 380,
          quantity: 1
        }
      ]
    });

    expect(created.tableNumber).toBe('05');
    expect(created.status).toBe('received');
  });
});
