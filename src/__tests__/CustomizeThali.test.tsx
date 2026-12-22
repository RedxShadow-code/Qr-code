import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DishCard } from '../components/DishCard';
import { CartDrawer } from '../components/CartDrawer';
import { menuData, Dish } from '../data/menuData';

const cartSpies = vi.hoisted(() => ({
  addToCart: vi.fn(),
  setIsCartOpen: vi.fn(),
  updateQuantity: vi.fn(),
  removeFromCart: vi.fn(),
  clearCart: vi.fn(),
}));

const sampleThali: Dish = menuData.find((d) => d.id === 'dal-baati-churma')!;

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cartItems: [
      {
        id: 'cart-dal-baati-1',
        dishId: 'dal-baati-churma',
        name: 'Dal Baati Churma (Royal Heritage Thali (4 Baati + Gatte))',
        region: 'Rajasthan',
        basePrice: 310,
        quantity: 1,
        portionSize: 'Royal Heritage Thali (4 Baati + Gatte)',
        excludedSides: ['Pickle'],
        spiceLevel: 'Medium',
        components: [
          { name: 'Dal', countAdjustment: 0, extraPrice: 30 },
          { name: 'Baati', countAdjustment: 0, extraPrice: 20 },
        ],
        specialRequest: '',
        itemTotal: 310,
      },
    ],
    cartCount: 1,
    cartTotal: 310,
    deliveryType: 'dine-in',
    setDeliveryType: vi.fn(),
    deliveryAddress: '',
    setDeliveryAddress: vi.fn(),
    tableNumber: '04',
    setTableNumber: vi.fn(),
    customerName: 'Aarav',
    setCustomerName: vi.fn(),
    customerPhone: '9876543210',
    setCustomerPhone: vi.fn(),
    pickupTime: '',
    setPickupTime: vi.fn(),
    orderNotes: '',
    setOrderNotes: vi.fn(),
    isCartOpen: true,
    setIsCartOpen: cartSpies.setIsCartOpen,
    addToCart: cartSpies.addToCart,
    updateQuantity: cartSpies.updateQuantity,
    removeFromCart: cartSpies.removeFromCart,
    clearCart: cartSpies.clearCart,
  }),
}));

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    orderStatus: 'none',
    setOrderStatus: vi.fn(),
    activeOrderId: null,
    startOrderTracking: vi.fn(),
    clearOrderTracking: vi.fn(),
    whatsappNumber: '919876543210',
    addDispatchOrder: vi.fn(),
    activeTableNumber: '04',
    activeTenant: {
      id: 'sri-harivansh',
      slug: 'sri-harivansh',
      name: 'Sri Harivansh Kitchens',
      status: 'active',
    },
    selectedDietaryPreferences: [],
  }),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    t: (key: string) => key,
  }),
}));

vi.mock('../components/cart/UpiPaymentModal', () => ({
  UpiPaymentModal: () => null,
}));

describe('Customize Thali feature on DishCard & CartDrawer', () => {
  beforeEach(() => {
    cartSpies.addToCart.mockReset();
  });

  it('renders Customize Thali trigger and lets diners switch portions and toggle side dishes', () => {
    render(
      <MemoryRouter>
        <DishCard dish={sampleThali} index={0} allowCustomizeThali={true} />
      </MemoryRouter>
    );

    const customizeBtn = screen.getByTestId(`customize-thali-${sampleThali.id}`);
    expect(customizeBtn).toHaveTextContent('Customize Thali');

    fireEvent.click(customizeBtn);

    expect(screen.getByText('Customize Thali Sides')).toBeInTheDocument();
    expect(screen.getByText('Select Portion Size:')).toBeInTheDocument();

    // Switch portion to Royal Heritage Thali (₹310)
    const royalBtn = screen.getByTestId('portion-option-v-royal');
    fireEvent.click(royalBtn);
    expect(royalBtn).toHaveAttribute('aria-pressed', 'true');

    // Deselect Pickle side dish and re-toggle Churma off
    const pickleToggle = screen.getByTestId('side-toggle-pickle');
    expect(pickleToggle).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(pickleToggle);
    expect(pickleToggle).toHaveAttribute('aria-pressed', 'false');
    expect(pickleToggle).toHaveTextContent('Removed');
    expect(screen.getByText('Omitted 1 side')).toBeInTheDocument();

    // Verify cannot remove every single side (1-side minimum guard)
    fireEvent.click(screen.getByTestId('side-toggle-dal'));
    fireEvent.click(screen.getByTestId('side-toggle-baati'));
    fireEvent.click(screen.getByTestId('side-toggle-churma'));
    const gheeToggle = screen.getByTestId('side-toggle-pure-ghee');
    expect(gheeToggle).toBeDisabled();
    expect(gheeToggle).toHaveAttribute('aria-pressed', 'true');

    // Restore Dal, Baati, Churma & keep only Pickle excluded
    fireEvent.click(screen.getByTestId('side-toggle-dal'));
    fireEvent.click(screen.getByTestId('side-toggle-baati'));
    fireEvent.click(screen.getByTestId('side-toggle-churma'));

    const submitBtn = screen.getByRole('button', { name: /Add to Cart · ₹310/i });
    fireEvent.click(submitBtn);

    expect(cartSpies.addToCart).toHaveBeenCalledTimes(1);
    expect(cartSpies.addToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        dishId: 'dal-baati-churma',
        basePrice: 310,
        portionSize: 'Royal Heritage Thali (4 Baati + Gatte)',
        excludedSides: ['Pickle'],
      })
    );
  });

  it('displays selected portionSize and omitted side dishes inside CartDrawer', () => {
    render(
      <MemoryRouter>
        <CartDrawer />
      </MemoryRouter>
    );

    expect(screen.getByText(/Portion: Royal Heritage Thali/i)).toBeInTheDocument();
    expect(screen.getByText(/No Pickle/i)).toBeInTheDocument();
  });
});
