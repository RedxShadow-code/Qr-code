import React from 'react';
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  DEFAULT_CHIME_SETTINGS,
  getStoredChimeSettings,
  saveChimeSettings,
  clampChimeVolume,
  resolveChimeTone,
  getChimeNoteSchedule,
  playKitchenChime,
  isChimeSnoozed,
  getSnoozeRemainingSeconds,
  shouldPlayChimeForOrderType,
  resetKitchenAudioContextForTests,
  CHIME_STORAGE_KEY
} from '../utils/kitchenChimeEngine';
import { KitchenKds } from '../pages/KitchenKds';
import type { DispatchOrder } from '../context/MenuContext';

const snapshotCallbackHolder = vi.hoisted(() => ({
  onNext: null as null | ((snap: { forEach: (cb: (d: { id: string; data: () => DispatchOrder }) => void) => void }) => void)
}));

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join('/') }),
  query: (...args: unknown[]) => args,
  orderBy: (...args: unknown[]) => args,
  updateDoc: vi.fn().mockResolvedValue(undefined),
  setDoc: vi.fn().mockResolvedValue(undefined),
  onSnapshot: (_ref: unknown, onNext: (snap: { forEach: (cb: (d: { id: string; data: () => DispatchOrder }) => void) => void }) => void) => {
    snapshotCallbackHolder.onNext = onNext;
    onNext({ forEach: () => {} });
    return () => {};
  }
}));

vi.mock('../lib/firebase', () => ({
  db: { type: 'mock-db' },
  auth: { currentUser: null },
  googleProvider: {}
}));

vi.mock('../context/MenuContext', () => ({
  useMenu: () => ({
    restaurantName: 'Saffron Courtyard',
    activeTenant: { id: 'saffron-courtyard', name: 'Saffron Courtyard' },
    activeTenantId: 'saffron-courtyard',
    currencySymbol: '₹',
    dishes: [],
    categories: []
  })
}));

vi.mock('../context/ToastContext', () => ({
  useToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn()
  })
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: {
      uid: 'chef-1',
      name: 'Chef Aarav',
      email: 'chef@example.com',
      role: 'kitchen',
      isSuperAdmin: false,
      isVerified: true
    },
    isSuperAdmin: false
  })
}));

vi.mock('../components/kitchen/KitchenPerformanceChart', () => ({
  KitchenPerformanceChart: () => <div data-testid="mock-perf-chart" />
}));

vi.mock('../components/OfflineIndicator', () => ({
  OfflineIndicator: () => null
}));

function installMockAudioContext(initialState: AudioContextState = 'running') {
  const createdOscillators: Array<{ type: OscillatorType; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
  const resume = vi.fn().mockImplementation(async function (this: { state: AudioContextState }) {
    this.state = 'running';
  });

  class MockAudioContext {
    state: AudioContextState = initialState;
    currentTime = 0;
    destination = {};
    resume = resume;
    createOscillator() {
      const osc = {
        type: 'sine' as OscillatorType,
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn()
      };
      createdOscillators.push(osc);
      return osc;
    }
    createGain() {
      return {
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: vi.fn()
      };
    }
  }

  (window as unknown as { AudioContext: typeof AudioContext }).AudioContext =
    MockAudioContext as unknown as typeof AudioContext;

  return { createdOscillators, resume };
}

describe('Kitchen KDS Real-Time Audio Chime Engine', () => {
  beforeEach(() => {
    localStorage.clear();
    resetKitchenAudioContextForTests();
    snapshotCallbackHolder.onNext = null;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('persists chime preferences and clamps invalid values safely', () => {
    expect(getStoredChimeSettings()).toEqual(DEFAULT_CHIME_SETTINGS);
    expect(clampChimeVolume(2.5)).toBe(1.0);
    expect(clampChimeVolume(-1)).toBe(0.1);

    saveChimeSettings({
      enabled: false,
      volume: 0.65,
      tone: 'crisp-ding',
      escalateRushToTriple: false,
      repeatIntervalSec: 30,
      mutedUntilMs: 0,
      chimeStations: { 'dine-in': true, delivery: false, pickup: true }
    });

    expect(getStoredChimeSettings()).toEqual({
      enabled: false,
      volume: 0.65,
      tone: 'crisp-ding',
      escalateRushToTriple: false,
      repeatIntervalSec: 30,
      mutedUntilMs: 0,
      chimeStations: { 'dine-in': true, delivery: false, pickup: true }
    });

    // Snooze & station-only chime filtering helpers
    const now = 1_700_000_000_000;
    const snoozedSettings = {
      enabled: true,
      mutedUntilMs: now + 90_000,
      chimeStations: { 'dine-in': true, delivery: false, pickup: true }
    };
    expect(isChimeSnoozed(snoozedSettings, now)).toBe(true);
    expect(getSnoozeRemainingSeconds(snoozedSettings, now)).toBe(90);
    expect(shouldPlayChimeForOrderType(snoozedSettings, 'dine-in', now)).toBe(false);

    const activeSettings = { ...snoozedSettings, mutedUntilMs: 0 };
    expect(shouldPlayChimeForOrderType(activeSettings, 'dine-in', now)).toBe(true);
    expect(shouldPlayChimeForOrderType(activeSettings, 'delivery', now)).toBe(false);

    // Corrupted JSON falls back cleanly
    localStorage.setItem(CHIME_STORAGE_KEY, '{bad-json');
    expect(getStoredChimeSettings()).toEqual(DEFAULT_CHIME_SETTINGS);
  });

  it('escalates rush tickets to urgent-triple when enabled and adds burst tap for multi-order arrivals', () => {
    expect(resolveChimeTone({ tone: 'classic-bell', escalateRushToTriple: true }, true)).toBe('urgent-triple');
    expect(resolveChimeTone({ tone: 'classic-bell', escalateRushToTriple: false }, true)).toBe('classic-bell');

    const single = getChimeNoteSchedule('classic-bell', 0.8, false, 1);
    const burst = getChimeNoteSchedule('classic-bell', 0.8, false, 3);
    expect(burst.length).toBe(single.length + 1);
  });

  it('reuses a single AudioContext and schedules tones cleanly for incoming orders', () => {
    const { createdOscillators } = installMockAudioContext('running');
    expect(playKitchenChime({ isHighPriority: false, volume: 0.8 })).toBe(true);
    expect(createdOscillators.length).toBeGreaterThanOrEqual(2);
  });

  it('plays real-time chime on new Firestore order arrival and allows configuring chime settings in KDS header', async () => {
    const { createdOscillators } = installMockAudioContext('running');

    render(
      <MemoryRouter>
        <KitchenKds />
      </MemoryRouter>
    );

    // First snapshot is empty (baseline), so zero oscillators yet
    expect(createdOscillators.length).toBe(0);

    // Open chime settings popover and switch to Crisp Counter Ding
    fireEvent.click(screen.getByTestId('kds-chime-settings-btn'));
    expect(screen.getByTestId('kds-chime-popover')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Crisp Counter Ding' }));
    expect(getStoredChimeSettings().tone).toBe('crisp-ding');

    await waitFor(() => {
      expect(createdOscillators.length).toBeGreaterThan(0);
    });
    const countAfterPreview = createdOscillators.length;

    // Simulate a brand-new incoming order arriving over Firestore onSnapshot
    const newOrder: DispatchOrder = {
      id: 'ORD-777',
      tenantId: 'saffron-courtyard',
      customerName: 'Table 05 Guest',
      phone: '9800000000',
      orderType: 'dine-in',
      address: 'Table 05',
      itemsSummary: '1x Paneer Butter Masala',
      totalAmount: 320,
      status: 'received',
      createdAt: new Date().toISOString()
    };

    act(() => {
      snapshotCallbackHolder.onNext?.({
        forEach: (cb) => cb({ id: newOrder.id, data: () => newOrder })
      });
    });

    // Real-time chime fired even though order is standard (TTS highPriorityOnly skips it)
    expect(createdOscillators.length).toBeGreaterThan(countAfterPreview);
    expect(screen.getByText(/Order #ORD-777/i)).toBeInTheDocument();

    // Toggling snooze 5m disables ring while preserving master ON
    fireEvent.click(screen.getByTestId('kds-chime-snooze-5'));
    expect(isChimeSnoozed(getStoredChimeSettings(), Date.now())).toBe(true);
    expect(screen.getByTestId('kds-chime-toggle')).toHaveTextContent(/Snooze/i);

    // Toggling keyboard shortcut bar with ? key and station toggle
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByTestId('kds-shortcuts-bar')).toBeInTheDocument();

    // Toggling prep threshold persists in localStorage per tenant
    fireEvent.click(screen.getByRole('button', { name: 'Increase average prep time threshold' }));
    expect(localStorage.getItem('kds_prep_threshold_saffron-courtyard')).toBe('16');

    // Toggling chime OFF persists to localStorage and clears snooze
    await act(async () => {
      fireEvent.click(screen.getByTestId('kds-chime-toggle'));
    });
    expect(isChimeSnoozed(getStoredChimeSettings(), Date.now())).toBe(false);
    await act(async () => {
      fireEvent.click(screen.getByTestId('kds-chime-toggle'));
    });
    expect(getStoredChimeSettings().enabled).toBe(false);
  });
});
