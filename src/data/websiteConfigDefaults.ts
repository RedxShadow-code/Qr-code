import { BRAND_ASSETS } from '../utils/brandAssets';
import {
  TenantFeatureEntitlements,
  defaultFeatureEntitlements,
} from '../types/entitlements';
export type { TenantFeatureEntitlements };
export { defaultFeatureEntitlements };

export type DietaryModelType = 
  | 'pure-veg'
  | 'pure-sattvic'
  | 'non-veg'
  | 'veg-nonveg'
  | 'vegan'
  | 'vegan-friendly'
  | 'multi-cuisine'
  | 'jain-friendly'
  | 'halal'
  | 'custom';

export type RestaurantCategoryType = 
  | 'Fine Dining'
  | 'Casual Dining'
  | 'Cloud Kitchen'
  | 'QSR / Fast Casual'
  | 'Cafe & Bistro'
  | 'Bar & Grill'
  | 'Sweet & Snack Corner'
  | 'Corporate Catering';

export interface ReassuranceBadgeItem {
  icon: string;
  title: string;
  subtitle: string;
}

export interface GatewayCardOption {
  id: string;
  title: string;
  hindiTitle: string;
  badge: string;
  subtitle: string;
  description: string;
  highlights: string[];
  image: string;
  path: string;
  btnText: string;
  isPopular?: boolean;
  enabled: boolean;
  accentColor?: string;
  themeBorder?: string;
  themeBg?: string;
}

export interface WelcomeQuickCardItem {
  id: string;
  title: string;
  subtitle: string;
  path: string;
  enabled: boolean;
  iconName?: 'Utensils' | 'Package' | 'Compass' | 'Calendar' | 'Sparkles' | string;
}

export interface WelcomeSectionConfig {
  headline?: string;
  tagline?: string;
  primaryCtaText?: string;
  primaryCtaLink?: string;
  showPrimaryCta?: boolean;
  secondaryCtaText?: string;
  secondaryCtaLink?: string;
  showSecondaryCta?: boolean;
  showTablePrompt?: boolean;
  tablePromptText?: string;
  quickCards?: WelcomeQuickCardItem[];
  customBadges?: string[];
  footerCopyrightNotice?: string;
  showHeritageLink?: boolean;
  showContactLink?: boolean;
  showLegalLink?: boolean;
  enableTableQrScanner?: boolean;
}

export interface WebsiteConfig {
  restaurantName: string;
  restaurantTagline: string;
  welcomeConfig?: WelcomeSectionConfig;
  enableTableQrScanner?: boolean;
  gatewayTitle: string;
  gatewaySubtitle: string;
  gatewayCards: GatewayCardOption[];

  // SAAS MULTI-TENANT & CUISINE CUSTOMIZATION
  dietaryModel: DietaryModelType;
  dietaryBadgeLabel: string;
  dietaryTagline: string;
  cuisineTypes: string[];
  restaurantType: RestaurantCategoryType;
  currencySymbol: string;
  currencyCode: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentGoldColor?: string;
  restaurantLogo?: string;
  fssaiNumber?: string;
  branchName?: string;
  taxNote?: string;
  reassuranceBadges: ReassuranceBadgeItem[];

  heroBadge: string;
  heroTagline: string;
  heroTitle: string;
  heroSubtitle: string;
  heroDescription: string;
  heroImages: string[];
  founderTitle: string;
  founderName: string;
  founderQuote: string;
  founderImage: string;
  announcementText: string;
  announcementActive: boolean;
  restaurantAddress: string;
  operatingHours: string;

  // SECTION 4: AYURVEDIC ENERGY HARMONIZER
  showAyurvedicRecommender: boolean;
  ayurvedicSectionTitle: string;
  ayurvedicSectionSubtitle: string;
  ayurvedicBadgeText: string;
  ayurvedicDescription: string;
  ayurvedicFontFamily?: string;
  ayurvedicHeadingColor?: string;
  ayurvedicTextColor?: string;
  ayurvedicAccentColor?: string;
  ayurvedicThemeBg?: 'parchment' | 'white' | 'sage' | 'amber' | 'sand' | 'forest-dark' | 'maroon-royal' | 'midnight-slate' | 'amber-glow' | 'white-clean';
  ayurvedicCustomBgColor?: string;
  
  // INTERACTIVE SACRED BANNER: PILLARS OF AYURVEDA / CULINARY WISDOM
  showAyurvedaWisdomBanner: boolean;
  wisdomBannerFontFamily?: string;
  wisdomBannerHeadingColor?: string;
  wisdomBannerTextColor?: string;
  wisdomBannerAccentColor?: string;
  wisdomBannerThemeBg?: 'charcoal' | 'forest' | 'maroon' | 'parchment' | 'forest-dark' | 'maroon-royal' | 'saffron-glow';
  wisdomBannerCustomBgColor?: string;
  wisdomBannerTagline?: string;
  wisdomBannerTitle?: string;
  wisdomBannerDescription?: string;
  wisdomPillar1Title?: string;
  wisdomPillar1Desc?: string;
  wisdomPillar2Title?: string;
  wisdomPillar2Desc?: string;
  wisdomPillar3Title?: string;
  wisdomPillar3Desc?: string;

  // SECTION 5: OFFICE BOX SERVICE TEASER
  showOfficeBoxTeaser: boolean;
  officeBoxTeaserBadge: string;
  officeBoxTeaserTitle: string;
  officeBoxTeaserDescription: string;
  officeBoxTeaserFeature1Title: string;
  officeBoxTeaserFeature1Desc: string;
  officeBoxTeaserFeature2Title: string;
  officeBoxTeaserFeature2Desc: string;
  officeBoxTeaserFeature3Title: string;
  officeBoxTeaserFeature3Desc: string;
  officeBoxTeaserCtaText: string;
  officeBoxTeaserImage: string;

  // PAYMENT & DIGITAL CHECKOUT INTEGRATIONS
  upiId?: string;
  enableUpiPayment?: boolean;

  // VISUAL MODULE & USER-FACING FEATURE SWITCHES (ON / OFF)
  showGatewaySearch?: boolean;
  showReassuranceBadges?: boolean;
  showFeaturedSpecialties?: boolean;
  showGatewayViewSwitcher?: boolean;
  showTableScanBanner?: boolean;
  showDietaryFilterToggles?: boolean;
  showOrderTracker?: boolean;
  showQRScanner?: boolean;
  showCartButton?: boolean;
  showLanguageToggle?: boolean;
  qrScannerButtonText?: string;
  qrScannerButtonBg?: string;
  qrScannerButtonTextColor?: string;
}

// Canonical TenantFeatureEntitlements & defaultFeatureEntitlements are imported and re-exported from ../types/entitlements.ts

export interface CustomBoxItem {
  id: string;
  name: string;
  category: 'grain' | 'dal' | 'curry' | 'side' | 'sweet';
  desc: string;
  color: string;
  image: string;
  price?: number;
}

export interface CustomBoxConfig {
  minDishes: number;
  items: CustomBoxItem[];
}

export const defaultCustomBoxConfig: CustomBoxConfig = {
  minDishes: 3,
  items: [
    // Grains
    { id: 'pulav', name: 'Saffron Jeera Pulav', category: 'grain', desc: 'Aromatic long-grain Basmati rice infused with Kashmiri saffron threads and toasted cumin.', color: '#FCD34D', image: BRAND_ASSETS.thaliHero },
    { id: 'khichdi', name: 'Shahi Moong Khichdi', category: 'grain', desc: 'Comforting, easily digestible rice & whole yellow moong lentils finished with premium cow ghee.', color: '#FBBF24', image: BRAND_ASSETS.thaliHero },
    { id: 'rotis', name: 'Tawa Ghee Phulka (3 pcs)', category: 'grain', desc: 'Soft puffed whole-wheat hand-rolled flatbreads brushed with fresh white cow ghee.', color: '#F59E0B', image: BRAND_ASSETS.thaliHero },
    { id: 'parotta', name: 'Whole-Wheat Laccha Paratha', category: 'grain', desc: 'Flaky, multi-layered golden wheat bread cooked on an iron griddle with light ghee.', color: '#D97706', image: BRAND_ASSETS.thaliHero },
    
    // Dals
    { id: 'dal_harivansh', name: 'Dal Sri Harivansh', category: 'dal', desc: 'Our signature whole black urad dal, slow-simmered over gentle fire for 12 hours with butter & mild spices.', color: '#F97316', image: BRAND_ASSETS.thaliHero },
    { id: 'dal_panchmel', name: 'Dal Panchmel', category: 'dal', desc: 'Traditional five-lentil combination tempered with rock salt, asafoetida (hing), cumin, and dried red chillies.', color: '#EA580C', image: BRAND_ASSETS.thaliHero },
    { id: 'chole', name: 'Sattvic Pindi Chole', category: 'dal', desc: 'Soft kabuli chickpeas slow-cooked in a dark spicy infusion of dry amla, cloves, and hand-pounded spices.', color: '#C2410C', image: BRAND_ASSETS.thaliHero },

    // Curries
    { id: 'paneer_makhan', name: 'Paneer Makhanwala', category: 'curry', desc: 'Cottage cheese triangles simmered in a creamy, buttery vine-ripened tomato gravy without onion & garlic.', color: '#EF4444', image: BRAND_ASSETS.thaliHero },
    { id: 'aloo_gobhi', name: 'Govinda Aloo Gobhi', category: 'curry', desc: 'Crisp hand-cut cauliflower florets and gold potatoes tossed with ginger juliennes, green chillies, and coriander.', color: '#F87171', image: BRAND_ASSETS.thaliHero },
    { id: 'lauki_kofta', name: 'Shahi Lauki Kofta', category: 'curry', desc: 'Light bottle gourd grated dumplings in a velvety almond-cashew korma gravy, perfectly Sattvic.', color: '#FCA5A5', image: BRAND_ASSETS.thaliHero },
    { id: 'methi_chaman', name: 'Sattvic Methi Chaman', category: 'curry', desc: 'Mild cottage cheese cubes tossed with fragrant garden-fresh fenugreek leaves and Kashmiri spices.', color: '#DC2626', image: BRAND_ASSETS.thaliHero },

    // Sides
    { id: 'raita', name: 'Anar Cucumber Raita', category: 'side', desc: 'Creamy, thick whisked yogurt cooling spiced with cumin, black salt, fresh cucumber, and sweet pomegranate.', color: '#10B981', image: BRAND_ASSETS.kitchen },
    { id: 'kachumber', name: 'Kachumber Salad', category: 'side', desc: 'Zesty salad of diced organic cucumber, carrots, raw mango, and fresh mint with lemon dressing.', color: '#34D399', image: BRAND_ASSETS.kitchen },
    { id: 'chutney', name: 'Tamarind Dates Chutney', category: 'side', desc: 'Tangy, digestive sweet nectar spiced with ginger powder (sonth) and toasted fennel.', color: '#059669', image: BRAND_ASSETS.beverage },

    // Sweets
    { id: 'kheer', name: 'Kesar Dry-Fruit Kheer', category: 'sweet', desc: 'Thickened fragrant milk pudding with Basmati grains, saffron threads, cardamoms, and slivered pistachios.', color: '#A78BFA', image: BRAND_ASSETS.beverage },
    { id: 'halwa', name: 'Moong Dal Halwa', category: 'sweet', desc: 'Rich, aromatic split green gram paste roasted patiently with loads of pure desi cow ghee and dry fruits.', color: '#8B5CF6', image: BRAND_ASSETS.beverage },
    { id: 'laddoo', name: 'Nariyal Gur Laddoo', category: 'sweet', desc: 'Hand-rolled tender organic grated coconut sweets sweetened with unrefined palm jaggery and green cardamom.', color: '#7C3AED', image: BRAND_ASSETS.beverage }
  ]
};

export const TENANT_CUSTOM_BOX_PRESETS: Record<string, CustomBoxConfig> = {
  'sri-harivansh': defaultCustomBoxConfig,
  'royal-biryani': {
    minDishes: 3,
    items: [
      // Base / Bread / Rice
      { id: 'rb-box-saffron-rice', name: 'Zafrani Dum Basmati Rice', category: 'grain', desc: 'Aged long-grain basmati slow-steamed with saffron milk, whole green cardamom, and caramelized onions.', color: '#D97706', image: BRAND_ASSETS.biryaniFeast, price: 110 },
      { id: 'rb-box-garlic-naan', name: 'Crispy Butter Garlic Naan', category: 'grain', desc: 'Clay-tandoor baked naan brushed with roasted minced garlic and cultured butter.', color: '#B45309', image: BRAND_ASSETS.craftGrillShowcase, price: 65 },
      { id: 'rb-box-khamiri-roti', name: 'Lucknowi Khamiri Roti', category: 'grain', desc: 'Soft fermented sourdough flatbread crafted traditionally for slow-braised Awadhi gravies.', color: '#92400E', image: BRAND_ASSETS.craftGrillShowcase, price: 60 },
      // Lentil / Starter Curry
      { id: 'rb-box-dal-makhani', name: '24-Hour Dal Makhani Bukhara', category: 'dal', desc: 'Whole black urad lentils simmered overnight over charcoal embers with white butter and kasuri methi.', color: '#C2410C', image: BRAND_ASSETS.biryaniFeast, price: 115 },
      { id: 'rb-box-mirchi-salan', name: 'Hyderabadi Mirchi Ka Salan', category: 'dal', desc: 'Silky peanut, sesame, and tamarind gravy simmered with heirloom green chillies.', color: '#EA580C', image: BRAND_ASSETS.biryaniFeast, price: 85 },
      // Signature Mains
      { id: 'rb-box-butter-chicken', name: 'Purani Dilli Butter Chicken (Halal)', category: 'curry', desc: 'Charcoal-roasted chicken tikka simmered in rich tomato, cashew, and fresh cream gravy.', color: '#9A2A2A', image: BRAND_ASSETS.biryaniFeast, price: 145 },
      { id: 'rb-box-nalli-nihari', name: 'Shahi Nalli Nihari Korma (Halal)', category: 'curry', desc: 'Overnight braised lamb shanks in aromatic marrow reduction scented with rose water.', color: '#7F1D1D', image: BRAND_ASSETS.biryaniFeast, price: 165 },
      { id: 'rb-box-paneer-tikka', name: 'Angaara Paneer Tikka Masala (Veg)', category: 'curry', desc: 'Clay-oven charred cottage cheese cubes folded into spiced makhani masala.', color: '#B91C1C', image: BRAND_ASSETS.craftGrillShowcase, price: 125 },
      // Sides & Accompaniments
      { id: 'rb-box-burani-raita', name: 'Roasted Garlic Burani Raita', category: 'side', desc: 'Chilled whipped curd tempered with roasted garlic slivers and toasted cumin.', color: '#059669', image: BRAND_ASSETS.craftGrillShowcase, price: 50 },
      { id: 'rb-box-laccha-salad', name: 'Sumac & Mint Laccha Salad', category: 'side', desc: 'Crisp shaved rings tossed with Himalayan pink salt, lemon juice, and fresh pudina.', color: '#10B981', image: BRAND_ASSETS.craftGrillShowcase, price: 45 },
      // Royal Desserts
      { id: 'rb-box-shahi-tukda', name: 'Zafrani Shahi Tukda', category: 'sweet', desc: 'Ghee-toasted brioche steeped in saffron syrup and finished with slow-reduced rabdi.', color: '#8B5CF6', image: BRAND_ASSETS.beverage, price: 95 },
      { id: 'rb-box-kesar-phirni', name: 'Earthen-Pot Kesariya Phirni', category: 'sweet', desc: 'Chilled ground-rice milk custard infused with Kashmiri saffron and pistachios.', color: '#7C3AED', image: BRAND_ASSETS.beverage, price: 85 }
    ]
  },
  'trattoria-bella': {
    minDishes: 3,
    items: [
      // Base / Artisan Bread & Risotto
      { id: 'tb-box-herb-risotto', name: 'Parmesan & Herb Arborio Risotto', category: 'grain', desc: 'Slow-stirred Italian Carnaroli rice finished with 24-month aged Parmigiano and parsley oil.', color: '#D97706', image: BRAND_ASSETS.fineDiningShowcase, price: 135 },
      { id: 'tb-box-rosemary-focaccia', name: 'Sea-Salt Rosemary Focaccia', category: 'grain', desc: '48-hour cold-fermented sourdough focaccia drizzled with Sicilian extra virgin olive oil.', color: '#B45309', image: BRAND_ASSETS.italianPizzaPasta, price: 85 },
      { id: 'tb-box-garlic-ciabatta', name: 'Roasted Garlic Herb Ciabatta', category: 'grain', desc: 'Crisp crust artisan loaf brushed with confit garlic butter and oregano.', color: '#92400E', image: BRAND_ASSETS.cafeBakeryShowcase, price: 75 },
      // Velouté / Soup & Sauce
      { id: 'tb-box-mushroom-veloute', name: 'Wild Porcini & Truffle Velouté', category: 'dal', desc: 'Silky roasted mushroom potage finished with white truffle aroma and thyme croutons.', color: '#C2410C', image: BRAND_ASSETS.fineDiningShowcase, price: 110 },
      { id: 'tb-box-san-marzano-bisque', name: 'Roasted San Marzano Basil Bisque', category: 'dal', desc: 'Slow-roasted Italian plum tomato soup blended with sweet garden basil.', color: '#DC2626', image: BRAND_ASSETS.italianPizzaPasta, price: 95 },
      // Woodfired Mains
      { id: 'tb-box-margherita-slice', name: 'Pizza Margherita D.O.P. Box Cut', category: 'curry', desc: 'Woodfired Neapolitan sourdough baked with San Marzano sauce, fior di latte, and fresh basil.', color: '#C2410C', image: BRAND_ASSETS.italianPizzaPasta, price: 140 },
      { id: 'tb-box-chicken-pesto', name: 'Chargrilled Chicken Pesto Penne', category: 'curry', desc: 'Bronze-die penne tossed in basil pesto with flame-grilled herb chicken breast.', color: '#9A3412', image: BRAND_ASSETS.italianPizzaPasta, price: 155 },
      { id: 'tb-box-truffle-fettuccine', name: 'Truffle Butter Fettuccine (Veg)', category: 'curry', desc: 'Fresh ribbon pasta emulsified with butter, black summer truffle, and aged parmesan.', color: '#B45309', image: BRAND_ASSETS.fineDiningShowcase, price: 145 },
      // Crisp Sides
      { id: 'tb-box-caprese-salad', name: 'Heirloom Caprese & Burrata Salad', category: 'side', desc: 'Vine-ripened tomatoes, creamy burrata, basil pesto, and aged Modena balsamic glaze.', color: '#10B981', image: BRAND_ASSETS.fineDiningShowcase, price: 110 },
      { id: 'tb-box-olive-bruschetta', name: 'Tuscan Olive & Tomato Bruschetta', category: 'side', desc: 'Charred sourdough crostini topped with marinated olives, cherry tomatoes, and basil.', color: '#059669', image: BRAND_ASSETS.italianPizzaPasta, price: 95 },
      // Italian Dolci
      { id: 'tb-box-tiramisu', name: 'Espresso Mascarpone Tiramisu', category: 'sweet', desc: 'Single-origin espresso ladyfingers layered with whipped mascarpone and Valrhona cocoa.', color: '#78350F', image: BRAND_ASSETS.cafeBakeryShowcase, price: 120 },
      { id: 'tb-box-panna-cotta', name: 'Madagascar Vanilla Panna Cotta', category: 'sweet', desc: 'Silky chilled Italian cream pudding served with warm wild berry compote.', color: '#8B5CF6', image: BRAND_ASSETS.cafeBakeryShowcase, price: 110 }
    ]
  }
};

export function getTenantDefaultCustomBoxConfig(tenantIdOrSlug?: string | null): CustomBoxConfig {
  const key = (tenantIdOrSlug || 'sri-harivansh').trim().toLowerCase();
  return TENANT_CUSTOM_BOX_PRESETS[key] || defaultCustomBoxConfig;
}

export interface PhotoLibraryItem {
  id: string;
  url: string;
  title: string;
  category: string;
}

export const defaultPhotoLibrary: PhotoLibraryItem[] = [
  { id: 'lib-1', url: BRAND_ASSETS.thaliHero, title: 'Grand Sattvic Thali Feast', category: 'Hero & Food' },
  { id: 'lib-2', url: BRAND_ASSETS.entrance, title: 'Royal Temple Entrance', category: 'Ambiance' },
  { id: 'lib-3', url: BRAND_ASSETS.kitchen, title: 'Consecrated Temple Kitchen', category: 'Kitchen' },
  { id: 'lib-4', url: BRAND_ASSETS.beverage, title: 'Saffron Badam Thandai', category: 'Beverage' },
  { id: 'lib-5', url: BRAND_ASSETS.founder, title: 'Acharya Sri Harivansh Das ji', category: 'Spiritual' },
];

export const defaultGatewayCards: GatewayCardOption[] = [
  {
    id: 'home',
    title: 'Home & Heritage',
    hindiTitle: 'मुख्य पृष्ठ एवं दर्शन',
    badge: 'Heritage & Story',
    subtitle: 'Vedic Philosophy & Sacred Kitchen',
    description: 'Discover our sacred 3-hour prana cooking window, 100% pure Bilona A2 cow ghee tradition, and temple culinary roots.',
    highlights: ['Temple Heritage', 'Vedic Prana Principles', 'Pure A2 Cow Ghee'],
    image: BRAND_ASSETS.entrance,
    path: '/home',
    btnText: 'Enter Home & Story',
    enabled: true,
    accentColor: 'from-amber-700/80 to-amber-900/90',
    themeBorder: 'border-gold/40 hover:border-saffron',
    themeBg: 'hover:bg-saffron-light/20'
  },
  {
    id: 'menu',
    title: 'Our Menu',
    hindiTitle: 'हमारा मेनू',
    badge: 'Interactive Digital Menu',
    isPopular: true,
    subtitle: '15+ State Regional Delicacies',
    description: 'Explore our multi-level hierarchical menu with categories, subcategories, ingredient transparency, and real-time item availability.',
    highlights: ['Category & Subcategory Tree', 'Live In-Stock Status', 'Dietary Filters & Add-ons'],
    image: BRAND_ASSETS.thaliHero,
    path: '/menu',
    btnText: 'Browse Digital Menu',
    enabled: true,
    accentColor: 'from-emerald-800/80 to-emerald-950/90',
    themeBorder: 'border-forest/50 hover:border-forest',
    themeBg: 'hover:bg-forest-light/30'
  },
  {
    id: 'office-box',
    title: 'Office Box Service',
    hindiTitle: 'ऑफिस बॉक्स सेवा',
    badge: 'Corporate & Individual',
    subtitle: 'Curate Custom Daily Sattvic Thalis',
    description: 'Configure daily corporate executive meal boxes, choose grain, dal, curry, and sweets for office & IT corridor delivery.',
    highlights: ['Interactive Box Builder', 'Group & Bulk Orders', 'On-Time Office Delivery'],
    image: BRAND_ASSETS.kitchen,
    path: '/office-box',
    btnText: 'Configure Office Box',
    enabled: true,
    accentColor: 'from-orange-800/80 to-amber-950/90',
    themeBorder: 'border-gold/50 hover:border-gold',
    themeBg: 'hover:bg-gold-light/40'
  },
  {
    id: 'reserve',
    title: 'Reserve a Table',
    hindiTitle: 'टेबल आरक्षण',
    badge: 'Dine-In Seating',
    subtitle: 'Sacred Dining & Royal Courtyard',
    description: 'Book your dining table or private family courtyard in advance with custom seating preferences and occasion notes.',
    highlights: ['Instant Confirmation', 'Private Courtyard Choice', 'Jain/Sattvic Seating'],
    image: BRAND_ASSETS.founder,
    path: '/reserve',
    btnText: 'Book a Table',
    enabled: true,
    accentColor: 'from-stone-900/80 to-amber-950/90',
    themeBorder: 'border-amber-700/40 hover:border-amber-700',
    themeBg: 'hover:bg-amber-50/50'
  }
];

export const defaultReassuranceBadges: ReassuranceBadgeItem[] = [
  { icon: '🌿', title: '100% Ahimsa Veg', subtitle: 'Strict zero meat/eggs' },
  { icon: '🧄🚫', title: 'Zero Onion & Garlic', subtitle: '100% Sattvic Prana' },
  { icon: '🧈', title: 'Pure Desi Cow Ghee', subtitle: 'Bilona churned A2' },
  { icon: '⏳', title: '3-Hour Prana Window', subtitle: 'Cooked fresh daily' },
];

export interface SaaSTemplatePreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  icon: string;
  config: Partial<WebsiteConfig>;
}

export const SAAS_TEMPLATE_PRESETS: SaaSTemplatePreset[] = [
  {
    id: 'sattvic-veg',
    name: 'Sri Harivansh Kitchens',
    badge: '100% Pure Vegetarian · Sattvic',
    description: 'Ancient Ayurvedic temple tradition with pure cow ghee, no onion, no garlic, and sattvic prana.',
    icon: '🌿',
    config: {
      restaurantName: 'Sri Harivansh Kitchens',
      restaurantTagline: 'Sattvic Food. Pure Soul.',
      dietaryModel: 'pure-veg',
      dietaryBadgeLabel: '100% Pure Vegetarian · No Onion No Garlic',
      dietaryTagline: 'Consecrated Temple Kitchen & Vedic Prana',
      cuisineTypes: ['Sattvic Indian', 'Rajasthani Thali', 'Vedic Ayurvedic', 'Gujarati Heritage', 'North Indian'],
      restaurantType: 'Fine Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      gatewayTitle: 'Welcome to Sri Harivansh Kitchens',
      gatewaySubtitle: '"Select an experience below to begin your Sattvic culinary journey. You can seamlessly explore all options anytime."',
      heroBadge: '100% Pure Vegetarian · No Eggs · Consecrated Sattvic Kitchen',
      heroTagline: 'Pure Vedic Heritage & Tradition',
      heroTitle: 'Sattvic Food. Pure Soul.',
      heroSubtitle: '"Every preparation originates from its indigenous Indian state — hand-crafted exactly as prescribed, preserved in modern elegance."',
      heroDescription: 'Prepared daily under pristine guidelines. Absolutely zero onion, garlic, or leeks. We stand strictly against chemical food colors, artificial MSG, and freezer storage.',
      reassuranceBadges: [
        { icon: '🌿', title: '100% Ahimsa Veg', subtitle: 'Strict zero meat/eggs' },
        { icon: '🧄🚫', title: 'Zero Onion & Garlic', subtitle: '100% Sattvic Prana' },
        { icon: '🧈', title: 'Pure Desi Cow Ghee', subtitle: 'Bilona churned A2' },
        { icon: '⏳', title: '3-Hour Prana Window', subtitle: 'Cooked fresh daily' }
      ]
    }
  },
  {
    id: 'mughlai-nonveg',
    name: 'The Royal Biryani & Kebab Darbar',
    badge: 'Authentic Mughlai & Non-Veg Grill',
    description: 'Slow-cooked clay pot dum biryanis, succulent charcoal tandoor kebabs, and rich Awadhi gravies.',
    icon: '🍗',
    config: {
      restaurantName: 'The Royal Biryani & Kebab Darbar',
      restaurantTagline: 'Authentic Charcoal Tandoor & Royal Dum Biryanis',
      dietaryModel: 'non-veg',
      dietaryBadgeLabel: 'Authentic Non-Veg & Mughlai Tandoor',
      dietaryTagline: '100% Certified Fresh Halal Meat · Hand-Pounded Spices',
      cuisineTypes: ['Mughlai & Awadhi', 'Dum Biryani', 'Charcoal Kebabs', 'Tandoor Breads', 'North Indian'],
      restaurantType: 'Casual Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      gatewayTitle: 'Welcome to The Royal Biryani & Kebab Darbar',
      gatewaySubtitle: '"Indulge in royal Awadhi feasts, slow-fired clay pot biryanis, and melt-in-mouth charcoal grills."',
      heroBadge: '100% Halal Certified Meat · Master Clay Tandoor',
      heroTagline: 'Royal Awadhi & Nizami Heritage',
      heroTitle: 'Slow Cooked. Royal Flavors.',
      heroSubtitle: '"Master ustads crafting aromatic dum biryanis and fire-roasted kebabs over fragrant charcoal embers."',
      heroDescription: 'Prepared using century-old dum pukht recipes, aged long-grain basmati rice, tender farm meats, and saffron-infused stock.',
      reassuranceBadges: [
        { icon: '🍗', title: '100% Halal Meat', subtitle: 'Tender, certified fresh cuts' },
        { icon: '👨‍🍳', title: 'Master Wood Tandoor', subtitle: 'Charcoal smoked daily' },
        { icon: '🌿', title: 'Dedicated Veg Station', subtitle: '100% separate cooking area' },
        { icon: '⚡', title: 'Slow-Fire Dum', subtitle: 'Aged basmati & saffron' }
      ]
    }
  },
  {
    id: 'plant-vegan',
    name: 'Nirvana Artisan & Plant-Based Cafe',
    badge: '100% Vegan & Dairy-Free',
    description: 'Cruelty-free conscious cuisine, artisanal roasted espresso, smoothie bowls, and gluten-free deli.',
    icon: '🌱',
    config: {
      restaurantName: 'Nirvana Artisan & Plant-Based Cafe',
      restaurantTagline: 'Conscious Plant-Based Dining & Specialty Espresso',
      dietaryModel: 'vegan',
      dietaryBadgeLabel: '100% Vegan & Dairy-Free Certified',
      dietaryTagline: 'Ethical, Cruelty-Free & Organic Farm-To-Table',
      cuisineTypes: ['100% Plant-Based', 'Artisan Coffee', 'Gluten-Free Bowls', 'Organic Smoothies', 'Continental Bistro'],
      restaurantType: 'Cafe & Bistro',
      currencySymbol: '₹',
      currencyCode: 'INR',
      gatewayTitle: 'Welcome to Nirvana Plant-Based Cafe',
      gatewaySubtitle: '"Nourish body and soul with handcrafted superfood bowls, cold-pressed elixirs, and artisan espresso."',
      heroBadge: '100% Plant Based · Zero Dairy · Cruelty-Free',
      heroTagline: 'Mindful Living & Clean Nutrition',
      heroTitle: 'Pure Plants. Vibrant Life.',
      heroSubtitle: '"Locally sourced organic produce, house-made nut milks, and nourishing whole foods made with love."',
      heroDescription: 'Delicious wholesome meals designed to energize you. 100% free of animal products, refined sugars, and synthetic preservatives.',
      reassuranceBadges: [
        { icon: '🌱', title: '100% Plant Based', subtitle: 'Zero dairy, eggs or meat' },
        { icon: '☕', title: 'Single-Origin Roasts', subtitle: 'Specialty fairtrade coffee' },
        { icon: '🌾', title: 'Gluten-Free Options', subtitle: 'Certified allergen safe' },
        { icon: '♻️', title: 'Eco Packaging', subtitle: '100% biodegradable boxes' }
      ]
    }
  },
  {
    id: 'multi-coastal',
    name: 'The Coastal Bay Seafood & Grill',
    badge: 'Fresh Seafood & Multi-Cuisine',
    description: 'Catch of the day seafood, spiced coconut gravies, sizzling tandoori grills, and vibrant vegetarian platters.',
    icon: '🦐',
    config: {
      restaurantName: 'The Coastal Bay Seafood & Grill',
      restaurantTagline: 'Ocean Fresh Flavors & Coastal Multi-Cuisine',
      dietaryModel: 'veg-nonveg',
      dietaryBadgeLabel: 'Fresh Seafood & Multi-Cuisine',
      dietaryTagline: 'Fresh Catch from Local Harbours · Dual Kitchen Facility',
      cuisineTypes: ['Fresh Catch Seafood', 'Coastal Mangalorean', 'Goan Curries', 'Tandoor Grill', 'Multi-Cuisine'],
      restaurantType: 'Fine Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      gatewayTitle: 'Welcome to The Coastal Bay Seafood & Grill',
      gatewaySubtitle: '"Feast on the freshest catch of the day, coastal coconut curries, charcoal grills, and regional vegetarian dishes."',
      heroBadge: 'Daily Catch · Clay Tandoor · Multi-Cuisine',
      heroTagline: 'Flavors of the Indian Coastline',
      heroTitle: 'Ocean Fresh. Coastal Soul.',
      heroSubtitle: '"From Mangalorean ghee roasts to Goan fish curries and sizzling tandoori platters, cooked to perfection."',
      heroDescription: 'Sourced directly from certified ethical fisherman every morning and prepared with stone-ground coastal spices and fresh coconut.',
      reassuranceBadges: [
        { icon: '🦐', title: 'Daily Ocean Catch', subtitle: 'Sourced fresh every morning' },
        { icon: '🔥', title: 'Clay Oven Tandoor', subtitle: 'Charcoal grilled seafood & meats' },
        { icon: '🥥', title: 'Fresh Coconut Milk', subtitle: 'Extracted fresh daily' },
        { icon: '🌿', title: 'Dual Kitchen Setup', subtitle: 'Separate veg preparation' }
      ]
    }
  },
  {
    id: 'italian-bistro',
    name: 'Trattoria Bella Napoli',
    badge: 'Woodfired Italian & Continental',
    description: '48-hour slow-fermented Neapolitan sourdough pizzas, fresh handmade pasta, and decadent Italian desserts.',
    icon: '🍕',
    config: {
      restaurantName: 'Trattoria Bella Napoli',
      restaurantTagline: 'Woodfired Sourdough Pizza & Handcrafted Pasta',
      dietaryModel: 'veg-nonveg',
      dietaryBadgeLabel: 'Authentic Italian & Mediterranean',
      dietaryTagline: '48-Hour Fermented Dough · San Marzano Tomatoes',
      cuisineTypes: ['Woodfired Neapolitan Pizza', 'Handmade Pasta', 'Italian Antipasti', 'Gelato & Desserts', 'Continental'],
      restaurantType: 'Casual Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      gatewayTitle: 'Welcome to Trattoria Bella Napoli',
      gatewaySubtitle: '"Delight in rustic Italian flavours, bubbling woodfired sourdough pizzas, fresh al dente pastas, and decadent desserts."',
      heroBadge: 'Volcanic Stone Oven · 48-Hour Fermented Dough',
      heroTagline: 'Authentic Italian Gastronomy',
      heroTitle: 'Handmade Pasta. Woodfired Pizza.',
      heroSubtitle: '"Every pizza baked at 450°C in our handcrafted volcanic stone oven with imported Italian ingredients."',
      heroDescription: 'Featuring San Marzano D.O.P. tomatoes, fresh Fior di Latte mozzarella, extra virgin olive oil, and artisan durum semolina pasta.',
      reassuranceBadges: [
        { icon: '🍕', title: 'Fermented Sourdough', subtitle: '48-hr slow cold fermentation' },
        { icon: '🧀', title: 'Fior di Latte Cheese', subtitle: 'Fresh artisan mozzarella' },
        { icon: '🍅', title: 'San Marzano Sauce', subtitle: 'D.O.P. Italian tomatoes' },
        { icon: '🌿', title: 'Fresh Garden Herbs', subtitle: 'Extra virgin olive oil' }
      ]
    }
  },
  {
    id: 'fast-casual',
    name: 'Chai & Chaat Desi Bistro',
    badge: 'Street Food & Fast Casual',
    description: 'Buzzing Indian street food, crispy samosas, loaded kathi rolls, and piping hot clay-cup kulhad chai.',
    icon: '☕',
    config: {
      restaurantName: 'Chai & Chaat Desi Bistro',
      restaurantTagline: 'Desi Street Food, Kathi Rolls & Kulhad Chai',
      dietaryModel: 'veg-nonveg',
      dietaryBadgeLabel: 'Street Food & Fast Casual',
      dietaryTagline: 'Hygiene Certified · Fresh Desi Street Eats',
      cuisineTypes: ['Street Food & Chaat', 'Kathi Rolls & Wraps', 'Specialty Kulhad Chai', 'Snacks & Quick Bites'],
      restaurantType: 'QSR / Fast Casual',
      currencySymbol: '₹',
      currencyCode: 'INR',
      gatewayTitle: 'Welcome to Chai & Chaat Desi Bistro',
      gatewaySubtitle: '"Savour buzzing street food favorites, steaming clay-cup kulhad chai, crispy samosas, and loaded kathi rolls."',
      heroBadge: 'Hygiene Certified · Authentic Street Flavors',
      heroTagline: 'Fast, Flavorful & Fresh',
      heroTitle: 'Crisp Chaats. Steaming Chai.',
      heroSubtitle: '"Reimagining India’s vibrant street food culture with clean mineral water and premium ingredients."',
      heroDescription: 'Cooked fresh on live counters with zero artificial flavors. Quick pickup, table service, and corporate box delivery.',
      reassuranceBadges: [
        { icon: '☕', title: 'Clay Kulhad Chai', subtitle: 'Cardamom & ginger brewed' },
        { icon: '💧', title: '100% Mineral Water', subtitle: 'Clean & safe street prep' },
        { icon: '🌯', title: 'Fresh Hand-Rolled', subtitle: 'Flaky parathas & crispy puris' },
        { icon: '⚡', title: '5-Minute Service', subtitle: 'Fast casual live kitchen' }
      ]
    }
  }
];

export const defaultWebsiteConfig: WebsiteConfig = {
  restaurantName: 'Food Bite',
  restaurantTagline: 'Smart QR Menus & Real-Time Kitchen Sync',
  welcomeConfig: {
    headline: 'Food Bite',
    tagline: 'Instant QR digital menu & table dining. Discover fresh culinary creations, explore authentic regional recipes, and order effortlessly from your phone.',
    primaryCtaText: 'Get Started',
    primaryCtaLink: '/menu',
    showPrimaryCta: true,
    secondaryCtaText: 'Book a Table',
    secondaryCtaLink: '/reserve',
    showSecondaryCta: true,
    showTablePrompt: true,
    tablePromptText: 'At a table? Tap to enter Table #',
    quickCards: [
      {
        id: 'welcome-card-menu',
        title: 'Digital Menu',
        subtitle: 'Explore categories & dietary items',
        path: '/menu',
        enabled: true,
        iconName: 'Utensils'
      },
      {
        id: 'welcome-card-boxes',
        title: 'Meal Boxes',
        subtitle: 'Corporate thalis & party catering',
        path: '/office-box',
        enabled: true,
        iconName: 'Package'
      },
      {
        id: 'welcome-card-heritage',
        title: 'Our Heritage',
        subtitle: 'Sacred recipes & Ahimsa kitchen',
        path: '/heritage',
        enabled: true,
        iconName: 'Compass'
      }
    ],
    customBadges: [
      'Cooked Fresh Daily',
      'Zero Wait QR Experience',
      'Authentic Vedic Traditions'
    ],
    footerCopyrightNotice: 'QR Digital Menu Platform',
    showHeritageLink: true,
    showContactLink: true,
    showLegalLink: true,
    enableTableQrScanner: true
  },
  enableTableQrScanner: true,
  gatewayTitle: 'Welcome to Food Bite',
  gatewaySubtitle: '"Select an experience below to begin your Sattvic culinary journey. You can seamlessly explore all options anytime."',
  gatewayCards: defaultGatewayCards,

  // SAAS MULTI-TENANT & CUISINE CUSTOMIZATION DEFAULTS
  dietaryModel: 'pure-veg',
  dietaryBadgeLabel: '100% Pure Vegetarian · No Onion No Garlic',
  dietaryTagline: 'Consecrated Temple Kitchen & Vedic Prana',
  cuisineTypes: ['Sattvic Indian', 'Rajasthani Thali', 'Vedic Ayurvedic', 'Gujarati Heritage', 'North Indian'],
  restaurantType: 'Fine Dining',
  currencySymbol: '₹',
  currencyCode: 'INR',
  fssaiNumber: '13624014000189',
  branchName: 'Jubilee Hills & Hitec City Hub',
  taxNote: 'Prices exclusive of 5% GST where applicable',
  reassuranceBadges: defaultReassuranceBadges,

  heroBadge: '100% Pure Vegetarian · No Eggs · Consecrated Sattvic Kitchen',
  heroTagline: 'Pure Vedic Heritage & Tradition',
  heroTitle: 'Sattvic Food. Pure Soul.',
  heroSubtitle: '"Every preparation originates from its indigenous Indian state — hand-crafted exactly as prescribed, preserved in modern elegance."',
  heroDescription: 'Prepared daily under pristine guidelines. Absolutely zero onion, garlic, or leeks. We stand strictly against chemical food colors, artificial MSG, and freezer storage.',
  heroImages: [
    BRAND_ASSETS.thaliHero,
    BRAND_ASSETS.entrance,
    BRAND_ASSETS.kitchen,
    BRAND_ASSETS.beverage
  ],
  founderTitle: 'Our Spiritual Founder & Vedic Roots',
  founderName: 'Acharya Sri Harivansh Das ji Maharaj',
  founderQuote: '"True nourishment happens when food is cooked with high spiritual vibration, pure cow ghee, and unwavering devotion. When prana enters the meal, it heals body, mind, and spirit simultaneously."',
  founderImage: BRAND_ASSETS.founder,
  announcementText: '✨ Special Sattvic Feast: Order 4 Thalis and receive complimentary Kesar Rabdi Malpua! Free delivery across Hyderabad IT Corridor.',
  announcementActive: true,
  restaurantAddress: 'Plot 42, Road No. 12, Jubilee Hills & Financial District, Hyderabad, TS',
  operatingHours: '11:00 AM – 10:30 PM (Daily Prasad & Dining)',

  // SECTION 4: AYURVEDIC ENERGY HARMONIZER DEFAULTS
  showAyurvedicRecommender: true,
  ayurvedicSectionTitle: 'Ayurvedic Energy Harmonizer',
  ayurvedicSectionSubtitle: 'Find Your Dosha & Energetic Balance',
  ayurvedicBadgeText: '✦ Charaka Samhita Precision ✦',
  ayurvedicDescription: 'According to the Charaka Samhita, we are all composed of three fundamental life forces. Explore your dominant energy type below and dine on targeted, consecrated dishes cooked to restore your inner balance.',
  ayurvedicFontFamily: 'font-yatra',
  ayurvedicHeadingColor: '#2C1810',
  ayurvedicTextColor: '#6B5E55',
  ayurvedicAccentColor: '#C8650A',
  ayurvedicThemeBg: 'parchment',

  // INTERACTIVE SACRED BANNER DEFAULTS
  showAyurvedaWisdomBanner: true,
  wisdomBannerFontFamily: 'font-yatra',
  wisdomBannerHeadingColor: '#FDFBF7',
  wisdomBannerTextColor: '#EFE9DD',
  wisdomBannerAccentColor: '#C8650A',
  wisdomBannerThemeBg: 'charcoal',
  wisdomBannerTagline: '✦ सत्त्वशुद्धौ ध्रुवा स्मृतिः ✦',
  wisdomBannerTitle: 'Pillars of Sattvic Ayurveda',
  wisdomBannerDescription: 'Our culinary philosophy is rooted deeply in the ancient Charaka Samhita. Explore how pure elements directly revitalize your body, mind, and consciousness.',
  wisdomPillar1Title: 'PRANA ✦ The Life-Force Energy',
  wisdomPillar1Desc: 'Food eaten within 3 hours of cooking retains peak life-force. We stand strictly against microwaving, canning, freezing, or chemical preservatives so you receive pure, untampered vitality in every bite.',
  wisdomPillar2Title: 'AHIMSA ✦ Compassionate Sourcing',
  wisdomPillar2Desc: 'Every grain and dairy offering is ethically procured from indigenous cow shelters (Goushalas) with utmost reverence. Non-violence in food leads to unclouded peace of mind.',
  wisdomPillar3Title: 'OJAS ✦ Radiant Vitality & Clarity',
  wisdomPillar3Desc: 'Consecrated slow-cooking in cold-pressed unrefined oils, brass cauldrons, and A2 Desi Cow Bilona Ghee produces luminous internal vitality and calm emotional equilibrium.',

  // SECTION 5: OFFICE BOX SERVICE TEASER DEFAULTS
  showOfficeBoxTeaser: true,
  officeBoxTeaserBadge: 'For Offices and Corporates',
  officeBoxTeaserTitle: 'Sattvic Meals for Your Office',
  officeBoxTeaserDescription: 'Customizable daily meal boxes for your team — choose what each person eats, on which day, at the price that works for you. Delivered hot and fresh across primary Hyderabad corporate zones.',
  officeBoxTeaserFeature1Title: 'Customize by Day and Person',
  officeBoxTeaserFeature1Desc: 'No forced menus. Every employee selects what they crave.',
  officeBoxTeaserFeature2Title: 'Flexible Subscriptions',
  officeBoxTeaserFeature2Desc: 'Choose monthly pricing or pay-per-box flexible plans.',
  officeBoxTeaserFeature3Title: 'Pure Sattvic Integrity',
  officeBoxTeaserFeature3Desc: 'Zero MSG, cooked fresh every morning in a holy kitchen.',
  officeBoxTeaserCtaText: 'Explore Office Box Service →',
  officeBoxTeaserImage: BRAND_ASSETS.thaliHero,

  // PAYMENT & DIGITAL CHECKOUT INTEGRATIONS
  upiId: 'sriharivansh@icici',
  enableUpiPayment: true,

  // VISUAL MODULE & USER-FACING FEATURE SWITCHES (ON / OFF)
  showGatewaySearch: false,
  showReassuranceBadges: true,
  showFeaturedSpecialties: true,
  showGatewayViewSwitcher: true,
  showTableScanBanner: true,
  showDietaryFilterToggles: true,
  showOrderTracker: true,
  showQRScanner: true,
  showCartButton: true,
  showLanguageToggle: true
};
