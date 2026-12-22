import React, { useState, useRef, useEffect } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { CartPulseBadge } from './common/CartPulseBadge';
import { 
  Menu as MenuIcon, 
  X, 
  ShoppingBag, 
  ShieldCheck, 
  Compass, 
  QrCode, 
  Utensils, 
  ArrowLeft, 
  Store,
  ChevronDown,
  Layers,
  ChefHat,
  Bell,
  Clock,
  Sparkles,
  ExternalLink,
  Calendar,
  Briefcase,
  MapPin,
  Palette,
  MoreHorizontal,
  BookOpen,
  Receipt
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { FoodieBiteLogo } from './common/FoodieBiteLogo';
import { OrderTrackerModal } from './OrderTrackerModal';
import { QRScannerModal } from './QRScannerModal';
import { BranchLocatorModal } from './maps/BranchLocatorModal';
import { ThemeSettingsModal } from './ThemeSettingsModal';
import { DemoTopNavBar } from './demo/DemoTopNavBar';
import { HeaderOutletSwitcher } from './navigation/HeaderOutletSwitcher';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const isDemo = location.pathname === '/demo' || location.search.includes('demo=true') || location.search.includes('mode=demo');

  const [isOpen, setIsOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isBranchLocatorOpen, setIsBranchLocatorOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<'platform' | 'dining' | null>(null);

  const { cartCount, cartPulseSeq = 0, setIsCartOpen } = useCart();
  const { t } = useLanguage();
  const { 
    whatsappNumber, 
    activeOrderId, 
    restaurantName, 
    logoUrl,
    activeTableNumber, 
    websiteConfig, 
    activeTenant, 
    isCameraAndQrLocked,
    activeBranchId,
    setActiveBranchId,
  } = useMenu();
  const { user, isSuperAdmin } = useAuth();
  const userEmailLower = user?.email?.toLowerCase();
  const hasSuperAdminAccess = Boolean(
    isSuperAdmin ||
      user?.isSuperAdmin ||
      user?.role === 'super-admin' ||
      userEmailLower === 'officialgungungupta13@gmail.com' ||
      userEmailLower === 'admin@sriharivansh.com' ||
      userEmailLower === 'admin@foodbite.app'
  );
  const navigate = useNavigate();

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close on route change
  useEffect(() => {
    setActiveDropdown(null);
    setIsOpen(false);
  }, [location.pathname]);

  if (isDemo) {
    return (
      <DemoTopNavBar
        onOpenVoiceAssistant={() => window.dispatchEvent(new CustomEvent('open-voice-order'))}
        onResetDemo={() => window.dispatchEvent(new CustomEvent('reset-demo-filters'))}
      />
    );
  }

  const isViewOnlyWorkflow = activeTenant?.orderWorkflow === 'view_only';
  const isScannerLocked = isCameraAndQrLocked || activeTenant?.featureEntitlements?.qrScanner === false;
  const isQrScannerAllowed = !isScannerLocked && websiteConfig?.showQRScanner !== false;
  const isTrackerAllowed = !isViewOnlyWorkflow && activeTenant?.featureEntitlements?.liveOrderTracker !== false && websiteConfig?.showOrderTracker !== false;
  const isCartAllowed = !isViewOnlyWorkflow && activeTenant?.featureEntitlements?.cartOrdering !== false && websiteConfig?.showCartButton !== false;

  const isRootPage = location.pathname === '/' || location.pathname === '/product';
  const isTenantDiningRoute =
    location.pathname.startsWith('/home') ||
    location.pathname.startsWith('/welcome') ||
    location.pathname.startsWith('/menu') ||
    location.pathname.startsWith('/m/') ||
    location.pathname.startsWith('/reserve') ||
    location.pathname.startsWith('/contact') ||
    location.pathname.startsWith('/office-box') ||
    location.pathname.startsWith('/heritage') ||
    location.pathname.startsWith('/about') ||
    location.pathname.startsWith('/gallery') ||
    location.pathname.startsWith('/journal') ||
    location.pathname.startsWith('/qr');
  const activeBrandLogo = isTenantDiningRoute && logoUrl ? logoUrl : '/logo.png';
  const hasDistinctTenant = Boolean(
    restaurantName &&
    restaurantName !== 'Foodie Bite' &&
    restaurantName !== 'Food Bite'
  );

  const handleBackNavigation = () => {
    if (window.history.length > 2 && !isRootPage) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleAnchorClick = (anchorId: string) => {
    setActiveDropdown(null);
    if (location.pathname === '/' || location.pathname === '/product') {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    navigate(`/#${anchorId}`);
  };

  return (
    <>
      <header id="site-navbar" className="sticky top-0 z-40 bg-parchment/95 backdrop-blur-md border-b border-saffron-200/70 select-none shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14 gap-2">
            
            {/* Left: Persistent Back Button + Platform / Tenant Brand Logo */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
              {!isRootPage && (
                <button
                  type="button"
                  onClick={handleBackNavigation}
                  aria-label="Return to previous page"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-warm-100 hover:bg-saffron-100 border border-saffron-200/80 text-xs font-dm font-bold text-warm-800 transition-all cursor-pointer group shrink-0"
                  title="Return to previous page"
                >
                  <ArrowLeft className="w-4 h-4 text-saffron-700 group-hover:-translate-x-0.5 transition-transform" />
                  <span className="hidden sm:inline">Back</span>
                </button>
              )}

              <Link
                id="navbar-brand-logo"
                to={isTenantDiningRoute ? '/home' : '/'}
                aria-label={hasDistinctTenant && isTenantDiningRoute ? `${restaurantName} home` : 'Food Bite platform home'}
                className="flex items-center gap-2.5 sm:gap-3 shrink-0 group min-w-0"
              >
                <FoodieBiteLogo
                  size="md"
                  showTagline={false}
                  logoSrc={activeBrandLogo}
                  altText={hasDistinctTenant && isTenantDiningRoute ? `${restaurantName} Brand Logo` : 'Food Bite QR Digital Menu SaaS Emblem'}
                />

                {/* Sub-label for restaurant context when inside tenant */}
                {hasDistinctTenant && (
                  <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-saffron-300/60">
                    <span className="text-xs font-dm font-semibold text-warm-700 truncate max-w-[160px]">
                      {restaurantName}
                    </span>
                    {activeTableNumber && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-dm font-bold text-saffron-800 bg-saffron-100/80 px-2 py-0.5 rounded-md border border-saffron-300/80 tabular-nums">
                        <span>T-{activeTableNumber}</span>
                      </span>
                    )}
                  </div>
                )}
              </Link>
            </div>

            {/* Center: Streamlined Desktop Nav with Clean Sub-navigation Dropdowns */}
            <nav id="desktop-nav-menu" ref={dropdownRef} aria-label="Primary navigation" className="hidden md:flex items-center gap-1.5 lg:gap-2.5">
              
              {/* 1. Platform Sub-Navigation Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={activeDropdown === 'platform'}
                  aria-haspopup="menu"
                  onClick={() => setActiveDropdown(activeDropdown === 'platform' ? null : 'platform')}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-dm font-semibold transition-colors cursor-pointer ${
                    activeDropdown === 'platform'
                      ? 'text-saffron-800 bg-saffron-100/80'
                      : 'text-warm-800 hover:text-saffron-700 hover:bg-saffron-50/80'
                  }`}
                >
                  <span>Platform</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeDropdown === 'platform' ? 'rotate-180 text-saffron-700' : 'text-warm-500'}`} />
                </button>

                {activeDropdown === 'platform' && (
                  <div className="absolute top-full left-0 mt-2 w-72 p-2 bg-parchment rounded-2xl border border-saffron-200/90 shadow-xl shadow-saffron-900/10 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => handleAnchorClick('features')}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-saffron-100 text-saffron-700 group-hover:scale-105 transition-transform mt-0.5">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Key Features</div>
                          <div className="text-[11px] text-warm-600">Live 86 stock, 300 DPI QR standees &amp; matrix tokens</div>
                        </div>
                      </button>

                      <Link
                        to="/manual"
                        onClick={() => setActiveDropdown(null)}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group"
                      >
                        <div className="p-2 rounded-lg bg-gold-100 text-gold-800 group-hover:scale-105 transition-transform mt-0.5">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Operator User Manual</div>
                          <div className="text-[11px] text-warm-600">Visual operational guides, menu updates &amp; setup</div>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleAnchorClick('demo')}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-crimson-100 text-crimson-700 group-hover:scale-105 transition-transform mt-0.5">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Table Waiter Calling</div>
                          <div className="text-[11px] text-warm-600">Diner water refills, extra cutlery, and bill bells</div>
                        </div>
                      </button>

                      {hasSuperAdminAccess && (
                        <Link
                          to="/verify"
                          onClick={() => setActiveDropdown(null)}
                          className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group"
                        >
                          <div className="p-2 rounded-lg bg-warm-200 text-warm-900 group-hover:scale-105 transition-transform mt-0.5">
                            <ShieldCheck className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Pre-Launch Verification</div>
                            <div className="text-[11px] text-warm-600">Live operational diagnostics &amp; health tests</div>
                          </div>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 2. Pricing Direct Link */}
              <button
                type="button"
                onClick={() => handleAnchorClick('pricing')}
                className="px-3 py-2 rounded-xl text-sm font-dm font-semibold text-warm-800 hover:text-saffron-700 hover:bg-saffron-50/80 transition-colors cursor-pointer"
              >
                Pricing
              </button>

              {/* 3. Dine In Sub-Navigation Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={activeDropdown === 'dining'}
                  aria-haspopup="menu"
                  onClick={() => setActiveDropdown(activeDropdown === 'dining' ? null : 'dining')}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-dm font-semibold transition-colors cursor-pointer ${
                    activeDropdown === 'dining'
                      ? 'text-saffron-800 bg-saffron-100/80'
                      : 'text-warm-800 hover:text-saffron-700 hover:bg-saffron-50/80'
                  }`}
                >
                  <span>Dine In</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeDropdown === 'dining' ? 'rotate-180 text-saffron-700' : 'text-warm-500'}`} />
                </button>

                {activeDropdown === 'dining' && (
                  <div className="absolute top-full left-0 mt-2 w-72 p-2 bg-parchment rounded-2xl border border-saffron-200/90 shadow-xl shadow-saffron-900/10 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="space-y-1">
                      <Link
                        to="/menu"
                        onClick={() => setActiveDropdown(null)}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group"
                      >
                        <div className="p-2 rounded-lg bg-saffron-100 text-saffron-700 group-hover:scale-105 transition-transform mt-0.5">
                          <Utensils className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Digital Menu</div>
                          <div className="text-[11px] text-warm-600">Live guest menu with dietary &amp; allergen filters</div>
                        </div>
                      </Link>

                      <Link
                        to="/reserve"
                        onClick={() => setActiveDropdown(null)}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group"
                      >
                        <div className="p-2 rounded-lg bg-gold-100 text-gold-800 group-hover:scale-105 transition-transform mt-0.5">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Reserve a Table</div>
                          <div className="text-[11px] text-warm-600">Advance dining room bookings &amp; guest seating</div>
                        </div>
                      </Link>

                      <Link
                        to="/office-box"
                        onClick={() => setActiveDropdown(null)}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group"
                      >
                        <div className="p-2 rounded-lg bg-warm-200 text-warm-900 group-hover:scale-105 transition-transform mt-0.5">
                          <Briefcase className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Office Meal Boxes</div>
                          <div className="text-[11px] text-warm-600">Corporate lunch and subscription deliveries</div>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveDropdown(null);
                          setIsBranchLocatorOpen(true);
                        }}
                        className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-100/70 transition-colors flex items-start gap-3 group cursor-pointer"
                      >
                        <div className="p-2 rounded-lg bg-crimson-100 text-crimson-700 group-hover:scale-105 transition-transform mt-0.5">
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-warm-900 group-hover:text-saffron-800">Find Kitchens &amp; Maps</div>
                          <div className="text-[11px] text-warm-600">Live GPS locator &amp; directions</div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. FAQ Direct Link */}
              <button
                type="button"
                onClick={() => handleAnchorClick('faq')}
                className="px-3 py-2 rounded-xl text-sm font-dm font-semibold text-warm-800 hover:text-saffron-700 hover:bg-saffron-50/80 transition-colors cursor-pointer"
              >
                FAQ
              </button>
            </nav>

            {/* Right: Clean, Uncluttered Actions */}
            <div id="navbar-actions" className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              
              {/* Theme Settings Button (moved into mobile drawer on narrow viewports to prevent header crowding) */}
              <button
                type="button"
                id="navbar-theme-settings-btn"
                onClick={() => setIsThemeModalOpen(true)}
                className="hidden lg:inline-flex items-center gap-1.5 p-2 xl:px-3 xl:py-2 rounded-xl text-warm-800 hover:bg-saffron-50 text-xs font-dm font-bold transition-all border border-saffron-200/80 cursor-pointer group shadow-2xs"
                title="Color Themes"
                aria-label="Open color themes"
              >
                <motion.div
                  whileHover={{ scale: 1.2, rotate: 15 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                >
                  <Palette className="w-4 h-4 text-saffron-600" strokeWidth={2} />
                </motion.div>
                <span className="hidden xl:inline">Themes</span>
              </button>

              {/* Operating Location Switcher (Gachibowli, Jubilee Hills, HITECH City, Kondapur) */}
              <HeaderOutletSwitcher
                onOpenMapLocator={() => setIsBranchLocatorOpen(true)}
              />

              {/* Scan QR Button */}
              {isQrScannerAllowed && !isScannerLocked && (
                <button
                  id="navbar-qr-scanner-btn"
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="p-2 sm:px-3 sm:py-2 rounded-xl text-warm-800 hover:bg-saffron-50 text-xs font-dm font-bold transition-all flex items-center gap-1.5 border border-saffron-200/80 cursor-pointer group shadow-2xs"
                  title="Scan Table QR Code"
                  aria-label={activeTableNumber ? `Table ${activeTableNumber} — Scan QR` : 'Scan Table QR Code'}
                >
                  <motion.div
                    whileHover={{ scale: 1.2, rotate: 8 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                  >
                    <QrCode className="w-4 h-4 text-saffron-700" strokeWidth={2} />
                  </motion.div>
                  <span className="hidden sm:inline tabular-nums">
                    {activeTableNumber ? `Table ${activeTableNumber}` : 'Scan QR'}
                  </span>
                </button>
              )}

              {/* Cart Icon */}
              {isCartAllowed && (cartCount > 0 || location.pathname === '/menu') && (
                <button
                  id="cart-trigger-btn"
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className="relative p-2 rounded-xl hover:bg-saffron-50 text-warm-800 transition-all cursor-pointer border border-saffron-200/80 group shadow-2xs"
                  title="Open Cart"
                  aria-label={`Open cart (${cartCount} items)`}
                >
                  <motion.div
                    whileHover={{ scale: 1.2, rotate: -6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                  >
                    <ShoppingBag className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  {cartCount > 0 && (
                    <CartPulseBadge
                      count={cartCount}
                      pulseKey={cartPulseSeq}
                      testId="navbar-cart-badge"
                      className="absolute -top-1 -right-1"
                    />
                  )}
                </button>
              )}

              {/* My Orders History Link */}
              <Link
                to="/orders"
                id="navbar-my-orders-btn"
                className="hidden sm:inline-flex items-center gap-1.5 p-2 md:px-3 md:py-2 rounded-xl text-warm-800 hover:bg-saffron-50 text-xs font-dm font-bold transition-all border border-saffron-200/80 cursor-pointer group shadow-2xs"
                title="View your Past Order History & Receipts"
                aria-label="View past orders and receipts"
              >
                <motion.div
                  whileHover={{ scale: 1.2, rotate: -8 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                >
                  <Receipt className="w-4 h-4 text-saffron-700" strokeWidth={2} />
                </motion.div>
                <span className="hidden md:inline">Orders</span>
              </Link>

              {/* Owner Sign In Link / Active Panel Link */}
              {user && ['owner', 'admin', 'super-admin', 'manager', 'kitchen', 'dispatch', 'cashier'].includes(user.role) ? (
                <Link
                  to={
                    user.role === 'super-admin'
                      ? '/super-admin'
                      : user.role === 'manager'
                      ? '/manager'
                      : user.role === 'kitchen'
                      ? '/kitchen'
                      : user.role === 'dispatch'
                      ? '/dispatch'
                      : user.role === 'cashier'
                      ? '/cashier'
                      : '/admin'
                  }
                  className="hidden sm:inline-flex px-3 py-2 rounded-xl text-xs font-dm font-bold bg-gold-100 text-warm-900 border border-gold-300 hover:bg-gold-200 transition-all shadow-2xs items-center gap-1.5 whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-saffron-700" />
                  <span className="capitalize">{user.role === 'owner' ? 'Owner Panel' : user.role === 'super-admin' ? 'Super Admin' : `${user.role} Panel`}</span>
                </Link>
              ) : (
                <Link
                  to="/admin"
                  className="hidden sm:inline-flex px-3 py-2 rounded-xl text-xs font-dm font-bold text-warm-900 hover:text-saffron-800 bg-gold-50 hover:bg-gold-100 border border-gold-200 transition-all shadow-2xs items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title="Log in to your Restaurant Owner Dashboard"
                >
                  <Store className="w-3.5 h-3.5 text-saffron-700" />
                  <span>Owner Login</span>
                </Link>
              )}

              {/* Register Restaurant Quick CTA on desktop */}
              <Link
                to="/register-restaurant"
                className="hidden xl:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-dm font-bold text-white bg-gradient-to-r from-saffron-500 to-crimson-500 hover:from-saffron-600 hover:to-crimson-600 transition-all shadow-xs whitespace-nowrap"
              >
                <span>Register</span>
              </Link>

              {/* Mobile Menu Hamburger */}
              <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-label={isOpen ? 'Close Navigation' : 'Toggle Navigation'}
                className="md:hidden p-2 rounded-xl text-warm-900 hover:bg-saffron-100/70 border border-saffron-200/70 cursor-pointer"
              >
                {isOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {isOpen && (
          <div className="md:hidden border-t border-saffron-200/70 bg-parchment px-4 pt-3 pb-6 space-y-4 shadow-xl">
            <div className="space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-warm-600 px-2 py-1">
                Platform Navigation
              </div>
              <button
                type="button"
                onClick={() => { setIsOpen(false); handleAnchorClick('features'); }}
                className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 flex items-center justify-between cursor-pointer"
              >
                <span>Key Features</span>
                <Layers className="w-4 h-4 text-saffron-600" />
              </button>
              <button
                type="button"
                onClick={() => { setIsOpen(false); handleAnchorClick('pricing'); }}
                className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 flex items-center justify-between cursor-pointer"
              >
                <span>Pricing &amp; Plans</span>
                <span className="text-xs text-saffron-700 font-bold">14-Day Trial</span>
              </button>
              <Link
                to="/kitchen-kds?demo=true"
                onClick={() => setIsOpen(false)}
                className="p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 flex items-center justify-between"
              >
                <span>Kitchen KDS Sandbox</span>
                <ChefHat className="w-4 h-4 text-saffron-700" />
              </Link>
              <button
                type="button"
                onClick={() => { setIsOpen(false); handleAnchorClick('faq'); }}
                className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 cursor-pointer"
              >
                <span>Frequently Asked Questions</span>
              </button>
            </div>

            <div className="pt-2 border-t border-saffron-200/60 space-y-1">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-warm-600 px-2 py-1">
                Dining &amp; Guest Pages
              </div>
              <Link
                to="/menu"
                onClick={() => setIsOpen(false)}
                className="p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 flex items-center justify-between"
              >
                <span>Digital Menu</span>
                <Utensils className="w-4 h-4 text-saffron-600" />
              </Link>
              <Link
                to="/orders"
                onClick={() => setIsOpen(false)}
                className="p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 flex items-center justify-between"
              >
                <span>Past Orders &amp; Receipts</span>
                <Receipt className="w-4 h-4 text-saffron-700" />
              </Link>
              <Link
                to="/reserve"
                onClick={() => setIsOpen(false)}
                className="p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 block"
              >
                Reserve a Table
              </Link>
              <Link
                to="/office-box"
                onClick={() => setIsOpen(false)}
                className="p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 block"
              >
                Office Meal Boxes
              </Link>
              <div className="pt-1 pb-1">
                <HeaderOutletSwitcher
                  fullWidth
                  onOpenMapLocator={() => {
                    setIsOpen(false);
                    setIsBranchLocatorOpen(true);
                  }}
                  onSelectLocation={() => setIsOpen(false)}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setIsThemeModalOpen(true);
                }}
                className="w-full text-left p-2.5 rounded-xl hover:bg-saffron-50 text-sm font-dm font-medium text-warm-900 flex items-center justify-between cursor-pointer"
              >
                <span>Color Themes &amp; Palettes</span>
                <Palette className="w-4 h-4 text-saffron-600" />
              </button>
            </div>

            <div className="pt-3 border-t border-saffron-200/60 flex flex-col gap-2">
              <Link
                to="/admin"
                onClick={() => setIsOpen(false)}
                className="w-full py-2.5 rounded-xl bg-gold-100 hover:bg-gold-200 border border-gold-300 text-warm-900 font-dm font-bold text-center text-xs flex items-center justify-center gap-1.5"
              >
                <Store className="w-4 h-4 text-saffron-700" />
                <span>Owner Login</span>
              </Link>
              <Link
                to="/register-restaurant"
                onClick={() => setIsOpen(false)}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-saffron-500 to-crimson-500 text-white font-dm font-bold text-center text-xs"
              >
                Start 14-Day Free Trial
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Modals */}
      {isScannerOpen && (
        <QRScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
      )}
      {isTrackerOpen && (
        <OrderTrackerModal isOpen={isTrackerOpen} onClose={() => setIsTrackerOpen(false)} />
      )}
      <BranchLocatorModal
        isOpen={isBranchLocatorOpen}
        onClose={() => setIsBranchLocatorOpen(false)}
        selectedBranchId={activeBranchId}
        onSelectBranch={(branch) => setActiveBranchId(branch.id)}
      />
      <ThemeSettingsModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
      />
    </>
  );
};
