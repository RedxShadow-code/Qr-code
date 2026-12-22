import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Layers,
  PackagePlus,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useAuth } from '../../context/AuthContext';
import { TenantAccount } from '../../data/tenantPresets';
import {
  AddonFeatureConfig,
  ALL_FEATURE_KEYS,
  calculateTenantBillingSummary,
  DEFAULT_ENTITLEMENTS_CATALOG,
  DEFAULT_PLAN_CONFIGS,
  FEATURE_CATALOG,
  FeatureKey,
  normalizePlanId,
  PlatformEntitlementsCatalog,
  PlanTierConfig,
  resolveEffectiveEntitlements,
  SaaSPlanId,
  toBooleanEntitlements,
} from '../../types/entitlements';
import { calculateRestaurantCapacitySpec } from '../../utils/capacityPricing';
import { getAuthHeaders } from '../../utils/authHeaders';
import { CurrencySwitcher } from '../common/CurrencySwitcher';
import { useCurrencyStore } from '../../utils/currencyStore';
import { NEUTRAL_TENANT_SLUG } from '../../utils/tenantDisplay';

function getErrorMessage(err: unknown, fallback = ''): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

type SectionView = 'plans' | 'addons' | 'tenants';

const PLAN_ORDER: SaaSPlanId[] = ['starter', 'pro', 'enterprise'];

const FEATURE_CATEGORIES = [
  'Core Menu & QR',
  'Diner Experience',
  'Operations & Analytics',
  'Branding & Print',
] as const;

export const SuperAdminPlansAddonsPanel: React.FC = () => {
  const menuCtx = useMenu();
  const authCtx = useAuth();

  const tenants = menuCtx?.tenants || [];
  const activeTenantId = menuCtx?.activeTenantId || tenants[0]?.id || NEUTRAL_TENANT_SLUG;
  const updateTenant = menuCtx?.updateTenant;
  const logAuditEvent = menuCtx?.logAuditEvent;

  const [section, setSection] = useState<SectionView>('plans');
  const { saasCurrency, setSaasCurrency, formatSaasPrice } = useCurrencyStore();
  const [catalog, setCatalog] = useState<PlatformEntitlementsCatalog>(() =>
    JSON.parse(JSON.stringify(DEFAULT_ENTITLEMENTS_CATALOG))
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Plan editor state
  const [selectedPlanId, setSelectedPlanId] = useState<SaaSPlanId>('pro');
  const [syncPlanToExistingTenants, setSyncPlanToExistingTenants] = useState<boolean>(true);

  // Add-on inline edits & new add-on creation state
  const [addonDraftPrices, setAddonDraftPrices] = useState<Record<string, string>>({});
  const [addonDraftBilling, setAddonDraftBilling] = useState<Record<string, AddonFeatureConfig['billingType']>>({});
  const [newAddonName, setNewAddonName] = useState<string>('');
  const [newAddonFeature, setNewAddonFeature] = useState<FeatureKey>('regionalMap');
  const [newAddonAmount, setNewAddonAmount] = useState<string>('499');
  const [newAddonBilling, setNewAddonBilling] = useState<AddonFeatureConfig['billingType']>('monthly');
  const [newAddonDescription, setNewAddonDescription] = useState<string>('');

  // Per-restaurant allotment editor state
  const [selectedTenantId, setSelectedTenantId] = useState<string>(activeTenantId);
  const [tenantSearch, setTenantSearch] = useState<string>('');
  const [tenantPlan, setTenantPlan] = useState<SaaSPlanId>('pro');
  const [tenantCycle, setTenantCycle] = useState<'monthly' | 'annual'>('monthly');
  const [tenantPayStatus, setTenantPayStatus] = useState<'paid' | 'unpaid' | 'trial' | 'comped'>('paid');
  const [tenantTables, setTenantTables] = useState<number>(16);
  const [tenantConcurrentUsers, setTenantConcurrentUsers] = useState<number>(250);
  const [tenantAddonIds, setTenantAddonIds] = useState<string[]>([]);
  const [tenantAddonOverrides, setTenantAddonOverrides] = useState<Record<string, string>>({});
  const [tenantFeatureOverrides, setTenantFeatureOverrides] = useState<Partial<Record<FeatureKey, boolean>>>({});

  const syncDraftsFromCatalog = (nextCat: PlatformEntitlementsCatalog) => {
    const prices: Record<string, string> = {};
    const billing: Record<string, AddonFeatureConfig['billingType']> = {};
    for (const addon of nextCat.addons) {
      prices[addon.id] = String(addon.amount);
      billing[addon.id] = addon.billingType;
    }
    setAddonDraftPrices(prices);
    setAddonDraftBilling(billing);
  };

  const loadCatalog = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/sa/entitlements-config', {
        headers: getAuthHeaders(false),
      });
      const json = res.ok ? await res.json() : null;
      if (json?.success && json?.data?.plans && Array.isArray(json?.data?.addons)) {
        setCatalog(json.data);
        syncDraftsFromCatalog(json.data);
      } else {
        const pubRes = await fetch('/api/entitlements-config');
        const pubJson = pubRes.ok ? await pubRes.json() : null;
        if (pubJson?.success && pubJson?.data?.plans) {
          setCatalog(pubJson.data);
          syncDraftsFromCatalog(pubJson.data);
        } else {
          syncDraftsFromCatalog(DEFAULT_ENTITLEMENTS_CATALOG);
        }
      }
    } catch {
      syncDraftsFromCatalog(DEFAULT_ENTITLEMENTS_CATALOG);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const selectedTenant: TenantAccount | undefined = useMemo(
    () => tenants.find((t) => t.id === selectedTenantId) || tenants[0],
    [tenants, selectedTenantId]
  );

  // Hydrate tenant editor form whenever selectedTenant changes
  useEffect(() => {
    if (!selectedTenant) return;
    setTenantPlan(normalizePlanId(selectedTenant.plan));
    setTenantCycle(selectedTenant.billingCycle === 'annual' ? 'annual' : 'monthly');
    const st = selectedTenant.paymentStatus;
    setTenantPayStatus(
      st === 'paid' || st === 'unpaid' || st === 'trial' || st === 'comped'
        ? st
        : selectedTenant.status === 'trial'
          ? 'trial'
          : 'paid'
    );
    setTenantTables(selectedTenant.tableCount || 16);
    const normPlan = normalizePlanId(selectedTenant.plan);
    setTenantConcurrentUsers(
      selectedTenant.concurrentUsersLimit ?? DEFAULT_PLAN_CONFIGS[normPlan].concurrentUsersIncluded
    );
    setTenantAddonIds(Array.isArray(selectedTenant.purchasedAddonIds) ? selectedTenant.purchasedAddonIds : []);
    const overrideStrs: Record<string, string> = {};
    if (selectedTenant.addonPriceOverrides) {
      for (const [k, v] of Object.entries(selectedTenant.addonPriceOverrides)) {
        if (typeof v === 'number' && Number.isFinite(v)) {
          overrideStrs[k] = String(v);
        }
      }
    }
    setTenantAddonOverrides(overrideStrs);
    setTenantFeatureOverrides(selectedTenant.featureOverrides ? { ...selectedTenant.featureOverrides } : {});
  }, [selectedTenant?.id]);

  const currentPlanConfig: PlanTierConfig = catalog.plans[selectedPlanId];

  const planCounts = useMemo(() => {
    const counts: Record<SaaSPlanId, number> = { starter: 0, pro: 0, enterprise: 0 };
    for (const t of tenants) {
      counts[normalizePlanId(t.plan)] += 1;
    }
    return counts;
  }, [tenants]);

  const filteredTenants = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q)
    );
  }, [tenants, tenantSearch]);

  // Live preview of selected tenant entitlements & itemized bill
  const parsedTenantAddonOverrides = useMemo(() => {
    const out: Record<string, number> = {};
    for (const [k, raw] of Object.entries(tenantAddonOverrides)) {
      if (raw.trim() !== '') {
        const num = Number(raw);
        if (Number.isFinite(num) && num >= 0) {
          out[k] = num;
        }
      }
    }
    return out;
  }, [tenantAddonOverrides]);

  const draftTenantLike = useMemo(
    () => ({
      plan: tenantPlan,
      billingCycle: tenantCycle,
      tableCount: tenantTables,
      concurrentUsersLimit: tenantConcurrentUsers,
      purchasedAddonIds: tenantAddonIds,
      addonPriceOverrides: parsedTenantAddonOverrides,
      featureOverrides: tenantFeatureOverrides,
    }),
    [tenantPlan, tenantCycle, tenantTables, tenantConcurrentUsers, tenantAddonIds, parsedTenantAddonOverrides, tenantFeatureOverrides]
  );

  const liveResolvedFeatures = useMemo(
    () => resolveEffectiveEntitlements(draftTenantLike, catalog),
    [draftTenantLike, catalog]
  );

  const liveBillingSummary = useMemo(
    () => calculateTenantBillingSummary(draftTenantLike, catalog),
    [draftTenantLike, catalog]
  );

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => {
      setStatusMessage((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  // --- Handlers: Plan Matrix ---
  const updateLocalPlanField = (patch: Partial<PlanTierConfig>) => {
    setCatalog((prev) => ({
      ...prev,
      plans: {
        ...prev.plans,
        [selectedPlanId]: {
          ...prev.plans[selectedPlanId],
          ...patch,
        },
      },
    }));
  };

  const togglePlanFeature = (featureKey: FeatureKey) => {
    const current = Boolean(currentPlanConfig.includedFeatures[featureKey]);
    updateLocalPlanField({
      includedFeatures: {
        ...currentPlanConfig.includedFeatures,
        [featureKey]: !current,
      },
    });
  };

  const handleSavePlanConfig = async () => {
    setSaving(true);
    try {
      const body = {
        name: currentPlanConfig.name,
        subtitle: currentPlanConfig.subtitle,
        monthlyPrice: Math.max(0, Number(currentPlanConfig.monthlyPrice) || 0),
        annualPrice: Math.max(0, Number(currentPlanConfig.annualPrice) || 0),
        tableLimit: Math.max(1, Math.min(1000, Math.round(Number(currentPlanConfig.tableLimit) || 15))),
        includedFeatures: currentPlanConfig.includedFeatures,
        syncExistingTenants: syncPlanToExistingTenants,
      };

      let nextCatalog = catalog;
      try {
        const res = await fetch(`/api/sa/plans/${selectedPlanId}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (res.ok && json?.success && json?.data) {
          nextCatalog = json.data;
          setCatalog(nextCatalog);
        } else if (!res.ok && json?.error) {
          throw new Error(json.error);
        }
      } catch (apiErr: unknown) {
        const msg = getErrorMessage(apiErr);
        if (msg && !msg.includes('fetch')) {
          throw apiErr;
        }
      }

      if (syncPlanToExistingTenants && updateTenant) {
        for (const tenant of tenants) {
          if (normalizePlanId(tenant.plan) !== selectedPlanId) continue;
          const resolved = resolveEffectiveEntitlements(tenant, nextCatalog);
          const nextEntitlements = toBooleanEntitlements(resolved);
          const billing = calculateTenantBillingSummary(tenant, nextCatalog);
          updateTenant(tenant.id, {
            featureEntitlements: nextEntitlements,
            planAmount: billing.totalAmount,
          });
        }
      }

      logAuditEvent?.({
        actionTitle: `Plan Matrix Saved: ${currentPlanConfig.name}`,
        actionType: 'subscription_plan_update',
        summary: `Updated ${selectedPlanId} pricing (₹${body.monthlyPrice}/mo) & ${ALL_FEATURE_KEYS.filter((k) => body.includedFeatures[k]).length}/${ALL_FEATURE_KEYS.length} included features.`,
        targetEntity: `Plan:${selectedPlanId}`,
        actorName: authCtx?.user?.email || 'Super Admin',
        actorRole: 'super_admin',
        severity: 'warning',
      });

      showToast(
        'success',
        `${currentPlanConfig.name} saved${syncPlanToExistingTenants ? ` and synced across ${planCounts[selectedPlanId]} restaurant(s)` : ''}.`
      );
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to save plan configuration.'));
    } finally {
      setSaving(false);
    }
  };

  // --- Handlers: Paid Add-Ons ---
  const handleSaveAddonRow = async (addon: AddonFeatureConfig) => {
    const rawPrice = addonDraftPrices[addon.id] ?? String(addon.amount);
    const amount = Math.max(0, Number(rawPrice));
    if (!Number.isFinite(amount)) {
      showToast('error', 'Enter a valid numeric INR amount for the add-on.');
      return;
    }
    const billingType = addonDraftBilling[addon.id] || addon.billingType;

    setSaving(true);
    try {
      const updatedAddon: AddonFeatureConfig = {
        ...addon,
        amount,
        billingType,
        updatedAt: new Date().toISOString(),
      };

      let nextCatalog: PlatformEntitlementsCatalog = {
        ...catalog,
        addons: catalog.addons.map((a) => (a.id === addon.id ? updatedAddon : a)),
      };

      try {
        const res = await fetch(`/api/sa/addons/${encodeURIComponent(addon.id)}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            featureKey: updatedAddon.featureKey,
            name: updatedAddon.name,
            description: updatedAddon.description,
            amount: updatedAddon.amount,
            billingType: updatedAddon.billingType,
            isActive: updatedAddon.isActive,
          }),
        });
        const json = await res.json();
        if (res.ok && json?.success && json?.data) {
          nextCatalog = json.data;
        } else if (!res.ok && json?.error) {
          throw new Error(json.error);
        }
      } catch (apiErr: unknown) {
        const msg = getErrorMessage(apiErr);
        if (msg && !msg.includes('fetch')) {
          throw apiErr;
        }
      }

      setCatalog(nextCatalog);
      syncDraftsFromCatalog(nextCatalog);

      if (updateTenant) {
        for (const t of tenants) {
          if (t.purchasedAddonIds?.includes(addon.id)) {
            const billing = calculateTenantBillingSummary(t, nextCatalog);
            const resolved = resolveEffectiveEntitlements(t, nextCatalog);
            updateTenant(t.id, {
              featureEntitlements: toBooleanEntitlements(resolved),
              planAmount: billing.totalAmount,
            });
          }
        }
      }

      logAuditEvent?.({
        actionTitle: `Paid Add-On Updated: ${addon.name}`,
        actionType: 'feature_entitlement_update',
        summary: `Set "${addon.name}" amount to ₹${amount} (${billingType}).`,
        targetEntity: addon.id,
        actorName: authCtx?.user?.email || 'Super Admin',
        actorRole: 'super_admin',
        severity: 'warning',
      });

      showToast('success', `Saved "${addon.name}" at ₹${amount.toLocaleString('en-IN')}.`);
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to update add-on pricing.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAddonActive = async (addon: AddonFeatureConfig) => {
    const nextActive = !addon.isActive;
    const nextCatalog: PlatformEntitlementsCatalog = {
      ...catalog,
      addons: catalog.addons.map((a) => (a.id === addon.id ? { ...a, isActive: nextActive } : a)),
    };
    setCatalog(nextCatalog);
    try {
      await fetch(`/api/sa/addons/${encodeURIComponent(addon.id)}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          featureKey: addon.featureKey,
          name: addon.name,
          description: addon.description,
          amount: Number(addonDraftPrices[addon.id] ?? addon.amount),
          billingType: addonDraftBilling[addon.id] || addon.billingType,
          isActive: nextActive,
        }),
      });
    } catch {
      // keep optimistic local state
    }
  };

  const handleCreateAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAddonName.trim()) {
      showToast('error', 'Enter an add-on title before creating.');
      return;
    }
    const parsedAmount = Math.max(0, Number(newAddonAmount) || 0);
    setSaving(true);
    try {
      const payload = {
        featureKey: newAddonFeature,
        name: newAddonName.trim(),
        description:
          newAddonDescription.trim() ||
          `Unlocks ${FEATURE_CATALOG.find((f) => f.key === newAddonFeature)?.label || newAddonFeature} for tenant restaurants.`,
        amount: parsedAmount,
        billingType: newAddonBilling,
        isActive: true,
      };

      let createdAddon: AddonFeatureConfig = {
        id: `addon-${newAddonFeature}-${Date.now().toString(36)}`,
        ...payload,
        updatedAt: new Date().toISOString(),
      };
      let nextCatalog: PlatformEntitlementsCatalog = {
        ...catalog,
        addons: [...catalog.addons, createdAddon],
      };

      try {
        const res = await fetch('/api/sa/addons', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (res.ok && json?.success && json?.data) {
          createdAddon = json.addon || createdAddon;
          nextCatalog = json.data;
        } else if (!res.ok && json?.error) {
          throw new Error(json.error);
        }
      } catch (apiErr: unknown) {
        const msg = getErrorMessage(apiErr);
        if (msg && !msg.includes('fetch')) {
          throw apiErr;
        }
      }

      setCatalog(nextCatalog);
      syncDraftsFromCatalog(nextCatalog);
      setNewAddonName('');
      setNewAddonDescription('');
      setNewAddonAmount('499');

      logAuditEvent?.({
        actionTitle: `Paid Add-On Created: ${createdAddon.name}`,
        actionType: 'feature_entitlement_update',
        summary: `Created "${createdAddon.name}" unlocking "${createdAddon.featureKey}" for ₹${createdAddon.amount} (${createdAddon.billingType}).`,
        targetEntity: createdAddon.id,
        actorName: authCtx?.user?.email || 'Super Admin',
        actorRole: 'super_admin',
        severity: 'info',
      });

      showToast('success', `Add-on "${createdAddon.name}" created at ₹${createdAddon.amount.toLocaleString('en-IN')}.`);
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to create paid add-on.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddon = async (addon: AddonFeatureConfig) => {
    setSaving(true);
    try {
      let nextCatalog: PlatformEntitlementsCatalog = {
        ...catalog,
        addons: catalog.addons.filter((a) => a.id !== addon.id),
      };

      try {
        const res = await fetch(`/api/sa/addons/${encodeURIComponent(addon.id)}`, {
          method: 'DELETE',
          headers: getAuthHeaders(false),
        });
        const json = await res.json();
        if (res.ok && json?.success && json?.data) {
          nextCatalog = json.data;
        }
      } catch {
        // Fallback to local update
      }

      setCatalog(nextCatalog);
      syncDraftsFromCatalog(nextCatalog);

      if (updateTenant) {
        for (const t of tenants) {
          if (t.purchasedAddonIds?.includes(addon.id)) {
            const nextPurchased = t.purchasedAddonIds.filter((id) => id !== addon.id);
            const nextOverrides = { ...(t.addonPriceOverrides || {}) };
            delete nextOverrides[addon.id];
            const nextTenantLike = { ...t, purchasedAddonIds: nextPurchased, addonPriceOverrides: nextOverrides };
            updateTenant(t.id, {
              purchasedAddonIds: nextPurchased,
              addonPriceOverrides: nextOverrides,
              featureEntitlements: toBooleanEntitlements(resolveEffectiveEntitlements(nextTenantLike, nextCatalog)),
              planAmount: calculateTenantBillingSummary(nextTenantLike, nextCatalog).totalAmount,
            });
          }
        }
      }

      showToast('success', `Removed paid add-on "${addon.name}".`);
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to remove add-on.'));
    } finally {
      setSaving(false);
    }
  };

  // --- Handlers: Per-Restaurant Entitlements ---
  const handleToggleTenantAddon = (addonId: string) => {
    setTenantAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]
    );
  };

  const handleSetFeatureOverrideMode = (key: FeatureKey, mode: 'inherit' | 'on' | 'off') => {
    setTenantFeatureOverrides((prev) => {
      const next = { ...prev };
      if (mode === 'inherit') {
        delete next[key];
      } else {
        next[key] = mode === 'on';
      }
      return next;
    });
  };

  const handleSaveTenantEntitlements = async () => {
    if (!selectedTenant) return;
    setSaving(true);
    try {
      const overridePayload: Record<string, boolean | null> = {};
      for (const key of ALL_FEATURE_KEYS) {
        if (typeof tenantFeatureOverrides[key] === 'boolean') {
          overridePayload[key] = tenantFeatureOverrides[key] as boolean;
        } else {
          overridePayload[key] = null;
        }
      }

      const capSpec = calculateRestaurantCapacitySpec(tenantConcurrentUsers, tenantPlan, tenantCycle);
      const body = {
        plan: tenantPlan,
        billingCycle: tenantCycle,
        paymentStatus: tenantPayStatus,
        tableCount: Math.max(1, Math.min(500, Math.round(Number(tenantTables) || 12))),
        concurrentUsersLimit: capSpec.concurrentUsers,
        capacityProfileId: capSpec.profileId,
        allocatedRpmQuota: capSpec.tokenBucketRpmLimit,
        capacityAddonAmount: capSpec.capacityAddonInr,
        purchasedAddonIds: tenantAddonIds,
        addonPriceOverrides: parsedTenantAddonOverrides,
        featureOverrides: overridePayload,
      };

      const computedEnts = toBooleanEntitlements(liveResolvedFeatures);
      let finalPatch: Partial<TenantAccount> = {
        plan: tenantPlan,
        billingCycle: tenantCycle,
        paymentStatus: tenantPayStatus,
        tableCount: body.tableCount,
        concurrentUsersLimit: capSpec.concurrentUsers,
        capacityProfileId: capSpec.profileId,
        allocatedRpmQuota: capSpec.tokenBucketRpmLimit,
        capacityAddonAmount: capSpec.capacityAddonInr,
        purchasedAddonIds: tenantAddonIds,
        addonPriceOverrides: parsedTenantAddonOverrides,
        featureOverrides: tenantFeatureOverrides,
        featureEntitlements: computedEnts,
        planAmount: liveBillingSummary.totalAmount,
      };

      try {
        const res = await fetch(`/api/sa/tenants/${encodeURIComponent(selectedTenant.id)}/entitlements`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify(body),
        });
        const json = await res.json();
        if (res.ok && json?.success && json?.data?.tenant) {
          finalPatch = {
            ...finalPatch,
            ...json.data.tenant,
          };
        } else if (!res.ok && json?.error) {
          throw new Error(json.error);
        }
      } catch (apiErr: unknown) {
        const msg = getErrorMessage(apiErr);
        if (msg && !msg.includes('fetch')) {
          throw apiErr;
        }
      }

      updateTenant?.(selectedTenant.id, finalPatch);

      logAuditEvent?.({
        actionTitle: `Restaurant Plan & Add-Ons Assigned: ${selectedTenant.name}`,
        actionType: 'subscription_plan_update',
        summary: `Assigned ${tenantPlan.toUpperCase()} (${tenantCycle}) + ${tenantAddonIds.length} add-on(s), effective total ₹${liveBillingSummary.totalAmount}.`,
        targetEntity: selectedTenant.name,
        tenantId: selectedTenant.id,
        tenantName: selectedTenant.name,
        actorName: authCtx?.user?.email || 'Super Admin',
        actorRole: 'super_admin',
        severity: 'warning',
      });

      showToast(
        'success',
        `Saved ${selectedTenant.name}: ${tenantPlan.toUpperCase()} + ${tenantAddonIds.length} add-on(s) · ₹${liveBillingSummary.totalAmount.toLocaleString('en-IN')}/${tenantCycle === 'annual' ? 'yr' : 'mo'}.`
      );
    } catch (err: unknown) {
      showToast('error', getErrorMessage(err, 'Failed to save restaurant entitlements.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" data-testid="superadmin-plans-addons-panel">
      {/* Header & Section Switcher */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-bold text-base text-[#12161C] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2563EB]" />
              <span>Plans, Paid Add-Ons &amp; Feature Monetization Engine</span>
            </h3>
            <p className="text-xs text-[#64748B]">
              Control which capabilities are bundled into Starter / Pro / Enterprise plans, configure custom ₹ add-on pricing, and assign plans or add-ons per restaurant.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <CurrencySwitcher
              variant="admin"
              value={saasCurrency}
              onChange={setSaasCurrency}
              label="Quote Currency:"
              testIdPrefix="superadmin-currency"
            />
            <div className="text-xs text-[#64748B] font-mono tabular-nums">
              {catalog.addons.filter((a) => a.isActive).length} Active Add-Ons · {tenants.length} Restaurants
            </div>
            <button
              type="button"
              onClick={loadCatalog}
              disabled={loading}
              className="px-3 py-1.5 rounded-lg border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-xs font-bold text-[#12161C] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Reload Catalog</span>
            </button>
          </div>
        </div>

        {/* Sub-view navigation tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#DCE9F6]">
          <button
            type="button"
            onClick={() => setSection('plans')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              section === 'plans'
                ? 'bg-[#12161C] text-[#FFFFFF]'
                : 'bg-[#FBFBF9] text-[#12161C] border border-[#DCE9F6] hover:bg-[#EBF3FA]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>1. Plan Feature Matrix</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('addons')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              section === 'addons'
                ? 'bg-[#12161C] text-[#FFFFFF]'
                : 'bg-[#FBFBF9] text-[#12161C] border border-[#DCE9F6] hover:bg-[#EBF3FA]'
            }`}
          >
            <PackagePlus className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>2. Paid Add-Ons &amp; Pricing ({catalog.addons.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSection('tenants')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              section === 'tenants'
                ? 'bg-[#12161C] text-[#FFFFFF]'
                : 'bg-[#FBFBF9] text-[#12161C] border border-[#DCE9F6] hover:bg-[#EBF3FA]'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>3. Restaurant Plan &amp; Add-On Assignment</span>
          </button>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`p-3 rounded-lg border text-xs font-semibold flex items-center gap-2 ${
              statusMessage.type === 'success'
                ? 'bg-[#EBF3FA] border-[#2563EB]/40 text-[#12161C]'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <CheckCircle2 className={`w-4 h-4 shrink-0 ${statusMessage.type === 'success' ? 'text-[#2563EB]' : 'text-red-600'}`} />
            <span>{statusMessage.text}</span>
          </div>
        )}
      </div>

      {/* SECTION 1: PLAN FEATURE MATRIX & PRICING */}
      {section === 'plans' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] space-y-6">
          {/* Tier Selector Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLAN_ORDER.map((planId) => {
              const tier = catalog.plans[planId];
              const isSelected = selectedPlanId === planId;
              const enabledCount = ALL_FEATURE_KEYS.filter((k) => tier.includedFeatures[k]).length;

              return (
                <button
                  key={planId}
                  type="button"
                  onClick={() => setSelectedPlanId(planId)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#EBF3FA]/50 ring-2 ring-[#2563EB]/20'
                      : 'border-[#DCE9F6] bg-[#FBFBF9] hover:border-[#2563EB]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sm text-[#12161C]">{tier.name}</span>
                    <span className="text-xs font-mono tabular-nums text-[#2563EB] font-bold">
                      {formatSaasPrice(tier.monthlyPrice)}/mo
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-1">{tier.subtitle}</p>
                  <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-3 flex items-center gap-2">
                    <span>{enabledCount}/{ALL_FEATURE_KEYS.length} Features</span>
                    <span aria-hidden="true">·</span>
                    <span>Up to {tier.tableLimit} Tables</span>
                    <span aria-hidden="true">·</span>
                    <span>{planCounts[planId]} Tenants</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Pricing & Table Limit Controls for Selected Plan */}
          <div className="pt-4 border-t border-[#DCE9F6] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Plan Display Name
              </label>
              <input
                type="text"
                value={currentPlanConfig.name}
                onChange={(e) => updateLocalPlanField({ name: e.target.value })}
                className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-semibold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Monthly Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={currentPlanConfig.monthlyPrice}
                onChange={(e) => updateLocalPlanField({ monthlyPrice: Math.max(0, Number(e.target.value) || 0) })}
                aria-label="Plan Monthly Price INR"
                className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Annual Price (₹)
              </label>
              <input
                type="number"
                min={0}
                value={currentPlanConfig.annualPrice}
                onChange={(e) => updateLocalPlanField({ annualPrice: Math.max(0, Number(e.target.value) || 0) })}
                aria-label="Plan Annual Price INR"
                className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                Max Dining Tables Allowed
              </label>
              <input
                type="number"
                min={1}
                max={1000}
                value={currentPlanConfig.tableLimit}
                onChange={(e) => updateLocalPlanField({ tableLimit: Math.max(1, Number(e.target.value) || 1) })}
                className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>
          </div>

          {/* 14-Feature Bundle Matrix grouped by domain category */}
          <div className="pt-4 border-t border-[#DCE9F6] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-[#12161C]">
                  Features Included in {currentPlanConfig.name}
                </h4>
                <p className="text-xs text-[#64748B]">
                  Unchecked features remain locked for restaurants on this tier unless purchased separately as a Paid Add-On.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#12161C] cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncPlanToExistingTenants}
                  onChange={(e) => setSyncPlanToExistingTenants(e.target.checked)}
                  className="rounded border-[#DCE9F6]"
                />
                <span>Sync changes to existing restaurants on {selectedPlanId.toUpperCase()}</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {FEATURE_CATEGORIES.map((categoryName) => {
                const items = FEATURE_CATALOG.filter((f) => f.category === categoryName);
                return (
                  <div key={categoryName} className="space-y-2.5">
                    <div className="text-xs font-bold text-[#12161C] pb-1.5 border-b border-[#DCE9F6]">
                      {categoryName}
                    </div>
                    <div className="divide-y divide-[#DCE9F6]/70">
                      {items.map((feat) => {
                        const included = Boolean(currentPlanConfig.includedFeatures[feat.key]);
                        return (
                          <div key={feat.key} className="py-2.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#12161C]">{feat.label}</div>
                              <div className="text-[11px] text-[#64748B] truncate">{feat.description}</div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={included}
                              aria-label={`Toggle ${feat.label} in ${currentPlanConfig.name}`}
                              onClick={() => togglePlanFeature(feat.key)}
                              className={`px-3 py-1 rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                                included
                                  ? 'bg-[#2563EB] text-[#FFFFFF] border-[#2563EB]'
                                  : 'bg-[#FBFBF9] text-[#64748B] border-[#DCE9F6] hover:text-[#12161C]'
                              }`}
                            >
                              {included ? 'Included' : 'Add-On Only'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE9F6] flex items-center justify-end">
            <button
              type="button"
              onClick={handleSavePlanConfig}
              disabled={saving}
              className="px-4 py-2 bg-[#12161C] hover:bg-[#1A202C] text-[#FFFFFF] rounded-lg text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Plan & Sync Restaurants'}</span>
            </button>
          </div>
        </div>
      )}

      {/* SECTION 2: PAID ADD-ONS & CUSTOM PRICING STUDIO */}
      {section === 'addons' && (
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] rounded-xl border border-[#DCE9F6] overflow-hidden">
            <div className="p-5 border-b border-[#DCE9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-sm text-[#12161C]">
                  Paid Add-Ons Catalog &amp; Super Admin Pricing
                </h4>
                <p className="text-xs text-[#64748B]">
                  Set exact INR amounts for standalone feature unlocks. Restaurants can add any active module to lower tiers.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[#64748B]">
                {catalog.addons.length} Configured Add-Ons
              </span>
            </div>

            {catalog.addons.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#64748B]">
                No paid add-ons configured yet. Use the form below to create your first monetized feature add-on.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FBFBF9] border-b border-[#DCE9F6] text-[#64748B] text-[11px] font-bold">
                      <th className="py-3 px-4">Add-On Module</th>
                      <th className="py-3 px-4">Unlocked Feature</th>
                      <th className="py-3 px-4">Billing Model</th>
                      <th className="py-3 px-4">Amount (₹)</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE9F6]">
                    {catalog.addons.map((addon) => {
                      const featMeta = FEATURE_CATALOG.find((f) => f.key === addon.featureKey);
                      return (
                        <tr key={addon.id} className="hover:bg-[#EBF3FA]/30">
                          <td className="py-3 px-4">
                            <div className="font-bold text-[#12161C]">{addon.name}</div>
                            <div className="text-[11px] text-[#64748B] max-w-xs truncate">{addon.description}</div>
                          </td>
                          <td className="py-3 px-4 text-[#12161C] font-medium">
                            {featMeta?.label || addon.featureKey}
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Billing type for ${addon.name}`}
                              value={addonDraftBilling[addon.id] || addon.billingType}
                              onChange={(e) =>
                                setAddonDraftBilling((prev) => ({
                                  ...prev,
                                  [addon.id]: e.target.value as AddonFeatureConfig['billingType'],
                                }))
                              }
                              className="p-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-md text-xs text-[#12161C]"
                            >
                              <option value="monthly">Monthly Flat</option>
                              <option value="per_table">Per Table / mo</option>
                              <option value="one_time">One-Time Fee</option>
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[#64748B]">₹</span>
                              <input
                                type="number"
                                min={0}
                                aria-label={`Price for ${addon.name}`}
                                value={addonDraftPrices[addon.id] ?? String(addon.amount)}
                                onChange={(e) =>
                                  setAddonDraftPrices((prev) => ({
                                    ...prev,
                                    [addon.id]: e.target.value,
                                  }))
                                }
                                className="w-24 p-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-md text-xs font-mono tabular-nums font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                              />
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => handleToggleAddonActive(addon)}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                                addon.isActive
                                  ? 'bg-[#EBF3FA] text-[#2563EB] border-[#2563EB]/30'
                                  : 'bg-[#FBFBF9] text-[#64748B] border-[#DCE9F6]'
                              }`}
                            >
                              {addon.isActive ? 'Active' : 'Paused'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleSaveAddonRow(addon)}
                                disabled={saving}
                                className="px-3 py-1 bg-[#12161C] hover:bg-[#1A202C] text-[#FFFFFF] rounded-md text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                Save ₹
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAddon(addon)}
                                aria-label={`Delete ${addon.name}`}
                                className="p-1.5 text-[#64748B] hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Create New Paid Add-On Form */}
          <form
            onSubmit={handleCreateAddon}
            className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] space-y-4"
          >
            <div>
              <h4 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#2563EB]" />
                <span>Create Custom Paid Add-On</span>
              </h4>
              <p className="text-xs text-[#64748B]">
                Bundle any feature capability as an optional paid add-on with your chosen INR price.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                  Add-On Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Custom Brand Theme Studio"
                  value={newAddonName}
                  onChange={(e) => setNewAddonName(e.target.value)}
                  className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                  Feature Unlocked
                </label>
                <select
                  aria-label="New add-on feature key"
                  value={newAddonFeature}
                  onChange={(e) => setNewAddonFeature(e.target.value as FeatureKey)}
                  className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                >
                  {FEATURE_CATALOG.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  aria-label="New add-on amount"
                  value={newAddonAmount}
                  onChange={(e) => setNewAddonAmount(e.target.value)}
                  className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                  Billing Model
                </label>
                <select
                  aria-label="New add-on billing model"
                  value={newAddonBilling}
                  onChange={(e) => setNewAddonBilling(e.target.value as AddonFeatureConfig['billingType'])}
                  className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                >
                  <option value="monthly">Monthly Recurring</option>
                  <option value="per_table">Per Table / Month</option>
                  <option value="one_time">One-Time Purchase</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <input
                type="text"
                placeholder="Optional add-on description for billing ledger & invoice"
                value={newAddonDescription}
                onChange={(e) => setNewAddonDescription(e.target.value)}
                className="flex-1 p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 bg-[#2563EB] hover:bg-blue-700 text-[#FFFFFF] rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Paid Add-On</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SECTION 3: PER-RESTAURANT PLAN, ADD-ONS & FEATURE ALLOTMENT */}
      {section === 'tenants' && (
        <div className="space-y-6">
          {/* Restaurant Selector */}
          <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="flex-1 space-y-1">
              <label className="block text-[11px] font-bold text-[#64748B]">
                Select Restaurant Tenant
              </label>
              <select
                aria-label="Target restaurant tenant"
                value={selectedTenant?.id || ''}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              >
                {filteredTenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} (/{t.slug}) — {normalizePlanId(t.plan).toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:w-64 space-y-1">
              <label className="block text-[11px] font-bold text-[#64748B]">
                Filter Restaurants
              </label>
              <input
                type="text"
                placeholder="Search name or slug..."
                value={tenantSearch}
                onChange={(e) => setTenantSearch(e.target.value)}
                className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>
          </div>

          {!selectedTenant ? (
            <div className="bg-[#FFFFFF] p-10 rounded-xl border border-[#DCE9F6] text-center text-xs text-[#64748B]">
              No matching restaurant tenants found. Clear your search filter to manage subscriptions.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Columns: Plan + Paid Add-Ons + Feature Overrides */}
              <div className="lg:col-span-2 bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] space-y-6">
                {/* Plan Assignment */}
                <div className="space-y-3">
                  <h4 className="font-bold text-sm text-[#12161C]">
                    Assigned Plan &amp; Account Quota — {selectedTenant.name}
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                        Subscription Plan
                      </label>
                      <select
                        aria-label="Restaurant plan tier"
                        value={tenantPlan}
                        onChange={(e) => {
                          const nextPlan = e.target.value as SaaSPlanId;
                          setTenantPlan(nextPlan);
                          setTenantConcurrentUsers(DEFAULT_PLAN_CONFIGS[nextPlan].concurrentUsersIncluded);
                        }}
                        className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-bold text-[#12161C]"
                      >
                        <option value="starter">Starter (₹{catalog.plans.starter.monthlyPrice}/mo)</option>
                        <option value="pro">Pro (₹{catalog.plans.pro.monthlyPrice}/mo)</option>
                        <option value="enterprise">Enterprise (₹{catalog.plans.enterprise.monthlyPrice}/mo)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                        Billing Cycle
                      </label>
                      <select
                        aria-label="Restaurant billing cycle"
                        value={tenantCycle}
                        onChange={(e) => setTenantCycle(e.target.value as 'monthly' | 'annual')}
                        className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-bold text-[#12161C]"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="annual">Annual</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                        Payment Status
                      </label>
                      <select
                        value={tenantPayStatus}
                        onChange={(e) => setTenantPayStatus(e.target.value as 'paid' | 'unpaid' | 'trial' | 'comped')}
                        className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-bold text-[#12161C]"
                      >
                        <option value="trial">14-Day Trial</option>
                        <option value="paid">Paid</option>
                        <option value="comped">Comped</option>
                        <option value="unpaid">Unpaid</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                        Table Quota
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={tenantTables}
                        onChange={(e) => setTenantTables(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C]"
                      />
                    </div>
                  </div>

                  {/* Per-Restaurant Peak Concurrent Diners & Token Bucket Allocation */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-[#64748B] mb-1">
                        Peak Concurrent Diners Limit (1 → 1,500)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={2000}
                        step={10}
                        aria-label="Peak concurrent diners limit"
                        value={tenantConcurrentUsers}
                        onChange={(e) => setTenantConcurrentUsers(Math.max(10, Math.min(2000, Number(e.target.value) || 50)))}
                        className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C]"
                      />
                    </div>
                    <div className="p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg flex flex-col justify-center">
                      {(() => {
                        const spec = calculateRestaurantCapacitySpec(tenantConcurrentUsers, tenantPlan, tenantCycle);
                        return (
                          <div className="font-mono text-[11px] text-[#64748B] space-y-0.5">
                            <div className="font-bold text-[#12161C]">
                              Token Bucket: {spec.tokenBucketRpmLimit.toLocaleString()} RPM · ×{spec.writeShardCount} Write Shards
                            </div>
                            <div>
                              Infra Cost ~{formatSaasPrice(spec.estimatedCloudInfraCostInr)}/mo · {spec.estimatedGrossMarginPercent}% Margin
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                {/* Purchased Paid Add-Ons with Optional Custom Price Override */}
                <div className="pt-4 border-t border-[#DCE9F6] space-y-3">
                  <div>
                    <h4 className="font-bold text-sm text-[#12161C]">
                      Paid Add-Ons Unlocked for {selectedTenant.name}
                    </h4>
                    <p className="text-xs text-[#64748B]">
                      Enable individual add-ons for this restaurant and optionally set a custom negotiated ₹ price override.
                    </p>
                  </div>

                  <div className="divide-y divide-[#DCE9F6]">
                    {catalog.addons
                      .filter((a) => a.isActive)
                      .map((addon) => {
                        const isChecked = tenantAddonIds.includes(addon.id);
                        const customRaw = tenantAddonOverrides[addon.id] ?? '';
                        return (
                          <div key={addon.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <label className="flex items-start gap-2.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleTenantAddon(addon.id)}
                                className="mt-0.5 rounded border-[#DCE9F6]"
                              />
                              <div>
                                <div className="text-xs font-bold text-[#12161C]">{addon.name}</div>
                                <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                                  Catalog: ₹{addon.amount.toLocaleString('en-IN')} ({addon.billingType})
                                </div>
                              </div>
                            </label>

                            {isChecked && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[11px] text-[#64748B]">Custom ₹ Override:</span>
                                <input
                                  type="number"
                                  min={0}
                                  placeholder={String(addon.amount)}
                                  aria-label={`Custom amount override for ${addon.name}`}
                                  value={customRaw}
                                  onChange={(e) =>
                                    setTenantAddonOverrides((prev) => ({
                                      ...prev,
                                      [addon.id]: e.target.value,
                                    }))
                                  }
                                  className="w-24 p-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-md text-xs font-mono tabular-nums font-bold text-[#12161C]"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Per-Feature Override Matrix */}
                <div className="pt-4 border-t border-[#DCE9F6] space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-[#12161C] flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-[#2563EB]" />
                      <span>Effective Feature Entitlements &amp; Super Admin Overrides</span>
                    </h4>
                  </div>

                  <div className="divide-y divide-[#DCE9F6]/80">
                    {FEATURE_CATALOG.map((feat) => {
                      const entry = liveResolvedFeatures[feat.key];
                      const overrideVal = tenantFeatureOverrides[feat.key];
                      const currentMode: 'inherit' | 'on' | 'off' =
                        overrideVal === true ? 'on' : overrideVal === false ? 'off' : 'inherit';

                      const sourceText =
                        entry.source === 'addon'
                          ? `Unlocked via ${entry.addonName || 'Add-On'}`
                          : entry.source === 'override_on'
                            ? 'Super Admin Forced ON'
                            : entry.source === 'override_off'
                              ? 'Super Admin Forced OFF'
                              : entry.enabled
                                ? `Included in ${tenantPlan.toUpperCase()}`
                                : `Locked on ${tenantPlan.toUpperCase()}`;

                      return (
                        <div key={feat.key} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#12161C] flex items-center gap-2">
                              <span>{feat.label}</span>
                              <span
                                className={`font-mono text-[10px] font-bold ${
                                  entry.enabled ? 'text-emerald-700' : 'text-[#64748B]'
                                }`}
                              >
                                [{entry.enabled ? 'ACTIVE' : 'LOCKED'}]
                              </span>
                            </div>
                            <div className="text-[11px] text-[#64748B]">{sourceText}</div>
                          </div>

                          <div className="flex items-center gap-1 bg-[#FBFBF9] p-1 rounded-lg border border-[#DCE9F6] shrink-0">
                            {(['inherit', 'on', 'off'] as const).map((mode) => (
                              <button
                                key={mode}
                                type="button"
                                onClick={() => handleSetFeatureOverrideMode(feat.key, mode)}
                                className={`px-2 py-1 rounded text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                                  currentMode === mode
                                    ? mode === 'off'
                                      ? 'bg-red-600 text-white'
                                      : mode === 'on'
                                        ? 'bg-[#2563EB] text-white'
                                        : 'bg-[#12161C] text-white'
                                    : 'text-[#64748B] hover:text-[#12161C]'
                                }`}
                              >
                                {mode === 'inherit' ? 'Plan / Add-On' : mode === 'on' ? 'Force ON' : 'Force OFF'}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Live Subscription & Add-On Ledger */}
              <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] space-y-4 self-start">
                <div>
                  <h4 className="font-bold text-sm text-[#12161C]">Live Billing Ledger</h4>
                  <p className="text-xs text-[#64748B]">
                    Server-computed charge breakdown for {selectedTenant.name}
                  </p>
                </div>

                <div className="divide-y divide-[#DCE9F6] text-xs">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[#64748B]">
                      Base {tenantPlan.toUpperCase()} ({tenantCycle})
                    </span>
                    <span className="font-mono tabular-nums font-bold text-[#12161C]">
                      {formatSaasPrice(liveBillingSummary.basePlanAmount)}
                    </span>
                  </div>

                  {liveBillingSummary.purchasedAddons.map((item) => (
                    <div key={item.addon.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[#12161C] font-medium truncate">{item.addon.name}</div>
                        <div className="text-[10px] text-[#64748B] font-mono tabular-nums">
                          {formatSaasPrice(item.unitAmount)} · {item.addon.billingType}
                          {item.isCustomAmount ? ' · Custom Price' : ''}
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-[#12161C] shrink-0">
                        +{formatSaasPrice(item.effectiveAmount)}
                      </span>
                    </div>
                  ))}

                  {liveBillingSummary.capacityAddonAmount > 0 && (
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[#12161C] font-medium truncate">
                          Concurrency Burst Scaling ({tenantConcurrentUsers} diners)
                        </div>
                        <div className="text-[10px] text-[#64748B] font-mono tabular-nums">
                          +₹299/mo per +100 concurrent diners
                        </div>
                      </div>
                      <span className="font-mono tabular-nums font-bold text-[#12161C] shrink-0">
                        +{formatSaasPrice(liveBillingSummary.capacityAddonAmount)}
                      </span>
                    </div>
                  )}

                  <div className="pt-3 flex items-center justify-between text-sm font-bold text-[#12161C]">
                    <span>Total Subscription</span>
                    <span className="font-mono tabular-nums text-[#2563EB]" data-testid="tenant-billing-total">
                      {formatSaasPrice(liveBillingSummary.totalAmount)}/{tenantCycle === 'annual' ? 'yr' : 'mo'}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-[#64748B] font-mono tabular-nums pt-2 border-t border-[#DCE9F6]">
                  Active Modules: {ALL_FEATURE_KEYS.filter((k) => liveResolvedFeatures[k].enabled).length} / {ALL_FEATURE_KEYS.length} Enabled
                </div>

                <button
                  type="button"
                  onClick={handleSaveTenantEntitlements}
                  disabled={saving}
                  className="w-full py-2.5 px-4 bg-[#12161C] hover:bg-[#1A202C] text-[#FFFFFF] rounded-lg text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Saving...' : 'Save Restaurant Entitlements'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
