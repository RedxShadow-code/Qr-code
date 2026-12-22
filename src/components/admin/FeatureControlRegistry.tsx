import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sliders, 
  ToggleLeft, 
  ToggleRight, 
  Building2, 
  Sparkles, 
  QrCode, 
  BookOpen, 
  Box, 
  Clock, 
  Globe, 
  ShoppingBag, 
  Palette, 
  ShieldCheck, 
  Eye, 
  EyeOff, 
  Save, 
  RotateCcw, 
  Check, 
  Copy, 
  Search, 
  Filter, 
  CheckCircle2, 
  Info, 
  ExternalLink,
  Layers,
  Flame,
  LayoutGrid
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { TenantFeatureEntitlements, WebsiteConfig, defaultFeatureEntitlements } from '../../data/websiteConfigDefaults';

interface ClientModuleToggle {
  key: string;
  name: string;
  category: 'Core Commerce' | 'Interactive Features' | 'Storefront Marketing' | 'Navigation & Localization';
  description: string;
  clientImpact: string;
  entitlementKey?: keyof TenantFeatureEntitlements;
  configKey?: keyof WebsiteConfig;
  badge: string;
  icon: string;
}

const REGISTRY_MODULES: ClientModuleToggle[] = [
  // 1. Core Commerce
  {
    key: 'cartOrdering',
    name: 'Digital Shopping Cart & Direct WhatsApp Order',
    category: 'Core Commerce',
    description: 'Floating cart drawer, item count badge, spice modifiers, and WhatsApp checkout generation.',
    clientImpact: 'If OFF, guests can browse the digital menu in view-only catalogue mode without checkout buttons.',
    entitlementKey: 'cartOrdering',
    configKey: 'showCartButton',
    badge: 'Commerce Core',
    icon: '🛒'
  },
  {
    key: 'qrScanner',
    name: 'Table QR Scanner Camera & Active Table Lock',
    category: 'Core Commerce',
    description: 'Header QR camera scanner button and table seating session detection.',
    clientImpact: 'If OFF, the scan camera button is hidden from the public header, and orders default to general takeaway.',
    entitlementKey: 'qrScanner',
    configKey: 'showQRScanner',
    badge: 'Dine-In Session',
    icon: '📱'
  },
  {
    key: 'liveOrderTracker',
    name: 'Real-Time WhatsApp Live Order Tracker',
    category: 'Core Commerce',
    description: 'Live order lifecycle stepper (Received → Preparing → Dispatched → Completed).',
    clientImpact: 'If OFF, guests only receive standard WhatsApp receipts without live progress status updates.',
    entitlementKey: 'liveOrderTracker',
    configKey: 'showOrderTracker',
    badge: 'Live Operations',
    icon: '⚡'
  },
  {
    key: 'printDailyThaliSheet',
    name: 'Print Daily Thali Paper Menu Sheet',
    category: 'Core Commerce',
    description: 'Instant print layout generator for physical table paper menus, including date, today\'s special thalis, and kitchen signature stamps.',
    clientImpact: 'If OFF, the "Print Daily Thali Sheet" button is hidden from public menu and catalog.',
    entitlementKey: 'printDailyThaliSheet',
    badge: 'Print Operations',
    icon: '🖨️'
  },

  // 2. Interactive Features
  {
    key: 'ayurvedicRecommender',
    name: 'Ayurvedic Energy Harmonizer & Dosha Quiz',
    category: 'Interactive Features',
    description: 'Interactive Prakriti assessment quiz, Dosha balancing recommendations, and wellness filters.',
    clientImpact: 'If OFF, the interactive quiz section is completely removed from the homepage and menu filtering.',
    entitlementKey: 'ayurvedicRecommender',
    configKey: 'showAyurvedicRecommender',
    badge: 'AI & Wellness',
    icon: '🌿'
  },
  {
    key: 'officeBoxService',
    name: 'Corporate Office Box & Custom Meal Builder',
    category: 'Interactive Features',
    description: 'Interactive meal builder for grains, dals, subzis, and daily subscription thalis.',
    clientImpact: 'If OFF, the custom office box builder is hidden from both homepage and navigation.',
    entitlementKey: 'officeBoxService',
    configKey: 'showOfficeBoxTeaser',
    badge: 'B2B Subscriptions',
    icon: '🍱'
  },

  // 3. Storefront Marketing
  {
    key: 'ayurvedaWisdomBanner',
    name: 'Vedic Culinary Wisdom & Philosophy Banner',
    category: 'Storefront Marketing',
    description: 'Sacred heritage narrative banner showcasing Prana, Ahimsa, and Ojas culinary pillars.',
    clientImpact: 'If OFF, the homepage storytelling banner is suppressed for a faster, minimalist menu layout.',
    entitlementKey: 'ayurvedaWisdomBanner',
    configKey: 'showAyurvedaWisdomBanner',
    badge: 'Brand Story',
    icon: '📜'
  },
  {
    key: 'showGatewaySearch',
    name: 'Storefront Gateway Search Bar',
    category: 'Storefront Marketing',
    description: 'Instant search bar on the restaurant homepage allowing guests to look up dishes directly.',
    clientImpact: 'If OFF, homepage search is hidden and guests browse via visual gateway cards.',
    configKey: 'showGatewaySearch',
    badge: 'Search UX',
    icon: '🔍'
  },
  {
    key: 'showReassuranceBadges',
    name: 'Trust Badges (FSSAI, 100% Pure Veg, Bronze Katori)',
    category: 'Storefront Marketing',
    description: 'Horizontal trust & reassurance icon pills on the homepage hero.',
    clientImpact: 'If OFF, the hero section displays only the title and photo carousel without trust badges.',
    configKey: 'showReassuranceBadges',
    badge: 'Trust & Hygiene',
    icon: '🛡️'
  },
  {
    key: 'showFeaturedSpecialties',
    name: 'Featured Chef Specialties Carousel',
    category: 'Storefront Marketing',
    description: 'Dynamic carousel of signature dishes highlighted on the homepage.',
    clientImpact: 'If OFF, the signature dishes slider is hidden.',
    configKey: 'showFeaturedSpecialties',
    badge: 'Merchandising',
    icon: '⭐'
  },

  // 4. Navigation & Localization
  {
    key: 'languageToggle',
    name: 'Multilingual Language Switcher (English / Devanagari)',
    category: 'Navigation & Localization',
    description: 'Navbar language toggle allowing guests to switch between English and regional names.',
    clientImpact: 'If OFF, language toggle is hidden and menu displays standard English dish names.',
    entitlementKey: 'languageToggle',
    configKey: 'showLanguageToggle',
    badge: 'Localization',
    icon: '🌐'
  },
  {
    key: 'customBrandingTheme',
    name: 'Custom Typography Pairing & Theme Palette Engine',
    category: 'Navigation & Localization',
    description: 'Custom font pairing selection, primary/secondary colors, and background texture.',
    clientImpact: 'If OFF, the portal strictly inherits the default platform aesthetic.',
    entitlementKey: 'customBrandingTheme',
    badge: 'White-Label',
    icon: '🎨'
  }
];

export const FeatureControlRegistry: React.FC = () => {
  const { 
    tenants, 
    activeTenant, 
    switchTenant, 
    websiteConfig, 
    updateWebsiteConfig,
    updateTenantFeatureEntitlements 
  } = useMenu();

  const [selectedTenantId, setSelectedTenantId] = useState<string>(activeTenant?.id || tenants[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [copiedConfig, setCopiedConfig] = useState<boolean>(false);

  const currentTenant = tenants.find(t => t.id === selectedTenantId) || activeTenant || tenants[0];
  const entitlements: TenantFeatureEntitlements = {
    ...defaultFeatureEntitlements,
    ...(currentTenant?.featureEntitlements || {}),
  };

  // Helper to determine if a module is currently active
  const isModuleActive = (item: ClientModuleToggle): boolean => {
    if (item.entitlementKey) {
      if (entitlements[item.entitlementKey] === false) return false;
    }
    if (item.configKey && websiteConfig[item.configKey] !== undefined) {
      return Boolean(websiteConfig[item.configKey]);
    }
    return true;
  };

  // Toggle a single module
  const handleToggle = (item: ClientModuleToggle) => {
    const currentVal = isModuleActive(item);
    const newVal = !currentVal;

    // 1. Update Entitlements if applicable
    if (item.entitlementKey) {
      const updatedEntitlements: TenantFeatureEntitlements = {
        ...entitlements,
        [item.entitlementKey]: newVal
      };
      updateTenantFeatureEntitlements(currentTenant.id, updatedEntitlements);
    }

    // 2. Update Website Config if applicable
    if (item.configKey) {
      updateWebsiteConfig({
        [item.configKey]: newVal
      });
    }

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  // Apply Quick Preset Profiles
  const applyPreset = (presetType: 'all-on' | 'minimal' | 'ordering-only' | 'corporate-focus') => {
    let newEntitlements: TenantFeatureEntitlements = { ...entitlements };
    let newConfig: Partial<WebsiteConfig> = {};

    if (presetType === 'all-on') {
      newEntitlements = {
        ...defaultFeatureEntitlements,
        qrScanner: true,
        ayurvedicRecommender: true,
        ayurvedaWisdomBanner: true,
        officeBoxService: true,
        liveOrderTracker: true,
        languageToggle: true,
        cartOrdering: true,
        customBrandingTheme: true,
        printDailyThaliSheet: true
      };
      newConfig = {
        showAyurvedicRecommender: true,
        showAyurvedaWisdomBanner: true,
        showOfficeBoxTeaser: true,
        showGatewaySearch: true,
        showReassuranceBadges: true,
        showFeaturedSpecialties: true,
        showOrderTracker: true,
        showQRScanner: true,
        showCartButton: true,
        showLanguageToggle: true
      };
    } else if (presetType === 'minimal') {
      // Clean fast menu without heavy storytelling
      newEntitlements = {
        ...defaultFeatureEntitlements,
        qrScanner: true,
        ayurvedicRecommender: false,
        ayurvedaWisdomBanner: false,
        officeBoxService: false,
        liveOrderTracker: true,
        languageToggle: true,
        cartOrdering: true,
        customBrandingTheme: true,
        printDailyThaliSheet: false,
        regionalMap: false,
        revenueAnalytics: false
      };
      newConfig = {
        showAyurvedicRecommender: false,
        showAyurvedaWisdomBanner: false,
        showOfficeBoxTeaser: false,
        showGatewaySearch: true,
        showReassuranceBadges: false,
        showFeaturedSpecialties: true,
        showOrderTracker: true,
        showQRScanner: true,
        showCartButton: true,
        showLanguageToggle: true
      };
    } else if (presetType === 'ordering-only') {
      // Pure ordering catalogue
      newEntitlements = {
        ...defaultFeatureEntitlements,
        qrScanner: true,
        ayurvedicRecommender: false,
        ayurvedaWisdomBanner: false,
        officeBoxService: false,
        liveOrderTracker: true,
        languageToggle: false,
        cartOrdering: true,
        customBrandingTheme: false,
        printDailyThaliSheet: false,
        regionalMap: false,
        revenueAnalytics: false
      };
      newConfig = {
        showAyurvedicRecommender: false,
        showAyurvedaWisdomBanner: false,
        showOfficeBoxTeaser: false,
        showGatewaySearch: true,
        showReassuranceBadges: false,
        showFeaturedSpecialties: false,
        showOrderTracker: true,
        showQRScanner: true,
        showCartButton: true,
        showLanguageToggle: false
      };
    } else if (presetType === 'corporate-focus') {
      // Highlight office thali builder & subscriptions
      newEntitlements = {
        ...defaultFeatureEntitlements,
        qrScanner: true,
        ayurvedicRecommender: false,
        ayurvedaWisdomBanner: false,
        officeBoxService: true,
        liveOrderTracker: true,
        languageToggle: true,
        cartOrdering: true,
        customBrandingTheme: true,
        printDailyThaliSheet: false
      };
      newConfig = {
        showAyurvedicRecommender: false,
        showAyurvedaWisdomBanner: false,
        showOfficeBoxTeaser: true,
        showGatewaySearch: true,
        showReassuranceBadges: true,
        showFeaturedSpecialties: true,
        showOrderTracker: true,
        showQRScanner: true,
        showCartButton: true,
        showLanguageToggle: true
      };
    }

    updateTenantFeatureEntitlements(currentTenant.id, newEntitlements);
    updateWebsiteConfig(newConfig);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleCopyJSON = () => {
    const payload = {
      tenantId: currentTenant.id,
      tenantName: currentTenant.name,
      slug: currentTenant.slug,
      featureEntitlements: entitlements,
      websiteConfigToggles: {
        showAyurvedicRecommender: websiteConfig.showAyurvedicRecommender,
        showAyurvedaWisdomBanner: websiteConfig.showAyurvedaWisdomBanner,
        showOfficeBoxTeaser: websiteConfig.showOfficeBoxTeaser,
        showGatewaySearch: websiteConfig.showGatewaySearch,
        showReassuranceBadges: websiteConfig.showReassuranceBadges,
        showFeaturedSpecialties: websiteConfig.showFeaturedSpecialties,
        showOrderTracker: websiteConfig.showOrderTracker,
        showQRScanner: websiteConfig.showQRScanner,
        showCartButton: websiteConfig.showCartButton,
        showLanguageToggle: websiteConfig.showLanguageToggle
      }
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopiedConfig(true);
    setTimeout(() => setCopiedConfig(false), 2000);
  };

  // Filter modules
  const filteredModules = REGISTRY_MODULES.filter(m => {
    const matchesSearch = m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          m.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = selectedCategory === 'All' || m.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const categories = ['All', 'Core Commerce', 'Interactive Features', 'Storefront Marketing', 'Navigation & Localization'];

  return (
    <div className="bg-white rounded-3xl border border-gold/40 shadow-xs p-6 sm:p-8 space-y-7 select-none">
      
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gold/20 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-sky-500/10 border border-sky-500/30 text-sky-800 rounded-full text-xs font-dm font-bold">
            <Sliders className="w-3.5 h-3.5 text-sky-600" />
            <span>SUPER ADMIN // FEATURE CONTROL REGISTRY</span>
          </div>
          <h3 className="font-yatra text-2xl text-forest-dark flex items-center gap-2.5">
            <span>Granular Client-Facing UI & Feature Module Registry</span>
          </h3>
          <p className="text-xs text-charcoal/70 font-dm max-w-3xl">
            Toggle specific modules, UI components, and navigation entry points for individual restaurant portals in real-time.
          </p>
        </div>

        {/* Tenant Selector & Copy JSON */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-parchment-light border border-gold/40 rounded-2xl px-3 py-1.5 shadow-2xs">
            <Building2 className="w-4 h-4 text-forest shrink-0" />
            <select
              value={selectedTenantId}
              onChange={(e) => {
                setSelectedTenantId(e.target.value);
                switchTenant(e.target.value);
              }}
              className="bg-transparent text-xs font-dm font-bold text-charcoal focus:outline-hidden cursor-pointer"
            >
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} (/{t.slug})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleCopyJSON}
            className="px-3.5 py-2 bg-parchment-light hover:bg-gold/20 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
          >
            {copiedConfig ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-charcoal/70" />}
            <span>{copiedConfig ? 'Copied Registry JSON' : 'Export JSON'}</span>
          </button>
        </div>
      </div>

      {/* Preset Profiles Bar */}
      <div className="bg-parchment-light/80 p-4 rounded-2xl border border-gold/30 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-dm font-bold text-forest-dark">
            <Sparkles className="w-4 h-4 text-saffron" />
            <span>One-Click Architectural Presets for <strong>{currentTenant.name}</strong>:</span>
          </div>
          {saveSuccess && (
            <motion.span 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-xs font-dm font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settings Saved & Applied Live</span>
            </motion.span>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => applyPreset('all-on')}
            className="p-2.5 bg-white hover:bg-emerald-50 border border-gold/30 hover:border-emerald-400 rounded-xl text-left transition-all cursor-pointer shadow-2xs group"
          >
            <div className="text-xs font-dm font-bold text-forest-dark group-hover:text-emerald-800">🌟 Full SaaS Showcase</div>
            <div className="text-[10px] font-dm text-charcoal/60">Enable all 11 modules & AI tools</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('minimal')}
            className="p-2.5 bg-white hover:bg-amber-50 border border-gold/30 hover:border-amber-400 rounded-xl text-left transition-all cursor-pointer shadow-2xs group"
          >
            <div className="text-xs font-dm font-bold text-forest-dark group-hover:text-amber-800">⚡ Minimal Pure Menu</div>
            <div className="text-[10px] font-dm text-charcoal/60">Zero-distraction digital catalog</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('ordering-only')}
            className="p-2.5 bg-white hover:bg-rose-50 border border-gold/30 hover:border-rose-400 rounded-xl text-left transition-all cursor-pointer shadow-2xs group"
          >
            <div className="text-xs font-dm font-bold text-forest-dark group-hover:text-rose-800">🛒 High-Speed QR Order</div>
            <div className="text-[10px] font-dm text-charcoal/60">Cart, KDS and table QR only</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('corporate-focus')}
            className="p-2.5 bg-white hover:bg-blue-50 border border-gold/30 hover:border-blue-400 rounded-xl text-left transition-all cursor-pointer shadow-2xs group"
          >
            <div className="text-xs font-dm font-bold text-forest-dark group-hover:text-blue-800">🍱 Corporate B2B Focus</div>
            <div className="text-[10px] font-dm text-charcoal/60">Highlight Office Box Thalis</div>
          </button>
        </div>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-forest text-white shadow-xs'
                  : 'bg-parchment-light border border-gold/30 text-charcoal/70 hover:text-charcoal'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-charcoal/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search registry modules..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-saffron"
          />
        </div>
      </div>

      {/* Granular Module Switch Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredModules.map((item) => {
          const active = isModuleActive(item);

          return (
            <motion.div
              key={item.key}
              layout
              className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                active 
                  ? 'bg-white border-gold/40 shadow-xs' 
                  : 'bg-slate-50/70 border-slate-200 opacity-75'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl p-1.5 bg-parchment-light rounded-xl border border-gold/20 shadow-2xs">
                      {item.icon}
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-yatra text-base text-forest-dark">
                          {item.name}
                        </h4>
                      </div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-gold/10 text-forest-dark border border-gold/20 text-[10px] font-dm font-bold mt-0.5">
                        {item.badge}
                      </span>
                    </div>
                  </div>

                  {/* Switch Toggle Button */}
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden shadow-xs ${
                      active ? 'bg-forest' : 'bg-slate-300'
                    }`}
                    title={active ? 'Click to disable for this tenant' : 'Click to enable for this tenant'}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        active ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <p className="text-xs font-dm text-charcoal/80 leading-relaxed">
                  {item.description}
                </p>

                <div className={`p-2.5 rounded-xl text-[11px] font-dm border ${
                  active 
                    ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' 
                    : 'bg-rose-50/60 border-rose-200 text-rose-900'
                }`}>
                  <div className="flex items-center gap-1.5 font-bold mb-0.5">
                    {active ? <Eye className="w-3.5 h-3.5 text-emerald-700" /> : <EyeOff className="w-3.5 h-3.5 text-rose-700" />}
                    <span>Client Portal Status: {active ? 'VISIBLE & INTERACTIVE' : 'SUPPRESSED & HIDDEN'}</span>
                  </div>
                  <span>{item.clientImpact}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gold/15 text-[10px] font-mono text-charcoal/60">
                <span>Key: <code className="text-forest-dark font-bold">{item.key}</code></span>
                <span>Category: {item.category}</span>
              </div>
            </motion.div>
          );
        })}
      </div>

    </div>
  );
};
