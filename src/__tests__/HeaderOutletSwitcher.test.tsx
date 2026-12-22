import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DEFAULT_BRANCHES } from '../utils/geoUtils';
import { HeaderOutletSwitcher } from '../components/navigation/HeaderOutletSwitcher';
import { Navbar } from '../components/Navbar';
import { DemoTopNavBar } from '../components/demo/DemoTopNavBar';
import { SEED_TENANTS } from '../data/tenantPresets';

const mockSetActiveBranchId = vi.fn();
let currentBranchId = 'gachibowli-flagship';

vi.mock('../context/MenuContext', () => ({
  useOptionalMenu: () => ({
    branches: DEFAULT_BRANCHES,
    activeBranchId: currentBranchId,
    activeBranch:
      DEFAULT_BRANCHES.find((b) => b.id === currentBranchId) || DEFAULT_BRANCHES[0],
    setActiveBranchId: (id: string) => {
      currentBranchId = id;
      mockSetActiveBranchId(id);
    },
  }),
  useMenu: () => ({
    whatsappNumber: '+91 98765 43210',
    activeOrderId: null,
    restaurantName: 'Sri Harivansh Kitchens',
    logoUrl: '/logo.png',
    activeTableNumber: '04',
    setActiveTableNumber: vi.fn(),
    websiteConfig: { showQRScanner: false, showOrderTracker: true, showCartButton: true },
    activeTenant: SEED_TENANTS[0],
    tenants: SEED_TENANTS,
    switchTenant: vi.fn(),
    isCameraAndQrLocked: true,
    branches: DEFAULT_BRANCHES,
    activeBranchId: currentBranchId,
    activeBranch:
      DEFAULT_BRANCHES.find((b) => b.id === currentBranchId) || DEFAULT_BRANCHES[0],
    setActiveBranchId: (id: string) => {
      currentBranchId = id;
      mockSetActiveBranchId(id);
    },
  }),
}));

vi.mock('../context/CartContext', () => ({
  useCart: () => ({
    cartCount: 0,
    setIsCartOpen: vi.fn(),
    clearCart: vi.fn(),
  }),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: vi.fn(),
    t: (key: string) => key,
  }),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isSuperAdmin: false,
  }),
}));

describe('Header Operating Location Switcher (4 Hyderabad Outlets)', () => {
  beforeEach(() => {
    localStorage.clear();
    currentBranchId = 'gachibowli-flagship';
    mockSetActiveBranchId.mockClear();
  });

  it('defines the 4 Hyderabad operating locations in Gachibowli, Jubilee Hills, HITECH City, and Kondapur', () => {
    const labels = DEFAULT_BRANCHES.map((b) => b.shortLabel);
    expect(labels).toEqual(['Gachibowli', 'Jubilee Hills', 'HITECH City', 'Kondapur']);
  });

  it('opens the header location switcher and switches across all 4 locations', () => {
    const { rerender } = render(
      <MemoryRouter>
        <HeaderOutletSwitcher />
      </MemoryRouter>
    );

    const trigger = screen.getByTestId('header-location-selector-btn');
    expect(trigger).toHaveTextContent('Gachibowli');

    fireEvent.click(trigger);

    const listbox = screen.getByTestId('header-outlet-listbox');
    expect(listbox).toBeInTheDocument();
    expect(screen.getByTestId('outlet-option-gachibowli-flagship')).toHaveTextContent('Gachibowli');
    expect(screen.getByTestId('outlet-option-jubilee-hills')).toHaveTextContent('Jubilee Hills');
    expect(screen.getByTestId('outlet-option-hitech-city')).toHaveTextContent('HITECH City');
    expect(screen.getByTestId('outlet-option-kondapur')).toHaveTextContent('Kondapur');

    fireEvent.click(screen.getByTestId('outlet-option-jubilee-hills'));
    expect(mockSetActiveBranchId).toHaveBeenCalledWith('jubilee-hills');

    rerender(
      <MemoryRouter>
        <HeaderOutletSwitcher />
      </MemoryRouter>
    );
    expect(screen.getByTestId('header-location-selector-btn')).toHaveTextContent('Jubilee Hills');
  });

  it('renders the outlet switcher inside Navbar and selects Kondapur', () => {
    render(
      <MemoryRouter initialEntries={['/menu']}>
        <Navbar />
      </MemoryRouter>
    );

    const trigger = screen.getByTestId('header-location-selector-btn');
    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('outlet-option-kondapur'));

    expect(mockSetActiveBranchId).toHaveBeenCalledWith('kondapur');
  });

  it('renders the compact outlet switcher inside DemoTopNavBar and selects HITECH City', () => {
    render(
      <MemoryRouter initialEntries={['/demo?view=menu&table=04']}>
        <DemoTopNavBar />
      </MemoryRouter>
    );

    const trigger = screen.getByTestId('header-location-selector-btn');
    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('outlet-option-hitech-city'));

    expect(mockSetActiveBranchId).toHaveBeenCalledWith('hitech-city');
  });
});
