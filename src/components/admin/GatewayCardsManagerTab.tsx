import React, { useState, useRef } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Upload, 
  Trash2, 
  Plus, 
  Check, 
  Image as ImageIcon, 
  ExternalLink, 
  Layers, 
  RotateCcw, 
  Eye, 
  CheckCircle2, 
  ArrowRight,
  Edit3,
  Sliders,
  Compass,
  Utensils,
  Package,
  CalendarCheck,
  Home as HomeIcon,
  Globe,
  Tag,
  Palette,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  ShoppingBag,
  QrCode,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { useMenu, GatewayCardOption, defaultGatewayCards } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { BRAND_ASSETS } from '../../utils/brandAssets';

export const GatewayCardsManagerTab: React.FC = () => {
  const { 
    activeTenant,
    restaurantName, 
    updateRestaurantName,
    restaurantTagline,
    updateRestaurantTagline,
    gatewayCards, 
    updateGatewayCard, 
    addGatewayCard, 
    deleteGatewayCard, 
    resetGatewayCards,
    websiteConfig,
    updateWebsiteConfig,
    photoLibrary,
    addToPhotoLibrary
  } = useMenu();
  const { confirm } = useConfirmDialog();

  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [activePhotoLibraryTarget, setActivePhotoLibraryTarget] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingForCardId, setUploadingForCardId] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, cardId: string) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const uploadedUrl = reader.result;
          updateGatewayCard(cardId, { image: uploadedUrl });
          addToPhotoLibrary({ 
            url: uploadedUrl, 
            title: `${file.name.replace(/\.[^/.]+$/, "")} (Gateway)`, 
            category: 'Gateway Card' 
          });
          showFeedback(`✅ Image updated for card successfully!`);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateNewCard = () => {
    const newCardData: Omit<GatewayCardOption, 'id'> = {
      title: 'New Dining Experience',
      hindiTitle: 'नया अनुभव',
      badge: 'Special Experience',
      subtitle: 'Experience sattvic dining',
      description: 'Hand-crafted culinary experience rooted in authentic Indian traditions.',
      highlights: ['100% Sattvic', 'Pure A2 Ghee', 'Fresh Daily'],
      image: BRAND_ASSETS.thaliHero,
      path: '/menu',
      btnText: 'Explore Now',
      enabled: true,
      accentColor: 'from-amber-700/80 to-amber-900/90',
      themeBorder: 'border-gold/40 hover:border-saffron',
      themeBg: 'hover:bg-saffron-light/20'
    };
    addGatewayCard(newCardData);
    showFeedback('✨ New Gateway Card added!');
  };

  const currentCards = gatewayCards && gatewayCards.length > 0 ? gatewayCards : defaultGatewayCards;

  return (
    <div className="space-y-8 select-none">
      
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-3xl border border-gold/40 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-bold border border-saffron/20 shadow-xs">
            <Layers className="w-3.5 h-3.5" />
            <span>QR Scan Gateway CMS & Visual Controller</span>
          </div>
          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            QR Gateway Landing Cards & Branding Manager
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/80 max-w-2xl">
            Update the kitchen name, welcome headings, and the 4 option cards shown when guests scan the table QR code. Every image, text, badge, and redirection is 100% editable in real time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              const ok = await confirm({
                title: 'Reset Gateway Cards',
                message: 'Reset all Gateway Cards to their default configuration?',
                confirmLabel: 'Reset Cards',
                tone: 'warning',
              });
              if (ok) {
                resetGatewayCards();
                showFeedback('🔄 Gateway Cards reset to defaults!');
              }
            }}
            className="px-4 py-2.5 rounded-2xl bg-parchment text-charcoal text-xs font-dm font-bold hover:bg-gold/20 transition-all flex items-center gap-2 cursor-pointer shadow-xs border border-gold/40"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset to Defaults</span>
          </button>

          <a
            href={`/welcome?tenant=${encodeURIComponent(getTenantSlug(activeTenant))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-2xl bg-forest text-white text-xs font-dm font-bold hover:bg-forest-dark transition-all flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <ExternalLink className="w-4 h-4" />
            <span>View Live Customer Gateway</span>
          </a>
        </div>
      </div>

      {/* Feedback Toast */}
      <AnimatePresence>
        {feedbackMsg && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 rounded-2xl bg-forest text-white text-sm font-dm font-bold flex items-center gap-2 shadow-md border border-gold"
          >
            <CheckCircle2 className="w-5 h-5 text-gold" />
            <span>{feedbackMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 1: Kitchen Name & Welcome Heading CMS */}
      <div className="bg-white p-6 rounded-3xl border border-gold/40 shadow-sm space-y-6">
        <div className="border-b border-gold/20 pb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-saffron" />
            <h3 className="font-yatra text-xl text-forest-dark">
              1. Kitchen Name & Gateway Headline Controller
            </h3>
          </div>
          <span className="text-xs font-dm text-muted">Updates entire website in real time</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Restaurant / Kitchen Name */}
          <div className="space-y-2">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Kitchen / Restaurant Name
            </label>
            <input
              type="text"
              value={restaurantName || ''}
              onChange={(e) => updateRestaurantName(e.target.value)}
              placeholder="e.g. Your Restaurant Name"
              className="w-full px-4 py-2.5 rounded-2xl border border-gold/40 bg-parchment-light focus:outline-none focus:ring-2 focus:ring-saffron text-sm font-yatra text-forest-dark"
            />
            <p className="text-[11px] font-dm text-muted">
              Appears in Navigation bar, Footer, QR Standees, WhatsApp orders, and Gateway top bar.
            </p>
          </div>

          {/* Restaurant Tagline */}
          <div className="space-y-2">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Kitchen Tagline / Philosophy Slogan
            </label>
            <input
              type="text"
              value={restaurantTagline || ''}
              onChange={(e) => updateRestaurantTagline(e.target.value)}
              placeholder="e.g. Sattvic Food. Pure Soul."
              className="w-full px-4 py-2.5 rounded-2xl border border-gold/40 bg-parchment-light focus:outline-none focus:ring-2 focus:ring-saffron text-sm font-dm font-medium text-charcoal"
            />
            <p className="text-[11px] font-dm text-muted">
              Appears under the logo and in footer philosophy quotes.
            </p>
          </div>

          {/* Gateway Title */}
          <div className="space-y-2">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Gateway Page Main Title
            </label>
            <input
              type="text"
              value={websiteConfig.gatewayTitle || ''}
              onChange={(e) => updateWebsiteConfig({ gatewayTitle: e.target.value })}
              placeholder={`e.g. Welcome to ${getTenantDisplayName(activeTenant, restaurantName)}`}
              className="w-full px-4 py-2.5 rounded-2xl border border-gold/40 bg-parchment-light focus:outline-none focus:ring-2 focus:ring-saffron text-sm font-yatra text-forest-dark"
            />
          </div>

          {/* Gateway Subtitle */}
          <div className="space-y-2">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Gateway Page Subtitle
            </label>
            <input
              type="text"
              value={websiteConfig.gatewaySubtitle || ''}
              onChange={(e) => updateWebsiteConfig({ gatewaySubtitle: e.target.value })}
              placeholder="e.g. Select an experience below to begin your Sattvic culinary journey..."
              className="w-full px-4 py-2.5 rounded-2xl border border-gold/40 bg-parchment-light focus:outline-none focus:ring-2 focus:ring-saffron text-sm font-cormorant italic text-charcoal"
            />
          </div>
        </div>
      </div>

      {/* Section 2: User-Facing Visual Modules & Feature Switches (ON / OFF Toggles) */}
      <div className="bg-white p-6 rounded-3xl border border-gold/40 shadow-sm space-y-6">
        <div className="border-b border-gold/20 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-saffron" />
            <div>
              <h3 className="font-yatra text-xl text-forest-dark">
                2. User-Facing Page Features & Module Switches (ON / OFF)
              </h3>
              <p className="text-xs font-dm text-muted">
                Easily show or hide specific interface elements and widgets across the customer-facing Gateway & Menu pages.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-dm bg-saffron-light text-saffron-dark px-3 py-1 rounded-full font-bold self-start sm:self-center border border-saffron/20">
            Real-time Instant Sync
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {/* Switch 1: Quick Search Bar on Welcome Page */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-amber-100 text-amber-900">
                    <Search className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Quick Dish Search Bar
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showGatewaySearch === true ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showGatewaySearch === true ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Renders a fast dish search input directly below the headline on the Welcome Gateway page.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = !(websiteConfig.showGatewaySearch === true);
                updateWebsiteConfig({ showGatewaySearch: nextVal });
                showFeedback(`Quick Dish Search Bar ${nextVal ? 'enabled' : 'disabled'} on Welcome page!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showGatewaySearch === true
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showGatewaySearch === true ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 2: Trust & Reassurance Badges */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-emerald-100 text-emerald-900">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Trust & Purity Badges
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showReassuranceBadges !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showReassuranceBadges !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Displays 4 key purity and culinary guarantees (100% Ahimsa, Zero Onion/Garlic, Pure Desi Ghee).
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showReassuranceBadges === false ? true : false;
                updateWebsiteConfig({ showReassuranceBadges: nextVal });
                showFeedback(`Reassurance Badges ${nextVal ? 'enabled' : 'disabled'} on Welcome page!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showReassuranceBadges !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showReassuranceBadges !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 3: Today's Chef Specialties Teaser */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-orange-100 text-orange-900">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Chef Specialties Carousel
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showFeaturedSpecialties !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showFeaturedSpecialties !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Highlights 3 top signature dishes with direct shortcut cards to the digital menu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showFeaturedSpecialties === false ? true : false;
                updateWebsiteConfig({ showFeaturedSpecialties: nextVal });
                showFeedback(`Today's Chef Specialties ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showFeaturedSpecialties !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showFeaturedSpecialties !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 4: Gateway View Mode Switcher */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-purple-100 text-purple-900">
                    <Layers className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Grid / Showcase View Switcher
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showGatewayViewSwitcher !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showGatewayViewSwitcher !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Allows guests to toggle between compact 2-column Grid and rich Showcase list cards.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showGatewayViewSwitcher === false ? true : false;
                updateWebsiteConfig({ showGatewayViewSwitcher: nextVal });
                showFeedback(`Gateway View Switcher ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showGatewayViewSwitcher !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showGatewayViewSwitcher !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 5: Dining Table QR Banner */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-blue-100 text-blue-900">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Table QR Detection Banner
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showTableScanBanner !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showTableScanBanner !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Shows the green "Seated at Table #" bar at the top of pages when table QR is scanned.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showTableScanBanner === false ? true : false;
                updateWebsiteConfig({ showTableScanBanner: nextVal });
                showFeedback(`Table QR Banner ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showTableScanBanner !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showTableScanBanner !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 6: Dietary & Availability Filters */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-teal-100 text-teal-900">
                    <Tag className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Dietary Quick Filters
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showDietaryFilterToggles !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showDietaryFilterToggles !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Presents quick filter pills (Zero Onion Garlic, Jain-Friendly, Vegan, In-Stock) on digital menu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showDietaryFilterToggles === false ? true : false;
                updateWebsiteConfig({ showDietaryFilterToggles: nextVal });
                showFeedback(`Dietary Quick Filters ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showDietaryFilterToggles !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showDietaryFilterToggles !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 7: Language Switcher */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-indigo-100 text-indigo-900">
                    <Globe className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Language Switcher (EN / HI)
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showLanguageToggle !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showLanguageToggle !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Header toggle button allowing customers to seamlessly swap between English and Hindi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showLanguageToggle === false ? true : false;
                updateWebsiteConfig({ showLanguageToggle: nextVal });
                showFeedback(`Language Switcher ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showLanguageToggle !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showLanguageToggle !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 8: Cart & Ordering Button */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-pink-100 text-pink-900">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Cart & Order Drawer Icon
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showCartButton !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showCartButton !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Floating shopping bag icon in navigation bar for item accumulation and fast checkout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showCartButton === false ? true : false;
                updateWebsiteConfig({ showCartButton: nextVal });
                showFeedback(`Cart Icon ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showCartButton !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showCartButton !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

          {/* Switch 9: Live WhatsApp Order Tracker */}
          <div className="p-4 rounded-2xl border border-gold/30 bg-parchment-light/50 flex flex-col justify-between space-y-3 hover:border-gold transition-all">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-yellow-100 text-yellow-900">
                    <Compass className="w-4 h-4" />
                  </div>
                  <span className="font-dm font-bold text-xs text-charcoal">
                    Order Tracker Button
                  </span>
                </div>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  websiteConfig.showOrderTracker !== false ? 'bg-forest/15 text-forest-dark' : 'bg-stone-200 text-stone-600'
                }`}>
                  {websiteConfig.showOrderTracker !== false ? 'ON' : 'OFF'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted leading-relaxed">
                Direct compass trigger in navigation bar for guests to check their real-time dispatch progress.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = websiteConfig.showOrderTracker === false ? true : false;
                updateWebsiteConfig({ showOrderTracker: nextVal });
                showFeedback(`Order Tracker ${nextVal ? 'enabled' : 'disabled'}!`);
              }}
              className={`w-full py-2 px-3 rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                websiteConfig.showOrderTracker !== false
                  ? 'bg-forest text-white shadow-xs hover:bg-forest-dark'
                  : 'bg-white text-charcoal border border-gold/40 hover:bg-stone-50'
              }`}
            >
              {websiteConfig.showOrderTracker !== false ? (
                <>
                  <ToggleRight className="w-4 h-4 text-gold-light" />
                  <span>Enabled (Click to Turn OFF)</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-4 h-4 text-stone-400" />
                  <span>Disabled (Click to Turn ON)</span>
                </>
              )}
            </button>
          </div>

        </div>
      </div>

      {/* Section 3: Gateway Option Cards Management */}
      <div className="bg-white p-6 rounded-3xl border border-gold/40 shadow-sm space-y-6">
        <div className="border-b border-gold/20 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-5 h-5 text-forest" />
            <h3 className="font-yatra text-xl text-forest-dark">
              3. Gateway Option Cards ({currentCards.length} Cards Configured)
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateNewCard}
              className="px-4 py-2 rounded-xl bg-saffron text-white text-xs font-dm font-bold hover:bg-saffron-dark transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Custom Card</span>
            </button>
          </div>
        </div>

        {/* Hidden File Input for Image Upload */}
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (uploadingForCardId) {
              handleFileUpload(e, uploadingForCardId);
            }
          }}
        />

        {/* Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {currentCards.map((card, idx) => {
            const isEditing = editingCardId === card.id;

            return (
              <div 
                key={card.id}
                className={`rounded-3xl border-2 transition-all p-5 space-y-4 ${
                  card.enabled !== false 
                    ? 'bg-parchment-light/40 border-gold/50 shadow-xs' 
                    : 'bg-stone-100 border-stone-300 opacity-60'
                }`}
              >
                {/* Card Header with Status & Action Buttons */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-full bg-forest text-white font-dm text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <h4 className="font-yatra text-lg text-forest-dark">
                      {card.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Enable / Disable Toggle */}
                    <button
                      type="button"
                      onClick={() => {
                        updateGatewayCard(card.id, { enabled: card.enabled === false ? true : false });
                        showFeedback(`Card "${card.title}" ${card.enabled === false ? 'enabled' : 'disabled'}`);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-dm font-bold transition-all cursor-pointer border ${
                        card.enabled !== false 
                          ? 'bg-forest/10 text-forest border-forest/30 hover:bg-forest/20' 
                          : 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100'
                      }`}
                    >
                      {card.enabled !== false ? '● Active' : '○ Disabled'}
                    </button>

                    {/* Popular Badge Toggle */}
                    <button
                      type="button"
                      onClick={() => {
                        updateGatewayCard(card.id, { isPopular: !card.isPopular });
                        showFeedback(`"Popular" tag toggled for ${card.title}`);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-dm font-bold transition-all cursor-pointer border ${
                        card.isPopular 
                          ? 'bg-saffron text-white border-saffron shadow-xs' 
                          : 'bg-white text-charcoal/60 border-gold/40 hover:bg-gold/10'
                      }`}
                      title="Toggle 'Popular' ribbon"
                    >
                      ★ {card.isPopular ? 'Popular' : 'Regular'}
                    </button>

                    {/* Delete Card */}
                    {currentCards.length > 1 && (
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await confirm({
                            title: 'Delete Gateway Card',
                            message: `Delete card "${card.title}"?`,
                            confirmLabel: 'Delete',
                            tone: 'danger',
                          });
                          if (ok) {
                            deleteGatewayCard(card.id);
                            showFeedback('Card deleted.');
                          }
                        }}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete Card"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Preview Snapshot */}
                <div className="relative h-36 rounded-2xl overflow-hidden border border-gold/40 bg-black/10 group">
                  <img 
                    src={card.image} 
                    alt={card.title} 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex flex-col justify-end p-3 text-white">
                    <span className="text-[10px] font-dm uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded-full w-fit mb-0.5">
                      {card.badge || 'Experience'}
                    </span>
                    <span className="font-yatra text-base leading-tight">
                      {card.title} {card.hindiTitle ? `(${card.hindiTitle})` : ''}
                    </span>
                    <span className="text-[11px] font-dm text-parchment-light">
                      Target: <code className="bg-black/40 px-1 rounded">{card.path}</code> · Button: "{card.btnText}"
                    </span>
                  </div>

                  {/* Image Quick Replace Buttons Overlay */}
                  <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadingForCardId(card.id);
                        fileInputRef.current?.click();
                      }}
                      className="px-2.5 py-1 rounded-xl bg-forest text-white text-[11px] font-dm font-bold flex items-center gap-1 shadow-sm hover:bg-forest-dark cursor-pointer"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload Photo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActivePhotoLibraryTarget(activePhotoLibraryTarget === card.id ? null : card.id);
                      }}
                      className="px-2.5 py-1 rounded-xl bg-saffron text-white text-[11px] font-dm font-bold flex items-center gap-1 shadow-sm hover:bg-saffron-dark cursor-pointer"
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>Pick Library</span>
                    </button>
                  </div>
                </div>

                {/* Photo Library Picker Dropdown (if opened for this card) */}
                {activePhotoLibraryTarget === card.id && (
                  <div className="p-4 rounded-2xl bg-white border-2 border-saffron shadow-md space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5">
                        <ImageIcon className="w-4 h-4 text-saffron" />
                        <span>Select Photo from Brand Library</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setActivePhotoLibraryTarget(null)}
                        className="text-xs text-muted hover:text-charcoal cursor-pointer font-bold"
                      >
                        ✕ Close
                      </button>
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1">
                      {photoLibrary.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => {
                            updateGatewayCard(card.id, { image: item.url });
                            setActivePhotoLibraryTarget(null);
                            showFeedback(`✅ Image selected for ${card.title}`);
                          }}
                          className={`relative aspect-video rounded-xl overflow-hidden border-2 cursor-pointer transition-all hover:scale-105 ${
                            card.image === item.url ? 'border-saffron ring-2 ring-saffron/40' : 'border-gold/30 hover:border-gold'
                          }`}
                        >
                          <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[9px] font-bold text-center px-1">
                            {item.title}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Input Fields for this Card */}
                <div className="space-y-3 pt-2">
                  
                  {/* Row 1: English Title & Hindi Title */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-dm font-bold text-charcoal block">Card Title (English)</label>
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => updateGatewayCard(card.id, { title: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm font-bold text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-dm font-bold text-charcoal block">Hindi Title (हिन्दी शीर्षक)</label>
                      <input
                        type="text"
                        value={card.hindiTitle || ''}
                        onChange={(e) => updateGatewayCard(card.id, { hindiTitle: e.target.value })}
                        placeholder="e.g. हमारा मेनू"
                        className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron"
                      />
                    </div>
                  </div>

                  {/* Row 2: Badge & Target Route */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-dm font-bold text-charcoal block">Badge / Category Pill</label>
                      <input
                        type="text"
                        value={card.badge || ''}
                        onChange={(e) => updateGatewayCard(card.id, { badge: e.target.value })}
                        placeholder="e.g. Interactive Digital Menu"
                        className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-dm font-bold text-charcoal block">Redirect Destination Route</label>
                      <select
                        value={card.path}
                        onChange={(e) => updateGatewayCard(card.id, { path: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm font-bold text-forest focus:outline-none focus:ring-1 focus:ring-saffron cursor-pointer"
                      >
                        <option value="/menu">/menu (Digital Menu Page)</option>
                        <option value="/office-box">/office-box (Office Box Service)</option>
                        <option value="/reserve">/reserve (Reserve a Table)</option>
                        <option value="/home">/home (Home & Vedic Story)</option>
                        <option value="/heritage">/heritage (Sattvic Heritage)</option>
                        <option value="/contact">/contact (Contact & Timings)</option>
                      </select>
                    </div>
                  </div>

                  {/* Row 3: Subtitle & Button Label */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-dm font-bold text-charcoal block">Subtitle / Slogan</label>
                      <input
                        type="text"
                        value={card.subtitle || ''}
                        onChange={(e) => updateGatewayCard(card.id, { subtitle: e.target.value })}
                        placeholder="e.g. 15+ State Regional Delicacies"
                        className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-dm font-bold text-charcoal block">Button Label Text</label>
                      <input
                        type="text"
                        value={card.btnText || ''}
                        onChange={(e) => updateGatewayCard(card.id, { btnText: e.target.value })}
                        placeholder="e.g. Browse Digital Menu"
                        className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm font-bold text-saffron focus:outline-none focus:ring-1 focus:ring-saffron"
                      />
                    </div>
                  </div>

                  {/* Row 4: Card Description */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-dm font-bold text-charcoal block">Card Description Paragraph</label>
                    <textarea
                      rows={2}
                      value={card.description || ''}
                      onChange={(e) => updateGatewayCard(card.id, { description: e.target.value })}
                      placeholder="Brief description of what customer gets when choosing this..."
                      className="w-full px-3 py-2 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron resize-none"
                    />
                  </div>

                  {/* Row 5: Direct Image URL */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-dm font-bold text-charcoal block">Direct Custom Image URL</label>
                    <input
                      type="text"
                      value={card.image}
                      onChange={(e) => updateGatewayCard(card.id, { image: e.target.value })}
                      placeholder="https://images.unsplash.com/... or data:image/..."
                      className="w-full px-3 py-1.5 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron"
                    />
                  </div>

                  {/* Row 6: Highlights (Comma separated) */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-dm font-bold text-charcoal block">Key Highlights (Comma separated)</label>
                    <input
                      type="text"
                      value={(card.highlights || []).join(', ')}
                      onChange={(e) => {
                        const splitted = e.target.value.split(',').map(s => s.trim()).filter(Boolean);
                        updateGatewayCard(card.id, { highlights: splitted });
                      }}
                      placeholder="Temple Heritage, Vedic Prana Principles, Pure A2 Cow Ghee"
                      className="w-full px-3 py-1.5 rounded-xl border border-gold/40 bg-white text-xs font-dm text-charcoal focus:outline-none focus:ring-1 focus:ring-saffron"
                    />
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Live Interactive Gateway Preview */}
      <div className="bg-white p-6 rounded-3xl border border-gold/40 shadow-sm space-y-4">
        <div className="border-b border-gold/20 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-saffron" />
            <h3 className="font-yatra text-xl text-forest-dark">
              3. Live Customer View Preview
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode('desktop')}
              className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                previewMode === 'desktop' ? 'bg-forest text-white shadow-xs' : 'bg-parchment text-charcoal'
              }`}
            >
              Desktop Grid
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('mobile')}
              className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                previewMode === 'mobile' ? 'bg-forest text-white shadow-xs' : 'bg-parchment text-charcoal'
              }`}
            >
              Mobile View (380px)
            </button>
          </div>
        </div>

        {/* Scaled Preview Frame */}
        <div className="p-4 sm:p-6 bg-parchment rounded-2xl border border-gold/30 flex justify-center">
          <div className={`w-full transition-all ${previewMode === 'mobile' ? 'max-w-sm border-4 border-stone-800 rounded-3xl p-3 bg-parchment shadow-xl' : 'max-w-5xl'}`}>
            
            {/* Header Preview */}
            <div className="text-center space-y-2 mb-6">
              <div className="flex items-center justify-center gap-2">
                <span className="font-yatra text-lg text-forest-dark font-bold">
                  {getTenantDisplayName(activeTenant, restaurantName)}
                </span>
                <span className="text-xs text-saffron font-bold">· {restaurantTagline}</span>
              </div>
              <h4 className="font-yatra text-xl text-charcoal">
                {websiteConfig.gatewayTitle || `Welcome to ${restaurantName}`}
              </h4>
              <p className="font-cormorant italic text-sm text-muted">
                {websiteConfig.gatewaySubtitle}
              </p>
            </div>

            {/* Cards Live Preview Mini-Grid */}
            <div className={`grid gap-4 ${previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-2 lg:grid-cols-4'}`}>
              {currentCards.filter(c => c.enabled !== false).map((card) => (
                <div 
                  key={card.id}
                  className="bg-white rounded-2xl border border-gold/40 shadow-xs overflow-hidden flex flex-col justify-between"
                >
                  <div className="relative h-28 w-full">
                    <img src={card.image} alt={card.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-end p-2.5 text-white">
                      <div>
                        {card.isPopular && (
                          <span className="bg-forest text-[9px] font-bold px-1.5 py-0.5 rounded-full block w-fit mb-0.5">
                            Popular
                          </span>
                        )}
                        <span className="font-yatra text-sm leading-tight block">{card.title}</span>
                      </div>
                    </div>
                  </div>
                  <div className="p-3 space-y-2">
                    <p className="text-[11px] font-dm text-muted line-clamp-2">{card.description}</p>
                    <div className="pt-1">
                      <div className="w-full py-1.5 rounded-xl bg-saffron text-white text-[11px] font-dm font-bold text-center">
                        {card.btnText}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </div>
      </div>

    </div>
  );
};
