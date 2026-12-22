import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Utensils,
  Clock,
  Bell,
  Zap,
  FileSpreadsheet,
  Printer,
  ExternalLink,
  Smartphone,
  Store,
  FileText,
  QrCode,
  BookOpen,
  BarChart2,
  Users,
  MessageSquareHeart,
  Menu as MenuIcon,
  X,
} from 'lucide-react';
import { FoodBiteLogo } from '../components/common/FoodBiteLogo';
import { TableQrAndScalabilityShowcase } from '../components/landing/TableQrAndScalabilityShowcase';
import { WelcomeRegionalSection } from '../components/landing/WelcomeRegionalSection';
import { LandingAmbientBackdrop } from '../components/landing/LandingAmbientBackdrop';
import { LandingFaqSection } from '../components/landing/LandingFaqSection';
import { LandingInteractiveSimulator } from '../components/landing/LandingInteractiveSimulator';
import { LandingPricingSection } from '../components/landing/LandingPricingSection';
import { BRAND_ASSETS } from '../utils/brandAssets';
import { applySaasPlatformTheme } from '../styles/themeEngine';

const REVEALING_KEYWORDS = [
  { label: 'Smart QR Table Menus', tag: 'Native Camera Scans', icon: QrCode },
  { label: 'Thermal POS & QR Suite', tag: '80mm / 300 DPI Labels', icon: Printer },
  { label: '24h Occupancy & Heatmaps', tag: 'Revenue Trends + CSV Export', icon: BarChart2 },
  { label: 'Staff Shifts & Low-Stock Alerts', tag: 'Proactive Floor & Pantry Ops', icon: Users },
  { label: 'Daypart Menu Scheduling', tag: 'Breakfast · Lunch · Dinner', icon: Clock },
];

export const ProductLanding: React.FC = () => {
  const [activeKeywordIdx, setActiveKeywordIdx] = useState(0);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  useEffect(() => {
    applySaasPlatformTheme();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = setInterval(() => {
      setActiveKeywordIdx((prev) => (prev + 1) % REVEALING_KEYWORDS.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false;
    setPrefersReducedMotion(mq);
  }, []);

  return (
    <div className="min-h-screen bg-white text-zinc-900 font-dm antialiased selection:bg-zinc-900 selection:text-white overflow-x-clip">
      {/* ------------------------------------------------------------- */}
      {/* 1. CENTERED-LOGO HOSPITALITY SAAS NAVBAR                      */}
      {/* ------------------------------------------------------------- */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Left: Demo & Resource Quick Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 justify-self-start min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileNavOpen((open) => !open)}
              aria-label={isMobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileNavOpen}
              className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 border border-zinc-200 transition-colors cursor-pointer shrink-0"
            >
              {isMobileNavOpen ? <X className="w-4 h-4" /> : <MenuIcon className="w-4 h-4" />}
            </button>

            <nav aria-label="Demo and Resource Links" className="hidden lg:flex items-center gap-2">
              <Link
                to="/demo?table=04"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Utensils className="w-3.5 h-3.5 text-orange-700 shrink-0" />
                <span>Live Demo</span>
              </Link>
              <Link
                to="/admin?preview=sandbox"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 border border-zinc-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Store className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                <span>Admin Demo</span>
              </Link>
              <Link
                to="/manual"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <span>Docs</span>
              </Link>
            </nav>

            <Link
              to="/demo?table=04"
              className="lg:hidden hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Utensils className="w-3.5 h-3.5 text-orange-700 shrink-0" />
              <span>Demo</span>
            </Link>
          </div>

          {/* Center: Food Bite QR Platform Brand */}
          <Link
            to="/"
            aria-label="Food Bite platform home"
            className="justify-self-center flex items-center justify-center shrink-0"
          >
            <FoodBiteLogo tone="saas" size="sm" />
          </Link>

          {/* Right: Specs, Login & Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2 justify-self-end min-w-0">
            <Link
              to="/feature-list"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <span>Specs</span>
            </Link>
            <Link
              to="/admin"
              className="hidden sm:inline-flex items-center px-3 py-2 rounded-lg text-sm font-semibold text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
            >
              Log in
            </Link>
            <Link
              to="/register-restaurant"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold text-white bg-zinc-900 hover:bg-orange-700 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </Link>
          </div>
        </div>

        {/* Mobile / Tablet Expandable Menu */}
        <AnimatePresence>
          {isMobileNavOpen && (
            <motion.nav
              aria-label="Mobile Navigation"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden overflow-hidden border-t border-zinc-200 bg-zinc-50"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 grid grid-cols-2 gap-2">
                <Link
                  to="/demo?table=04"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-orange-800 bg-orange-50 border border-orange-200"
                >
                  <Utensils className="w-4 h-4 text-orange-700 shrink-0" />
                  <span>Live Demo</span>
                </Link>
                <Link
                  to="/admin?preview=sandbox"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-800 bg-white border border-zinc-200"
                >
                  <Store className="w-4 h-4 text-zinc-600 shrink-0" />
                  <span>Admin Demo</span>
                </Link>
                <Link
                  to="/manual"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-700 bg-white border border-zinc-200"
                >
                  <BookOpen className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>Docs</span>
                </Link>
                <Link
                  to="/feature-list"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-700 bg-white border border-zinc-200"
                >
                  <FileText className="w-4 h-4 text-zinc-500 shrink-0" />
                  <span>Specs</span>
                </Link>
                <Link
                  to="/admin"
                  onClick={() => setIsMobileNavOpen(false)}
                  className="col-span-2 inline-flex items-center justify-center px-3 py-2.5 rounded-lg text-sm font-semibold text-zinc-900 bg-white border border-zinc-300"
                >
                  Log in to Owner Dashboard
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* ------------------------------------------------------------- */}
        {/* 2. FLAT, EDITORIAL HOSPITALITY SAAS HERO (NO AI PURPLE GLOW)  */}
        {/* ------------------------------------------------------------- */}
        <section className="relative overflow-hidden bg-zinc-50 border-b border-zinc-200 pt-14 pb-16 sm:pt-20 sm:pb-20 px-4 sm:px-6 lg:px-8">
          <LandingAmbientBackdrop intensity="subtle" tone="saffron" />

          <div className="relative z-10 max-w-5xl mx-auto text-center">
            <p className="font-dm text-xs font-bold uppercase tracking-[0.2em] text-orange-700 mb-4">
              QR Menu Software for Restaurants &amp; Cafés
            </p>

            <h1 className="font-bold tracking-tight text-4xl sm:text-5xl lg:text-6xl text-zinc-950 leading-[1.08] [text-wrap:balance] max-w-4xl mx-auto mb-5">
              Digital QR menus built to{' '}
              <span className="text-orange-700">
                match your restaurant&apos;s style
              </span>
            </h1>

            <p className="text-base sm:text-xl text-zinc-600 max-w-2xl mx-auto leading-relaxed mb-8">
              Choose dish fonts, card layouts, icon styles, and brand colors in minutes. Stop reprinting menus and mark sold-out dishes instantly.
            </p>

            {/* Interactive Capability Switcher */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6 max-w-3xl mx-auto" role="group" aria-label="Platform capabilities preview">
              {REVEALING_KEYWORDS.map((kw, i) => {
                const Icon = kw.icon;
                const isSelected = activeKeywordIdx === i;
                return (
                  <button
                    key={kw.label}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveKeywordIdx(i)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-dm font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400 hover:text-zinc-950'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-orange-400' : 'text-orange-700'}`} />
                    <span>{kw.label}</span>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeKeywordIdx}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-white border border-zinc-200 font-dm text-xs text-zinc-700 mb-9"
              >
                <span className="font-bold text-zinc-950">
                  {REVEALING_KEYWORDS[activeKeywordIdx].label}
                </span>
                <span aria-hidden="true" className="text-zinc-300">·</span>
                <span>{REVEALING_KEYWORDS[activeKeywordIdx].tag}</span>
              </motion.div>
            </AnimatePresence>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-10">
              <Link
                to="/register-restaurant"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-lg font-dm font-semibold text-white bg-orange-700 hover:bg-orange-800 transition-colors text-sm sm:text-base whitespace-nowrap shrink-0"
              >
                <Store className="w-4 h-4 shrink-0" />
                <span>Start 14-Day Trial</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>

              <Link
                to="/demo?table=04"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg font-dm font-semibold text-zinc-900 bg-white border border-zinc-300 hover:border-zinc-500 hover:bg-zinc-50 transition-colors text-sm sm:text-base whitespace-nowrap shrink-0"
              >
                <Smartphone className="w-4 h-4 text-zinc-700 shrink-0" />
                <span>Try Guest Menu Demo</span>
              </Link>
            </div>

            {/* Inline Reassurance Strip */}
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-dm font-medium text-zinc-600 pt-5 border-t border-zinc-200 max-w-2xl mx-auto">
              <span>No App Downloads</span>
              <span aria-hidden="true" className="text-zinc-300">·</span>
              <span>Custom Fonts &amp; Card Layouts</span>
              <span aria-hidden="true" className="text-zinc-300">·</span>
              <span>Instant 86 Sync</span>
              <span aria-hidden="true" className="text-zinc-300">·</span>
              <span className="text-zinc-950 font-semibold">0% Commission</span>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------- */}
        {/* 2B. MULTI-FORMAT HOSPITALITY SAAS SHOWCASE CAROUSEL           */}
        {/* ------------------------------------------------------------- */}
        <WelcomeRegionalSection
          id="welcome-section"
          variant="showcase"
          badgeText="Built for Every Restaurant · Zero Commission"
          headline="One Digital Menu Platform — Built for Any Dining Concept"
          tagline="Adapt themes, dietary filters, and table workflows to fit any dining room."
          philosophyBody="Launch an isolated custom-domain storefront with dietary badges, automated dayparts, real-time 86 sync, and printable QR standees."
          highlights={[
            {
              title: 'All Formats',
              description: 'Cafés, fine dining, QSRs & regional halls.',
            },
            {
              title: 'White-Label Brand',
              description: 'Your logo, domain, palette & currency.',
            },
            {
              title: '5-Minute Go-Live',
              description: 'Starter templates or fast CSV import.',
            },
          ]}
          slides={BRAND_ASSETS.regionalThalis}
          primaryCtaText="Preview Diner Menu Demo"
          primaryCtaLink="/demo?table=04"
          secondaryCtaText="Register Your Restaurant"
          secondaryCtaLink="/register-restaurant"
          slideCategorySuffix="Regional Showcase"
          carouselAriaLabel="Regional Hospitality & Thali Showcase"
          iconSet="saas"
        />

        {/* ------------------------------------------------------------- */}
        {/* 3. CRAFTED FOR MODERN HOSPITALITY / 9 ELEVATED FEATURE CARDS  */}
        {/* ------------------------------------------------------------- */}
        <section id="features" className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-br from-saffron-100/90 via-gold-100/80 to-crimson-100/70 border-b border-saffron-300/60 px-4 sm:px-6 lg:px-8">
          <LandingAmbientBackdrop intensity="vibrant" tone="saffron" />
          <div className="relative z-10 max-w-7xl mx-auto">
            <div className="text-center max-w-3xl mx-auto mb-12 space-y-2.5">
              <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-700">
                Crafted for Hospitality
              </p>
              <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 [text-wrap:balance]">
                Everything Required to Modernize Dining Rooms
              </h2>
              <p className="font-dm text-sm sm:text-base text-warm-700">
                Solve stale menus, 86 delays, and slow table service from one workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/45 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-saffron-500 to-saffron-600 text-white shadow-md ring-4 ring-saffron-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Zero-App Instant Scans</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Opens immediately in any phone camera browser with zero downloads.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-gold-500/25 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-gold-500/45 hover:shadow-2xl hover:shadow-gold-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-500 to-saffron-500 text-white shadow-md ring-4 ring-gold-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Automated Daypart Shifts</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Switches cleanly between Breakfast, Lunch, and Dinner service hours.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/45 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-saffron-600 to-crimson-500 text-white shadow-md ring-4 ring-saffron-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Smart Table Service Bell</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  One-tap water, cutlery, or bill alerts sent straight to floor captains.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-crimson-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-crimson-500/45 hover:shadow-2xl hover:shadow-crimson-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-crimson-500 to-crimson-600 text-white shadow-md ring-4 ring-crimson-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Zap className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-crimson-700 transition-colors">Real-Time 86 Availability</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Mark sold-out items once and update every table screen instantly.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-gold-500/25 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-gold-500/45 hover:shadow-2xl hover:shadow-gold-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-gold-600 to-gold-500 text-white shadow-md ring-4 ring-gold-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Bulk CSV Menu Import</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Upload dishes, prices, and dietary tags from spreadsheets in seconds.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-warm-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/40 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-warm-800 to-warm-900 text-gold-300 shadow-md ring-4 ring-warm-200/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Printer className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Thermal POS &amp; 300 DPI Standees</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Print crisp table QR tents or 80mm thermal receipts from any terminal.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/45 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-saffron-500 to-gold-500 text-white shadow-md ring-4 ring-saffron-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <BarChart2 className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Occupancy &amp; Peak Heatmaps</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Track 24h table turnover, 7-day sales trends, and 1-click CSV exports.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/45 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-saffron-600 to-warm-800 text-white shadow-md ring-4 ring-saffron-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-saffron-700 transition-colors">Shifts &amp; Low-Stock Alerts</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Monitor staff check-ins alongside automatic pantry stock alerts.
                </p>
              </div>

              <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-crimson-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-crimson-500/45 hover:shadow-2xl hover:shadow-crimson-500/20 hover:-translate-y-1.5 transition-all duration-200 space-y-3.5">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-crimson-500 to-saffron-600 text-white shadow-md ring-4 ring-crimson-100/80 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <MessageSquareHeart className="w-5 h-5" />
                </div>
                <h3 className="font-dm text-base font-bold text-warm-900 group-hover:text-crimson-700 transition-colors">Guest Feedback &amp; Table Locks</h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Collect private post-meal ratings and pause inactive table orders.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------- */}
        {/* 4. HIGH-CONTRAST INTERACTIVE FLOOR SIMULATOR                  */}
        {/* ------------------------------------------------------------- */}
        <LandingInteractiveSimulator />

        {/* ------------------------------------------------------------- */}
        {/* 4B. LIVE MULTI-TENANT OUTLET DIRECTORY                        */}
        {/* ------------------------------------------------------------- */}
        <section id="live-tenants-directory" className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-br from-gold-100/80 via-warm-50 to-saffron-100/85 border-b border-saffron-300/60 px-4 sm:px-6 lg:px-8">
          <LandingAmbientBackdrop intensity="vibrant" tone="gold" />
          <div className="relative z-10 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div className="space-y-2 max-w-2xl">
                <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-700">
                  Multi-Tenant White-Label Directory
                </p>
                <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 [text-wrap:balance]">
                  Explore Live Restaurants Powered by Food Bite
                </h2>
                <p className="font-dm text-sm sm:text-base text-warm-700">
                  Isolated brand homes, QR table flows, and custom dietary menus per outlet.
                </p>
              </div>
              <Link
                to="/register-restaurant"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-warm-900 to-saffron-900 hover:from-saffron-600 hover:to-crimson-600 text-white text-xs sm:text-sm font-dm font-bold transition-all shadow-md whitespace-nowrap shrink-0 self-start md:self-auto"
              >
                <Store className="w-4 h-4 text-gold-300" />
                <span>Launch Your Own Tenant</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  slug: 'sri-harivansh',
                  name: 'Sri Harivansh Kitchens',
                  format: 'Regional Thali Fine Dining',
                  dietary: '100% Pure Veg · Zero Onion/Garlic',
                  summary: 'Regional Indian thalis, corporate tiffins, and bilona ghee.',
                  accentBar: 'from-saffron-500 to-gold-500',
                  headerTint: 'bg-saffron-50/75 border-b border-white/80',
                  borderTint: 'border-white/90 ring-1 ring-saffron-500/20 hover:ring-saffron-500/45',
                },
                {
                  slug: 'royal-biryani',
                  name: 'The Royal Biryani & Kebab Darbar',
                  format: 'Mughlai Charcoal & Dum',
                  dietary: 'Halal Non-Veg & Veg',
                  summary: 'Clay-pot biryanis, charcoal kebabs, and multi-floor KDS.',
                  accentBar: 'from-crimson-600 to-saffron-500',
                  headerTint: 'bg-crimson-50/70 border-b border-white/80',
                  borderTint: 'border-white/90 ring-1 ring-crimson-500/20 hover:ring-crimson-500/45',
                },
                {
                  slug: 'trattoria-bella',
                  name: 'Trattoria Bella Napoli',
                  format: 'Woodfired Pizza & Pasta',
                  dietary: 'Vegetarian, Vegan & Non-Veg',
                  summary: 'Sourdough pizzas, handmade pasta, and table QR routing.',
                  accentBar: 'from-gold-500 to-saffron-600',
                  headerTint: 'bg-gold-50/75 border-b border-white/80',
                  borderTint: 'border-white/90 ring-1 ring-gold-500/25 hover:ring-saffron-500/45',
                },
              ].map((outlet) => (
                <div
                  key={outlet.slug}
                  className={`group bg-white/75 backdrop-blur-xl rounded-2xl overflow-hidden border ${outlet.borderTint} transition-all duration-200 shadow-xl shadow-saffron-900/12 hover:bg-white/90 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 flex flex-col justify-between`}
                >
                  <div className={`h-2 w-full bg-gradient-to-r ${outlet.accentBar}`} />
                  <div className={`px-6 py-4 ${outlet.headerTint}`}>
                    <p className="text-[11px] font-dm font-bold uppercase tracking-wider text-saffron-700 truncate">
                      {outlet.format}
                    </p>
                    <h3 className="font-yatra text-xl text-warm-900 leading-snug mt-1">
                      {outlet.name}
                    </h3>
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                    <div className="space-y-2">
                      <p className="text-xs font-dm font-bold text-warm-900">
                        {outlet.dietary}
                      </p>
                      <p className="text-xs font-dm text-warm-700 leading-relaxed">
                        {outlet.summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-warm-200 space-y-2">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/welcome?tenant=${outlet.slug}&table=04`}
                          className="flex-1 text-center py-2 px-3 rounded-xl bg-warm-900 hover:bg-saffron-600 text-white text-xs font-dm font-bold shadow-xs transition-colors"
                        >
                          Scan Table 04
                        </Link>
                        <Link
                          to={`/menu?tenant=${outlet.slug}`}
                          className="py-2 px-3 rounded-xl bg-saffron-100 hover:bg-saffron-200 border border-saffron-300 text-warm-900 text-xs font-dm font-semibold transition-colors"
                        >
                          Menu
                        </Link>
                      </div>
                      <Link
                        to={`/home?tenant=${outlet.slug}`}
                        className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-dm font-semibold text-warm-700 hover:text-saffron-700 transition-colors"
                      >
                        <span>Visit Outlet Brand Home</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------- */}
        {/* 5. 5-MINUTE SETUP IN 3 VIBRANT STEPS                          */}
        {/* ------------------------------------------------------------- */}
        <section className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-r from-saffron-200/75 via-gold-100/90 to-crimson-100/80 border-b border-saffron-300/60 px-4 sm:px-6 lg:px-8">
          <LandingAmbientBackdrop intensity="vibrant" tone="crimson" />
          <div className="relative z-10 max-w-7xl mx-auto text-center">
            <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-800 mb-3">
              5-Minute Setup
            </p>
            <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 mb-3 [text-wrap:balance]">
              From Registration to Table Standees in Three Steps
            </h2>
            <p className="font-dm text-sm sm:text-base text-warm-800 max-w-2xl mx-auto mb-12">
              Simple onboarding for single cafés and multi-floor dining groups.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10 text-left">
              <div className="bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:-translate-y-1.5 hover:ring-saffron-500/45 hover:shadow-2xl hover:shadow-saffron-500/20 transition-all space-y-2.5">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-saffron-500 to-crimson-500 text-white font-yatra text-lg tabular-nums shadow-md ring-4 ring-saffron-100/80">01</span>
                <h3 className="font-dm text-base font-bold text-warm-900 pt-1">
                  Register Brand &amp; Cuisine
                </h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Pick your restaurant handle and preload a starter menu.
                </p>
                <p className="font-dm text-xs font-bold text-saffron-700 pt-1">
                  Templates included
                </p>
              </div>

              <div className="bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-gold-500/25 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:-translate-y-1.5 hover:ring-gold-500/45 hover:shadow-2xl hover:shadow-gold-500/20 transition-all space-y-2.5">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500 to-saffron-600 text-white font-yatra text-lg tabular-nums shadow-md ring-4 ring-gold-100/80">02</span>
                <h3 className="font-dm text-base font-bold text-warm-900 pt-1">
                  Set Floors &amp; Tables
                </h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Configure indoor halls, patios, and preferred currency.
                </p>
                <p className="font-dm text-xs font-bold text-saffron-700 pt-1">
                  Multi-floor routing
                </p>
              </div>

              <div className="bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-crimson-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:-translate-y-1.5 hover:ring-crimson-500/45 hover:shadow-2xl hover:shadow-crimson-500/20 transition-all space-y-2.5">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-crimson-500 to-warm-900 text-white font-yatra text-lg tabular-nums shadow-md ring-4 ring-crimson-100/80">03</span>
                <h3 className="font-dm text-base font-bold text-warm-900 pt-1">
                  Download QR &amp; Go Live
                </h3>
                <p className="font-dm text-xs sm:text-sm text-warm-700 leading-relaxed">
                  Export 300 DPI standees and start seating diners immediately.
                </p>
                <p className="font-dm text-xs font-bold text-crimson-700 pt-1">
                  Print-ready assets
                </p>
              </div>
            </div>

            <Link
              to="/register-restaurant"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-dm font-bold text-white bg-gradient-to-r from-saffron-500 to-crimson-500 hover:from-saffron-600 hover:to-crimson-600 shadow-lg hover:-translate-y-0.5 transition-all text-sm"
            >
              <span>Start 14-Day Restaurant Trial</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* ------------------------------------------------------------- */}
        {/* 5B. TABLE QR STUDIO & CAPACITY ARCHITECTURE                   */}
        {/* ------------------------------------------------------------- */}
        <TableQrAndScalabilityShowcase />

        {/* ------------------------------------------------------------- */}
        {/* 6. TRANSPARENT PRICING                                        */}
        {/* ------------------------------------------------------------- */}
        <LandingPricingSection />

        {/* ------------------------------------------------------------- */}
        {/* 8. FREQUENTLY ASKED QUESTIONS                                */}
        {/* ------------------------------------------------------------- */}
        <LandingFaqSection prefersReducedMotion={prefersReducedMotion} />

        {/* ------------------------------------------------------------- */}
        {/* 9. HIGH-CONTRAST VIBRANT LAUNCH CTA                           */}
        {/* ------------------------------------------------------------- */}
        <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
          <div className="relative overflow-hidden bg-gradient-to-br from-warm-900 via-saffron-900 to-crimson-800 text-warm-50 rounded-2xl p-10 sm:p-14 text-center border border-saffron-500/40 shadow-2xl space-y-6">
            <div aria-hidden="true" className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-gold-400/20 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-16 w-72 h-72 rounded-full bg-saffron-500/20 blur-3xl" />
            <div className="relative z-10 space-y-6">
              <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-gold-300">
                Launch Today
              </p>
              <h2 className="font-yatra text-3xl sm:text-4xl lg:text-5xl text-white leading-tight [text-wrap:balance]">
                Ready to Launch Your Restaurant&apos;s QR Digital Menu?
              </h2>
              <p className="max-w-xl mx-auto font-dm text-sm sm:text-base text-warm-200 leading-relaxed">
                Set up your menu, dietary filters, and printable table standees in under five minutes.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
                <Link
                  to="/register-restaurant"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-dm font-bold text-white bg-gradient-to-r from-saffron-500 to-crimson-500 hover:from-saffron-600 hover:to-crimson-600 shadow-lg hover:-translate-y-0.5 transition-all text-sm"
                >
                  <span>Start 14-Day Trial</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/manual"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-dm font-semibold text-warm-100 bg-white/10 hover:bg-white/20 border border-white/25 transition-colors text-sm"
                >
                  <span>Read Documentation</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ------------------------------------------------------------- */}
      {/* 10. STRUCTURED SITE MAP & CLEAN BOTTOM FOOTER                 */}
      {/* ------------------------------------------------------------- */}
      <footer
        id="platform-sitemap-footer"
        aria-label="Platform Site Map Footer"
        className="py-12 px-4 sm:px-8 border-t border-warm-200 bg-white text-xs text-warm-600"
      >
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <FoodBiteLogo tone="warm" />
              </div>
              <p className="font-dm text-xs text-warm-600 leading-relaxed">
                Multi-tenant QR menu platform with live 86 sync and table service bells.
              </p>
              <p className="font-dm text-xs font-semibold text-saffron-600">
                Edge Ready · Zero Commissions
              </p>
            </div>

            <nav aria-label="SaaS Platform Navigation" className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-warm-900">
                Food Bite SaaS
              </h3>
              <ul className="space-y-2 font-medium">
                <li><Link to="/platform" className="hover:text-saffron-600 transition-colors">Platform Overview</Link></li>
                <li><a href="#features" className="hover:text-saffron-600 transition-colors">Capabilities &amp; KDS Sync</a></li>
                <li><a href="#pricing" className="hover:text-saffron-600 transition-colors">Subscription Pricing</a></li>
                <li><Link to="/feature-list" className="hover:text-saffron-600 transition-colors">Full Feature Matrix</Link></li>
                <li><Link to="/register-restaurant" className="text-saffron-600 font-bold hover:underline">Register Restaurant →</Link></li>
              </ul>
            </nav>

            <nav aria-label="Post-SaaS Restaurant Landing Site Map" className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-warm-900">
                Live Restaurant Experience
              </h3>
              <ul className="space-y-2 font-medium">
                <li><Link to="/home" className="hover:text-saffron-600 transition-colors">Restaurant Showcase (/home)</Link></li>
                <li><Link to="/welcome" className="hover:text-saffron-600 transition-colors">Table QR Portal (/welcome)</Link></li>
                <li><Link to="/menu" className="hover:text-saffron-600 transition-colors">Interactive Menu (/menu)</Link></li>
                <li><Link to="/demo?table=04" className="hover:text-saffron-600 transition-colors">Table 04 Diner Demo</Link></li>
                <li><Link to="/office-box" className="hover:text-saffron-600 transition-colors">Office Box Subscriptions</Link></li>
                <li><Link to="/reserve" className="hover:text-saffron-600 transition-colors">Table Reservations</Link></li>
              </ul>
            </nav>

            <nav aria-label="Documentation, Heritage and Sitemap" className="space-y-2.5">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-warm-900">
                Resources &amp; Site Map
              </h3>
              <ul className="space-y-2 font-medium">
                <li><Link to="/heritage" className="hover:text-saffron-600 transition-colors">Sample Heritage Story</Link></li>
                <li><Link to="/contact" className="hover:text-saffron-600 transition-colors">Location &amp; Contact</Link></li>
                <li><Link to="/manual" className="hover:text-saffron-600 transition-colors">Operator User Manual</Link></li>
                <li><Link to="/admin" className="hover:text-saffron-600 transition-colors">Owner &amp; Staff Login</Link></li>
                <li><Link to="/legal" className="hover:text-saffron-600 transition-colors">Privacy &amp; Terms</Link></li>
                <li>
                  <a href="/sitemap.xml" className="hover:text-saffron-600 transition-colors inline-flex items-center gap-1">
                    <span>XML Sitemap</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </li>
              </ul>
            </nav>
          </div>

          <div className="pt-6 border-t border-warm-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-warm-600">
              <span className="font-semibold text-warm-900">Food Bite Platform</span> · © 2026 All Rights Reserved
            </p>
            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium">
              <a href="/robots.txt" className="hover:text-warm-900 transition-colors">robots.txt</a>
              <span aria-hidden="true">·</span>
              <a href="/sitemap.xml" className="hover:text-warm-900 transition-colors">sitemap.xml</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

