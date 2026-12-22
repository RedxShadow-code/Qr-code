import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Check, 
  ShieldCheck, 
  QrCode, 
  Sparkles, 
  BookOpen, 
  Box, 
  Clock, 
  Globe, 
  ShoppingBag, 
  Palette,
  Sliders,
  CheckCircle2,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  Info,
  Mail,
  Phone,
  UserCheck,
  Printer,
  Filter,
  MapPin,
  SlidersHorizontal,
  LayoutGrid,
  BarChart3
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';
import { TenantFeatureEntitlements, defaultFeatureEntitlements } from '../../data/websiteConfigDefaults';
import { ALL_FEATURE_KEYS } from '../../types/entitlements';
import { useMenu } from '../../context/MenuContext';

interface TenantModuleAllotmentModalProps {
  tenant: TenantAccount | null;
  onClose: () => void;
  onSave?: (updatedEntitlements: TenantFeatureEntitlements) => void;
}

interface ModuleOption {
  key: keyof TenantFeatureEntitlements;
  title: string;
  badge: string;
  category: string;
  icon: React.ReactNode;
  description: string;
  ownerControlHint: string;
  color: string;
  bgColor: string;
  borderColor: string;
}

const MODULE_OPTIONS: ModuleOption[] = [
  {
    key: 'qrScanner',
    title: 'Table QR Scanner & Dining Detection',
    badge: 'Dine-In Session',
    category: 'Table Experience',
    icon: <QrCode className="w-5 h-5" />,
    description: 'Header action button and table QR scanner camera overlay allowing guests to scan table stands and lock in active dining sessions.',
    ownerControlHint: 'Restaurant owner can customize button label, colors, table stand generation, and toggle visibility.',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  {
    key: 'ayurvedicRecommender',
    title: 'Ayurvedic Energy Harmonizer & Quiz',
    badge: 'Interactive AI Recommender',
    category: 'Wellness & Nutrition',
    icon: <Sparkles className="w-5 h-5" />,
    description: 'Interactive 3-question Prakriti assessment quiz, Dosha energy balance guides, and automated dish recommendations.',
    ownerControlHint: 'Restaurant owner has full control to change title, subtitle, descriptions, font family, text colors, background themes, and show/hide toggle.',
    color: 'text-amber-800',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  {
    key: 'ayurvedaWisdomBanner',
    title: 'Ayurvedic & Culinary Philosophy Banner',
    badge: 'Heritage Storytelling',
    category: 'Brand Experience',
    icon: <BookOpen className="w-5 h-5" />,
    description: 'Interactive luxury banner with multi-tab philosophy exploration (Prana, Ahimsa, Ojas) with sacred Vedic quotes.',
    ownerControlHint: 'Restaurant owner can edit tagline, heading, Sanskrit motto, pillar names, descriptions, font styles, colors, and background theme.',
    color: 'text-saffron-dark',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200'
  },
  {
    key: 'officeBoxService',
    title: 'Corporate Office Box Builder',
    badge: 'B2B Subscriptions',
    category: 'Revenue Modules',
    icon: <Box className="w-5 h-5" />,
    description: 'Customizable daily meal box builder allowing corporate teams to choose individual grains, dals, curries, sides, and desserts.',
    ownerControlHint: 'Restaurant owner can customize box items, pricing, teaser texts, and show/hide toggle.',
    color: 'text-saffron-dark',
    bgColor: 'bg-saffron-light/40',
    borderColor: 'border-saffron/30'
  },
  {
    key: 'liveOrderTracker',
    title: 'WhatsApp Live Order & Dispatch Tracker',
    badge: 'Live Operations',
    category: 'Order Management',
    icon: <Clock className="w-5 h-5" />,
    description: 'Real-time order stage visualizer (Received → Preparing → Dispatched → Delivered) with direct WhatsApp integration.',
    ownerControlHint: 'Restaurant owner can toggle tracking visibility and sync with kitchen dispatch status.',
    color: 'text-gold-dark',
    bgColor: 'bg-gold/10',
    borderColor: 'border-gold/40'
  },
  {
    key: 'languageToggle',
    title: 'Multilingual English & Devanagari Switcher',
    badge: 'Localization',
    category: 'Accessibility',
    icon: <Globe className="w-5 h-5" />,
    description: 'Bilingual header switcher allowing guests to toggle between English and authentic regional scripts.',
    ownerControlHint: 'Restaurant owner can input custom Hindi/regional names for all categories and dishes.',
    color: 'text-warm-800',
    bgColor: 'bg-parchment-light',
    borderColor: 'border-gold/30'
  },
  {
    key: 'cartOrdering',
    title: 'Digital Cart & WhatsApp Ordering',
    badge: 'Ordering Core',
    category: 'Commerce',
    icon: <ShoppingBag className="w-5 h-5" />,
    description: 'Persistent digital shopping cart with portion sizing, spice-level modifiers, and structured WhatsApp message generator.',
    ownerControlHint: 'Restaurant owner can configure WhatsApp contact number, spice modifier choices, and currency.',
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200'
  },
  {
    key: 'customBrandingTheme',
    title: 'Custom Brand Typography & Theme Engine',
    badge: 'White-Label Branding',
    category: 'Visual Identity',
    icon: <Palette className="w-5 h-5" />,
    description: 'Custom font pairing selection, primary/secondary hex color engines, custom textures, and background options.',
    ownerControlHint: 'Restaurant owner can change theme palette, font pairing, and custom color accents.',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200'
  },
  {
    key: 'printDailyThaliSheet',
    title: 'Physical Daily Thali Menu Print Engine',
    badge: 'Print Operations',
    category: 'Kitchen & Dining Operations',
    icon: <Printer className="w-5 h-5" />,
    description: 'Instant print layout generation for daily physical restaurant table paper menus, including date, today\'s special thalis, and kitchen signature stamps.',
    ownerControlHint: 'When enabled by Super Admin, restaurant owners and kitchen staff can generate and print formatted daily menus.',
    color: 'text-amber-800',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  {
    key: 'dietaryFilters',
    title: 'Visual Dietary Label Filters',
    badge: 'Diner Experience',
    category: 'Menu Discovery',
    icon: <Filter className="w-5 h-5" />,
    description: 'Interactive Sattvic, Vegan, Jain, and Gluten-Free label toggles with live item counts.',
    ownerControlHint: 'Allows guests to filter the menu cleanly by dietary labels.',
    color: 'text-saffron-dark',
    bgColor: 'bg-saffron-light/30',
    borderColor: 'border-gold/40'
  },
  {
    key: 'regionalMap',
    title: 'Interactive Regional India Map Overlay',
    badge: 'Geo Discovery',
    category: 'Menu Discovery',
    icon: <MapPin className="w-5 h-5" />,
    description: 'Visual state-by-state interactive India map overlay for exploring regional Indian dishes.',
    ownerControlHint: 'Unlocks the interactive Regional India Map button on the menu page.',
    color: 'text-saffron-dark',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  {
    key: 'customizeThali',
    title: 'Customize Thali Sides & Portion Studio',
    badge: 'Thali Personalization',
    category: 'Commerce',
    icon: <SlidersHorizontal className="w-5 h-5" />,
    description: 'Allows diners to select portion sizes and include/exclude individual thali side dishes.',
    ownerControlHint: 'Enables Customize Thali side-dish toggles and portion sizing on dish cards.',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200'
  },
  {
    key: 'tableOccupancy',
    title: 'Real-Time Table Occupancy Board',
    badge: 'Floor Control',
    category: 'Manager Operations',
    icon: <LayoutGrid className="w-5 h-5" />,
    description: 'Live Firestore table status tracker (Empty, Seated, Awaiting Bill) inside the Manager panel.',
    ownerControlHint: 'Enables the real-time Table Occupancy tab in the restaurant Manager panel.',
    color: 'text-saffron-dark',
    bgColor: 'bg-saffron-light/40',
    borderColor: 'border-saffron/30'
  },
  {
    key: 'revenueAnalytics',
    title: 'Order Revenue & Top-Dishes Charts',
    badge: 'BI Analytics',
    category: 'Manager Operations',
    icon: <BarChart3 className="w-5 h-5" />,
    description: 'Daily revenue trend line chart and top-selling dishes breakdown inside Order History.',
    ownerControlHint: 'Unlocks interactive Recharts revenue & dish popularity analytics.',
    color: 'text-warm-800',
    bgColor: 'bg-parchment-light',
    borderColor: 'border-gold/30'
  },
  {
    key: 'menuScheduling',
    title: 'Daypart Menu Scheduling (Breakfast/Lunch/Dinner)',
    badge: 'Automated Shifts',
    category: 'Manager Operations',
    icon: <Clock className="w-5 h-5" />,
    description: 'Configure automatic visibility for dishes and categories based on breakfast, lunch, and dinner shifts.',
    ownerControlHint: 'Unlocks the Menu Scheduling control board inside Manager Operations.',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200'
  },
  {
    key: 'serviceBell',
    title: 'Table Waiter Call & Service Bell',
    badge: 'Hospitality Dispatch',
    category: 'Table Experience',
    icon: <ShieldCheck className="w-5 h-5" />,
    description: 'Allows seated guests to ring floor captains for water refills, cutlery, cleaning, or the bill.',
    ownerControlHint: 'Controls visibility of the Call Waiter button on live table QR menus.',
    color: 'text-rose-700',
    bgColor: 'bg-rose-50',
    borderColor: 'border-rose-200'
  }
];

export const TenantModuleAllotmentModal: React.FC<TenantModuleAllotmentModalProps> = ({
  tenant,
  onClose,
  onSave
}) => {
  const { updateTenantFeatureEntitlements } = useMenu();

  const [entitlements, setEntitlements] = useState<TenantFeatureEntitlements>(() => {
    return tenant?.featureEntitlements 
      ? { ...defaultFeatureEntitlements, ...tenant.featureEntitlements } 
      : { ...defaultFeatureEntitlements };
  });

  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!tenant) return null;

  const handleToggle = (key: keyof TenantFeatureEntitlements) => {
    setEntitlements(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSelectAll = (enable: boolean) => {
    const updated = {} as TenantFeatureEntitlements;
    ALL_FEATURE_KEYS.forEach((key) => {
      updated[key] = enable;
    });
    setEntitlements(updated);
  };

  const handleSave = () => {
    updateTenantFeatureEntitlements(tenant.id, entitlements);
    if (onSave) {
      onSave(entitlements);
    }
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 1200);
  };

  const enabledCount = Object.values(entitlements).filter(Boolean).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-3xl border border-gold/40 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden my-6"
      >
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#1C3A27] to-[#12271A] text-white flex items-center justify-between border-b border-gold/30 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-saffron/20 border border-saffron/40 flex items-center justify-center text-saffron">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 bg-saffron/20 border border-saffron/40 text-saffron-light rounded text-[10px] font-bold uppercase tracking-wider">
                  Super Admin Feature Governance
                </span>
                <span className="text-[11px] text-parchment-light/60 font-mono">
                  Tenant: {tenant.slug}
                </span>
              </div>
              <h2 className="font-yatra text-xl text-parchment flex items-center gap-2">
                <span>Module Access Allotment:</span>
                <span className="text-saffron">{tenant.name}</span>
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-parchment hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Account Details & Email Banner */}
        <div className="px-6 py-3 bg-forest/5 border-b border-gold/20 flex flex-wrap items-center justify-between gap-3 text-xs font-dm">
          <div className="flex flex-wrap items-center gap-4 text-charcoal/80">
            <div className="inline-flex items-center gap-1.5 font-medium">
              <Mail className="w-3.5 h-3.5 text-saffron shrink-0" />
              <span>Owner Email: <strong className="font-mono text-forest-dark">{tenant.ownerEmail || 'officialgungungupta13@gmail.com'}</strong></span>
            </div>
            {tenant.ownerName && (
              <div className="inline-flex items-center gap-1.5 font-medium">
                <UserCheck className="w-3.5 h-3.5 text-saffron shrink-0" />
                <span>Owner: <strong className="text-charcoal">{tenant.ownerName}</strong></span>
              </div>
            )}
            {tenant.phone && (
              <div className="inline-flex items-center gap-1.5 font-medium">
                <Phone className="w-3.5 h-3.5 text-saffron-dark shrink-0" />
                <span>Phone: <span className="font-mono text-charcoal">{tenant.phone}</span></span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
              tenant.status === 'active' ? 'bg-amber-100 text-amber-900' : 'bg-rose-100 text-rose-800'
            }`}>
              {tenant.status}
            </span>
            <span className="px-2 py-0.5 bg-gold/20 text-charcoal rounded text-[10px] font-bold uppercase tracking-wider">
              {tenant.plan || 'PRO'} PLAN
            </span>
          </div>
        </div>

        {/* Informational Sub-header */}
        <div className="px-6 py-3.5 bg-parchment-light border-b border-gold/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-dm">
          <div className="flex items-center gap-2 text-charcoal/80">
            <Info className="w-4 h-4 text-saffron shrink-0" />
            <span>
              Allot or restrict modules for this restaurant. Unlocked modules grant the restaurant owner <strong>full control to edit text, fonts, colors, and backgrounds</strong>.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-bold text-forest-dark">
              {enabledCount} of {MODULE_OPTIONS.length} Allotted
            </span>
            <div className="flex items-center gap-1 border-l border-gold/30 pl-2">
              <button
                type="button"
                onClick={() => handleSelectAll(true)}
                className="px-2 py-1 text-[11px] font-bold text-forest-dark hover:bg-forest/10 rounded cursor-pointer"
              >
                Allot All
              </button>
              <span className="text-charcoal/30">•</span>
              <button
                type="button"
                onClick={() => handleSelectAll(false)}
                className="px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
              >
                Revoke All
              </button>
            </div>
          </div>
        </div>

        {/* Modal Body: Modules Grid */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MODULE_OPTIONS.map((module) => {
              const isEnabled = entitlements[module.key];

              return (
                <div
                  key={module.key}
                  onClick={() => handleToggle(module.key)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isEnabled
                      ? 'bg-white border-gold/40 shadow-sm hover:border-gold ring-1 ring-gold/20'
                      : 'bg-slate-50/70 border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Card Top Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${module.bgColor} ${module.color} ${module.borderColor}`}>
                          {module.icon}
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-charcoal">{module.title}</h4>
                          <span className={`inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded border ${
                            isEnabled ? 'bg-forest/10 text-forest-dark border-forest/20' : 'bg-slate-200 text-slate-600 border-slate-300'
                          }`}>
                            {module.badge}
                          </span>
                        </div>
                      </div>

                      {/* Toggle Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggle(module.key);
                        }}
                        className={`p-1 rounded-full transition-colors cursor-pointer ${
                          isEnabled ? 'text-saffron' : 'text-slate-400'
                        }`}
                        title={isEnabled ? 'Click to revoke access' : 'Click to grant access'}
                      >
                        {isEnabled ? (
                          <ToggleRight className="w-8 h-8 fill-saffron" />
                        ) : (
                          <ToggleLeft className="w-8 h-8 fill-slate-300" />
                        )}
                      </button>
                    </div>

                    {/* Description */}
                    <p className="text-xs font-dm text-charcoal/70 leading-relaxed">
                      {module.description}
                    </p>
                  </div>

                  {/* Owner Control Note */}
                  <div className="mt-3 pt-2.5 border-t border-gold/15 flex items-start gap-1.5 text-[11px] font-dm text-charcoal/60">
                    <Sliders className="w-3 h-3 text-saffron shrink-0 mt-0.5" />
                    <span><strong>Owner Scope:</strong> {module.ownerControlHint}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-parchment-light border-t border-gold/25 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-xs font-dm text-charcoal/70">
            {saveSuccess ? (
              <span className="flex items-center gap-1.5 text-saffron-dark font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Module permissions saved and propagated immediately!</span>
              </span>
            ) : (
              <span>Changes take effect immediately on both Admin panel and Customer storefront.</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white hover:bg-parchment border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold shadow-md hover:shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save Module Allotments</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
