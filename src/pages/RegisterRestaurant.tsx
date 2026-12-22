import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { 
  Store, 
  Users, 
  Building2, 
  Sparkles, 
  Check, 
  ArrowRight, 
  ArrowLeft,
  Info,
  ShieldCheck, 
  Zap, 
  HelpCircle,
  Utensils
} from 'lucide-react';
import { FoodieBiteLogo } from '../components/common/FoodieBiteLogo';
import { useMenu } from '../context/MenuContext';
import { defaultWebsiteConfig, getDefaultTenantFloors, TenantAccount } from '../data/tenantPresets';
import { DEFAULT_RESTAURANT_ROLES } from '../types/adminRoles';
import { DEFAULT_PLAN_CONFIGS, calculateTrialEndsAt, normalizePlanId } from '../types/entitlements';
import { buildQrTargetUrl, generateQrDataUrl } from '../utils/qrUtils';
import { isValidCustomDomain, resolveTenantRouteUrl } from '../utils/domainUtils';
import { StepIdentity, LOGO_PRESETS, BANNER_PRESETS } from '../components/registration/StepIdentity';
import { StepOwnership } from '../components/registration/StepOwnership';
import { StepFloorsAndTables } from '../components/registration/StepFloorsAndTables';
import { StepPlanSelection } from '../components/registration/StepPlanSelection';
import { StepSuccess } from '../components/registration/StepSuccess';
import { StepOwnerVerification, VerifiedOwnerData } from '../components/registration/StepOwnerVerification';
import { RegistrationLiveMockup } from '../components/registration/RegistrationLiveMockup';
import { getStarterMenuPack } from '../data/starterMenuPresets';
import { normalizeCurrencyCode } from '../utils/currency';
import { useAuth } from '../context/AuthContext';
import { createCustomTestCredential } from '../services/testCredentialsService';
import { setStoredSessionToken } from '../utils/authHeaders';
import { calculateRestaurantCapacitySpec } from '../utils/capacityPricing';
import { clearAllAuthAndSessionStorage, notifyTenantSwitched } from '../utils/tenantIsolation';

export const RegisterRestaurant: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { createTenant, switchTenant, logAuditEvent, tenants } = useMenu();
  const { user } = useAuth();

  const urlPlan = searchParams.get('plan')?.toLowerCase();
  const resolvedPlan: 'starter' | 'pro' | 'enterprise' = 
    urlPlan === 'starter' ? 'starter' :
    urlPlan === 'enterprise' ? 'enterprise' :
    'pro';

  const urlMode = searchParams.get('mode');
  const [activeTabMode, setActiveTabMode] = useState<'register' | 'login'>(urlMode === 'login' ? 'login' : 'register');

  // Wizard Step: 1 = Owner Verify, 2 = Brand, 3 = Contact, 4 = Dining Layout, 5 = Plan, 6 = Complete
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Step 1: Owner Identity Verification (Gmail or Phone OTP)
  const [verifiedOwnerData, setVerifiedOwnerData] = useState<VerifiedOwnerData | null>(() => {
    if (user && user.isVerified && user.email) {
      return {
        ownerName: user.name || 'Restaurant Owner',
        ownerEmail: user.email,
        phone: user.phone || '+91 ',
        ownerUid: user.uid,
        verificationMethod: user.email.toLowerCase().includes('gmail') ? 'google' : 'email',
        isVerified: true,
        verifiedAt: new Date().toISOString()
      };
    }
    return null;
  });

  const handleVerificationSuccess = (data: VerifiedOwnerData) => {
    setVerifiedOwnerData(data);
    if (data.ownerName) setOwnerName(data.ownerName);
    if (data.ownerEmail) setOwnerEmail(data.ownerEmail);
    if (data.phone && data.phone.trim().length > 5) setPhone(data.phone.trim());
    if (data.suggestedPassword) setAdminPassword(data.suggestedPassword);
  };

  // Step 2: Form State (Identity)
  const [restaurantName, setRestaurantName] = useState('');
  const [slug, setSlug] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [tagline, setTagline] = useState('Fresh Artisanal Kitchen · Crafted Daily');
  const [restaurantCategory, setRestaurantCategory] = useState<'Fine Dining' | 'Casual Dining' | 'Pure Veg / Sattvic' | 'Cafe & Bistro' | 'Cloud Kitchen' | 'Thali Restaurant'>('Casual Dining');
  const [dietaryModel, setDietaryModel] = useState<'pure-veg' | 'pure-sattvic' | 'vegan-friendly' | 'multi-cuisine'>('pure-veg');
  const [cuisineSpecialties, setCuisineSpecialties] = useState<string[]>(['North Indian', 'Chef Specials']);
  const [logoUrl, setLogoUrl] = useState(LOGO_PRESETS[0].url);
  const [bannerUrl, setBannerUrl] = useState(BANNER_PRESETS[0].url);

  // Step 3: Owner & Operations Credentials
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [staffPin, setStaffPin] = useState('');
  const [ownerGeneratedPassword, setOwnerGeneratedPassword] = useState('');
  const [ownerGeneratedPin, setOwnerGeneratedPin] = useState('');
  const [phone, setPhone] = useState('+91 ');
  const [whatsappNumber, setWhatsappNumber] = useState('+91 ');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Uttar Pradesh');
  const [pinCode, setPinCode] = useState('');
  const [address, setAddress] = useState('');
  const [operatingHours, setOperatingHours] = useState('10:00 AM – 11:00 PM (Daily)');
  const [fssaiNumber, setFssaiNumber] = useState('');
  const [gstin, setGstin] = useState('');

  // Step 3: Dining Layout & Menu Workflow
  const [tableCount, setTableCount] = useState<number>(16);
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [includeRooftop, setIncludeRooftop] = useState(true);
  const [includeOutdoor, setIncludeOutdoor] = useState(true);
  const [includeVipCabana, setIncludeVipCabana] = useState(false);
  const [orderWorkflow, setOrderWorkflow] = useState<'view_only' | 'whatsapp' | 'live_kds'>('view_only');
  const [preloadStarterMenu, setPreloadStarterMenu] = useState(true);

  // Step 4: Plan & Capacity Selection (pre-selected from URL if available)
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'enterprise'>(resolvedPlan);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const [concurrentUsersLimit, setConcurrentUsersLimit] = useState<number>(
    resolvedPlan === 'starter' ? 50 : resolvedPlan === 'enterprise' ? 1000 : 250
  );

  // Step 5: Submission & Launch State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdAccount, setCreatedAccount] = useState<TenantAccount | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('');
  const [copiedCustomerLink, setCopiedCustomerLink] = useState(false);
  const [copiedAdminLink, setCopiedAdminLink] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Auto-slugify restaurant name
  const handleNameChange = (val: string) => {
    setRestaurantName(val);
    if (!isSlugManual) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-');
      setSlug(generated);
    }
  };

  const handleSlugChange = (val: string) => {
    setIsSlugManual(true);
    setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, ''));
  };

  const handleCuisineToggle = (cuisine: string) => {
    setCuisineSpecialties(prev => 
      prev.includes(cuisine) ? prev.filter(c => c !== cuisine) : [...prev, cuisine]
    );
  };

  // Check if slug is unique
  const isSlugTaken = tenants.some(t => (t.slug === slug || t.id === slug) && slug.trim() !== '');

  // Strict Step Validation (no silent bypasses)
  const validateStep = (step: number): boolean => {
    setValidationError(null);
    if (step === 1) {
      if (!verifiedOwnerData || !verifiedOwnerData.isVerified) {
        setValidationError('Please complete owner identity verification (Google, Business Email, or Phone OTP) to continue.');
        return false;
      }
      return true;
    }
    if (step === 2) {
      if (!restaurantName.trim()) {
        setValidationError('Please enter your restaurant official name.');
        return false;
      }
      const cleanSlugCandidate = slug.trim() || restaurantName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (!cleanSlugCandidate || cleanSlugCandidate.length < 2) {
        setValidationError('Please enter a valid URL handle (at least 2 alphanumeric characters).');
        return false;
      }
      if (!slug.trim()) {
        setSlug(cleanSlugCandidate);
      }
      if (tenants.some(t => t.slug === cleanSlugCandidate || t.id === cleanSlugCandidate)) {
        setValidationError(`The handle "${cleanSlugCandidate}" is already registered. Please choose a unique URL slug.`);
        return false;
      }
      if (customDomain.trim()) {
        const domainCheck = isValidCustomDomain(customDomain);
        if (!domainCheck.valid) {
          setValidationError('Please enter a valid custom domain (e.g. menu.yourrestaurant.com) without http:// or paths.');
          return false;
        }
      }
      return true;
    }
    if (step === 3) {
      if (ownerName.trim().length < 2) {
        setValidationError('Please enter the owner or general manager full name.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail.trim())) {
        setValidationError('Please enter a valid business email address.');
        return false;
      }
      if (phone.replace(/[^0-9]/g, '').length < 10) {
        setValidationError('Please enter a valid 10-digit contact phone number.');
        return false;
      }
      if (adminPassword.trim().length < 6) {
        setValidationError('Please create an Owner Dashboard Password with at least 6 characters.');
        return false;
      }
      if (!/^\d{4}$/.test(staffPin.trim())) {
        setValidationError('Please set a 4-digit numeric Staff PIN (e.g. 4829) for quick terminal access.');
        return false;
      }
      return true;
    }
    return true;
  };

  const buildTenantWebsiteConfig = (params: {
    name: string;
    effectiveTagline: string;
    fullAddress: string;
    hours: string;
    fssai: string;
    resolvedOwnerName: string;
  }) => {
    const isSattvic = dietaryModel === 'pure-sattvic';
    const dietaryLabel =
      dietaryModel === 'pure-sattvic'
        ? '100% Sattvic · Pure Soul Food'
        : dietaryModel === 'pure-veg'
        ? '100% Pure Vegetarian Kitchen'
        : dietaryModel === 'vegan-friendly'
        ? 'Plant-Based & Vegan Friendly'
        : 'Multi-Cuisine Fresh Kitchen';

    const mappedCategory =
      restaurantCategory === 'Pure Veg / Sattvic' || restaurantCategory === 'Thali Restaurant'
        ? 'Fine Dining'
        : restaurantCategory;

    if (isSattvic) {
      return {
        ...defaultWebsiteConfig,
        restaurantName: params.name,
        restaurantTagline: params.effectiveTagline,
        heroTitle: `Welcome to ${params.name}`,
        heroSubtitle: params.effectiveTagline,
        heroImages: [bannerUrl],
        restaurantLogo: logoUrl,
        restaurantAddress: params.fullAddress,
        operatingHours: params.hours,
        currencySymbol,
        currencyCode: normalizeCurrencyCode(currencySymbol),
        fssaiNumber: params.fssai,
        dietaryModel: dietaryModel as any,
        dietaryBadgeLabel: dietaryLabel,
        cuisineTypes: cuisineSpecialties.length > 0 ? cuisineSpecialties : [restaurantCategory, 'Regional Thali'],
        restaurantType: mappedCategory,
        upiId: '',
        welcomeConfig: {
          ...defaultWebsiteConfig.welcomeConfig,
          headline: params.name,
          tagline: params.effectiveTagline,
          footerCopyrightNotice: `${params.name} · Powered by Food Bite`,
        },
      };
    }

    const neutralBadges =
      dietaryModel === 'vegan-friendly'
        ? [
            { icon: '🌱', title: 'Plant-Forward Menu', subtitle: 'Crafted from fresh produce' },
            { icon: '🌾', title: 'Allergen Clear', subtitle: 'Dairy & gluten tags included' },
            { icon: '♻️', title: 'Eco Packed', subtitle: 'Thoughtful zero-plastic ware' },
            { icon: '⚡', title: 'Cooked to Order', subtitle: 'Instant QR kitchen sync' },
          ]
        : dietaryModel === 'pure-veg'
        ? [
            { icon: '🌿', title: '100% Pure Veg', subtitle: 'Strict vegetarian kitchen' },
            { icon: '🥗', title: 'Farm-Fresh Prep', subtitle: 'Sourced crisp daily' },
            { icon: '✨', title: 'Zero Shortcuts', subtitle: 'Clean house-made spice blends' },
            { icon: '⚡', title: 'Live QR Menu', subtitle: 'Instant table availability' },
          ]
        : [
            { icon: '🍽️', title: 'Crafted Daily', subtitle: 'Fresh regional & global fare' },
            { icon: '🌿', title: 'Dedicated Veg Zone', subtitle: 'Clearly labeled dietary tags' },
            { icon: '🔥', title: 'Chef Signatures', subtitle: 'Made to order per table' },
            { icon: '⚡', title: 'Live QR Menu', subtitle: 'Instant table availability' },
          ];

    const neutralGatewayCards = defaultWebsiteConfig.gatewayCards.map((card) => {
      if (card.id === 'home') {
        return {
          ...card,
          title: 'Story & Craft',
          hindiTitle: restaurantCategory,
          badge: 'Culinary Story',
          subtitle: `${params.name} Kitchen Philosophy`,
          description: `Explore how ${params.name} sources fresh ingredients and crafts signature ${restaurantCategory.toLowerCase()} hospitality daily.`,
          highlights: ['Fresh Daily Prep', 'Curated Menu', 'Transparent Ingredients'],
          image: bannerUrl,
        };
      }
      if (card.id === 'menu') {
        return {
          ...card,
          subtitle: `${restaurantCategory} Signatures`,
          description: `Browse ${params.name}'s interactive QR menu with categories, dietary filters, spice options, and real-time availability.`,
          image: bannerUrl,
        };
      }
      if (card.id === 'office-box') {
        return {
          ...card,
          enabled: false,
          subtitle: `Curate Group & Office Boxes`,
          description: `Configure daily corporate meal boxes and team catering from ${params.name} with scheduled delivery slots.`,
        };
      }
      return {
        ...card,
        enabled: false,
        subtitle: 'Dining Room & Private Seating',
        description: `Reserve tables at ${params.name} in advance with custom floor preferences and celebration notes.`,
        highlights: ['Instant Confirmation', 'Floor Zone Choice', 'Custom Seating'],
      };
    });

    return {
      ...defaultWebsiteConfig,
      restaurantName: params.name,
      restaurantTagline: params.effectiveTagline,
      welcomeConfig: {
        ...defaultWebsiteConfig.welcomeConfig,
        headline: params.name,
        tagline: params.effectiveTagline,
        showSecondaryCta: false,
        showHeritageLink: false,
        quickCards: [
          {
            id: 'welcome-card-menu',
            title: 'Digital Menu',
            subtitle: 'Explore categories & dietary items',
            path: '/menu',
            enabled: true,
            iconName: 'Utensils',
          },
          {
            id: 'welcome-card-boxes',
            title: 'Meal Boxes',
            subtitle: 'Corporate orders & group catering',
            path: '/office-box',
            enabled: false,
            iconName: 'Package',
          },
          {
            id: 'welcome-card-heritage',
            title: 'Our Story',
            subtitle: `${restaurantCategory} craft & kitchen standards`,
            path: '/heritage',
            enabled: false,
            iconName: 'Compass',
          },
        ],
        customBadges: ['Cooked Fresh Daily', 'Zero Wait QR Experience', dietaryLabel],
        footerCopyrightNotice: `${params.name} · Powered by Food Bite`,
      },
      gatewayTitle: `Welcome to ${params.name}`,
      gatewaySubtitle: `"Explore our live digital menu, reserve your dining table, or schedule corporate meal boxes."`,
      gatewayCards: neutralGatewayCards,
      dietaryModel: dietaryModel as any,
      dietaryBadgeLabel: dietaryLabel,
      dietaryTagline: `${restaurantCategory} · Prepared Fresh to Order`,
      cuisineTypes: cuisineSpecialties.length > 0 ? cuisineSpecialties : [restaurantCategory, 'Fresh Kitchen'],
      restaurantType: mappedCategory,
      currencySymbol,
      currencyCode: normalizeCurrencyCode(currencySymbol),
      fssaiNumber: params.fssai,
      branchName: city.trim() || 'Main Outlet',
      reassuranceBadges: neutralBadges,
      heroBadge: `${dietaryLabel} · ${restaurantCategory}`,
      heroTagline: `${restaurantCategory} · Fresh Daily Kitchen`,
      heroTitle: `Welcome to ${params.name}`,
      heroSubtitle: params.effectiveTagline,
      heroDescription: `Browse real-time dish availability, allergen tags, and table ordering crafted by ${params.name}.`,
      heroImages: [bannerUrl],
      restaurantLogo: logoUrl,
      founderTitle: 'Our Culinary Philosophy',
      founderName: params.resolvedOwnerName || `${params.name} Kitchen Team`,
      founderQuote: `"Every dish at ${params.name} is prepared fresh to order with crisp ingredients, clear dietary care, and warm table hospitality."`,
      founderImage: logoUrl,
      announcementText: `Welcome to ${params.name}! Browse our live digital menu and seasonal chef specials.`,
      announcementActive: true,
      restaurantAddress: params.fullAddress,
      operatingHours: params.hours,
      showAyurvedicRecommender: false,
      showAyurvedaWisdomBanner: false,
      showOfficeBoxTeaser: false,
      showOrderTracker: orderWorkflow !== 'view_only',
      showCartButton: orderWorkflow !== 'view_only',
      officeBoxTeaserBadge: 'For Offices & Teams',
      officeBoxTeaserTitle: `Custom Meal Boxes from ${params.name}`,
      officeBoxTeaserDescription: `Customizable daily meal boxes for offices and teams — freshly packed by ${params.name} with flexible recurring schedules.`,
      officeBoxTeaserFeature3Title: 'Freshly Packed to Order',
      officeBoxTeaserFeature3Desc: 'Zero shortcuts — labeled cleanly for every dietary preference.',
      officeBoxTeaserImage: bannerUrl,
      upiId: '',
    };
  };

  // Instant 1-Click Fast Launch: Generate & Make Sandbox Restaurant Website immediately
  const handleQuickLaunch = async () => {
    const defaultName = restaurantName.trim() || 'Culinary Preview Outlet';
    const randSuffix = Math.floor(100 + Math.random() * 900);
    const finalSlug = (slug.trim() || defaultName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')) + '-' + randSuffix;
    const generatedTempPass = `Tmp#${Math.random().toString(36).slice(2, 8)}9`;
    const generatedTempPin = String(Math.floor(1000 + Math.random() * 9000));
    const effectiveEmail = ownerEmail.trim() || user?.email || `owner-${finalSlug}@sandbox.foodbite.app`;
    const effectivePhone = phone.replace(/[^0-9]/g, '').length >= 10 ? phone.trim() : '+91 90000 00000';
    const effectiveTagline = tagline.trim() || 'Fresh Artisanal Kitchen · Crafted Daily';
    const quickAddress = address.trim()
      ? `${address.trim()}${city.trim() ? `, ${city.trim()}` : ''}`
      : city.trim()
      ? `${city.trim()}, ${state.trim()}`
      : 'Main Dining Avenue';

    setIsSubmitting(true);
    setValidationError(null);

    try {
      const cappedTables = selectedPlan === 'starter'
        ? Math.min(tableCount || 12, DEFAULT_PLAN_CONFIGS.starter.tableLimit)
        : (tableCount || 16);
      const baseFloors = getDefaultTenantFloors(cappedTables);
      const starterPack = getStarterMenuPack(restaurantCategory, dietaryModel, currencySymbol);
      const customRoles = DEFAULT_RESTAURANT_ROLES.map((role) =>
        role.id === 'role-owner' ? { ...role, passcode: generatedTempPin } : role
      );

      const capacitySpec = calculateRestaurantCapacitySpec(concurrentUsersLimit, selectedPlan, billingCycle);
      const newTenant = createTenant({
        name: defaultName,
        slug: finalSlug,
        ...(customDomain.trim() ? { customDomain: customDomain.trim() } : {}),
        tagline: effectiveTagline,
        ownerName: ownerName.trim() || user?.name || 'Restaurant Owner',
        ownerEmail: effectiveEmail,
        phone: effectivePhone,
        whatsappNumber: whatsappNumber.replace(/[^0-9]/g, '').length >= 10 ? whatsappNumber.trim() : effectivePhone,
        plan: selectedPlan,
        billingCycle: billingCycle,
        tableCount: cappedTables,
        status: 'active',
        approvalStatus: 'approved',
        paymentStatus: 'trial',
        trialEndsAt: calculateTrialEndsAt(14),
        planAmount: capacitySpec.totalSaaSPriceInr,
        capacityProfileId: capacitySpec.profileId,
        concurrentUsersLimit: capacitySpec.concurrentUsers,
        allocatedRpmQuota: capacitySpec.tokenBucketRpmLimit,
        capacityAddonAmount: capacitySpec.capacityAddonInr,
        ownerUid: user?.uid || `owner-${Date.now()}`,
        verificationMethod: verifiedOwnerData?.verificationMethod || 'email',
        isOwnerVerified: true,
        ownerVerifiedAt: new Date().toISOString(),
        orderWorkflow: orderWorkflow,
        featureOverrides: {
          ...(dietaryModel !== 'pure-sattvic' && restaurantCategory !== 'Pure Veg / Sattvic' && restaurantCategory !== 'Thali Restaurant'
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
        floors: baseFloors,
        customRoles,
        categories: starterPack.categories,
        dishes: starterPack.dishes,
        address: quickAddress,
        operatingHours: operatingHours.trim(),
        websiteConfig: buildTenantWebsiteConfig({
          name: defaultName,
          effectiveTagline,
          fullAddress: quickAddress,
          hours: operatingHours.trim(),
          fssai: fssaiNumber.trim(),
          resolvedOwnerName: ownerName.trim() || user?.name || 'Restaurant Owner',
        }),
      });

      const finalPass = adminPassword.trim().length >= 6 ? adminPassword.trim() : generatedTempPass;
      const finalPin = /^\d{4}$/.test(staffPin.trim()) ? staffPin.trim() : generatedTempPin;
      setOwnerGeneratedPassword(finalPass);
      setOwnerGeneratedPin(finalPin);

      // Register owner credentials in backend API (non-fatal if offline)
      let backendQuickToken: string | null = null;
      try {
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: newTenant.ownerEmail,
            password: finalPass,
            name: newTenant.ownerName,
            role: 'owner',
            phone: newTenant.phone,
            tenantId: newTenant.id
          })
        });
        if (regRes.ok) {
          const regData = await regRes.json().catch(() => null);
          if (regData?.token) {
            backendQuickToken = regData.token;
          }
        }
      } catch (e) {
        console.warn('Backend owner registration error:', e);
      }

      // Create owner test credential for testing panel
      createCustomTestCredential({
        title: `${newTenant.name} Owner Account`,
        name: newTenant.ownerName,
        role: 'owner',
        email: newTenant.ownerEmail,
        password: finalPass,
        pin: finalPin,
        tenantId: newTenant.id,
        authType: newTenant.ownerEmail.includes('gmail') ? 'both' : 'without_gmail',
        description: `Owner credentials for ${newTenant.name}.`
      });

      // Isolate cleanly before binding newly registered owner session
      clearAllAuthAndSessionStorage();
      if (backendQuickToken) {
        setStoredSessionToken(backendQuickToken);
      }

      // Auto-authenticate owner
      localStorage.setItem('sri_harivansh_user', JSON.stringify({
        role: 'owner',
        email: newTenant.ownerEmail,
        name: newTenant.ownerName,
        tenantId: newTenant.id
      }));

      localStorage.setItem('shk_active_staff_session', JSON.stringify({
        memberId: `OWN-${newTenant.id.slice(0, 6).toUpperCase()}`,
        name: newTenant.ownerName,
        role: 'owner',
        email: newTenant.ownerEmail,
        phone: newTenant.phone,
        tenantId: newTenant.id,
        authenticatedVia: 'registration',
        authenticatedAt: new Date().toISOString()
      }));
      notifyTenantSwitched(newTenant.id);

      // Generate Table 01 QR code
      const targetUrl = buildQrTargetUrl({
        route: 'welcome',
        tenant: newTenant.slug,
        customDomain: newTenant.customDomain,
        subdomain: newTenant.subdomain,
        tableNumber: '01',
        source: 'quick_launch'
      });

      const qrData = await generateQrDataUrl(targetUrl, {
        color: '#1E3D2F',
        bgColor: '#FFFFFF',
        width: 480,
        margin: 2
      });

      setQrPreviewUrl(qrData);
      setCreatedAccount(newTenant);
      setCurrentStep(6);
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Audit Log
      logAuditEvent({
        actionTitle: 'Instant Restaurant Website Generated',
        actionType: 'tenant_status_change',
        summary: `Instant restaurant "${newTenant.name}" generated with live QR standees and ${restaurantCategory} starter menu.`,
        targetEntity: `${newTenant.name} (${newTenant.slug})`,
        actorName: newTenant.ownerName,
        actorRole: 'owner',
        severity: 'info',
        tenantId: newTenant.id,
        tenantName: newTenant.name
      });
    } catch (err: any) {
      console.error('Quick launch error:', err);
      setValidationError('Failed to generate restaurant website. Please check details and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, 5));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setValidationError(null);
    setCurrentStep(prev => Math.max(prev - 1, 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Submit and Create New Tenant
  const handleCompleteRegistration = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    const normalizedPlan = normalizePlanId(selectedPlan);
    const planTableCap = DEFAULT_PLAN_CONFIGS[normalizedPlan].tableLimit;
    if (tableCount > planTableCap) {
      setValidationError(
        `${DEFAULT_PLAN_CONFIGS[normalizedPlan].name} supports up to ${planTableCap} tables (you configured ${tableCount}). Upgrade your plan or adjust table count.`
      );
      return;
    }

    setIsSubmitting(true);
    setValidationError(null);

    try {
      // Build dynamic floor configurations
      const baseFloors = getDefaultTenantFloors(tableCount);
      if (!includeRooftop) {
        const index = baseFloors.findIndex(f => f.name.toLowerCase().includes('rooftop'));
        if (index !== -1) baseFloors.splice(index, 1);
      }
      if (includeOutdoor) {
        baseFloors.push({
          id: `floor-outdoor-${Date.now()}`,
          name: 'Garden Lawn & Patio',
          tablePrefix: 'P-',
          tables: ['P-01', 'P-02', 'P-03', 'P-04', 'P-05', 'P-06'],
          capacity: 24,
          description: 'Outdoor fresh air dining terrace',
          isActive: true
        });
      }
      if (includeVipCabana) {
        baseFloors.push({
          id: `floor-vip-${Date.now()}`,
          name: 'VIP AC Cabana & Banquet',
          tablePrefix: 'VIP-',
          tables: ['VIP-01', 'VIP-02', 'VIP-03', 'VIP-04'],
          capacity: 20,
          description: 'Private family celebration and dining lounge',
          isActive: true
        });
      }

      // Preload starter menu or standard fallback
      const starterPack = preloadStarterMenu 
        ? getStarterMenuPack(restaurantCategory, dietaryModel, currencySymbol)
        : null;

      const initialCategories = starterPack ? starterPack.categories : [
        {
          id: 'appetizers',
          name: 'Starters & Quick Bites',
          hindiName: 'स्वादिष्ट शुरुआत',
          description: 'Crisp hot appetizers freshly prepared to order',
          subcategories: ['Crispy Bites', 'Tandoori Delights', 'Platters']
        },
        {
          id: 'mains',
          name: 'Signature Main Courses',
          hindiName: 'विशेष मुख्य व्यंजन',
          description: 'Aromatic curries, rich dals, and artisanal breads',
          subcategories: ['Heritage Curries', 'Slow-cooked Dals', 'Artisanal Breads', 'Fragrant Rice']
        },
        {
          id: 'beverages-sweets',
          name: 'Beverages & Desserts',
          hindiName: 'पेय एवं मिष्ठान',
          description: 'Cool refreshing coolers, artisanal shakes, and traditional sweets',
          subcategories: ['Refreshing Coolers', 'Warm Brews', 'Sweet Treats']
        }
      ];

      const initialDishes = starterPack ? starterPack.dishes : [];

      const fullAddress = address.trim() 
        ? `${address.trim()}, ${city.trim()}, ${state.trim()} ${pinCode.trim() ? `- ${pinCode.trim()}` : ''}`
        : `${city.trim()}, ${state.trim()}`;

      const capacitySpec = calculateRestaurantCapacitySpec(concurrentUsersLimit, selectedPlan, billingCycle);
      const computedPlanAmount = capacitySpec.totalSaaSPriceInr;

      const finalPass = adminPassword.trim();
      const finalPin = staffPin.trim();
      const customRoles = DEFAULT_RESTAURANT_ROLES.map((role) =>
        role.id === 'role-owner' ? { ...role, passcode: finalPin } : role
      );

      // Build and provision new tenant object (id matches slug for scan resilience)
      const newTenant = createTenant({
        name: restaurantName.trim(),
        slug: slug.trim(),
        ...(customDomain.trim() ? { customDomain: customDomain.trim() } : {}),
        tagline: tagline.trim(),
        ownerName: ownerName.trim(),
        ownerEmail: ownerEmail.trim(),
        phone: phone.trim(),
        whatsappNumber: whatsappNumber.trim() || phone.trim(),
        plan: selectedPlan,
        billingCycle: billingCycle,
        tableCount: tableCount,
        status: 'active',
        approvalStatus: 'pending_review',
        paymentStatus: 'trial',
        trialEndsAt: calculateTrialEndsAt(14),
        planAmount: computedPlanAmount,
        capacityProfileId: capacitySpec.profileId,
        concurrentUsersLimit: capacitySpec.concurrentUsers,
        allocatedRpmQuota: capacitySpec.tokenBucketRpmLimit,
        capacityAddonAmount: capacitySpec.capacityAddonInr,
        ownerUid: verifiedOwnerData?.ownerUid || user?.uid || '',
        verificationMethod: verifiedOwnerData?.verificationMethod || 'email',
        isOwnerVerified: true,
        ownerVerifiedAt: verifiedOwnerData?.verifiedAt || new Date().toISOString(),
        orderWorkflow: orderWorkflow,
        featureOverrides: {
          ...(dietaryModel !== 'pure-sattvic' && restaurantCategory !== 'Pure Veg / Sattvic' && restaurantCategory !== 'Thali Restaurant'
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
        floors: baseFloors,
        customRoles,
        categories: initialCategories,
        dishes: initialDishes,
        gstin: gstin.trim(),
        fssaiNumber: fssaiNumber.trim(),
        operatingHours: operatingHours.trim(),
        address: fullAddress,
        websiteConfig: buildTenantWebsiteConfig({
          name: restaurantName.trim(),
          effectiveTagline: tagline.trim() || 'Fresh Artisanal Kitchen · Crafted Daily',
          fullAddress,
          hours: operatingHours.trim(),
          fssai: fssaiNumber.trim(),
          resolvedOwnerName: ownerName.trim(),
        }),
      });

      setOwnerGeneratedPassword(finalPass);
      setOwnerGeneratedPin(finalPin);

      // Register owner credentials in backend API (non-fatal if offline)
      let backendRegToken: string | null = null;
      try {
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: newTenant.ownerEmail,
            password: finalPass,
            name: newTenant.ownerName,
            role: 'owner',
            phone: newTenant.phone,
            tenantId: newTenant.id
          })
        });
        if (regRes.ok) {
          const regData = await regRes.json().catch(() => null);
          if (regData?.token) {
            backendRegToken = regData.token;
          }
        }
      } catch (e) {
        console.warn('Backend owner registration error:', e);
      }

      // Create owner test credential for testing panel
      createCustomTestCredential({
        title: `${newTenant.name} Owner Account`,
        name: newTenant.ownerName,
        role: 'owner',
        email: newTenant.ownerEmail,
        password: finalPass,
        pin: finalPin,
        tenantId: newTenant.id,
        authType: newTenant.ownerEmail.includes('gmail') ? 'both' : 'without_gmail',
        description: `Owner credentials for ${newTenant.name}.`
      });

      // Clear previous user/demo storage cleanly before activating new owner session
      clearAllAuthAndSessionStorage();
      if (backendRegToken) {
        setStoredSessionToken(backendRegToken);
      }

      // Auto-authenticate owner so dashboard opens seamlessly
      localStorage.setItem('sri_harivansh_user', JSON.stringify({
        role: 'owner',
        email: newTenant.ownerEmail,
        name: newTenant.ownerName,
        tenantId: newTenant.id
      }));

      localStorage.setItem('shk_active_staff_session', JSON.stringify({
        id: `staff-owner-${newTenant.id}`,
        memberId: 'OWN-101',
        name: newTenant.ownerName,
        role: 'owner',
        email: newTenant.ownerEmail,
        phone: newTenant.phone,
        tenantId: newTenant.id,
        authenticatedVia: 'password',
        authenticatedAt: new Date().toISOString(),
        loggedInAt: new Date().toISOString()
      }));
      notifyTenantSwitched(newTenant.id);

      // Generate Table 01 QR code data URL for preview and download
      const targetUrl = buildQrTargetUrl({
        route: 'welcome',
        tenant: newTenant.slug,
        customDomain: newTenant.customDomain,
        subdomain: newTenant.subdomain,
        tableNumber: '01',
        source: 'registration_launch'
      });

      const qrData = await generateQrDataUrl(targetUrl, {
        color: '#1E3D2F',
        bgColor: '#FFFFFF',
        width: 480,
        margin: 2
      });

      setQrPreviewUrl(qrData);
      setCreatedAccount(newTenant);
      setCurrentStep(6); // Show success screen
      window.scrollTo({ top: 0, behavior: 'smooth' });

      // Centralized Audit Log
      logAuditEvent({
        actionTitle: 'New Restaurant Registered on SaaS Platform',
        actionType: 'tenant_status_change',
        summary: `Restaurant "${newTenant.name}" registered by ${newTenant.ownerName} (${newTenant.ownerEmail}, verified via ${newTenant.verificationMethod?.toUpperCase() || 'GOOGLE'}) on ${newTenant.plan.toUpperCase()} tier (Payment Pending: ₹${computedPlanAmount}).`,
        targetEntity: `${newTenant.name} (${newTenant.slug})`,
        actorName: newTenant.ownerName,
        actorRole: 'owner',
        severity: 'info',
        tenantId: newTenant.id,
        tenantName: newTenant.name
      });

    } catch (err: any) {
      console.error('Registration failed:', err);
      setValidationError('Failed to complete restaurant registration. Please verify all inputs and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEnterDashboard = () => {
    if (createdAccount) {
      switchTenant(createdAccount.id);
      navigate(`/owner?tenant=${createdAccount.slug}`);
    }
  };

  const handleCopyCustomerUrl = () => {
    if (!createdAccount) return;
    const url = buildQrTargetUrl({
      route: 'welcome',
      tenant: createdAccount.slug,
      customDomain: createdAccount.customDomain,
      subdomain: createdAccount.subdomain,
      tableNumber: '01',
      source: 'owner_share'
    });
    navigator.clipboard.writeText(url);
    setCopiedCustomerLink(true);
    setTimeout(() => setCopiedCustomerLink(false), 2000);
  };

  const handleCopyAdminUrl = () => {
    if (!createdAccount) return;
    const adminUrl = resolveTenantRouteUrl('/owner', createdAccount, {
      tenant: createdAccount.slug
    });
    navigator.clipboard.writeText(adminUrl);
    setCopiedAdminLink(true);
    setTimeout(() => setCopiedAdminLink(false), 2000);
  };

  const handleDownloadQrCode = () => {
    if (!qrPreviewUrl || !createdAccount) return;
    const link = document.createElement('a');
    link.href = qrPreviewUrl;
    link.download = `${createdAccount.slug}-table-01-standee.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const wizardSteps = [
    { step: 1, title: 'Owner Verify' },
    { step: 2, title: 'Brand Identity' },
    { step: 3, title: 'Owner & Contact' },
    { step: 4, title: 'Tables & Layout' },
    { step: 5, title: 'Plan & Launch' },
  ];

  return (
    <div className="min-h-screen bg-parchment text-charcoal selection:bg-saffron/20 selection:text-forest-dark pb-16">
      {/* Top Hospitality Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gold/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 text-xs font-dm font-semibold text-charcoal/70 hover:text-forest-dark transition-colors cursor-pointer shrink-0"
              title="Return to Foodie Bite home"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Back to Home</span>
            </button>

            <div className="h-5 w-px bg-gold/30 shrink-0" />

            <Link to="/" className="flex items-center shrink-0">
              <FoodieBiteLogo size="sm" showTagline={false} />
            </Link>

            <span className="hidden md:inline-block text-[11px] font-dm font-semibold uppercase tracking-[0.14em] text-muted truncate">
              Hospitality Onboarding
            </span>
          </div>

          <nav className="flex items-center gap-2 sm:gap-5 shrink-0">
            <Link
              to="/menu"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-dm font-semibold text-charcoal/75 hover:text-forest-dark transition-colors"
            >
              <Utensils className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Diner Demo</span>
            </Link>

            <Link
              to="/product"
              className="hidden sm:inline-flex text-xs font-dm font-semibold text-charcoal/75 hover:text-forest-dark transition-colors"
            >
              <span>Platform & Pricing</span>
            </Link>

            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-colors shadow-xs"
            >
              <span>Owner Sign In</span>
              <ArrowRight className="w-3.5 h-3.5 text-saffron" />
            </Link>
          </nav>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10 space-y-8">
        {/* Editorial Header + Mode Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-gold/25 pb-7">
          <div className="space-y-2.5 max-w-2xl">
            <span className="text-[11px] font-dm font-bold uppercase tracking-[0.2em] text-saffron-dark block">
              Foodie Bite Partner Portal
            </span>
            <h1 className="font-yatra text-3xl sm:text-4xl lg:text-5xl text-forest-dark tracking-tight leading-[1.08] [text-wrap:balance]">
              Launch Your Restaurant’s Digital Menu
            </h1>
            <p className="font-cormorant italic text-lg sm:text-xl text-charcoal/75 leading-snug">
              Instant QR standees · Zero app downloads · Live Kitchen KDS · 14-day Trial Tier
            </p>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="inline-flex p-1 bg-white rounded-xl border border-gold/30 shadow-2xs self-start lg:self-end shrink-0">
            <button
              type="button"
              onClick={() => setActiveTabMode('register')}
              className={`py-2 px-4 rounded-lg text-xs font-dm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTabMode === 'register'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/70 hover:text-forest-dark'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>New Registration</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabMode('login')}
              className={`py-2 px-4 rounded-lg text-xs font-dm font-bold flex items-center gap-2 transition-all cursor-pointer ${
                activeTabMode === 'login'
                  ? 'bg-forest text-white shadow-2xs'
                  : 'text-charcoal/70 hover:text-forest-dark'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Existing Owner Sign In</span>
            </button>
          </div>
        </div>

        {/* Existing Owner Login View */}
        {activeTabMode === 'login' && (
          <div className="p-8 sm:p-12 bg-white border border-gold/30 rounded-3xl shadow-sm max-w-2xl mx-auto space-y-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-forest/10 border border-forest/20 text-forest flex items-center justify-center mx-auto">
              <Store className="w-7 h-7" />
            </div>
            <div className="space-y-2.5">
              <span className="text-[11px] font-dm font-bold text-saffron-dark uppercase tracking-[0.2em] block">
                Restaurant Owner Dashboard
              </span>
              <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark [text-wrap:balance]">
                Already Created Your Restaurant Website?
              </h2>
              <p className="font-dm text-sm text-charcoal/75 max-w-lg mx-auto leading-relaxed">
                You do <strong className="text-forest-dark">not</strong> need to register again. Sign in directly to your Owner Dashboard to manage dishes, Kitchen KDS screens, and table QR standees.
              </p>
            </div>
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                to="/admin"
                className="w-full sm:w-auto px-7 py-3.5 bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs sm:text-sm rounded-xl shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <span>Sign In to Owner Dashboard</span>
                <ArrowRight className="w-4 h-4 text-saffron" />
              </Link>
              <button
                type="button"
                onClick={() => setActiveTabMode('register')}
                className="text-xs font-dm font-semibold text-charcoal/65 hover:text-forest-dark underline underline-offset-4 cursor-pointer"
              >
                Need to register a new outlet?
              </button>
            </div>
          </div>
        )}

        {/* Active Registration View */}
        {activeTabMode === 'register' && (
          <>
            {/* Calm Inline Utility Bar: Existing Owner Link + 1-Click Fast Launch */}
            {currentStep <= 5 && (
              <div className="p-4 sm:p-5 bg-white rounded-2xl border border-gold/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-xs font-dm text-charcoal/75">
                  <div className="flex items-center gap-2 text-forest-dark font-bold">
                    <Zap className="w-4 h-4 text-saffron shrink-0" />
                    <span>Instant Website Builder</span>
                  </div>
                  <span className="hidden sm:inline text-gold/60">|</span>
                  <span>
                    Skip the 5-step wizard to provision a starter menu & 16 table QRs immediately, or{' '}
                    <Link to="/admin" className="text-forest font-bold underline underline-offset-2 hover:text-saffron-dark">
                      sign in as existing owner
                    </Link>
                    .
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleQuickLaunch}
                  disabled={isSubmitting}
                  className="px-5 py-2.5 bg-saffron hover:bg-saffron-dark text-white font-dm text-xs font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] shrink-0 disabled:opacity-50"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Generating Restaurant Website...' : 'Instant 1-Click Launch'}</span>
                </button>
              </div>
            )}

            {/* Clean Hairline 5-Step Progress Indicator */}
            {currentStep <= 5 && (
              <nav aria-label="Registration steps" className="bg-white px-4 py-4 sm:px-6 rounded-2xl border border-gold/25">
                <ol className="grid grid-cols-5 gap-2 sm:gap-4">
                  {wizardSteps.map((s) => {
                    const isCompleted = currentStep > s.step;
                    const isCurrent = currentStep === s.step;

                    return (
                      <li key={s.step} className="flex flex-col gap-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center font-dm text-[11px] font-bold tabular-nums shrink-0 transition-colors ${
                              isCompleted
                                ? 'bg-forest text-white'
                                : isCurrent
                                ? 'bg-saffron text-white'
                                : 'bg-parchment text-charcoal/50 border border-gold/30'
                            }`}
                          >
                            {isCompleted ? <Check className="w-3.5 h-3.5" /> : `0${s.step}`}
                          </span>
                          <span
                            className={`hidden sm:block text-xs font-dm truncate ${
                              isCurrent
                                ? 'font-bold text-forest-dark'
                                : isCompleted
                                ? 'font-semibold text-forest'
                                : 'font-medium text-charcoal/50'
                            }`}
                          >
                            {s.title}
                          </span>
                        </div>
                        <div
                          className={`h-0.5 w-full rounded-full transition-colors ${
                            isCompleted
                              ? 'bg-forest'
                              : isCurrent
                              ? 'bg-saffron'
                              : 'bg-gold/20'
                          }`}
                        />
                        <span
                          className={`sm:hidden text-[10px] font-dm truncate ${
                            isCurrent ? 'font-bold text-forest-dark' : 'text-charcoal/50'
                          }`}
                        >
                          {s.title}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </nav>
            )}

            {/* Validation Error Banner */}
            {validationError && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 text-xs font-dm flex items-center gap-2.5">
                <Info className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="font-semibold">{validationError}</span>
              </div>
            )}

            {/* MAIN BODY: Steps 1-5 with Desktop Side Live Phone Preview */}
            {currentStep <= 5 ? (
              <div className="lg:grid lg:grid-cols-12 lg:gap-8 items-start">
                {/* Left 7/8 Columns: Active Form Step */}
                <div className="lg:col-span-7 xl:col-span-8 space-y-6">
                  {currentStep === 1 && (
                    <StepOwnerVerification
                      verifiedData={verifiedOwnerData}
                      onVerificationSuccess={handleVerificationSuccess}
                      onNext={handleNextStep}
                    />
                  )}

                  {currentStep === 2 && (
                    <StepIdentity
                      restaurantName={restaurantName}
                      slug={slug}
                      isSlugTaken={isSlugTaken}
                      customDomain={customDomain}
                      tagline={tagline}
                      restaurantCategory={restaurantCategory}
                      dietaryModel={dietaryModel}
                      cuisineSpecialties={cuisineSpecialties}
                      logoUrl={logoUrl}
                      bannerUrl={bannerUrl}
                      onNameChange={handleNameChange}
                      onSlugChange={handleSlugChange}
                      onCustomDomainChange={setCustomDomain}
                      onTaglineChange={setTagline}
                      onCategoryChange={setRestaurantCategory}
                      onDietaryModelChange={setDietaryModel}
                      onCuisineToggle={handleCuisineToggle}
                      onLogoUrlChange={setLogoUrl}
                      onBannerUrlChange={setBannerUrl}
                      onPrev={handlePrevStep}
                      onNext={handleNextStep}
                    />
                  )}

                  {currentStep === 3 && (
                    <StepOwnership
                      ownerName={ownerName}
                      ownerEmail={ownerEmail}
                      adminPassword={adminPassword}
                      staffPin={staffPin}
                      phone={phone}
                      whatsappNumber={whatsappNumber}
                      city={city}
                      state={state}
                      pinCode={pinCode}
                      address={address}
                      operatingHours={operatingHours}
                      fssaiNumber={fssaiNumber}
                      gstin={gstin}
                      onOwnerNameChange={setOwnerName}
                      onOwnerEmailChange={setOwnerEmail}
                      onAdminPasswordChange={setAdminPassword}
                      onStaffPinChange={setStaffPin}
                      onPhoneChange={setPhone}
                      onWhatsappNumberChange={setWhatsappNumber}
                      onCityChange={setCity}
                      onStateChange={setState}
                      onPinCodeChange={setPinCode}
                      onAddressChange={setAddress}
                      onOperatingHoursChange={setOperatingHours}
                      onFssaiNumberChange={setFssaiNumber}
                      onGstinChange={setGstin}
                      onPrev={handlePrevStep}
                      onNext={handleNextStep}
                    />
                  )}

                  {currentStep === 4 && (
                    <StepFloorsAndTables
                      tableCount={tableCount}
                      concurrentUsersLimit={concurrentUsersLimit}
                      includeRooftop={includeRooftop}
                      includeOutdoor={includeOutdoor}
                      includeVipCabana={includeVipCabana}
                      currencySymbol={currencySymbol}
                      orderWorkflow={orderWorkflow}
                      preloadStarterMenu={preloadStarterMenu}
                      onTableCountChange={setTableCount}
                      onConcurrentUsersLimitChange={setConcurrentUsersLimit}
                      onIncludeRooftopChange={setIncludeRooftop}
                      onIncludeOutdoorChange={setIncludeOutdoor}
                      onIncludeVipCabanaChange={setIncludeVipCabana}
                      onCurrencySymbolChange={setCurrencySymbol}
                      onOrderWorkflowChange={setOrderWorkflow}
                      onPreloadStarterMenuChange={setPreloadStarterMenu}
                      onPrev={handlePrevStep}
                      onNext={handleNextStep}
                    />
                  )}

                  {currentStep === 5 && (
                    <StepPlanSelection
                      selectedPlan={selectedPlan}
                      billingCycle={billingCycle}
                      restaurantName={restaurantName}
                      slug={slug}
                      ownerName={ownerName}
                      tableCount={tableCount}
                      concurrentUsersLimit={concurrentUsersLimit}
                      currencySymbol={currencySymbol}
                      isSubmitting={isSubmitting}
                      onSelectPlan={(plan) => {
                        setSelectedPlan(plan);
                        setConcurrentUsersLimit(DEFAULT_PLAN_CONFIGS[plan].concurrentUsersIncluded);
                      }}
                      onSelectBillingCycle={setBillingCycle}
                      onConcurrentUsersLimitChange={setConcurrentUsersLimit}
                      onCurrencySymbolChange={setCurrencySymbol}
                      onPrev={handlePrevStep}
                      onSubmit={handleCompleteRegistration}
                    />
                  )}
                </div>

                {/* Right 5/4 Columns: Real-Time Live Phone Mockup Preview */}
                <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
                  <RegistrationLiveMockup
                    restaurantName={restaurantName}
                    slug={slug}
                    tagline={tagline}
                    restaurantCategory={restaurantCategory}
                    dietaryModel={dietaryModel}
                    cuisineSpecialties={cuisineSpecialties}
                    logoUrl={logoUrl}
                    bannerUrl={bannerUrl}
                    currencySymbol={currencySymbol}
                    tableCount={tableCount}
                  />
                </div>
              </div>
            ) : (
              createdAccount && (
                <StepSuccess
                  createdAccount={createdAccount}
                  qrPreviewUrl={qrPreviewUrl}
                  copiedAdminLink={copiedAdminLink}
                  copiedCustomerLink={copiedCustomerLink}
                  ownerPassword={ownerGeneratedPassword}
                  staffPin={ownerGeneratedPin}
                  onCopyAdminUrl={handleCopyAdminUrl}
                  onCopyCustomerUrl={handleCopyCustomerUrl}
                  onEnterDashboard={handleEnterDashboard}
                  onDownloadQrCode={handleDownloadQrCode}
                />
              )
            )}
          </>
        )}
      </div>
    </div>
  );
};

