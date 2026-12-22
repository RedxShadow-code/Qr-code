import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ServiceWorkerHealthCheck } from '../components/pwa/ServiceWorkerHealthCheck';
import { offlineOrderSync } from '../services/offlineOrderSync';

function setupBrowserPwaMocks(options: {
  online?: boolean;
  cacheNames?: string[];
  waitingWorker?: { postMessage: ReturnType<typeof vi.fn>; scriptURL: string } | null;
  activeWorker?: { scriptURL: string } | null;
  hasController?: boolean;
}) {
  const online = options.online ?? true;
  const cacheNames = options.cacheNames ?? ['menu-api-cache-v2'];
  const updateMock = vi.fn().mockResolvedValue(undefined);
  const deleteCacheMock = vi.fn().mockResolvedValue(true);

  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  });

  const registration = {
    scope: '/',
    active: options.activeWorker === undefined ? { scriptURL: '/sw.js' } : options.activeWorker,
    waiting: options.waitingWorker ?? null,
    installing: null,
    sync: { register: vi.fn().mockResolvedValue(undefined) },
    update: updateMock,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  Object.defineProperty(window.navigator, 'serviceWorker', {
    configurable: true,
    value: {
      controller: options.hasController === false ? null : { scriptURL: '/sw.js' },
      getRegistration: vi.fn().mockResolvedValue(registration),
      ready: Promise.resolve(registration),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    },
  });

  Object.defineProperty(window, 'caches', {
    configurable: true,
    value: {
      keys: vi.fn().mockResolvedValue(cacheNames),
      open: vi.fn().mockResolvedValue({
        keys: vi.fn().mockResolvedValue(['/api/menu']),
      }),
      delete: deleteCacheMock,
    },
  });

  return { registration, updateMock, deleteCacheMock };
}

describe('ServiceWorkerHealthCheck UI component', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('displays healthy PWA status and hides when onlyWhenDegraded is enabled', async () => {
    setupBrowserPwaMocks({ online: true, cacheNames: ['menu-api-cache-v2'] });

    const { container } = render(<ServiceWorkerHealthCheck onlyWhenDegraded={true} />);
    await waitFor(() => {
      expect(container.firstChild).toBeNull();
    });

    render(<ServiceWorkerHealthCheck variant="light" />);
    expect(await screen.findByText(/PWA Healthy & Synchronized/i)).toBeInTheDocument();
    expect(screen.getByText(/Bound/i)).toBeInTheDocument();
  });

  it('detects stale cache / waiting worker update and triggers Refresh & Reload recovery', async () => {
    const waitingPostMessage = vi.fn();
    const { deleteCacheMock, updateMock } = setupBrowserPwaMocks({
      online: true,
      cacheNames: ['menu-data-cache-v1', 'workbox-precache-v2-old'],
      waitingWorker: { postMessage: waitingPostMessage, scriptURL: '/sw.js' },
    });

    const reloadSpy = vi.fn();
    render(<ServiceWorkerHealthCheck variant="light" onReload={reloadSpy} />);

    expect(await screen.findByText(/Stale Cache Detected/i)).toBeInTheDocument();

    const refreshBtn = screen.getByRole('button', { name: /Refresh & Reload/i });
    fireEvent.click(refreshBtn);

    await waitFor(() => {
      expect(waitingPostMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
      expect(updateMock).toHaveBeenCalled();
      expect(deleteCacheMock).toHaveBeenCalledWith('menu-data-cache-v1');
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    });
  });

  it('detects degraded background sync queue and retries failed offline orders', async () => {
    setupBrowserPwaMocks({ online: true, cacheNames: ['menu-api-cache-v2'] });

    // Seed a failed offline order into localStorage
    localStorage.setItem(
      'foodie_bite_pending_offline_orders',
      JSON.stringify([
        {
          id: 'ORD-FAIL-1',
          tenantId: 'sri-harivansh',
          tenantName: 'Sri Harivansh Kitchens',
          tableNumber: '03',
          items: [],
          itemsSummary: '1x Masala Dosa',
          totalAmount: 180,
          customerName: 'Table 03',
          customerPhone: 'Offline Guest',
          deliveryType: 'dine-in',
          deliveryAddress: 'Table 03',
          paymentMethod: 'cash_at_table',
          createdAt: new Date().toISOString(),
          status: 'failed',
          retryCount: 2,
          error: '503 Service Unavailable',
        },
      ])
    );

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true }), { status: 201 })
    );

    render(<ServiceWorkerHealthCheck variant="banner" onlyWhenDegraded={true} />);

    expect(await screen.findByText(/Background Sync Degraded/i)).toBeInTheDocument();

    const retryBtn = screen.getByRole('button', { name: /Retry Sync/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/orders',
        expect.objectContaining({ method: 'POST' })
      );
      expect(offlineOrderSync.getPendingOrders()).toHaveLength(0);
    });
  });
});
