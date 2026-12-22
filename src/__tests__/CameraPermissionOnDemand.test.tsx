import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MenuProvider } from '../context/MenuContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import { FloatingQrScanner } from '../components/FloatingQrScanner';
import { QRScannerModal } from '../components/QRScannerModal';
import { TableQrScannerModal } from '../components/TableQrScannerModal';

vi.mock('../services/firebaseSyncService', async () => {
  const actual = await vi.importActual<typeof import('../services/firebaseSyncService')>(
    '../services/firebaseSyncService'
  );
  return {
    ...actual,
    subscribeToDishes: vi.fn(() => () => {}),
    subscribeToCategories: vi.fn(() => () => {}),
    subscribeToOrders: vi.fn(() => () => {}),
    subscribeToWebsiteConfig: vi.fn(() => () => {}),
    subscribeToMenuSchedule: vi.fn(() => () => {}),
    subscribeToTableOccupancy: vi.fn(() => () => {}),
    subscribeToAllTenants: vi.fn(() => () => {}),
    subscribeToLoyaltyMembers: vi.fn(() => () => {}),
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, isSuperAdmin: false }),
  useOptionalAuth: () => ({ user: null, isSuperAdmin: false }),
}));

describe('Camera Permission On-Demand Gate (Zero Startup Camera Prompts)', () => {
  let getUserMediaMock: ReturnType<typeof vi.fn>;
  let trackStopMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    trackStopMock = vi.fn();
    getUserMediaMock = vi.fn(async () => ({
      getTracks: () => [{ stop: trackStopMock }],
      getVideoTracks: () => [{ stop: trackStopMock, getCapabilities: () => ({}) }],
    }));

    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: getUserMediaMock,
      },
    });

    HTMLMediaElement.prototype.play = vi.fn().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('TableQrScannerModal never requests camera on mount/open until user clicks Enable Camera, and stops tracks on close', async () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <TableQrScannerModal
        isOpen={true}
        onClose={onClose}
        onTableDetected={vi.fn()}
        restaurantName="Urban Bistro"
      />
    );

    expect(getUserMediaMock).not.toHaveBeenCalled();

    const enableBtn = screen.getByRole('button', { name: /Enable Camera/i });
    fireEvent.click(enableBtn);

    await waitFor(() => {
      expect(getUserMediaMock).toHaveBeenCalledTimes(1);
    });

    rerender(
      <TableQrScannerModal
        isOpen={false}
        onClose={onClose}
        onTableDetected={vi.fn()}
        restaurantName="Urban Bistro"
      />
    );

    expect(trackStopMock).toHaveBeenCalled();
  });

  it('QRScannerModal never requests camera on open until Enable Camera is clicked', async () => {
    localStorage.setItem('saas_superadmin_camera_qr_lock', 'false');
    const onClose = vi.fn();
    const { rerender } = render(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <QRScannerModal isOpen={true} onClose={onClose} />
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(getUserMediaMock).not.toHaveBeenCalled();

    const enableBtn = screen.getByRole('button', { name: /Enable Camera/i });
    fireEvent.click(enableBtn);

    await waitFor(() => {
      expect(getUserMediaMock).toHaveBeenCalledTimes(1);
    });

    rerender(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <QRScannerModal isOpen={false} onClose={onClose} />
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(trackStopMock).toHaveBeenCalled();
  });

  it('FloatingQrScanner does not invoke getUserMedia on site mount or drawer open until Enable Camera is clicked', async () => {
    render(
      <MemoryRouter>
        <ToastProvider>
          <MenuProvider>
            <CartProvider>
              <FloatingQrScanner />
            </CartProvider>
          </MenuProvider>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(getUserMediaMock).not.toHaveBeenCalled();

    window.dispatchEvent(new CustomEvent('open-qr-scanner'));

    expect(getUserMediaMock).not.toHaveBeenCalled();

    const enableBtn = await screen.findByRole('button', { name: /Enable Camera/i });
    fireEvent.click(enableBtn);

    await waitFor(() => {
      expect(getUserMediaMock).toHaveBeenCalledTimes(1);
    });
  });
});
