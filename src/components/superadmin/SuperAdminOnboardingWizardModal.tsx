import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Globe,
  Layers,
  Plus,
  RefreshCw,
  Server,
  ShieldCheck,
  Store,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useMenu, TenantAccount } from '../../context/MenuContext';
import { useAuth } from '../../context/AuthContext';
import { Dish, MenuCategoryMeta } from '../../data/menuData';
import { getDefaultTenantFloors } from '../../data/tenantPresets';
import { defaultWebsiteConfig } from '../../data/websiteConfigDefaults';
import { getStarterMenuPack } from '../../data/starterMenuPresets';
import {
  calculateTrialEndsAt,
  DEFAULT_PLAN_CONFIGS,
  SaaSPlanId,
} from '../../types/entitlements';
import { calculateRestaurantCapacitySpec } from '../../utils/capacityPricing';
import { buildDefaultTenantSubdomain } from '../../utils/domainUtils';
import { buildQrTargetUrl } from '../../utils/qrUtils';
import {
  CURRENCY_METADATA,
  SupportedCurrencyCode,
  convertCurrencyAmount,
  convertSaasPlanPrice,
  formatSaasMoneyAmount,
} from '../../utils/currency';
import { CurrencySwitcher } from '../common/CurrencySwitcher';
import {
  provisionTenantDatabaseInFirestore,
  TenantDatabaseProvisionResult,
} from '../../services/firebaseSyncService';

export interface SuperAdminOnboardingWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type WizardStep = 1 | 2 | 3 | 4;

interface EditableCategoryDraft {
  id: string;
  name: string;
  hindiName: string;
  description: string;
  subcategoriesText: string;
}

const RESTAURANT_FORMATS = [
  'Casual Dining',
  'Fine Dining',
  'Cafe & Bistro',
  'QSR / Fast Casual',
  'Cloud Kitchen',
  'Pure Veg / Sattvic',
  'Thali Restaurant',
] as const;

const DIETARY_MODELS = [
  { id: 'veg-nonveg', label: 'Veg & Non-Veg' },
  { id: 'pure-veg', label: '100% Pure Veg' },
  { id: 'pure-sattvic', label: 'Pure Sattvic (No Onion/Garlic)' },
  { id: 'vegan-friendly', label: 'Plant-Based / Vegan Friendly' },
] as const;

function slugifyHandle(input: string): string {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_-]+/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

function toCategoryDrafts(cats: MenuCategoryMeta[]): EditableCategoryDraft[] {
  return cats.map((c, index) => ({
    id: slugifyHandle(c.id || c.name) || `category-${index + 1}`,
    name: c.name,
    hindiName: c.hindiName || '',
    description: c.description || '',
    subcategoriesText: Array.isArray(c.subcategories) ? c.subcategories.join(', ') : '',
  }));
}

export const SuperAdminOnboardingWizardModal: React.FC<SuperAdminOnboardingWizardModalProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const { tenants, createTenant, switchTenant, logAuditEvent } = useMenu();
  const { user } = useAuth();

  const [step, setStep] = useState<WizardStep>(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProvisioning, setIsProvisioning] = useState<boolean>(false);

  // Step 1: Identity, Slug, Domain & Currency
  const [restaurantName, setRestaurantName] = useState<string>('');
  const [slug, setSlug] = useState<string>('');
  const [isSlugManual, setIsSlugManual] = useState<boolean>(false);
  const [customDomain, setCustomDomain] = useState<string>('');
  const [tagline, setTagline] = useState<string>('');
  const [format, setFormat] = useState<string>('Casual Dining');
  const [dietaryModel, setDietaryModel] = useState<string>('veg-nonveg');
  const [currencyCode, setCurrencyCode] = useState<SupportedCurrencyCode>('INR');
  const [ownerName, setOwnerName] = useState<string>('');
  const [ownerEmail, setOwnerEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [address, setAddress] = useState<string>('');

  // Step 2: Menu Categories & Starter Catalog
  const [categoryDrafts, setCategoryDrafts] = useState<EditableCategoryDraft[]>(() =>
    toCategoryDrafts(getStarterMenuPack('Casual Dining', 'veg-nonveg', '₹').categories)
  );
  const [seedStarterDishes, setSeedStarterDishes] = useState<boolean>(true);
  const [newCatName, setNewCatName] = useState<string>('');
  const [newCatSubtitle, setNewCatSubtitle] = useState<string>('');
  const [newCatDesc, setNewCatDesc] = useState<string>('');
  const [newCatSubcategories, setNewCatSubcategories] = useState<string>('');

  // Step 3: Database Allocation, Floors, Concurrency & Plan
  const [plan, setPlan] = useState<SaaSPlanId>('pro');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [tableCount, setTableCount] = useState<number>(16);
  const [concurrentUsersLimit, setConcurrentUsersLimit] = useState<number>(250);
  const [includeRooftop, setIncludeRooftop] = useState<boolean>(true);
  const [includePatio, setIncludePatio] = useState<boolean>(false);
  const [orderWorkflow, setOrderWorkflow] = useState<'live_kds' | 'whatsapp' | 'view_only'>('view_only');
  const [preApproveTenant, setPreApproveTenant] = useState<boolean>(true);
  const [initScheduleDb, setInitScheduleDb] = useState<boolean>(true);

  // Step 4: Provisioning Output
  const [provisionedTenant, setProvisionedTenant] = useState<TenantAccount | null>(null);
  const [dbResult, setDbResult] = useState<TenantDatabaseProvisionResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<'welcome' | 'menu' | null>(null);

  const normalizedSlug = useMemo(
    () => slugifyHandle(slug || restaurantName),
    [slug, restaurantName]
  );

  const isSlugDuplicate = useMemo(() => {
    if (!normalizedSlug) return false;
    return tenants.some(
      (t) =>
        t.slug.toLowerCase() === normalizedSlug.toLowerCase() ||
        t.id.toLowerCase() === normalizedSlug.toLowerCase()
    );
  }, [tenants, normalizedSlug]);

  const currencyMeta = CURRENCY_METADATA[currencyCode];

  const previewStarterPack = useMemo(() => {
    return getStarterMenuPack(format, dietaryModel, currencyMeta.symbol);
  }, [format, dietaryModel, currencyMeta.symbol]);

  const convertedStarterDishes = useMemo<Dish[]>(() => {
    if (!seedStarterDishes) return [];
    const targetCategoryIds = new Set(categoryDrafts.map((c) => c.id));
    const fallbackCategoryId = categoryDrafts[0]?.id || 'starters';

    return previewStarterPack.dishes.map((dish, idx) => {
      const matchedCat =
        dish.category.find((cid) => targetCategoryIds.has(cid)) || fallbackCategoryId;
      const convertedPrice =
        currencyCode === 'INR'
          ? dish.price
          : convertCurrencyAmount(dish.price, 'INR', currencyCode);

      return {
        ...dish,
        id: `${normalizedSlug || 'tenant'}-dish-${idx + 1}`,
        category: [matchedCat],
        price: convertedPrice,
      };
    });
  }, [seedStarterDishes, previewStarterPack.dishes, categoryDrafts, currencyCode, normalizedSlug]);

  if (!isOpen) return null;

  const resetWizard = () => {
    setStep(1);
    setErrorMsg(null);
    setIsProvisioning(false);
    setRestaurantName('');
    setSlug('');
    setIsSlugManual(false);
    setCustomDomain('');
    setTagline('');
    setFormat('Casual Dining');
    setDietaryModel('veg-nonveg');
    setCurrencyCode('INR');
    setOwnerName('');
    setOwnerEmail('');
    setPhone('');
    setAddress('');
    setCategoryDrafts(
      toCategoryDrafts(getStarterMenuPack('Casual Dining', 'veg-nonveg', '₹').categories)
    );
    setSeedStarterDishes(true);
    setNewCatName('');
    setNewCatSubtitle('');
    setNewCatDesc('');
    setNewCatSubcategories('');
    setPlan('pro');
    setBillingCycle('monthly');
    setTableCount(16);
    setConcurrentUsersLimit(250);
    setIncludeRooftop(true);
    setIncludePatio(false);
    setOrderWorkflow('view_only');
    setPreApproveTenant(true);
    setInitScheduleDb(true);
    setProvisionedTenant(null);
    setDbResult(null);
  };

  const handleClose = () => {
    resetWizard();
    onClose();
  };

  const handleNameChange = (value: string) => {
    setRestaurantName(value);
    if (!isSlugManual) {
      setSlug(slugifyHandle(value));
    }
    setErrorMsg(null);
  };

  const handleSlugChange = (value: string) => {
    setIsSlugManual(true);
    setSlug(slugifyHandle(value));
    setErrorMsg(null);
  };

  const handleLoadTemplateCategories = () => {
    const pack = getStarterMenuPack(format, dietaryModel, currencyMeta.symbol);
    setCategoryDrafts(toCategoryDrafts(pack.categories));
    setErrorMsg(null);
  };

  const handleAddCustomCategory = () => {
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setErrorMsg('Enter a category name before adding.');
      return;
    }
    const baseId = slugifyHandle(trimmed) || `cat-${categoryDrafts.length + 1}`;
    const uniqueId = categoryDrafts.some((c) => c.id === baseId)
      ? `${baseId}-${categoryDrafts.length + 1}`
      : baseId;

    setCategoryDrafts((prev) => [
      ...prev,
      {
        id: uniqueId,
        name: trimmed,
        hindiName: newCatSubtitle.trim(),
        description: newCatDesc.trim() || `Curated ${trimmed} dishes crafted fresh daily.`,
        subcategoriesText: newCatSubcategories.trim() || 'House Specials, Signature Picks',
      },
    ]);
    setNewCatName('');
    setNewCatSubtitle('');
    setNewCatDesc('');
    setNewCatSubcategories('');
    setErrorMsg(null);
  };

  const handleUpdateCategoryField = (
    catId: string,
    field: keyof EditableCategoryDraft,
    value: string
  ) => {
    setCategoryDrafts((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, [field]: value } : c))
    );
  };

  const handleRemoveCategory = (catId: string) => {
    if (categoryDrafts.length <= 1) {
      setErrorMsg('At least one menu category is required for tenant provisioning.');
      return;
    }
    setCategoryDrafts((prev) => prev.filter((c) => c.id !== catId));
    setErrorMsg(null);
  };

  const validateStepAndNext = () => {
    setErrorMsg(null);
    if (step === 1) {
      if (!restaurantName.trim()) {
        setErrorMsg('Please enter the restaurant partner name.');
        return;
      }
      if (!normalizedSlug || normalizedSlug.length < 2) {
        setErrorMsg('Please provide a valid URL slug (at least 2 alphanumeric characters).');
        return;
      }
      if (isSlugDuplicate) {
        setErrorMsg(`Slug "${normalizedSlug}" is already assigned to another restaurant. Choose a unique slug.`);
        return;
      }
      setSlug(normalizedSlug);
      setStep(2);
      return;
    }

    if (step === 2) {
      if (categoryDrafts.length === 0 || categoryDrafts.some((c) => !c.name.trim())) {
        setErrorMsg('Provide at least one named menu category before continuing.');
        return;
      }
      setStep(3);
    }
  };

  const handleProvisionDatabaseAndTenant = async () => {
    setErrorMsg(null);
    setIsProvisioning(true);

    try {
      const finalCategories: MenuCategoryMeta[] = categoryDrafts.map((draft, idx) => ({
        id: slugifyHandle(draft.id || draft.name) || `category-${idx + 1}`,
        name: draft.name.trim(),
        hindiName: draft.hindiName.trim(),
        description: draft.description.trim() || `${draft.name.trim()} selections`,
        subcategories: draft.subcategoriesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isAvailable: true,
      }));

      const floors = getDefaultTenantFloors(Math.max(1, Math.min(500, tableCount)));
      if (!includeRooftop) {
        const idx = floors.findIndex((f) => f.name.toLowerCase().includes('rooftop'));
        if (idx !== -1) floors.splice(idx, 1);
      }
      if (includePatio) {
        floors.push({
          id: `floor-patio-${Date.now().toString(36)}`,
          name: 'Garden Courtyard & Patio',
          tablePrefix: 'P-',
          tables: ['P-01', 'P-02', 'P-03', 'P-04'],
          capacity: 16,
          description: 'Outdoor terrace & courtyard tables',
          isActive: true,
        });
      }

      const planTier = DEFAULT_PLAN_CONFIGS[plan];
      const capacitySpec = calculateRestaurantCapacitySpec(concurrentUsersLimit, plan, billingCycle);
      const trialEndsAt = calculateTrialEndsAt(planTier.trialDays || 14);

      const resolvedName = restaurantName.trim();
      const resolvedTagline =
        tagline.trim() || `${format} · Powered by Foodie Bite`;
      const resolvedOwnerEmail = ownerEmail.trim() || `owner@${normalizedSlug}.com`;
      const resolvedOwnerName = ownerName.trim() || `${resolvedName} Partner`;
      const resolvedPhone = phone.trim() || '+1 555 014 8800';

      const created = createTenant({
        id: normalizedSlug,
        slug: normalizedSlug,
        name: resolvedName,
        tagline: resolvedTagline,
        ...(customDomain.trim() ? { customDomain: customDomain.trim().toLowerCase() } : {}),
        ownerName: resolvedOwnerName,
        ownerEmail: resolvedOwnerEmail,
        phone: resolvedPhone,
        whatsappNumber: resolvedPhone,
        address: address.trim() || 'Partner Dining District',
        plan,
        billingCycle,
        planAmount: capacitySpec.totalSaaSPriceInr,
        concurrentUsersLimit: capacitySpec.concurrentUsers,
        capacityProfileId: capacitySpec.profileId,
        allocatedRpmQuota: capacitySpec.tokenBucketRpmLimit,
        capacityAddonAmount: capacitySpec.capacityAddonInr,
        tableCount,
        floors,
        orderWorkflow,
        featureOverrides: {
          ...(dietaryModel !== 'pure-sattvic'
            ? {
                ayurvedicRecommender: false,
                ayurvedaWisdomBanner: false,
                regionalMap: false,
                officeBoxService: false,
              }
            : {}),
          cartOrdering: orderWorkflow !== 'view_only',
          liveOrderTracker: orderWorkflow === 'live_kds',
        },
        status: 'active',
        approvalStatus: preApproveTenant ? 'approved' : 'pending_review',
        isOwnerVerified: true,
        paymentStatus: 'trial',
        trialEndsAt,
        categories: finalCategories,
        dishes: convertedStarterDishes,
        websiteConfig: {
          ...defaultWebsiteConfig,
          restaurantName: resolvedName,
          restaurantTagline: resolvedTagline,
          restaurantType: (
            ['Fine Dining', 'Casual Dining', 'Cloud Kitchen', 'QSR / Fast Casual', 'Cafe & Bistro', 'Bar & Grill', 'Sweet & Snack Corner', 'Corporate Catering'].includes(format)
              ? format
              : 'Fine Dining'
          ) as import('../../data/websiteConfigDefaults').RestaurantCategoryType,
          dietaryModel: dietaryModel as any,
          currencyCode,
          currencySymbol: currencyMeta.symbol,
          restaurantAddress: address.trim() || 'Partner Dining District',
          heroTitle: `Welcome to ${resolvedName}`,
          heroSubtitle: resolvedTagline,
          showAyurvedicRecommender: dietaryModel === 'pure-sattvic',
          showAyurvedaWisdomBanner: dietaryModel === 'pure-sattvic',
          showOfficeBoxTeaser: false,
          showOrderTracker: orderWorkflow !== 'view_only',
          showCartButton: orderWorkflow !== 'view_only',
        },
      });

      const provisionOutcome = await provisionTenantDatabaseInFirestore(created, {
        seedDefaultSchedule: initScheduleDb,
        actorEmail: user?.email || 'super-admin',
      });

      logAuditEvent({
        actionTitle: 'Tenant Database Provisioned via Super-Admin Wizard',
        actionType: 'tenant_create',
        summary: `Provisioned "${created.name}" (${created.slug}) in ${currencyCode} (${currencyMeta.symbol}) with ${finalCategories.length} categories, ${convertedStarterDishes.length} starter dishes, and ${tableCount} tables.`,
        targetEntity: `${created.name} (${created.slug})`,
        actorName: user?.email || 'SuperAdmin (Platform Master)',
        actorRole: 'super_admin',
        severity: 'info',
        tenantId: created.id,
        tenantName: created.name,
      });

      setProvisionedTenant(created);
      setDbResult(provisionOutcome);
      setStep(4);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to provision tenant database. Please review inputs.');
    } finally {
      setIsProvisioning(false);
    }
  };

  const welcomeQrUrl = provisionedTenant
    ? buildQrTargetUrl({
        route: 'welcome',
        tenant: provisionedTenant.slug,
        customDomain: provisionedTenant.customDomain,
        subdomain: provisionedTenant.subdomain,
        tableNumber: '01',
        source: 'super_admin_wizard',
      })
    : '';

  const menuLiveUrl = provisionedTenant
    ? buildQrTargetUrl({
        route: 'menu',
        tenant: provisionedTenant.slug,
        customDomain: provisionedTenant.customDomain,
        subdomain: provisionedTenant.subdomain,
        source: 'super_admin_wizard',
      })
    : '';

  const handleCopy = (key: 'welcome' | 'menu', url: string) => {
    try {
      navigator.clipboard.writeText(url);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sa-onboarding-wizard-title"
      data-testid="superadmin-onboarding-wizard"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        className="bg-[#FFFFFF] rounded-2xl border border-[#DCE9F6] shadow-2xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-[#12161C] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3
              id="sa-onboarding-wizard-title"
              className="font-bold text-base sm:text-lg flex items-center gap-2 text-white"
            >
              <Database className="w-5 h-5 text-[#2563EB] shrink-0" />
              <span>Partner Database &amp; Menu Onboarding Wizard</span>
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5 truncate">
              Provision tenant collections, custom slug routing, currency, and menu architecture in seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close onboarding wizard"
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#1A202C] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Indicator Strip */}
        <div className="px-6 py-3 bg-[#FBFBF9] border-b border-[#DCE9F6] shrink-0">
          <ol className="grid grid-cols-4 gap-2 text-xs">
            {[
              { id: 1, label: 'Identity & Currency' },
              { id: 2, label: 'Menu Categories' },
              { id: 3, label: 'Database & Floor' },
              { id: 4, label: 'Live Provisioned' },
            ].map((item) => {
              const isDone = step > item.id;
              const isCurrent = step === item.id;
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${
                    isCurrent
                      ? 'bg-[#EBF3FA] border-[#2563EB]/40 text-[#12161C] font-bold'
                      : isDone
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800 font-semibold'
                        : 'bg-white border-[#DCE9F6] text-[#64748B]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-mono tabular-nums shrink-0 ${
                      isCurrent
                        ? 'bg-[#2563EB] text-white'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#FBFBF9] border border-[#DCE9F6] text-[#64748B]'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : item.id}
                  </span>
                  <span className="truncate">{item.label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs text-[#12161C]">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold text-xs"
            >
              {errorMsg}
            </div>
          )}

          {/* STEP 1: IDENTITY, SLUG & CURRENCY */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="wizard-restaurant-name"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Restaurant Legal Name *
                  </label>
                  <input
                    id="wizard-restaurant-name"
                    type="text"
                    placeholder="e.g. Kyoto Ramen Collective"
                    value={restaurantName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wizard-tenant-slug"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Tenant Database ID / URL Slug *
                  </label>
                  <input
                    id="wizard-tenant-slug"
                    type="text"
                    placeholder="e.g. kyoto-ramen"
                    value={slug}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    className={`w-full p-2.5 bg-[#FBFBF9] border rounded-lg text-xs font-mono text-[#12161C] focus:outline-hidden ${
                      isSlugDuplicate
                        ? 'border-red-400 focus:border-red-600'
                        : 'border-[#DCE9F6] focus:border-[#2563EB]'
                    }`}
                  />
                  {normalizedSlug && (
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span
                        className={
                          isSlugDuplicate ? 'text-red-600 font-semibold' : 'text-emerald-700 font-semibold'
                        }
                      >
                        {isSlugDuplicate
                          ? 'Slug already registered'
                          : `Available: ${buildDefaultTenantSubdomain(normalizedSlug)}`}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="wizard-tagline"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Brand Tagline / Culinary Hook
                  </label>
                  <input
                    id="wizard-tagline"
                    type="text"
                    placeholder="e.g. Hand-pulled noodles & craft broth"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wizard-custom-domain"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Custom Domain (Optional)
                  </label>
                  <input
                    id="wizard-custom-domain"
                    type="text"
                    placeholder="e.g. menu.kyotoramen.com"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="wizard-format"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Hospitality Format
                  </label>
                  <select
                    id="wizard-format"
                    value={format}
                    onChange={(e) => setFormat(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-semibold text-[#12161C]"
                  >
                    {RESTAURANT_FORMATS.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {fmt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="wizard-dietary-model"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Dietary Model
                  </label>
                  <select
                    id="wizard-dietary-model"
                    value={dietaryModel}
                    onChange={(e) => setDietaryModel(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-semibold text-[#12161C]"
                  >
                    {DIETARY_MODELS.map((dm) => (
                      <option key={dm.id} value={dm.id}>
                        {dm.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Base Currency Switcher */}
              <div className="p-4 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-xs text-[#12161C] flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Partner Menu Base Currency</span>
                  </div>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    International partners default their digital menu &amp; checkout directly in {currencyMeta.name} ({currencyMeta.symbol}).
                  </p>
                </div>
                <CurrencySwitcher
                  variant="admin"
                  value={currencyCode}
                  onChange={setCurrencyCode}
                  testIdPrefix="wizard-currency"
                />
              </div>

              {/* Partner Contact Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#DCE9F6]">
                <div>
                  <label
                    htmlFor="wizard-owner-name"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Owner / Partner Name
                  </label>
                  <input
                    id="wizard-owner-name"
                    type="text"
                    placeholder="e.g. Kenji Takahashi"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wizard-owner-email"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Owner Email
                  </label>
                  <input
                    id="wizard-owner-email"
                    type="email"
                    placeholder="partner@restaurant.com"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wizard-phone"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    WhatsApp / Phone
                  </label>
                  <input
                    id="wizard-phone"
                    type="tel"
                    placeholder="+1 415 555 0199"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="wizard-address"
                  className="block text-[11px] font-bold text-[#12161C] mb-1"
                >
                  Outlet Location / City
                </label>
                <input
                  id="wizard-address"
                  type="text"
                  placeholder="e.g. 420 Market St, San Francisco, CA"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                />
              </div>
            </div>
          )}

          {/* STEP 2: CUSTOMIZED MENU CATEGORIES & STARTER CATALOG */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FBFBF9] p-3.5 rounded-xl border border-[#DCE9F6]">
                <div>
                  <h4 className="font-bold text-xs text-[#12161C] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Customized Menu Category Architecture ({categoryDrafts.length})</span>
                  </h4>
                  <p className="text-[11px] text-[#64748B] mt-0.5">
                    Tailor top-level categories &amp; comma-separated subcategories before provisioning Firestore.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLoadTemplateCategories}
                  className="px-3 py-1.5 rounded-lg border border-[#DCE9F6] bg-white hover:bg-[#EBF3FA] text-[#12161C] font-bold text-[11px] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Reset to {format} Preset</span>
                </button>
              </div>

              {/* Editable Categories List */}
              <div className="space-y-2.5">
                {categoryDrafts.map((cat, index) => (
                  <div
                    key={cat.id}
                    data-testid={`wizard-category-row-${cat.id}`}
                    className="p-3.5 rounded-xl border border-[#DCE9F6] bg-white space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold text-[#2563EB]">
                        Category #{index + 1} · /{cat.id}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCategory(cat.id)}
                        className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50 cursor-pointer"
                        title="Remove category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-[#64748B] mb-1">
                          Category Title *
                        </label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) => handleUpdateCategoryField(cat.id, 'name', e.target.value)}
                          className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-semibold text-[#12161C]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#64748B] mb-1">
                          Regional / Subtitle
                        </label>
                        <input
                          type="text"
                          value={cat.hindiName}
                          onChange={(e) => handleUpdateCategoryField(cat.id, 'hindiName', e.target.value)}
                          className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-bold text-[#64748B] mb-1">
                          Subcategories (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={cat.subcategoriesText}
                          onChange={(e) =>
                            handleUpdateCategoryField(cat.id, 'subcategoriesText', e.target.value)
                          }
                          className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-[#64748B] mb-1">
                          Menu Section Description
                        </label>
                        <input
                          type="text"
                          value={cat.description}
                          onChange={(e) =>
                            handleUpdateCategoryField(cat.id, 'description', e.target.value)
                          }
                          className="w-full p-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Category Box */}
              <div className="p-4 rounded-xl bg-[#FBFBF9] border border-dashed border-[#2563EB]/40 space-y-3">
                <div className="font-bold text-xs text-[#12161C] flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>Add Custom Category</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="Category name (e.g. Signature Ramen)"
                    aria-label="New category name"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    className="p-2 bg-white border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                  />
                  <input
                    type="text"
                    placeholder="Subcategories (e.g. Tonkotsu, Shoyu)"
                    aria-label="New category subcategories"
                    value={newCatSubcategories}
                    onChange={(e) => setNewCatSubcategories(e.target.value)}
                    className="p-2 bg-white border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                  />
                  <button
                    type="button"
                    data-testid="wizard-add-category-btn"
                    onClick={handleAddCustomCategory}
                    className="px-3 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Category</span>
                  </button>
                </div>
              </div>

              {/* Seed Starter Dishes Checkbox */}
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-white border border-[#DCE9F6] cursor-pointer">
                <input
                  type="checkbox"
                  checked={seedStarterDishes}
                  onChange={(e) => setSeedStarterDishes(e.target.checked)}
                  className="mt-0.5 rounded border-[#DCE9F6] accent-[#2563EB]"
                />
                <div>
                  <span className="font-bold text-xs text-[#12161C] block">
                    Seed {previewStarterPack.dishes.length} Starter Dishes in {currencyCode} ({currencyMeta.symbol})
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    Automatically seeds sample dishes mapped to your custom categories with prices converted into {currencyMeta.name}.
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* STEP 3: DATABASE PROVISIONING, PLAN & FLOOR ALLOCATION */}
          {step === 3 && (
            <div className="space-y-4">
              {/* Plan Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-bold text-xs text-[#12161C]">
                    Subscription Tier &amp; Billing Cycle ({currencyCode})
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-[#FBFBF9] border border-[#DCE9F6]">
                    {(['monthly', 'annual'] as const).map((cyc) => (
                      <button
                        key={cyc}
                        type="button"
                        onClick={() => setBillingCycle(cyc)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          billingCycle === cyc
                            ? 'bg-[#12161C] text-white'
                            : 'text-[#64748B] hover:text-[#12161C]'
                        }`}
                      >
                        {cyc === 'monthly' ? 'Monthly' : 'Annual (−20%)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['starter', 'pro', 'enterprise'] as const).map((tierId) => {
                    const tier = DEFAULT_PLAN_CONFIGS[tierId];
                    const inrVal =
                      billingCycle === 'annual'
                        ? Math.round(tier.annualPrice / 12)
                        : tier.monthlyPrice;
                    const isSelected = plan === tierId;
                    return (
                      <button
                        key={tierId}
                        type="button"
                        onClick={() => {
                          setPlan(tierId);
                          setConcurrentUsersLimit(tier.concurrentUsersIncluded);
                        }}
                        className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                          isSelected
                            ? 'border-[#2563EB] bg-[#EBF3FA]/50 ring-2 ring-[#2563EB]/20'
                            : 'border-[#DCE9F6] bg-[#FBFBF9] hover:border-[#2563EB]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-[#12161C] uppercase">
                            {tierId}
                          </span>
                          <span className="font-mono font-bold text-xs text-[#2563EB] tabular-nums">
                            {formatSaasMoneyAmount(inrVal, currencyCode)}/mo
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-1">
                          14-Day Trial · {tier.tableLimit} tables · {tier.concurrentUsersIncluded} concurrent
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Per-Restaurant Peak Concurrency Capacity Sizing */}
              {(() => {
                const liveSpec = calculateRestaurantCapacitySpec(concurrentUsersLimit, plan, billingCycle);
                return (
                  <div className="p-3.5 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#12161C]">
                        Peak Concurrent Diners Capacity ({liveSpec.concurrentUsers} users · ×{liveSpec.writeShardCount} write shards)
                      </span>
                      <span className="font-mono font-bold text-[#2563EB] tabular-nums">
                        {formatSaasMoneyAmount(liveSpec.totalSaaSPriceInr, currencyCode)}/{billingCycle === 'annual' ? 'yr' : 'mo'} after 14-day trial
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Peak concurrent diners capacity"
                      min={10}
                      max={1500}
                      step={10}
                      value={concurrentUsersLimit}
                      onChange={(e) => setConcurrentUsersLimit(Number(e.target.value))}
                      className="w-full accent-[#2563EB] cursor-pointer"
                    />
                    <div className="flex flex-wrap items-center justify-between text-[11px] font-mono text-[#64748B] gap-2">
                      <span>Token Bucket: {liveSpec.tokenBucketRpmLimit.toLocaleString()} RPM</span>
                      <span>Peak Read QPS: {liveSpec.peakReadQps} ({liveSpec.edgeCacheHitRatioPercent}% Edge SWR)</span>
                      <span>Est. Infra Cost: {formatSaasMoneyAmount(liveSpec.estimatedCloudInfraCostInr, currencyCode)}/mo ({liveSpec.estimatedGrossMarginPercent}% margin)</span>
                    </div>
                  </div>
                );
              })()}

              {/* Tables & Workflow */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="wizard-table-count"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Dining Tables Count
                  </label>
                  <input
                    id="wizard-table-count"
                    type="number"
                    min={1}
                    max={500}
                    value={tableCount}
                    onChange={(e) => setTableCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-mono tabular-nums font-bold text-[#12161C]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="wizard-workflow"
                    className="block text-[11px] font-bold text-[#12161C] mb-1"
                  >
                    Order Dispatch Mode
                  </label>
                  <select
                    id="wizard-workflow"
                    value={orderWorkflow}
                    onChange={(e) => setOrderWorkflow(e.target.value as any)}
                    className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-semibold text-[#12161C]"
                  >
                    <option value="view_only">Scan-to-View QR Menu (v1 Recommended)</option>
                    <option value="whatsapp">WhatsApp + Counter Order</option>
                    <option value="live_kds">Live Kitchen KDS + Checkout (v2 / Pro Ops)</option>
                  </select>
                </div>
              </div>

              {/* Floor Zones & Governance Flags */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#FBFBF9] p-3.5 rounded-xl border border-[#DCE9F6]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeRooftop}
                    onChange={(e) => setIncludeRooftop(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span className="text-xs font-medium text-[#12161C]">Include Rooftop Zone</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includePatio}
                    onChange={(e) => setIncludePatio(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span className="text-xs font-medium text-[#12161C]">Include Patio / Garden Zone</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={preApproveTenant}
                    onChange={(e) => setPreApproveTenant(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span className="text-xs font-medium text-[#12161C]">Pre-Approve Outlet Instantly</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={initScheduleDb}
                    onChange={(e) => setInitScheduleDb(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span className="text-xs font-medium text-[#12161C]">Initialize Breakfast/Lunch/Dinner Schedule</span>
                </label>
              </div>

              {/* Database Provisioning Manifest */}
              <div className="p-4 rounded-xl bg-[#12161C] text-[#EBF3FA] space-y-2.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-2 text-white">
                    <Server className="w-4 h-4 text-[#2563EB]" />
                    <span>Firestore &amp; Tenant Database Provisioning Manifest</span>
                  </span>
                  <span className="font-mono text-[11px] text-emerald-400">
                    {currencyCode} · {currencyMeta.symbol}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#94A3B8] space-y-1">
                  <div>
                    1. <span className="text-white">tenants/{normalizedSlug}</span> · Brand, Domain, {tableCount} Tables, Base Currency {currencyCode}
                  </div>
                  <div>
                    2. <span className="text-white">tenants/{normalizedSlug}/categories/*</span> · {categoryDrafts.length} Customized Categories
                  </div>
                  <div>
                    3. <span className="text-white">tenants/{normalizedSlug}/dishes/*</span> · {convertedStarterDishes.length} Starter Menu Items
                  </div>
                  {initScheduleDb && (
                    <div>
                      4. <span className="text-white">tenants/{normalizedSlug}/menu_schedules/default</span> · Auto Daypart Windows
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: PROVISIONING COMPLETE & LIVE LINKS */}
          {step === 4 && provisionedTenant && (
            <div className="space-y-5" data-testid="wizard-provisioning-success">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-[#12161C]">
                    {provisionedTenant.name} Provisioned Successfully
                  </h4>
                  <p className="text-xs text-[#475569]">
                    Tenant database namespace <span className="font-mono font-bold text-[#12161C]">{provisionedTenant.slug}</span> is live in{' '}
                    <strong>
                      {provisionedTenant.websiteConfig?.currencyCode || currencyCode} ({provisionedTenant.websiteConfig?.currencySymbol || currencyMeta.symbol})
                    </strong>
                    .
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6]">
                  <div className="text-[11px] text-[#64748B]">Database Sync</div>
                  <div className="font-bold text-xs text-[#12161C] mt-1">
                    {dbResult?.syncedToCloud ? 'Firestore Live' : 'Local + API Ready'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6]">
                  <div className="text-[11px] text-[#64748B]">Categories</div>
                  <div className="font-mono font-bold text-sm text-[#2563EB] tabular-nums mt-1">
                    {provisionedTenant.categories?.length || 0}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6]">
                  <div className="text-[11px] text-[#64748B]">Dishes Seeded</div>
                  <div className="font-mono font-bold text-sm text-[#12161C] tabular-nums mt-1">
                    {provisionedTenant.dishes?.length || 0}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6]">
                  <div className="text-[11px] text-[#64748B]">Tables Ready</div>
                  <div className="font-mono font-bold text-sm text-[#12161C] tabular-nums mt-1">
                    {provisionedTenant.tableCount}
                  </div>
                </div>
              </div>

              {/* Live Endpoints */}
              <div className="space-y-2.5">
                <div className="p-3 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                      Customer QR Entry (Table 01)
                    </span>
                    <span className="font-mono text-[11px] text-[#12161C] truncate block">
                      {welcomeQrUrl}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('welcome', welcomeQrUrl)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE9F6] text-[11px] font-bold text-[#12161C] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3 text-[#2563EB]" />
                    <span>{copiedKey === 'welcome' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                      Direct Digital Menu URL
                    </span>
                    <span className="font-mono text-[11px] text-[#12161C] truncate block">
                      {menuLiveUrl}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('menu', menuLiveUrl)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE9F6] text-[11px] font-bold text-[#12161C] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3 h-3 text-[#2563EB]" />
                    <span>{copiedKey === 'menu' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    switchTenant(provisionedTenant.id);
                    handleClose();
                    navigate(`/menu?tenant=${provisionedTenant.slug}`);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Open Partner Menu</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    switchTenant(provisionedTenant.id);
                    handleClose();
                    navigate(`/owner?tenant=${provisionedTenant.slug}`);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#12161C] hover:bg-[#1A202C] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5" />
                  <span>Open Partner Dashboard</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 bg-[#FBFBF9] border-t border-[#DCE9F6] flex items-center justify-between gap-3 shrink-0">
          {step < 4 ? (
            <>
              <button
                type="button"
                onClick={step === 1 ? handleClose : () => setStep((s) => (s - 1) as WizardStep)}
                disabled={isProvisioning}
                className="px-4 py-2 rounded-lg border border-[#DCE9F6] bg-white hover:bg-[#FBFBF9] text-[#64748B] hover:text-[#12161C] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{step === 1 ? 'Cancel' : 'Back'}</span>
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  data-testid="wizard-next-btn"
                  onClick={validateStepAndNext}
                  className="px-5 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="wizard-provision-btn"
                  disabled={isProvisioning}
                  onClick={handleProvisionDatabaseAndTenant}
                  className="px-5 py-2 rounded-lg bg-[#12161C] hover:bg-[#1A202C] text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                  <span>
                    {isProvisioning
                      ? 'Provisioning Tenant Database...'
                      : 'Provision Database & Create Tenant'}
                  </span>
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="ml-auto px-5 py-2 rounded-lg bg-[#12161C] hover:bg-[#1A202C] text-white text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
