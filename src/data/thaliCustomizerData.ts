import { BRAND_ASSETS } from '../utils/brandAssets';
import type { CoreDietaryTagId } from '../components/menu/DietaryBadgeTag';

export type ThaliSlotKey = 'bread' | 'dal' | 'sabzi' | 'dessert';

export type ThaliRegionPreset = 'Rajasthan' | 'Gujarat' | 'Punjab' | 'Maharashtra';

export interface ThaliSlotOption {
  id: string;
  slot: ThaliSlotKey;
  region: ThaliRegionPreset;
  name: string;
  description: string;
  priceDelta: number;
}

export interface ThaliPortionOption {
  id: 'light' | 'standard' | 'royal';
  label: string;
  servingNote: string;
  priceDelta: number;
}

export interface DailySpecialThali {
  id: string;
  name: string;
  region: ThaliRegionPreset | 'Uttar Pradesh' | 'Kerala';
  subtitle: string;
  image: string;
  basePrice: number;
  servingWindow: string;
  dietaryLine: string;
  dietaryTags: CoreDietaryTagId[];
  defaultSelections: Record<ThaliSlotKey, string>;
}

export const THALI_REGIONAL_BREADS: ThaliSlotOption[] = [
  {
    id: 'bread-baati',
    slot: 'bread',
    region: 'Rajasthan',
    name: 'Roasted Dal Baati (2 pcs)',
    description: 'Whole-wheat spheres baked over embers and brushed with cow ghee',
    priceDelta: 0,
  },
  {
    id: 'bread-bajra-rotla',
    slot: 'bread',
    region: 'Gujarat',
    name: 'Hand-Patted Bajra Rotla',
    description: 'Warm pearl-millet flatbread with light white butter',
    priceDelta: 15,
  },
  {
    id: 'bread-makki-roti',
    slot: 'bread',
    region: 'Punjab',
    name: 'Makki di Roti (2 pcs)',
    description: 'Golden stone-ground cornmeal griddle bread',
    priceDelta: 20,
  },
  {
    id: 'bread-jowar-bhakri',
    slot: 'bread',
    region: 'Maharashtra',
    name: 'Jowar Bhakri (2 pcs)',
    description: 'Soft gluten-free sorghum flatbread made fresh to order',
    priceDelta: 15,
  },
  {
    id: 'bread-ghee-phulka',
    slot: 'bread',
    region: 'Rajasthan',
    name: 'Whole-Wheat Ghee Phulka (3 pcs)',
    description: 'Feather-light puffed chapatis brushed with A2 ghee',
    priceDelta: 0,
  },
];

export const THALI_REGIONAL_DALS: ThaliSlotOption[] = [
  {
    id: 'dal-panchmel',
    slot: 'dal',
    region: 'Rajasthan',
    name: 'Panchmel Five-Lentil Dal',
    description: 'Slow-simmered lentils tempered with cumin and asafoetida',
    priceDelta: 0,
  },
  {
    id: 'dal-khatti-meethi',
    slot: 'dal',
    region: 'Gujarat',
    name: 'Khatti Meethi Tuvar Dal',
    description: 'Sweet-tangy pigeon-pea dal balanced with kokum and jaggery',
    priceDelta: 0,
  },
  {
    id: 'dal-punjabi-tadka',
    slot: 'dal',
    region: 'Punjab',
    name: 'Sattvic Yellow Dal Tadka',
    description: 'Creamy moong and toor dal finished with ginger-tomato tempering',
    priceDelta: 15,
  },
  {
    id: 'dal-varan',
    slot: 'dal',
    region: 'Maharashtra',
    name: 'Varan Toop',
    description: 'Comforting turmeric moong dal topped with warm pure ghee',
    priceDelta: 0,
  },
];

export const THALI_REGIONAL_SABZIS: ThaliSlotOption[] = [
  {
    id: 'sabzi-gatte',
    slot: 'sabzi',
    region: 'Rajasthan',
    name: 'Gatte ki Sabzi',
    description: 'Gram-flour dumplings simmered in spiced curd gravy',
    priceDelta: 20,
  },
  {
    id: 'sabzi-undhiyu',
    slot: 'sabzi',
    region: 'Gujarat',
    name: 'Surti Undhiyu',
    description: 'Seasonal winter vegetables slow-braised with coconut and herbs',
    priceDelta: 30,
  },
  {
    id: 'sabzi-sarson-saag',
    slot: 'sabzi',
    region: 'Punjab',
    name: 'Sarson da Saag',
    description: 'Slow-cooked mustard greens seasoned with fresh ginger and ghee',
    priceDelta: 25,
  },
  {
    id: 'sabzi-bharli-vangi',
    slot: 'sabzi',
    region: 'Maharashtra',
    name: 'Bharli Vangi',
    description: 'Baby aubergines stuffed with roasted peanut and sesame masala',
    priceDelta: 20,
  },
];

export const THALI_REGIONAL_DESSERTS: ThaliSlotOption[] = [
  {
    id: 'dessert-churma',
    slot: 'dessert',
    region: 'Rajasthan',
    name: 'Almond Churma Ladoo',
    description: 'Crumbled roasted wheat sweetened with jaggery and cardamom',
    priceDelta: 0,
  },
  {
    id: 'dessert-shrikhand',
    slot: 'dessert',
    region: 'Gujarat',
    name: 'Saffron Elaichi Shrikhand',
    description: 'Chilled hung curd infused with saffron strands and pistachios',
    priceDelta: 20,
  },
  {
    id: 'dessert-phirni',
    slot: 'dessert',
    region: 'Punjab',
    name: 'Kesar Rice Phirni',
    description: 'Silky stone-ground rice pudding topped with slivered almonds',
    priceDelta: 20,
  },
  {
    id: 'dessert-puran-poli',
    slot: 'dessert',
    region: 'Maharashtra',
    name: 'Mini Puran Poli',
    description: 'Warm sweet lentil flatbread glazed with pure ghee and nutmeg',
    priceDelta: 25,
  },
];

export const THALI_SLOT_OPTIONS: Record<ThaliSlotKey, ThaliSlotOption[]> = {
  bread: THALI_REGIONAL_BREADS,
  dal: THALI_REGIONAL_DALS,
  sabzi: THALI_REGIONAL_SABZIS,
  dessert: THALI_REGIONAL_DESSERTS,
};

export const THALI_PORTION_OPTIONS: ThaliPortionOption[] = [
  { id: 'light', label: 'Light Thali', servingNote: 'Ideal for one light appetite', priceDelta: -30 },
  { id: 'standard', label: 'Standard Thali', servingNote: 'Balanced full meal', priceDelta: 0 },
  { id: 'royal', label: 'Royal Feast', servingNote: 'Extra bread, sabzi & sweet', priceDelta: 75 },
];

export const THALI_REGION_PRESETS: Record<
  ThaliRegionPreset,
  { label: string; selections: Record<ThaliSlotKey, string> }
> = {
  Rajasthan: {
    label: 'Rajasthan',
    selections: {
      bread: 'bread-baati',
      dal: 'dal-panchmel',
      sabzi: 'sabzi-gatte',
      dessert: 'dessert-churma',
    },
  },
  Gujarat: {
    label: 'Gujarat',
    selections: {
      bread: 'bread-bajra-rotla',
      dal: 'dal-khatti-meethi',
      sabzi: 'sabzi-undhiyu',
      dessert: 'dessert-shrikhand',
    },
  },
  Punjab: {
    label: 'Punjab',
    selections: {
      bread: 'bread-makki-roti',
      dal: 'dal-punjabi-tadka',
      sabzi: 'sabzi-sarson-saag',
      dessert: 'dessert-phirni',
    },
  },
  Maharashtra: {
    label: 'Maharashtra',
    selections: {
      bread: 'bread-jowar-bhakri',
      dal: 'dal-varan',
      sabzi: 'sabzi-bharli-vangi',
      dessert: 'dessert-puran-poli',
    },
  },
};

export const DAILY_SPECIAL_SATTVIC_THALIS: DailySpecialThali[] = [
  {
    id: 'daily-special-marwari-thali',
    name: 'Marwari Royal Baati Thali',
    region: 'Rajasthan',
    subtitle: 'Ember-baked wheat baati, panchmel dal, gatte ki sabzi & almond churma',
    image: BRAND_ASSETS.thaliHero,
    basePrice: 260,
    servingWindow: 'All Day',
    dietaryLine: 'Sattvic · No Onion or Garlic',
    dietaryTags: ['jain'],
    defaultSelections: THALI_REGION_PRESETS.Rajasthan.selections,
  },
  {
    id: 'daily-special-gujarati-thali',
    name: 'Kathiyawadi Utsav Thali',
    region: 'Gujarat',
    subtitle: 'Hand-patted bajra rotla, Surti undhiyu, khatti meethi dal & saffron shrikhand',
    image: BRAND_ASSETS.gujaratThali,
    basePrice: 275,
    servingWindow: 'Lunch & Dinner',
    dietaryLine: 'Sattvic · Jain & Millet Option',
    dietaryTags: ['jain', 'gluten-free'],
    defaultSelections: THALI_REGION_PRESETS.Gujarat.selections,
  },
  {
    id: 'daily-special-punjabi-thali',
    name: 'Amritsari Sattvic Harvest Thali',
    region: 'Punjab',
    subtitle: 'Stone-ground makki di roti, slow-simmered sarson da saag, dal tadka & kesar phirni',
    image: BRAND_ASSETS.banarasiThali,
    basePrice: 285,
    servingWindow: 'Chef Special',
    dietaryLine: 'Sattvic · Pure Cow Ghee',
    dietaryTags: ['gluten-free'],
    defaultSelections: THALI_REGION_PRESETS.Punjab.selections,
  },
  {
    id: 'daily-special-konkani-vegan-thali',
    name: 'Konkani Coastal Plant-Based Thali',
    region: 'Maharashtra',
    subtitle: 'Jowar bhakri, varan dal, peanut bharli vangi & coconut-jaggery modak in cold-pressed oil',
    image: BRAND_ASSETS.southSadya,
    basePrice: 270,
    servingWindow: 'All Day',
    dietaryLine: '100% Plant-Based · Dairy-Free',
    dietaryTags: ['vegan', 'gluten-free', 'jain'],
    defaultSelections: THALI_REGION_PRESETS.Maharashtra.selections,
  },
];

export const FEATURED_INDIAN_STATES: readonly ThaliRegionPreset[] = [
  'Rajasthan',
  'Gujarat',
  'Punjab',
  'Maharashtra',
];

export function computeCustomThaliTotal(
  basePrice: number,
  selections: Record<ThaliSlotKey, string>,
  portionId: ThaliPortionOption['id']
): number {
  const portion = THALI_PORTION_OPTIONS.find((p) => p.id === portionId);
  const slotTotal = (Object.keys(THALI_SLOT_OPTIONS) as ThaliSlotKey[]).reduce((sum, key) => {
    const match = THALI_SLOT_OPTIONS[key].find((opt) => opt.id === selections[key]);
    return sum + (match?.priceDelta || 0);
  }, 0);
  return Math.max(99, basePrice + slotTotal + (portion?.priceDelta || 0));
}
