import React, { useState, useRef } from 'react';
import { getTenantDisplayName } from '../../utils/tenantDisplay';
import { motion } from 'framer-motion';
import { 
  Sparkles, Upload, RotateCcw, Check, Phone, MessageSquare, 
  MapPin, Clock, ExternalLink, Image as ImageIcon, ShieldCheck,
  Plus, Trash2, Globe, Megaphone, User, FileText, Sliders, Heart, Box, Eye, EyeOff
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { BRAND_ASSETS } from '../../utils/brandAssets';

export const BrandingAssetsTab: React.FC = () => {
  const {
    logoUrl,
    updateLogo,
    resetLogo,
    whatsappNumber,
    updateWhatsAppNumber,
    contactPhone,
    updateContactPhone,
    brandHeroTitle,
    setBrandHeroTitle,
    brandHeroSubtitle,
    setBrandHeroSubtitle,
    websiteConfig,
    updateWebsiteConfig,
    resetWebsiteConfig,
    photoLibrary,
    addToPhotoLibrary,
    removeFromPhotoLibrary,
    restaurantName,
    updateRestaurantName,
    restaurantTagline,
    updateRestaurantTagline
  } = useMenu();

  const [inputRestaurantName, setInputRestaurantName] = useState(getTenantDisplayName(undefined, restaurantName, ''));
  const [inputRestaurantTagline, setInputRestaurantTagline] = useState(restaurantTagline || 'Sattvic Food. Pure Soul.');
  const [brandFeedback, setBrandFeedback] = useState<string | null>(null);

  const [inputWhatsApp, setInputWhatsApp] = useState(whatsappNumber);
  const [inputPhone, setInputPhone] = useState(contactPhone);
  
  // Hero & Website Config States
  const [heroBadge, setHeroBadge] = useState(websiteConfig.heroBadge);
  const [heroTagline, setHeroTagline] = useState(websiteConfig.heroTagline);
  const [heroTitle, setHeroTitle] = useState(websiteConfig.heroTitle || brandHeroTitle);
  const [heroSubtitle, setHeroSubtitle] = useState(websiteConfig.heroSubtitle || brandHeroSubtitle);
  const [heroDescription, setHeroDescription] = useState(websiteConfig.heroDescription);
  const [heroImages, setHeroImages] = useState<string[]>(websiteConfig.heroImages);
  const [newHeroImgUrl, setNewHeroImgUrl] = useState('');

  // Founder & Announcement States
  const [founderName, setFounderName] = useState(websiteConfig.founderName);
  const [founderTitle, setFounderTitle] = useState(websiteConfig.founderTitle);
  const [founderQuote, setFounderQuote] = useState(websiteConfig.founderQuote);
  const [announcementText, setAnnouncementText] = useState(websiteConfig.announcementText);
  const [announcementActive, setAnnouncementActive] = useState(websiteConfig.announcementActive);
  const [restaurantAddress, setRestaurantAddress] = useState(websiteConfig.restaurantAddress);
  const [operatingHours, setOperatingHours] = useState(websiteConfig.operatingHours);

  // Section 4 & 5 Homepage Toggles
  const [showAyurvedicRecommender, setShowAyurvedicRecommender] = useState(websiteConfig.showAyurvedicRecommender !== false);
  const [showAyurvedaWisdomBanner, setShowAyurvedaWisdomBanner] = useState(websiteConfig.showAyurvedaWisdomBanner !== false);
  const [showOfficeBoxTeaser, setShowOfficeBoxTeaser] = useState(websiteConfig.showOfficeBoxTeaser !== false);
  const [sectionToggleFeedback, setSectionToggleFeedback] = useState<string | null>(null);

  // Feedback states
  const [contactFeedback, setContactFeedback] = useState<string | null>(null);
  const [heroFeedback, setHeroFeedback] = useState<string | null>(null);
  const [logoFeedback, setLogoFeedback] = useState<string | null>(null);
  const [contentFeedback, setContentFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const heroFileInputRef = useRef<HTMLInputElement>(null);

  const handleHeroFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          const uploadedUrl = reader.result;
          addToPhotoLibrary({ url: uploadedUrl, title: file.name.replace(/\.[^/.]+$/, ""), category: 'Uploaded Photo' });
          const nextImages = [uploadedUrl, ...heroImages];
          setHeroImages(nextImages);
          updateWebsiteConfig({ heroImages: nextImages });
          setHeroFeedback('✅ New photo uploaded to library and added to hero slideshow!');
          setTimeout(() => setHeroFeedback(null), 3500);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const logoTemplates = [
    { name: 'Traditional Saffron Seal', url: '/logo.png' },
    { name: 'Golden Mandala Crest', url: BRAND_ASSETS.founder },
    { name: 'Divine Lotus Emblem', url: BRAND_ASSETS.beverage }
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          updateLogo(reader.result);
          setLogoFeedback('✅ New brand logo uploaded successfully!');
          setTimeout(() => setLogoFeedback(null), 3000);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const saveContactRouter = (e: React.FormEvent) => {
    e.preventDefault();
    updateWhatsAppNumber(inputWhatsApp);
    updateContactPhone(inputPhone);
    updateWebsiteConfig({ restaurantAddress, operatingHours });
    setContactFeedback('✅ Live Contact, Address & WhatsApp Router updated across website!');
    setTimeout(() => setContactFeedback(null), 3500);
  };

  const saveHeroBranding = (e: React.FormEvent) => {
    e.preventDefault();
    setBrandHeroTitle(heroTitle);
    setBrandHeroSubtitle(heroSubtitle);
    updateWebsiteConfig({
      heroBadge,
      heroTagline,
      heroTitle,
      heroSubtitle,
      heroDescription,
      heroImages
    });
    setHeroFeedback('✅ Hero Section photos, titles & badge updated across homepage!');
    setTimeout(() => setHeroFeedback(null), 3500);
  };

  const saveFounderAndAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    updateWebsiteConfig({
      founderName,
      founderTitle,
      founderQuote,
      announcementText,
      announcementActive
    });
    setContentFeedback('✅ Spiritual Founder & Announcement Banner updated successfully!');
    setTimeout(() => setContentFeedback(null), 3500);
  };

  const addHeroImage = () => {
    if (newHeroImgUrl.trim()) {
      const url = newHeroImgUrl.trim();
      addToPhotoLibrary({ url, title: 'Added Photo', category: 'Custom URL' });
      const next = [...heroImages, url];
      setHeroImages(next);
      updateWebsiteConfig({ heroImages: next });
      setNewHeroImgUrl('');
      setHeroFeedback('✅ Photo URL added to Hero Slideshow & Photo Library!');
      setTimeout(() => setHeroFeedback(null), 3000);
    }
  };

  const removeHeroImage = (index: number) => {
    const next = heroImages.filter((_, i) => i !== index);
    setHeroImages(next);
    updateWebsiteConfig({ heroImages: next });
    setHeroFeedback('✅ Photo removed from live Hero slideshow!');
    setTimeout(() => setHeroFeedback(null), 3000);
  };

  const toggleLibraryPhotoInHero = (url: string, title: string) => {
    if (heroImages.includes(url)) {
      const next = heroImages.filter(img => img !== url);
      setHeroImages(next);
      updateWebsiteConfig({ heroImages: next });
      setHeroFeedback(`✅ "${title}" removed from live Hero slideshow!`);
    } else {
      const next = [...heroImages, url];
      setHeroImages(next);
      updateWebsiteConfig({ heroImages: next });
      setHeroFeedback(`✅ "${title}" added to live Hero slideshow!`);
    }
    setTimeout(() => setHeroFeedback(null), 3000);
  };

  const setPrimaryHeroPhoto = (url: string, title: string) => {
    const next = [url, ...heroImages.filter(img => img !== url)];
    setHeroImages(next);
    updateWebsiteConfig({ heroImages: next });
    setHeroFeedback(`✅ "${title}" set as Primary Slide #1!`);
    setTimeout(() => setHeroFeedback(null), 3000);
  };

  const handleDeleteFromLibrary = (id: string, url: string, title: string) => {
    removeFromPhotoLibrary(id);
    if (heroImages.includes(url)) {
      const next = heroImages.filter(img => img !== url);
      setHeroImages(next);
      updateWebsiteConfig({ heroImages: next });
    }
    setHeroFeedback(`🗑️ "${title}" deleted from photo library!`);
    setTimeout(() => setHeroFeedback(null), 3000);
  };

  const cleanWa = whatsappNumber.replace(/[^0-9]/g, '');

  const saveKitchenIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    updateRestaurantName(inputRestaurantName);
    updateRestaurantTagline(inputRestaurantTagline);
    setBrandFeedback('✅ Kitchen Name & Slogan updated across entire website in real-time!');
    setTimeout(() => setBrandFeedback(null), 3500);
  };

  return (
    <div className="space-y-8">
      
      {/* ROW 0: KITCHEN IDENTITY & RESTAURANT NAME CONTROLLER */}
      <div className="bg-white border-2 border-gold/60 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-saffron/10 text-saffron rounded-2xl border border-saffron/20">
              <Globe className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">Kitchen Name & Brand Identity Controller</h3>
              <p className="text-xs font-dm text-muted">Change the restaurant/kitchen name and tagline across all pages, navigation, footer, and QR standees</p>
            </div>
          </div>
          {brandFeedback && (
            <div className="p-3 bg-forest/10 border border-forest/30 text-forest-dark rounded-xl text-xs font-dm font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-forest" />
              {brandFeedback}
            </div>
          )}
        </div>

        <form onSubmit={saveKitchenIdentity} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Kitchen / Brand Name
              </label>
              <input
                type="text"
                value={inputRestaurantName}
                onChange={(e) => setInputRestaurantName(e.target.value)}
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-base font-yatra text-forest-dark focus:outline-none focus:border-saffron focus:bg-white"
                placeholder="e.g. Your Restaurant Name"
              />
              <p className="text-[11px] font-dm text-muted mt-1">
                Updates Navbar brand title, footer, QR standees, and WhatsApp ordering headers.
              </p>
            </div>

            <div>
              <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                Brand Tagline / Spiritual Slogan
              </label>
              <input
                type="text"
                value={inputRestaurantTagline}
                onChange={(e) => setInputRestaurantTagline(e.target.value)}
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm text-charcoal focus:outline-none focus:border-saffron focus:bg-white"
                placeholder="e.g. Sattvic Food. Pure Soul."
              />
              <p className="text-[11px] font-dm text-muted mt-1">
                Appears under logo and inside footer philosophy quotes.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-gold/20">
            <span className="text-xs font-dm text-forest flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-saffron" />
              <span>Real-time instant synchronization active</span>
            </span>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save Kitchen Name & Slogan</span>
            </button>
          </div>
        </form>
      </div>

      {/* ROW 1: HERO SECTION & SLIDESHOW PHOTO EDITOR */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gold/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-forest/10 text-forest rounded-2xl border border-forest/20">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">Hero Section & Slideshow Photo Editor</h3>
              <p className="text-xs font-dm text-muted">Update your website hero photos, headline titles, badge, and description</p>
            </div>
          </div>
          {heroFeedback && (
            <div className="p-3 bg-forest/10 border border-forest/30 text-forest-dark rounded-xl text-xs font-dm font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-forest" />
              {heroFeedback}
            </div>
          )}
        </div>

        <form onSubmit={saveHeroBranding} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Hero Top Badge Pill
                </label>
                <input
                  type="text"
                  value={heroBadge}
                  onChange={(e) => setHeroBadge(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                  placeholder="e.g. 100% Pure Vegetarian · No Eggs · Consecrated Sattvic Kitchen"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Vedic Tagline (Small Uppercase)
                </label>
                <input
                  type="text"
                  value={heroTagline}
                  onChange={(e) => setHeroTagline(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                  placeholder="Pure Vedic Heritage & Tradition"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Main Hero Title
                </label>
                <input
                  type="text"
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                  placeholder="Sattvic Food. Pure Soul."
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Hero Subtitle Quote
                </label>
                <input
                  type="text"
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Hero Description Paragraph
                </label>
                <textarea
                  rows={4}
                  value={heroDescription}
                  onChange={(e) => setHeroDescription(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Hero Slideshow & Photo Library Studio */}
          <div className="bg-parchment-light/60 p-6 rounded-2xl border border-gold/40 space-y-6">
            
            {/* Hidden file input for device photo uploads */}
            <input
              type="file"
              ref={heroFileInputRef}
              onChange={handleHeroFileUpload}
              accept="image/*"
              className="hidden"
            />

            {/* SECTION A: ACTIVE HERO SLIDESHOW PHOTOS */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gold/20 pb-2">
                <div>
                  <h4 className="text-sm font-yatra text-forest-dark flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-saffron" /> Live Hero Slideshow ({heroImages.length} Active Photos)
                  </h4>
                  <p className="text-[11px] font-dm text-muted">These photos currently rotate every 5 seconds on your homepage hero banner.</p>
                </div>
                <button
                  type="button"
                  onClick={() => heroFileInputRef.current?.click()}
                  className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload New Photo
                </button>
              </div>

              {heroImages.length === 0 ? (
                <div className="p-6 bg-white rounded-xl border border-dashed border-gold/40 text-center text-xs font-dm text-muted">
                  No active hero slides. Select a photo below from your library to display on the hero section!
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {heroImages.map((img, idx) => (
                    <div key={idx} className="relative group rounded-xl overflow-hidden border-2 border-saffron bg-white aspect-video shadow-sm">
                      <img src={img} alt={`Hero Slide ${idx + 1}`} className="w-full h-full object-cover" />
                      
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 gap-1.5 z-10">
                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => setPrimaryHeroPhoto(img, `Slide #${idx + 1}`)}
                            className="px-2.5 py-1 bg-saffron hover:bg-saffron-dark text-white rounded-lg text-[10px] font-dm font-bold w-full cursor-pointer shadow"
                          >
                            ★ Set as First Slide
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeHeroImage(idx)}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[10px] font-dm font-bold w-full cursor-pointer shadow flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" /> Remove from Hero
                        </button>
                      </div>

                      <span className="absolute bottom-1.5 left-1.5 bg-forest-dark/85 text-white text-[9px] px-2 py-0.5 rounded font-mono font-bold z-0">
                        {idx === 0 ? '★ Primary Slide #1' : `Slide #${idx + 1}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SECTION B: QUICK URL UPLOAD */}
            <div className="flex gap-2 pt-2 border-t border-gold/20">
              <input
                type="text"
                placeholder="Paste high-res image URL here to add to Hero & Library..."
                value={newHeroImgUrl}
                onChange={(e) => setNewHeroImgUrl(e.target.value)}
                className="flex-1 bg-white border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-mono focus:outline-none focus:border-saffron"
              />
              <button
                type="button"
                onClick={addHeroImage}
                className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs shrink-0"
              >
                <Plus className="w-4 h-4" /> Add Photo URL
              </button>
            </div>

            {/* SECTION C: PHOTO LIBRARY GALLERY */}
            <div className="space-y-3 pt-3 border-t border-gold/20">
              <div>
                <h4 className="text-sm font-yatra text-forest-dark flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-forest" /> Restaurant Photo Library ({photoLibrary.length} Photos)
                </h4>
                <p className="text-[11px] font-dm text-muted">Select any photo from your library to display on your hero banner, or delete unused photos.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-h-[340px] overflow-y-auto pr-1 custom-scrollbar">
                {photoLibrary.map((item) => {
                  const isActive = heroImages.includes(item.url);
                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border-2 transition-all flex flex-col justify-between bg-white ${
                        isActive ? 'border-saffron bg-saffron-light/20 shadow-xs' : 'border-gold/30 hover:border-gold/60'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="relative aspect-video rounded-lg overflow-hidden border border-gold/30 bg-charcoal">
                          <img src={item.url} alt={item.title} className="w-full h-full object-cover" />
                          <span className="absolute top-1.5 left-1.5 bg-black/65 text-white text-[9px] px-1.5 py-0.5 rounded font-mono uppercase">
                            {item.category}
                          </span>
                        </div>
                        <div className="px-1">
                          <h5 className="font-cormorant font-bold text-sm text-charcoal truncate">{item.title}</h5>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gold/15 flex items-center justify-between gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleLibraryPhotoInHero(item.url, item.title)}
                          className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-dm font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                            isActive
                              ? 'bg-forest text-white hover:bg-forest-dark shadow-2xs'
                              : 'bg-saffron/10 text-saffron-dark hover:bg-saffron hover:text-white'
                          }`}
                        >
                          {isActive ? '✓ Live in Hero' : '+ Show in Hero'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteFromLibrary(item.id, item.url, item.title)}
                          className="p-1.5 bg-red-100 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition-colors cursor-pointer"
                          title="Delete from Library"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-8 py-3 bg-forest hover:bg-forest-dark text-white rounded-xl font-yatra font-bold text-sm shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" /> Save Hero & Slideshow Changes
            </button>
          </div>
        </form>
      </div>

      {/* ROW 2: TWO COLUMNS (LOGO & CONTACT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* COLUMN 1: BRAND LOGO ASSET MANAGER */}
        <div className="lg:col-span-6 bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-gold/20">
            <div className="p-2.5 bg-saffron/15 text-saffron-dark rounded-2xl border border-saffron/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">Brand Logo Asset Manager</h3>
              <p className="text-xs font-dm text-muted">Manage active logo seal and header insignia</p>
            </div>
          </div>

          {logoFeedback && (
            <div className="p-3.5 bg-forest/10 border border-forest/30 text-forest-dark rounded-xl text-xs font-dm font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-forest" />
              {logoFeedback}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-6 p-6 bg-parchment-light/60 rounded-2xl border border-gold/30">
            <div className="w-28 h-28 rounded-2xl bg-white border-2 border-gold flex items-center justify-center overflow-hidden shadow-md p-2">
              <img src={logoUrl} alt="Active Brand Logo" className="w-full h-full object-contain" />
            </div>

            <div className="space-y-3 flex-1 text-center sm:text-left">
              <div>
                <h4 className="font-yatra text-base text-forest-dark">Active Live Logo</h4>
                <p className="text-xs font-dm text-muted mt-0.5">Appears in navbar, footer, and admin portals</p>
              </div>

              <div className="flex flex-wrap gap-2.5 justify-center sm:justify-start">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Custom Logo
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => {
                    resetLogo();
                    setLogoFeedback('✅ Logo reset to traditional saffron seal.');
                    setTimeout(() => setLogoFeedback(null), 3000);
                  }}
                  className="px-3 py-2 bg-white hover:bg-parchment text-charcoal rounded-xl text-xs font-dm font-bold border border-gold/40 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-muted" /> Reset
                </button>
              </div>
            </div>
          </div>

          {/* Pre-configured templates */}
          <div className="space-y-3 pt-2">
            <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider">
              Pre-Configured Royal Templates:
            </label>
            <div className="grid grid-cols-3 gap-3">
              {logoTemplates.map((tpl, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    updateLogo(tpl.url);
                    setLogoFeedback(`✅ Logo switched to ${tpl.name}.`);
                    setTimeout(() => setLogoFeedback(null), 3000);
                  }}
                  className={`p-3 rounded-2xl border flex flex-col items-center gap-2 transition-all cursor-pointer ${
                    logoUrl === tpl.url ? 'bg-saffron/10 border-saffron shadow-xs' : 'bg-parchment-light border-gold/30 hover:border-gold'
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-white p-1 border border-gold/20 flex items-center justify-center">
                    <img src={tpl.url} alt={tpl.name} className="w-full h-full object-contain" />
                  </div>
                  <span className="text-[10px] font-dm font-bold text-center text-charcoal leading-tight line-clamp-1">
                    {tpl.name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* COLUMN 2: LIVE CONTACT & WHATSAPP ROUTER */}
        <div className="lg:col-span-6 bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-gold/20">
            <div className="p-2.5 bg-saffron/15 text-saffron-dark rounded-2xl border border-saffron/20">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">Live Contact & WhatsApp Router</h3>
              <p className="text-xs font-dm text-muted">Routes all orders and table reservations instantly to this number</p>
            </div>
          </div>

          {contactFeedback && (
            <div className="p-3.5 bg-forest/10 border border-forest/30 text-forest-dark rounded-xl text-xs font-dm font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-forest" />
              {contactFeedback}
            </div>
          )}

          <form onSubmit={saveContactRouter} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-saffron" /> WhatsApp Router Number
                </label>
                <input
                  type="text"
                  required
                  value={inputWhatsApp}
                  onChange={(e) => setInputWhatsApp(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-forest" /> Live Voice Contact
                </label>
                <input
                  type="text"
                  required
                  value={inputPhone}
                  onChange={(e) => setInputPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-saffron" /> Restaurant Address
                </label>
                <input
                  type="text"
                  value={restaurantAddress}
                  onChange={(e) => setRestaurantAddress(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-forest" /> Operating Hours
                </label>
                <input
                  type="text"
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <a
                href={`https://wa.me/${cleanWa}?text=Hello%20Sri%20Harivansh%20Kitchens!%20Testing%20Live%20WhatsApp%20Router.`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-dm font-bold text-saffron hover:underline flex items-center gap-1"
              >
                Test WhatsApp Uplink <ExternalLink className="w-3 h-3" />
              </a>

              <button
                type="submit"
                className="px-6 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-yatra font-bold text-sm shadow-xs transition-all cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Save Live Router
              </button>
            </div>
          </form>

          <div className="bg-parchment-light/60 border border-gold/30 rounded-2xl p-4 text-xs font-dm space-y-2">
            <div className="flex items-center gap-2 text-forest-dark font-bold">
              <ShieldCheck className="w-4 h-4 text-forest" /> Active Routing Status: Online
            </div>
            <p className="text-muted leading-relaxed">
              When guests click "Place Order via WhatsApp" in the cart or submit table reservations, messages are formatted with unique Track IDs and sent straight to <strong>{whatsappNumber}</strong>.
            </p>
          </div>
        </div>

      </div>

      {/* ROW 3: FOUNDER & ANNOUNCEMENT BANNER EDITOR */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b border-gold/20">
          <div className="p-2.5 bg-forest/10 text-forest rounded-2xl border border-forest/20">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-yatra text-forest-dark">Spiritual Founder & Announcement Banner</h3>
            <p className="text-xs font-dm text-muted">Customize website announcement ribbon and spiritual lineage details</p>
          </div>
        </div>

        {contentFeedback && (
          <div className="p-3.5 bg-forest/10 border border-forest/30 text-forest-dark rounded-xl text-xs font-dm font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-forest" />
            {contentFeedback}
          </div>
        )}

        <form onSubmit={saveFounderAndAnnouncement} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-cormorant font-bold text-base text-forest-dark border-b border-gold/20 pb-1 flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-saffron" /> Announcement Ribbon
              </h4>

              <div className="flex items-center justify-between p-3 bg-parchment-light rounded-xl border border-gold/30">
                <span className="text-xs font-dm font-bold text-charcoal">Show Announcement Ribbon</span>
                <input
                  type="checkbox"
                  checked={announcementActive}
                  onChange={(e) => setAnnouncementActive(e.target.checked)}
                  className="w-5 h-5 accent-saffron cursor-pointer rounded"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Announcement Text
                </label>
                <textarea
                  rows={3}
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-cormorant font-bold text-base text-forest-dark border-b border-gold/20 pb-1 flex items-center gap-2">
                <User className="w-4 h-4 text-forest" /> Spiritual Lineage Info
              </h4>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Founder Title
                </label>
                <input
                  type="text"
                  value={founderTitle}
                  onChange={(e) => setFounderTitle(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Founder Name
                </label>
                <input
                  type="text"
                  value={founderName}
                  onChange={(e) => setFounderName(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal/80 uppercase tracking-wider mb-1.5">
                  Spiritual Quote
                </label>
                <textarea
                  rows={3}
                  value={founderQuote}
                  onChange={(e) => setFounderQuote(e.target.value)}
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-8 py-3 bg-forest hover:bg-forest-dark text-white rounded-xl font-yatra font-bold text-sm shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" /> Save Founder & Ribbon Details
            </button>
          </div>
        </form>
      </div>

      {/* ROW 4: HOMEPAGE SECTIONS ON/OFF CONTROLLER */}
      <div className="bg-white border border-gold/40 rounded-3xl p-6 md:p-8 shadow-md space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-gold/20 flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-saffron/10 text-saffron rounded-2xl border border-saffron/20">
              <Sliders className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-yatra text-forest-dark">Homepage Sections On/Off Controller</h3>
              <p className="text-xs font-dm text-muted">
                Instantly turn the Ayurvedic Energy Harmonizer and Office Box Service sections ON or OFF on the public homepage.
              </p>
            </div>
          </div>
        </div>

        {sectionToggleFeedback && (
          <div className="p-3.5 bg-forest/10 border border-forest/30 text-forest-dark rounded-xl text-xs font-dm font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-forest" />
            {sectionToggleFeedback}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Section 4: Ayurvedic Harmonizer */}
          <div className="p-5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Heart className="w-5 h-5 text-forest" />
                <h4 className="font-yatra text-base text-charcoal">Section 4: Ayurvedic Harmonizer</h4>
              </div>
              <span className={`text-[10px] font-dm font-bold px-2.5 py-0.5 rounded-full ${
                showAyurvedicRecommender ? 'bg-forest/15 text-forest-dark' : 'bg-rose-100 text-rose-700'
              }`}>
                {showAyurvedicRecommender ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <p className="text-xs font-dm text-muted leading-relaxed">
              Interactive Prakriti assessment quiz with dosha profiles (Vata, Pitta, Kapha) and targeted meal balancing.
            </p>

            <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gold/20">
              <span className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                {showAyurvedicRecommender ? <Eye className="w-3.5 h-3.5 text-forest" /> : <EyeOff className="w-3.5 h-3.5 text-rose-600" />}
                Section Visibility
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextVal = !showAyurvedicRecommender;
                  setShowAyurvedicRecommender(nextVal);
                  updateWebsiteConfig({ showAyurvedicRecommender: nextVal });
                  setSectionToggleFeedback(`Ayurvedic section is now ${nextVal ? 'ENABLED' : 'DISABLED'}.`);
                  setTimeout(() => setSectionToggleFeedback(null), 3500);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-dm font-bold cursor-pointer transition-all ${
                  showAyurvedicRecommender
                    ? 'bg-forest text-white hover:bg-forest-dark'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                }`}
              >
                {showAyurvedicRecommender ? 'Enabled (ON)' : 'Disabled (OFF)'}
              </button>
            </div>

            <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gold/20">
              <span className="text-xs font-dm font-bold text-charcoal">
                Pillars of Ayurveda Banner
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextVal = !showAyurvedaWisdomBanner;
                  setShowAyurvedaWisdomBanner(nextVal);
                  updateWebsiteConfig({ showAyurvedaWisdomBanner: nextVal });
                  setSectionToggleFeedback(`Pillars of Ayurveda banner is now ${nextVal ? 'ENABLED' : 'DISABLED'}.`);
                  setTimeout(() => setSectionToggleFeedback(null), 3500);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-dm font-bold cursor-pointer transition-all ${
                  showAyurvedaWisdomBanner
                    ? 'bg-saffron text-white hover:bg-saffron-dark'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                }`}
              >
                {showAyurvedaWisdomBanner ? 'Enabled (ON)' : 'Disabled (OFF)'}
              </button>
            </div>
          </div>

          {/* Section 5: Office Box Service */}
          <div className="p-5 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Box className="w-5 h-5 text-saffron" />
                <h4 className="font-yatra text-base text-charcoal">Section 5: Office Box Service</h4>
              </div>
              <span className={`text-[10px] font-dm font-bold px-2.5 py-0.5 rounded-full ${
                showOfficeBoxTeaser ? 'bg-saffron/15 text-saffron-dark' : 'bg-rose-100 text-rose-700'
              }`}>
                {showOfficeBoxTeaser ? 'ACTIVE' : 'OFF'}
              </span>
            </div>

            <p className="text-xs font-dm text-muted leading-relaxed">
              Corporate meals teaser with lunch box blueprint preview and direct navigation to customizable meal boxes.
            </p>

            <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-gold/20">
              <span className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                {showOfficeBoxTeaser ? <Eye className="w-3.5 h-3.5 text-saffron" /> : <EyeOff className="w-3.5 h-3.5 text-rose-600" />}
                Section Visibility
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextVal = !showOfficeBoxTeaser;
                  setShowOfficeBoxTeaser(nextVal);
                  updateWebsiteConfig({ showOfficeBoxTeaser: nextVal });
                  setSectionToggleFeedback(`Office Box Service teaser section is now ${nextVal ? 'ENABLED' : 'DISABLED'}.`);
                  setTimeout(() => setSectionToggleFeedback(null), 3500);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-dm font-bold cursor-pointer transition-all ${
                  showOfficeBoxTeaser
                    ? 'bg-saffron text-white hover:bg-saffron-dark'
                    : 'bg-stone-200 text-stone-700 hover:bg-stone-300'
                }`}
              >
                {showOfficeBoxTeaser ? 'Enabled (ON)' : 'Disabled (OFF)'}
              </button>
            </div>

            <div className="p-3 bg-white rounded-xl border border-gold/20 text-xs font-dm text-muted">
              💡 For complete customization of text, feature items, and badges, visit the dedicated <strong className="text-charcoal">"Homepage Sections (On/Off)"</strong> admin tab.
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
