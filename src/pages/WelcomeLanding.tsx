import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRight, 
  Utensils, 
  CalendarCheck, 
  Package, 
  Compass, 
  Sparkles, 
  ShieldCheck, 
  Globe, 
  QrCode,
  Camera,
  Phone,
  Edit3,
  Check,
  X,
  ChevronRight,
  UserCheck,
  Info,
  Lock,
  ExternalLink,
  Bell
} from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { useLanguage } from '../context/LanguageContext';
import { JaliTexture } from '../components/JaliTexture';
import { SattvicParticles } from '../components/SattvicParticles';
import { VegDot } from '../components/VegDot';
import { TableQrScannerModal } from '../components/TableQrScannerModal';
import { TableServiceCallModal } from '../components/TableServiceCallModal';

interface WelcomeLandingProps {
  isDemoMode?: boolean;
}

export const WelcomeLanding: React.FC<WelcomeLandingProps> = ({ isDemoMode = false }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { 
    logoUrl, 
    restaurantName, 
    restaurantTagline, 
    websiteConfig,
    activeTableNumber,
    setActiveTableNumber,
    activeFloor,
    setActiveFloor,
    switchTenant,
    activeTenant
  } = useMenu();
  const { language, setLanguage, t } = useLanguage();

  const [imageLoaded, setImageLoaded] = useState(false);
  const [showTableModal, setShowTableModal] = useState(false);
  const [showScannerModal, setShowScannerModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [tempTableInput, setTempTableInput] = useState('');

  const { slug } = useParams<{ slug?: string }>();
  const tenantParam = slug || searchParams.get('tenant') || searchParams.get('r') || searchParams.get('restaurant');
  const floorParam = searchParams.get('floor') || searchParams.get('f');
  const tableParam = searchParams.get('table') || searchParams.get('t');
  const effectiveIsDemo =
    isDemoMode ||
    searchParams.get('demo') === 'true' ||
    (typeof window !== 'undefined' && window.location.pathname === '/demo');

  const effectiveTable = tableParam || activeTableNumber;
  const effectiveFloor = floorParam || activeFloor;

  // Auto-sync tenantParam if customer scanned a specific restaurant's QR code
  useEffect(() => {
    if (tenantParam && activeTenant && tenantParam !== activeTenant.slug && tenantParam !== activeTenant.id) {
      switchTenant(tenantParam);
    }
  }, [tenantParam, activeTenant, switchTenant]);

  // Auto-sync tableParam into context if present
  useEffect(() => {
    if (tableParam && tableParam !== activeTableNumber) {
      setActiveTableNumber(tableParam);
    }
  }, [tableParam, activeTableNumber, setActiveTableNumber]);

  // Auto-sync floorParam into context if present
  useEffect(() => {
    if (floorParam && floorParam !== activeFloor) {
      setActiveFloor(floorParam);
    }
  }, [floorParam, activeFloor, setActiveFloor]);

  const navigateWithSession = (targetPath: string) => {
    const params = new URLSearchParams();
    if (activeTenant?.slug) {
      params.set('tenant', activeTenant.slug);
    }
    if (effectiveTable) {
      params.set('table', effectiveTable);
    }
    if (effectiveFloor) {
      params.set('floor', effectiveFloor);
    }
    if (effectiveIsDemo) {
      if (targetPath === '/menu' || targetPath === '/demo') {
        params.set('view', 'menu');
        navigate(`/demo?${params.toString()}`);
        return;
      }
      if (targetPath === '/home') {
        params.set('view', 'home');
        navigate(`/demo?${params.toString()}`);
        return;
      }
      if (targetPath === '/office-box') {
        params.set('view', 'lunch-box');
        navigate(`/demo?${params.toString()}`);
        return;
      }
      if (targetPath === '/reserve') {
        params.set('view', 'reserve');
        navigate(`/demo?${params.toString()}`);
        return;
      }
      params.set('demo', 'true');
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';
    navigate(`${targetPath}${queryString}`);
  };

  const handleGetStarted = () => {
    navigateWithSession(primaryCtaLink);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTable = tempTableInput.trim();
    if (cleanTable) {
      setActiveTableNumber(cleanTable);
    }
    setShowTableModal(false);
  };

  const handleTableDetected = (table: string, floor?: string, tenant?: string) => {
    setActiveTableNumber(table);
    if (floor) {
      setActiveFloor(floor);
    }
    if (tenant && activeTenant && tenant !== activeTenant.slug && tenant !== activeTenant.id) {
      switchTenant(tenant);
    }
    const params = new URLSearchParams();
    if (tenant || activeTenant?.slug) {
      params.set('tenant', tenant || activeTenant?.slug || '');
    }
    params.set('table', table);
    if (floor || effectiveFloor) {
      params.set('floor', floor || effectiveFloor || '');
    }
    if (effectiveIsDemo) {
      params.set('view', 'menu');
      navigate(`/demo?${params.toString()}`);
      return;
    }
    navigate(`/menu?${params.toString()}`);
  };

  const welcomeCfg = websiteConfig?.welcomeConfig;
  const isTableScannerEnabled = welcomeCfg?.enableTableQrScanner !== false && websiteConfig?.enableTableQrScanner !== false;

  const displayName = welcomeCfg?.headline || restaurantName || activeTenant?.name || 'Sri Harivansh Kitchens';
  const displayTagline = welcomeCfg?.tagline || 
    websiteConfig?.gatewaySubtitle || 
    restaurantTagline || 
    'Instant QR digital menu & table dining. Discover fresh culinary creations, explore authentic regional recipes, and order effortlessly from your phone.';
  const restaurantPhone = activeTenant?.phone || '+91 98765 43210';

  const primaryCtaText = welcomeCfg?.primaryCtaText || t('nav.menu') || 'Get Started';
  const primaryCtaLink = welcomeCfg?.primaryCtaLink || '/menu';
  const showPrimaryCta = welcomeCfg?.showPrimaryCta !== false;

  const secondaryCtaText = welcomeCfg?.secondaryCtaText || 'Book a Table';
  const secondaryCtaLink = welcomeCfg?.secondaryCtaLink || '/reserve';
  const showSecondaryCta = welcomeCfg?.showSecondaryCta !== false;

  const showTablePrompt = welcomeCfg?.showTablePrompt !== false;
  const tablePromptText = welcomeCfg?.tablePromptText || 'At a table? Tap to enter Table #';

  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    displayName.toLowerCase().includes('harivansh') ||
    (websiteConfig?.heroBadge || '').toLowerCase().includes('sattvic');

  const defaultQuickCards = [
    { id: 'menu', title: 'Digital Menu', subtitle: 'Explore categories & dietary items', path: '/menu', enabled: true, iconName: 'Utensils' },
    { id: 'office-box', title: 'Meal Boxes', subtitle: 'Corporate meal plans & party catering', path: '/office-box', enabled: true, iconName: 'Package' },
    {
      id: 'heritage',
      title: 'Our Story',
      subtitle: websiteConfig?.dietaryBadgeLabel || 'Culinary roots & kitchen craft',
      path: '/heritage',
      enabled: true,
      iconName: 'Compass',
    },
  ];

  const quickCards = (welcomeCfg?.quickCards || defaultQuickCards).filter(c => c.enabled !== false);

  const reassuranceBadges = welcomeCfg?.customBadges && welcomeCfg.customBadges.length > 0 
    ? welcomeCfg.customBadges 
    : isSattvicOutlet
      ? [
          'Cooked Fresh Daily',
          'Zero Wait QR Experience',
          'Authentic Vedic Traditions'
        ]
      : [
          'Cooked Fresh Daily',
          'Zero Wait QR Experience',
          websiteConfig?.dietaryBadgeLabel || 'Fresh Table Service'
        ];

  const footerNotice = welcomeCfg?.footerCopyrightNotice || 'QR Digital Menu Platform';

  return (
    <div 
      id="welcome-screen" 
      className="relative min-h-screen bg-parchment text-charcoal flex flex-col justify-between overflow-x-hidden select-none"
    >
      {/* Ambient background particles & texture */}
      {isSattvicOutlet && <SattvicParticles />}
      <JaliTexture variant="jali" opacity={isSattvicOutlet ? 0.12 : 0.05} />

      {/* Top Utility Header */}
      <header className="relative z-20 w-full px-4 sm:px-8 py-3 sm:py-5 flex items-center justify-between gap-2 max-w-6xl mx-auto">
        <div className="flex items-center gap-2 min-w-0">
          {websiteConfig?.dietaryModel && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 border border-gold/35 text-charcoal text-xs font-dm font-bold shadow-2xs truncate">
              <VegDot 
                type={
                  websiteConfig.dietaryModel === 'pure-veg' || websiteConfig.dietaryModel === 'pure-sattvic' ? 'veg' :
                  websiteConfig.dietaryModel === 'non-veg' ? 'non-veg' :
                  websiteConfig.dietaryModel === 'vegan' ? 'vegan' : 'veg'
                } 
              />
              <span className="truncate">
                {websiteConfig.dietaryBadgeLabel || '100% Pure Vegetarian'}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Call Button */}
          {restaurantPhone && (
            <a
              href={`tel:${restaurantPhone.replace(/\s+/g, '')}`}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-gold/40 bg-white/90 hover:bg-white text-xs font-dm font-bold text-charcoal hover:text-forest-dark hover:border-gold transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Call Restaurant"
            >
              <Phone className="w-3.5 h-3.5 text-forest group-hover:scale-110 transition-transform" />
              <span>Call Table Help</span>
            </a>
          )}

          {/* Language Switcher Button */}
          {websiteConfig?.showLanguageToggle !== false && (
            <button
              type="button"
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-gold/40 bg-white/90 hover:bg-white text-xs font-dm font-bold text-charcoal hover:border-saffron/60 transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Switch Language / भाषा बदलें"
            >
              <Globe className="w-3.5 h-3.5 text-saffron group-hover:rotate-45 transition-transform duration-300" />
              <span className="tracking-wide">{language === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>
          )}
        </div>
      </header>

      {/* Center Welcome Screen Stage */}
      <main className="relative z-10 flex-grow flex flex-col items-center justify-center px-4 sm:px-6 py-4 sm:py-8 max-w-3xl mx-auto w-full text-center">
        <motion.div 
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="w-full flex flex-col items-center space-y-4 sm:space-y-6"
        >
          {/* 1. Prominent Logo Container */}
          <div className="relative flex items-center justify-center">
            <div className="absolute -inset-3 rounded-full bg-gradient-to-tr from-gold/30 via-saffron/15 to-transparent blur-xs pointer-events-none" />
            
            <motion.div 
              whileHover={{ scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="relative w-24 h-24 sm:w-32 sm:h-32 aspect-square rounded-full p-0.5 bg-[#FFFDF9] border-2 border-gold/50 shadow-xl flex items-center justify-center overflow-hidden ring-4 ring-gold/15"
            >
              <img 
                src={logoUrl || '/logo.png'} 
                alt={displayName}
                width={128}
                height={128}
                decoding="async"
                onLoad={() => setImageLoaded(true)}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.png';
                  setImageLoaded(true);
                }}
                className={`w-full h-full object-contain rounded-full transition-opacity duration-300 ${
                  imageLoaded ? 'opacity-100' : 'opacity-90'
                }`}
              />
            </motion.div>
          </div>

          {/* Table QR Detection & Table Selector Button */}
          {showTablePrompt && (
            <div className="flex items-center justify-center">
              {effectiveTable ? (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="inline-flex flex-wrap items-center justify-center gap-2 pl-3.5 pr-2 py-1.5 rounded-full bg-white/95 border border-saffron/40 text-xs font-dm shadow-xs"
                  >
                    <QrCode className="w-3.5 h-3.5 text-saffron shrink-0" />
                    <span className="text-charcoal font-medium">
                      Seated at <strong className="text-forest-dark font-bold font-mono">Table {effectiveTable}</strong>
                      {effectiveFloor && (
                        <span className="text-charcoal/70 ml-1 font-normal">
                          • {effectiveFloor}
                        </span>
                      )}
                    </span>
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-[10px] font-semibold text-amber-800 border border-amber-200">
                      Live QR Connected
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTempTableInput(effectiveTable);
                        setShowTableModal(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-saffron/10 hover:bg-saffron/20 text-saffron-dark text-[11px] font-bold transition-colors cursor-pointer"
                      title="Change Table Number"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Change</span>
                    </button>
                  </motion.div>

                  {activeTenant?.featureEntitlements?.serviceBell !== false && (
                    <button
                      type="button"
                      onClick={() => setShowServiceModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-saffron hover:bg-saffron-dark text-white text-xs font-dm font-bold transition-all shadow-xs hover:shadow-md cursor-pointer"
                      title="Call waiter or request table service"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Call Waiter</span>
                    </button>
                  )}

                  {isTableScannerEnabled && (
                    <button
                      type="button"
                      onClick={() => setShowScannerModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 hover:bg-white border border-gold/40 text-xs font-dm font-bold text-forest-dark transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
                      title="Scan a different table QR code"
                    >
                      <Camera className="w-3.5 h-3.5 text-forest group-hover:scale-110 transition-transform" />
                      <span>Scan Table</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {isTableScannerEnabled && (
                    <button
                      type="button"
                      id="welcome-scan-table-qr-btn"
                      onClick={() => setShowScannerModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-forest text-white hover:bg-forest-dark text-xs font-dm font-bold transition-all shadow-xs hover:shadow-md cursor-pointer group"
                      title="Scan table standee QR code with camera"
                    >
                      <Camera className="w-3.5 h-3.5 text-amber-300 group-hover:scale-110 transition-transform" />
                      <span>Scan Table QR</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setTempTableInput('');
                      setShowTableModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 hover:bg-white border border-gold/40 hover:border-saffron/50 text-xs font-dm font-semibold text-charcoal/80 transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
                  >
                    <QrCode className="w-3.5 h-3.5 text-saffron group-hover:scale-110 transition-transform" />
                    <span>{tablePromptText}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. Restaurant Brand Name, Cuisine Classification & Concise Purpose Tagline */}
          <div className="space-y-2.5 max-w-xl">
            <h1
              data-testid="welcome-restaurant-name"
              className="font-yatra text-3xl sm:text-5xl text-charcoal font-bold tracking-tight leading-tight"
            >
              {displayName}
            </h1>

            <p className="font-dm text-sm sm:text-lg text-charcoal/80 leading-relaxed font-normal">
              {displayTagline}
            </p>

            {/* Restaurant Type & Cuisine Chips */}
            {(websiteConfig?.restaurantType || (websiteConfig?.cuisineTypes && websiteConfig.cuisineTypes.length > 0)) && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                {websiteConfig?.restaurantType && (
                  <span className="px-2.5 py-0.5 rounded-full bg-saffron/15 text-saffron-dark border border-saffron/25 text-[11px] font-dm font-bold">
                    {websiteConfig.restaurantType}
                  </span>
                )}
                {websiteConfig?.cuisineTypes?.slice(0, 3).map((cuisine) => (
                  <span
                    key={cuisine}
                    className="px-2.5 py-0.5 rounded-full bg-white/90 text-charcoal/80 border border-gold/30 text-[11px] font-dm font-semibold"
                  >
                    {cuisine}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 3. Primary & Secondary Call-To-Action Button Pair */}
          {(showPrimaryCta || showSecondaryCta) && (
            <div className="w-full flex flex-col sm:flex-row items-center justify-center gap-3 pt-1 max-w-md mx-auto">
              {/* Primary Action: Get Started / View Menu */}
              {showPrimaryCta && (
                <motion.button
                  type="button"
                  id="welcome-get-started-cta"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigateWithSession(primaryCtaLink)}
                  className="w-full sm:flex-1 px-7 py-3.5 sm:py-4 bg-saffron hover:bg-saffron-dark text-white rounded-2xl font-dm font-bold text-base shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-3 cursor-pointer group"
                >
                  <Utensils className="w-5 h-5 text-white/90 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>{effectiveIsDemo ? 'Explore Digital Menu' : primaryCtaText}</span>
                  <ArrowRight className="w-5 h-5 text-white/90 group-hover:translate-x-1 transition-transform duration-200" />
                </motion.button>
              )}

              {/* Secondary Action: Book a Table / Reservation */}
              {showSecondaryCta && (
                <motion.button
                  type="button"
                  id="welcome-reserve-cta"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigateWithSession(secondaryCtaLink)}
                  className="w-full sm:flex-1 px-6 py-3.5 sm:py-4 bg-white/95 hover:bg-white border-2 border-gold/40 hover:border-saffron/50 text-charcoal rounded-2xl font-dm font-bold text-base shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer group"
                >
                  <CalendarCheck className="w-5 h-5 text-saffron-dark group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>{secondaryCtaText}</span>
                </motion.button>
              )}
            </div>
          )}

          {/* 4. Sleek Interactive Exploration Button Cards */}
          {quickCards.length > 0 && (
            <div className="w-full pt-3">
              <div className="text-[11px] font-dm font-bold uppercase tracking-widest text-charcoal/50 mb-3 text-center">
                Quick Restaurant Services
              </div>
              
              <div className={`grid grid-cols-1 ${quickCards.length === 1 ? 'sm:grid-cols-1 max-w-sm' : quickCards.length === 2 ? 'sm:grid-cols-2 max-w-xl' : 'sm:grid-cols-3 max-w-2xl'} gap-3 w-full mx-auto`}>
                {quickCards.map((card) => {
                  const getIcon = () => {
                    if (card.iconName === 'Package') return <Package className="w-5 h-5 text-amber-700 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />;
                    if (card.iconName === 'Compass') return <Compass className="w-5 h-5 text-forest group-hover:rotate-45 group-hover:scale-110 transition-transform duration-300" />;
                    if (card.iconName === 'Calendar') return <CalendarCheck className="w-5 h-5 text-purple-700 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />;
                    if (card.iconName === 'Sparkles') return <Sparkles className="w-5 h-5 text-gold group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />;
                    return <Utensils className="w-5 h-5 text-saffron group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />;
                  };

                  const getBgStyle = () => {
                    if (card.iconName === 'Package') return 'bg-amber-500/10 border-amber-500/20 group-hover:bg-amber-500/20';
                    if (card.iconName === 'Compass') return 'bg-forest/10 border-forest/20 group-hover:bg-forest/20';
                    return 'bg-saffron/10 border-saffron/20 group-hover:bg-saffron/20';
                  };

                  return (
                    <motion.button
                      key={card.id || card.title}
                      type="button"
                      whileHover={{ y: -2, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => navigateWithSession(card.path)}
                      className="p-3.5 rounded-2xl bg-white/85 hover:bg-white border border-gold/35 hover:border-saffron/60 text-left transition-all duration-200 shadow-xs hover:shadow-md cursor-pointer flex items-center gap-3 group"
                    >
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${getBgStyle()}`}>
                        {getIcon()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-dm font-bold text-xs sm:text-sm text-charcoal group-hover:text-forest-dark transition-colors flex items-center justify-between">
                          <span>{card.title}</span>
                          <ChevronRight className="w-3.5 h-3.5 text-charcoal/40 group-hover:text-saffron group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <p className="font-dm text-[11px] text-charcoal/60 truncate">
                          {card.subtitle}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reassurance Badges Pill Row */}
          {reassuranceBadges.length > 0 && (
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] font-dm text-charcoal/60">
              {reassuranceBadges.map((badgeText, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/70 border border-gold/30 shadow-2xs">
                  {idx % 3 === 0 ? <Sparkles className="w-3.5 h-3.5 text-gold" /> :
                   idx % 3 === 1 ? <ShieldCheck className="w-3.5 h-3.5 text-forest" /> :
                   <Compass className="w-3.5 h-3.5 text-saffron" />}
                  <span>{badgeText}</span>
                </span>
              ))}
            </div>
          )}
        </motion.div>
      </main>

      {/* Footer Navigation Bar with Styled Button Pills */}
      <footer className="relative z-10 w-full py-4 px-4 border-t border-gold/25 text-center text-xs font-dm text-charcoal/70 bg-white/40 backdrop-blur-xs">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-medium text-charcoal/70 flex-wrap justify-center sm:justify-start">
            <span>© {new Date().getFullYear()} {displayName} • {footerNotice}</span>
            <span className="text-charcoal/30">|</span>
            <Link
              to="/admin"
              className="text-[11px] text-charcoal/40 hover:text-charcoal/80 transition-colors inline-flex items-center gap-1 hover:underline"
              title="Restricted Staff & Management Login"
            >
              <span>Staff Login</span>
              <Lock className="w-2.5 h-2.5" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {welcomeCfg?.showHeritageLink !== false && (
              <Link 
                to="/heritage" 
                className="px-3 py-1 bg-white/80 hover:bg-white border border-gold/30 hover:border-gold rounded-full text-xs font-dm font-semibold text-charcoal hover:text-forest-dark transition-all shadow-2xs hover:shadow-xs"
              >
                Heritage & Story
              </Link>
            )}
            {welcomeCfg?.showContactLink !== false && (
              <Link 
                to="/contact" 
                className="px-3 py-1 bg-white/80 hover:bg-white border border-gold/30 hover:border-gold rounded-full text-xs font-dm font-semibold text-charcoal hover:text-forest-dark transition-all shadow-2xs hover:shadow-xs"
              >
                Contact & Map
              </Link>
            )}
            {welcomeCfg?.showLegalLink !== false && (
              <Link 
                to="/legal" 
                className="px-3 py-1 bg-white/80 hover:bg-white border border-gold/30 hover:border-gold rounded-full text-xs font-dm font-semibold text-charcoal hover:text-forest-dark transition-all shadow-2xs hover:shadow-xs"
              >
                Privacy & Legal
              </Link>
            )}
            <Link 
              to="/register" 
              className="px-3 py-1 bg-forest/10 hover:bg-forest/20 border border-forest/30 rounded-full text-xs font-dm font-bold text-forest transition-all shadow-2xs hover:shadow-xs flex items-center gap-1"
            >
              <span>Partner Onboarding / Register</span>
            </Link>
          </div>
        </div>
      </footer>

      {/* Modal: Set or Change Table Number */}
      <AnimatePresence>
        {showTableModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-sm bg-parchment rounded-3xl border-2 border-gold/40 p-6 shadow-2xl relative text-left"
            >
              <button
                type="button"
                onClick={() => setShowTableModal(false)}
                className="absolute top-4 right-4 p-2 text-charcoal/50 hover:text-charcoal rounded-full hover:bg-white/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-xl bg-saffron/15 border border-saffron/30 flex items-center justify-center text-saffron">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-yatra text-lg text-forest-dark font-bold leading-none">
                    Select Your Table
                  </h3>
                  <p className="text-xs font-dm text-charcoal/60 mt-0.5">
                    Dining inside {displayName}
                  </p>
                </div>
              </div>

              <p className="text-xs font-dm text-charcoal/80 mb-4 mt-2">
                Enter your table number (usually found on the brass plate or QR sticker on your dining table):
              </p>

              <form onSubmit={handleSaveTable} className="space-y-4">
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">
                    Table Number / Code
                  </label>
                  <input
                    type="text"
                    value={tempTableInput}
                    onChange={(e) => setTempTableInput(e.target.value)}
                    placeholder="e.g. 4, 12, T-02"
                    className="w-full px-4 py-2.5 bg-white border border-gold/40 rounded-xl text-sm font-dm font-bold text-charcoal focus:outline-hidden focus:border-forest focus:ring-1 focus:ring-forest"
                    autoFocus
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTableNumber('');
                      setShowTableModal(false);
                    }}
                    className="flex-1 px-3 py-2 bg-white/80 hover:bg-white border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal/70 hover:text-rose-700 transition-colors cursor-pointer"
                  >
                    Clear Table
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Save Table</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Table QR Scanner Overlay Modal */}
      <TableQrScannerModal
        isOpen={showScannerModal}
        onClose={() => setShowScannerModal(false)}
        onTableDetected={handleTableDetected}
        restaurantName={displayName}
      />

      {/* Table Service Call (Bell) Modal */}
      <TableServiceCallModal
        isOpen={showServiceModal}
        onClose={() => setShowServiceModal(false)}
        tableNumber={effectiveTable || undefined}
      />
    </div>
  );
};
