import React, { useState, useRef, useEffect } from 'react';
import { 
  Building2, 
  Sparkles, 
  Check, 
  Utensils, 
  Leaf, 
  ShieldCheck, 
  Tags, 
  DollarSign, 
  Plus, 
  Trash2, 
  RotateCcw,
  CheckCircle2,
  Info,
  Layers,
  Award,
  Palette,
  Image as ImageIcon,
  Upload,
  RefreshCw,
  Save,
  QrCode,
  Camera,
  Sliders,
  Eye,
  Download,
  CreditCard,
  HelpCircle,
  AlertTriangle,
  Lock,
  CalendarCheck,
  Gift,
  Send,
  MessageSquare
} from 'lucide-react';
import { useMenu, SAAS_TEMPLATE_PRESETS, DietaryModelType, ReassuranceBadgeItem, defaultWebsiteConfig } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { VegDot } from '../VegDot';
import { compressImageFile } from '../../utils/imageCompressor';
import { ColorPalette, getGlobalThemePalettes } from '../../styles/themeColors';
import { applyThemeToDocument } from '../../styles/themeEngine';
import { TenantDataExportModal } from '../superadmin/TenantDataExportModal';
import { SubscriptionPlanModal } from '../restaurant/SubscriptionPlanModal';
import { CustomDomainManagerCard } from './CustomDomainManagerCard';
import { createSupportTicketInFirestore, SupportTicketRecord } from '../../services/firebaseSyncService';
import { getAuthHeaders } from '../../utils/authHeaders';
import { CurrencySwitcher } from '../common/CurrencySwitcher';
import { getCurrencySymbol, normalizeCurrencyCode, SupportedCurrencyCode } from '../../utils/currency';
import { setBaseMenuCurrency } from '../../utils/currencyStore';

const POPULAR_CUISINES = [
  'North Indian',
  'South Indian',
  'Mughlai / Tandoor',
  'Indo-Chinese',
  'Biryani Specialist',
  'Continental & Italian',
  'Street Food & Chaat',
  'Cafe & Beverages',
  'Bakery & Desserts',
  'Sattvic & Vedic',
  'Jain Special',
  'Seafood & Coastal',
  'Healthy & Bowls',
  'Pan-Asian'
];

const PRESET_COLOR_PALETTES = [
  {
    id: 'saffron-forest',
    name: 'Vedic Saffron & Forest (Default)',
    primary: '#C8650A',
    secondary: '#4A7C3F',
    accent: '#B8860B'
  },
  {
    id: 'royal-emerald',
    name: 'Royal Emerald & Gold',
    primary: '#1E3D2F',
    secondary: '#D97706',
    accent: '#F59E0B'
  },
  {
    id: 'crimson-nawabi',
    name: 'Awadhi Nawabi Crimson',
    primary: '#881337',
    secondary: '#B45309',
    accent: '#FBBF24'
  },
  {
    id: 'terracotta-earth',
    name: 'Rustic Terracotta & Sage',
    primary: '#C2410C',
    secondary: '#059669',
    accent: '#D97706'
  },
  {
    id: 'midnight-luxury',
    name: 'Midnight Black & Champagne Gold',
    primary: '#18181B',
    secondary: '#D97706',
    accent: '#CA8A04'
  }
];

export const RestaurantSettingsTab: React.FC = () => {
  const { 
    websiteConfig, 
    updateWebsiteConfig, 
    updateBrandingColors,
    applySaaSTemplatePreset, 
    restaurantName,
    restaurantTagline,
    updateRestaurantName,
    updateRestaurantTagline,
    logoUrl,
    updateLogo,
    resetLogo,
    tenants,
    activeTenantId,
    activeTenant,
    switchTenant,
    createTenant,
    suspendTenant,
    reactivateTenant,
    deleteTenant,
    updateTenant,
    activateTenantV2Suite,
    updateTenantLoyaltyConfig,
    logAuditEvent
  } = useMenu();
  const { confirm } = useConfirmDialog();
  const { warning: toastWarning } = useToast();

  const [newCuisineInput, setNewCuisineInput] = useState('');
  const [saveToast, setSaveToast] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [logoInputUrl, setLogoInputUrl] = useState(logoUrl || '/logo.png');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Support Desk Ticket Form State
  const [ticketCategory, setTicketCategory] = useState<SupportTicketRecord['category']>('domain_ssl');
  const [ticketPriority, setTicketPriority] = useState<SupportTicketRecord['priority']>('medium');
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSubmitting, setTicketSubmitting] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Restaurant Onboarding Modal State
  const [showOnboardingModal, setShowOnboardingModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [newRestName, setNewRestName] = useState('');
  const [newRestTagline, setNewRestTagline] = useState('');
  const [newRestDietaryModel, setNewRestDietaryModel] = useState<DietaryModelType>('veg-nonveg');
  const [newRestCuisine, setNewRestCuisine] = useState('Multi-Cuisine');
  const [newRestPhone, setNewRestPhone] = useState('+91 98765 00000');
  const [newRestOwnerEmail, setNewRestOwnerEmail] = useState('manager@restaurant.com');
  const [newRestTables, setNewRestTables] = useState('15');

  const currentDietaryModel: DietaryModelType = websiteConfig.dietaryModel || 'pure-veg';
  const currentCuisines: string[] = websiteConfig.cuisineTypes || ['North Indian', 'Sattvic', 'Vedic Thali'];
  const currentReassuranceBadges: ReassuranceBadgeItem[] = websiteConfig.reassuranceBadges || [
    { icon: '🌿', title: '100% Ahimsa Veg', subtitle: 'Strict zero meat/eggs' },
    { icon: '🧄🚫', title: 'Zero Onion & Garlic', subtitle: 'Consecrated kitchen' },
    { icon: '🧈', title: 'Pure Desi Ghee', subtitle: 'Traditional prep' },
    { icon: '⏳', title: '3-Hour Prana', subtitle: 'Cooked fresh daily' }
  ];

  const primaryColor = websiteConfig.primaryColor || '#C8650A';
  const secondaryColor = websiteConfig.secondaryColor || '#4A7C3F';
  const accentGoldColor = websiteConfig.accentGoldColor || '#B8860B';

  const handleApplyPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    applySaaSTemplatePreset(presetId);
    triggerToast();
  };

  const triggerToast = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  const { success: toastSuccess, error: toastError } = useToast();
  const [isSavingColors, setIsSavingColors] = useState(false);

  // Global Theme Palettes & Background Studio Integration
  const [globalThemes, setGlobalThemes] = useState<Record<string, ColorPalette>>(() => getGlobalThemePalettes());
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<string>('all');
  const [activePattern, setActivePattern] = useState<string>(() => {
    return (websiteConfig as any)?.themePattern || 'jali';
  });

  useEffect(() => {
    const refreshPalettes = () => {
      setGlobalThemes(getGlobalThemePalettes());
    };
    refreshPalettes();
    window.addEventListener('platform_themes_updated', refreshPalettes);
    return () => window.removeEventListener('platform_themes_updated', refreshPalettes);
  }, []);

  const handleApplyGlobalTheme = async (theme: ColorPalette) => {
    setSelectedPresetId(theme.id || 'custom');
    applyThemeToDocument(theme);
    setIsSavingColors(true);
    try {
      await updateBrandingColors({
        primary: theme.primary,
        secondary: theme.forest || theme.accent,
        accent: theme.accent,
        paletteId: theme.id
      });
      updateWebsiteConfig({
        primaryColor: theme.primary,
        secondaryColor: theme.forest || theme.accent,
        accentGoldColor: theme.accent,
        themePaletteId: theme.id,
        themeBackground: theme.background,
        themePattern: theme.pattern,
        themeBgImage: theme.backgroundImage
      } as any);
      toastSuccess(`Applied & saved "${theme.name}" theme and background to Firestore!`);
      triggerToast();
    } catch (err) {
      toastError('Failed to save theme settings to Firestore');
    } finally {
      setIsSavingColors(false);
    }
  };

  const handlePatternChange = (pattern: 'none' | 'jali' | 'lotus' | 'leaves' | 'waves' | 'mandala') => {
    setActivePattern(pattern);
    updateWebsiteConfig({ themePattern: pattern } as any);
    toastSuccess(`Updated background watermark pattern to ${pattern.toUpperCase()}`);
    triggerToast();
  };

  // Color changes
  const handleColorChange = (key: 'primaryColor' | 'secondaryColor' | 'accentGoldColor', color: string) => {
    updateWebsiteConfig({ [key]: color });
    
    // Apply live CSS variables
    if (key === 'primaryColor') {
      document.documentElement.style.setProperty('--color-saffron', color);
      document.documentElement.style.setProperty('--color-saffron-dark', color);
    } else if (key === 'secondaryColor') {
      document.documentElement.style.setProperty('--color-forest', color);
      document.documentElement.style.setProperty('--color-forest-dark', color);
    } else if (key === 'accentGoldColor') {
      document.documentElement.style.setProperty('--color-gold', color);
    }
  };

  const handleApplyColorPalette = async (palette: typeof PRESET_COLOR_PALETTES[0]) => {
    setSelectedPresetId(palette.id);
    setIsSavingColors(true);
    try {
      await updateBrandingColors({
        primary: palette.primary,
        secondary: palette.secondary,
        accent: palette.accent,
        paletteId: palette.id
      });
      toastSuccess(`Applied & saved "${palette.name}" theme to Firestore!`);
      triggerToast();
    } catch (err) {
      toastError('Failed to save branding colors to Firestore');
    } finally {
      setIsSavingColors(false);
    }
  };

  const handleSaveBrandingToFirestore = async () => {
    setIsSavingColors(true);
    try {
      await updateBrandingColors({
        primary: primaryColor,
        secondary: secondaryColor,
        accent: accentGoldColor,
        paletteId: selectedPresetId || 'custom'
      });
      toastSuccess('Branding colors saved to Firestore & live across entire digital menu!');
      triggerToast();
    } catch (err) {
      toastError('Failed to save branding preferences to Firestore');
    } finally {
      setIsSavingColors(false);
    }
  };

  const handleUpdateSubscriptionPlan = (
    newPlan: 'starter' | 'pro' | 'enterprise',
    billingCycle: 'monthly' | 'annual',
    billingDetails?: {
      gstin?: string;
      billingEmail?: string;
      billingAddress?: string;
    }
  ) => {
    if (!activeTenant) return;
    const tableQuota = newPlan === 'enterprise' 
      ? Math.max(activeTenant.tableCount || 15, 60) 
      : newPlan === 'pro' 
      ? Math.max(activeTenant.tableCount || 15, 30) 
      : 15;
    
    updateTenant(activeTenant.id, {
      plan: newPlan,
      billingCycle,
      tableCount: tableQuota,
      ...billingDetails
    });

    logAuditEvent({
      actionTitle: 'Subscription Plan Changed',
      actionType: 'brand_settings_update',
      summary: `Updated subscription to ${newPlan.toUpperCase()} (${billingCycle}) with ${tableQuota} table allowance`,
      targetEntity: activeTenant.name,
      actorName: activeTenant.ownerEmail || 'Restaurant Owner',
      actorRole: 'owner',
      severity: 'info',
      tenantId: activeTenant.id
    });

    toastSuccess(`Subscription tier updated to ${newPlan.toUpperCase()}!`);
    triggerToast();
  };

  // Logo upload via file reader with image compressor
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const compressed = await compressImageFile(file, { maxWidth: 600, maxHeight: 600, quality: 0.88, outputFormat: 'image/png' });
      updateLogo(compressed);
      setLogoInputUrl(compressed);
      triggerToast();
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateLogo(result);
          setLogoInputUrl(result);
          triggerToast();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyLogoUrl = () => {
    if (logoInputUrl.trim()) {
      updateLogo(logoInputUrl.trim());
      triggerToast();
    }
  };

  const handleToggleCuisine = (cuisine: string) => {
    let updated: string[];
    if (currentCuisines.includes(cuisine)) {
      updated = currentCuisines.filter(c => c !== cuisine);
    } else {
      updated = [...currentCuisines, cuisine];
    }
    updateWebsiteConfig({ cuisineTypes: updated });
    triggerToast();
  };

  const handleAddCustomCuisine = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCuisineInput.trim();
    if (!trimmed) return;
    if (!currentCuisines.includes(trimmed)) {
      updateWebsiteConfig({ cuisineTypes: [...currentCuisines, trimmed] });
      triggerToast();
    }
    setNewCuisineInput('');
  };

  const handleRemoveCuisine = (cuisine: string) => {
    updateWebsiteConfig({ cuisineTypes: currentCuisines.filter(c => c !== cuisine) });
    triggerToast();
  };

  const handleBadgeChange = (index: number, field: keyof ReassuranceBadgeItem, value: string) => {
    const updated = [...currentReassuranceBadges];
    updated[index] = { ...updated[index], [field]: value };
    updateWebsiteConfig({ reassuranceBadges: updated });
  };

  const handleAddBadge = () => {
    if (currentReassuranceBadges.length >= 6) return;
    const updated = [
      ...currentReassuranceBadges, 
      { icon: '✨', title: 'Trust Guarantee', subtitle: 'Quality assurance' }
    ];
    updateWebsiteConfig({ reassuranceBadges: updated });
    triggerToast();
  };

  const handleRemoveBadge = (index: number) => {
    if (currentReassuranceBadges.length <= 1) return;
    const updated = currentReassuranceBadges.filter((_, i) => i !== index);
    updateWebsiteConfig({ reassuranceBadges: updated });
    triggerToast();
  };

  return (
    <div id="saas-restaurant-settings" className="space-y-8 max-w-5xl mx-auto pb-12 select-none">
      
      {/* Success Notification Toast */}
      {saveToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-forest text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 font-dm text-sm animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-white" />
          <span>Restaurant profile & brand styles updated live!</span>
        </div>
      )}

      {/* SaaS Multi-Tenant Platform Bar & Tenant Switcher */}
      <section className="bg-white p-6 rounded-2xl border-2 border-forest/30 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gold/20 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-forest text-white text-[11px] font-dm font-bold tracking-wide">
                MULTI-TENANT SAAS PLATFORM
              </span>
              <span className="text-xs font-dm text-muted">
                {tenants.length} Active Restaurants
              </span>
            </div>
            <h3 className="font-yatra text-xl text-charcoal mt-1 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-forest" />
              <span>Current Tenant: {activeTenant?.name || restaurantName}</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Slug: <code className="text-forest font-bold bg-forest/10 px-1.5 py-0.5 rounded">/{activeTenant?.slug}</code> • Status: <span className={`font-bold ${activeTenant?.status === 'active' ? 'text-forest' : 'text-red-600'}`}>{activeTenant?.status?.toUpperCase()}</span> • Plan: {activeTenant?.plan?.toUpperCase()} • {activeTenant?.tableCount || 15} Tables
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowOnboardingModal(true)}
            className="px-4 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer self-start sm:self-auto shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Onboard New Restaurant</span>
          </button>
        </div>

        {/* Tenant Switching Pills */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal mb-2">
            Switch Active Restaurant Workspace:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {tenants.map(t => {
              const isSelected = t.id === activeTenantId || (activeTenant && activeTenant.id === t.id);
              return (
                <div
                  key={t.id}
                  onClick={() => switchTenant(t.id)}
                  className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                    isSelected
                      ? 'border-forest bg-forest/5 shadow-xs ring-1 ring-forest/30'
                      : 'border-gold/30 hover:border-gold/60 bg-parchment-light/30'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-yatra text-sm text-charcoal">{t.name}</h4>
                      <p className="font-dm text-[11px] text-muted line-clamp-1">{t.tagline}</p>
                    </div>
                    {isSelected ? (
                      <span className="px-2 py-0.5 rounded-full bg-forest text-white text-[10px] font-dm font-bold flex items-center gap-1 shrink-0">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-dm font-semibold shrink-0 ${t.status === 'active' ? 'bg-forest/15 text-forest-dark' : 'bg-red-100 text-red-700'}`}>
                        {t.status}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between text-[10px] font-dm text-muted border-t border-gold/15 pt-2">
                    <span>{t.websiteConfig?.restaurantType || 'Restaurant'}</span>
                    <span className="font-bold text-forest-dark">{t.websiteConfig?.cuisineTypes?.[0] || 'Multi-Cuisine'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Super Admin Tenant Management Table Drawer */}
        <div className="border border-gold/30 rounded-xl p-4 bg-parchment-light/40 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-yatra text-sm text-charcoal flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Super Admin: Multi-Tenant Governance</span>
            </h4>
            <span className="text-[11px] font-dm text-muted">Manage all tenant instances</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-dm">
              <thead className="bg-white/80 text-muted border-b border-gold/30">
                <tr>
                  <th className="py-2 px-3">Restaurant</th>
                  <th className="py-2 px-3">Slug</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Tables</th>
                  <th className="py-2 px-3">Dietary</th>
                  <th className="py-2 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/15 bg-white">
                {tenants.map(t => (
                  <tr key={t.id} className="hover:bg-parchment-light/40">
                    <td className="py-2.5 px-3 font-bold text-charcoal">
                      {t.name}
                      {t.id === activeTenantId && <span className="ml-1.5 text-[10px] text-forest font-semibold">(Active)</span>}
                    </td>
                    <td className="py-2.5 px-3 text-muted">/{t.slug}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        t.status === 'active' ? 'bg-forest/15 text-forest' : 'bg-red-100 text-red-700'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-muted">{t.tableCount || 15} Tables</td>
                    <td className="py-2.5 px-3 text-muted">{t.websiteConfig?.dietaryModel || 'pure-veg'}</td>
                    <td className="py-2.5 px-3 text-right space-x-1.5">
                      {t.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => suspendTenant(t.id)}
                          className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded text-[10px] font-bold cursor-pointer"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => reactivateTenant(t.id)}
                          className="px-2 py-1 bg-forest/10 hover:bg-forest/20 text-forest rounded text-[10px] font-bold cursor-pointer"
                        >
                          Reactivate
                        </button>
                      )}
                      {tenants.length > 1 && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirm({
                              title: 'Delete Tenant',
                              message: `Are you sure you want to delete "${t.name}"?`,
                              confirmLabel: 'Delete Tenant',
                              tone: 'danger',
                            });
                            if (ok) {
                              deleteTenant(t.id);
                            }
                          }}
                          className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-600 rounded text-[10px] font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Live Custom Domain & Subdomain Routing Card */}
      {activeTenant && (
        <CustomDomainManagerCard
          tenant={activeTenant}
          onTenantUpdated={(updates) => {
            updateTenant(activeTenant.id, updates);
            triggerToast();
          }}
        />
      )}

      {/* Onboarding New Restaurant Modal */}
      {showOnboardingModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-3xl p-6 sm:p-8 border border-gold/40 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-gold/20 pb-3">
              <div>
                <h3 className="font-yatra text-xl text-charcoal">Onboard New Restaurant</h3>
                <p className="font-dm text-xs text-muted">Configure a brand-new SaaS digital menu workspace</p>
              </div>
              <button
                type="button"
                onClick={() => setShowOnboardingModal(false)}
                className="p-1 rounded-full text-muted hover:text-charcoal hover:bg-parchment cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 font-dm text-xs">
              <div>
                <label className="block font-bold text-charcoal mb-1">Restaurant Name *</label>
                <input
                  type="text"
                  value={newRestName}
                  onChange={(e) => setNewRestName(e.target.value)}
                  placeholder="e.g. Royal Nawabi Darbar"
                  className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl text-charcoal focus:ring-2 focus:ring-forest"
                />
              </div>

              <div>
                <label className="block font-bold text-charcoal mb-1">Brand Tagline</label>
                <input
                  type="text"
                  value={newRestTagline}
                  onChange={(e) => setNewRestTagline(e.target.value)}
                  placeholder="e.g. Authentic Awadhi & Mughlai Flavours"
                  className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl text-charcoal focus:ring-2 focus:ring-forest"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-charcoal mb-1">Dietary Philosophy</label>
                  <select
                    value={newRestDietaryModel}
                    onChange={(e) => setNewRestDietaryModel(e.target.value as DietaryModelType)}
                    className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl text-charcoal focus:ring-2 focus:ring-forest"
                  >
                    <option value="pure-veg">100% Pure Veg (Sattvic)</option>
                    <option value="veg-nonveg">Veg & Non-Veg</option>
                    <option value="vegan-only">100% Plant-Based (Vegan)</option>
                    <option value="jain-available">Jain & Pure Veg</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-charcoal mb-1">Number of Tables</label>
                  <input
                    type="number"
                    value={newRestTables}
                    onChange={(e) => setNewRestTables(e.target.value)}
                    placeholder="15"
                    className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl text-charcoal focus:ring-2 focus:ring-forest"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-charcoal mb-1">Contact Phone / WhatsApp</label>
                  <input
                    type="text"
                    value={newRestPhone}
                    onChange={(e) => setNewRestPhone(e.target.value)}
                    placeholder="+91 98765 00000"
                    className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl text-charcoal focus:ring-2 focus:ring-forest"
                  />
                </div>

                <div>
                  <label className="block font-bold text-charcoal mb-1">Owner Email</label>
                  <input
                    type="email"
                    value={newRestOwnerEmail}
                    onChange={(e) => setNewRestOwnerEmail(e.target.value)}
                    placeholder="owner@restaurant.com"
                    className="w-full p-2.5 bg-parchment-light border border-gold/40 rounded-xl text-charcoal focus:ring-2 focus:ring-forest"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-gold/20">
              <button
                type="button"
                onClick={() => setShowOnboardingModal(false)}
                className="px-4 py-2 text-charcoal hover:bg-parchment rounded-xl font-dm text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!newRestName.trim()) {
                    toastWarning('Please enter a restaurant name.');
                    return;
                  }
                  createTenant({
                    name: newRestName.trim(),
                    tagline: newRestTagline.trim() || 'Delicious Food & Great Taste',
                    phone: newRestPhone,
                    whatsappNumber: newRestPhone,
                    ownerEmail: newRestOwnerEmail,
                    tableCount: parseInt(newRestTables) || 15,
                    websiteConfig: {
                      ...defaultWebsiteConfig,
                      restaurantName: newRestName.trim(),
                      restaurantTagline: newRestTagline.trim() || 'Delicious Food & Great Taste',
                      dietaryModel: newRestDietaryModel
                    }
                  });
                  setShowOnboardingModal(false);
                  setNewRestName('');
                  setNewRestTagline('');
                  triggerToast();
                }}
                className="px-5 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs cursor-pointer"
              >
                Create Restaurant Workspace
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-forest-dark via-forest to-emerald-800 p-6 sm:p-8 rounded-3xl text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-xs font-dm font-semibold text-gold-light border border-gold/30 uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" />
            <span>SaaS Restaurant Configuration</span>
          </div>
          <h2 className="font-yatra text-2xl sm:text-3xl text-white">
            Restaurant Branding, Colors & Culinary Profile
          </h2>
          <p className="font-dm text-xs sm:text-sm text-white/80 leading-relaxed">
            Upload custom logo, customize brand color theme (saffron / forest overrides), configure dietary classification (Pure Veg vs Non-Veg vs Vegan), cuisine tags, and customer trust badges.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 translate-x-8 translate-y-8 opacity-15 pointer-events-none">
          <Utensils className="w-64 h-64 text-white" />
        </div>
      </div>

      {/* 1. Quick SaaS Template Presets */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-saffron" />
              <span>One-Click Restaurant Archetype Presets</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Instantly configure dietary rules, cuisine tags, and hero copy with one click.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SAAS_TEMPLATE_PRESETS.map((preset) => {
            const isApplied = (websiteConfig.restaurantName === preset.config.restaurantName) || (selectedPresetId === preset.id);
            return (
              <div 
                key={preset.id}
                onClick={() => handleApplyPreset(preset.id)}
                className={`p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  isApplied 
                    ? 'border-forest bg-forest/5 shadow-xs' 
                    : 'border-gold/30 hover:border-gold hover:bg-parchment-light/40'
                }`}
              >
                <div className="flex items-start justify-between">
                  <span className="text-2xl">{preset.icon}</span>
                  {isApplied ? (
                    <span className="px-2 py-0.5 rounded-full bg-forest text-white text-[10px] font-dm font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-parchment text-charcoal text-[10px] font-dm font-semibold">
                      Preset
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="font-yatra text-base text-charcoal">{preset.name}</h4>
                  <p className="font-dm text-xs text-muted leading-relaxed line-clamp-2 mt-0.5">
                    {preset.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-gold/20 flex items-center justify-between">
                  <span className="text-[11px] font-dm font-semibold text-saffron">
                    {preset.config.dietaryBadgeLabel}
                  </span>
                  <button
                    type="button"
                    className="text-xs font-dm font-bold text-forest hover:text-forest-dark"
                  >
                    Apply Preset →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Logo Upload & Visual Brand Assets */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-forest" />
              <span>Restaurant Logo & Emblem Upload</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Upload your restaurant's high-resolution logo or enter a direct image URL. Displays in header, QR standees, and welcome portal.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Logo Preview Box */}
          <div className="md:col-span-4 flex flex-col items-center justify-center p-6 bg-parchment-light/80 border border-gold/40 rounded-2xl space-y-3">
            <div className="relative w-24 h-24 rounded-full border-2 border-gold/50 shadow-md overflow-hidden bg-white flex items-center justify-center">
              <img 
                src={logoUrl || '/logo.png'} 
                alt="Restaurant Logo Preview" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                }}
              />
            </div>
            <div className="text-center">
              <span className="text-xs font-dm font-bold text-charcoal block">Current Active Logo</span>
              <span className="text-[10px] font-dm text-muted">Auto-resizes for navbar & QR standees</span>
            </div>
          </div>

          {/* Upload Controls */}
          <div className="md:col-span-8 space-y-4">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                Upload New Image File (PNG / JPG / WebP)
              </label>
              <input 
                ref={fileInputRef}
                type="file" 
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden" 
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2.5 rounded-xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-all flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Upload className="w-4 h-4" />
                  <span>Choose Image from Device</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetLogo();
                    setLogoInputUrl('/logo.png');
                    triggerToast();
                  }}
                  className="px-3 py-2.5 rounded-xl bg-parchment text-charcoal text-xs font-dm font-bold hover:bg-gold/20 transition-all border border-gold/30 cursor-pointer"
                >
                  Reset Default
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                Or Direct Image URL
              </label>
              <div className="flex gap-2">
                <input 
                  type="url"
                  value={logoInputUrl}
                  onChange={(e) => setLogoInputUrl(e.target.value)}
                  placeholder="https://example.com/restaurant-logo.png"
                  className="flex-grow px-3.5 py-2 rounded-xl border border-gold/40 text-xs font-dm bg-parchment-light/30 focus:border-saffron"
                />
                <button
                  type="button"
                  onClick={handleApplyLogoUrl}
                  className="px-4 py-2 bg-saffron text-white rounded-xl text-xs font-dm font-bold hover:bg-saffron-dark transition-all cursor-pointer shrink-0"
                >
                  Apply URL
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Brand Themes, Wallpapers & Background Studio Selector */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Palette className="w-5 h-5 text-saffron" />
              <span>Brand Themes, Wallpapers & Background Studio</span>
            </h3>
            <p className="font-dm text-xs text-muted max-w-2xl mt-0.5">
              Choose from curated platform themes or custom themes uploaded in the Developer Theme Studio. Selecting a theme sets the background parchment tone, ambient wallpaper pattern, card contrast, and brand accents across all customer QR menus in real time.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-parchment border border-gold/30 text-charcoal flex items-center gap-1.5">
              <Sliders className="w-3 h-3 text-saffron" />
              <span>{Object.keys(globalThemes).length} Available Themes</span>
            </span>
          </div>
        </div>

        {/* Category Filters for Theme Browsing */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-gold/20">
          {[
            { id: 'all', label: 'All Themes' },
            { id: 'heritage', label: 'Heritage & Vedic' },
            { id: 'royal', label: 'Royal Nawabi' },
            { id: 'nature', label: 'Nature & Wellness' },
            { id: 'coastal', label: 'Coastal & Spice' },
            { id: 'dark', label: 'Dark Luxury' },
            { id: 'custom', label: 'Custom Uploads' }
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setThemeCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all whitespace-nowrap cursor-pointer ${
                themeCategoryFilter === cat.id
                  ? 'bg-saffron text-white shadow-xs'
                  : 'bg-parchment-light/70 text-charcoal/80 hover:bg-parchment hover:text-charcoal'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Interactive Theme Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 max-h-[440px] overflow-y-auto pr-1">
          {Object.values(globalThemes)
            .filter((t) => {
              if (themeCategoryFilter === 'all') return true;
              if (themeCategoryFilter === 'custom') return Boolean(t.isCustom);
              return t.category === themeCategoryFilter;
            })
            .map((theme) => {
              const isCurrent = selectedPresetId === theme.id || 
                (primaryColor.toLowerCase() === theme.primary.toLowerCase() && 
                 ((websiteConfig as any)?.themePaletteId === theme.id));

              return (
                <div
                  key={theme.id || theme.name}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between relative overflow-hidden ${
                    isCurrent
                      ? 'border-saffron ring-2 ring-saffron/20 bg-parchment-light/40 shadow-sm'
                      : 'border-gold/30 hover:border-gold hover:shadow-xs bg-white'
                  }`}
                >
                  {/* Active Indicator Tag */}
                  {isCurrent && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-saffron text-white text-[10px] font-dm font-bold flex items-center gap-1 shadow-xs">
                      <Check className="w-2.5 h-2.5" />
                      Active
                    </span>
                  )}

                  {/* Header & Description */}
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-dm font-bold text-xs text-charcoal line-clamp-1">{theme.name}</span>
                      {theme.isCustom && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">Dev Custom</span>
                      )}
                    </div>
                    <p className="font-dm text-[11px] text-muted line-clamp-2 mb-3 leading-relaxed">
                      {theme.description || 'Curated theme palette with ambient background and matching typography.'}
                    </p>
                  </div>

                  {/* Visual Background Swatch & Color Dots */}
                  <div className="space-y-2.5 pt-2 border-t border-gold/15">
                    <div 
                      className="h-10 rounded-lg border border-black/10 relative flex items-center justify-between px-3 overflow-hidden"
                      style={{ 
                        backgroundColor: theme.background,
                        backgroundImage: theme.backgroundImage ? `url("${theme.backgroundImage}")` : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    >
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${theme.isDark ? 'bg-black/60 text-white' : 'bg-white/80 text-charcoal'}`}>
                        Bg: {theme.background}
                      </span>
                      {theme.pattern && theme.pattern !== 'none' && (
                        <span className={`text-[9px] uppercase font-mono tracking-wider px-1.5 py-0.5 rounded ${theme.isDark ? 'bg-black/60 text-amber-300' : 'bg-white/80 text-amber-700'}`}>
                          Pattern: {theme.pattern}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      {/* Color Palette Dots */}
                      <div className="flex items-center gap-1.5">
                        <div className="flex items-center gap-1">
                          <span 
                            className="w-4 h-4 rounded-full border border-black/10 shadow-xs" 
                            style={{ backgroundColor: theme.primary }} 
                            title={`Primary: ${theme.primary}`}
                          />
                          <span 
                            className="w-4 h-4 rounded-full border border-black/10 shadow-xs" 
                            style={{ backgroundColor: theme.forest || theme.accent }} 
                            title={`Secondary: ${theme.forest || theme.accent}`}
                          />
                          <span 
                            className="w-4 h-4 rounded-full border border-black/10 shadow-xs" 
                            style={{ backgroundColor: theme.accent }} 
                            title={`Accent Gold: ${theme.accent}`}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-muted">{theme.primary}</span>
                      </div>

                      {/* Apply Theme Button */}
                      <button
                        type="button"
                        onClick={() => handleApplyGlobalTheme(theme)}
                        disabled={isSavingColors}
                        className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                          isCurrent
                            ? 'bg-emerald-600 text-white'
                            : 'bg-parchment-light hover:bg-saffron hover:text-white text-charcoal border border-gold/40'
                        }`}
                      >
                        {isCurrent ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" />
                            Applied
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3 text-saffron group-hover:text-white" />
                            Apply Theme
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Subtle Watermark Pattern Selector */}
        <div className="pt-3 border-t border-gold/20">
          <label className="block text-xs font-dm font-bold text-charcoal mb-2 flex items-center justify-between">
            <span>Ambient Background Watermark Pattern:</span>
            <span className="text-[11px] text-muted font-normal">Adds a faint cultural motif to your customer-facing digital menu</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {[
              { id: 'jali', label: 'Jali Lattice' },
              { id: 'lotus', label: 'Sacred Lotus' },
              { id: 'mandala', label: 'Temple Mandala' },
              { id: 'leaves', label: 'Basil & Leaves' },
              { id: 'waves', label: 'Coastal Waves' },
              { id: 'none', label: 'Clean / None' }
            ].map((pat) => (
              <button
                key={pat.id}
                type="button"
                onClick={() => handlePatternChange(pat.id as any)}
                className={`py-2 px-3 rounded-xl border text-xs font-dm font-bold text-center transition-all cursor-pointer ${
                  activePattern === pat.id
                    ? 'border-saffron bg-saffron text-white shadow-xs'
                    : 'border-gold/30 bg-parchment-light/40 text-charcoal hover:border-saffron/60'
                }`}
              >
                {pat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Hex Color Pickers for Fine-Tuning */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-gold/20">
          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">
              Primary Brand Color (Buttons & Highlights)
            </label>
            <div className="flex items-center gap-2 bg-parchment-light/60 p-2 rounded-xl border border-gold/40">
              <input 
                type="color" 
                value={primaryColor}
                onChange={(e) => handleColorChange('primaryColor', e.target.value)}
                className="w-9 h-9 rounded-lg border border-gold/40 cursor-pointer"
              />
              <input 
                type="text" 
                value={primaryColor}
                onChange={(e) => handleColorChange('primaryColor', e.target.value)}
                className="w-24 px-2 py-1 font-mono text-xs uppercase bg-white border border-gold/30 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">
              Secondary / Forest Color (Badges & Nature)
            </label>
            <div className="flex items-center gap-2 bg-parchment-light/60 p-2 rounded-xl border border-gold/40">
              <input 
                type="color" 
                value={secondaryColor}
                onChange={(e) => handleColorChange('secondaryColor', e.target.value)}
                className="w-9 h-9 rounded-lg border border-gold/40 cursor-pointer"
              />
              <input 
                type="text" 
                value={secondaryColor}
                onChange={(e) => handleColorChange('secondaryColor', e.target.value)}
                className="w-24 px-2 py-1 font-mono text-xs uppercase bg-white border border-gold/30 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">
              Gold Trim & Border Tone
            </label>
            <div className="flex items-center gap-2 bg-parchment-light/60 p-2 rounded-xl border border-gold/40">
              <input 
                type="color" 
                value={accentGoldColor}
                onChange={(e) => handleColorChange('accentGoldColor', e.target.value)}
                className="w-9 h-9 rounded-lg border border-gold/40 cursor-pointer"
              />
              <input 
                type="text" 
                value={accentGoldColor}
                onChange={(e) => handleColorChange('accentGoldColor', e.target.value)}
                className="w-24 px-2 py-1 font-mono text-xs uppercase bg-white border border-gold/30 rounded-md"
              />
            </div>
          </div>
        </div>

        {/* Action button to persist custom colors directly to Firestore */}
        <div className="flex items-center justify-between pt-3 border-t border-gold/20 flex-wrap gap-3">
          <div className="flex items-center gap-2 text-xs font-dm text-muted">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Theme applies dynamically to all customer tables, QR menus & badges</span>
          </div>
          <button
            type="button"
            disabled={isSavingColors}
            onClick={handleSaveBrandingToFirestore}
            className="px-5 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold shadow-md cursor-pointer flex items-center gap-2 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSavingColors ? 'Saving to Firestore...' : 'Save Branding Preferences to Firestore'}</span>
          </button>
        </div>
      </section>

      {/* 4. Brand & Basic Business Information */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
          <Building2 className="w-4 h-4 text-forest" />
          <span>Restaurant Brand & Business Profile</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1">
              Restaurant / Outlet Name *
            </label>
            <input 
              type="text"
              value={restaurantName}
              onChange={(e) => updateRestaurantName(e.target.value)}
              placeholder="e.g. Royal Nawabi Darbar or Lotus Kitchen"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gold/40 focus:border-saffron focus:ring-1 focus:ring-saffron font-dm text-sm text-charcoal bg-parchment-light/30"
            />
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1">
              Brand Tagline / Slogan
            </label>
            <input 
              type="text"
              value={restaurantTagline}
              onChange={(e) => updateRestaurantTagline(e.target.value)}
              placeholder="e.g. Pure Sattvic Flavours or Smoky Tandoor Heritage"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gold/40 focus:border-saffron focus:ring-1 focus:ring-saffron font-dm text-sm text-charcoal bg-parchment-light/30"
            />
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1">
              Outlet Branch / Location Name
            </label>
            <input 
              type="text"
              value={websiteConfig.branchName || ''}
              onChange={(e) => updateWebsiteConfig({ branchName: e.target.value })}
              placeholder="e.g. Downtown Flagship or Sector 18 Cyber Hub"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gold/40 focus:border-saffron focus:ring-1 focus:ring-saffron font-dm text-sm text-charcoal bg-parchment-light/30"
            />
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1">
              FSSAI / Food Safety License No.
            </label>
            <input 
              type="text"
              value={websiteConfig.fssaiNumber || ''}
              onChange={(e) => updateWebsiteConfig({ fssaiNumber: e.target.value })}
              placeholder="e.g. 10020051003421"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gold/40 focus:border-saffron focus:ring-1 focus:ring-saffron font-dm text-sm text-charcoal bg-parchment-light/30"
            />
          </div>
        </div>

        {/* Accepted Restaurant Menu Currency Governance (Admin-Controlled) */}
        <div className="pt-4 border-t border-gold/20 space-y-2.5" data-testid="admin-currency-governance-section">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-dm font-bold text-charcoal">
                Accepted Restaurant Menu Currency
              </h4>
              <p className="text-[11px] font-dm text-muted">
                Select the official billing currency displayed across customer menus, carts, and invoices (INR, USD, EUR, GBP, Iranian Rial IRR, Iranian Toman IRT).
              </p>
            </div>
            <span className="text-xs font-dm font-bold text-forest-dark tabular-nums shrink-0">
              Active: {normalizeCurrencyCode(websiteConfig.currencyCode || websiteConfig.currencySymbol)}
            </span>
          </div>
          <CurrencySwitcher
            value={normalizeCurrencyCode(websiteConfig.currencyCode || websiteConfig.currencySymbol)}
            onChange={(nextCode: SupportedCurrencyCode) => {
              const nextSymbol = getCurrencySymbol(nextCode);
              updateWebsiteConfig({
                currencyCode: nextCode,
                currencySymbol: nextSymbol,
              });
              setBaseMenuCurrency(nextCode);
              triggerToast();
            }}
            variant="admin"
            size="md"
            testIdPrefix="admin-currency"
          />
        </div>
      </section>

      {/* 4B. Customer Table QR Scanner Feature Toggle */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Camera className="w-5 h-5 text-saffron" />
              <span>Customer Table QR Scanner Overlay</span>
            </h3>
            <p className="font-dm text-xs text-muted mt-0.5">
              Control whether seated diners see the live camera scanner overlay on your restaurant's welcome landing screen.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className={`text-xs font-dm font-bold px-2.5 py-1 rounded-full ${
              (websiteConfig.enableTableQrScanner !== false && websiteConfig.welcomeConfig?.enableTableQrScanner !== false)
                ? 'bg-forest/10 text-forest-dark border border-forest/20'
                : 'bg-charcoal/10 text-charcoal/70 border border-charcoal/20'
            }`}>
              {(websiteConfig.enableTableQrScanner !== false && websiteConfig.welcomeConfig?.enableTableQrScanner !== false)
                ? 'Scanner Enabled'
                : 'Scanner Disabled'}
            </span>

            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                id="restaurant-settings-qr-scanner-toggle"
                checked={websiteConfig.enableTableQrScanner !== false && websiteConfig.welcomeConfig?.enableTableQrScanner !== false}
                onChange={(e) => {
                  const val = e.target.checked;
                  updateWebsiteConfig({
                    enableTableQrScanner: val,
                    welcomeConfig: {
                      ...websiteConfig.welcomeConfig,
                      enableTableQrScanner: val
                    }
                  });
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest"></div>
            </label>
          </div>
        </div>

        <div className="p-3.5 bg-parchment-light rounded-xl border border-gold/20 flex items-start gap-2.5 text-xs font-dm text-charcoal/80">
          <QrCode className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-charcoal">How it works:</p>
            <p>
              When turned <strong>ON</strong>, customers visiting your welcome page see a prominent <em>"Scan Table QR"</em> button that opens their mobile camera to scan the acrylic table standee. The app automatically detects their table number and loads their specific table menu.
            </p>
            <p className="text-[11px] text-muted">
              When turned <strong>OFF</strong>, the camera scanner button is hidden, and customers enter their table number manually or simply browse the general menu.
            </p>
          </div>
        </div>
      </section>

      {/* 5. Dietary Model & Certification */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <div>
          <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
            <Leaf className="w-4 h-4 text-forest" />
            <span>Dietary Classification Model</span>
          </h3>
          <p className="font-dm text-xs text-muted">
            Configure whether your kitchen operates under pure vegetarian, multi-cuisine non-veg, or vegan standards. This governs dietary tags and safety badges across the customer menu.
          </p>
        </div>

        {/* Dietary Model Selector Radio Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              id: 'pure-veg',
              label: '100% Pure Veg',
              sub: 'Strictly vegetarian (No meat/eggs)',
              iconType: 'veg',
              badgeLabel: '100% Pure Vegetarian'
            },
            {
              id: 'non-veg',
              label: 'Non-Veg & Multi-Diet',
              sub: 'Serves Chicken, Mutton, Seafood & Veg',
              iconType: 'non-veg',
              badgeLabel: 'Multi-Diet & Non-Veg'
            },
            {
              id: 'vegan',
              label: '100% Plant-Based',
              sub: 'Zero dairy, zero eggs, 100% vegan',
              iconType: 'vegan',
              badgeLabel: '100% Vegan Certified'
            },
            {
              id: 'mixed',
              label: 'Vegetarian + Egg',
              sub: 'Lacto-ovo vegetarian options',
              iconType: 'egg',
              badgeLabel: 'Veg & Eggetarian'
            }
          ].map((item) => {
            const isSelected = currentDietaryModel === item.id;
            return (
              <div 
                key={item.id}
                onClick={() => {
                  updateWebsiteConfig({ 
                    dietaryModel: item.id as DietaryModelType,
                    dietaryBadgeLabel: item.badgeLabel
                  });
                  triggerToast();
                }}
                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex flex-col justify-between space-y-3 ${
                  isSelected 
                    ? 'border-forest bg-forest/5 shadow-xs' 
                    : 'border-gold/30 hover:border-gold hover:bg-parchment-light/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <VegDot type={item.iconType} />
                  <input 
                    type="radio" 
                    name="dietaryModel"
                    checked={isSelected}
                    onChange={() => {}}
                    className="accent-forest w-4 h-4 cursor-pointer"
                  />
                </div>
                <div>
                  <h4 className="font-dm font-bold text-sm text-charcoal">
                    {item.label}
                  </h4>
                  <p className="font-dm text-[11px] text-muted leading-tight mt-0.5">
                    {item.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dietary Custom Badge & Tagline Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gold/20">
          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1">
              Dietary Header Badge Label
            </label>
            <input 
              type="text"
              value={websiteConfig.dietaryBadgeLabel || ''}
              onChange={(e) => updateWebsiteConfig({ dietaryBadgeLabel: e.target.value })}
              placeholder="e.g. 100% Ahimsa Pure Veg or Halal Certified Kitchen"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gold/40 focus:border-saffron focus:ring-1 focus:ring-saffron font-dm text-sm text-charcoal bg-parchment-light/30"
            />
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal mb-1">
              Dietary Tagline / Kitchen Promise
            </label>
            <input 
              type="text"
              value={websiteConfig.dietaryTagline || ''}
              onChange={(e) => updateWebsiteConfig({ dietaryTagline: e.target.value })}
              placeholder="e.g. Consecrated sattvic kitchen or Slow-smoked authentic charcoal grills"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gold/40 focus:border-saffron focus:ring-1 focus:ring-saffron font-dm text-sm text-charcoal bg-parchment-light/30"
            />
          </div>
        </div>
      </section>

      {/* 6. Cuisine Specialties & Tags */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <div>
          <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
            <Tags className="w-4 h-4 text-saffron" />
            <span>Cuisine Specialties & Flavor Profiles</span>
          </h3>
          <p className="font-dm text-xs text-muted">
            Toggle popular cuisines or add your restaurant's specific culinary tags. These are displayed prominently on the welcome portal and menu filters.
          </p>
        </div>

        {/* Selected Cuisines Active Pills */}
        <div className="space-y-2">
          <label className="block text-xs font-dm font-bold text-charcoal">
            Active Restaurant Cuisines ({currentCuisines.length})
          </label>
          <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-parchment-light/60 border border-gold/30 min-h-[50px] items-center">
            {currentCuisines.length === 0 ? (
              <span className="text-xs font-dm text-muted italic">No cuisines selected yet. Choose from below or add custom.</span>
            ) : (
              currentCuisines.map((cuisine) => (
                <span 
                  key={cuisine}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-forest text-white text-xs font-dm font-semibold shadow-2xs"
                >
                  <span>{cuisine}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCuisine(cuisine)}
                    className="hover:text-gold-light cursor-pointer text-sm leading-none"
                    title="Remove"
                  >
                    ×
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Popular Cuisines Quick Selector */}
        <div className="space-y-2">
          <label className="block text-xs font-dm font-bold text-muted">
            Quick-Select Cuisines (Click to add / remove):
          </label>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_CUISINES.map((cuisine) => {
              const isSelected = currentCuisines.includes(cuisine);
              return (
                <button
                  key={cuisine}
                  type="button"
                  onClick={() => handleToggleCuisine(cuisine)}
                  className={`px-3 py-1 rounded-lg text-xs font-dm transition-all cursor-pointer ${
                    isSelected 
                      ? 'bg-forest/15 border border-forest text-forest-dark font-bold' 
                      : 'bg-white border border-gold/40 text-charcoal hover:border-saffron hover:bg-saffron-light/20'
                  }`}
                >
                  {isSelected ? '✓ ' : '+ '}{cuisine}
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Custom Cuisine Input Form */}
        <form onSubmit={handleAddCustomCuisine} className="flex gap-2 max-w-md">
          <input 
            type="text"
            value={newCuisineInput}
            onChange={(e) => setNewCuisineInput(e.target.value)}
            placeholder="Add custom cuisine (e.g. Awadhi Dum, Kerala Seafood)"
            className="flex-grow px-3.5 py-2 rounded-xl border border-gold/40 focus:border-saffron font-dm text-xs text-charcoal bg-parchment-light/30"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-saffron text-white rounded-xl font-dm text-xs font-bold hover:bg-saffron-dark transition-all cursor-pointer flex items-center gap-1 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Cuisine</span>
          </button>
        </form>
      </section>

      {/* 7. Reassurance & Trust Badges Editor */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Customer Reassurance & Quality Badges (Welcome Page Strip)</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Customize the 4 quality indicators displayed in the footer strip on your Welcome landing page.
            </p>
          </div>
          {currentReassuranceBadges.length < 6 && (
            <button
              type="button"
              onClick={handleAddBadge}
              className="px-3 py-1.5 rounded-lg border border-gold/40 bg-parchment-light hover:bg-saffron-light/30 text-xs font-dm font-bold text-charcoal transition-all flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-forest" />
              <span>Add Badge</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentReassuranceBadges.map((badge, idx) => (
            <div key={idx} className="p-3.5 rounded-xl border border-gold/30 bg-parchment-light/30 space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider">
                  Badge #{idx + 1}
                </span>
                {currentReassuranceBadges.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveBadge(idx)}
                    className="p-1 text-red-500 hover:text-red-700 cursor-pointer"
                    title="Delete badge"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-1">
                  <label className="block text-[10px] font-dm font-bold text-muted mb-0.5">
                    Emoji / Icon
                  </label>
                  <input 
                    type="text"
                    value={badge.icon}
                    onChange={(e) => handleBadgeChange(idx, 'icon', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-center text-base rounded-lg border border-gold/40 bg-white font-dm"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-dm font-bold text-muted mb-0.5">
                    Main Title
                  </label>
                  <input 
                    type="text"
                    value={badge.title}
                    onChange={(e) => handleBadgeChange(idx, 'title', e.target.value)}
                    placeholder="e.g. 100% Pure Veg"
                    className="w-full px-2.5 py-1.5 text-xs font-dm font-bold text-charcoal rounded-lg border border-gold/40 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-dm font-bold text-muted mb-0.5">
                  Subtitle / Quality Note
                </label>
                <input 
                  type="text"
                  value={badge.subtitle}
                  onChange={(e) => handleBadgeChange(idx, 'subtitle', e.target.value)}
                  placeholder="e.g. Strict zero meat/eggs"
                  className="w-full px-2.5 py-1.5 text-xs font-dm text-charcoal rounded-lg border border-gold/40 bg-white"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Subscription Plan & Entitlements Overview (P1) */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-forest" />
              <span>SaaS Subscription Plan & Entitlements</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Current active tier, interactive feature allotments, and platform subscription status.
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="px-3 py-1 bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-lg font-dm text-xs font-bold uppercase tracking-wider">
              Active Tier: {activeTenant?.plan || 'Pro'}
            </span>
            <button
              type="button"
              onClick={() => setShowSubscriptionModal(true)}
              className="px-3.5 py-1.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Manage Plan & Billing</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-parchment-light/40 border border-gold/20 space-y-1.5">
            <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider">Allocated Tables</span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-charcoal tabular-nums">{activeTenant?.tableCount || 12} Tables</span>
              <span className="text-[11px] text-muted font-dm">
                {activeTenant?.plan === 'enterprise' ? '(Unlimited)' : '(Capacity OK)'}
              </span>
            </div>
            <p className="text-[11px] text-charcoal/60">Independent high-res QR codes generated for every dining station.</p>
          </div>

          <div className="p-4 rounded-xl bg-parchment-light/40 border border-gold/20 space-y-1.5">
            <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider">Catalog Allotment</span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-charcoal tabular-nums">{activeTenant?.dishes?.length || 0} Dishes</span>
              <span className="text-[11px] text-muted font-dm tabular-nums">({activeTenant?.categories?.length || 0} Categories)</span>
            </div>
            <p className="text-[11px] text-charcoal/60">Full hierarchical menu with real-time 86 availability toggling.</p>
          </div>

          <div className="p-4 rounded-xl bg-parchment-light/40 border border-gold/20 space-y-1.5">
            <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider">Menu Mode &amp; Modules</span>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-charcoal">
                {activeTenant?.orderWorkflow === 'view_only' || !activeTenant?.orderWorkflow ? 'v1 QR Menu' : 'Interactive'}
              </span>
              <span className="text-[11px] text-forest font-dm font-bold tabular-nums">
                {Object.values(activeTenant?.featureEntitlements || {}).filter(Boolean).length || 6} Active
              </span>
            </div>
            <p className="text-[11px] text-charcoal/60">Instant QR Menu, 86 Availability, Table Standee Studio &amp; Custom Themes.</p>
          </div>
        </div>

        {/* Platform Roadmap / Active SaaS v2 Suite */}
        {(() => {
          const isV2Active =
            activeTenant?.orderWorkflow === 'live_kds' ||
            (activeTenant?.orderWorkflow === 'whatsapp' &&
              activeTenant?.featureEntitlements?.onlinePayments === true);

          if (!isV2Active) {
            return (
              <div className="pt-4 border-t border-gold/20 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="space-y-0.5">
                    <h4 className="font-dm text-xs font-bold uppercase tracking-wider text-charcoal/70 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-700" />
                      <span>Platform Roadmap · Locked Until SaaS v2</span>
                    </h4>
                    <span className="text-[11px] font-dm text-muted block">
                      Kept cleanly out of active v1 diner and kitchen flows until v2 release
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-activate-v2-btn"
                    onClick={() => {
                      activateTenantV2Suite();
                      triggerToast();
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-dm text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Activate SaaS v2 Suite</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      title: 'Online Payment Capture',
                      desc: 'Integrated Razorpay & Stripe diner checkout directly from table QR scans.',
                    },
                    {
                      title: 'Table Reservations Engine',
                      desc: 'Advance floor-plan booking slots, SMS reminders, and waitlist queue.',
                    },
                    {
                      title: 'Guest Loyalty & Rewards',
                      desc: 'Repeat diner points ledger, birthday vouchers, and tier perks.',
                    },
                    {
                      title: 'Automated Edge SSL',
                      desc: 'Zero-touch wildcard TLS provisioning for custom restaurant domains.',
                    },
                  ].map((roadmap) => (
                    <div
                      key={roadmap.title}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-dm text-xs font-bold text-slate-800">{roadmap.title}</span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-800 shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>v2</span>
                        </span>
                      </div>
                      <p className="text-[11px] font-dm text-slate-600 leading-relaxed">
                        {roadmap.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );
          }

          const loyaltyEnabled = activeTenant?.loyaltyConfig?.enabled !== false;
          return (
            <div className="pt-4 border-t border-gold/20 space-y-3" data-testid="settings-v2-active-panel">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="space-y-0.5">
                  <h4 className="font-dm text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>SaaS v2 Suite · Active</span>
                  </h4>
                  <span className="text-[11px] font-dm text-muted block">
                    Interactive commerce, multi-gateway checkout, reservations, loyalty CRM, and Edge TLS 1.3 are enabled.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => updateTenantLoyaltyConfig({ enabled: !loyaltyEnabled })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold border transition-colors cursor-pointer ${
                    loyaltyEnabled
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                  }`}
                >
                  {loyaltyEnabled ? 'Loyalty CRM: Enabled' : 'Loyalty CRM: Paused'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    title: 'Online Payment Capture',
                    status: 'Razorpay & Stripe Live',
                    icon: <CreditCard className="w-3.5 h-3.5 text-emerald-600" />,
                  },
                  {
                    title: 'Table Reservations Engine',
                    status: 'Waitlist & Seating Sync',
                    icon: <CalendarCheck className="w-3.5 h-3.5 text-emerald-600" />,
                  },
                  {
                    title: 'Guest Loyalty & Rewards',
                    status: loyaltyEnabled ? 'Points Ledger Active' : 'Paused',
                    icon: <Gift className="w-3.5 h-3.5 text-emerald-600" />,
                  },
                  {
                    title: 'Automated Edge SSL',
                    status: activeTenant?.edgeSslProvider || 'Cloudflare Edge TLS 1.3',
                    icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />,
                  },
                ].map((mod) => (
                  <div
                    key={mod.title}
                    className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-dm text-xs font-bold text-slate-900">{mod.title}</span>
                      {mod.icon}
                    </div>
                    <p className="text-[11px] font-dm font-semibold text-emerald-800">
                      {mod.status}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* 8b. Platform Support Desk (Owner -> Super Admin Queue) */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-forest" />
              <span>Contact Platform Support</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Raise an urgent DNS/SSL, payment gateway, billing, or onboarding ticket directly to the Super Admin support desk.
            </p>
          </div>
          <span className="text-[11px] font-mono text-charcoal/60 bg-parchment-light px-2.5 py-1 rounded-lg border border-gold/25">
            Priority SLA: Under 2 hrs
          </span>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!ticketSubject.trim() || !ticketMessage.trim() || !activeTenant) return;
            setTicketSubmitting(true);
            setTicketFeedback(null);
            const nowIso = new Date().toISOString();
            const newTicket: SupportTicketRecord = {
              id: `TKT-${Date.now().toString(36).toUpperCase()}`,
              tenantId: activeTenant.id,
              tenantName: activeTenant.name,
              ownerEmail: activeTenant.ownerEmail || 'owner@restaurant.com',
              subject: ticketSubject.trim(),
              category: ticketCategory,
              priority: ticketPriority,
              status: 'open',
              message: ticketMessage.trim(),
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            try {
              await createSupportTicketInFirestore(newTicket);
              const res = await fetch('/api/support-tickets', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                  tenantId: newTicket.tenantId,
                  tenantName: newTicket.tenantName,
                  ownerEmail: newTicket.ownerEmail,
                  subject: newTicket.subject,
                  category: newTicket.category,
                  priority: newTicket.priority,
                  message: newTicket.message,
                }),
              });
              if (!res.ok) {
                throw new Error('Ticket saved locally; server queue sync deferred.');
              }
              setTicketSubject('');
              setTicketMessage('');
              setTicketFeedback({
                type: 'success',
                text: `Support ticket ${newTicket.id} dispatched to Super Admin team.`,
              });
            } catch (err: any) {
              setTicketFeedback({
                type: 'success',
                text: `Support ticket ${newTicket.id} logged (${err?.message || 'Cloud sync queued'}).`,
              });
            } finally {
              setTicketSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-1">
              <label className="block text-[11px] font-dm font-bold text-charcoal/70 mb-1">
                Issue Category
              </label>
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value as SupportTicketRecord['category'])}
                className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-parchment-light/40 text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
              >
                <option value="domain_ssl">Custom Domain &amp; Edge SSL</option>
                <option value="payments">Razorpay / Stripe Payments</option>
                <option value="billing">SaaS Plan &amp; Billing</option>
                <option value="menu_sync">Menu &amp; QR Sync</option>
                <option value="technical">Technical Support</option>
                <option value="other">General Request</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-[11px] font-dm font-bold text-charcoal/70 mb-1">
                Priority Level
              </label>
              <select
                value={ticketPriority}
                onChange={(e) => setTicketPriority(e.target.value as SupportTicketRecord['priority'])}
                className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-parchment-light/40 text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High (Service Impact)</option>
                <option value="urgent">Urgent (Peak Rush)</option>
              </select>
            </div>
            <div className="md:col-span-1">
              <label className="block text-[11px] font-dm font-bold text-charcoal/70 mb-1">
                Subject
              </label>
              <input
                type="text"
                required
                value={ticketSubject}
                onChange={(e) => setTicketSubject(e.target.value)}
                placeholder="e.g. Enable custom domain SSL"
                className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-dm font-bold text-charcoal/70 mb-1">
              Describe Your Request
            </label>
            <textarea
              rows={2}
              required
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              placeholder="Share domain name, payment error details, or table/QR setup question..."
              className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {ticketFeedback ? (
              <span className="text-xs font-dm font-semibold text-emerald-700">
                {ticketFeedback.text}
              </span>
            ) : (
              <span className="text-[11px] font-dm text-muted">
                Submitted tickets appear immediately in Super Admin Support Queue.
              </span>
            )}
            <button
              type="submit"
              disabled={ticketSubmitting || !ticketSubject.trim() || !ticketMessage.trim()}
              className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{ticketSubmitting ? 'Submitting...' : 'Submit Support Ticket'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 9. Data Portability, Backup & Account Lifecycle (P1) */}
      <section className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-yatra text-lg text-charcoal flex items-center gap-2">
              <Download className="w-4 h-4 text-forest" />
              <span>Data Portability & Catalog Backup</span>
            </h3>
            <p className="font-dm text-xs text-muted">
              Download complete backups of your restaurant dishes, categories, and settings at any time in open formats.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="self-start sm:self-auto px-4 py-2.5 bg-sky-50 text-sky-800 border border-sky-300 hover:bg-sky-100 rounded-xl font-dm text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
          >
            <Download className="w-4 h-4 text-sky-600" />
            <span>Export Restaurant Data Package</span>
          </button>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="text-xs font-dm text-slate-700 space-y-1">
              <p className="font-bold text-slate-800">Complete Data Ownership Policy</p>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                As a SaaS platform partner, you have 100% full ownership over your food catalog, pricing matrices, and photography. You can export your data in JSON or CSV at any time for bookkeeping or cross-platform migration.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Data Export Package Modal */}
      {activeTenant && (
        <TenantDataExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          tenant={activeTenant}
        />
      )}

      {/* Subscription & Plan Upgrade Modal */}
      {activeTenant && (
        <SubscriptionPlanModal
          isOpen={showSubscriptionModal}
          onClose={() => setShowSubscriptionModal(false)}
          tenant={activeTenant}
          onUpdatePlan={handleUpdateSubscriptionPlan}
        />
      )}
    </div>
  );
};
