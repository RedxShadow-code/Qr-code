import React, { useState, useEffect } from 'react';
import { openExternalSafely } from '../utils/safeExternalLink';
import { Link } from 'react-router-dom';
import { motion, useAnimation, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { Check, Shield, Flame, MapPin, Leaf, Star, Calendar, Box, Clock, Phone, Send, MessageSquare, ChevronLeft, ChevronRight, Sparkles, Award, Search, Eye, Settings, Compass, Utensils, ArrowRight } from 'lucide-react';
import { LotusDivider } from '../components/LotusDivider';
import { AyurvedicRecommender } from '../components/AyurvedicRecommender';
import { DishCard } from '../components/DishCard';
import { menuData } from '../data/menuData';
import { SattvicParticles } from '../components/SattvicParticles';
import { ClimbingRoseVine } from '../components/ClimbingRoseVine';
import { JaliTexture } from '../components/JaliTexture';
import { useMenu } from '../context/MenuContext';
import { BRAND_ASSETS } from '../utils/brandAssets';
import { CmsAnnouncementBanner } from '../components/cms/CmsAnnouncementBanner';
import { CmsStoriesGrid } from '../components/cms/CmsStoriesGrid';
import { WelcomeRegionalSection } from '../components/landing/WelcomeRegionalSection';

interface HomeProps {
  isDemoMode?: boolean;
}

export const Home: React.FC<HomeProps> = ({ isDemoMode = false }) => {
  const { whatsappNumber, contactPhone, websiteConfig, dishes, activeTenant, addTableBooking } = useMenu();
  const effectiveIsDemo =
    isDemoMode || (typeof window !== 'undefined' && window.location.pathname === '/demo');
  
  // Custom count up states for trust bar
  const [statesCount, setStatesCount] = useState(0);
  const [recipesCount, setRecipesCount] = useState(0);

  const displayName = activeTenant?.name || websiteConfig?.restaurantName || 'Sri Harivansh Kitchens';
  const displayAddress =
    websiteConfig?.restaurantAddress ||
    activeTenant?.address ||
    'Opposite Gachibowli DLF Gate, Cyberabad Phase 2, Gachibowli, Hyderabad, Telangana 500032';
  const displayHours =
    websiteConfig?.operatingHours ||
    activeTenant?.operatingHours ||
    'Monday – Sunday · 8:00 AM – 10:30 PM';
  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    displayName.toLowerCase().includes('harivansh') ||
    (websiteConfig?.heroBadge || '').toLowerCase().includes('sattvic');

  // Reservation Form State
  const [reserveName, setReserveName] = useState('');
  const [reservePhone, setReservePhone] = useState('');
  const [reserveDate, setReserveDate] = useState('');
  const [reserveTime, setReserveTime] = useState('');
  const [reserveGuests, setReserveGuests] = useState('2');
  const [isReserved, setIsReserved] = useState(false);

  // Vedic Interactive Banner State
  const [activePillar, setActivePillar] = useState<'prana' | 'ahimsa' | 'ojas'>('prana');

  // Parallax Scroll Tracking for Office & Corporate Sections
  const { scrollY } = useScroll();
  // Transform scroll positions to vertical translations
  const yParallaxLeft = useTransform(scrollY, [1500, 3500], [-35, 35]);
  const yParallaxRight = useTransform(scrollY, [1500, 3500], [35, -35]);

  // Testimonials Active Slide State
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  // Sattvic Points Loyalty Module States
  const [loyaltyPhone, setLoyaltyPhone] = useState('');
  const [isLoyaltyLogged, setIsLoyaltyLogged] = useState(false);
  const [loyaltyPoints, setLoyaltyPoints] = useState(380); // Default points for demo
  const [loyaltyHistory, setLoyaltyHistory] = useState([
    { id: 'SH-9012', date: '2026-06-25', description: 'Royal Feast Box Package', points: 45 },
    { id: 'SH-8743', date: '2026-06-18', description: 'Summer Kesaria Thandai Pitcher', points: 20 },
    { id: 'SH-8120', date: '2026-06-11', description: 'Office standard Daily catering trial', points: 30 },
    { id: 'SH-7892', date: '2026-06-04', description: 'Inaugural Family Gathering Dinner', points: 285 },
  ]);
  const [redeemedCoupon, setRedeemedCoupon] = useState<string | null>(null);
  const [redemptionSuccessMessage, setRedemptionSuccessMessage] = useState<string | null>(null);

  // Order tracking component states
  const [trackerOrderId, setTrackerOrderId] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [trackingStage, setTrackingStage] = useState(0); // 0 to 4
  const [isSimulatingTracking, setIsSimulatingTracking] = useState(false);

  // Sattvic Accessibility & Contrast Center States
  const [isHighContrast, setIsHighContrast] = useState(() => {
    return localStorage.getItem('sattvic-high-contrast') === 'true';
  });

  useEffect(() => {
    if (isHighContrast) {
      document.body.classList.add('high-contrast');
    } else {
      document.body.classList.remove('high-contrast');
    }
    localStorage.setItem('sattvic-high-contrast', String(isHighContrast));
  }, [isHighContrast]);

  // Auto count-up ticker on load
  useEffect(() => {
    let statesInterval: NodeJS.Timeout;
    let recipesInterval: NodeJS.Timeout;

    const targetRecipes = Math.max(dishes.length, 24);
    const startCounters = () => {
      statesInterval = setInterval(() => {
        setStatesCount(prev => {
          if (prev >= 15) {
            clearInterval(statesInterval);
            return 15;
          }
          return prev + 1;
        });
      }, 80);

      recipesInterval = setInterval(() => {
        setRecipesCount(prev => {
          if (prev >= targetRecipes) {
            clearInterval(recipesInterval);
            return targetRecipes;
          }
          return prev + 4;
        });
      }, 50);
    };

    startCounters();

    return () => {
      clearInterval(statesInterval);
      clearInterval(recipesInterval);
    };
  }, [dishes.length]);

  const handleQuickReserveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsReserved(true);

    addTableBooking({
      name: reserveName,
      phone: reservePhone,
      guests: parseInt(reserveGuests, 10) || 2,
      date: reserveDate,
      time: reserveTime,
      seatingArea: activeTenant?.floors?.[0]?.name || 'Main Dining Hall',
      dietaryPreferences: websiteConfig?.dietaryBadgeLabel || 'Standard Dining',
      specialOccasion: 'Quick Website Reservation',
      status: 'confirmed',
    });

    if (!effectiveIsDemo) {
      const messageText = `Hello ${displayName}!\n\nI would like to make a table reservation:\n\nName: ${reserveName}\nPhone: ${reservePhone}\nDate: ${reserveDate}\nTime: ${reserveTime}\nGuests: ${reserveGuests}\n\nPlease confirm my booking. Thank you!`;
      const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');
      const waUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(messageText)}`;
      
      // Smooth delay before triggering WhatsApp link
      if (cleanWhatsApp) {
        setTimeout(() => {
          void openExternalSafely(waUrl);
        }, 1200);
      }
    }
  };

  // Pick 3 signature dishes dynamically for any restaurant tenant
  const highlightedDishes = dishes.filter((d) =>
    d.isActive !== false && (d.isSignature || ['dal-baati-churma', 'pesarattu', 'thandai'].includes(d.id))
  );
  const signatureDishes =
    highlightedDishes.length >= 3
      ? highlightedDishes.slice(0, 3)
      : dishes.filter((d) => d.isActive !== false).slice(0, 3);

  const isRoyalBiryani = activeTenant?.slug === 'royal-biryani' || activeTenant?.id === 'royal-biryani';
  const isTrattoria = activeTenant?.slug === 'trattoria-bella' || activeTenant?.id === 'trattoria-bella';

  const outletSlides = React.useMemo(() => {
    if (isSattvicOutlet) return undefined;
    if (isRoyalBiryani) {
      return [
        {
          id: 'rb-slide-1',
          state: 'Lucknow',
          title: 'Shahi Awadhi Mutton Dum Biryani',
          subtitle: 'Slow-cooked aged basmati rice sealed in dough-lidded clay handis over charcoal embers.',
          image: BRAND_ASSETS.biryaniFeast,
        },
        {
          id: 'rb-slide-2',
          state: 'Old Delhi',
          title: 'Melt-in-Mouth Mutton Galouti & Tikka',
          subtitle: '48-spice hand-minced kebabs and clay-oven charcoal grills with separated veg stations.',
          image: BRAND_ASSETS.craftGrillShowcase,
        },
        {
          id: 'rb-slide-3',
          state: 'Hyderabad',
          title: 'Kacchi Chicken Biryani & Mirchi Salan',
          subtitle: 'Saffron-steeped long grain rice layered with spiced yogurt marinade and birista crisp onions.',
          image: BRAND_ASSETS.biryaniFeast,
        },
        {
          id: 'rb-slide-4',
          state: 'North India',
          title: 'Zafrani Shahi Tukda & Kesariya Phirni',
          subtitle: 'Slow-reduced saffron malai rabdi desserts served warm and chilled in earthen pots.',
          image: BRAND_ASSETS.beverage,
        },
      ];
    }
    if (isTrattoria) {
      return [
        {
          id: 'tbn-slide-1',
          state: 'Naples',
          title: 'Pizza Margherita D.O.P. (450°C Woodfired)',
          subtitle: '48-hour cold-fermented sourdough crust blistered with San Marzano D.O.P. tomatoes and fior di latte.',
          image: BRAND_ASSETS.italianPizzaPasta,
        },
        {
          id: 'tbn-slide-2',
          state: 'Tuscany',
          title: 'Handmade Truffle Butter Fettuccine',
          subtitle: 'Daily rolled durum semolina ribbon pasta emulsified with Normandy butter and shaved summer truffles.',
          image: BRAND_ASSETS.fineDiningShowcase,
        },
        {
          id: 'tbn-slide-3',
          state: 'Puglia',
          title: 'Artisan Burrata & Tuscan Bruschetta',
          subtitle: 'Creamy Pugliese burrata paired with charred sourdough crostini and cold-pressed Sicilian olive oil.',
          image: BRAND_ASSETS.cafeBakeryShowcase,
        },
        {
          id: 'tbn-slide-4',
          state: 'Veneto',
          title: 'Espresso Mascarpone Tiramisu',
          subtitle: 'Single-origin espresso ladyfingers layered with whipped zabaglione and bitter Valrhona cocoa.',
          image: BRAND_ASSETS.cafeBakeryShowcase,
        },
      ];
    }
    return signatureDishes.length > 0
      ? signatureDishes.map((d, idx) => ({
          id: d.id || `slide-${idx}`,
          state: d.region || websiteConfig?.restaurantType || 'Chef Selection',
          title: d.name,
          subtitle: d.description,
          image: d.image || BRAND_ASSETS.fineDiningShowcase,
        }))
      : undefined;
  }, [isSattvicOutlet, isRoyalBiryani, isTrattoria, signatureDishes, websiteConfig?.restaurantType]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-parchment min-h-screen text-charcoal pb-12 relative overflow-hidden"
    >
      {isSattvicOutlet && <SattvicParticles />}
      <JaliTexture variant="lotus" opacity={isSattvicOutlet ? 0.26 : 0.08} />
      {/* Delicate Page-Wide Linen Overlay for premium organic feel */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] bg-[radial-gradient(#C8650A_0.5px,transparent_0.5px)] [background-size:24px_24px] z-2" />

      {/* Dynamic CMS Announcement Banner */}
      <CmsAnnouncementBanner />

      {/* SECTION 1: WELCOME SECTION WITH REGIONAL CAROUSEL & RESTAURANT PHILOSOPHY */}
      <WelcomeRegionalSection
        id="welcome-section"
        variant="hero"
        tenantSlug={activeTenant?.slug}
        slides={outletSlides}
        slideCategorySuffix={isSattvicOutlet ? 'Heritage Platter' : isRoyalBiryani ? 'Royal Kitchen' : 'Trattoria Craft'}
        carouselAriaLabel={isSattvicOutlet ? 'Regional Indian Thali Highlights' : `${displayName} Signature Highlights`}
        primaryCtaLink={
          effectiveIsDemo
            ? `/demo?view=menu&tenant=${activeTenant?.slug || 'sri-harivansh'}`
            : undefined
        }
        secondaryCtaText={
          isSattvicOutlet ? undefined : `Explore ${displayName} Menu`
        }
        secondaryCtaLink={
          effectiveIsDemo
            ? `/demo?view=menu&tenant=${activeTenant?.slug || 'sri-harivansh'}`
            : activeTenant?.slug
              ? `/menu?tenant=${activeTenant.slug}`
              : '/menu'
        }
        headline={
          isSattvicOutlet
            ? undefined
            : websiteConfig?.heroTitle || `Welcome to ${displayName}`
        }
        tagline={
          websiteConfig?.heroSubtitle ||
          activeTenant?.tagline ||
          undefined
        }
        badgeText={
          isSattvicOutlet
            ? undefined
            : websiteConfig?.heroBadge || `${websiteConfig?.restaurantType || 'Fine Dining'} · ${websiteConfig?.dietaryBadgeLabel || 'Freshly Prepared'}`
        }
        philosophyBody={
          isSattvicOutlet
            ? undefined
            : websiteConfig?.heroDescription || `Experience curated flavors at ${displayName}, prepared fresh daily with locally sourced ingredients, attentive floor hospitality, and instant table QR service.`
        }
        highlights={
          isSattvicOutlet
            ? undefined
            : [
                {
                  title: websiteConfig?.reassuranceBadges?.[0]?.title || 'Cooked Fresh Daily',
                  description: websiteConfig?.reassuranceBadges?.[0]?.subtitle || 'Small-batch kitchen preparation for every service.',
                },
                {
                  title: websiteConfig?.reassuranceBadges?.[1]?.title || websiteConfig?.dietaryBadgeLabel || 'Transparent Ingredients',
                  description: websiteConfig?.reassuranceBadges?.[1]?.subtitle || 'Clear allergen & dietary labeling on every plate.',
                },
                {
                  title: websiteConfig?.reassuranceBadges?.[2]?.title || 'Seamless Table QR',
                  description: websiteConfig?.reassuranceBadges?.[2]?.subtitle || 'Instant menu browsing and floor captain calls.',
                },
              ]
        }
      />

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 2: LUXURY PILLARS OF TRUST */}
      <motion.section 
        id="trust-bar" 
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="w-full bg-forest-dark py-16 select-none border-y border-gold/30 relative overflow-hidden"
      >
        <div className="absolute inset-0 bg-[radial-gradient(rgba(200,101,10,0.05)_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        <ClimbingRoseVine side="left" color="yellow" />
        <ClimbingRoseVine side="right" color="yellow" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            
            {/* Pillar A */}
            <motion.div 
              whileHover={{ y: -6 }}
              className="bg-[#133721] border border-gold/15 p-6 rounded-2xl space-y-4 text-center transition-all duration-300 shadow-xl"
            >
              <div className="w-12 h-12 bg-saffron/15 rounded-full border border-saffron/30 flex items-center justify-center mx-auto text-saffron">
                <Leaf className="w-6 h-6" />
              </div>
              <h3 className="font-cormorant font-bold text-xl text-parchment tracking-wide">
                {isSattvicOutlet
                  ? 'No Onion & Garlic'
                  : websiteConfig?.reassuranceBadges?.[0]?.title || websiteConfig?.dietaryBadgeLabel || 'Curated Dietary Purity'}
              </h3>
              <p className="font-dm text-xs text-parchment-light/80 leading-relaxed max-w-xs mx-auto">
                {isSattvicOutlet
                  ? 'Carefully separated kitchen environment with separate cook lines matching strict ancient Sattvic and Jain rules.'
                  : websiteConfig?.reassuranceBadges?.[0]?.subtitle || `Prepared in dedicated stations honoring ${websiteConfig?.dietaryBadgeLabel || 'our house dietary standards'} and clear allergen tags.`}
              </p>
            </motion.div>

            {/* Pillar B */}
            <motion.div 
              whileHover={{ y: -6 }}
              className="bg-[#133721] border border-gold/15 p-6 rounded-2xl space-y-4 text-center transition-all duration-300 shadow-xl"
            >
              <div className="w-12 h-12 bg-saffron/15 rounded-full border border-saffron/30 flex items-center justify-center mx-auto text-saffron">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="font-cormorant font-bold text-xl text-parchment tracking-wide">
                {isSattvicOutlet
                  ? `${statesCount}+ States Covered`
                  : websiteConfig?.reassuranceBadges?.[1]?.title || `${websiteConfig?.cuisineTypes?.length || 1} Signature Cuisines`}
              </h3>
              <p className="font-dm text-xs text-parchment-light/80 leading-relaxed max-w-xs mx-auto">
                {isSattvicOutlet
                  ? 'No generalized tastes. Authentic family secret recipes from Rajasthan, Gujarat, UP, West Bengal, Telangana, and Andhra.'
                  : websiteConfig?.reassuranceBadges?.[1]?.subtitle || `Featuring ${(websiteConfig?.cuisineTypes || ['House Specialties']).join(', ')} crafted fresh by our culinary brigade.`}
              </p>
            </motion.div>

            {/* Pillar C */}
            <motion.div 
              whileHover={{ y: -6 }}
              className="bg-[#133721] border border-gold/15 p-6 rounded-2xl space-y-4 text-center transition-all duration-300 shadow-xl"
            >
              <div className="w-12 h-12 bg-saffron/15 rounded-full border border-saffron/30 flex items-center justify-center mx-auto text-saffron">
                <Flame className="w-6 h-6" />
              </div>
              <h3 className="font-cormorant font-bold text-xl text-parchment tracking-wide">
                {recipesCount}+ Fresh Preparations
              </h3>
              <p className="font-dm text-xs text-parchment-light/80 leading-relaxed max-w-xs mx-auto">
                Crafted fresh in smaller batches throughout every dining service so every course arrives vibrant and warm.
              </p>
            </motion.div>

            {/* Pillar D */}
            <motion.div 
              whileHover={{ y: -6 }}
              className="bg-[#133721] border border-gold/15 p-6 rounded-2xl space-y-4 text-center transition-all duration-300 shadow-xl"
            >
              <div className="w-12 h-12 bg-saffron/15 rounded-full border border-saffron/30 flex items-center justify-center mx-auto text-saffron">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="font-cormorant font-bold text-xl text-parchment tracking-wide">
                {websiteConfig?.reassuranceBadges?.[2]?.title || '100% Fresh Ingredients'}
              </h3>
              <p className="font-dm text-xs text-parchment-light/80 leading-relaxed max-w-xs mx-auto">
                {websiteConfig?.reassuranceBadges?.[2]?.subtitle || 'Zero artificial preservatives, pre-made shortcuts, or heavy chemical additives — hand-selected daily.'}
              </p>
            </motion.div>

          </div>
        </div>
      </motion.section>

      {/* SECTION 3: SIGNATURE DISHES */}
      <motion.section 
        id="signature-dishes" 
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="w-full relative overflow-hidden py-16"
      >
        <ClimbingRoseVine side="left" color="pink" />
        <ClimbingRoseVine side="right" color="pink" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center space-y-2.5 mb-12">
            <h2 className="text-4xl font-cormorant font-medium text-charcoal">
              Signature Dishes
            </h2>
            <div className="h-[2px] w-12 bg-saffron mx-auto rounded-full" />
            <p className="font-cormorant italic text-lg text-muted max-w-md mx-auto">
              "A few things people keep coming back for"
            </p>
          </div>

          {/* 3 Cards Grid Preview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {signatureDishes.map((dish, idx) => (
              <DishCard key={dish.id} dish={dish} index={idx} />
            ))}
          </div>

          {/* See full menu CTA */}
          <div className="text-center mt-12">
            <Link
              to={effectiveIsDemo ? `/demo?view=menu&tenant=${activeTenant?.slug || 'sri-harivansh'}` : '/menu'}
              className="group inline-flex items-center gap-2.5 px-8 py-3.5 border-2 border-saffron hover:bg-saffron hover:text-white text-saffron rounded-full font-dm text-sm font-semibold transition-all cursor-pointer shadow-xs hover:shadow-md"
            >
              <Utensils className="w-4 h-4 text-inherit group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300 shrink-0" />
              <span>See Full Menu</span>
              <ArrowRight className="w-4 h-4 text-inherit group-hover:translate-x-1 transition-transform duration-200 shrink-0" />
            </Link>
          </div>
        </div>
      </motion.section>

      {/* SECTION 4: INTERACTIVE AYURVEDIC RECOMMENDER & WISDOM BANNER (Sattvic outlets only) */}
      {(isSattvicOutlet && activeTenant?.featureEntitlements?.ayurvedicRecommender !== false && websiteConfig?.showAyurvedicRecommender !== false) && (
        <>
          {/* LOTUS DIVIDER */}
          <LotusDivider />

          <motion.section 
            id="ayurvedic-recommender-section" 
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="w-full relative overflow-hidden py-4"
          >
            <ClimbingRoseVine side="left" color="red" />
            <ClimbingRoseVine side="right" color="red" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <AyurvedicRecommender />
            </div>
          </motion.section>
        </>
      )}

      {/* INTERACTIVE SACRED BANNER: PILLARS OF AYURVEDA (Sattvic outlets only) */}
      {(isSattvicOutlet && activeTenant?.featureEntitlements?.ayurvedaWisdomBanner !== false && websiteConfig?.showAyurvedaWisdomBanner !== false) && (
        <>
          {/* LOTUS DIVIDER */}
          <LotusDivider />

          <section id="ayurveda-wisdom-banner" className="w-full relative overflow-hidden py-10">
            <ClimbingRoseVine side="left" color="red" />
            <ClimbingRoseVine side="right" color="red" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className={`relative rounded-3xl overflow-hidden border border-gold/40 shadow-2xl py-12 px-6 sm:px-12 text-center transition-all ${
                  websiteConfig?.wisdomBannerThemeBg === 'forest'
                    ? 'bg-[#0F2A1D] text-parchment'
                    : websiteConfig?.wisdomBannerThemeBg === 'maroon'
                    ? 'bg-[#3B1214] text-parchment'
                    : websiteConfig?.wisdomBannerThemeBg === 'parchment'
                    ? 'bg-[#FAF6ED] text-charcoal border-gold/50'
                    : 'bg-[#18181B] text-parchment'
                }`}
              >
                {/* Glassmorphic Background image opacity */}
                <div 
                  className="absolute inset-0 bg-cover bg-center opacity-[0.12] mix-blend-overlay pointer-events-none"
                  style={{ backgroundImage: `url(${BRAND_ASSETS.kitchen})` }}
                />
                {/* Saffron and Forest glowing background orbs */}
                <div className="absolute -top-24 -left-24 w-60 h-60 rounded-full bg-saffron/10 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -right-24 w-60 h-60 rounded-full bg-forest/15 blur-3xl pointer-events-none" />

                <div className="relative z-10 max-w-3xl mx-auto space-y-6">
                  <span 
                    className={`${websiteConfig?.wisdomBannerFontFamily || 'font-yatra'} text-gold/85 text-xs sm:text-sm uppercase tracking-widest block`}
                    style={{ color: websiteConfig?.wisdomBannerAccentColor || '#C8650A' }}
                  >
                    {websiteConfig?.wisdomBannerTagline || '✦ सत्त्वशुद्धौ ध्रुवा स्मृतिः ✦'}
                  </span>
                  <h2 
                    className={`text-3xl sm:text-4xl ${websiteConfig?.wisdomBannerFontFamily || 'font-yatra'} tracking-wide leading-tight`}
                    style={{ color: websiteConfig?.wisdomBannerHeadingColor || '#FDFBF7' }}
                  >
                    {websiteConfig?.wisdomBannerTitle || 'Pillars of Sattvic Ayurveda'}
                  </h2>
                  <p 
                    className="font-dm text-xs sm:text-sm max-w-lg mx-auto leading-relaxed"
                    style={{ color: websiteConfig?.wisdomBannerTextColor || '#EFE9DD' }}
                  >
                    {websiteConfig?.wisdomBannerDescription || 'Our culinary philosophy is rooted deeply in the ancient Charaka Samhita. Explore how pure elements directly revitalize your body, mind, and consciousness.'}
                  </p>

                  {/* Selector Tabs */}
                  <div className="flex justify-center items-center gap-2.5 sm:gap-4 pt-4 flex-wrap">
                    {[
                      { id: 'prana', label: 'Prana (Vitality)', icon: '🔥' },
                      { id: 'ahimsa', label: 'Ahimsa (Compassion)', icon: '🌱' },
                      { id: 'ojas', label: 'Ojas (Radiance)', icon: '✨' }
                    ].map((tab) => {
                      const isActive = activePillar === tab.id;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActivePillar(tab.id as any)}
                          className={`px-5 py-3 rounded-full font-dm text-xs font-semibold flex items-center gap-2 border transition-all duration-300 cursor-pointer ${
                            isActive
                              ? 'bg-saffron text-white border-saffron shadow-lg scale-105'
                              : 'bg-black/30 text-parchment-light border-white/10 hover:border-saffron/40 hover:bg-black/40'
                          }`}
                        >
                          <span>{tab.icon}</span>
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Interactive Tab Contents */}
                  <div className="pt-4 min-h-[140px] flex items-center justify-center">
                    <AnimatePresence mode="wait">
                      {activePillar === 'prana' && (
                        <motion.div
                          key="prana"
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          className="space-y-3"
                        >
                          <h3 
                            className={`${websiteConfig?.wisdomBannerFontFamily || 'font-yatra'} text-lg`}
                            style={{ color: websiteConfig?.wisdomBannerAccentColor || '#C8650A' }}
                          >
                            {websiteConfig?.wisdomPillar1Title || 'PRANA ✦ The Life-Force Energy'}
                          </h3>
                          <p 
                            className="font-dm text-xs sm:text-sm leading-relaxed max-w-xl mx-auto"
                            style={{ color: websiteConfig?.wisdomBannerTextColor || '#EFE9DD' }}
                          >
                            {websiteConfig?.wisdomPillar1Desc || 'Food eaten within 3 hours of cooking retains peak life-force. We stand strictly against microwaving, canning, freezing, or chemical preservatives so you receive pure, untampered vitality in every bite.'}
                          </p>
                        </motion.div>
                      )}

                      {activePillar === 'ahimsa' && (
                        <motion.div
                          key="ahimsa"
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          className="space-y-3"
                        >
                          <h3 
                            className={`${websiteConfig?.wisdomBannerFontFamily || 'font-yatra'} text-lg`}
                            style={{ color: websiteConfig?.wisdomBannerAccentColor || '#C8650A' }}
                          >
                            {websiteConfig?.wisdomPillar2Title || 'AHIMSA ✦ Non-Violence & Purity'}
                          </h3>
                          <p 
                            className="font-dm text-xs sm:text-sm leading-relaxed max-w-xl mx-auto"
                            style={{ color: websiteConfig?.wisdomBannerTextColor || '#EFE9DD' }}
                          >
                            {websiteConfig?.wisdomPillar2Desc || 'We source 100% cruelty-free, organic, and pure vegetarian milk products. Absolutely zero eggs, onions, garlic, or leeks are allowed inside our sacred workspace, protecting your digestive tract from heavy, restless energies.'}
                          </p>
                        </motion.div>
                      )}

                      {activePillar === 'ojas' && (
                        <motion.div
                          key="ojas"
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4 }}
                          className="space-y-3"
                        >
                          <h3 
                            className={`${websiteConfig?.wisdomBannerFontFamily || 'font-yatra'} text-lg`}
                            style={{ color: websiteConfig?.wisdomBannerAccentColor || '#C8650A' }}
                          >
                            {websiteConfig?.wisdomPillar3Title || 'OJAS ✦ Radiant Vitality & Peace'}
                          </h3>
                          <p 
                            className="font-dm text-xs sm:text-sm leading-relaxed max-w-xl mx-auto"
                            style={{ color: websiteConfig?.wisdomBannerTextColor || '#EFE9DD' }}
                          >
                            {websiteConfig?.wisdomPillar3Desc || 'Sattvic ingredients like pure cow ghee, dynamic saffron, and hand-ground cardamom nourish the finest tissues of the brain, inducing feelings of profound mental clarity, high physical endurance, and deep, lasting serenity.'}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="pt-2">
                    <Link
                      to="/about"
                      className="inline-flex items-center gap-2 text-xs font-dm font-bold text-saffron hover:text-gold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      <span>Read Charaka Samhita guidelines →</span>
                    </Link>
                  </div>
                </div>
              </motion.div>
            </div>
          </section>
        </>
      )}

      {/* SECTION 5: OFFICE BOX SERVICE TEASER */}
      {websiteConfig?.showOfficeBoxTeaser !== false && (
        <>
          {/* LOTUS DIVIDER */}
          <LotusDivider />

          <motion.section 
            id="office-box-teaser" 
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white border-y border-gold py-16 w-full relative overflow-hidden"
          >
            <ClimbingRoseVine side="left" color="white" />
            <ClimbingRoseVine side="right" color="white" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                
                {/* Left Content Column */}
                <div className="space-y-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-forest-light text-forest-dark border border-forest/10 rounded-full text-xs font-dm font-medium">
                    <Box className="w-3.5 h-3.5 text-forest" />
                    <span>{websiteConfig?.officeBoxTeaserBadge || 'For Offices and Corporates'}</span>
                  </div>
                  <h2 className="text-4xl font-cormorant font-medium text-charcoal">
                    {websiteConfig?.officeBoxTeaserTitle || (isSattvicOutlet ? 'Sattvic Meals for Your Office' : `Team Meal Boxes from ${displayName}`)}
                  </h2>
                  <p className="font-dm text-base text-muted leading-relaxed">
                    {websiteConfig?.officeBoxTeaserDescription || (isSattvicOutlet
                      ? 'Customizable daily meal boxes for your team — choose what each person eats, on which day, at the price that works for you. Delivered hot and fresh across primary Hyderabad corporate zones.'
                      : `Customizable recurring meal boxes prepared fresh by ${displayName} — tailored per team member, delivered warm on your preferred corporate schedule.`)}
                  </p>

                  {/* Feature Rows */}
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center gap-3.5">
                      <div className="p-2 bg-parchment rounded-xl text-saffron border border-gold/10">
                        <Box className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-cormorant font-bold text-lg text-charcoal">
                          {websiteConfig?.officeBoxTeaserFeature1Title || 'Customize by Day and Person'}
                        </h4>
                        <p className="font-dm text-xs text-muted">
                          {websiteConfig?.officeBoxTeaserFeature1Desc || 'No forced menus. Every team member selects what they enjoy.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="p-2 bg-parchment rounded-xl text-saffron border border-gold/10">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-cormorant font-bold text-lg text-charcoal">
                          {websiteConfig?.officeBoxTeaserFeature2Title || 'Flexible Subscriptions'}
                        </h4>
                        <p className="font-dm text-xs text-muted">
                          {websiteConfig?.officeBoxTeaserFeature2Desc || 'Choose weekly scheduling or pay-per-box flexible plans.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3.5">
                      <div className="p-2 bg-parchment rounded-xl text-saffron border border-gold/10">
                        <Leaf className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-cormorant font-bold text-lg text-charcoal">
                          {websiteConfig?.officeBoxTeaserFeature3Title || (isSattvicOutlet ? 'Pure Sattvic Integrity' : 'Fresh Kitchen Quality')}
                        </h4>
                        <p className="font-dm text-xs text-muted">
                          {websiteConfig?.officeBoxTeaserFeature3Desc || (isSattvicOutlet
                            ? 'Zero MSG, cooked fresh every morning in a holy kitchen.'
                            : `Crafted fresh each morning at ${displayName} with transparent allergen labeling.`)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <Link
                      to={effectiveIsDemo ? `/demo?view=lunch-box&tenant=${activeTenant?.slug || 'sri-harivansh'}` : '/office-box'}
                      className="group inline-flex items-center gap-2.5 px-8 py-3.5 bg-saffron hover:bg-saffron-dark text-white rounded-full font-dm text-sm font-semibold transition-all shadow-md hover:shadow-lg cursor-pointer"
                    >
                      <Utensils className="w-4.5 h-4.5 text-parchment-light group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300 shrink-0" />
                      <span>{websiteConfig?.officeBoxTeaserCtaText?.replace(' →', '') || 'Explore Office Box Service'}</span>
                      <ArrowRight className="w-4 h-4 text-parchment-light group-hover:translate-x-1 transition-transform duration-200 shrink-0" />
                    </Link>
                  </div>
                </div>

                {/* Right Visual Compartments Box */}
                <div className="flex justify-center items-center">
                  <div className="w-full max-w-md p-6 bg-white rounded-2xl border border-gold shadow-lg space-y-4 z-10">
                    <h3 className="font-cormorant font-bold text-xl text-center text-charcoal border-b border-gold/20 pb-2">
                      Representative Lunch Box Blueprint
                    </h3>
                    
                    {/* Visual grid layout representing a compartmentalized meal box with asymmetric parallax scroll movement */}
                    <div className="grid grid-cols-2 gap-3 aspect-square max-h-[300px] overflow-visible">
                      {/* Compartment A */}
                      <motion.div 
                        whileHover={{ scale: 1.03 }}
                        style={{ y: yParallaxLeft }}
                        className="relative border border-gold/40 rounded-xl overflow-hidden p-3 flex flex-col justify-between group cursor-pointer shadow-xs"
                      >
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                          style={{ 
                            backgroundImage: `url(${websiteConfig?.officeBoxTeaserImage || BRAND_ASSETS.thaliHero})`,
                            backgroundPosition: '20% 30%'
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/40 to-charcoal/20 z-0" />
                        <span className="relative z-10 text-[9px] font-dm text-saffron font-bold uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded backdrop-blur-xs self-start">
                          {isSattvicOutlet ? 'Sattvic Dal' : isRoyalBiryani ? 'Awadhi Gravy' : 'Soup & Antipasti'}
                        </span>
                        <span className="relative z-10 font-cormorant font-bold text-sm text-parchment leading-tight group-hover:text-gold transition-colors">
                          {isSattvicOutlet ? 'Signature Dal (Makhani / Fry)' : isRoyalBiryani ? '24-Hr Dal Makhani / Salan' : 'Porcini Velouté & Caprese'}
                        </span>
                      </motion.div>

                      {/* Compartment B */}
                      <motion.div 
                        whileHover={{ scale: 1.03 }}
                        style={{ y: yParallaxRight }}
                        className="relative border border-gold/40 rounded-xl overflow-hidden p-3 flex flex-col justify-between group cursor-pointer shadow-xs"
                      >
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                          style={{ 
                            backgroundImage: `url(${
                              isSattvicOutlet
                                ? BRAND_ASSETS.kitchen
                                : isRoyalBiryani
                                  ? BRAND_ASSETS.craftGrillShowcase
                                  : BRAND_ASSETS.fineDiningShowcase
                            })`,
                            backgroundPosition: 'center'
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/40 to-charcoal/20 z-0" />
                        <span className="relative z-10 text-[9px] font-dm text-saffron font-bold uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded backdrop-blur-xs self-start">
                          {isSattvicOutlet ? 'Fresh Curry' : isRoyalBiryani ? 'Charcoal & Curry' : 'Woodfired Main'}
                        </span>
                        <span className="relative z-10 font-cormorant font-bold text-sm text-parchment leading-tight group-hover:text-gold transition-colors">
                          {isSattvicOutlet ? 'Regional Sabzi / Curry' : isRoyalBiryani ? 'Butter Chicken / Paneer Tikka' : 'Pesto Penne / Margherita'}
                        </span>
                      </motion.div>

                      {/* Compartment C */}
                      <motion.div 
                        whileHover={{ scale: 1.03 }}
                        style={{ y: yParallaxLeft }}
                        className="relative border border-gold/40 rounded-xl overflow-hidden p-3 flex flex-col justify-between group cursor-pointer shadow-xs"
                      >
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                          style={{ 
                            backgroundImage: `url(${websiteConfig?.officeBoxTeaserImage || BRAND_ASSETS.thaliHero})`,
                            backgroundPosition: '80% 50%'
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/40 to-charcoal/20 z-0" />
                        <span className="relative z-10 text-[9px] font-dm text-saffron font-bold uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded backdrop-blur-xs self-start">
                          {isSattvicOutlet ? 'Sacred Grain' : isRoyalBiryani ? 'Dum Basmati' : 'Sourdough & Risotto'}
                        </span>
                        <span className="relative z-10 font-cormorant font-bold text-sm text-parchment leading-tight group-hover:text-gold transition-colors">
                          {isSattvicOutlet ? 'Fragrant Rice / Pulav' : isRoyalBiryani ? 'Zafrani Biryani / Garlic Naan' : 'Herb Risotto / Rosemary Focaccia'}
                        </span>
                      </motion.div>

                      {/* Compartment D */}
                      <motion.div 
                        whileHover={{ scale: 1.03 }}
                        style={{ y: yParallaxRight }}
                        className="relative border border-gold/40 rounded-xl overflow-hidden p-3 flex flex-col justify-between group cursor-pointer shadow-xs"
                      >
                        <div 
                          className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                          style={{ 
                            backgroundImage: `url(${
                              isSattvicOutlet
                                ? BRAND_ASSETS.beverage
                                : isRoyalBiryani
                                  ? BRAND_ASSETS.beverage
                                  : BRAND_ASSETS.cafeBakeryShowcase
                            })`,
                            backgroundPosition: 'center'
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/90 via-charcoal/40 to-charcoal/20 z-0" />
                        <span className="relative z-10 text-[9px] font-dm text-saffron font-bold uppercase tracking-widest bg-white/15 px-2 py-0.5 rounded backdrop-blur-xs self-start">
                          {isTrattoria ? 'Italian Dolci' : 'Accompaniment'}
                        </span>
                        <span className="relative z-10 font-cormorant font-bold text-sm text-parchment leading-tight group-hover:text-gold transition-colors">
                          {isSattvicOutlet ? 'Roti / Sweet / Salad' : isRoyalBiryani ? 'Burani Raita & Shahi Tukda' : 'Espresso Tiramisu & Gelato'}
                        </span>
                      </motion.div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </motion.section>
        </>
      )}

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 6: TESTIMONIALS (DYNAMIC SLIDER) */}
      <motion.section 
        id="testimonials-section" 
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="w-full relative overflow-hidden py-12"
      >
        <ClimbingRoseVine side="left" color="white" />
        <ClimbingRoseVine side="right" color="white" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center space-y-2.5 mb-10">
            <h2 className="text-4xl font-cormorant font-medium text-charcoal">
              What Our Guests Say
            </h2>
            <div className="h-[2px] w-12 bg-saffron mx-auto rounded-full" />
            <p className="font-dm text-xs text-muted max-w-sm mx-auto">
              Verified dining impressions from patrons of {displayName}.
            </p>
          </div>

          {/* Testimonials Slider */}
          <div className="max-w-3xl mx-auto relative px-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTestimonial}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="bg-white p-8 sm:p-12 rounded-3xl border border-gold flex flex-col justify-between shadow-md relative overflow-hidden min-h-[220px]"
              >
                <div className="absolute top-0 right-6 text-gold/10 font-yatra text-9xl pointer-events-none select-none">
                  ”
                </div>
                
                <div className="space-y-6 relative z-10">
                  <div className="flex gap-1 text-gold">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4.5 h-4.5 fill-current" />
                    ))}
                  </div>
                  <p className="font-cormorant italic text-lg sm:text-xl text-charcoal leading-relaxed">
                    {(isSattvicOutlet
                      ? [
                          '"Finally a place in Hyderabad that takes regional Indian food seriously. The Dal Baati alone is worth the trip."',
                          '"As a Jain, I trust this kitchen completely. No onion, no garlic options are genuinely available — not just a menu note."',
                          '"The Thandai here is the best I have had outside Varanasi. They do not cut corners on anything."',
                          '"Sattvic lunch boxes delivered on time. It has restored my afternoon productivity and general body vitality."',
                        ]
                      : [
                          `"${displayName} sets the bar high — every course came out piping hot and scanning the table QR was effortless."`,
                          `"Loved the dietary filter tags and instant waiter bell right from our table. Zero waiting for menus or water."`,
                          `"Clean flavors, generous portions, and genuinely responsive floor service at ${displayName}."`,
                          `"We booked a family table online and ordered smoothly from our phones — easily our favorite spot in town."`,
                        ])[activeTestimonial]}
                  </p>
                </div>
                
                <div className="mt-8 border-t border-gold/15 pt-5 flex justify-between items-center relative z-10">
                  <div>
                    <h5 className="font-dm font-bold text-sm text-charcoal">
                      {['Priya Sharma', 'Rahul Mehta', 'Ananya Reddy', 'Vikram Dev'][activeTestimonial]}
                    </h5>
                    <span className="font-dm text-xs text-muted">
                      {isSattvicOutlet
                        ? ['Banjara Hills, Hyderabad', 'Jubilee Hills, Hyderabad', 'Madhapur, Hyderabad', 'Gachibowli, Hyderabad'][activeTestimonial]
                        : `Verified Diner · ${displayName}`}
                    </span>
                  </div>
                  
                  <span className="font-dm text-[10px] text-saffron uppercase tracking-widest font-bold border border-gold/35 px-3 py-1 rounded-full bg-gold-light">
                    Verified Guest
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Navigation Controls */}
            <div className="flex justify-center items-center gap-6 mt-6">
              <button
                onClick={() => setActiveTestimonial((prev) => (prev - 1 + 4) % 4)}
                className="p-2.5 rounded-full border border-gold hover:bg-gold/10 text-saffron transition-all cursor-pointer bg-white shadow-sm"
                aria-label="Previous Testimonial"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              
              {/* Dot Indicators */}
              <div className="flex items-center gap-2">
                {[0, 1, 2, 3].map((idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveTestimonial(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeTestimonial === idx ? 'w-6 bg-saffron' : 'w-2 bg-gold/30 hover:bg-gold/50'
                    }`}
                    aria-label={`Go to testimonial ${idx + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={() => setActiveTestimonial((prev) => (prev + 1) % 4)}
                className="p-2.5 rounded-full border border-gold hover:bg-gold/10 text-saffron transition-all cursor-pointer bg-white shadow-sm"
                aria-label="Next Testimonial"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Dynamic Content Management System (CMS) Stories & Insights */}
      <CmsStoriesGrid />

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 7: FIND US AND QUICK RESERVE */}
      <motion.section 
        id="reservation-section" 
        initial={{ opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="w-full relative overflow-hidden py-6"
      >
        <ClimbingRoseVine side="left" color="white" />
        <ClimbingRoseVine side="right" color="white" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 border border-gold rounded-3xl overflow-hidden shadow-lg">
          
          {/* Left: Find Us details */}
          <div className="bg-forest text-white p-8 sm:p-12 space-y-8 flex flex-col justify-between">
            <div className="space-y-6">
              <h2 className="text-4xl font-cormorant text-parchment font-medium border-b border-gold/30 pb-4">
                Find Us
              </h2>
              
              <div className="space-y-5 text-sm font-dm text-parchment-light/95">
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-5 h-5 shrink-0 text-parchment mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Address:</strong>
                    <span>{displayAddress}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Clock className="w-5 h-5 shrink-0 text-parchment mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Operating Hours:</strong>
                    <span>{displayHours}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <Phone className="w-5 h-5 shrink-0 text-parchment mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">Phone Number:</strong>
                    <span>{contactPhone}</span>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <MessageSquare className="w-5 h-5 shrink-0 text-parchment mt-0.5" />
                  <div>
                    <strong className="text-white block mb-0.5">WhatsApp Chat Support:</strong>
                    <span>{whatsappNumber} (Responds instantly)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Google Maps link card */}
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${displayName} ${displayAddress}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="h-44 rounded-2xl bg-forest-dark hover:bg-forest-dark/90 border border-gold/25 flex flex-col items-center justify-center text-center p-4 transition-colors group"
            >
              <MapPin className="w-8 h-8 text-saffron mb-2 group-hover:scale-110 transition-transform" />
              <span className="font-dm text-xs font-semibold text-parchment">Open {displayName} in Google Maps</span>
              <span className="font-dm text-[10px] text-parchment-light/70 mt-1 max-w-[260px] line-clamp-2">{displayAddress}</span>
            </a>
          </div>

          {/* Right: Quick Reserve Form */}
          <div className="bg-parchment-light p-8 sm:p-12 flex flex-col justify-center">
            <div className="space-y-4 mb-6">
              <h2 className="text-3xl font-cormorant font-medium text-charcoal">
                Reserve a Table
              </h2>
              <p className="font-dm text-xs text-muted">
                {isSattvicOutlet
                  ? 'Dine in an atmosphere of peace, devotion, and purity. Fill out details to secure your slot.'
                  : `Book your table at ${displayName} for freshly prepared dining and attentive hospitality.`}
              </p>
            </div>

            {isReserved ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-6 bg-white border border-gold rounded-2xl text-center space-y-4 shadow-sm"
              >
                <div className="w-12 h-12 bg-forest-light text-forest rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6 stroke-[3]" />
                </div>
                <h3 className="font-cormorant font-bold text-2xl text-charcoal">Reservation Submitted!</h3>
                <p className="font-dm text-sm text-muted">
                  {effectiveIsDemo
                    ? 'Reservation logged in sandbox memory for this outlet—no real WhatsApp message was sent.'
                    : 'We have forwarded your request. Opening WhatsApp to securely deliver your instant booking token...'}
                </p>
              </motion.div>
            ) : (
              <form onSubmit={handleQuickReserveSubmit} className="space-y-4 text-xs font-dm">
                <div>
                  <label className="block text-charcoal font-medium mb-1.5 uppercase tracking-wider text-[10px]">Full Name:</label>
                  <input
                    type="text"
                    required
                    value={reserveName}
                    onChange={(e) => setReserveName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-charcoal font-medium mb-1.5 uppercase tracking-wider text-[10px]">Phone Number:</label>
                    <input
                      type="tel"
                      required
                      value={reservePhone}
                      onChange={(e) => setReservePhone(e.target.value)}
                      placeholder="e.g. +91 9876543210"
                      className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-charcoal font-medium mb-1.5 uppercase tracking-wider text-[10px]">Guests Count:</label>
                    <select
                      value={reserveGuests}
                      onChange={(e) => setReserveGuests(e.target.value)}
                      className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 10, 12].map(num => (
                        <option key={num} value={num}>{num} Guests</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-charcoal font-medium mb-1.5 uppercase tracking-wider text-[10px]">Booking Date:</label>
                    <input
                      type="date"
                      required
                      value={reserveDate}
                      onChange={(e) => setReserveDate(e.target.value)}
                      className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-charcoal font-medium mb-1.5 uppercase tracking-wider text-[10px]">Preferred Time:</label>
                    <select
                      value={reserveTime}
                      onChange={(e) => setReserveTime(e.target.value)}
                      required
                      className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer"
                    >
                      <option value="">Select Time Slot</option>
                      {['12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', '3:00 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'].map(slot => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Confirm Reservation</span>
                  </button>
                </div>
                
                <p className="text-[10px] text-muted text-center italic mt-1.5">
                  *We will send a quick reservation confirmation details via WhatsApp within 2 hours.
                </p>
              </form>
            )}
          </div>

        </div>
        </div>
      </motion.section>

    </motion.div>
  );
};
