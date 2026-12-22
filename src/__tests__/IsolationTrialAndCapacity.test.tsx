import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateTenantBillingSummary,
  calculateTrialEndsAt,
  DEFAULT_ENTITLEMENTS_CATALOG,
  DEFAULT_PLAN_CONFIGS,
} from '../types/entitlements';
import { calculateRestaurantCapacitySpec, resolveCapacityProfileId } from '../utils/capacityPricing';
import {
  clearAllAuthAndSessionStorage,
  getScopedStorageKey,
  isDemoModeRoute,
  readScopedJson,
  writeScopedJson,
} from '../utils/tenantIsolation';

describe('Zero-Free-Tier Trial Engine, Tenant/Demo/Auth Isolation & DDIA/Xu Concurrency Costing', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('enforces a paid 14-day Trial Tier on every plan with zero free plans', () => {
    expect(DEFAULT_PLAN_CONFIGS.starter.monthlyPrice).toBe(499);
    expect(DEFAULT_PLAN_CONFIGS.starter.annualPrice).toBe(4788);
    expect(DEFAULT_PLAN_CONFIGS.starter.trialDays).toBe(14);
    expect(DEFAULT_PLAN_CONFIGS.pro.monthlyPrice).toBe(1499);
    expect(DEFAULT_PLAN_CONFIGS.pro.trialDays).toBe(14);
    expect(DEFAULT_PLAN_CONFIGS.enterprise.monthlyPrice).toBe(4999);
    expect(DEFAULT_PLAN_CONFIGS.enterprise.trialDays).toBe(14);

    const anchor = new Date('2026-12-01T00:00:00.000Z');
    const trialEnd = calculateTrialEndsAt(14, anchor);
    expect(trialEnd).toBe('2026-12-15T00:00:00.000Z');

    const billing = calculateTenantBillingSummary(
      {
        plan: 'starter',
        billingCycle: 'monthly',
        tableCount: 12,
        concurrentUsersLimit: 250,
        purchasedAddonIds: ['addon-regional-map'],
      },
      DEFAULT_ENTITLEMENTS_CATALOG
    );

    // Base Starter ₹499 + Regional Map ₹499 + +200 extra concurrent blocks (2 * ₹299 = ₹598) = ₹1,596
    expect(billing.basePlanAmount).toBe(499);
    expect(billing.addonsTotal).toBe(499);
    expect(billing.capacityAddonAmount).toBe(598);
    expect(billing.totalAmount).toBe(1596);
  });

  it('isolates Demo sandbox, per-tenant scoped storage, and purges auth/session keys cleanly on logout', () => {
    expect(isDemoModeRoute('/demo', '')).toBe(true);
    expect(isDemoModeRoute('/menu', '?demo=true')).toBe(true);
    expect(isDemoModeRoute('/menu', '?preview=sandbox')).toBe(true);
    expect(isDemoModeRoute('/menu', '?tenant=kashi-rasoi')).toBe(false);

    expect(getScopedStorageKey('tenant-a', 'cart', false)).toBe('tenant:tenant-a::cart');
    expect(getScopedStorageKey('tenant-b', 'cart', false)).toBe('tenant:tenant-b::cart');
    expect(getScopedStorageKey('tenant-a', 'cart', true)).toBe('demo_sandbox::cart');

    writeScopedJson('tenant-a', 'cart', [{ id: 'dish-1', qty: 2 }], false);
    writeScopedJson('tenant-b', 'cart', [{ id: 'dish-9', qty: 1 }], false);
    writeScopedJson('tenant-a', 'cart', [{ id: 'demo-dish', qty: 5 }], true);

    expect(readScopedJson('tenant-a', 'cart', [], false)).toEqual([{ id: 'dish-1', qty: 2 }]);
    expect(readScopedJson('tenant-b', 'cart', [], false)).toEqual([{ id: 'dish-9', qty: 1 }]);
    expect(readScopedJson('tenant-a', 'cart', [], true)).toEqual([{ id: 'demo-dish', qty: 5 }]);

    localStorage.setItem('sri_harivansh_user', JSON.stringify({ email: 'owner@demo.in' }));
    localStorage.setItem('shk_active_staff_session', 'manager-session');
    localStorage.setItem('custom_pin_manager_tenant-a', '1234');
    sessionStorage.setItem('demo_sandbox::cart', '[{"id":"demo"}]');

    clearAllAuthAndSessionStorage();

    expect(localStorage.getItem('sri_harivansh_user')).toBeNull();
    expect(localStorage.getItem('shk_active_staff_session')).toBeNull();
    expect(localStorage.getItem('custom_pin_manager_tenant-a')).toBeNull();
    expect(sessionStorage.getItem('demo_sandbox::cart')).toBeNull();
    // Tenant A's persistent non-demo cart remains safely isolated per tenant
    expect(readScopedJson('tenant-a', 'cart', [], false)).toEqual([{ id: 'dish-1', qty: 2 }]);
  });

  it('scales DDIA write sharding, Edge SWR offload, Alex Xu Token Bucket RPM, and cloud costing from 1 to 1,000+ diners', () => {
    const singleDiner = calculateRestaurantCapacitySpec(1, 'starter', 'monthly');
    const fiftyDiners = calculateRestaurantCapacitySpec(50, 'starter', 'monthly');
    const twoFiftyDiners = calculateRestaurantCapacitySpec(250, 'pro', 'monthly');
    const sixHundredDiners = calculateRestaurantCapacitySpec(600, 'pro', 'monthly');
    const thousandDiners = calculateRestaurantCapacitySpec(1000, 'enterprise', 'monthly');

    expect(resolveCapacityProfileId(1)).toBe('bistro-50');
    expect(resolveCapacityProfileId(250)).toBe('dining-250');
    expect(resolveCapacityProfileId(600)).toBe('multi-floor-600');
    expect(resolveCapacityProfileId(1000)).toBe('flagship-1000');

    expect(singleDiner.writeShardCount).toBe(1);
    expect(fiftyDiners.writeShardCount).toBe(1);
    expect(twoFiftyDiners.writeShardCount).toBe(2);
    expect(sixHundredDiners.writeShardCount).toBe(4);
    expect(thousandDiners.writeShardCount).toBe(8);

    // Monotonic scaling of Token Bucket RPM & infra cost
    expect(fiftyDiners.tokenBucketRpmLimit).toBeLessThan(twoFiftyDiners.tokenBucketRpmLimit);
    expect(twoFiftyDiners.tokenBucketRpmLimit).toBeLessThan(sixHundredDiners.tokenBucketRpmLimit);
    expect(sixHundredDiners.tokenBucketRpmLimit).toBeLessThan(thousandDiners.tokenBucketRpmLimit);

    expect(thousandDiners.estimatedCloudInfraCostInr).toBeGreaterThan(fiftyDiners.estimatedCloudInfraCostInr);
    expect(thousandDiners.estimatedGrossMarginPercent).toBeGreaterThan(50);
    expect(sixHundredDiners.capacityAddonInr).toBe(4 * 299);
    expect(sixHundredDiners.totalSaaSPriceInr).toBe(1499 + 4 * 299);
  });
});
