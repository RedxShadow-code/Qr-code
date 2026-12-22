import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChefsDailySpecialThalisSection } from '../components/menu/ChefsDailySpecialThalisSection';
import { ThaliCustomizerModal } from '../components/menu/ThaliCustomizerModal';
import {
  DAILY_SPECIAL_SATTVIC_THALIS,
  THALI_REGION_PRESETS,
  computeCustomThaliTotal,
} from '../data/thaliCustomizerData';

const mockAddToCart = vi.fn();
const mockToastSuccess = vi.fn();
const mockToastInfo = vi.fn();

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: mockAddToCart,
    cartItems: [],
    cartCount: 0,
    cartTotal: 0,
  }),
}));

vi.mock('../utils/currencyStore', () => ({
  useCurrencyStore: () => ({
    formatMenuPrice: (amount: number) => `₹${amount}`,
  }),
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: mockToastSuccess,
    info: mockToastInfo,
    error: vi.fn(),
  }),
}));

describe("Chef's Daily Special Sattvic Thalis & Customizer", () => {
  beforeEach(() => {
    mockAddToCart.mockClear();
    mockToastSuccess.mockClear();
    mockToastInfo.mockClear();
  });

  it('computes custom thali totals across regional slots and portion sizes', () => {
    const rajStandard = computeCustomThaliTotal(
      260,
      THALI_REGION_PRESETS.Rajasthan.selections,
      'standard'
    );
    expect(rajStandard).toBe(280); // 260 + 20 (Gatte ki Sabzi)

    const gujRoyal = computeCustomThaliTotal(
      275,
      THALI_REGION_PRESETS.Gujarat.selections,
      'royal'
    );
    expect(gujRoyal).toBe(415); // 275 + 15 + 30 + 20 + 75
  });

  it('renders daily special thali cards with hover scale transitions and supports customize & quick add', () => {
    const onCustomize = vi.fn();
    render(
      <ChefsDailySpecialThalisSection
        selectedRegion="all"
        isOrderable={true}
        onCustomizeThali={onCustomize}
      />
    );

    expect(screen.getByText("Chef's Daily Special Sattvic Thalis")).toBeInTheDocument();
    const cards = document.querySelectorAll('[data-thali-card="true"]');
    expect(cards.length).toBe(DAILY_SPECIAL_SATTVIC_THALIS.length);
    expect(cards[0].className).toContain('hover:scale-[1.02]');
    expect(cards[0].className).toContain('hover:-translate-y-1');

    fireEvent.click(screen.getByTestId('build-custom-thali-btn'));
    expect(onCustomize).toHaveBeenCalledWith(null);

    const firstThali = DAILY_SPECIAL_SATTVIC_THALIS[0];
    fireEvent.click(screen.getByTestId(`customize-thali-btn-${firstThali.id}`));
    expect(onCustomize).toHaveBeenCalledWith(firstThali);

    fireEvent.click(screen.getByTestId(`add-special-thali-btn-${firstThali.id}`));
    expect(mockAddToCart).toHaveBeenCalledTimes(1);
    expect(mockAddToCart).toHaveBeenCalledWith(
      expect.objectContaining({
        dishId: firstThali.id,
        name: firstThali.name,
        region: firstThali.region,
      })
    );
  });

  it('allows guests to switch state presets, pick custom bread/dal/sabzi/dessert, and add to order', () => {
    const onClose = vi.fn();
    render(
      <ThaliCustomizerModal
        isOpen={true}
        initialThali={DAILY_SPECIAL_SATTVIC_THALIS[0]}
        isOrderable={true}
        onClose={onClose}
      />
    );

    expect(screen.getByTestId('thali-customizer-modal')).toBeInTheDocument();
    expect(screen.getByTestId('thali-customizer-total')).toHaveTextContent('₹280');

    // Switch to Maharashtra preset
    fireEvent.click(screen.getByTestId('thali-preset-maharashtra'));
    expect(screen.getByTestId('thali-customizer-summary')).toHaveTextContent('Jowar Bhakri');
    expect(screen.getByTestId('thali-customizer-summary')).toHaveTextContent('Bharli Vangi');
    expect(screen.getByTestId('thali-customizer-summary')).toHaveTextContent('Mini Puran Poli');

    // Override bread to Punjabi Makki di Roti (+20 vs +15)
    fireEvent.click(screen.getByTestId('thali-option-bread-makki-roti'));
    expect(screen.getByTestId('thali-customizer-summary')).toHaveTextContent('Makki di Roti');

    // Add to order
    fireEvent.click(screen.getByTestId('thali-customizer-submit'));
    expect(mockAddToCart).toHaveBeenCalledTimes(1);
    expect(mockToastSuccess).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
