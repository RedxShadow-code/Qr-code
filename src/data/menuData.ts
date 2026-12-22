import { BRAND_ASSETS } from '../utils/brandAssets';

export interface FoodComponent {
  name: string;
  quantity: string;
  weight?: string;
  adjustable: boolean;
  extraPrice?: number;
}

export interface DishVariant {
  id: string;
  name: string; // e.g. "Regular (2 Baati)", "Royal Feast (4 Baati)", "Half", "Full"
  price: number;
  description?: string; // e.g. "Single portion", "Serves 2-3"
}

export interface DishAddon {
  id: string;
  name: string; // e.g. "Extra A2 Bilona Cow Ghee", "Extra Churma Ladoo", "Jain Preparation"
  price: number;
  isDefault?: boolean;
  isAvailable?: boolean;
}

export interface Dish {
  id: string;
  name: string;
  region: string;
  category: string[]; // 'breakfast', 'main-course', 'snacks-starters', 'sweets', 'beverages'
  subcategory?: string; // e.g. 'Royal Thali & Platters', 'Regional Curries & Sabzis', 'Sacred Rice & Grains', 'Tiffins & Crepes'
  tags: string[]; // 'no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free', 'nut-free', 'low-oil'
  description: string;
  price: number;
  components: FoodComponent[];
  hasSpiceLevel: boolean;
  hasSweetnessLevel: boolean;
  isAvailable?: boolean; // Real-time toggle: true = in stock, false = sold out
  isActive?: boolean; // Active/Inactive toggle: true = visible on customer menu, false = hidden from customers
  spiceLevel?: 'Mild' | 'Medium' | 'Spicy';
  image?: string | null;
  images?: string[];
  soldThisMonth?: number;
  soldPrevMonth?: number;
  totalSold?: number;
  stockCount?: number; // Portions remaining in kitchen
  lowStockThreshold?: number; // Warning threshold (default e.g. 5 portions)
  isSignature?: boolean; // Chef's signature or highlight dish
  prepTime?: string | number; // Average culinary preparation duration (e.g. '15 mins' or 15)
  mealShift?: 'all' | 'breakfast' | 'lunch' | 'snacks' | 'dinner'; // Automated daypart scheduling
  variants?: DishVariant[]; // Portion sizes e.g. Half / Full, Regular / Royal
  addons?: DishAddon[]; // Optional add-ons e.g. Extra Ghee, Extra Chutney
  displayOrder?: number; // Custom sorting order within category/menu
}

export type MealShiftType = 'all' | 'breakfast' | 'lunch' | 'snacks' | 'dinner';

export interface MealShiftInfo {
  id: MealShiftType;
  label: string;
  hindiLabel: string;
  timeRange: string;
  startHour: number;
  endHour: number;
  icon: string;
}

export const MEAL_SHIFTS: MealShiftInfo[] = [
  { id: 'all', label: 'All Day Specialties', hindiLabel: 'सर्वकालिक विशेष', timeRange: '07:00 - 23:30', startHour: 7, endHour: 24, icon: '🌟' },
  { id: 'breakfast', label: 'Morning Breakfast', hindiLabel: 'प्रातःकालीन नाश्ता', timeRange: '07:00 - 11:30', startHour: 7, endHour: 11, icon: '🌅' },
  { id: 'lunch', label: 'Royal Midday Lunch', hindiLabel: 'मध्याह्न राजसी भोजन', timeRange: '12:00 - 16:00', startHour: 12, endHour: 16, icon: '☀️' },
  { id: 'snacks', label: 'Evening Chai & Snacks', hindiLabel: 'सायंकालीन अल्पाहार', timeRange: '16:00 - 19:00', startHour: 16, endHour: 19, icon: '☕' },
  { id: 'dinner', label: 'Evening Sattvic Dinner', hindiLabel: 'सांध्यकालीन सात्विक भोजन', timeRange: '19:00 - 23:30', startHour: 19, endHour: 24, icon: '🌙' },
];

/**
 * Returns the currently active meal shift based on the customer's local hour
 */
export function getCurrentMealShift(date: Date = new Date()): MealShiftType {
  const hours = date.getHours();
  if (hours >= 7 && hours < 11) return 'breakfast';
  if (hours >= 11 && hours < 16) return 'lunch';
  if (hours >= 16 && hours < 19) return 'snacks';
  if (hours >= 19 && hours < 24) return 'dinner';
  return 'all';
}

export interface MenuCategoryMeta {
  id: string;
  name: string;
  hindiName?: string;
  description?: string;
  subcategories: string[];
  isAvailable?: boolean; // Real-time toggle: true = in stock, false = sold out
  displayOrder?: number; // Custom sorting sequence
}

export const MENU_CATEGORIES_META: MenuCategoryMeta[] = [
  {
    id: 'main-course',
    name: 'Main Course & Royal Thalis',
    hindiName: 'मुख्य भोजन एवं राजसी थाली',
    description: 'Slow-simmered regional curries, authentic prana-infused grain platters, and traditional thalis prepared in pure cow ghee.',
    subcategories: ['Royal Thali & Platters', 'Regional Curries & Sabzis', 'Sacred Rice & Grains', 'Poori & Breads']
  },
  {
    id: 'breakfast',
    name: 'Morning Breakfast & Tiffins',
    hindiName: 'प्रातःकालीन नाश्ता एवं टिफिन',
    description: 'Freshly steamed fermented lentil cakes, crisp golden crepes, and energizing morning prana preparations.',
    subcategories: ['Tiffins & Crepes', 'Poori & Breads', 'Steamed Savouries', 'Vrat & Fasting Specials', 'Sacred Rice & Grains']
  },
  {
    id: 'snacks-starters',
    name: 'Snacks & Starters',
    hindiName: 'अल्पाहार एवं शुरुआत',
    description: 'Crisp hand-cut savouries, soothing warm digestive broths, and stone-ground heritage chutneys.',
    subcategories: ['Crispy Snacks', 'Warm Soups & Broths', 'Steamed Savouries', 'Chutneys & Accompaniments', 'Vrat & Fasting Specials']
  },
  {
    id: 'sweets',
    name: 'Artisan Sweets & Desserts',
    hindiName: 'पारंपरिक मिष्ठान एवं रबड़ी',
    description: 'Sacred temple offerings, date-palm jaggery confections, and caramelized clay-pot delicacies.',
    subcategories: ['Traditional Rabdi Sweets', 'Cottage Cheese Sweets', 'Yogurt & Puddings', 'Stuffed Sweet Breads']
  },
  {
    id: 'beverages',
    name: 'Divine Beverages & Elixirs',
    hindiName: 'दिव्य पेय एवं पाचक रस',
    description: 'Digestive herb-infused coolers, saffron-scented clotted milk, and traditional brass-filtered coffees.',
    subcategories: ['Spiced Milk & Elixirs', 'Digestives & Coolers', 'Artisan Brews']
  }
];

export const menuData: Dish[] = [
  {
    id: 'dal-baati-churma',
    name: 'Dal Baati Churma',
    region: 'Rajasthan',
    category: ['main-course'],
    subcategory: 'Royal Thali & Platters',
    tags: ['no-onion-garlic', 'jain-friendly', 'nut-free'],
    description: 'Slow-cooked lentils with baked wheat dumplings and churma, finished with pure ghee',
    price: 220,
    isAvailable: true,
    variants: [
      { id: 'v-reg', name: 'Regular Thali (2 Baati)', price: 220, description: 'Standard single serving with Dal & Churma' },
      { id: 'v-royal', name: 'Royal Heritage Thali (4 Baati + Gatte)', price: 310, description: 'Grand feast with extra Churma & Kadhi' }
    ],
    addons: [
      { id: 'a-ghee', name: 'Extra Bilona A2 Desi Cow Ghee (40ml)', price: 35 },
      { id: 'a-churma', name: 'Extra Rose Petal Churma Bowl', price: 45 },
      { id: 'a-jain', name: 'Jain Friendly (No Root Veg)', price: 0 }
    ],
    components: [
      { name: 'Dal', quantity: '1 bowl', weight: '250ml', adjustable: true, extraPrice: 30 },
      { name: 'Baati', quantity: '3 pieces', adjustable: true, extraPrice: 20 },
      { name: 'Churma', quantity: '1 portion', weight: '80g', adjustable: false },
      { name: 'Pure ghee', quantity: 'accompaniment', adjustable: false },
      { name: 'Pickle', quantity: '1 portion', adjustable: false },
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'ghevar',
    name: 'Ghevar',
    region: 'Rajasthan',
    category: ['sweets'],
    subcategory: 'Traditional Rabdi Sweets',
    tags: ['no-onion-garlic'],
    description: 'Traditional Rajasthani sweet disc made of flour, soaked in sugar syrup, and topped with rabdi',
    price: 150,
    isAvailable: true,
    components: [
      { name: 'Ghevar Disc', quantity: '1 piece', adjustable: false },
      { name: 'Saffron Rabdi', quantity: '1 scoop', weight: '50g', adjustable: true, extraPrice: 40 },
      { name: 'Dry Fruits', quantity: 'garnish', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'ker-sangri-sabzi',
    name: 'Ker Sangri Sabzi',
    region: 'Rajasthan',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'jain-friendly', 'nut-free'],
    description: 'Dry, spiced preparation of ker berries and sangri beans with yogurt and dry spices',
    price: 190,
    isAvailable: true,
    components: [
      { name: 'Ker Sangri', quantity: '1 portion', weight: '200g', adjustable: false },
      { name: 'Ghee Roti', quantity: '2 pieces', adjustable: true, extraPrice: 15 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'pesarattu',
    name: 'Pesarattu',
    region: 'Andhra Pradesh',
    category: ['breakfast'],
    subcategory: 'Tiffins & Crepes',
    tags: ['no-onion-garlic', 'vegan', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Nutritious green moong crepe served with ginger and coconut chutneys',
    price: 120,
    isAvailable: true,
    components: [
      { name: 'Pesarattu Crepe', quantity: '2 pieces', adjustable: true, extraPrice: 40 },
      { name: 'Allam Pachadi (Ginger)', quantity: '1 cup', adjustable: false },
      { name: 'Coconut Chutney', quantity: '1 cup', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.kitchen,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'gongura-pachadi',
    name: 'Gongura Pachadi',
    region: 'Andhra Pradesh',
    category: ['snacks-starters'],
    subcategory: 'Chutneys & Accompaniments',
    tags: ['no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Tangy and spicy chutney made from sorrel leaves, tempered with mustard and cumin',
    price: 60,
    isAvailable: true,
    components: [
      { name: 'Gongura Chutney', quantity: '1 bowl', weight: '100g', adjustable: false },
      { name: 'Steamed Rice', quantity: '1 cup', adjustable: true, extraPrice: 30 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'pulihora',
    name: 'Pulihora (Tamarind Rice)',
    region: 'Andhra Pradesh',
    category: ['main-course'],
    subcategory: 'Sacred Rice & Grains',
    tags: ['no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free'],
    description: 'Tangy tamarind rice tempered with peanuts, curry leaves, and green chilies',
    price: 110,
    isAvailable: true,
    components: [
      { name: 'Tamarind Rice', quantity: '1 plate', weight: '350g', adjustable: false },
      { name: 'Curd Rice', quantity: '1 cup', adjustable: true, extraPrice: 30 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'thandai',
    name: 'Thandai',
    region: 'Uttar Pradesh',
    category: ['beverages'],
    subcategory: 'Spiced Milk & Elixirs',
    tags: ['no-onion-garlic', 'gluten-free'],
    description: 'Chilled spiced milk flavored with rose petals, saffron, fennel, and dry fruits',
    price: 90,
    isAvailable: true,
    variants: [
      { id: 'v-kulhad', name: 'Clay Kulhad Glass (250ml)', price: 90, description: 'Traditional chilled earthen tumbler' },
      { id: 'v-pitcher', name: 'Royal Kesar Pitcher (500ml)', price: 160, description: 'Double portion with extra crushed pistachios' }
    ],
    addons: [
      { id: 'a-malai', name: 'Extra Clotted Malai Rabdi Layer', price: 30 }
    ],
    components: [
      { name: 'Spiced Milk', quantity: '1 glass', weight: '300ml', adjustable: false },
      { name: 'Almond flakes', quantity: 'garnish', adjustable: true, extraPrice: 15 }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'bedmi-poori',
    name: 'Bedmi Poori with Aloo Sabzi',
    region: 'Uttar Pradesh',
    category: ['breakfast'],
    subcategory: 'Poori & Breads',
    tags: ['no-onion-garlic', 'nut-free'],
    description: 'Crispy, lentil-stuffed whole wheat pooris served with spicy potato gravy (no onion, no garlic)',
    price: 130,
    isAvailable: true,
    components: [
      { name: 'Bedmi Poori', quantity: '4 pieces', adjustable: true, extraPrice: 20 },
      { name: 'Aloo Sabzi', quantity: '1 bowl', weight: '200g', adjustable: false },
      { name: 'Sattu Halwa', quantity: '1 small cup', adjustable: true, extraPrice: 30 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.banarasiThali,
    images: [
      BRAND_ASSETS.banarasiThali,
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'tehri',
    name: 'Awadhi Tehri',
    region: 'Uttar Pradesh',
    category: ['main-course'],
    subcategory: 'Sacred Rice & Grains',
    tags: ['no-onion-garlic', 'gluten-free', 'nut-free'],
    description: 'Fragrant one-pot yellow rice cooked with seasonal vegetables and traditional spices',
    price: 150,
    isAvailable: true,
    components: [
      { name: 'Tehri Rice', quantity: '1 plate', weight: '400g', adjustable: false },
      { name: 'Boondi Raita', quantity: '1 bowl', weight: '150ml', adjustable: true, extraPrice: 25 },
      { name: 'Roasted Papad', quantity: '1 piece', adjustable: true, extraPrice: 10 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'dhokla',
    name: 'Khaman Dhokla',
    region: 'Gujarat',
    category: ['breakfast', 'snacks-starters'],
    subcategory: 'Steamed Savouries',
    tags: ['no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Spongy steamed gram flour cakes tempered with mustard seeds and green chilies',
    price: 80,
    isAvailable: true,
    components: [
      { name: 'Dhokla', quantity: '4 pieces', adjustable: true, extraPrice: 15 },
      { name: 'Green Mint Chutney', quantity: '1 cup', adjustable: false },
      { name: 'Fried Chilies', quantity: 'accompaniment', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'undhiyu',
    name: 'Surati Undhiyu',
    region: 'Gujarat',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'jain-friendly', 'nut-free'],
    description: 'Seasonal vegetable casserole cooked upside down in earthen pots with fenugreek dumplings',
    price: 180,
    isAvailable: true,
    variants: [
      { id: 'v-undhiyu-mini', name: 'Light Thali (3 Pooris)', price: 155, description: 'Light solo meal with Undhiyu & Mint Chutney' },
      { id: 'v-undhiyu-reg', name: 'Standard Gujarati Platter', price: 180, description: 'Signature 4 Pooris, Undhiyu & Shrikhand' },
      { id: 'v-undhiyu-royal', name: 'Royal Kathiyawadi Thali', price: 245, description: 'Double Undhiyu, 6 Pooris, Shrikhand & Chaas' }
    ],
    components: [
      { name: 'Undhiyu Curry', quantity: '1 portion', weight: '300g', adjustable: false },
      { name: 'Puri', quantity: '4 pieces', adjustable: true, extraPrice: 20 },
      { name: 'Shrikhand', quantity: '1 portion', weight: '80g', adjustable: true, extraPrice: 40 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.gujaratThali,
    images: [
      BRAND_ASSETS.gujaratThali,
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'aam-panna',
    name: 'Aam Panna',
    region: 'Gujarat',
    category: ['beverages'],
    subcategory: 'Digestives & Coolers',
    tags: ['no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Refreshing summer drink made from boiled green mangoes, mint, and roasted cumin',
    price: 70,
    isAvailable: true,
    components: [
      { name: 'Green Mango Pulp', quantity: '1 glass', weight: '250ml', adjustable: false },
      { name: 'Mint Sprig', quantity: 'garnish', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'filter-coffee',
    name: 'Kumbakonam Filter Coffee',
    region: 'Tamil Nadu',
    category: ['beverages'],
    subcategory: 'Artisan Brews',
    tags: ['no-onion-garlic', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Frothy, chicory-blended south Indian coffee brewed in traditional brass filters',
    price: 50,
    isAvailable: true,
    components: [
      { name: 'Filter Coffee', quantity: '1 tumbler', weight: '150ml', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'pongal',
    name: 'Ven Pongal',
    region: 'Tamil Nadu',
    category: ['breakfast'],
    subcategory: 'Sacred Rice & Grains',
    tags: ['no-onion-garlic', 'jain-friendly', 'gluten-free'],
    description: 'Comforting rice and yellow lentil dish seasoned with ghee, black pepper, and cashews',
    price: 100,
    isAvailable: true,
    components: [
      { name: 'Pongal', quantity: '1 portion', weight: '300g', adjustable: false },
      { name: 'Sambar', quantity: '1 bowl', adjustable: false },
      { name: 'Coconut Chutney', quantity: '1 cup', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.kitchen,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'rasam',
    name: 'Thakkali Rasam',
    region: 'Tamil Nadu',
    category: ['snacks-starters'],
    subcategory: 'Warm Soups & Broths',
    tags: ['no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Warm, tangy tomato soup flavored with tamarind, pepper, cumin, and coriander leaves',
    price: 70,
    isAvailable: true,
    components: [
      { name: 'Tomato Rasam', quantity: '1 bowl', weight: '250ml', adjustable: false },
      { name: 'Appalam (Papadum)', quantity: '2 pieces', adjustable: true, extraPrice: 10 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'mishti-doi',
    name: 'Kolkata Mishti Doi',
    region: 'West Bengal',
    category: ['sweets'],
    subcategory: 'Yogurt & Puddings',
    tags: ['no-onion-garlic', 'gluten-free'],
    description: 'Creamy, caramelized sweet yogurt fermented in traditional clay pots',
    price: 80,
    isAvailable: true,
    components: [
      { name: 'Sweet Curd', quantity: '1 clay pot', weight: '150g', adjustable: false },
      { name: 'Pista toppings', quantity: 'garnish', adjustable: true, extraPrice: 15 }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'sandesh',
    name: 'Nolen Gur Sandesh',
    region: 'West Bengal',
    category: ['sweets'],
    subcategory: 'Cottage Cheese Sweets',
    tags: ['no-onion-garlic', 'jain-friendly', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Soft fudge made from fresh chhena (cottage cheese) flavored with date palm jaggery',
    price: 100,
    isAvailable: true,
    components: [
      { name: 'Sandesh Pieces', quantity: '3 pieces', adjustable: true, extraPrice: 30 }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'luchi',
    name: 'Luchi with Alur Dom',
    region: 'West Bengal',
    category: ['breakfast', 'main-course'],
    subcategory: 'Poori & Breads',
    tags: ['no-onion-garlic', 'nut-free'],
    description: 'Deep-fried puffed maida breads served with rich, dry-spiced baby potato curry',
    price: 120,
    isAvailable: true,
    components: [
      { name: 'Luchi Breads', quantity: '4 pieces', adjustable: true, extraPrice: 20 },
      { name: 'Alur Dom Curry', quantity: '1 bowl', weight: '200g', adjustable: false },
      { name: 'Cholar Dal', quantity: '1 bowl', adjustable: true, extraPrice: 35 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'puran-poli',
    name: 'Puran Poli',
    region: 'Maharashtra',
    category: ['sweets', 'main-course'],
    subcategory: 'Stuffed Sweet Breads',
    tags: ['no-onion-garlic', 'nut-free'],
    description: 'Sweet whole wheat flatbread stuffed with sweet lentil and jaggery filling, layered with ghee',
    price: 140,
    isAvailable: true,
    components: [
      { name: 'Puran Poli', quantity: '2 pieces', adjustable: true, extraPrice: 60 },
      { name: 'Katachi Amti', quantity: '1 bowl', adjustable: false },
      { name: 'Milk accompaniment', quantity: '1 cup', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'sabudana-khichdi',
    name: 'Sabudana Khichdi',
    region: 'Maharashtra',
    category: ['breakfast', 'snacks-starters'],
    subcategory: 'Vrat & Fasting Specials',
    tags: ['no-onion-garlic', 'jain-friendly', 'gluten-free'],
    description: 'Chewy and light tapioca pearl pilaf cooked with roasted peanuts, potatoes, and green chilies',
    price: 110,
    isAvailable: true,
    components: [
      { name: 'Sabudana Khichdi', quantity: '1 plate', weight: '300g', adjustable: false },
      { name: 'Sweet Curd', quantity: '1 small cup', adjustable: true, extraPrice: 20 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.kitchen,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'solkadhi',
    name: 'Solkadhi',
    region: 'Maharashtra',
    category: ['beverages'],
    subcategory: 'Digestives & Coolers',
    tags: ['no-onion-garlic', 'vegan', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Tangy and soothing pink digestive drink made from kokum fruit and coconut milk',
    price: 60,
    isAvailable: true,
    components: [
      { name: 'Solkadhi Drink', quantity: '1 glass', weight: '200ml', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'makki-roti-sarson-saag',
    name: 'Makki di Roti with Sarson da Saag',
    region: 'Punjab',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'gluten-free', 'nut-free'],
    description: 'Traditional Punjabi meal of golden cornmeal flatbreads served with slow-cooked mustard greens and white butter',
    price: 210,
    isAvailable: true,
    components: [
      { name: 'Makki di Roti', quantity: '2 pieces', adjustable: true, extraPrice: 25 },
      { name: 'Sarson da Saag', quantity: '1 bowl', weight: '250g', adjustable: false },
      { name: 'Gud (Jaggery)', quantity: 'accompaniment', adjustable: false },
      { name: 'Homemade butter', quantity: 'garnish', adjustable: true, extraPrice: 15 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'lassi',
    name: 'Amritsari Lassi',
    region: 'Punjab',
    category: ['beverages'],
    subcategory: 'Spiced Milk & Elixirs',
    tags: ['no-onion-garlic', 'gluten-free', 'nut-free', 'low-oil'],
    description: 'Thick, churning yogurt-based sweet beverage topped with a generous dollop of fresh clotted cream (malai)',
    price: 80,
    isAvailable: true,
    components: [
      { name: 'Sweet Lassi', quantity: '1 tall brass glass', weight: '400ml', adjustable: false },
      { name: 'Malai/Rabdi top', quantity: 'extra rich', adjustable: true, extraPrice: 20 }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: true,
    image: BRAND_ASSETS.beverage,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.entrance,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'avial',
    name: 'Malabar Avial',
    region: 'Kerala',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'jain-friendly', 'nut-free'],
    description: 'A rich mixture of native vegetables simmered with grated coconut, yogurt, and pure coconut oil',
    price: 160,
    isAvailable: true,
    components: [
      { name: 'Avial', quantity: '1 portion', weight: '250g', adjustable: false },
      { name: 'Kerala Red Rice', quantity: '1 bowl', adjustable: true, extraPrice: 30 },
      { name: 'Malabar Parotta (Wheat)', quantity: '2 pieces', adjustable: true, extraPrice: 25 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.southSadya,
    images: [
      BRAND_ASSETS.southSadya,
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'banana-chips',
    name: 'Kerala Banana Chips',
    region: 'Kerala',
    category: ['snacks-starters'],
    subcategory: 'Crispy Snacks',
    tags: ['no-onion-garlic', 'jain-friendly', 'vegan', 'gluten-free', 'nut-free'],
    description: 'Crispy wafer-thin slices of raw plantain fried in pure cold-pressed coconut oil, lightly salted',
    price: 70,
    isAvailable: true,
    components: [
      { name: 'Banana Chips', quantity: '1 portion', weight: '120g', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.southSadya,
    images: [
      BRAND_ASSETS.southSadya,
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'bisi-bele-bath',
    name: 'Udupi Temple Bisi Bele Bath',
    region: 'Karnataka',
    category: ['main-course'],
    subcategory: 'Sacred Rice & Grains',
    tags: ['no-onion-garlic', 'jain-friendly', 'gluten-free'],
    description: 'Fragrant heritage Karnataka rice and toor dal medley slow-simmered with roasted spices, tamarind, pure cow ghee, and cashews',
    price: 145,
    isAvailable: true,
    prepTime: 16,
    components: [
      { name: 'Bisi Bele Bath', quantity: '1 bowl', weight: '320g', adjustable: false },
      { name: 'Khara Boondi & Appalam', quantity: '1 cup', adjustable: true, extraPrice: 20 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.southSadya,
    images: [
      BRAND_ASSETS.southSadya,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'temple-kanika-dalma',
    name: 'Puri Temple Kanika & Dalma',
    region: 'Odisha',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'jain-friendly', 'gluten-free'],
    description: 'Sacred Odia sweet-spiced saffron rice paired with wholesome tempered lentil & seasonal vegetable stew finished with grated coconut',
    price: 165,
    isAvailable: true,
    prepTime: 18,
    components: [
      { name: 'Sweet Kanika Rice', quantity: '1 portion', weight: '220g', adjustable: false },
      { name: 'Tempered Dalma Stew', quantity: '1 bowl', weight: '250g', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.banarasiThali,
    images: [
      BRAND_ASSETS.banarasiThali,
      BRAND_ASSETS.thaliHero
    ]
  },
  {
    id: 'hyderabadi-sarvapindi',
    name: 'Telangana Crispy Sarvapindi',
    region: 'Telangana',
    category: ['snacks-starters', 'breakfast'],
    subcategory: 'Crispy Snacks',
    tags: ['no-onion-garlic', 'vegan', 'gluten-free'],
    description: 'Savory rice-flour flatbread pan-crisp with roasted peanuts, soaked chana dal, sesame seeds, and fresh curry leaves',
    price: 95,
    isAvailable: true,
    prepTime: 12,
    components: [
      { name: 'Sarvapindi Pancakes', quantity: '2 crisp rounds', adjustable: true, extraPrice: 35 },
      { name: 'Fresh Coconut Pachadi', quantity: '1 bowl', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.gujaratThali,
    images: [
      BRAND_ASSETS.gujaratThali,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'malwa-indori-poha',
    name: 'Malwa Steamed Indori Poha',
    region: 'Madhya Pradesh',
    category: ['breakfast'],
    subcategory: 'Steamed Savouries',
    tags: ['no-onion-garlic', 'vegan', 'gluten-free', 'low-oil'],
    description: 'Feather-light flattened rice steamed over gentle aromatics, garnished with fennel, pomegranate, coriander, and crunchy sev',
    price: 85,
    isAvailable: true,
    prepTime: 10,
    components: [
      { name: 'Steamed Indori Poha', quantity: '1 plate', weight: '240g', adjustable: false },
      { name: 'Jeeravan & Crisp Ratlami Sev', quantity: 'accompaniment', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.gujaratThali,
    images: [
      BRAND_ASSETS.gujaratThali,
      BRAND_ASSETS.thaliHero
    ]
  },
  {
    id: 'sattu-litti-chokha',
    name: 'Mithila Sattu Litti & Smoky Chokha',
    region: 'Bihar',
    category: ['main-course'],
    subcategory: 'Poori & Breads',
    tags: ['no-onion-garlic', 'nut-free'],
    description: 'Charcoal-baked whole wheat balls stuffed with spiced roasted gram flour, served with ember-roasted tomato & brinjal mash in mustard oil',
    price: 155,
    isAvailable: true,
    prepTime: 18,
    components: [
      { name: 'Baked Sattu Litti', quantity: '3 pieces', adjustable: true, extraPrice: 40 },
      { name: 'Smoky Tomato-Brinjal Chokha', quantity: '1 bowl', weight: '200g', adjustable: false }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.thaliHero,
    images: [
      BRAND_ASSETS.thaliHero,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'assamese-khar-platter',
    name: 'Kamakhya Sattvic Khar & Joha Rice',
    region: 'Assam',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'vegan', 'gluten-free', 'low-oil', 'nut-free'],
    description: 'Delicate alkaline raw-papaya and black-gram preparation paired with fragrant Assamese Joha rice and roasted sesame greens',
    price: 175,
    isAvailable: true,
    prepTime: 17,
    components: [
      { name: 'Omitra Khar', quantity: '1 bowl', weight: '240g', adjustable: false },
      { name: 'Steamed Joha Rice', quantity: '1 plate', weight: '260g', adjustable: false }
    ],
    hasSpiceLevel: false,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.southSadya,
    images: [
      BRAND_ASSETS.southSadya,
      BRAND_ASSETS.kitchen
    ]
  },
  {
    id: 'garhwali-alu-gutke',
    name: 'Garhwali Aloo Gutke & Mandua Roti',
    region: 'Uttarakhand',
    category: ['main-course'],
    subcategory: 'Regional Curries & Sabzis',
    tags: ['no-onion-garlic', 'vegan', 'gluten-free', 'nut-free'],
    description: 'Mountain-grown golden potatoes tossed with crackling jakhiya seeds and roasted cumin alongside warm Himalayan ragi-millet flatbreads',
    price: 150,
    isAvailable: true,
    prepTime: 15,
    components: [
      { name: 'Jakhiya Aloo Gutke', quantity: '1 bowl', weight: '240g', adjustable: false },
      { name: 'Mandua Finger-Millet Roti', quantity: '2 pieces', adjustable: true, extraPrice: 30 }
    ],
    hasSpiceLevel: true,
    hasSweetnessLevel: false,
    image: BRAND_ASSETS.banarasiThali,
    images: [
      BRAND_ASSETS.banarasiThali,
      BRAND_ASSETS.kitchen
    ]
  }
];
