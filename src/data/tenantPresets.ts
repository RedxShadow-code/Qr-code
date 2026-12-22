import { Dish, MenuCategoryMeta } from './menuData';
import {
  WebsiteConfig,
  CustomBoxConfig,
  defaultWebsiteConfig,
  TenantFeatureEntitlements,
  defaultFeatureEntitlements,
  TENANT_CUSTOM_BOX_PRESETS,
} from './websiteConfigDefaults';
import { FeatureKey, SaaSPlanId } from '../types/entitlements';
import { BRAND_ASSETS } from '../utils/brandAssets';
import { CustomRolePanel } from '../types/adminRoles';
import type { LoyaltyProgramConfig } from '../utils/loyaltyEngine';

export { defaultWebsiteConfig, defaultFeatureEntitlements };
export type { TenantFeatureEntitlements, FeatureKey, SaaSPlanId };

export const DEPRECATED_SEED_TENANT_IDS = new Set([
  'nirvana-vegan',
  'nirvana-cafe',
  'bikanervala-express',
  'dakshin-heritage',
]);

export interface FloorSection {
  id: string;
  name: string;
  level?: string;
  tablePrefix?: string;
  tables: string[];
  capacity?: number;
  description?: string;
  isActive?: boolean;
}

export function getDefaultTenantFloors(tableCount: number = 12): FloorSection[] {
  const mainCount = Math.min(Math.max(4, tableCount), 12);
  const remaining = Math.max(0, tableCount - mainCount);

  const floors: FloorSection[] = [
    {
      id: 'floor-main',
      name: 'Main Dining Hall',
      tablePrefix: '',
      tables: Array.from({ length: mainCount }).map((_, i) => String(i + 1).padStart(2, '0')),
      capacity: mainCount * 4,
      description: 'Primary guest dining and seating hall',
      isActive: true,
    },
  ];

  if (remaining > 0) {
    const secondCount = Math.min(remaining, 12);
    floors.push({
      id: 'floor-first',
      name: 'First Floor / AC Hall',
      tablePrefix: 'F-',
      tables: Array.from({ length: secondCount }).map((_, i) => `F-${String(i + 1).padStart(2, '0')}`),
      capacity: secondCount * 4,
      description: 'First floor elevated family dining section',
      isActive: true,
    });
  }

  floors.push({
    id: 'floor-rooftop',
    name: 'Rooftop Terrace',
    tablePrefix: 'RT-',
    tables: ['RT-01', 'RT-02', 'RT-03', 'RT-04'],
    capacity: 16,
    description: 'Open air sky lounge with scenic garden view',
    isActive: true,
  });

  return floors;
}

export interface TenantAccount {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  ownerEmail: string;
  ownerName: string;
  phone: string;
  whatsappNumber: string;
  status: 'active' | 'suspended' | 'trial';
  plan: 'starter' | 'pro' | 'enterprise';
  tableCount: number;
  qrScansCount: number;
  menuViewsCount: number;
  createdAt: string;
  lastActive: string;
  websiteConfig: WebsiteConfig;
  categories: MenuCategoryMeta[];
  dishes: Dish[];
  customBoxConfig?: CustomBoxConfig;
  floors?: FloorSection[];
  themePalette?: string;
  customRoles?: CustomRolePanel[];
  featureEntitlements?: TenantFeatureEntitlements;
  purchasedAddonIds?: string[];
  addonPriceOverrides?: Record<string, number>;
  featureOverrides?: Partial<Record<FeatureKey, boolean>>;
  menuPublishStatus?: 'published' | 'draft_pending';
  lastPublishedAt?: string;
  isFullMenuPaused?: boolean;
  pauseReason?: string;
  internalNotes?: string;
  internalNotesLastUpdated?: string;
  supportLead?: string;
  healthStatus?: 'healthy' | 'at_risk' | 'dormant';
  lastMenuUpdateAt?: string;
  billingCycle?: 'monthly' | 'annual';
  renewalDate?: string;
  paymentStatus?: 'paid' | 'trial' | 'past_due' | 'comped' | 'unpaid' | 'pending';
  planAmount?: number;
  ownerUid?: string;
  verificationMethod?: 'google' | 'phone' | 'email';
  isOwnerVerified?: boolean;
  ownerVerifiedAt?: string;
  approvalStatus?: 'approved' | 'pending_review' | 'flagged';
  flaggedReason?: string;
  approvedAt?: string;
  flaggedAt?: string;
  orderWorkflow?: 'view_only' | 'whatsapp' | 'live_kds';
  fssaiNumber?: string;
  gstin?: string;
  operatingHours?: string;
  address?: string;
  billingEmail?: string;
  billingAddress?: string;
  compedReason?: string;
  discountCode?: string;
  customDomain?: string;
  subdomain?: string;
  domainStatus?: 'subdomain_active' | 'pending_dns' | 'verified' | 'error';
  domainVerifiedAt?: string;
  dnsRecords?: {
    cnameHost: string;
    cnameTarget: string;
    txtHost: string;
    txtValue: string;
  };
  trialEndsAt?: string;
  capacityProfileId?: 'bistro-50' | 'dining-250' | 'multi-floor-600' | 'flagship-1000';
  concurrentUsersLimit?: number;
  allocatedRpmQuota?: number;
  capacityAddonAmount?: number;
  edgeSslStatus?: 'pending_dns' | 'provisioning_tls' | 'active_ssl';
  edgeSslProvider?: string;
  edgeSslExpiresAt?: string;
  loyaltyConfig?: LoyaltyProgramConfig;
}

export const SEED_TENANTS: TenantAccount[] = [
  {
    id: 'sri-harivansh',
    slug: 'sri-harivansh',
    name: 'Sri Harivansh Kitchens',
    tagline: 'Sattvic Food. Pure Soul.',
    ownerEmail: 'owner@sriharivansh.com',
    ownerName: 'Acharya Sri Harivansh Das',
    phone: '+91 98765 43210',
    whatsappNumber: '+91 98765 43210',
    status: 'active',
    approvalStatus: 'approved',
    isOwnerVerified: true,
    verificationMethod: 'google',
    ownerUid: 'acharya-sri-harivansh-uid-01',
    plan: 'pro',
    themePalette: 'sattvicGold',
    tableCount: 24,
    qrScansCount: 4820,
    menuViewsCount: 15400,
    createdAt: '2026-01-15T10:00:00.000Z',
    lastActive: 'Just now',
    address: 'Opposite Gachibowli DLF Gate, Cyberabad Phase 2, Gachibowli, Hyderabad, Telangana 500032',
    operatingHours: 'Monday – Sunday · 8:00 AM – 10:30 PM',
    floors: getDefaultTenantFloors(24),
    customBoxConfig: TENANT_CUSTOM_BOX_PRESETS['sri-harivansh'],
    websiteConfig: {
      ...defaultWebsiteConfig,
      restaurantName: 'Sri Harivansh Kitchens',
      restaurantTagline: 'Sattvic Food. Pure Soul.',
      dietaryModel: 'pure-veg',
      dietaryBadgeLabel: '100% Pure Vegetarian · No Onion No Garlic',
      dietaryTagline: 'Consecrated Temple Kitchen & Vedic Prana',
      cuisineTypes: ['Sattvic Indian', 'Rajasthani Thali', 'Vedic Ayurvedic', 'Gujarati Heritage', 'North Indian'],
      restaurantType: 'Fine Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      primaryColor: '#D97706',
      secondaryColor: '#B45309',
      accentGoldColor: '#D4AF37',
      restaurantAddress: 'Opposite Gachibowli DLF Gate, Cyberabad Phase 2, Gachibowli, Hyderabad, Telangana 500032',
      operatingHours: 'Monday – Sunday · 8:00 AM – 10:30 PM',
      officeBoxTeaserImage: BRAND_ASSETS.officeLunchBox,
      showAyurvedicRecommender: true,
      showAyurvedaWisdomBanner: true,
    },
    categories: [
      {
        id: 'main-course',
        name: 'Main Course & Royal Thalis',
        hindiName: 'मुख्य भोजन एवं राजसी थाली',
        description: 'Slow-simmered regional curries, authentic prana-infused grain platters, and traditional thalis prepared in pure cow ghee.',
        subcategories: ['Royal Thali & Platters', 'Regional Curries & Sabzis', 'Sacred Rice & Grains', 'Poori & Breads'],
      },
      {
        id: 'breakfast',
        name: 'Morning Breakfast & Tiffins',
        hindiName: 'प्रातःकालीन नाश्ता एवं टिफिन',
        description: 'Freshly steamed fermented lentil cakes, crisp golden crepes, and energizing morning prana preparations.',
        subcategories: ['Tiffins & Crepes', 'Poori & Breads', 'Steamed Savouries', 'Vrat & Fasting Specials', 'Sacred Rice & Grains'],
      },
      {
        id: 'snacks-starters',
        name: 'Snacks & Starters',
        hindiName: 'अल्पाहार एवं शुरुआत',
        description: 'Crisp hand-cut savouries, soothing warm digestive broths, and stone-ground heritage chutneys.',
        subcategories: ['Crispy Snacks', 'Warm Soups & Broths', 'Steamed Savouries', 'Chutneys & Accompaniments'],
      },
      {
        id: 'sweets',
        name: 'Artisan Sweets & Desserts',
        hindiName: 'पारंपरिक मिष्ठान एवं रबड़ी',
        description: 'Sacred temple offerings, date-palm jaggery confections, and caramelized clay-pot delicacies.',
        subcategories: ['Traditional Rabdi Sweets', 'Cottage Cheese Sweets', 'Yogurt & Puddings', 'Stuffed Sweet Breads'],
      },
      {
        id: 'beverages',
        name: 'Divine Beverages & Elixirs',
        hindiName: 'दिव्य पेय एवं पाचक रस',
        description: 'Digestive herb-infused coolers, saffron-scented clotted milk, and traditional brass-filtered coffees.',
        subcategories: ['Spiced Milk & Elixirs', 'Digestives & Coolers', 'Artisan Brews'],
      },
    ],
    dishes: [], // populated cleanly from full menuData catalog in MenuContext & server seed
  },
  {
    id: 'royal-biryani',
    slug: 'royal-biryani',
    name: 'The Royal Biryani & Kebab Darbar',
    tagline: 'Authentic Charcoal Tandoor & Royal Dum Biryanis',
    ownerEmail: 'contact@royalbiryani.in',
    ownerName: 'Ustad Farooq Qureshi',
    phone: '+91 91234 56780',
    whatsappNumber: '+91 91234 56780',
    status: 'active',
    approvalStatus: 'approved',
    isOwnerVerified: true,
    verificationMethod: 'google',
    plan: 'enterprise',
    themePalette: 'royalMughal',
    tableCount: 36,
    qrScansCount: 6420,
    menuViewsCount: 21800,
    createdAt: '2026-02-01T08:30:00.000Z',
    lastActive: '5 mins ago',
    address: '48 Residency Road, Shanthala Nagar, Ashok Nagar, Bengaluru, Karnataka 560025',
    operatingHours: 'Monday – Sunday · 11:30 AM – 11:30 PM',
    floors: getDefaultTenantFloors(36),
    customBoxConfig: TENANT_CUSTOM_BOX_PRESETS['royal-biryani'],
    websiteConfig: {
      ...defaultWebsiteConfig,
      restaurantName: 'The Royal Biryani & Kebab Darbar',
      restaurantTagline: 'Authentic Charcoal Tandoor & Royal Dum Biryanis',
      dietaryModel: 'non-veg',
      dietaryBadgeLabel: 'Halal Non-Veg & Dedicated Veg Tandoor',
      dietaryTagline: 'Master Charcoal Ustads · Slow Dum Pukht Aged Basmati',
      cuisineTypes: ['Mughlai & Awadhi', 'Dum Biryani', 'Charcoal Kebabs', 'Tandoor Breads', 'North Indian'],
      restaurantType: 'Casual Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      upiId: 'royalbiryani@hdfcbank',
      enableUpiPayment: true,
      primaryColor: '#9A2A2A',
      secondaryColor: '#751B1B',
      accentGoldColor: '#C5A059',
      restaurantAddress: '48 Residency Road, Shanthala Nagar, Ashok Nagar, Bengaluru, Karnataka 560025',
      operatingHours: 'Monday – Sunday · 11:30 AM – 11:30 PM',
      restaurantLogo: '/logo.png',
      officeBoxTeaserImage: BRAND_ASSETS.biryaniFeast,
      heroImages: [
        BRAND_ASSETS.biryaniFeast,
        BRAND_ASSETS.craftGrillShowcase,
        BRAND_ASSETS.fineDiningShowcase,
      ],
      gatewayTitle: 'Welcome to The Royal Biryani & Kebab Darbar',
      gatewaySubtitle: '"Indulge in royal Awadhi feasts, slow-fired clay pot biryanis, and melt-in-mouth charcoal grills."',
      heroBadge: '100% Certified Halal Cuts · Separate Charcoal Veg Station',
      heroTagline: 'Awadhi & Hyderabadi Royal Kitchen',
      heroTitle: 'Slow Cooked. Royal Flavors.',
      heroSubtitle: '"Master ustads crafting aromatic dum biryanis and fire-roasted kebabs over fragrant charcoal embers."',
      heroDescription: 'Every earthen handi is sealed with whole wheat dough and slow-steamed over live embers using aged basmati rice, hand-ground Lucknowi potli spices, and dedicated vegetarian tandoor lines.',
      showAyurvedicRecommender: false,
      showAyurvedaWisdomBanner: false,
      officeBoxTeaserBadge: 'For Corporate Teams & Event Catering',
      officeBoxTeaserTitle: 'Royal Darbar Feast & Office Boxes',
      officeBoxTeaserDescription: 'Sealed corporate meal trays featuring Saffron Dum Biryanis, 24-hour Dal Makhani, and separated Veg or Halal Mains — delivered warm for team lunches.',
      reassuranceBadges: [
        { icon: '🍗', title: '100% Halal Meat', subtitle: 'Tender, certified fresh cuts' },
        { icon: '👨‍🍳', title: 'Master Wood Tandoor', subtitle: 'Charcoal smoked daily' },
        { icon: '🌿', title: 'Dedicated Veg Station', subtitle: '100% separate cooking area' },
        { icon: '⚡', title: 'Slow-Fire Dum', subtitle: 'Aged basmati & saffron' },
      ],
    },
    categories: [
      {
        id: 'biryani-specials',
        name: 'Royal Clay-Pot Dum Biryanis',
        hindiName: 'शाही दम बिरयानी',
        description: 'Long-grain aged basmati rice cooked on slow charcoal fire with saffron, whole spices, and rich stock.',
        subcategories: ['Mutton Dum Biryani', 'Chicken Special Biryani', 'Paneer Tikka Biryani'],
      },
      {
        id: 'kebabs-tandoor',
        name: 'Charcoal Fire Kebabs & Starters',
        hindiName: 'तंदूरी कबाब एवं स्टार्टर्स',
        description: 'Tender meats and cottage cheese marinated in hung curd and roasted over glowing coals.',
        subcategories: ['Mutton Galouti & Seekh', 'Chicken Tandoori Tikka', 'Afghani & Malai Grills'],
      },
      {
        id: 'royal-curries',
        name: 'Awadhi & Mughlai Gravies',
        hindiName: 'शाही अवधी करी',
        description: 'Velvety gravies enriched with cashew paste, saffron, brown onions, and aromatic rose water.',
        subcategories: ['Nalli Nihari & Korma', 'Butter Chicken & Murgh', 'Dal Makhani Bukhara'],
      },
      {
        id: 'tandoor-breads',
        name: 'Artisan Tandoor Breads',
        hindiName: 'तंदूरी रोटियां एवं नान',
        description: 'Hand-stretched leavened breads baked inside clay ovens.',
        subcategories: ['Butter Garlic Naan', 'Khamiri Roti', 'Sheermal & Roomali'],
      },
      {
        id: 'desserts',
        name: 'Shahi Royal Desserts',
        hindiName: 'शाही मिष्ठान',
        description: 'Decadent Awadhi sweets garnished with saffron and toasted pistachios.',
        subcategories: ['Shahi Tukda', 'Kesariya Phirni', 'Gulab Jamun'],
      },
    ],
    dishes: [
      {
        id: 'rb-awadhi-mutton-biryani',
        name: 'Shahi Awadhi Mutton Dum Biryani',
        region: 'Lucknow',
        category: ['biryani-specials'],
        subcategory: 'Mutton Dum Biryani',
        tags: ['non-veg', 'halal'],
        description: 'Tender baby goat pieces slow-cooked in aged basmati rice sealed with dough, infused with saffron and kewra.',
        price: 380,
        isAvailable: true,
        isSignature: true,
        components: [
          { name: 'Dum Biryani Portion', quantity: '750g', adjustable: false },
          { name: 'Mirchi Ka Salan', quantity: '1 bowl', adjustable: false },
          { name: 'Burani Garlic Raita', quantity: '1 bowl', adjustable: false },
        ],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.biryaniFeast,
        images: [BRAND_ASSETS.biryaniFeast],
        totalSold: 1240,
      },
      {
        id: 'rb-chicken-hyderabadi-biryani',
        name: 'Kacchi Hyderabadi Chicken Dum Biryani',
        region: 'Hyderabad',
        category: ['biryani-specials'],
        subcategory: 'Chicken Special Biryani',
        tags: ['non-veg', 'halal', 'gluten-free'],
        description: 'Spiced yogurt-marinated chicken layered under saffron long-grain basmati, crispy birista onions, and fresh mint.',
        price: 330,
        isAvailable: true,
        isSignature: true,
        components: [
          { name: 'Chicken Dum Biryani', quantity: '700g handi', adjustable: false },
          { name: 'Mirchi Ka Salan', quantity: '1 bowl', adjustable: false },
        ],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Spicy',
        image: BRAND_ASSETS.biryaniFeast,
        images: [BRAND_ASSETS.biryaniFeast],
        totalSold: 1890,
      },
      {
        id: 'rb-paneer-subz-biryani',
        name: 'Subz & Smoked Paneer Handi Biryani',
        region: 'Lucknow',
        category: ['biryani-specials'],
        subcategory: 'Paneer Tikka Biryani',
        tags: ['vegetarian'],
        description: 'Charred paneer cubes and seasonal vegetables cooked in aromatic saffron pulao sealed in an earthen handi.',
        price: 290,
        isAvailable: true,
        components: [{ name: 'Veg Handi Biryani', quantity: '650g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.biryaniFeast,
        images: [BRAND_ASSETS.biryaniFeast],
        totalSold: 910,
      },
      {
        id: 'rb-galouti-kebab',
        name: 'Melt-in-Mouth Mutton Galouti Kebab (4 pcs)',
        region: 'Lucknow',
        category: ['kebabs-tandoor'],
        subcategory: 'Mutton Galouti & Seekh',
        tags: ['non-veg', 'halal'],
        description: 'Finely minced mutton pate blended with 48 secret spices, pan-seared in pure ghee over an iron tawa.',
        price: 320,
        isAvailable: true,
        isSignature: true,
        components: [
          { name: 'Galouti Kebabs', quantity: '4 pieces', adjustable: false },
          { name: 'Mini Mughlai Paratha', quantity: '2 pieces', adjustable: true, extraPrice: 30 },
          { name: 'Mint Coriander Dip', quantity: '1 cup', adjustable: false },
        ],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.craftGrillShowcase,
        images: [BRAND_ASSETS.craftGrillShowcase],
        totalSold: 980,
      },
      {
        id: 'rb-murgh-tandoori-tikka',
        name: 'Charcoal Murgh Angaar Tikka (6 pcs)',
        region: 'Old Delhi',
        category: ['kebabs-tandoor'],
        subcategory: 'Chicken Tandoori Tikka',
        tags: ['non-veg', 'halal', 'gluten-free'],
        description: 'Free-range chicken thighs marinated in Kashmiri chilli, roasted cumin, and hung curd, seared over glowing white oak embers.',
        price: 310,
        isAvailable: true,
        components: [{ name: 'Chicken Tikka', quantity: '6 pieces', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Spicy',
        image: BRAND_ASSETS.craftGrillShowcase,
        images: [BRAND_ASSETS.craftGrillShowcase],
        totalSold: 1120,
      },
      {
        id: 'rb-paneer-tikka-charcoal',
        name: 'Angaara Tandoori Paneer Tikka (Veg)',
        region: 'Old Delhi',
        category: ['kebabs-tandoor'],
        subcategory: 'Afghani & Malai Grills',
        tags: ['vegetarian', 'gluten-free'],
        description: 'Charcoal-smoked malai cottage cheese marinated in Kashmiri chilli, ajwain, and roasted besan.',
        price: 260,
        isAvailable: true,
        components: [{ name: 'Paneer Tikka Skewers', quantity: '6 chunks', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.craftGrillShowcase,
        images: [BRAND_ASSETS.craftGrillShowcase],
        totalSold: 840,
      },
      {
        id: 'rb-nalli-nihari',
        name: 'Shahi Overnight Nalli Nihari',
        region: 'Old Delhi',
        category: ['royal-curries'],
        subcategory: 'Nalli Nihari & Korma',
        tags: ['non-veg', 'halal'],
        description: 'Lamb shanks slow-braised for 8 hours in a fragrant bone-marrow spiced velvet reduction garnished with julienned ginger.',
        price: 420,
        isAvailable: true,
        components: [{ name: 'Nalli Nihari Bowl', quantity: '500ml', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.biryaniFeast,
        images: [BRAND_ASSETS.biryaniFeast],
        totalSold: 760,
      },
      {
        id: 'rb-butter-chicken',
        name: 'Purani Dilli Butter Chicken Roast',
        region: 'Old Delhi',
        category: ['royal-curries'],
        subcategory: 'Butter Chicken & Murgh',
        tags: ['non-veg', 'halal'],
        description: 'Charcoal-grilled chicken chunks simmered in a silky tomato, cashew, and fresh butter velvet gravy.',
        price: 340,
        isAvailable: true,
        components: [{ name: 'Butter Chicken Gravy', quantity: '450ml', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.biryaniFeast,
        images: [BRAND_ASSETS.biryaniFeast],
        totalSold: 1560,
      },
      {
        id: 'rb-dal-makhani',
        name: '24-Hour Charcoal Dal Makhani Bukhara',
        region: 'Old Delhi',
        category: ['royal-curries'],
        subcategory: 'Dal Makhani Bukhara',
        tags: ['vegetarian', 'gluten-free'],
        description: 'Whole urad lentils slow-simmered overnight over dying embers with white butter and crushed fenugreek.',
        price: 270,
        isAvailable: true,
        components: [{ name: 'Dal Makhani Bowl', quantity: '400ml', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.biryaniFeast,
        images: [BRAND_ASSETS.biryaniFeast],
        totalSold: 1320,
      },
      {
        id: 'rb-garlic-naan',
        name: 'Crispy Butter Garlic Naan',
        region: 'North India',
        category: ['tandoor-breads'],
        subcategory: 'Butter Garlic Naan',
        tags: ['vegetarian'],
        description: 'Tandoor-baked refined wheat bread topped with roasted minced garlic, fresh coriander, and melted butter.',
        price: 65,
        isAvailable: true,
        components: [{ name: 'Butter Garlic Naan', quantity: '1 piece', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.craftGrillShowcase,
        images: [BRAND_ASSETS.craftGrillShowcase],
        totalSold: 3200,
      },
      {
        id: 'rb-khamiri-roti',
        name: 'Traditional Lucknowi Khamiri Roti',
        region: 'Lucknow',
        category: ['tandoor-breads'],
        subcategory: 'Khamiri Roti',
        tags: ['vegetarian', 'nut-free'],
        description: 'Feather-light yeast-fermented sourdough tandoori bread crafted specifically to scoop up Nihari and Korma.',
        price: 60,
        isAvailable: true,
        components: [{ name: 'Khamiri Roti', quantity: '1 piece', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.craftGrillShowcase,
        images: [BRAND_ASSETS.craftGrillShowcase],
        totalSold: 1450,
      },
      {
        id: 'rb-sheermal',
        name: 'Saffron & Milk Sheermal Flatbread',
        region: 'Lucknow',
        category: ['tandoor-breads'],
        subcategory: 'Sheermal & Roomali',
        tags: ['vegetarian'],
        description: 'Mildly sweet saffron-tinted festive tandoori flatbread brushed with warm ghee and rose water.',
        price: 95,
        isAvailable: true,
        components: [{ name: 'Sheermal Bread', quantity: '1 piece', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        image: BRAND_ASSETS.craftGrillShowcase,
        images: [BRAND_ASSETS.craftGrillShowcase],
        totalSold: 690,
      },
      {
        id: 'rb-shahi-tukda',
        name: 'Zafrani Shahi Tukda with Rabdi',
        region: 'Hyderabad',
        category: ['desserts'],
        subcategory: 'Shahi Tukda',
        tags: ['vegetarian'],
        description: 'Crisp golden fried bread soaked in saffron-sugar syrup and topped with 8-hour slow-reduced thick malai rabdi.',
        price: 150,
        isAvailable: true,
        components: [{ name: 'Shahi Tukda Plate', quantity: '2 slices with rabdi', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        image: BRAND_ASSETS.beverage,
        images: [BRAND_ASSETS.beverage],
        totalSold: 740,
      },
      {
        id: 'rb-kesariya-phirni',
        name: 'Matka Kesariya Badam Phirni',
        region: 'Lucknow',
        category: ['desserts'],
        subcategory: 'Kesariya Phirni',
        tags: ['vegetarian', 'gluten-free'],
        description: 'Chilled earthen-pot ground rice custard perfumed with saffron threads, cardamom, and slivered almonds.',
        price: 130,
        isAvailable: true,
        components: [{ name: 'Clay Matka Phirni', quantity: '180g', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        image: BRAND_ASSETS.beverage,
        images: [BRAND_ASSETS.beverage],
        totalSold: 610,
      },
      {
        id: 'rb-gulab-jamun',
        name: 'Warm Khoya Rosewater Gulab Jamun (2 pcs)',
        region: 'Old Delhi',
        category: ['desserts'],
        subcategory: 'Gulab Jamun',
        tags: ['vegetarian'],
        description: 'Melt-in-mouth caramelized khoya dumplings steeped in warm cardamom and Kannauj rosewater syrup.',
        price: 110,
        isAvailable: true,
        components: [{ name: 'Gulab Jamun', quantity: '2 pieces', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        image: BRAND_ASSETS.beverage,
        images: [BRAND_ASSETS.beverage],
        totalSold: 880,
      },
    ],
  },
  {
    id: 'trattoria-bella',
    slug: 'trattoria-bella',
    name: 'Trattoria Bella Napoli',
    tagline: 'Woodfired Sourdough Pizza & Handcrafted Pasta',
    ownerEmail: 'info@bellanapoli.com',
    ownerName: 'Chef Marco Rossi',
    phone: '+91 97711 22334',
    whatsappNumber: '+91 97711 22334',
    status: 'active',
    approvalStatus: 'approved',
    isOwnerVerified: true,
    verificationMethod: 'google',
    plan: 'pro',
    themePalette: 'jaipurHaveli',
    tableCount: 22,
    qrScansCount: 5120,
    menuViewsCount: 16900,
    createdAt: '2026-02-14T14:20:00.000Z',
    lastActive: '1 hour ago',
    address: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
    operatingHours: 'Monday – Sunday · 12:00 PM – 11:30 PM',
    floors: getDefaultTenantFloors(22),
    customBoxConfig: TENANT_CUSTOM_BOX_PRESETS['trattoria-bella'],
    websiteConfig: {
      ...defaultWebsiteConfig,
      restaurantName: 'Trattoria Bella Napoli',
      restaurantTagline: 'Woodfired Sourdough Pizza & Handcrafted Pasta',
      dietaryModel: 'veg-nonveg',
      dietaryBadgeLabel: 'Veg & Non-Veg Italian Woodfired Kitchen',
      dietaryTagline: '48-Hour Fermented Dough · San Marzano Tomatoes',
      cuisineTypes: ['Woodfired Neapolitan Pizza', 'Handmade Pasta', 'Italian Antipasti', 'Gelato & Desserts', 'Continental'],
      restaurantType: 'Casual Dining',
      currencySymbol: '₹',
      currencyCode: 'INR',
      primaryColor: '#C2410C',
      secondaryColor: '#7C2D12',
      accentGoldColor: '#D97706',
      restaurantAddress: '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, Karnataka 560038',
      operatingHours: 'Monday – Sunday · 12:00 PM – 11:30 PM',
      restaurantLogo: '/logo.png',
      officeBoxTeaserImage: BRAND_ASSETS.italianPizzaPasta,
      heroImages: [
        BRAND_ASSETS.italianPizzaPasta,
        BRAND_ASSETS.fineDiningShowcase,
        BRAND_ASSETS.cafeBakeryShowcase,
      ],
      gatewayTitle: 'Welcome to Trattoria Bella Napoli',
      gatewaySubtitle: '"Delight in rustic Italian flavours, bubbling woodfired sourdough pizzas, fresh al dente pastas, and decadent desserts."',
      heroBadge: '450°C Volcanic Stone Oven · 48-Hour Cold-Fermented Dough',
      heroTagline: 'Authentic Neapolitan Trattoria',
      heroTitle: 'Handmade Pasta. Woodfired Pizza.',
      heroSubtitle: '"Every pizza baked at 450°C in our handcrafted volcanic stone oven with imported Italian San Marzano tomatoes."',
      heroDescription: 'Crafted daily with Caputo Tipo 00 flour, fresh fior di latte mozzarella, cold-pressed Sicilian olive oil, and bronze-die artisan pastas.',
      showAyurvedicRecommender: false,
      showAyurvedaWisdomBanner: false,
      officeBoxTeaserBadge: 'For Creative Studios & Teams',
      officeBoxTeaserTitle: 'Artisan Italian Corporate Lunch Boxes',
      officeBoxTeaserDescription: 'Freshly boxed focaccia sandwiches, woodfired flatbreads, al dente pasta trays, and espresso tiramisu delivered warm across Indiranagar and central Bengaluru.',
      reassuranceBadges: [
        { icon: '🍕', title: 'Fermented Sourdough', subtitle: '48-hr slow cold fermentation' },
        { icon: '🧀', title: 'Fior di Latte Cheese', subtitle: 'Fresh artisan mozzarella' },
        { icon: '🍅', title: 'San Marzano Sauce', subtitle: 'D.O.P. Italian tomatoes' },
        { icon: '🌿', title: 'Fresh Garden Herbs', subtitle: 'Extra virgin olive oil' },
      ],
    },
    categories: [
      {
        id: 'woodfired-pizza',
        name: 'Neapolitan Woodfired Pizzas',
        hindiName: 'वुडफायर्ड पिज्जा',
        description: 'Baked at 450°C in under 90 seconds with blistered sourdough crust and Italian San Marzano tomatoes.',
        subcategories: ['Classic Margherita', 'Quattro Formaggi', 'Smoked Pepperoni & Chicken'],
      },
      {
        id: 'fresh-pasta',
        name: 'Handcrafted Al Dente Pastas',
        hindiName: 'हस्तनिर्मित पास्ता',
        description: 'Made fresh every morning with 100% durum wheat semolina and organic farm ingredients.',
        subcategories: ['Truffle Fettuccine', 'Classic Aglio Olio', 'Creamy Pesto Penne'],
      },
      {
        id: 'antipasti-salads',
        name: 'Antipasti & Focaccia',
        hindiName: 'एंटीपास्ती एवं सलाद',
        description: 'Warm sea-salt focaccia, heirloom burrata, and Tuscan bruschetta plates meant for sharing.',
        subcategories: ['Burrata & Bruschetta', 'Rosemary Focaccia'],
      },
      {
        id: 'italian-desserts',
        name: 'Dolci & Italian Spritz',
        hindiName: 'इटालियन मिष्ठान एवं पेय',
        description: 'Espresso-soaked mascarpone tiramisu and sparkling Sicilian citrus coolers.',
        subcategories: ['Artisan Tiramisu', 'Sicilian Spritz'],
      },
    ],
    dishes: [
      {
        id: 'tbn-margherita',
        name: 'Pizza Margherita D.O.P. (12 inch)',
        region: 'Naples',
        category: ['woodfired-pizza'],
        subcategory: 'Classic Margherita',
        tags: ['vegetarian', 'nut-free'],
        description: 'San Marzano tomato sauce, fresh buffalo mozzarella, fresh basil leaves, extra virgin olive oil, and sea salt.',
        price: 360,
        isAvailable: true,
        isSignature: true,
        components: [{ name: 'Pizza', quantity: '12 inch / 6 slices', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.italianPizzaPasta,
        images: [BRAND_ASSETS.italianPizzaPasta],
        totalSold: 2100,
      },
      {
        id: 'tbn-quattro-formaggi',
        name: 'Quattro Formaggi & Crushed Black Pepper Pizza',
        region: 'Naples',
        category: ['woodfired-pizza'],
        subcategory: 'Quattro Formaggi',
        tags: ['vegetarian', 'nut-free'],
        description: 'White-sauce sourdough pie topped with fior di latte, gorgonzola dolce, smoked scamorza, and 24-month Parmigiano.',
        price: 410,
        isAvailable: true,
        components: [{ name: 'Woodfired Pizza', quantity: '12 inch / 6 slices', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.italianPizzaPasta,
        images: [BRAND_ASSETS.italianPizzaPasta],
        totalSold: 1340,
      },
      {
        id: 'tbn-diavola-pepperoni',
        name: 'Woodfired Smoked Chicken & Pepperoni Pizza',
        region: 'Naples',
        category: ['woodfired-pizza'],
        subcategory: 'Smoked Pepperoni & Chicken',
        tags: ['non-veg', 'nut-free'],
        description: 'Blistered 48-hour sourdough topped with smoked chicken pepperoni, Calabrian chili honey, and fior di latte.',
        price: 460,
        isAvailable: true,
        isSignature: true,
        components: [{ name: 'Woodfired Pizza', quantity: '12 inch / 6 slices', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Spicy',
        image: BRAND_ASSETS.italianPizzaPasta,
        images: [BRAND_ASSETS.italianPizzaPasta],
        totalSold: 1640,
      },
      {
        id: 'tbn-truffle-fettuccine',
        name: 'Handmade Truffle Butter Fettuccine',
        region: 'Tuscany',
        category: ['fresh-pasta'],
        subcategory: 'Truffle Fettuccine',
        tags: ['vegetarian', 'egg', 'nut-free'],
        description: 'Fresh ribbon fettuccine tossed in emulsified butter, shaved black summer truffles, and 24-month aged Parmigiano Reggiano.',
        price: 420,
        isAvailable: true,
        isSignature: true,
        components: [{ name: 'Pasta Serving', quantity: '320g', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.fineDiningShowcase,
        images: [BRAND_ASSETS.fineDiningShowcase],
        totalSold: 1180,
      },
      {
        id: 'tbn-pollo-pesto-penne',
        name: 'Chargrilled Herb Chicken Pesto Penne',
        region: 'Liguria',
        category: ['fresh-pasta'],
        subcategory: 'Creamy Pesto Penne',
        tags: ['non-veg'],
        description: 'Al dente bronze-die penne tossed in basil pine-nut pesto cream with roasted herb-marinated chicken breast and cherry tomatoes.',
        price: 440,
        isAvailable: true,
        components: [{ name: 'Pasta Bowl', quantity: '360g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.italianPizzaPasta,
        images: [BRAND_ASSETS.italianPizzaPasta],
        totalSold: 960,
      },
      {
        id: 'tbn-aglio-olio-veg',
        name: 'Spaghetti Aglio Olio e Peperoncino (Vegan)',
        region: 'Rome',
        category: ['fresh-pasta'],
        subcategory: 'Classic Aglio Olio',
        tags: ['vegan', 'low-oil', 'nut-free'],
        description: 'Durum wheat spaghetti tossed with toasted golden garlic, cold-pressed olive oil, chili flakes, and flat-leaf parsley.',
        price: 330,
        isAvailable: true,
        components: [{ name: 'Spaghetti Plate', quantity: '320g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.italianPizzaPasta,
        images: [BRAND_ASSETS.italianPizzaPasta],
        totalSold: 870,
      },
      {
        id: 'tbn-burrata-bruschetta',
        name: 'Artisan Burrata & Roasted Tomato Bruschetta',
        region: 'Puglia',
        category: ['antipasti-salads'],
        subcategory: 'Burrata & Bruschetta',
        tags: ['vegetarian', 'nut-free'],
        description: 'Creamy Pugliese burrata served beside charred garlic bruschetta, vine tomatoes, and aged Modena balsamic glaze.',
        price: 370,
        isAvailable: true,
        components: [{ name: 'Antipasti Plate', quantity: '4 crostini + burrata', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.fineDiningShowcase,
        images: [BRAND_ASSETS.fineDiningShowcase],
        totalSold: 740,
      },
      {
        id: 'tbn-rosemary-focaccia',
        name: 'Sea-Salt & Confit Rosemary Focaccia (Vegan)',
        region: 'Liguria',
        category: ['antipasti-salads'],
        subcategory: 'Rosemary Focaccia',
        tags: ['vegan', 'nut-free'],
        description: 'Crisp-golden dimpled sourdough focaccia baked with fresh garden rosemary sprigs and Sicilian olive oil dip.',
        price: 230,
        isAvailable: true,
        components: [{ name: 'Warm Focaccia', quantity: '4 squares', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        image: BRAND_ASSETS.cafeBakeryShowcase,
        images: [BRAND_ASSETS.cafeBakeryShowcase],
        totalSold: 910,
      },
      {
        id: 'tbn-tiramisu',
        name: 'Classic Espresso Mascarpone Tiramisu',
        region: 'Veneto',
        category: ['italian-desserts'],
        subcategory: 'Artisan Tiramisu',
        tags: ['vegetarian', 'egg', 'nut-free'],
        description: 'Ladyfingers steeped in single-origin espresso layered with whipped mascarpone zabaglione and bitter Valrhona cocoa.',
        price: 260,
        isAvailable: true,
        components: [{ name: 'Tiramisu Portion', quantity: '180g', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        image: BRAND_ASSETS.cafeBakeryShowcase,
        images: [BRAND_ASSETS.cafeBakeryShowcase],
        totalSold: 1090,
      },
      {
        id: 'tbn-sicilian-spritz',
        name: 'Blood Orange & Rosemary Sicilian Spritz',
        region: 'Sicily',
        category: ['italian-desserts'],
        subcategory: 'Sicilian Spritz',
        tags: ['vegan', 'gluten-free', 'low-oil', 'nut-free'],
        description: 'Sparkling blood orange juice shaken with crushed rosemary sprigs, botanical bitters, and Sicilian lemon zest.',
        price: 190,
        isAvailable: true,
        components: [{ name: 'Tall Spritz Glass', quantity: '300ml', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        image: BRAND_ASSETS.cafeBakeryShowcase,
        images: [BRAND_ASSETS.cafeBakeryShowcase],
        totalSold: 830,
      },
    ],
  },
];
