import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { getStoredSessionToken } from '../utils/authHeaders';

// Hoisted mock controls for Firebase Auth & Firestore
const mockState = vi.hoisted(() => ({
  authListeners: [] as Array<(user: any) => void | Promise<void>>,
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  updateProfile: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
  verifySuperAdminInFirestore: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: (...args: any[]) => mockState.signInWithEmailAndPassword(...args),
  createUserWithEmailAndPassword: (...args: any[]) => mockState.createUserWithEmailAndPassword(...args),
  signInWithPopup: (...args: any[]) => mockState.signInWithPopup(...args),
  signOut: (...args: any[]) => mockState.signOut(...args),
  updateProfile: (...args: any[]) => mockState.updateProfile(...args),
  sendPasswordResetEmail: (...args: any[]) => mockState.sendPasswordResetEmail(...args),
  onAuthStateChanged: (_auth: any, cb: (user: any) => void | Promise<void>) => {
    mockState.authListeners.push(cb);
    return () => {
      mockState.authListeners = mockState.authListeners.filter((fn) => fn !== cb);
    };
  },
}));

vi.mock('firebase/firestore', () => ({
  doc: (_db: any, col: string, id: string) => ({ path: `${col}/${id}` }),
  getDoc: (...args: any[]) => mockState.getDoc(...args),
  setDoc: (...args: any[]) => mockState.setDoc(...args),
}));

vi.mock('../lib/firebase', () => ({
  auth: { currentUser: null },
  googleProvider: { providerId: 'google.com' },
  db: { type: 'firestore-mock' },
}));

vi.mock('../services/firebaseSyncService', () => ({
  verifySuperAdminInFirestore: (...args: any[]) => mockState.verifySuperAdminInFirestore(...args),
}));

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AuthProvider>{children}</AuthProvider>
);

function setNetworkOnline(online: boolean) {
  Object.defineProperty(window.navigator, 'onLine', {
    configurable: true,
    value: online,
  });
  window.dispatchEvent(new Event(online ? 'online' : 'offline'));
}

describe('AuthContext state & offline-to-online transitions', () => {
  beforeEach(() => {
    localStorage.clear();
    mockState.authListeners = [];
    mockState.signInWithEmailAndPassword.mockReset();
    mockState.createUserWithEmailAndPassword.mockReset();
    mockState.signInWithPopup.mockReset();
    mockState.signOut.mockReset().mockResolvedValue(undefined);
    mockState.updateProfile.mockReset().mockResolvedValue(undefined);
    mockState.sendPasswordResetEmail.mockReset().mockResolvedValue(undefined);
    mockState.getDoc.mockReset();
    mockState.setDoc.mockReset().mockResolvedValue(undefined);
    mockState.verifySuperAdminInFirestore.mockReset().mockResolvedValue(false);
    setNetworkOnline(true);
    vi.restoreAllMocks();
  });

  it('throws a clear error when useAuth is called outside AuthProvider', () => {
    const consoleErr = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider'
    );
    consoleErr.mockRestore();
  });

  it('hydrates stored session and promotes configured root super-admin email', () => {
    localStorage.setItem(
      'sri_harivansh_user',
      JSON.stringify({
        uid: 'root-1',
        name: 'Gungun',
        email: 'officialgungungupta13@gmail.com',
        role: 'owner',
        isSuperAdmin: false,
        isVerified: true,
      })
    );

    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.user?.role).toBe('super-admin');
    expect(result.current.isSuperAdmin).toBe(true);
  });

  it('remains signed in cleanly during offline Firestore/API failures and upgrades state cleanly on reconnect', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Start offline: Firestore getDoc fails with client offline error, /api/auth/session fails
    setNetworkOnline(false);
    mockState.getDoc.mockRejectedValue(
      new Error('Failed to get document because the client is offline.')
    );
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(mockState.authListeners.length).toBeGreaterThan(0);

    const fakeFbUser = {
      uid: 'fb-owner-123',
      email: 'owner.demo@sriharivansh.com',
      displayName: 'Harivansh Owner',
      photoURL: null,
      getIdToken: vi.fn().mockResolvedValue('mock-firebase-id-token'),
    };

    // Offline auth callback should recover gracefully using fallback UserProfile
    await act(async () => {
      await mockState.authListeners[0](fakeFbUser);
    });

    await waitFor(() => {
      expect(result.current.isFirebaseReady).toBe(true);
      expect(result.current.user?.uid).toBe('fb-owner-123');
    });
    expect(result.current.user?.role).toBe('owner');
    expect(localStorage.getItem('sri_harivansh_user')).toContain('fb-owner-123');
    expect(getStoredSessionToken()).toBeNull();

    // Transition offline -> online: Firestore & /api/auth/session recover and supply authoritative role + token
    setNetworkOnline(true);
    mockState.getDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({ role: 'manager' }),
    });
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: true, token: 'hmac-session-token-online' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await act(async () => {
      await mockState.authListeners[0](fakeFbUser);
    });

    await waitFor(() => {
      expect(result.current.user?.role).toBe('manager');
      expect(getStoredSessionToken()).toBe('hmac-session-token-online');
    });

    // Preserves local session if onAuthStateChanged fires with null while stored user is active
    await act(async () => {
      await mockState.authListeners[0](null);
    });
    expect(result.current.user?.uid).toBe('fb-owner-123');

    warnSpy.mockRestore();
  });

  it('supports offline test credential sign-in, blocks deactivated credentials, and clears all state on offline logout', async () => {
    setNetworkOnline(false);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    mockState.signInWithEmailAndPassword.mockRejectedValue(new Error('Offline'));
    mockState.createUserWithEmailAndPassword.mockRejectedValue(new Error('Offline'));
    mockState.signOut.mockRejectedValue(new Error('SignOut offline'));

    const { result } = renderHook(() => useAuth(), { wrapper });

    // Valid Super Admin credential sign-in while offline
    let res: { success: boolean; error?: string; targetUrl?: string } | undefined;
    await act(async () => {
      res = await result.current.signInWithEmail('ADM-000', '9999');
    });

    expect(res?.success).toBe(true);
    expect(res?.targetUrl).toBe('/super-admin');
    expect(result.current.isSuperAdmin).toBe(true);
    expect(localStorage.getItem('shk_active_staff_session')).toContain('ADM-000');

    // Logout offline still clears user & storage keys cleanly without throwing
    await act(async () => {
      await result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('sri_harivansh_user')).toBeNull();
    expect(localStorage.getItem('shk_active_staff_session')).toBeNull();
    expect(getStoredSessionToken()).toBeNull();

    // Deactivated credential check
    localStorage.setItem(
      'shk_test_credentials_status_overrides_v1',
      JSON.stringify({ 'cred-manager': 'deactivated' })
    );
    await act(async () => {
      res = await result.current.signInWithEmail('MGR-701', '4321');
    });
    expect(res?.success).toBe(false);
    expect(result.current.authError).toContain('DEACTIVATED');

    act(() => {
      result.current.clearAuthError();
    });
    expect(result.current.authError).toBeNull();
  });

  it('enforces non-escalation on signUpWithEmail, maps Google popup errors, and persists loyalty points', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline'));
    mockState.createUserWithEmailAndPassword.mockRejectedValue({ code: 'auth/operation-not-allowed' });

    const { result } = renderHook(() => useAuth(), { wrapper });

    let signupRes: { success: boolean; error?: string } | undefined;
    await act(async () => {
      signupRes = await result.current.signUpWithEmail(
        'rogue@restaurant.com',
        'Secret@123',
        'Rogue Operator',
        'super-admin'
      );
    });

    expect(signupRes?.success).toBe(true);
    // Security invariant: non-root email requesting 'super-admin' is downgraded to 'owner'
    expect(result.current.user?.role).toBe('owner');
    expect(result.current.isSuperAdmin).toBe(false);

    // Google unauthorized-domain error handling
    mockState.signInWithPopup.mockRejectedValueOnce({ code: 'auth/unauthorized-domain' });
    let googleRes: { success: boolean; error?: string } | undefined;
    await act(async () => {
      googleRes = await result.current.signInWithGooglePopup('owner');
    });
    expect(googleRes?.success).toBe(false);
    expect(result.current.authError).toContain('Firebase Domain Not Authorized');

    // Loyalty points persistence across operations
    act(() => {
      result.current.addPoints(40, 'Order bonus', 'ORD-100');
    });
    expect(result.current.loyaltyPoints).toBe(140);
    expect(localStorage.getItem('sri_harivansh_points')).toBe('140');

    let redeemed = false;
    act(() => {
      redeemed = result.current.redeemPoints(50, 'Dessert discount');
    });
    expect(redeemed).toBe(true);
    expect(result.current.loyaltyPoints).toBe(90);

    let overRedeemed = true;
    act(() => {
      overRedeemed = result.current.redeemPoints(500, 'Too high');
    });
    expect(overRedeemed).toBe(false);
    expect(result.current.loyaltyPoints).toBe(90);

    warnSpy.mockRestore();
  });
});
