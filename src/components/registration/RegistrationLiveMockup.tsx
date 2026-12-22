import React from 'react';
import { 
  Wifi, 
  Battery, 
  Utensils, 
  Sparkles, 
  QrCode, 
  Share2, 
  Search, 
  Clock, 
  MapPin,
  CheckCircle2
} from 'lucide-react';
import { BRAND_ASSETS } from '../../utils/brandAssets';

interface RegistrationLiveMockupProps {
  restaurantName: string;
  slug: string;
  tagline: string;
  restaurantCategory: string;
  dietaryModel: string;
  cuisineSpecialties: string[];
  logoUrl: string;
  bannerUrl: string;
  currencySymbol: string;
  tableCount: number;
}

export const RegistrationLiveMockup: React.FC<RegistrationLiveMockupProps> = ({
  restaurantName,
  slug,
  tagline,
  restaurantCategory,
  dietaryModel,
  cuisineSpecialties,
  logoUrl,
  bannerUrl,
  currencySymbol,
  tableCount
}) => {
  const displayName = restaurantName.trim() || 'Your Restaurant Name';
  const defaultTagline =
    restaurantCategory === 'Cafe & Bistro'
      ? 'Artisan Brews, Fresh Sourdough & Bowls.'
      : restaurantCategory === 'Fine Dining'
        ? 'Curated Tasting Courses & Warm Hospitality.'
        : dietaryModel === 'pure-sattvic'
          ? 'Sattvic Food. Pure Soul. Timeless Taste.'
          : 'Freshly Crafted Cuisine & Effortless Table Dining.';
  const displayTagline = tagline.trim() || defaultTagline;
  const displaySlug = slug.trim() || 'your-restaurant';

  const dietaryBadge = dietaryModel === 'pure-sattvic' 
    ? '100% Sattvic (No Onion, No Garlic)' 
    : dietaryModel === 'pure-veg'
    ? '100% Pure Vegetarian'
    : dietaryModel === 'vegan-friendly'
    ? 'Vegan-Friendly Kitchen'
    : 'Multi-Cuisine Specialties';

  const previewPreset =
    restaurantCategory === 'Cafe & Bistro'
      ? {
          searchPlaceholder: 'Search sourdough, flat white, bowls...',
          tabs: ['Brunch & Bowls', 'Cold Brews', 'Artisan Bakery'],
          item1: {
            title: 'Truffle Mushroom Sourdough',
            price: 320,
            desc: 'Wood-fired artisan sourdough with wild herbs & whipped butter.',
            image: BRAND_ASSETS.cafeBakeryShowcase,
          },
          item2: {
            title: 'Hazelnut Cold Brew Affogato',
            price: 240,
            desc: '18-hour slow-steeped Arabica brew with roasted hazelnut gelato.',
            image: BRAND_ASSETS.beverage,
          },
        }
      : restaurantCategory === 'Fine Dining'
        ? {
            searchPlaceholder: 'Search tasting plates, mains, pairings...',
            tabs: ['Tasting Plates', 'Signature Mains', 'Pairings'],
            item1: {
              title: 'Chef Seasonal Tasting Course',
              price: 540,
              desc: 'Plated micro-seasonal vegetables with saffron emulsion.',
              image: BRAND_ASSETS.fineDiningShowcase,
            },
            item2: {
              title: 'Smoked Truffle Risotto',
              price: 490,
              desc: 'Aged Arborio rice simmered with wild mushrooms and aged parmesan.',
              image: BRAND_ASSETS.craftGrillShowcase,
            },
          }
        : restaurantCategory === 'Thali Restaurant' || dietaryModel === 'pure-sattvic'
          ? {
              searchPlaceholder: 'Search appetizers, thali, curries...',
              tabs: ['Starters', 'Regional Thali', 'Beverages'],
              item1: {
                title: 'Chef Special Dahi Kebab',
                price: 290,
                desc: 'Crisp hung curd medallions infused with roasted cumin & mint.',
                image: BRAND_ASSETS.banarasiThali,
              },
              item2: {
                title: 'Heritage Royal Thali',
                price: 390,
                desc: 'Authentic 7-dish festive feast served with pure bilona ghee.',
                image: BRAND_ASSETS.thaliHero,
              },
            }
          : {
              searchPlaceholder: 'Search grills, curries, chef specials...',
              tabs: ['Starters', 'Main Courses', 'Beverages'],
              item1: {
                title: 'Charcoal Herb Skewers',
                price: 340,
                desc: 'Flame-seared marinated platters with house spice glaze.',
                image: BRAND_ASSETS.craftGrillShowcase,
              },
              item2: {
                title: 'House Signature Curry Bowl',
                price: 390,
                desc: 'Slow-simmered house masala served with warm artisan flatbreads.',
                image: BRAND_ASSETS.gujaratThali,
              },
            };

  return (
    <div className="sticky top-24 flex flex-col items-center">
      {/* Editorial Preview Caption */}
      <div className="mb-3 flex items-center gap-2 text-[11px] font-dm font-bold uppercase tracking-[0.18em] text-forest-dark">
        <Sparkles className="w-3.5 h-3.5 text-saffron-dark" />
        <span>Live Diner Phone Preview</span>
      </div>

      {/* Smartphone Frame */}
      <div className="w-[320px] h-[640px] bg-charcoal rounded-[44px] p-3 shadow-2xl border-4 border-charcoal/85 relative flex flex-col">
        {/* Dynamic Island */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-28 h-4 bg-charcoal rounded-full z-30 flex items-center justify-end px-3">
          <div className="w-2.5 h-2.5 rounded-full bg-forest-dark/40" />
        </div>

        {/* Screen Bezel */}
        <div className="w-full h-full bg-parchment-light rounded-[36px] overflow-hidden flex flex-col relative select-none text-charcoal">
          {/* Status Bar */}
          <div className="h-7 px-5 pt-1.5 flex items-center justify-between text-[10px] font-semibold text-charcoal/80 shrink-0 z-20">
            <span className="tabular-nums">9:41</span>
            <div className="flex items-center gap-1.5">
              <Wifi className="w-3 h-3" />
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Scrollable Screen Content */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden space-y-3 pb-8 text-left scrollbar-none">
            {/* Hero Cover Banner */}
            <div className="relative h-28 w-full overflow-hidden shrink-0">
              <img
                src={bannerUrl}
                alt="Banner"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = BRAND_ASSETS.entrance;
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

              {/* Table Context Label */}
              <div className="absolute top-2.5 left-3 px-2.5 py-0.5 bg-charcoal/80 backdrop-blur-xs rounded-md text-white text-[9px] font-dm font-semibold border border-white/15">
                Table 01 · Main Hall
              </div>

              {/* QR Indicator */}
              <div className="absolute top-2 right-3 w-6 h-6 rounded-full bg-white/95 text-forest flex items-center justify-center shadow-xs">
                <QrCode className="w-3.5 h-3.5" />
              </div>
            </div>

            {/* Profile & Name Card */}
            <div className="px-4 -mt-7 relative z-10 space-y-2">
              <div className="flex items-end justify-between gap-2">
                <div className="w-14 h-14 rounded-2xl bg-white border border-gold/40 p-0.5 shadow-sm overflow-hidden shrink-0">
                  <img
                    src={logoUrl}
                    alt="Logo"
                    className="w-full h-full object-cover rounded-xl"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/logo.png';
                    }}
                  />
                </div>

                <span className="text-[10px] font-dm font-bold uppercase tracking-wider text-saffron-dark">
                  {restaurantCategory}
                </span>
              </div>

              <div>
                <h3 className="font-yatra text-base text-forest-dark font-bold leading-tight line-clamp-1">
                  {displayName}
                </h3>
                <p className="text-[10px] font-dm text-charcoal/70 line-clamp-1 mt-0.5">
                  {displayTagline}
                </p>
              </div>

              {/* Dietary Summary Line */}
              <div className="flex items-center gap-1.5 text-[10px] font-dm font-semibold text-forest">
                <CheckCircle2 className="w-3 h-3 shrink-0" />
                <span>{dietaryBadge}</span>
              </div>

              {/* Cuisine Specialties */}
              {cuisineSpecialties.length > 0 && (
                <div className="text-[9px] font-dm text-charcoal/65 leading-relaxed">
                  {cuisineSpecialties.slice(0, 3).join(' · ')}
                  {cuisineSpecialties.length > 3 ? ` · +${cuisineSpecialties.length - 3} more` : ''}
                </div>
              )}
            </div>

            {/* Mock Search Bar */}
            <div className="px-4">
              <div className="h-8 bg-white border border-gold/30 rounded-xl px-2.5 flex items-center gap-1.5 text-[10px] font-dm text-charcoal/50">
                <Search className="w-3 h-3 text-charcoal/40" />
                <span>{previewPreset.searchPlaceholder}</span>
              </div>
            </div>

            {/* Mock Category Tabs */}
            <div className="px-4 flex gap-1.5 overflow-x-hidden text-[10px] font-dm font-bold">
              {previewPreset.tabs.map((tabLabel, idx) => (
                <span
                  key={tabLabel}
                  className={`px-2.5 py-1 rounded-lg whitespace-nowrap ${
                    idx === 0 ? 'bg-forest text-white' : 'bg-white border border-gold/30 text-charcoal/70'
                  }`}
                >
                  {tabLabel}
                </span>
              ))}
            </div>

            {/* Mock Menu Item Cards */}
            <div className="px-4 space-y-2">
              <div className="p-2.5 bg-white rounded-2xl border border-gold/25 flex gap-2.5">
                <img
                  src={previewPreset.item1.image}
                  alt={previewPreset.item1.title}
                  className="w-14 h-14 object-cover rounded-xl shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-dm font-bold text-charcoal truncate">
                      {previewPreset.item1.title}
                    </span>
                    <span className="text-[11px] font-dm font-bold text-forest-dark tabular-nums shrink-0">
                      {currencySymbol}{previewPreset.item1.price}
                    </span>
                  </div>
                  <p className="text-[9px] font-dm text-charcoal/60 line-clamp-1 mt-0.5">
                    {previewPreset.item1.desc}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[9px] font-dm text-forest font-semibold">
                      In Stock
                    </span>
                    <span className="px-2 py-0.5 bg-forest text-white rounded-md text-[9px] font-dm font-bold">
                      + Add
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-2.5 bg-white rounded-2xl border border-gold/25 flex gap-2.5">
                <img
                  src={previewPreset.item2.image}
                  alt={previewPreset.item2.title}
                  className="w-14 h-14 object-cover rounded-xl shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-dm font-bold text-charcoal truncate">
                      {previewPreset.item2.title}
                    </span>
                    <span className="text-[11px] font-dm font-bold text-forest-dark tabular-nums shrink-0">
                      {currencySymbol}{previewPreset.item2.price}
                    </span>
                  </div>
                  <p className="text-[9px] font-dm text-charcoal/60 line-clamp-1 mt-0.5">
                    {previewPreset.item2.desc}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[9px] font-dm text-saffron-dark font-semibold">
                      Signature · {tableCount} Tables Ready
                    </span>
                    <span className="px-2 py-0.5 bg-forest text-white rounded-md text-[9px] font-dm font-bold">
                      + Add
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 text-center pt-1">
              <span className="text-[8px] font-dm text-charcoal/50">
                Powered by Food Bite Digital Menu SaaS
              </span>
            </div>
          </div>

          {/* Bottom Navigation Mock Bar */}
          <div className="h-10 bg-white border-t border-gold/25 px-6 flex items-center justify-between text-charcoal/60 shrink-0 z-20">
            <div className="flex flex-col items-center">
              <Utensils className="w-3.5 h-3.5 text-forest" />
              <span className="text-[8px] font-dm font-bold text-forest">Menu</span>
            </div>
            <div className="flex flex-col items-center">
              <Clock className="w-3.5 h-3.5 text-charcoal/40" />
              <span className="text-[8px] font-dm text-charcoal/50">Orders</span>
            </div>
            <div className="flex flex-col items-center">
              <MapPin className="w-3.5 h-3.5 text-charcoal/40" />
              <span className="text-[8px] font-dm text-charcoal/50">Call Captain</span>
            </div>
          </div>

          {/* Home Indicator Bar */}
          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-24 h-1 bg-charcoal/25 rounded-full z-30" />
        </div>
      </div>

      <div className="mt-3 text-[11px] font-dm text-charcoal/65 text-center">
        URL: <span className="text-forest font-semibold">/welcome?tenant={displaySlug}&table=01</span>
      </div>
    </div>
  );
};
