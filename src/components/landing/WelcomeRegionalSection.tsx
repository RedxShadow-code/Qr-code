import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Flame,
  Compass,
  Utensils,
  Store,
  Palette,
  QrCode,
} from 'lucide-react';
import { BRAND_ASSETS } from '../../utils/brandAssets';
import { LandingAmbientBackdrop } from './LandingAmbientBackdrop';

export interface RegionalThaliSlide {
  id: string;
  state: string;
  title: string;
  subtitle: string;
  image: string;
}

export interface WelcomeHighlightItem {
  title: string;
  description: string;
}

export interface WelcomeRegionalSectionProps {
  id?: string;
  variant?: 'hero' | 'showcase';
  tenantSlug?: string | null;
  tableNumber?: string | null;
  headline?: string;
  tagline?: string;
  badgeText?: string;
  philosophyBody?: string;
  highlights?: WelcomeHighlightItem[];
  slides?: RegionalThaliSlide[];
  primaryCtaText?: string;
  primaryCtaLink?: string;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  slideCategorySuffix?: string;
  carouselAriaLabel?: string;
  iconSet?: 'sattvic' | 'saas';
}

const DEFAULT_WELCOME_HIGHLIGHTS: WelcomeHighlightItem[] = [
  {
    title: 'Fresh Prana',
    description: 'Small-batch cooking served within 3 hours.',
  },
  {
    title: 'Pure Ahimsa',
    description: '100% vegetarian, zero onion or garlic.',
  },
  {
    title: 'Regional Heritage',
    description: 'Recipes spanning 16 states across India.',
  },
];

export const WelcomeRegionalSection: React.FC<WelcomeRegionalSectionProps> = ({
  id = 'welcome-section',
  variant = 'hero',
  tenantSlug,
  tableNumber,
  headline = 'Welcome to Pure Sattvic Dining',
  tagline = 'Regional Indian heirloom thalis crafted fresh daily with zero onion, zero garlic, and unhurried Vedic mindfulness.',
  badgeText = 'Sattvic Philosophy · 16 Indian States',
  philosophyBody = 'Rooted in classical Vedic hospitality, the Sattvic kitchen treats every meal as calm, energizing sustenance. Ingredients are sourced whole each morning, prepared within three hours of service to preserve natural vitality (Prana), and cooked strictly without onion, garlic, frozen bases, or artificial colors.',
  highlights = DEFAULT_WELCOME_HIGHLIGHTS,
  slides = BRAND_ASSETS.regionalThalis,
  primaryCtaText = "View Today's Menu",
  primaryCtaLink,
  secondaryCtaText,
  secondaryCtaLink,
  slideCategorySuffix = 'Heritage Platter',
  carouselAriaLabel = 'Regional Indian Thali Highlights',
  iconSet = 'sattvic',
}) => {
  const [searchParams] = useSearchParams();
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const safeSlides = slides.length > 0 ? slides : BRAND_ASSETS.regionalThalis;
  const currentIndex = activeSlideIndex % safeSlides.length;
  const activeSlide = safeSlides[currentIndex];
  const safeHighlights = highlights.length >= 3 ? highlights.slice(0, 3) : DEFAULT_WELCOME_HIGHLIGHTS;

  useEffect(() => {
    if (safeSlides.length <= 1 || isPaused) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const timer = setInterval(() => {
      setActiveSlideIndex((prev) => (prev + 1) % safeSlides.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [safeSlides.length, isPaused]);

  const handlePrev = () => {
    setActiveSlideIndex((prev) => (prev - 1 + safeSlides.length) % safeSlides.length);
  };

  const handleNext = () => {
    setActiveSlideIndex((prev) => (prev + 1) % safeSlides.length);
  };

  const effectiveTenant =
    tenantSlug ||
    searchParams.get('tenant') ||
    searchParams.get('r') ||
    searchParams.get('restaurant');
  const effectiveTable =
    tableNumber || searchParams.get('table') || searchParams.get('t');

  const menuCtaHref = useMemo(() => {
    const params = new URLSearchParams();
    if (effectiveTenant) params.set('tenant', effectiveTenant);
    if (effectiveTable) params.set('table', effectiveTable);
    const qs = params.toString();
    return qs ? `/menu?${qs}` : '/menu';
  }, [effectiveTenant, effectiveTable]);

  const regionalMenuHref = useMemo(() => {
    const params = new URLSearchParams();
    if (effectiveTenant) params.set('tenant', effectiveTenant);
    if (effectiveTable) params.set('table', effectiveTable);
    if (activeSlide?.state) params.set('region', activeSlide.state);
    return `/menu?${params.toString()}`;
  }, [effectiveTenant, effectiveTable, activeSlide?.state]);

  const isHeroVariant = variant === 'hero';
  const HeadingTag = isHeroVariant ? 'h1' : 'h2';

  return (
    <section
      id={id}
      aria-label="Welcome and Culinary Philosophy"
      className={`relative border-b border-saffron-300/60 overflow-hidden ${
        isHeroVariant
          ? 'bg-gradient-to-br from-saffron-100 via-warm-50 to-gold-100 py-12 sm:py-16 lg:py-20'
          : 'bg-gradient-to-br from-gold-100/90 via-saffron-100/80 to-crimson-100/70 py-14 sm:py-18'
      }`}
    >
      <LandingAmbientBackdrop
        intensity={isHeroVariant ? 'subtle' : 'vibrant'}
        tone={isHeroVariant ? 'saffron' : 'gold'}
      />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Introduction & Primary CTA */}
          <div className="lg:col-span-5 flex flex-col items-start space-y-5">
            <div className="space-y-3">
              <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-700">
                {badgeText}
              </p>

              <HeadingTag className="font-yatra text-4xl sm:text-5xl text-warm-900 leading-[1.12] [text-wrap:balance]">
                {headline}
              </HeadingTag>

              <p className="font-cormorant italic text-xl sm:text-2xl text-warm-800 leading-snug">
                {tagline}
              </p>
            </div>

            <div className="space-y-2 font-dm text-sm text-warm-700 leading-relaxed max-w-xl">
              <p>{philosophyBody}</p>
            </div>

            {/* Highlights */}
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full pt-3 border-t border-saffron-300/60">
              <div className="space-y-1 p-3.5 rounded-xl bg-white/75 backdrop-blur-md border border-white/90 ring-1 ring-saffron-500/20 shadow-lg shadow-saffron-900/10 hover:bg-white/90 hover:shadow-xl hover:shadow-saffron-500/15 transition-all">
                <dt className="flex items-center gap-1.5 font-dm text-xs font-bold text-warm-900 uppercase tracking-wide">
                  {iconSet === 'saas' ? (
                    <Store className="w-3.5 h-3.5 text-saffron-600 shrink-0" />
                  ) : (
                    <Flame className="w-3.5 h-3.5 text-saffron-600 shrink-0" />
                  )}
                  <span>{safeHighlights[0].title}</span>
                </dt>
                <dd className="font-dm text-xs text-warm-700 leading-snug">
                  {safeHighlights[0].description}
                </dd>
              </div>
              <div className="space-y-1 p-3.5 rounded-xl bg-white/75 backdrop-blur-md border border-white/90 ring-1 ring-saffron-500/20 shadow-lg shadow-saffron-900/10 hover:bg-white/90 hover:shadow-xl hover:shadow-saffron-500/15 transition-all">
                <dt className="flex items-center gap-1.5 font-dm text-xs font-bold text-warm-900 uppercase tracking-wide">
                  {iconSet === 'saas' ? (
                    <Palette className="w-3.5 h-3.5 text-saffron-600 shrink-0" />
                  ) : (
                    <Leaf className="w-3.5 h-3.5 text-forest shrink-0" />
                  )}
                  <span>{safeHighlights[1].title}</span>
                </dt>
                <dd className="font-dm text-xs text-warm-700 leading-snug">
                  {safeHighlights[1].description}
                </dd>
              </div>
              <div className="space-y-1 p-3.5 rounded-xl bg-white/75 backdrop-blur-md border border-white/90 ring-1 ring-saffron-500/20 shadow-lg shadow-saffron-900/10 hover:bg-white/90 hover:shadow-xl hover:shadow-saffron-500/15 transition-all">
                <dt className="flex items-center gap-1.5 font-dm text-xs font-bold text-warm-900 uppercase tracking-wide">
                  {iconSet === 'saas' ? (
                    <QrCode className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                  ) : (
                    <Compass className="w-3.5 h-3.5 text-saffron-600 shrink-0" />
                  )}
                  <span>{safeHighlights[2].title}</span>
                </dt>
                <dd className="font-dm text-xs text-warm-700 leading-snug">
                  {safeHighlights[2].description}
                </dd>
              </div>
            </dl>

            {/* Primary CTA */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                id="welcome-view-menu-cta"
                to={primaryCtaLink || menuCtaHref}
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white font-dm text-sm font-bold shadow-md hover:shadow-lg transition-all whitespace-nowrap shrink-0"
              >
                {iconSet === 'saas' ? (
                  <Store className="w-4 h-4 shrink-0" />
                ) : (
                  <Utensils className="w-4 h-4 shrink-0" />
                )}
                <span>{primaryCtaText}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
              </Link>

              <Link
                id="welcome-explore-region-cta"
                to={secondaryCtaLink || regionalMenuHref}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/80 backdrop-blur-md hover:bg-white text-warm-900 border border-white/90 ring-1 ring-saffron-500/20 shadow-md shadow-saffron-900/10 font-dm text-sm font-semibold transition-all whitespace-nowrap shrink-0"
              >
                <span>{secondaryCtaText || `Explore ${activeSlide.state}`}</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive Showcase Carousel */}
          <div
            className="lg:col-span-7 space-y-3.5"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
          >
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label={carouselAriaLabel}
              className="relative rounded-2xl overflow-hidden border border-white/80 ring-1 ring-saffron-500/25 bg-warm-900 shadow-2xl shadow-saffron-900/20 aspect-[4/3]"
            >
              {failedImages[activeSlide.id] ? (
                <div className="w-full h-full bg-gradient-to-br from-warm-900 via-warm-800 to-saffron-900 flex flex-col items-center justify-center p-8 text-center text-warm-50">
                  <Utensils className="w-10 h-10 text-saffron-400 mb-3" />
                  <p className="font-yatra text-2xl">{activeSlide.title}</p>
                  <p className="font-dm text-xs text-warm-200 mt-1">{activeSlide.state}</p>
                </div>
              ) : (
                <img
                  key={activeSlide.id}
                  src={activeSlide.image}
                  alt={`${activeSlide.title} from ${activeSlide.state}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [activeSlide.id]: true }))
                  }
                  className="w-full h-full object-cover transition-opacity duration-500"
                />
              )}

              {/* Bottom Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-warm-900/90 via-warm-900/30 to-transparent pointer-events-none" />

              {/* Top Controls Row inside Frame */}
              <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2">
                <span className="font-dm text-xs font-bold tracking-wider uppercase text-white bg-warm-900/65 backdrop-blur-xs px-3 py-1 rounded-lg tabular-nums">
                  {String(currentIndex + 1).padStart(2, '0')} / {String(safeSlides.length).padStart(2, '0')} · {activeSlide.state}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    id="welcome-carousel-prev"
                    onClick={handlePrev}
                    aria-label="Previous regional thali"
                    className="w-9 h-9 rounded-lg bg-warm-900/70 hover:bg-warm-900 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    id="welcome-carousel-next"
                    onClick={handleNext}
                    aria-label="Next regional thali"
                    className="w-9 h-9 rounded-lg bg-warm-900/70 hover:bg-warm-900 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bottom Editorial Caption inside Frame */}
              <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 text-white space-y-1">
                <p className="font-dm text-[11px] font-bold uppercase tracking-[0.2em] text-gold-300">
                  {activeSlide.state} · {slideCategorySuffix}
                </p>
                <h3
                  data-testid="welcome-carousel-active-title"
                  className="font-yatra text-2xl sm:text-3xl text-white leading-tight"
                >
                  {activeSlide.title}
                </h3>
                <p className="font-dm text-xs sm:text-sm text-warm-100 max-w-xl leading-relaxed">
                  {activeSlide.subtitle}
                </p>
              </div>
            </div>

            {/* Interactive Regional Thali Selector Tabs */}
            <div
              role="group"
              aria-label="Select regional thali slide"
              className="grid grid-cols-2 sm:grid-cols-4 gap-2"
            >
              {safeSlides.map((slide, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    id={`welcome-carousel-tab-${idx}`}
                    aria-pressed={isActive}
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`px-3 py-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-warm-900/95 text-white border-gold-300/60 ring-1 ring-saffron-400/40 shadow-lg shadow-warm-900/20'
                        : 'bg-white/75 backdrop-blur-md text-warm-900 border-white/85 ring-1 ring-saffron-500/15 hover:bg-white/95 hover:ring-saffron-500/35 shadow-sm shadow-saffron-900/10'
                    }`}
                  >
                    <span
                      className={`block font-dm text-[10px] font-bold uppercase tracking-wider ${
                        isActive ? 'text-gold-300' : 'text-saffron-600'
                      }`}
                    >
                      {slide.state}
                    </span>
                    <span className="block font-dm text-xs font-semibold truncate mt-0.5">
                      {slide.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
