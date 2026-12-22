import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ChefsDailySpecialThalisSection } from '../components/menu/ChefsDailySpecialThalisSection';
import { RegionalThaliMasonry } from '../components/heritage/RegionalThaliMasonry';
import { CartPulseBadge } from '../components/common/CartPulseBadge';
import { DishCard } from '../components/DishCard';

const mockAddToCart = vi.fn();

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    addToCart: mockAddToCart,
    cartItems: [],
    cartCount: 0,
    cartTotal: 0,
    cartPulseSeq: 0,
  }),
}));

vi.mock('../utils/currencyStore', () => ({
  useCurrencyStore: () => ({
    formatMenuPrice: (amount: number) => `₹${amount}`,
  }),
}));

vi.mock('../utils/soundEffects', () => ({
  soundEffects: {
    playVoiceMatchChime: vi.fn(),
  },
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: vi.fn(),
    t: (_key: string, fallback?: string) => fallback || _key,
  }),
}));

describe('Dietary Preference Indicator Tags & Instant Filtering', () => {
  beforeEach(() => {
    mockAddToCart.mockClear();
  });

  it('renders Jain, Vegan, and Gluten-Free tags on daily special thalis and filters instantaneously', () => {
    const onCustomize = vi.fn();
    render(
      <ChefsDailySpecialThalisSection
        selectedRegion="all"
        isOrderable={true}
        onCustomizeThali={onCustomize}
      />
    );

    // All 4 daily special thalis render initially
    expect(document.querySelectorAll('[data-thali-card="true"]').length).toBe(4);

    // Distinct indicator tags exist on the Konkani plant-based thali card
    expect(
      screen.getByTestId('thali-card-daily-special-konkani-vegan-thali-tag-vegan')
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('thali-card-daily-special-konkani-vegan-thali-tag-gluten-free')
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('thali-card-daily-special-konkani-vegan-thali-tag-jain')
    ).toBeInTheDocument();

    // Instant toggle via top quick filter bar (Vegan -> 1 thali)
    fireEvent.click(screen.getByTestId('thali-dietary-toggle-vegan'));
    expect(screen.getByTestId('thali-dietary-toggle-vegan')).toHaveAttribute('aria-pressed', 'true');
    expect(document.querySelectorAll('[data-thali-card="true"]').length).toBe(1);
    expect(
      screen.getByTestId('special-thali-card-daily-special-konkani-vegan-thali')
    ).toBeInTheDocument();

    // Clear resets back to all 4 thalis
    fireEvent.click(screen.getByTestId('thali-dietary-toggle-clear'));
    expect(document.querySelectorAll('[data-thali-card="true"]').length).toBe(4);

    // Clicking a tag directly on a card also toggles the instant filter (Gluten-Free -> 3 thalis)
    fireEvent.click(screen.getByTestId('thali-card-daily-special-gujarati-thali-tag-gluten-free'));
    expect(screen.getByTestId('thali-dietary-toggle-gluten-free')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(document.querySelectorAll('[data-thali-card="true"]').length).toBe(3);
  });

  it('renders Jain, Vegan, and Gluten-Free tags on regional thali cards and filters instantaneously', async () => {
    render(<RegionalThaliMasonry />);

    // Verify Vegan card tag exists on Konkani thali
    expect(
      screen.getByTestId('regional-thali-konkani-coastal-sattvic-thali-tag-vegan')
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('regional-thali-rajasthani-royal-thali-tag-jain')
    ).toBeInTheDocument();
    expect(
      screen.getByTestId('regional-thali-punjabi-vedic-pind-thali-tag-gluten-free')
    ).toBeInTheDocument();

    // Toggle Vegan -> only Konkani thali remains (await AnimatePresence exit)
    fireEvent.click(screen.getByTestId('regional-thali-dietary-vegan'));
    expect(screen.getByText('Konkani Coastal Sattvic Thali')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Rajasthani Royal Marwadi Thali')).not.toBeInTheDocument();
    });

    // Clear and toggle Jain -> Rajasthani, Gujarati, Maharashtrian, Odia (4)
    fireEvent.click(screen.getByTestId('regional-thali-dietary-clear'));
    fireEvent.click(screen.getByTestId('regional-thali-dietary-jain'));
    await waitFor(() => {
      expect(screen.queryByText('Punjabi Vedic Pind Thali')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Rajasthani Royal Marwadi Thali')).toBeInTheDocument();
    expect(screen.getByText('Gujarati Kathiyawadi & Surati Mahabhog')).toBeInTheDocument();
    expect(screen.getByText('Maharashtrian Peshwai Naivedya Thali')).toBeInTheDocument();
    expect(screen.getByText('Odia Jagannath Mahaprasad Thali')).toBeInTheDocument();
  });

  it('shows interactive dietary tag toggles on DishCard when onToggleDietaryFilter is provided', () => {
    const onToggle = vi.fn();
    const sampleDish = {
      id: 'sample-konkani-dish',
      name: 'Kokum Coconut Sol Kadhi',
      region: 'Maharashtra',
      category: ['beverages'],
      description: 'Cooling coastal plant-based drink with zero onion or garlic.',
      price: 120,
      image: '/images/sattvic_saffron_beverage.jpg',
      isAvailable: true,
      spiceLevel: 'Mild',
      tags: ['jain', 'vegan', 'gluten-free'],
      components: [],
    } as unknown as Parameters<typeof DishCard>[0]['dish'];

    render(
      <DishCard
        dish={sampleDish}
        index={0}
        showDietaryLabels={true}
        activeDietaryFilters={['vegan']}
        onToggleDietaryFilter={onToggle}
      />
    );

    const veganTag = screen.getByRole('button', { name: /Vegan/i });
    expect(veganTag).toHaveAttribute('aria-pressed', 'true');
    expect(veganTag).toHaveAttribute('data-active-highlight', 'true');

    fireEvent.click(veganTag);
    expect(onToggle).toHaveBeenCalledWith('vegan');
  });
});

describe('CartPulseBadge', () => {
  it('hides when cart count is zero', () => {
    const { container } = render(<CartPulseBadge count={0} pulseKey={0} testId="cart-badge" />);
    expect(container.firstChild).toBeNull();
  });

  it('renders item count and updates pulse sequence when items are added or updated', () => {
    const { rerender } = render(<CartPulseBadge count={1} pulseKey={1} testId="cart-badge" />);
    const badge = screen.getByTestId('cart-badge');
    expect(badge).toHaveTextContent('1');
    expect(badge).toHaveAttribute('data-pulse-seq', '1');

    rerender(<CartPulseBadge count={3} pulseKey={2} testId="cart-badge" />);
    const updatedBadge = screen.getByTestId('cart-badge');
    expect(updatedBadge).toHaveTextContent('3');
    expect(updatedBadge).toHaveAttribute('data-pulse-seq', '2');
  });
});
