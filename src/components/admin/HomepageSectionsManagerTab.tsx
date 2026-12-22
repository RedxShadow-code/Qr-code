import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Eye, 
  EyeOff, 
  Check, 
  Sparkles, 
  Heart, 
  Box, 
  RotateCcw, 
  ShieldCheck, 
  Sliders, 
  ExternalLink,
  Calendar,
  Leaf,
  Flame,
  Palette,
  Type,
  Lock,
  QrCode,
  ShoppingBag,
  Compass,
  Info,
  CheckCircle2
} from 'lucide-react';
import { useMenu, defaultWebsiteConfig } from '../../context/MenuContext';
import { Link } from 'react-router-dom';

export const HomepageSectionsManagerTab: React.FC = () => {
  const { websiteConfig, updateWebsiteConfig, activeTenant } = useMenu();

  // Entitlements from Super Admin allotment
  const entitlements = activeTenant?.featureEntitlements || {
    ayurvedicRecommender: true,
    ayurvedaWisdomBanner: true,
    officeBoxService: true,
    qrScanner: true,
    cartOrdering: true,
    orderTracker: true
  };

  // SECTION 4: Ayurvedic Harmonizer States
  const [showAyurvedicRecommender, setShowAyurvedicRecommender] = useState<boolean>(
    websiteConfig?.showAyurvedicRecommender !== false
  );
  const [ayurvedicSectionTitle, setAyurvedicSectionTitle] = useState<string>(
    websiteConfig?.ayurvedicSectionTitle || defaultWebsiteConfig.ayurvedicSectionTitle
  );
  const [ayurvedicSectionSubtitle, setAyurvedicSectionSubtitle] = useState<string>(
    websiteConfig?.ayurvedicSectionSubtitle || defaultWebsiteConfig.ayurvedicSectionSubtitle
  );
  const [ayurvedicBadgeText, setAyurvedicBadgeText] = useState<string>(
    websiteConfig?.ayurvedicBadgeText || defaultWebsiteConfig.ayurvedicBadgeText
  );
  const [ayurvedicDescription, setAyurvedicDescription] = useState<string>(
    websiteConfig?.ayurvedicDescription || defaultWebsiteConfig.ayurvedicDescription
  );
  const [ayurvedicFontFamily, setAyurvedicFontFamily] = useState<string>(
    websiteConfig?.ayurvedicFontFamily || defaultWebsiteConfig.ayurvedicFontFamily
  );
  const [ayurvedicHeadingColor, setAyurvedicHeadingColor] = useState<string>(
    websiteConfig?.ayurvedicHeadingColor || defaultWebsiteConfig.ayurvedicHeadingColor
  );
  const [ayurvedicTextColor, setAyurvedicTextColor] = useState<string>(
    websiteConfig?.ayurvedicTextColor || defaultWebsiteConfig.ayurvedicTextColor
  );
  const [ayurvedicAccentColor, setAyurvedicAccentColor] = useState<string>(
    websiteConfig?.ayurvedicAccentColor || defaultWebsiteConfig.ayurvedicAccentColor
  );
  type AyurvedicThemeType = 'parchment' | 'white' | 'sage' | 'amber' | 'sand' | 'forest-dark' | 'maroon-royal' | 'midnight-slate' | 'amber-glow' | 'white-clean';
  type WisdomBannerThemeType = 'charcoal' | 'forest' | 'maroon' | 'parchment' | 'forest-dark' | 'maroon-royal' | 'saffron-glow';

  const [ayurvedicThemeBg, setAyurvedicThemeBg] = useState<AyurvedicThemeType>(
    (websiteConfig?.ayurvedicThemeBg as AyurvedicThemeType) || defaultWebsiteConfig.ayurvedicThemeBg
  );

  // SECTION 4B: Sacred Wisdom Banner States
  const [showAyurvedaWisdomBanner, setShowAyurvedaWisdomBanner] = useState<boolean>(
    websiteConfig?.showAyurvedaWisdomBanner !== false
  );
  const [wisdomBannerTagline, setWisdomBannerTagline] = useState<string>(
    websiteConfig?.wisdomBannerTagline || defaultWebsiteConfig.wisdomBannerTagline
  );
  const [wisdomBannerTitle, setWisdomBannerTitle] = useState<string>(
    websiteConfig?.wisdomBannerTitle || defaultWebsiteConfig.wisdomBannerTitle
  );
  const [wisdomBannerDescription, setWisdomBannerDescription] = useState<string>(
    websiteConfig?.wisdomBannerDescription || defaultWebsiteConfig.wisdomBannerDescription
  );
  const [wisdomPillar1Title, setWisdomPillar1Title] = useState<string>(
    websiteConfig?.wisdomPillar1Title || defaultWebsiteConfig.wisdomPillar1Title
  );
  const [wisdomPillar1Desc, setWisdomPillar1Desc] = useState<string>(
    websiteConfig?.wisdomPillar1Desc || defaultWebsiteConfig.wisdomPillar1Desc
  );
  const [wisdomPillar2Title, setWisdomPillar2Title] = useState<string>(
    websiteConfig?.wisdomPillar2Title || defaultWebsiteConfig.wisdomPillar2Title
  );
  const [wisdomPillar2Desc, setWisdomPillar2Desc] = useState<string>(
    websiteConfig?.wisdomPillar2Desc || defaultWebsiteConfig.wisdomPillar2Desc
  );
  const [wisdomPillar3Title, setWisdomPillar3Title] = useState<string>(
    websiteConfig?.wisdomPillar3Title || defaultWebsiteConfig.wisdomPillar3Title
  );
  const [wisdomPillar3Desc, setWisdomPillar3Desc] = useState<string>(
    websiteConfig?.wisdomPillar3Desc || defaultWebsiteConfig.wisdomPillar3Desc
  );
  const [wisdomBannerFontFamily, setWisdomBannerFontFamily] = useState<string>(
    websiteConfig?.wisdomBannerFontFamily || defaultWebsiteConfig.wisdomBannerFontFamily
  );
  const [wisdomBannerHeadingColor, setWisdomBannerHeadingColor] = useState<string>(
    websiteConfig?.wisdomBannerHeadingColor || defaultWebsiteConfig.wisdomBannerHeadingColor
  );
  const [wisdomBannerTextColor, setWisdomBannerTextColor] = useState<string>(
    websiteConfig?.wisdomBannerTextColor || defaultWebsiteConfig.wisdomBannerTextColor
  );
  const [wisdomBannerAccentColor, setWisdomBannerAccentColor] = useState<string>(
    websiteConfig?.wisdomBannerAccentColor || defaultWebsiteConfig.wisdomBannerAccentColor
  );
  const [wisdomBannerThemeBg, setWisdomBannerThemeBg] = useState<WisdomBannerThemeType>(
    (websiteConfig?.wisdomBannerThemeBg as WisdomBannerThemeType) || defaultWebsiteConfig.wisdomBannerThemeBg
  );

  // Global Header Toggles
  const [showQRScanner, setShowQRScanner] = useState<boolean>(websiteConfig?.showQRScanner !== false);
  const [showCartButton, setShowCartButton] = useState<boolean>(websiteConfig?.showCartButton !== false);
  const [showOrderTracker, setShowOrderTracker] = useState<boolean>(websiteConfig?.showOrderTracker !== false);

  // SECTION 5: Office Box Service Teaser States
  const [showOfficeBoxTeaser, setShowOfficeBoxTeaser] = useState<boolean>(
    websiteConfig?.showOfficeBoxTeaser !== false
  );
  const [officeBoxTeaserBadge, setOfficeBoxTeaserBadge] = useState<string>(
    websiteConfig?.officeBoxTeaserBadge || defaultWebsiteConfig.officeBoxTeaserBadge
  );
  const [officeBoxTeaserTitle, setOfficeBoxTeaserTitle] = useState<string>(
    websiteConfig?.officeBoxTeaserTitle || defaultWebsiteConfig.officeBoxTeaserTitle
  );
  const [officeBoxTeaserDescription, setOfficeBoxTeaserDescription] = useState<string>(
    websiteConfig?.officeBoxTeaserDescription || defaultWebsiteConfig.officeBoxTeaserDescription
  );
  const [officeBoxTeaserFeature1Title, setOfficeBoxTeaserFeature1Title] = useState<string>(
    websiteConfig?.officeBoxTeaserFeature1Title || defaultWebsiteConfig.officeBoxTeaserFeature1Title
  );
  const [officeBoxTeaserFeature1Desc, setOfficeBoxTeaserFeature1Desc] = useState<string>(
    websiteConfig?.officeBoxTeaserFeature1Desc || defaultWebsiteConfig.officeBoxTeaserFeature1Desc
  );
  const [officeBoxTeaserFeature2Title, setOfficeBoxTeaserFeature2Title] = useState<string>(
    websiteConfig?.officeBoxTeaserFeature2Title || defaultWebsiteConfig.officeBoxTeaserFeature2Title
  );
  const [officeBoxTeaserFeature2Desc, setOfficeBoxTeaserFeature2Desc] = useState<string>(
    websiteConfig?.officeBoxTeaserFeature2Desc || defaultWebsiteConfig.officeBoxTeaserFeature2Desc
  );
  const [officeBoxTeaserFeature3Title, setOfficeBoxTeaserFeature3Title] = useState<string>(
    websiteConfig?.officeBoxTeaserFeature3Title || defaultWebsiteConfig.officeBoxTeaserFeature3Title
  );
  const [officeBoxTeaserFeature3Desc, setOfficeBoxTeaserFeature3Desc] = useState<string>(
    websiteConfig?.officeBoxTeaserFeature3Desc || defaultWebsiteConfig.officeBoxTeaserFeature3Desc
  );
  const [officeBoxTeaserCtaText, setOfficeBoxTeaserCtaText] = useState<string>(
    websiteConfig?.officeBoxTeaserCtaText || defaultWebsiteConfig.officeBoxTeaserCtaText
  );
  const [officeBoxTeaserImage, setOfficeBoxTeaserImage] = useState<string>(
    websiteConfig?.officeBoxTeaserImage || defaultWebsiteConfig.officeBoxTeaserImage
  );

  // Active Preview Mode
  const [activePreviewTab, setActivePreviewTab] = useState<'ayurvedic' | 'wisdom'>('ayurvedic');

  // Sync with incoming websiteConfig
  useEffect(() => {
    if (websiteConfig) {
      setShowAyurvedicRecommender(websiteConfig.showAyurvedicRecommender !== false);
      setAyurvedicSectionTitle(websiteConfig.ayurvedicSectionTitle || defaultWebsiteConfig.ayurvedicSectionTitle);
      setAyurvedicSectionSubtitle(websiteConfig.ayurvedicSectionSubtitle || defaultWebsiteConfig.ayurvedicSectionSubtitle);
      setAyurvedicBadgeText(websiteConfig.ayurvedicBadgeText || defaultWebsiteConfig.ayurvedicBadgeText);
      setAyurvedicDescription(websiteConfig.ayurvedicDescription || defaultWebsiteConfig.ayurvedicDescription);
      setAyurvedicFontFamily(websiteConfig.ayurvedicFontFamily || defaultWebsiteConfig.ayurvedicFontFamily);
      setAyurvedicHeadingColor(websiteConfig.ayurvedicHeadingColor || defaultWebsiteConfig.ayurvedicHeadingColor);
      setAyurvedicTextColor(websiteConfig.ayurvedicTextColor || defaultWebsiteConfig.ayurvedicTextColor);
      setAyurvedicAccentColor(websiteConfig.ayurvedicAccentColor || defaultWebsiteConfig.ayurvedicAccentColor);
      setAyurvedicThemeBg(websiteConfig.ayurvedicThemeBg || defaultWebsiteConfig.ayurvedicThemeBg);

      setShowAyurvedaWisdomBanner(websiteConfig.showAyurvedaWisdomBanner !== false);
      setWisdomBannerTagline(websiteConfig.wisdomBannerTagline || defaultWebsiteConfig.wisdomBannerTagline);
      setWisdomBannerTitle(websiteConfig.wisdomBannerTitle || defaultWebsiteConfig.wisdomBannerTitle);
      setWisdomBannerDescription(websiteConfig.wisdomBannerDescription || defaultWebsiteConfig.wisdomBannerDescription);
      setWisdomPillar1Title(websiteConfig.wisdomPillar1Title || defaultWebsiteConfig.wisdomPillar1Title);
      setWisdomPillar1Desc(websiteConfig.wisdomPillar1Desc || defaultWebsiteConfig.wisdomPillar1Desc);
      setWisdomPillar2Title(websiteConfig.wisdomPillar2Title || defaultWebsiteConfig.wisdomPillar2Title);
      setWisdomPillar2Desc(websiteConfig.wisdomPillar2Desc || defaultWebsiteConfig.wisdomPillar2Desc);
      setWisdomPillar3Title(websiteConfig.wisdomPillar3Title || defaultWebsiteConfig.wisdomPillar3Title);
      setWisdomPillar3Desc(websiteConfig.wisdomPillar3Desc || defaultWebsiteConfig.wisdomPillar3Desc);
      setWisdomBannerFontFamily(websiteConfig.wisdomBannerFontFamily || defaultWebsiteConfig.wisdomBannerFontFamily);
      setWisdomBannerHeadingColor(websiteConfig.wisdomBannerHeadingColor || defaultWebsiteConfig.wisdomBannerHeadingColor);
      setWisdomBannerTextColor(websiteConfig.wisdomBannerTextColor || defaultWebsiteConfig.wisdomBannerTextColor);
      setWisdomBannerAccentColor(websiteConfig.wisdomBannerAccentColor || defaultWebsiteConfig.wisdomBannerAccentColor);
      setWisdomBannerThemeBg(websiteConfig.wisdomBannerThemeBg || defaultWebsiteConfig.wisdomBannerThemeBg);

      setShowQRScanner(websiteConfig.showQRScanner !== false);
      setShowCartButton(websiteConfig.showCartButton !== false);
      setShowOrderTracker(websiteConfig.showOrderTracker !== false);

      setShowOfficeBoxTeaser(websiteConfig.showOfficeBoxTeaser !== false);
      setOfficeBoxTeaserBadge(websiteConfig.officeBoxTeaserBadge || defaultWebsiteConfig.officeBoxTeaserBadge);
      setOfficeBoxTeaserTitle(websiteConfig.officeBoxTeaserTitle || defaultWebsiteConfig.officeBoxTeaserTitle);
      setOfficeBoxTeaserDescription(websiteConfig.officeBoxTeaserDescription || defaultWebsiteConfig.officeBoxTeaserDescription);
      setOfficeBoxTeaserFeature1Title(websiteConfig.officeBoxTeaserFeature1Title || defaultWebsiteConfig.officeBoxTeaserFeature1Title);
      setOfficeBoxTeaserFeature1Desc(websiteConfig.officeBoxTeaserFeature1Desc || defaultWebsiteConfig.officeBoxTeaserFeature1Desc);
      setOfficeBoxTeaserFeature2Title(websiteConfig.officeBoxTeaserFeature2Title || defaultWebsiteConfig.officeBoxTeaserFeature2Title);
      setOfficeBoxTeaserFeature2Desc(websiteConfig.officeBoxTeaserFeature2Desc || defaultWebsiteConfig.officeBoxTeaserFeature2Desc);
      setOfficeBoxTeaserFeature3Title(websiteConfig.officeBoxTeaserFeature3Title || defaultWebsiteConfig.officeBoxTeaserFeature3Title);
      setOfficeBoxTeaserFeature3Desc(websiteConfig.officeBoxTeaserFeature3Desc || defaultWebsiteConfig.officeBoxTeaserFeature3Desc);
      setOfficeBoxTeaserCtaText(websiteConfig.officeBoxTeaserCtaText || defaultWebsiteConfig.officeBoxTeaserCtaText);
      setOfficeBoxTeaserImage(websiteConfig.officeBoxTeaserImage || defaultWebsiteConfig.officeBoxTeaserImage);
    }
  }, [websiteConfig]);

  const [feedback, setFeedback] = useState<string | null>(null);

  // Quick Toggles
  const handleToggleAyurvedic = (newVal: boolean) => {
    setShowAyurvedicRecommender(newVal);
    updateWebsiteConfig({ showAyurvedicRecommender: newVal });
    setFeedback(`Ayurvedic Harmonizer section is now ${newVal ? 'ENABLED' : 'DISABLED'}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleToggleWisdomBanner = (newVal: boolean) => {
    setShowAyurvedaWisdomBanner(newVal);
    updateWebsiteConfig({ showAyurvedaWisdomBanner: newVal });
    setFeedback(`Sacred Wisdom Banner is now ${newVal ? 'ENABLED' : 'DISABLED'}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleToggleQRScanner = (newVal: boolean) => {
    setShowQRScanner(newVal);
    updateWebsiteConfig({ showQRScanner: newVal });
    setFeedback(`Dining Table QR Scanner is now ${newVal ? 'ENABLED' : 'DISABLED'}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleToggleCart = (newVal: boolean) => {
    setShowCartButton(newVal);
    updateWebsiteConfig({ showCartButton: newVal });
    setFeedback(`Shopping Cart icon is now ${newVal ? 'ENABLED' : 'DISABLED'}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleToggleTracker = (newVal: boolean) => {
    setShowOrderTracker(newVal);
    updateWebsiteConfig({ showOrderTracker: newVal });
    setFeedback(`Order Tracker button is now ${newVal ? 'ENABLED' : 'DISABLED'}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleToggleOfficeBox = (newVal: boolean) => {
    setShowOfficeBoxTeaser(newVal);
    updateWebsiteConfig({ showOfficeBoxTeaser: newVal });
    setFeedback(`Office Box Service teaser is now ${newVal ? 'ENABLED' : 'DISABLED'}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Full Save for Ayurvedic Section & Wisdom Banner
  const handleSaveAyurvedicSection = (e: React.FormEvent) => {
    e.preventDefault();
    updateWebsiteConfig({
      showAyurvedicRecommender,
      ayurvedicSectionTitle,
      ayurvedicSectionSubtitle,
      ayurvedicBadgeText,
      ayurvedicDescription,
      ayurvedicFontFamily,
      ayurvedicHeadingColor,
      ayurvedicTextColor,
      ayurvedicAccentColor,
      ayurvedicThemeBg,

      showAyurvedaWisdomBanner,
      wisdomBannerTagline,
      wisdomBannerTitle,
      wisdomBannerDescription,
      wisdomPillar1Title,
      wisdomPillar1Desc,
      wisdomPillar2Title,
      wisdomPillar2Desc,
      wisdomPillar3Title,
      wisdomPillar3Desc,
      wisdomBannerFontFamily,
      wisdomBannerHeadingColor,
      wisdomBannerTextColor,
      wisdomBannerAccentColor,
      wisdomBannerThemeBg
    });
    setFeedback('Ayurvedic & Wisdom Banner settings, typography, colors, and content saved!');
    setTimeout(() => setFeedback(null), 4000);
  };

  // Full Save for Office Box Section
  const handleSaveOfficeBoxSection = (e: React.FormEvent) => {
    e.preventDefault();
    updateWebsiteConfig({
      showOfficeBoxTeaser,
      officeBoxTeaserBadge,
      officeBoxTeaserTitle,
      officeBoxTeaserDescription,
      officeBoxTeaserFeature1Title,
      officeBoxTeaserFeature1Desc,
      officeBoxTeaserFeature2Title,
      officeBoxTeaserFeature2Desc,
      officeBoxTeaserFeature3Title,
      officeBoxTeaserFeature3Desc,
      officeBoxTeaserCtaText,
      officeBoxTeaserImage
    });
    setFeedback('Office Box Service settings and content saved!');
    setTimeout(() => setFeedback(null), 4000);
  };

  const fontOptions = [
    { label: 'Yatra One (Sacred Devanagari Display)', value: 'font-yatra' },
    { label: 'Cormorant Garamond (Classical Serif)', value: 'font-cormorant' },
    { label: 'Playfair Display (Editorial High-Contrast)', value: 'font-playfair' },
    { label: 'Cinzel (Regal Classical Roman)', value: 'font-cinzel' },
    { label: 'DM Sans (Modern Clean Geometric)', value: 'font-dm' }
  ];

  const ayurvedicThemes = [
    { id: 'parchment', name: 'Golden Parchment', desc: 'Warm authentic temple aesthetic', bg: 'bg-[#FAF6ED]', border: 'border-amber-400' },
    { id: 'white', name: 'Minimal Pure White', desc: 'Modern high-contrast clean card', bg: 'bg-white', border: 'border-slate-300' },
    { id: 'sage', name: 'Sage Forest Mist', desc: 'Cooling herbal rejuvenation vibe', bg: 'bg-[#EDF5F0]', border: 'border-emerald-300' },
    { id: 'amber', name: 'Warm Amber Sun', desc: 'Energetic spices & saffron warmth', bg: 'bg-[#FEF7EE]', border: 'border-orange-300' },
    { id: 'sand', name: 'Sandstone Earth', desc: 'Grounding earthen stone texture', bg: 'bg-[#F5F0EB]', border: 'border-stone-300' }
  ];

  const wisdomThemes = [
    { id: 'charcoal', name: 'Midnight Charcoal', desc: 'Deep dark gold contrast', bg: 'bg-[#18181B] text-white', border: 'border-zinc-700' },
    { id: 'forest', name: 'Sacred Forest', desc: 'Deep emerald herbal vitality', bg: 'bg-[#0F2A1D] text-white', border: 'border-emerald-800' },
    { id: 'maroon', name: 'Royal Vedic Maroon', desc: 'Vedic royal ceremonial elegance', bg: 'bg-[#3B1214] text-white', border: 'border-rose-900' },
    { id: 'parchment', name: 'Luminous Parchment', desc: 'Warm cream light card', bg: 'bg-[#FAF6ED] text-zinc-900', border: 'border-amber-400' }
  ];

  return (
    <div className="space-y-8">
      
      {/* HEADER BAR */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="p-3.5 bg-forest/10 text-forest rounded-2xl border border-forest/20 shadow-xs">
            <Sliders className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-2xl md:text-3xl font-yatra text-forest-dark">
              Homepage Modules & Styling Controls
            </h2>
            <p className="text-xs md:text-sm font-dm text-muted mt-1 max-w-xl">
              Turn individual homepage sections ON/OFF, edit headlines, adjust font typography, color schemes, and background themes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/home"
            target="_blank"
            className="px-4 py-2.5 bg-parchment-light hover:bg-gold/20 border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Eye className="w-3.5 h-3.5 text-forest" />
            <span>View Live Home Page</span>
            <ExternalLink className="w-3 h-3 text-muted" />
          </Link>
        </div>
      </div>

      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-forest/10 border border-forest/30 text-forest-dark rounded-2xl text-xs font-dm font-bold flex items-center gap-2.5 shadow-sm"
        >
          <ShieldCheck className="w-4 h-4 text-forest shrink-0" />
          <span>{feedback}</span>
        </motion.div>
      )}

      {/* QUICK STATUS & ON/OFF MASTER GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Ayurvedic Card Status */}
        <div className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
          !entitlements.ayurvedicRecommender
            ? 'bg-zinc-100/80 border-zinc-300 opacity-80'
            : showAyurvedicRecommender 
            ? 'bg-emerald-50/80 border-forest/30 text-forest-dark' 
            : 'bg-stone-100/80 border-stone-300 text-stone-600'
        }`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-3 h-3 rounded-full shrink-0 ${
                !entitlements.ayurvedicRecommender 
                  ? 'bg-zinc-400' 
                  : showAyurvedicRecommender ? 'bg-forest animate-pulse' : 'bg-stone-400'
              }`} />
              <div>
                <div className="text-xs font-dm font-bold uppercase tracking-wider">
                  Ayurvedic Harmonizer
                </div>
                <div className="text-[11px] font-dm text-muted">
                  {!entitlements.ayurvedicRecommender 
                    ? 'Locked by Super Admin' 
                    : showAyurvedicRecommender ? 'LIVE on Public Site' : 'HIDDEN on Public Site'}
                </div>
              </div>
            </div>
            {!entitlements.ayurvedicRecommender && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-200 text-zinc-700 text-[10px] font-bold">
                <Lock className="w-3 h-3" /> Locked
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!entitlements.ayurvedicRecommender}
            onClick={() => handleToggleAyurvedic(!showAyurvedicRecommender)}
            className={`w-full py-2 rounded-xl font-dm text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              !entitlements.ayurvedicRecommender
                ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
                : showAyurvedicRecommender
                ? 'bg-forest text-white shadow-xs hover:bg-forest-dark cursor-pointer'
                : 'bg-stone-300 text-stone-800 hover:bg-stone-400 cursor-pointer'
            }`}
          >
            {showAyurvedicRecommender ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showAyurvedicRecommender ? 'Turn Section OFF' : 'Turn Section ON'}</span>
          </button>
        </div>

        {/* Sacred Wisdom Banner Status */}
        <div className={`p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
          !entitlements.ayurvedaWisdomBanner
            ? 'bg-zinc-100/80 border-zinc-300 opacity-80'
            : showAyurvedaWisdomBanner 
            ? 'bg-amber-50/80 border-saffron/30 text-amber-950' 
            : 'bg-stone-100/80 border-stone-300 text-stone-600'
        }`}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-3 h-3 rounded-full shrink-0 ${
                !entitlements.ayurvedaWisdomBanner 
                  ? 'bg-zinc-400' 
                  : showAyurvedaWisdomBanner ? 'bg-saffron animate-pulse' : 'bg-stone-400'
              }`} />
              <div>
                <div className="text-xs font-dm font-bold uppercase tracking-wider">
                  Sacred Wisdom Banner
                </div>
                <div className="text-[11px] font-dm text-muted">
                  {!entitlements.ayurvedaWisdomBanner 
                    ? 'Locked by Super Admin' 
                    : showAyurvedaWisdomBanner ? 'LIVE on Public Site' : 'HIDDEN on Public Site'}
                </div>
              </div>
            </div>
            {!entitlements.ayurvedaWisdomBanner && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-200 text-zinc-700 text-[10px] font-bold">
                <Lock className="w-3 h-3" /> Locked
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={!entitlements.ayurvedaWisdomBanner}
            onClick={() => handleToggleWisdomBanner(!showAyurvedaWisdomBanner)}
            className={`w-full py-2 rounded-xl font-dm text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              !entitlements.ayurvedaWisdomBanner
                ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed'
                : showAyurvedaWisdomBanner
                ? 'bg-saffron text-white shadow-xs hover:bg-saffron-dark cursor-pointer'
                : 'bg-stone-300 text-stone-800 hover:bg-stone-400 cursor-pointer'
            }`}
          >
            {showAyurvedaWisdomBanner ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>{showAyurvedaWisdomBanner ? 'Turn Banner OFF' : 'Turn Banner ON'}</span>
          </button>
        </div>

        {/* QR Scanner & Header Actions */}
        <div className="p-4 rounded-2xl border bg-parchment-light/80 border-gold/30 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className={`w-3 h-3 rounded-full shrink-0 ${showQRScanner ? 'bg-forest' : 'bg-stone-400'}`} />
              <div>
                <div className="text-xs font-dm font-bold uppercase tracking-wider">
                  Dining Table QR Scanner
                </div>
                <div className="text-[11px] font-dm text-muted">
                  {showQRScanner ? 'Visible in Navigation Bar' : 'Hidden from Navigation Bar'}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleToggleQRScanner(!showQRScanner)}
            className={`w-full py-2 rounded-xl font-dm text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              showQRScanner
                ? 'bg-forest/20 text-forest-dark hover:bg-forest/30 border border-forest/30'
                : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{showQRScanner ? 'Turn QR Scanner OFF' : 'Turn QR Scanner ON'}</span>
          </button>
        </div>
      </div>

      {/* DETAILED SECTION 4 CUSTOMIZER (AYURVEDIC HARMONIZER & SACRED WISDOM BANNER) */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-8">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-forest/10 text-forest rounded-2xl border border-forest/20">
              <Heart className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">
                Ayurvedic Energy Harmonizer & Sacred Wisdom Banner
              </h3>
              <p className="text-xs font-dm text-muted">
                Control section visibility, typography fonts, background themes, headlines, and color palettes.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAyurvedicRecommender(true);
                setShowAyurvedaWisdomBanner(true);
                setAyurvedicSectionTitle(defaultWebsiteConfig.ayurvedicSectionTitle);
                setAyurvedicSectionSubtitle(defaultWebsiteConfig.ayurvedicSectionSubtitle);
                setAyurvedicBadgeText(defaultWebsiteConfig.ayurvedicBadgeText);
                setAyurvedicDescription(defaultWebsiteConfig.ayurvedicDescription);
                setAyurvedicFontFamily(defaultWebsiteConfig.ayurvedicFontFamily);
                setAyurvedicHeadingColor(defaultWebsiteConfig.ayurvedicHeadingColor);
                setAyurvedicTextColor(defaultWebsiteConfig.ayurvedicTextColor);
                setAyurvedicAccentColor(defaultWebsiteConfig.ayurvedicAccentColor);
                setAyurvedicThemeBg(defaultWebsiteConfig.ayurvedicThemeBg);
                setWisdomBannerTagline(defaultWebsiteConfig.wisdomBannerTagline);
                setWisdomBannerTitle(defaultWebsiteConfig.wisdomBannerTitle);
                setWisdomBannerDescription(defaultWebsiteConfig.wisdomBannerDescription);
                setWisdomPillar1Title(defaultWebsiteConfig.wisdomPillar1Title);
                setWisdomPillar1Desc(defaultWebsiteConfig.wisdomPillar1Desc);
                setWisdomPillar2Title(defaultWebsiteConfig.wisdomPillar2Title);
                setWisdomPillar2Desc(defaultWebsiteConfig.wisdomPillar2Desc);
                setWisdomPillar3Title(defaultWebsiteConfig.wisdomPillar3Title);
                setWisdomPillar3Desc(defaultWebsiteConfig.wisdomPillar3Desc);
                setWisdomBannerFontFamily(defaultWebsiteConfig.wisdomBannerFontFamily);
                setWisdomBannerHeadingColor(defaultWebsiteConfig.wisdomBannerHeadingColor);
                setWisdomBannerTextColor(defaultWebsiteConfig.wisdomBannerTextColor);
                setWisdomBannerAccentColor(defaultWebsiteConfig.wisdomBannerAccentColor);
                setWisdomBannerThemeBg(defaultWebsiteConfig.wisdomBannerThemeBg);
              }}
              className="px-3.5 py-2 bg-parchment-light hover:bg-gold/20 border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-saffron" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        {/* LIVE INTERACTIVE PREVIEW CARD */}
        <div className="bg-parchment-light/60 border border-gold/30 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-forest" />
              <span className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                Live Interactive Style Preview
              </span>
            </div>
            <div className="flex bg-white p-1 rounded-xl border border-gold/25 shadow-xs">
              <button
                type="button"
                onClick={() => setActivePreviewTab('ayurvedic')}
                className={`px-3 py-1 text-xs font-dm font-bold rounded-lg transition-all cursor-pointer ${
                  activePreviewTab === 'ayurvedic' ? 'bg-forest text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                }`}
              >
                Ayurvedic Harmonizer
              </button>
              <button
                type="button"
                onClick={() => setActivePreviewTab('wisdom')}
                className={`px-3 py-1 text-xs font-dm font-bold rounded-lg transition-all cursor-pointer ${
                  activePreviewTab === 'wisdom' ? 'bg-saffron text-white shadow-xs' : 'text-charcoal/70 hover:text-charcoal'
                }`}
              >
                Sacred Wisdom Banner
              </button>
            </div>
          </div>

          {activePreviewTab === 'ayurvedic' ? (
            <div className={`p-6 rounded-2xl border transition-all ${
              ayurvedicThemeBg === 'white'
                ? 'bg-white border-slate-200'
                : ayurvedicThemeBg === 'sage'
                ? 'bg-gradient-to-br from-[#EDF5F0] to-[#E2EEE7] border-emerald-300'
                : ayurvedicThemeBg === 'amber'
                ? 'bg-gradient-to-br from-[#FEF7EE] to-[#FDE8D0] border-amber-300'
                : ayurvedicThemeBg === 'sand'
                ? 'bg-gradient-to-br from-[#F5F0EB] to-[#ECE3D9] border-stone-300'
                : 'bg-gradient-to-br from-[#FAF6ED] to-[#F3ECE0] border-amber-300'
            }`}>
              <div className="text-center space-y-2 max-w-lg mx-auto">
                <div 
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-dm font-bold border"
                  style={{ 
                    backgroundColor: `${ayurvedicAccentColor}15`, 
                    borderColor: `${ayurvedicAccentColor}35`, 
                    color: ayurvedicAccentColor 
                  }}
                >
                  <Heart className="w-3 h-3" style={{ color: ayurvedicAccentColor }} />
                  <span>{ayurvedicBadgeText || '✦ Charaka Samhita Precision ✦'}</span>
                </div>
                <h3 
                  className={`text-2xl ${ayurvedicFontFamily} tracking-wide`}
                  style={{ color: ayurvedicHeadingColor }}
                >
                  {ayurvedicSectionTitle || 'Ayurvedic Energy Harmonizer'}
                </h3>
                {ayurvedicSectionSubtitle && (
                  <p className="font-cormorant italic text-sm" style={{ color: ayurvedicAccentColor }}>
                    {ayurvedicSectionSubtitle}
                  </p>
                )}
                <p className="text-xs font-dm leading-relaxed" style={{ color: ayurvedicTextColor }}>
                  {ayurvedicDescription || 'Sample description text showing how your selected font and colors render dynamically on the public site.'}
                </p>
              </div>
            </div>
          ) : (
            <div className={`p-6 rounded-2xl border text-center transition-all ${
              wisdomBannerThemeBg === 'forest'
                ? 'bg-[#0F2A1D] text-parchment border-emerald-800'
                : wisdomBannerThemeBg === 'maroon'
                ? 'bg-[#3B1214] text-parchment border-rose-900'
                : wisdomBannerThemeBg === 'parchment'
                ? 'bg-[#FAF6ED] text-zinc-900 border-amber-300'
                : 'bg-[#18181B] text-parchment border-zinc-700'
            }`}>
              <div className="space-y-2 max-w-lg mx-auto">
                <span 
                  className={`${wisdomBannerFontFamily} text-xs uppercase tracking-widest block`}
                  style={{ color: wisdomBannerAccentColor }}
                >
                  {wisdomBannerTagline || '✦ सत्त्वशुद्धौ ध्रुवा स्मृतिः ✦'}
                </span>
                <h3 
                  className={`text-2xl ${wisdomBannerFontFamily} tracking-wide`}
                  style={{ color: wisdomBannerHeadingColor }}
                >
                  {wisdomBannerTitle || 'Pillars of Sattvic Ayurveda'}
                </h3>
                <p className="text-xs font-dm leading-relaxed" style={{ color: wisdomBannerTextColor }}>
                  {wisdomBannerDescription || 'Our culinary philosophy is rooted deeply in the ancient Charaka Samhita...'}
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[11px] font-dm font-bold bg-white/10 text-inherit border border-white/15">
                    🔥 {wisdomPillar1Title.split('✦')[0] || 'Prana'}
                  </span>
                  <span className="px-3 py-1 rounded-full text-[11px] font-dm font-bold bg-white/10 text-inherit border border-white/15">
                    🌱 {wisdomPillar2Title.split('✦')[0] || 'Ahimsa'}
                  </span>
                  <span className="px-3 py-1 rounded-full text-[11px] font-dm font-bold bg-white/10 text-inherit border border-white/15">
                    ✨ {wisdomPillar3Title.split('✦')[0] || 'Ojas'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSaveAyurvedicSection} className="space-y-8">
          
          {/* SECTION A: AYURVEDIC HARMONIZER CONFIG */}
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-gold/20 pb-2">
              <h4 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                <span>1. Ayurvedic Energy Harmonizer Section Controls</span>
              </h4>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAyurvedicRecommender}
                  onChange={(e) => handleToggleAyurvedic(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-stone-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest"></div>
                <span className="ml-2 text-xs font-dm font-bold text-charcoal">
                  {showAyurvedicRecommender ? 'SHOW' : 'HIDE'}
                </span>
              </label>
            </div>

            {/* Background Theme Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-forest" /> Choose Container Background Theme
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {ayurvedicThemes.map((thm) => {
                  const isSelected = ayurvedicThemeBg === thm.id;
                  return (
                    <button
                      key={thm.id}
                      type="button"
                      onClick={() => setAyurvedicThemeBg(thm.id as AyurvedicThemeType)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'border-forest ring-2 ring-forest/30 shadow-md bg-white'
                          : 'border-gold/25 hover:border-gold/50 bg-parchment-light/40'
                      }`}
                    >
                      <div className={`w-full h-8 rounded-lg ${thm.bg} ${thm.border} border shadow-xs flex items-center justify-end pr-1.5`}>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-forest" />}
                      </div>
                      <div>
                        <div className="text-xs font-dm font-bold text-charcoal">{thm.name}</div>
                        <div className="text-[10px] font-dm text-muted leading-tight">{thm.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Typography Font Family */}
            <div className="space-y-2">
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-saffron" /> Heading Typography Font Family
              </label>
              <select
                value={ayurvedicFontFamily}
                onChange={(e) => setAyurvedicFontFamily(e.target.value)}
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-dm font-bold focus:outline-none focus:border-forest focus:bg-white"
              >
                {fontOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Color Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3 bg-parchment-light/40 border border-gold/25 rounded-2xl space-y-2">
                <label className="block text-[11px] font-dm font-bold text-charcoal uppercase">
                  Heading Text Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={ayurvedicHeadingColor}
                    onChange={(e) => setAyurvedicHeadingColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-gold/30 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={ayurvedicHeadingColor}
                    onChange={(e) => setAyurvedicHeadingColor(e.target.value)}
                    className="flex-1 bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-parchment-light/40 border border-gold/25 rounded-2xl space-y-2">
                <label className="block text-[11px] font-dm font-bold text-charcoal uppercase">
                  Body Text Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={ayurvedicTextColor}
                    onChange={(e) => setAyurvedicTextColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-gold/30 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={ayurvedicTextColor}
                    onChange={(e) => setAyurvedicTextColor(e.target.value)}
                    className="flex-1 bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-parchment-light/40 border border-gold/25 rounded-2xl space-y-2">
                <label className="block text-[11px] font-dm font-bold text-charcoal uppercase">
                  Accent Color (Badge / Highlights)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={ayurvedicAccentColor}
                    onChange={(e) => setAyurvedicAccentColor(e.target.value)}
                    className="w-9 h-9 rounded-lg border border-gold/30 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={ayurvedicAccentColor}
                    onChange={(e) => setAyurvedicAccentColor(e.target.value)}
                    className="flex-1 bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Content Text Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Top Badge Text
                </label>
                <input
                  type="text"
                  value={ayurvedicBadgeText}
                  onChange={(e) => setAyurvedicBadgeText(e.target.value)}
                  placeholder="✦ Charaka Samhita Precision ✦"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-dm focus:outline-none focus:border-forest focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Section Main Title
                </label>
                <input
                  type="text"
                  value={ayurvedicSectionTitle}
                  onChange={(e) => setAyurvedicSectionTitle(e.target.value)}
                  placeholder="Ayurvedic Energy Harmonizer"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-dm font-bold focus:outline-none focus:border-forest focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Section Subtitle / Sanskrit Motto
              </label>
              <input
                type="text"
                value={ayurvedicSectionSubtitle}
                onChange={(e) => setAyurvedicSectionSubtitle(e.target.value)}
                placeholder="Find Your Dosha & Energetic Balance"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-forest focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Vedic Ayurvedic Description Text
              </label>
              <textarea
                rows={2}
                value={ayurvedicDescription}
                onChange={(e) => setAyurvedicDescription(e.target.value)}
                placeholder="According to the Charaka Samhita, we are all composed of three fundamental life forces..."
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-forest focus:bg-white leading-relaxed"
              />
            </div>
          </div>

          {/* SECTION B: SACRED WISDOM BANNER CONFIG */}
          <div className="space-y-5 pt-6 border-t border-gold/20">
            <div className="flex items-center justify-between gap-4 border-b border-gold/20 pb-2">
              <h4 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                <span>2. Pillars of Sattvic Ayurveda Sacred Banner</span>
              </h4>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAyurvedaWisdomBanner}
                  onChange={(e) => handleToggleWisdomBanner(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-stone-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-saffron"></div>
                <span className="ml-2 text-xs font-dm font-bold text-charcoal">
                  {showAyurvedaWisdomBanner ? 'SHOW' : 'HIDE'}
                </span>
              </label>
            </div>

            {/* Wisdom Banner Background Theme */}
            <div className="space-y-2">
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-saffron" /> Banner Color Canvas Theme
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {wisdomThemes.map((thm) => {
                  const isSelected = wisdomBannerThemeBg === thm.id;
                  return (
                    <button
                      key={thm.id}
                      type="button"
                      onClick={() => setWisdomBannerThemeBg(thm.id as WisdomBannerThemeType)}
                      className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'border-saffron ring-2 ring-saffron/30 shadow-md bg-white'
                          : 'border-gold/25 hover:border-gold/50 bg-parchment-light/40'
                      }`}
                    >
                      <div className={`w-full h-8 rounded-lg ${thm.bg} ${thm.border} border shadow-xs flex items-center justify-end pr-1.5`}>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-saffron" />}
                      </div>
                      <div>
                        <div className="text-xs font-dm font-bold text-charcoal">{thm.name}</div>
                        <div className="text-[10px] font-dm text-muted leading-tight">{thm.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Banner Typography & Colors */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Heading Font Family
                </label>
                <select
                  value={wisdomBannerFontFamily}
                  onChange={(e) => setWisdomBannerFontFamily(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3 py-2 text-xs font-dm font-bold focus:outline-none focus:border-saffron focus:bg-white"
                >
                  {fontOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Heading Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={wisdomBannerHeadingColor}
                    onChange={(e) => setWisdomBannerHeadingColor(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-gold/30 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={wisdomBannerHeadingColor}
                    onChange={(e) => setWisdomBannerHeadingColor(e.target.value)}
                    className="flex-1 bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Body Text Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={wisdomBannerTextColor}
                    onChange={(e) => setWisdomBannerTextColor(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-gold/30 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={wisdomBannerTextColor}
                    onChange={(e) => setWisdomBannerTextColor(e.target.value)}
                    className="flex-1 bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Accent Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={wisdomBannerAccentColor}
                    onChange={(e) => setWisdomBannerAccentColor(e.target.value)}
                    className="w-8 h-8 rounded-lg border border-gold/30 cursor-pointer p-0.5 bg-white"
                  />
                  <input
                    type="text"
                    value={wisdomBannerAccentColor}
                    onChange={(e) => setWisdomBannerAccentColor(e.target.value)}
                    className="flex-1 bg-white border border-gold/30 rounded-lg px-2 py-1.5 text-xs font-dm font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Banner Titles & Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Sanskrit Top Tagline
                </label>
                <input
                  type="text"
                  value={wisdomBannerTagline}
                  onChange={(e) => setWisdomBannerTagline(e.target.value)}
                  placeholder="✦ सत्त्वशुद्धौ ध्रुवा स्मृतिः ✦"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Banner Main Title
                </label>
                <input
                  type="text"
                  value={wisdomBannerTitle}
                  onChange={(e) => setWisdomBannerTitle(e.target.value)}
                  placeholder="Pillars of Sattvic Ayurveda"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm font-bold focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Banner Description Text
              </label>
              <textarea
                rows={2}
                value={wisdomBannerDescription}
                onChange={(e) => setWisdomBannerDescription(e.target.value)}
                placeholder="Our culinary philosophy is rooted deeply in the ancient Charaka Samhita..."
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white leading-relaxed"
              />
            </div>

            {/* 3 Pillars Content Editor */}
            <div className="pt-2">
              <h5 className="font-yatra text-sm text-forest-dark border-b border-gold/20 pb-1 mb-3">
                3 Sacred Pillars Content
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Pillar 1 */}
                <div className="p-3.5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal">
                    <Flame className="w-3.5 h-3.5 text-saffron" /> Pillar 1 (Prana)
                  </div>
                  <input
                    type="text"
                    value={wisdomPillar1Title}
                    onChange={(e) => setWisdomPillar1Title(e.target.value)}
                    placeholder="PRANA ✦ The Life-Force Energy"
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm font-bold"
                  />
                  <textarea
                    rows={3}
                    value={wisdomPillar1Desc}
                    onChange={(e) => setWisdomPillar1Desc(e.target.value)}
                    placeholder="Food eaten within 3 hours of cooking retains peak life-force..."
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-[11px] font-dm leading-relaxed"
                  />
                </div>

                {/* Pillar 2 */}
                <div className="p-3.5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal">
                    <Leaf className="w-3.5 h-3.5 text-forest" /> Pillar 2 (Ahimsa)
                  </div>
                  <input
                    type="text"
                    value={wisdomPillar2Title}
                    onChange={(e) => setWisdomPillar2Title(e.target.value)}
                    placeholder="AHIMSA ✦ Non-Violence & Purity"
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm font-bold"
                  />
                  <textarea
                    rows={3}
                    value={wisdomPillar2Desc}
                    onChange={(e) => setWisdomPillar2Desc(e.target.value)}
                    placeholder="We source 100% cruelty-free, organic, and pure vegetarian milk products..."
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-[11px] font-dm leading-relaxed"
                  />
                </div>

                {/* Pillar 3 */}
                <div className="p-3.5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Pillar 3 (Ojas)
                  </div>
                  <input
                    type="text"
                    value={wisdomPillar3Title}
                    onChange={(e) => setWisdomPillar3Title(e.target.value)}
                    placeholder="OJAS ✦ Radiant Vitality & Peace"
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm font-bold"
                  />
                  <textarea
                    rows={3}
                    value={wisdomPillar3Desc}
                    onChange={(e) => setWisdomPillar3Desc(e.target.value)}
                    placeholder="Sattvic ingredients like pure cow ghee and saffron nourish the brain..."
                    className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-[11px] font-dm leading-relaxed"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gold/20">
            <button
              type="submit"
              className="px-6 py-3 bg-forest hover:bg-forest-dark text-white rounded-xl font-yatra font-bold text-sm shadow-md transition-all cursor-pointer flex items-center gap-2 hover:-translate-y-0.5"
            >
              <Check className="w-4 h-4" /> Save Ayurvedic & Wisdom Banner Customizations
            </button>
          </div>
        </form>
      </div>

      {/* SECTION 5 DETAILED CUSTOMIZATION CARD */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-saffron/10 text-saffron rounded-2xl border border-saffron/20">
              <Box className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-yatra text-forest-dark">
                  Section 5: Office Box Service Teaser
                </h3>
                <span className={`text-[10px] font-dm font-bold px-2 py-0.5 rounded-full ${
                  showOfficeBoxTeaser
                    ? 'bg-saffron/10 text-saffron border border-saffron/30'
                    : 'bg-rose-100 text-rose-700 border border-rose-200'
                }`}>
                  {showOfficeBoxTeaser ? 'ACTIVE ON HOMEPAGE' : 'DISABLED'}
                </span>
              </div>
              <p className="text-xs font-dm text-muted">
                Corporate daily meal box preview, feature highlights, and link to interactive office box builder.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowOfficeBoxTeaser(true);
                setOfficeBoxTeaserBadge(defaultWebsiteConfig.officeBoxTeaserBadge);
                setOfficeBoxTeaserTitle(defaultWebsiteConfig.officeBoxTeaserTitle);
                setOfficeBoxTeaserDescription(defaultWebsiteConfig.officeBoxTeaserDescription);
                setOfficeBoxTeaserFeature1Title(defaultWebsiteConfig.officeBoxTeaserFeature1Title);
                setOfficeBoxTeaserFeature1Desc(defaultWebsiteConfig.officeBoxTeaserFeature1Desc);
                setOfficeBoxTeaserFeature2Title(defaultWebsiteConfig.officeBoxTeaserFeature2Title);
                setOfficeBoxTeaserFeature2Desc(defaultWebsiteConfig.officeBoxTeaserFeature2Desc);
                setOfficeBoxTeaserFeature3Title(defaultWebsiteConfig.officeBoxTeaserFeature3Title);
                setOfficeBoxTeaserFeature3Desc(defaultWebsiteConfig.officeBoxTeaserFeature3Desc);
                setOfficeBoxTeaserCtaText(defaultWebsiteConfig.officeBoxTeaserCtaText);
                setOfficeBoxTeaserImage(defaultWebsiteConfig.officeBoxTeaserImage);
              }}
              className="px-3.5 py-2 bg-parchment-light hover:bg-gold/20 border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-saffron" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        {/* Form Fields for Section 5 */}
        <form onSubmit={handleSaveOfficeBoxSection} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Section Badge Label
              </label>
              <input
                type="text"
                value={officeBoxTeaserBadge}
                onChange={(e) => setOfficeBoxTeaserBadge(e.target.value)}
                placeholder="For Offices and Corporates"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Section Main Title
              </label>
              <input
                type="text"
                value={officeBoxTeaserTitle}
                onChange={(e) => setOfficeBoxTeaserTitle(e.target.value)}
                placeholder="Sattvic Meals for Your Office"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-dm font-bold focus:outline-none focus:border-saffron focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
              Section Description Text
            </label>
            <textarea
              rows={2}
              value={officeBoxTeaserDescription}
              onChange={(e) => setOfficeBoxTeaserDescription(e.target.value)}
              placeholder="Customizable daily meal boxes for your team — choose what each person eats..."
              className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white leading-relaxed"
            />
          </div>

          {/* 3 Sub-Features Grid */}
          <div className="pt-2">
            <h5 className="font-yatra text-sm text-forest-dark border-b border-gold/20 pb-1 mb-3">
              3 Feature Highlight Rows
            </h5>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Feature 1 */}
              <div className="p-3.5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-dm font-bold text-charcoal">
                  <Box className="w-3.5 h-3.5 text-saffron" /> Feature 1
                </div>
                <input
                  type="text"
                  value={officeBoxTeaserFeature1Title}
                  onChange={(e) => setOfficeBoxTeaserFeature1Title(e.target.value)}
                  placeholder="Customize by Day and Person"
                  className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm font-bold"
                />
                <textarea
                  rows={2}
                  value={officeBoxTeaserFeature1Desc}
                  onChange={(e) => setOfficeBoxTeaserFeature1Desc(e.target.value)}
                  placeholder="No forced menus. Every employee selects what they crave."
                  className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-[11px] font-dm"
                />
              </div>

              {/* Feature 2 */}
              <div className="p-3.5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-dm font-bold text-charcoal">
                  <Calendar className="w-3.5 h-3.5 text-forest" /> Feature 2
                </div>
                <input
                  type="text"
                  value={officeBoxTeaserFeature2Title}
                  onChange={(e) => setOfficeBoxTeaserFeature2Title(e.target.value)}
                  placeholder="Flexible Subscriptions"
                  className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm font-bold"
                />
                <textarea
                  rows={2}
                  value={officeBoxTeaserFeature2Desc}
                  onChange={(e) => setOfficeBoxTeaserFeature2Desc(e.target.value)}
                  placeholder="Choose monthly pricing or pay-per-box flexible plans."
                  className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-[11px] font-dm"
                />
              </div>

              {/* Feature 3 */}
              <div className="p-3.5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-xs font-dm font-bold text-charcoal">
                  <Leaf className="w-3.5 h-3.5 text-saffron" /> Feature 3
                </div>
                <input
                  type="text"
                  value={officeBoxTeaserFeature3Title}
                  onChange={(e) => setOfficeBoxTeaserFeature3Title(e.target.value)}
                  placeholder="Pure Sattvic Integrity"
                  className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-xs font-dm font-bold"
                />
                <textarea
                  rows={2}
                  value={officeBoxTeaserFeature3Desc}
                  onChange={(e) => setOfficeBoxTeaserFeature3Desc(e.target.value)}
                  placeholder="Zero MSG, cooked fresh every morning in a holy kitchen."
                  className="w-full bg-white border border-gold/30 rounded-lg px-2.5 py-1.5 text-[11px] font-dm"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Primary Button CTA Text
              </label>
              <input
                type="text"
                value={officeBoxTeaserCtaText}
                onChange={(e) => setOfficeBoxTeaserCtaText(e.target.value)}
                placeholder="Explore Office Box Service →"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Blueprint Lunch Box Image URL
              </label>
              <input
                type="text"
                value={officeBoxTeaserImage}
                onChange={(e) => setOfficeBoxTeaserImage(e.target.value)}
                placeholder="/brand/thali-hero.png"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-yatra font-bold text-sm shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" /> Save Office Box Section Details
            </button>
          </div>
        </form>
      </div>

    </div>
  );
};
