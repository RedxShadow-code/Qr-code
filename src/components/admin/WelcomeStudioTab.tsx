import React, { useState } from 'react';
import { getTenantDisplayName } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Upload, 
  Image as ImageIcon, 
  RotateCcw, 
  Check, 
  Eye, 
  Smartphone, 
  Monitor, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronUp, 
  Utensils, 
  Package, 
  Compass, 
  Calendar, 
  Globe, 
  QrCode, 
  Camera,
  ArrowRight, 
  CalendarCheck, 
  ShieldCheck, 
  ExternalLink,
  Layers,
  Palette,
  Sliders,
  Store,
  Info
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { useToast } from '../../context/ToastContext';
import { defaultWebsiteConfig, WelcomeQuickCardItem } from '../../data/websiteConfigDefaults';
import { BRAND_ASSETS } from '../../utils/brandAssets';

export const WelcomeStudioTab: React.FC = () => {
  const { 
    restaurantName, 
    updateRestaurantName, 
    restaurantTagline, 
    updateRestaurantTagline,
    logoUrl, 
    updateLogo, 
    resetLogo,
    websiteConfig, 
    updateWebsiteConfig,
    activeTenant,
    updateTenant
  } = useMenu();
  const { confirm } = useConfirmDialog();
  const { info: toastInfo } = useToast();

  // Local state for edits
  const currentWelcome = websiteConfig?.welcomeConfig || defaultWebsiteConfig.welcomeConfig!;
  
  const [activeSection, setActiveSection] = useState<'branding' | 'hero' | 'ctas' | 'cards' | 'badges' | 'footer'>('branding');
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form states initialized from context
  const [nameInput, setNameInput] = useState(restaurantName || activeTenant?.name || 'My Restaurant');
  const [taglineInput, setTaglineInput] = useState(currentWelcome.tagline || restaurantTagline || '');
  const [headlineInput, setHeadlineInput] = useState(currentWelcome.headline || restaurantName || '');
  const [logoInput, setLogoInput] = useState(logoUrl || '');
  
  // Table Prompt & QR Scanner
  const [showTablePrompt, setShowTablePrompt] = useState(currentWelcome.showTablePrompt !== false);
  const [tablePromptText, setTablePromptText] = useState(currentWelcome.tablePromptText || 'At a table? Tap to enter Table #');
  const [enableTableQrScanner, setEnableTableQrScanner] = useState(currentWelcome.enableTableQrScanner !== false && websiteConfig?.enableTableQrScanner !== false);

  // CTAs
  const [showPrimaryCta, setShowPrimaryCta] = useState(currentWelcome.showPrimaryCta !== false);
  const [primaryCtaText, setPrimaryCtaText] = useState(currentWelcome.primaryCtaText || 'Get Started');
  const [primaryCtaLink, setPrimaryCtaLink] = useState(currentWelcome.primaryCtaLink || '/menu');

  const [showSecondaryCta, setShowSecondaryCta] = useState(currentWelcome.showSecondaryCta !== false);
  const [secondaryCtaText, setSecondaryCtaText] = useState(currentWelcome.secondaryCtaText || 'Book a Table');
  const [secondaryCtaLink, setSecondaryCtaLink] = useState(currentWelcome.secondaryCtaLink || '/reserve');

  // Language switcher
  const [showLanguageToggle, setShowLanguageToggle] = useState(websiteConfig?.showLanguageToggle !== false);

  // Quick Cards
  const [quickCards, setQuickCards] = useState<WelcomeQuickCardItem[]>(
    currentWelcome.quickCards && currentWelcome.quickCards.length > 0 
      ? currentWelcome.quickCards 
      : defaultWebsiteConfig.welcomeConfig!.quickCards!
  );

  // Badges
  const [badges, setBadges] = useState<string[]>(
    currentWelcome.customBadges && currentWelcome.customBadges.length > 0
      ? currentWelcome.customBadges
      : ['Cooked Fresh Daily', 'Zero Wait QR Experience', 'Quality Ingredients']
  );
  const [newBadgeText, setNewBadgeText] = useState('');

  // Footer navigation
  const [footerCopyrightNotice, setFooterCopyrightNotice] = useState(currentWelcome.footerCopyrightNotice || 'QR Digital Menu Platform');
  const [showHeritageLink, setShowHeritageLink] = useState(currentWelcome.showHeritageLink !== false);
  const [showContactLink, setShowContactLink] = useState(currentWelcome.showContactLink !== false);
  const [showLegalLink, setShowLegalLink] = useState(currentWelcome.showLegalLink !== false);

  // Logo preset options
  const logoPresets = [
    { label: 'Food Bite Emblem', url: '/logo.png' },
    { label: 'Sattvic Thali Seal', url: BRAND_ASSETS.thaliHero },
    { label: 'Artisan Kitchen Seal', url: BRAND_ASSETS.kitchen },
    { label: 'Courtyard Arch', url: BRAND_ASSETS.entrance }
  ];

  // Save changes handler
  const handleSaveAll = () => {
    // 1. Update restaurant name
    updateRestaurantName(nameInput);
    if (activeTenant?.id) {
      updateTenant(activeTenant.id, { name: nameInput });
    }

    // 2. Update restaurant tagline
    updateRestaurantTagline(taglineInput);

    // 3. Update logo
    if (logoInput.trim()) {
      updateLogo(logoInput.trim());
    }

    // 4. Update website configuration with welcome studio parameters
    updateWebsiteConfig({
      showLanguageToggle,
      enableTableQrScanner,
      gatewaySubtitle: taglineInput,
      welcomeConfig: {
        headline: headlineInput || nameInput,
        tagline: taglineInput,
        showTablePrompt,
        tablePromptText,
        enableTableQrScanner,
        primaryCtaText,
        primaryCtaLink,
        showPrimaryCta,
        secondaryCtaText,
        secondaryCtaLink,
        showSecondaryCta,
        quickCards,
        customBadges: badges,
        footerCopyrightNotice,
        showHeritageLink,
        showContactLink,
        showLegalLink
      }
    });

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Reset to original defaults
  const handleResetDefaults = async () => {
    const confirmed = await confirm({
      title: 'Reset Welcome Settings',
      message: 'Reset welcome page settings to platform defaults?',
      confirmLabel: 'Reset Defaults',
      tone: 'warning',
    });
    if (!confirmed) return;
    toastInfo('Welcome settings reset to platform defaults. Click Save to apply.');
    const def = defaultWebsiteConfig.welcomeConfig!;
    const tenantFallbackName = activeTenant?.name || restaurantName || 'My Restaurant';
    setNameInput(tenantFallbackName);
    setTaglineInput(def.tagline || '');
    setHeadlineInput(def.headline || tenantFallbackName);
    setLogoInput('/logo.png');
    resetLogo();
    setShowTablePrompt(true);
    setTablePromptText(def.tablePromptText || '');
    setShowPrimaryCta(true);
    setPrimaryCtaText(def.primaryCtaText || 'Get Started');
    setPrimaryCtaLink(def.primaryCtaLink || '/menu');
    setShowSecondaryCta(true);
    setSecondaryCtaText(def.secondaryCtaText || 'Book a Table');
    setSecondaryCtaLink(def.secondaryCtaLink || '/reserve');
    setQuickCards(def.quickCards || []);
    setBadges(def.customBadges || []);
    setFooterCopyrightNotice(def.footerCopyrightNotice || 'QR Digital Menu Platform');
    setShowHeritageLink(true);
    setShowContactLink(true);
    setShowLegalLink(true);

    updateWebsiteConfig({
      showLanguageToggle: true,
      welcomeConfig: def
    });
    updateRestaurantName(tenantFallbackName);
  };

  // Quick card helpers
  const handleToggleCard = (id: string) => {
    setQuickCards(cards => cards.map(c => c.id === id ? { ...c, enabled: !c.enabled } : c));
  };

  const handleUpdateCard = (id: string, updates: Partial<WelcomeQuickCardItem>) => {
    setQuickCards(cards => cards.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const handleAddCard = () => {
    const newCard: WelcomeQuickCardItem = {
      id: `card-${Date.now()}`,
      title: 'New Service',
      subtitle: 'Describe service offering here',
      path: '/menu',
      enabled: true,
      iconName: 'Utensils'
    };
    setQuickCards([...quickCards, newCard]);
  };

  const handleDeleteCard = (id: string) => {
    setQuickCards(cards => cards.filter(c => c.id !== id));
  };

  // Badge helpers
  const handleAddBadge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBadgeText.trim()) return;
    if (!badges.includes(newBadgeText.trim())) {
      setBadges([...badges, newBadgeText.trim()]);
    }
    setNewBadgeText('');
  };

  const handleRemoveBadge = (badgeToRemove: string) => {
    setBadges(badges.filter(b => b !== badgeToRemove));
  };

  // Image upload simulation
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setLogoInput(result);
        updateLogo(result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Icon preview helper
  const renderCardIcon = (iconName: string) => {
    switch (iconName) {
      case 'Package': return <Package className="w-4 h-4 text-amber-700" />;
      case 'Compass': return <Compass className="w-4 h-4 text-forest" />;
      case 'Calendar': return <Calendar className="w-4 h-4 text-purple-700" />;
      case 'Sparkles': return <Sparkles className="w-4 h-4 text-gold" />;
      default: return <Utensils className="w-4 h-4 text-saffron" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header & Overview Bar */}
      <div className="bg-white rounded-2xl p-6 border border-gold/40 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-dm font-bold bg-saffron/10 text-saffron border border-saffron/20 uppercase tracking-wider">
              Centralized Welcome Studio
            </span>
            <span className="text-xs font-mono text-charcoal/50">v1.2</span>
          </div>
          <h2 className="font-yatra text-2xl text-forest-dark font-bold tracking-wide">
            Welcome Page & Restaurant Identity Studio
          </h2>
          <p className="text-sm font-dm text-charcoal/70 max-w-2xl mt-0.5">
            The single unified place to manage your restaurant brand name, upload your official logo, and edit the welcome landing screen section-by-section with live preview.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gold/50 bg-parchment hover:bg-gold/15 text-charcoal text-xs font-dm font-bold transition-all shadow-2xs hover:shadow-xs"
            title="Open Welcome Page in a new browser tab"
          >
            <Eye className="w-3.5 h-3.5 text-forest" />
            <span>View Live Site</span>
            <ExternalLink className="w-3 h-3 text-charcoal/50" />
          </a>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-charcoal/20 hover:border-charcoal/40 text-charcoal/70 hover:text-charcoal text-xs font-dm font-semibold transition-all"
            title="Reset to default template"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl font-dm font-bold text-xs shadow-sm transition-all cursor-pointer ${
              saveSuccess 
                ? 'bg-emerald-600 text-white' 
                : 'bg-forest hover:bg-forest-dark text-white shadow-forest/20'
            }`}
          >
            {saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved Successfully!</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-gold-light" />
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Two-Column Studio Layout: Left Controls, Right Real-time Device Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Section-by-Section Editor (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Section Navigation Tabs */}
          <div className="bg-white rounded-xl p-1.5 border border-gold/30 flex flex-wrap gap-1 shadow-2xs">
            {[
              { key: 'branding', label: '1. Brand & Logo', icon: Store },
              { key: 'hero', label: '2. Hero & Headline', icon: Palette },
              { key: 'ctas', label: '3. Action Buttons', icon: Sliders },
              { key: 'cards', label: '4. Quick Services', icon: Layers },
              { key: 'badges', label: '5. Trust Badges', icon: ShieldCheck },
              { key: 'footer', label: '6. Footer Nav', icon: Globe }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeSection === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveSection(tab.key as any)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-forest text-white shadow-xs' 
                      : 'text-charcoal/70 hover:text-charcoal hover:bg-parchment'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Section 1: Brand Identity & Logo Upload */}
          {activeSection === 'branding' && (
            <motion.div 
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 border border-gold/30 shadow-xs space-y-6"
            >
              <div className="border-b border-gold/20 pb-3">
                <h3 className="font-yatra text-lg text-forest-dark font-bold flex items-center gap-2">
                  <Store className="w-5 h-5 text-saffron" />
                  <span>Restaurant Identity & Official Logo</span>
                </h3>
                <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                  Configure your primary restaurant name and upload your logo mark. This applies across the welcome page, navbar, receipt headers, and QR codes.
                </p>
              </div>

              {/* Restaurant Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Restaurant Official Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    if (!headlineInput || headlineInput === nameInput) {
                      setHeadlineInput(e.target.value);
                    }
                  }}
                  placeholder="e.g. Your Restaurant Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal/20 focus:border-forest focus:ring-1 focus:ring-forest text-sm font-dm text-charcoal"
                />
                <p className="text-[11px] font-dm text-charcoal/50">
                  Displayed as the primary branding across all customer dining interfaces.
                </p>
              </div>

              {/* Logo Management Section */}
              <div className="space-y-3 pt-2 border-t border-gold/15">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Restaurant Logo Mark
                </label>
                
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-xl bg-parchment/60 border border-gold/30">
                  {/* Current Logo Preview */}
                  <div className="w-20 h-20 rounded-2xl bg-white border-2 border-gold/40 p-2 flex items-center justify-center shrink-0 shadow-xs relative group overflow-hidden">
                    <img 
                      src={logoInput || '/logo.png'} 
                      alt="Logo preview" 
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/logo.png';
                      }}
                    />
                  </div>

                  {/* Logo Actions & Inputs */}
                  <div className="flex-1 space-y-2.5 w-full">
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-gold/10 border border-gold/40 text-xs font-dm font-bold text-forest-dark rounded-xl cursor-pointer shadow-2xs hover:shadow-xs transition-all">
                        <Upload className="w-3.5 h-3.5 text-saffron" />
                        <span>Upload Custom Logo</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleImageFileChange} 
                          className="hidden" 
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          setLogoInput('/logo.png');
                          updateLogo('/logo.png');
                        }}
                        className="px-3 py-2 text-xs font-dm text-charcoal/60 hover:text-charcoal hover:bg-white rounded-xl border border-charcoal/20 transition-all"
                      >
                        Reset Logo
                      </button>
                    </div>

                    {/* Or URL input */}
                    <div className="space-y-1">
                      <span className="text-[11px] font-dm text-charcoal/60">Or enter an image web URL:</span>
                      <input
                        type="url"
                        value={logoInput}
                        onChange={(e) => setLogoInput(e.target.value)}
                        placeholder="https://example.com/logo.png"
                        className="w-full px-3 py-1.5 rounded-lg border border-charcoal/20 focus:border-forest text-xs font-mono text-charcoal"
                      />
                    </div>
                  </div>
                </div>

                {/* Preset Brand Logos */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-dm font-bold text-charcoal/70 uppercase tracking-wider">
                    Quick Sample Presets:
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {logoPresets.map(preset => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setLogoInput(preset.url);
                          updateLogo(preset.url);
                        }}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 text-xs font-dm transition-all ${
                          logoInput === preset.url 
                            ? 'border-forest bg-forest/5 text-forest font-bold shadow-2xs' 
                            : 'border-gold/30 bg-white hover:bg-parchment/60 text-charcoal/70'
                        }`}
                      >
                        <img src={preset.url} alt="" className="w-6 h-6 rounded-md object-contain border border-gold/20" />
                        <span className="truncate">{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tagline / Subtitle */}
              <div className="space-y-1.5 pt-2 border-t border-gold/15">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Brand Tagline & Welcome Subtitle
                </label>
                <textarea
                  rows={2}
                  value={taglineInput}
                  onChange={(e) => setTaglineInput(e.target.value)}
                  placeholder="Instant QR digital menu & table dining. Discover fresh culinary creations..."
                  className="w-full px-3.5 py-2 rounded-xl border border-charcoal/20 focus:border-forest text-xs font-dm text-charcoal leading-relaxed"
                />
                <p className="text-[11px] font-dm text-charcoal/50">
                  This descriptive tagline introduces your dining concept underneath the restaurant name.
                </p>
              </div>
            </motion.div>
          )}

          {/* Section 2: Hero & Headline Settings */}
          {activeSection === 'hero' && (
            <motion.div 
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 border border-gold/30 shadow-xs space-y-5"
            >
              <div className="border-b border-gold/20 pb-3">
                <h3 className="font-yatra text-lg text-forest-dark font-bold flex items-center gap-2">
                  <Palette className="w-5 h-5 text-saffron" />
                  <span>Welcome Hero & Screen Controls</span>
                </h3>
                <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                  Customize the central headline, table selection prompt, and language switch controls.
                </p>
              </div>

              {/* Main Headline */}
              <div className="space-y-1.5">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Welcome Hero Headline
                </label>
                <input
                  type="text"
                  value={headlineInput}
                  onChange={(e) => setHeadlineInput(e.target.value)}
                  placeholder="e.g. Welcome to Your Restaurant"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal/20 focus:border-forest text-sm font-dm text-charcoal"
                />
                <p className="text-[11px] font-dm text-charcoal/50">
                  Defaults to the restaurant name, or specify a custom display greeting.
                </p>
              </div>

              {/* Language Switcher Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-parchment/60 border border-gold/30">
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-saffron" />
                  <div>
                    <h4 className="text-xs font-dm font-bold text-charcoal">Show Language Toggle Switcher</h4>
                    <p className="text-[11px] font-dm text-charcoal/60">Enables guests to toggle between English and Hindi (हिन्दी)</p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={showLanguageToggle}
                  onChange={(e) => setShowLanguageToggle(e.target.checked)}
                  className="w-4 h-4 text-forest accent-forest rounded cursor-pointer"
                />
              </div>

              {/* Table Prompt Switcher */}
              <div className="space-y-3 p-4 rounded-xl bg-parchment/60 border border-gold/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-forest" />
                    <div>
                      <h4 className="text-xs font-dm font-bold text-charcoal">Table Number QR Prompt Pill</h4>
                      <p className="text-[11px] font-dm text-charcoal/60">Shows interactive seated table indicator / prompt for guests</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={showTablePrompt}
                    onChange={(e) => setShowTablePrompt(e.target.checked)}
                    className="w-4 h-4 text-forest accent-forest rounded cursor-pointer"
                  />
                </div>

                {showTablePrompt && (
                  <div className="pt-2 border-t border-gold/20">
                    <label className="block text-[11px] font-dm font-semibold text-charcoal/70 mb-1">
                      Prompt Button Text:
                    </label>
                    <input
                      type="text"
                      value={tablePromptText}
                      onChange={(e) => setTablePromptText(e.target.value)}
                      placeholder="At a table? Tap to enter Table #"
                      className="w-full px-3 py-1.5 rounded-lg border border-charcoal/20 focus:border-forest text-xs font-dm text-charcoal bg-white"
                    />
                  </div>
                )}
              </div>

              {/* Table QR Scanner Overlay Feature Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl border border-gold/30 bg-parchment/40">
                <div className="flex items-center gap-2.5">
                  <Camera className="w-4 h-4 text-saffron" />
                  <div>
                    <h4 className="text-xs font-dm font-bold text-charcoal">Customer Table QR Scanner Overlay</h4>
                    <p className="text-[11px] font-dm text-charcoal/60">
                      Show camera scanner button on welcome landing page so diners can scan table standees
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  id="welcome-enable-qr-scanner-toggle"
                  checked={enableTableQrScanner}
                  onChange={(e) => setEnableTableQrScanner(e.target.checked)}
                  className="w-4 h-4 text-forest accent-forest rounded cursor-pointer"
                />
              </div>
            </motion.div>
          )}

          {/* Section 3: Call-To-Action (CTA) Buttons */}
          {activeSection === 'ctas' && (
            <motion.div 
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 border border-gold/30 shadow-xs space-y-6"
            >
              <div className="border-b border-gold/20 pb-3">
                <h3 className="font-yatra text-lg text-forest-dark font-bold flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-saffron" />
                  <span>Call-to-Action (CTA) Buttons</span>
                </h3>
                <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                  Customize the primary and secondary conversion buttons that welcome visitors.
                </p>
              </div>

              {/* Primary CTA (Default: View Menu / Get Started) */}
              <div className="p-4 rounded-xl border border-gold/30 bg-parchment/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-forest" />
                    <span className="text-xs font-dm font-bold text-forest-dark uppercase tracking-wider">
                      Primary CTA (High-Priority Button)
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-dm text-charcoal/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPrimaryCta}
                      onChange={(e) => setShowPrimaryCta(e.target.checked)}
                      className="w-3.5 h-3.5 text-forest accent-forest rounded"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-dm font-semibold text-charcoal/70 mb-1">
                      Button Label:
                    </label>
                    <input
                      type="text"
                      value={primaryCtaText}
                      onChange={(e) => setPrimaryCtaText(e.target.value)}
                      placeholder="e.g. View Digital Menu"
                      className="w-full px-3 py-1.5 rounded-lg border border-charcoal/20 focus:border-forest text-xs font-dm text-charcoal bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-dm font-semibold text-charcoal/70 mb-1">
                      Target Route / Link:
                    </label>
                    <input
                      type="text"
                      value={primaryCtaLink}
                      onChange={(e) => setPrimaryCtaLink(e.target.value)}
                      placeholder="/menu"
                      className="w-full px-3 py-1.5 rounded-lg border border-charcoal/20 focus:border-forest text-xs font-mono text-charcoal bg-white"
                    />
                  </div>
                </div>
              </div>

              {/* Secondary CTA (Default: Book a Table) */}
              <div className="p-4 rounded-xl border border-gold/30 bg-parchment/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-saffron" />
                    <span className="text-xs font-dm font-bold text-saffron-dark uppercase tracking-wider">
                      Secondary CTA (Reservation / Direct Action)
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs font-dm text-charcoal/80 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showSecondaryCta}
                      onChange={(e) => setShowSecondaryCta(e.target.checked)}
                      className="w-3.5 h-3.5 text-forest accent-forest rounded"
                    />
                    <span>Visible</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-dm font-semibold text-charcoal/70 mb-1">
                      Button Label:
                    </label>
                    <input
                      type="text"
                      value={secondaryCtaText}
                      onChange={(e) => setSecondaryCtaText(e.target.value)}
                      placeholder="e.g. Book a Table"
                      className="w-full px-3 py-1.5 rounded-lg border border-charcoal/20 focus:border-forest text-xs font-dm text-charcoal bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-dm font-semibold text-charcoal/70 mb-1">
                      Target Route / Link:
                    </label>
                    <input
                      type="text"
                      value={secondaryCtaLink}
                      onChange={(e) => setSecondaryCtaLink(e.target.value)}
                      placeholder="/reserve"
                      className="w-full px-3 py-1.5 rounded-lg border border-charcoal/20 focus:border-forest text-xs font-mono text-charcoal bg-white"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Section 4: Quick Services Exploration Cards */}
          {activeSection === 'cards' && (
            <motion.div 
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 border border-gold/30 shadow-xs space-y-5"
            >
              <div className="border-b border-gold/20 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-yatra text-lg text-forest-dark font-bold flex items-center gap-2">
                    <Layers className="w-5 h-5 text-saffron" />
                    <span>Quick Services Exploration Cards</span>
                  </h3>
                  <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                    Cards that help visitors jump directly to Menu, Office Boxes, or Heritage pages.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCard}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-forest/10 hover:bg-forest/20 text-forest font-dm font-bold text-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Card</span>
                </button>
              </div>

              {/* Cards List */}
              <div className="space-y-3">
                {quickCards.map((card, idx) => (
                  <div 
                    key={card.id}
                    className="p-4 rounded-xl border border-gold/30 bg-parchment/30 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-forest/10 text-forest text-xs font-mono font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-dm font-bold text-charcoal">{card.title}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1 text-xs font-dm text-charcoal/70 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={card.enabled !== false}
                            onChange={() => handleToggleCard(card.id)}
                            className="w-3.5 h-3.5 text-forest accent-forest rounded"
                          />
                          <span>Active</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleDeleteCard(card.id)}
                          className="p-1 text-charcoal/40 hover:text-red-600 transition-colors"
                          title="Delete card"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-dm font-semibold text-charcoal/60 mb-0.5">Title</label>
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => handleUpdateCard(card.id, { title: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-charcoal/20 text-xs font-dm text-charcoal bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-dm font-semibold text-charcoal/60 mb-0.5">Subtitle</label>
                        <input
                          type="text"
                          value={card.subtitle}
                          onChange={(e) => handleUpdateCard(card.id, { subtitle: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-charcoal/20 text-xs font-dm text-charcoal bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-dm font-semibold text-charcoal/60 mb-0.5">Link Path</label>
                        <input
                          type="text"
                          value={card.path}
                          onChange={(e) => handleUpdateCard(card.id, { path: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-charcoal/20 text-xs font-mono text-charcoal bg-white"
                        />
                      </div>
                    </div>

                    {/* Icon selector */}
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-dm text-charcoal/60">Card Icon:</span>
                      {['Utensils', 'Package', 'Compass', 'Calendar', 'Sparkles'].map(iconName => (
                        <button
                          key={iconName}
                          type="button"
                          onClick={() => handleUpdateCard(card.id, { iconName })}
                          className={`px-2 py-1 rounded-md text-[11px] font-dm flex items-center gap-1 border transition-all ${
                            card.iconName === iconName 
                              ? 'border-forest bg-forest/10 text-forest font-bold' 
                              : 'border-charcoal/20 bg-white text-charcoal/70 hover:bg-parchment'
                          }`}
                        >
                          {renderCardIcon(iconName)}
                          <span>{iconName}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Section 5: Trust Badges */}
          {activeSection === 'badges' && (
            <motion.div 
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 border border-gold/30 shadow-xs space-y-5"
            >
              <div className="border-b border-gold/20 pb-3">
                <h3 className="font-yatra text-lg text-forest-dark font-bold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-saffron" />
                  <span>Trust & Heritage Reassurance Badges</span>
                </h3>
                <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                  Pill-shaped badges highlighting hygiene, fresh cooking, and authentic Sattvic traditions.
                </p>
              </div>

              {/* Badges List */}
              <div className="space-y-2">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Current Badges
                </label>
                <div className="flex flex-wrap gap-2">
                  {badges.map((badgeText, idx) => (
                    <div 
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-parchment border border-gold/40 text-xs font-dm font-medium text-charcoal shadow-2xs"
                    >
                      <Sparkles className="w-3 h-3 text-gold" />
                      <span>{badgeText}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBadge(badgeText)}
                        className="ml-1 text-charcoal/40 hover:text-red-500 font-bold"
                        title="Remove badge"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Badge Form */}
              <form onSubmit={handleAddBadge} className="flex gap-2 pt-2 border-t border-gold/15">
                <input
                  type="text"
                  value={newBadgeText}
                  onChange={(e) => setNewBadgeText(e.target.value)}
                  placeholder="e.g. 100% Desi Ghee Preparation"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-charcoal/20 focus:border-forest text-xs font-dm text-charcoal"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm font-bold text-xs flex items-center gap-1 shadow-2xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Badge</span>
                </button>
              </form>
            </motion.div>
          )}

          {/* Section 6: Footer & Legal Navigation */}
          {activeSection === 'footer' && (
            <motion.div 
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 border border-gold/30 shadow-xs space-y-5"
            >
              <div className="border-b border-gold/20 pb-3">
                <h3 className="font-yatra text-lg text-forest-dark font-bold flex items-center gap-2">
                  <Globe className="w-5 h-5 text-saffron" />
                  <span>Welcome Page Footer & Security Links</span>
                </h3>
                <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                  Control the footer copyright text and optional links displayed to your guests.
                </p>
              </div>

              {/* Copyright Notice */}
              <div className="space-y-1.5">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Copyright Notice Text
                </label>
                <input
                  type="text"
                  value={footerCopyrightNotice}
                  onChange={(e) => setFooterCopyrightNotice(e.target.value)}
                  placeholder="QR Digital Menu Platform"
                  className="w-full px-3.5 py-2 rounded-xl border border-charcoal/20 focus:border-forest text-xs font-dm text-charcoal"
                />
                <p className="text-[11px] font-dm text-charcoal/50">
                  Appears after the restaurant name in: © {new Date().getFullYear()} {nameInput} • [Notice]
                </p>
              </div>

              {/* Link Toggles */}
              <div className="space-y-2 pt-2 border-t border-gold/15">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-charcoal/80">
                  Footer Navigation Links Visibility
                </label>

                <div className="space-y-2">
                  <label className="flex items-center justify-between p-3 rounded-xl bg-parchment/40 border border-gold/20 cursor-pointer">
                    <span className="text-xs font-dm font-medium text-charcoal">Heritage & Story Link (/heritage)</span>
                    <input
                      type="checkbox"
                      checked={showHeritageLink}
                      onChange={(e) => setShowHeritageLink(e.target.checked)}
                      className="w-4 h-4 text-forest accent-forest rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-parchment/40 border border-gold/20 cursor-pointer">
                    <span className="text-xs font-dm font-medium text-charcoal">Contact & Map Link (/contact)</span>
                    <input
                      type="checkbox"
                      checked={showContactLink}
                      onChange={(e) => setShowContactLink(e.target.checked)}
                      className="w-4 h-4 text-forest accent-forest rounded"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl bg-parchment/40 border border-gold/20 cursor-pointer">
                    <span className="text-xs font-dm font-medium text-charcoal">Privacy & Legal Link (/legal)</span>
                    <input
                      type="checkbox"
                      checked={showLegalLink}
                      onChange={(e) => setShowLegalLink(e.target.checked)}
                      className="w-4 h-4 text-forest accent-forest rounded"
                    />
                  </label>
                </div>
              </div>

              {/* Security Notice on Staff Access */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs font-dm text-amber-900 flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">Staff Access Security:</strong> The prominent Staff Portal button has been completely removed from the public website header. Staff access is now protected and only accessible via direct URL (/admin) or the discreet footer lock link.
                </div>
              </div>
            </motion.div>
          )}

        </div>

        {/* Right Column: Live Interactive Device Preview Simulator (5 cols) */}
        <div className="lg:col-span-5 sticky top-24 space-y-3">
          {/* Simulator Bar */}
          <div className="bg-white rounded-xl p-3 border border-gold/30 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-dm font-bold text-forest-dark uppercase tracking-wider">
                Live Guest Preview
              </span>
            </div>

            <div className="flex items-center gap-1 bg-parchment p-1 rounded-lg border border-gold/20">
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`px-2.5 py-1 rounded-md text-xs font-dm flex items-center gap-1 transition-all ${
                  previewMode === 'mobile' 
                    ? 'bg-forest text-white font-bold shadow-2xs' 
                    : 'text-charcoal/60 hover:text-charcoal'
                }`}
                title="Mobile QR Scanner View (375px)"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`px-2.5 py-1 rounded-md text-xs font-dm flex items-center gap-1 transition-all ${
                  previewMode === 'desktop' 
                    ? 'bg-forest text-white font-bold shadow-2xs' 
                    : 'text-charcoal/60 hover:text-charcoal'
                }`}
                title="Tablet / Desktop View"
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
            </div>
          </div>

          {/* Interactive Mockup Container */}
          <div className={`mx-auto bg-parchment rounded-3xl border-4 border-charcoal/80 shadow-xl overflow-hidden transition-all duration-300 ${
            previewMode === 'mobile' ? 'max-w-[340px] text-center' : 'w-full text-center'
          }`}>
            {/* Phone Notch/Speaker simulation */}
            {previewMode === 'mobile' && (
              <div className="h-5 bg-charcoal/80 flex items-center justify-center">
                <div className="w-16 h-1 rounded-full bg-charcoal/40"></div>
              </div>
            )}

            {/* Mockup Screen Viewport */}
            <div className="p-4 space-y-4 max-h-[580px] overflow-y-auto">
              {/* Mockup Header */}
              <div className="flex items-center justify-between border-b border-gold/20 pb-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-[10px] font-dm font-bold text-forest-dark uppercase">Pure Vegetarian</span>
                </div>
                {showLanguageToggle && (
                  <div className="px-2 py-0.5 rounded-full border border-gold/30 bg-white text-[10px] font-dm font-bold text-charcoal">
                    EN / हिन्दी
                  </div>
                )}
              </div>

              {/* Mockup Logo */}
              <div className="flex justify-center pt-2">
                <div className="w-16 h-16 rounded-full bg-white border-2 border-gold/40 p-1.5 shadow-xs flex items-center justify-center">
                  <img 
                    src={logoInput || '/logo.png'} 
                    alt="" 
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/logo.png';
                    }}
                  />
                </div>
              </div>

              {/* Mockup Table Prompt */}
              {showTablePrompt && (
                <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-gold/30 text-[10px] font-dm text-charcoal/70 shadow-2xs">
                  <QrCode className="w-3 h-3 text-saffron" />
                  <span>{tablePromptText}</span>
                </div>
              )}

              {/* Mockup Titles */}
              <div className="space-y-1">
                <h3 className="font-yatra text-xl text-forest-dark font-bold leading-tight">
                  {headlineInput || nameInput || getTenantDisplayName(activeTenant, restaurantName)}
                </h3>
                <p className="text-[11px] font-dm text-charcoal/70 leading-relaxed px-2 line-clamp-3">
                  {taglineInput || 'Instant QR digital menu & table dining. Discover fresh culinary creations...'}
                </p>
              </div>

              {/* Mockup CTAs */}
              <div className="space-y-2 pt-1">
                {showPrimaryCta && (
                  <div className="w-full py-2.5 px-4 rounded-xl bg-forest text-white font-dm font-bold text-xs flex items-center justify-center gap-2 shadow-sm">
                    <Utensils className="w-3.5 h-3.5 text-gold-light" />
                    <span>{primaryCtaText}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-gold-light" />
                  </div>
                )}
                {showSecondaryCta && (
                  <div className="w-full py-2 px-4 rounded-xl bg-white border border-gold/40 text-forest-dark font-dm font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs">
                    <CalendarCheck className="w-3.5 h-3.5 text-forest" />
                    <span>{secondaryCtaText}</span>
                  </div>
                )}
              </div>

              {/* Mockup Quick Cards */}
              {quickCards.filter(c => c.enabled !== false).length > 0 && (
                <div className="pt-2 border-t border-gold/15 space-y-1.5">
                  <div className="text-[9px] font-dm font-bold uppercase tracking-widest text-charcoal/50">
                    Quick Services
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {quickCards.filter(c => c.enabled !== false).slice(0, 3).map(card => (
                      <div 
                        key={card.id}
                        className="p-2 rounded-xl bg-white/90 border border-gold/30 flex items-center gap-2 text-left shadow-2xs"
                      >
                        <div className="w-7 h-7 rounded-lg bg-saffron/10 flex items-center justify-center shrink-0">
                          {renderCardIcon(card.iconName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-dm font-bold text-charcoal truncate">{card.title}</div>
                          <div className="text-[9px] font-dm text-charcoal/50 truncate">{card.subtitle}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mockup Badges */}
              {badges.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1 pt-1">
                  {badges.slice(0, 2).map((b, i) => (
                    <span key={i} className="text-[9px] font-dm px-2 py-0.5 rounded-full bg-white/70 border border-gold/20 text-charcoal/60">
                      ✨ {b}
                    </span>
                  ))}
                </div>
              )}

              {/* Mockup Footer */}
              <div className="pt-2 border-t border-gold/20 text-[9px] font-dm text-charcoal/50 flex flex-col items-center gap-1">
                <span>© {new Date().getFullYear()} {nameInput} • {footerCopyrightNotice}</span>
                <div className="flex items-center gap-2 text-charcoal/40">
                  {showHeritageLink && <span>Story</span>}
                  {showContactLink && <span>Contact</span>}
                  {showLegalLink && <span>Legal</span>}
                </div>
              </div>
            </div>
          </div>
          
          <div className="text-center text-xs font-dm text-charcoal/50">
            Real-time preview refreshes instantaneously as you edit the settings on the left.
          </div>
        </div>

      </div>
    </div>
  );
};
