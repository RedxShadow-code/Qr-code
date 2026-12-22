import React, { useRef, useState } from 'react';
import { Store, ArrowRight, ArrowLeft, Check, Image as ImageIcon, Sparkles, AlertCircle, Globe, Upload } from 'lucide-react';
import { buildDefaultTenantSubdomain, buildDnsRecordsForDomain, isValidCustomDomain, normalizeHostname } from '../../utils/domainUtils';
import { compressImageFile } from '../../utils/imageCompressor';
import { BRAND_ASSETS } from '../../utils/brandAssets';

export const LOGO_PRESETS = [
  {
    id: 'food-bite-crest',
    name: 'Food Bite Emblem',
    url: '/logo.png'
  },
  {
    id: 'royal-crest',
    name: 'Fine Dining Crest',
    url: BRAND_ASSETS.fineDiningShowcase
  },
  {
    id: 'chef-craft',
    name: 'Artisan Grill',
    url: BRAND_ASSETS.craftGrillShowcase
  },
  {
    id: 'traditional-thali',
    name: 'Golden Thali',
    url: BRAND_ASSETS.thaliHero
  },
  {
    id: 'bistro-cafe',
    name: 'Modern Bistro',
    url: BRAND_ASSETS.cafeBakeryShowcase
  }
];

export const BANNER_PRESETS = [
  {
    id: 'fine-dining',
    name: 'Fine Dining Elegance',
    url: BRAND_ASSETS.fineDiningShowcase
  },
  {
    id: 'cozy-bistro',
    name: 'Cafe & Artisan Bakery',
    url: BRAND_ASSETS.cafeBakeryShowcase
  },
  {
    id: 'craft-grill',
    name: 'Woodfire Grill & Lounge',
    url: BRAND_ASSETS.craftGrillShowcase
  },
  {
    id: 'heritage-courtyard',
    name: 'Heritage Courtyard',
    url: BRAND_ASSETS.entrance
  }
];

export const CUISINE_OPTIONS = [
  'North Indian',
  'South Indian',
  'Regional Thali',
  'Street Food & Chaat',
  'Mughlai Grills',
  'Pure Sattvic',
  'Continental & Pasta',
  'Artisanal Beverages',
  'Mithai & Desserts',
  'Indo-Chinese'
];

interface StepIdentityProps {
  restaurantName: string;
  slug: string;
  isSlugTaken: boolean;
  customDomain?: string;
  tagline: string;
  restaurantCategory: string;
  dietaryModel: string;
  cuisineSpecialties: string[];
  logoUrl: string;
  bannerUrl: string;
  onNameChange: (val: string) => void;
  onSlugChange: (val: string) => void;
  onCustomDomainChange?: (val: string) => void;
  onTaglineChange: (val: string) => void;
  onCategoryChange: (val: any) => void;
  onDietaryModelChange: (val: any) => void;
  onCuisineToggle: (cuisine: string) => void;
  onLogoUrlChange: (val: string) => void;
  onBannerUrlChange: (val: string) => void;
  onPrev?: () => void;
  onNext: () => void;
}

export const StepIdentity: React.FC<StepIdentityProps> = ({
  restaurantName,
  slug,
  isSlugTaken,
  customDomain = '',
  tagline,
  restaurantCategory,
  dietaryModel,
  cuisineSpecialties,
  logoUrl,
  bannerUrl,
  onNameChange,
  onSlugChange,
  onCustomDomainChange,
  onTaglineChange,
  onCategoryChange,
  onDietaryModelChange,
  onCuisineToggle,
  onLogoUrlChange,
  onBannerUrlChange,
  onPrev,
  onNext
}) => {
  const defaultSubdomain = buildDefaultTenantSubdomain(slug || 'your-restaurant');
  const cleanCustomHost = customDomain.trim() ? normalizeHostname(customDomain) : '';
  const customDomainCheck = cleanCustomHost ? isValidCustomDomain(cleanCustomHost) : { valid: false, hostname: '' };
  const previewDnsRecords = customDomainCheck.valid
    ? buildDnsRecordsForDomain(customDomainCheck.hostname, slug || 'your-restaurant')
    : null;
  const livePreviewUrl = customDomainCheck.valid ? `https://${customDomainCheck.hostname}` : `https://${defaultSubdomain}`;

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'logo' | 'banner'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid PNG, JPG, or WebP image file.');
      return;
    }
    try {
      const compressed = await compressImageFile(file, {
        maxWidth: target === 'logo' ? 400 : 1400,
        maxHeight: target === 'logo' ? 400 : 900,
        quality: 0.84
      });
      if (target === 'logo') {
        onLogoUrlChange(compressed);
      } else {
        onBannerUrlChange(compressed);
      }
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          if (target === 'logo') onLogoUrlChange(reader.result);
          else onBannerUrlChange(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
      <div className="border-b border-gold/20 pb-5 flex items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-dm font-bold uppercase tracking-[0.2em] text-saffron-dark block mb-1">
            02 · Brand & URL Handle
          </span>
          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            Restaurant Identity & Brand
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/70 mt-1.5">
            Establish your restaurant's digital presence, custom URL handle, and visual brand identity.
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs font-dm font-bold text-forest tabular-nums shrink-0">
          Step 2 of 5
        </span>
      </div>

      <div className="space-y-5">
        {/* Restaurant Name */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
            Restaurant Official Name <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            value={restaurantName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. Trattoria Bella Napoli or Spice Courtyard"
            className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm font-bold focus:outline-none focus:border-forest focus:ring-1 focus:ring-forest transition-all"
          />
        </div>

        {/* Unique Slug & Live URL Preview */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Custom Web Handle / URL Slug <span className="text-rose-600">*</span>
            </label>
            <span className="text-[11px] font-dm text-muted">
              Printed on your customer QR standees
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => onSlugChange(e.target.value)}
              placeholder="your-restaurant"
              className={`flex-1 bg-parchment-light border rounded-xl px-4 py-3 text-sm font-dm font-bold focus:outline-none focus:ring-1 transition-all ${
                isSlugTaken
                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-400'
                  : 'border-gold/35 focus:border-forest focus:ring-forest'
              }`}
            />
            <span className="px-3.5 py-3 bg-parchment rounded-xl border border-gold/25 text-xs font-dm text-forest-dark font-bold select-all shrink-0">
              https://{defaultSubdomain}
            </span>
          </div>
          {isSlugTaken ? (
            <p className="text-[11px] text-rose-600 font-dm font-bold mt-1.5 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>The handle "{slug}" is already taken by another registered outlet. Please choose another.</span>
            </p>
          ) : slug.trim() ? (
            <p className="text-[11px] text-forest font-dm font-semibold mt-1.5 flex items-center gap-1">
              <Check className="w-3.5 h-3.5 text-forest" />
              <span>Branded QR URL ready: <strong>{livePreviewUrl}</strong></span>
            </p>
          ) : null}

          {onCustomDomainChange && (
            <div className="mt-4 pt-4 border-t border-gold/20 space-y-2.5">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-forest" />
                  <span>Custom Domain (Optional)</span>
                </label>
                <span className="text-[11px] font-dm text-muted">
                  Can also be configured later in Settings
                </span>
              </div>
              <input
                type="text"
                value={customDomain}
                onChange={(e) => onCustomDomainChange(e.target.value)}
                placeholder="e.g. menu.yourrestaurant.com"
                className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-2.5 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
              />
              {cleanCustomHost && !customDomainCheck.valid && (
                <p className="text-[11px] font-dm text-rose-600 font-semibold">
                  Enter a valid domain such as menu.yourrestaurant.com (without http:// or paths).
                </p>
              )}
              {previewDnsRecords && (
                <div data-testid="registration-dns-preview" className="p-3 bg-parchment-light border border-forest/25 rounded-xl text-[11px] font-dm space-y-1">
                  <p className="font-bold text-forest-dark">DNS Records Preview (Configure at your registrar):</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px] text-charcoal/85">
                    <div className="bg-white px-2.5 py-1.5 rounded-lg border border-gold/20">
                      CNAME: <strong>{previewDnsRecords.cnameHost}</strong> → {previewDnsRecords.cnameTarget}
                    </div>
                    <div className="bg-white px-2.5 py-1.5 rounded-lg border border-gold/20 truncate">
                      TXT: <strong>{previewDnsRecords.txtHost}</strong> → {previewDnsRecords.txtValue}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Culinary Tagline */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
            Tagline / Culinary Philosophy
          </label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => onTaglineChange(e.target.value)}
            placeholder="e.g. Woodfired Classics, Hand-Crafted Plates & Seasonal Bowls"
            className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-sm font-dm focus:outline-none focus:border-forest"
          />
        </div>

        {/* Restaurant Format & Dietary Model */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
              Dining Concept & Format
            </label>
            <select
              value={restaurantCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-xs font-dm font-bold focus:outline-none focus:border-forest cursor-pointer"
            >
              <option value="Pure Veg / Sattvic">Pure Vegetarian / Sattvic</option>
              <option value="Fine Dining">Fine Dining Restaurant</option>
              <option value="Casual Dining">Casual Family Dining</option>
              <option value="Thali Restaurant">Authentic Thali House</option>
              <option value="Cafe & Bistro">Cafe & Bistro</option>
              <option value="Cloud Kitchen">Cloud Kitchen & Delivery</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-1.5">
              Dietary Classification
            </label>
            <select
              value={dietaryModel}
              onChange={(e) => onDietaryModelChange(e.target.value)}
              className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-3 text-xs font-dm font-bold focus:outline-none focus:border-forest cursor-pointer"
            >
              <option value="pure-sattvic">100% Sattvic (No Onion, No Garlic, Desi Ghee)</option>
              <option value="pure-veg">100% Pure Vegetarian (Eggless)</option>
              <option value="vegan-friendly">Vegan-Friendly & Plant-Based</option>
              <option value="multi-cuisine">Multi-Cuisine (Veg & Non-Veg)</option>
            </select>
          </div>
        </div>

        {/* Cuisine Specialties Multi-Select */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2">
            Cuisine Specialties (Select all that apply)
          </label>
          <div className="flex flex-wrap gap-2">
            {CUISINE_OPTIONS.map((cuisine) => {
              const isSelected = cuisineSpecialties.includes(cuisine);
              return (
                <button
                  key={cuisine}
                  type="button"
                  onClick={() => onCuisineToggle(cuisine)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-forest text-white border-forest'
                      : 'bg-parchment-light border-gold/30 text-charcoal hover:border-forest/40'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 text-saffron" />}
                  <span>{cuisine}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Logo Selection (Presets + File Upload + Custom URL) */}
        <div className="pt-4 border-t border-gold/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Brand Logo & Emblem
            </label>
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-parchment hover:bg-gold/15 border border-gold/35 text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Upload Logo File</span>
            </button>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload brand logo image"
              onChange={(e) => handleImageFileUpload(e, 'logo')}
              className="hidden"
            />
          </div>

          {uploadError && (
            <p className="text-[11px] font-dm text-rose-600 font-semibold">{uploadError}</p>
          )}

          <div className="flex flex-wrap gap-2.5 mb-2">
            {LOGO_PRESETS.map((preset) => {
              const isSelected = logoUrl === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onLogoUrlChange(preset.url)}
                  className={`flex items-center gap-2 p-2 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-forest bg-forest/5'
                      : 'border-gold/30 bg-parchment-light hover:border-gold/60'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = BRAND_ASSETS.thaliHero; }}
                    className="w-7 h-7 rounded-full object-cover border border-gold/30"
                  />
                  <span className="text-xs font-dm font-bold text-charcoal">
                    {preset.name}
                  </span>
                  {isSelected && <Check className="w-3.5 h-3.5 text-forest" />}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl border border-gold/35 overflow-hidden bg-parchment shrink-0 flex items-center justify-center">
              <img
                src={logoUrl}
                alt="Logo Preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = '/logo.png';
                }}
              />
            </div>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => onLogoUrlChange(e.target.value)}
              placeholder="Or paste custom logo URL (https://...)"
              className="flex-1 bg-parchment-light border border-gold/35 rounded-xl px-4 py-2.5 text-xs font-dm focus:outline-none focus:border-forest"
            />
          </div>
        </div>

        {/* Cover Banner Selection (Presets + File Upload + Custom URL) */}
        <div className="pt-4 border-t border-gold/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Restaurant Welcome Hero Banner</span>
            </label>
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg bg-parchment hover:bg-gold/15 border border-gold/35 text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Upload Banner File</span>
            </button>
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              aria-label="Upload welcome hero banner image"
              onChange={(e) => handleImageFileUpload(e, 'banner')}
              className="hidden"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {BANNER_PRESETS.map((preset) => {
              const isSelected = bannerUrl === preset.url;
              return (
                <button
                  type="button"
                  key={preset.id}
                  onClick={() => onBannerUrlChange(preset.url)}
                  className={`relative rounded-xl overflow-hidden border-2 cursor-pointer h-16 text-left transition-all group ${
                    isSelected ? 'border-forest' : 'border-gold/25 opacity-80 hover:opacity-100'
                  }`}
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = BRAND_ASSETS.kitchen; }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="absolute inset-0 bg-black/45 flex items-end p-2">
                    <span className="text-[10px] font-dm font-bold text-white leading-tight truncate">
                      {preset.name}
                    </span>
                  </div>
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-forest text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <input
            type="text"
            value={bannerUrl}
            onChange={(e) => onBannerUrlChange(e.target.value)}
            placeholder="Or paste custom banner image URL (https://...)"
            className="w-full bg-parchment-light border border-gold/35 rounded-xl px-4 py-2.5 text-xs font-dm focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-5 border-t border-gold/20">
        {onPrev ? (
          <button
            type="button"
            onClick={onPrev}
            className="px-5 py-2.5 rounded-xl border border-gold/35 hover:bg-parchment-light text-charcoal text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-charcoal/60" />
            <span>Back to Verification</span>
          </button>
        ) : (
          <div className="text-[11px] font-dm text-charcoal/60 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-saffron-dark" />
            <span>Preview updates live on the side phone</span>
          </div>
        )}

        <button
          type="button"
          onClick={onNext}
          className="px-7 py-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <span>Continue to Operations</span>
          <ArrowRight className="w-4 h-4 text-saffron" />
        </button>
      </div>
    </div>
  );
};
