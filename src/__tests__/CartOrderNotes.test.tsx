import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider, useCart } from '../context/CartContext';
import { CartDrawer } from '../components/CartDrawer';
import { buildOrderSpeechText } from '../utils/kitchenSpeechService';
import type { DispatchOrder } from '../context/MenuContext';

const navigateSpy = vi.hoisted(() => vi.fn());

const menuMock = vi.hoisted(() => ({
  orderStatus: 'none' as const,
  setOrderStatus: vi.fn(),
  activeOrderId: null as string | null,
  startOrderTracking: vi.fn(() => 'ORD-NOTE-901'),
  clearOrderTracking: vi.fn(),
  whatsappNumber: '919876543210',
  addDispatchOrder: vi.fn(),
  activeTableNumber: '04',
  activeTenant: {
    id: 'sri-harivansh',
    name: 'Sri Harivansh Kitchens',
    websiteConfig: { upiId: 'sriharivansh@icici' },
  },
  selectedDietaryPreferences: ['no-onion-garlic'],
}));

const authMock = vi.hoisted(() => ({
  user: {
    uid: 'guest-diner-1',
    name: 'Meera Devi',
    email: 'meera@example.com',
    phone: '+91 98765 43210',
    role: 'user' as const,
    isSuperAdmin: false,
    isVerified: true,
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateSpy,
  };
});

vi.mock('../context/MenuContext', () => ({
  useMenu: () => menuMock,
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => authMock,
}));

const SeededCartHarness: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addToCart, cartItems } = useCart();

  React.useEffect(() => {
    if (cartItems.length === 0) {
      addToCart({
        dishId: 'dish-paneer',
        name: 'Royal Shahi Paneer',
        region: 'North India',
        basePrice: 280,
        quantity: 2,
        spiceLevel: 'Mild',
        components: [],
        specialRequest: '',
      });
    }
  }, [addToCart, cartItems.length]);

  return <>{children}</>;
};

describe('Menu Customer Checkout Order Notes', () => {
  beforeEach(() => {
    localStorage.clear();
    navigateSpy.mockReset();
    menuMock.startOrderTracking.mockClear();
    menuMock.addDispatchOrder.mockClear();
    vi.restoreAllMocks();
    Object.defineProperty(window.navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  it('allows diners to enter Order Notes & dietary presets at checkout and dispatches notes to kitchen & API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, orderId: 'ORD-NOTE-901' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(
      <MemoryRouter initialEntries={['/menu']}>
        <CartProvider>
          <SeededCartHarness>
            <CartDrawer />
          </SeededCartHarness>
        </CartProvider>
      </MemoryRouter>
    );

    const notesInput = (await screen.findByLabelText(/Order Notes/i)) as HTMLTextAreaElement;
    expect(notesInput).toBeInTheDocument();
    expect(notesInput.maxLength).toBe(400);

    // Quick preset appends dietary instruction cleanly
    fireEvent.click(screen.getByRole('button', { name: /\+ Jain Prep/i }));
    expect(notesInput.value).toBe('Jain Prep');

    // Menu dietary filter shortcut is also available when filters are active
    fireEvent.click(screen.getByRole('button', { name: /\+ Apply menu dietary filters/i }));
    expect(notesInput.value).toContain('Jain Prep');
    expect(notesInput.value).toContain('no-onion-garlic');

    // Custom allergy/kitchen request entry
    const customNote = 'Jain Prep · Strictly no peanuts or cashew garnish';
    fireEvent.change(notesInput, {
      target: { value: customNote },
    });
    expect(screen.getByText(`${customNote.length}/400`)).toBeInTheDocument();

    // Place order & verify dispatched payloads carry sanitized customer Order Notes
    fireEvent.click(screen.getByRole('button', { name: /Place Table Order/i }));

    await waitFor(() => {
      expect(menuMock.addDispatchOrder).toHaveBeenCalledTimes(1);
    });

    expect(menuMock.addDispatchOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        notes: customNote,
        itemsSummary: '2x Royal Shahi Paneer',
      })
    );

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/orders',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining(customNote),
      })
    );

    expect(navigateSpy).toHaveBeenCalledWith('/order-status/ORD-NOTE-901');
  });

  it('includes order notes in kitchen TTS speech announcements', () => {
    const orderWithNotes: DispatchOrder = {
      id: 'ORD-7712',
      customerName: 'Table 05',
      phone: '+91 98111 22334',
      orderType: 'dine-in',
      address: 'Table 05',
      itemsSummary: '1x Marwari Thali',
      totalAmount: 350,
      status: 'received',
      notes: 'No onion, no garlic, severe peanut allergy',
      createdAt: new Date().toISOString(),
    };

    const spoken = buildOrderSpeechText(orderWithNotes, false);
    expect(spoken).toContain('Order notes: No onion, no garlic, severe peanut allergy.');
  });
});
