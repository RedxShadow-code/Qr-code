import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { OfficeBoxService } from '../pages/OfficeBoxService';

const { mockCustomBoxConfig, mockMenuValue } = vi.hoisted(() => {
  const config = {
    minDishes: 3,
    items: [
      {
        id: 'steamed-rice',
        name: 'Jeera Basmati Rice',
        category: 'grain' as const,
        desc: 'Fragrant steamed rice',
        color: '#fef3c7',
        price: 45,
      },
      {
        id: 'dal-tadka',
        name: 'Yellow Dal Tadka',
        category: 'dal' as const,
        desc: 'Slow-cooked moong dal',
        color: '#fde68a',
        price: 50,
      },
      {
        id: 'paneer-makhanwala',
        name: 'Sattvic Paneer Masala',
        category: 'curry' as const,
        desc: 'Creamy tomato cashew gravy',
        color: '#fed7aa',
        price: 75,
      },
    ],
  };

  return {
    mockCustomBoxConfig: config,
    mockMenuValue: {
      whatsappNumber: '919876543210',
      startOrderTracking: vi.fn(() => 'TRK-101'),
      customBoxConfig: config,
      dishes: [],
    },
  };
});

vi.mock('../context/MenuContext', () => ({
  defaultCustomBoxConfig: mockCustomBoxConfig,
  useMenu: () => mockMenuValue,
}));

vi.mock('../components/SattvicParticles', () => ({ SattvicParticles: () => null }));
vi.mock('../components/JaliTexture', () => ({ JaliTexture: () => null }));
vi.mock('../components/LotusDivider', () => ({ LotusDivider: () => null }));
vi.mock('../components/BulkOrderCalculator', () => ({ BulkOrderCalculator: () => <div data-testid="bulk-calc-mock" /> }));

describe('OfficeBoxService Recurring Subscription Scheduler & Bulk Delivery Slot Selector', () => {
  it('recalculates team weekly cost across billing cadences and team sizes', () => {
    render(
      <MemoryRouter initialEntries={['/office-box']}>
        <OfficeBoxService />
      </MemoryRouter>
    );

    expect(screen.getByTestId('recurring-subscription-scheduler')).toBeInTheDocument();
    expect(screen.getByTestId('bulk-delivery-slot-selector')).toBeInTheDocument();

    // Default Mon-Fri weekly rate: 120 + 120 + 180 + 120 + 180 = 720 * 25 pax = ₹18,000
    expect(screen.getByTestId('team-weekly-total')).toHaveTextContent('₹18,000');

    // Switch to Monthly (-12%) cadence: 18,000 * 0.88 = ₹15,840
    fireEvent.click(screen.getByTestId('cadence-monthly'));
    expect(screen.getByTestId('cadence-monthly')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('team-weekly-total')).toHaveTextContent('₹15,840');

    // Switch team preset to 50 boxes/day: 720 * 50 = 36,000 * 0.88 = ₹31,680
    fireEvent.click(screen.getByRole('button', { name: '50' }));
    expect(screen.getByTestId('team-weekly-total')).toHaveTextContent('₹31,680');
  });

  it('syncs selected bulk delivery time slot and week presets with enquiry summary', () => {
    render(
      <MemoryRouter initialEntries={['/office-box']}>
        <OfficeBoxService />
      </MemoryRouter>
    );

    const earlyLunchSlot = screen.getByTestId('delivery-slot-11301200PM');
    fireEvent.click(earlyLunchSlot);
    expect(earlyLunchSlot).toHaveAttribute('aria-pressed', 'true');

    // Summary line reflects selected dispatch slot and Mon-Sat 6-Day preset
    fireEvent.click(screen.getByRole('button', { name: 'Mon–Sat 6-Day' }));
    expect(screen.getByText(/6 delivery days\/wk · 25 boxes\/day · 11:30 AM - 12:00 PM/i)).toBeInTheDocument();
  });
});
