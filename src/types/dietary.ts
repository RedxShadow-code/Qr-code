import { Dish } from '../data/menuData';

export type DietaryPreference = 'vegan' | 'gluten-free' | 'nut-free' | 'low-oil';

export interface DietaryPreferenceConfig {
  id: DietaryPreference;
  label: string;
  shortLabel: string;
  hindiLabel: string;
  description: string;
  tagline: string;
  tagKeywords: string[];
  allergenKeywords?: string[];
  icon: 'Leaf' | 'WheatOff' | 'Nut' | 'Droplets';
  themeColor: {
    activeBg: string;
    activeText: string;
    activeBorder: string;
    badgeBg: string;
    dotColor: string;
  };
}

export const DIETARY_PREFERENCES: DietaryPreference[] = [
  'vegan',
  'gluten-free',
  'nut-free',
  'low-oil'
];

export const DIETARY_PREFERENCE_CONFIGS: Record<DietaryPreference, DietaryPreferenceConfig> = {
  vegan: {
    id: 'vegan',
    label: 'Vegan',
    shortLabel: 'Vegan',
    hindiLabel: 'शाकाहारी (दुग्ध-रहित)',
    description: '100% plant-based preparation with zero dairy, curd, butter, paneer, honey, or cow ghee.',
    tagline: 'Pure plant-based & dairy-free',
    tagKeywords: ['vegan', 'plant-based', 'dairy-free'],
    icon: 'Leaf',
    themeColor: {
      activeBg: 'bg-emerald-700',
      activeText: 'text-white',
      activeBorder: 'border-emerald-800',
      badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      dotColor: 'bg-emerald-500'
    }
  },
  'gluten-free': {
    id: 'gluten-free',
    label: 'Gluten-Free',
    shortLabel: 'GF',
    hindiLabel: 'ग्लूटेन-मुक्त',
    description: 'Crafted without wheat, barley, rye, maida, semolina (sooji), or gluten cross-contact.',
    tagline: 'Wheat-free & celiac friendly',
    tagKeywords: ['gluten-free', 'grain-free', 'celiac-safe'],
    icon: 'WheatOff',
    themeColor: {
      activeBg: 'bg-amber-700',
      activeText: 'text-white',
      activeBorder: 'border-amber-800',
      badgeBg: 'bg-amber-50 text-amber-900 border-amber-200',
      dotColor: 'bg-amber-500'
    }
  },
  'nut-free': {
    id: 'nut-free',
    label: 'Nut-Free',
    shortLabel: 'Nut-Free',
    hindiLabel: 'सूखे मेवे रहित',
    description: 'Prepared in dedicated vessels without peanuts, almonds (badam), cashews (kaju), or pistachios.',
    tagline: 'Zero peanuts & tree nuts',
    tagKeywords: ['nut-free', 'peanut-free', 'tree-nut-free'],
    allergenKeywords: ['almond', 'badam', 'cashew', 'kaju', 'pistachio', 'pista', 'peanut', 'peanuts', 'moongphali', 'walnut', 'akhrot', 'dry fruits'],
    icon: 'Nut',
    themeColor: {
      activeBg: 'bg-blue-700',
      activeText: 'text-white',
      activeBorder: 'border-blue-800',
      badgeBg: 'bg-blue-50 text-blue-800 border-blue-200',
      dotColor: 'bg-blue-500'
    }
  },
  'low-oil': {
    id: 'low-oil',
    label: 'Low-Oil',
    shortLabel: 'Low-Oil',
    hindiLabel: 'अल्प-तैल युक्त',
    description: 'Slow-steamed, earthen pot simmered, broths, and cooling digestives prepared with minimal ghee or oil.',
    tagline: 'Steamed, simmered & light prana',
    tagKeywords: ['low-oil', 'oil-free', 'zero-oil', 'steamed', 'light-oil', 'diet-friendly'],
    icon: 'Droplets',
    themeColor: {
      activeBg: 'bg-teal-700',
      activeText: 'text-white',
      activeBorder: 'border-teal-800',
      badgeBg: 'bg-teal-50 text-teal-800 border-teal-200',
      dotColor: 'bg-teal-500'
    }
  }
};

/**
 * Checks if a single dish satisfies a particular dietary preference
 */
export function isDishCompliantWithPreference(dish: Dish, preference: DietaryPreference): boolean {
  if (!dish) return false;
  const tags = (dish.tags || []).map(t => t.toLowerCase().trim());
  const config = DIETARY_PREFERENCE_CONFIGS[preference];

  // Direct tag keyword match
  if (config.tagKeywords.some(k => tags.includes(k))) {
    return true;
  }

  // Dietary specific checks
  if (preference === 'nut-free') {
    // If explicitly tagged nut-free
    if (tags.includes('nut-free') || tags.includes('peanut-free')) {
      return true;
    }
    // Check if dish components, addons, description or name contain nut allergens
    const compositeText = [
      dish.name,
      dish.description,
      ...(dish.components || []).map(c => c.name),
      ...(dish.addons || []).map(a => a.name)
    ].join(' ').toLowerCase();

    const containsNut = (config.allergenKeywords || []).some(allergen => compositeText.includes(allergen));
    // If it mentions nuts, it is NOT nut-free
    if (containsNut) {
      return false;
    }
    // If tags already specify other allergens or it's tagged nut-free
    return tags.includes('nut-free');
  }

  if (preference === 'low-oil') {
    if (tags.includes('low-oil') || tags.includes('oil-free') || tags.includes('zero-oil') || tags.includes('steamed')) {
      return true;
    }
    // Steamed category items or water/broth elixirs
    if (dish.subcategory === 'Steamed Savouries' || dish.subcategory === 'Warm Soups & Broths') {
      return true;
    }
    return false;
  }

  return false;
}

/**
 * Evaluates whether a dish is compliant with all currently active dietary preferences (AND logic)
 */
export function isDishCompliant(dish: Dish, preferences: DietaryPreference[]): boolean {
  if (!preferences || preferences.length === 0) {
    return true;
  }
  return preferences.every(pref => isDishCompliantWithPreference(dish, pref));
}

/**
 * Returns an array of DietaryPreference IDs that this dish satisfies
 */
export function getDishDietaryBadges(dish: Dish): DietaryPreference[] {
  return DIETARY_PREFERENCES.filter(pref => isDishCompliantWithPreference(dish, pref));
}

// ============================================================================
// Visual Menu Dietary Label Filters (Sattvic, Vegan, Jain, Gluten-Free)
// ============================================================================

export type VisualDietaryLabelId = 'sattvic' | 'vegan' | 'jain' | 'gluten-free';

export interface VisualDietaryFilterConfig {
  id: VisualDietaryLabelId;
  label: string;
  shortDesc: string;
  tagKeywords: string[];
  badgeClass: string;
  activeButtonClass: string;
  activeBadgeHighlightClass: string;
  dotColorClass: string;
}

export const VISUAL_DIETARY_FILTER_IDS: VisualDietaryLabelId[] = [
  'sattvic',
  'vegan',
  'jain',
  'gluten-free'
];

export const VISUAL_DIETARY_FILTERS: Record<VisualDietaryLabelId, VisualDietaryFilterConfig> = {
  sattvic: {
    id: 'sattvic',
    label: 'Sattvic',
    shortDesc: 'No onion, garlic & pure prana',
    tagKeywords: ['sattvic', 'no-onion-garlic', 'no onion', 'zero-onion-garlic', 'pure-sattvic'],
    badgeClass: 'bg-saffron-light/90 text-saffron-dark border-saffron/25',
    activeButtonClass: 'bg-saffron text-white border-saffron-dark shadow-sm',
    activeBadgeHighlightClass: 'bg-saffron text-white border-saffron-dark ring-1 ring-saffron/40 shadow-2xs',
    dotColorClass: 'bg-saffron'
  },
  vegan: {
    id: 'vegan',
    label: 'Vegan',
    shortDesc: '100% plant-based, dairy-free',
    tagKeywords: ['vegan', 'plant-based', 'dairy-free'],
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    activeButtonClass: 'bg-emerald-700 text-white border-emerald-800 shadow-sm',
    activeBadgeHighlightClass: 'bg-emerald-700 text-white border-emerald-800 ring-1 ring-emerald-400 shadow-2xs',
    dotColorClass: 'bg-emerald-600'
  },
  jain: {
    id: 'jain',
    label: 'Jain',
    shortDesc: 'Zero root veg & onion/garlic',
    tagKeywords: ['jain', 'jain-friendly', 'jain-option'],
    badgeClass: 'bg-purple-50 text-purple-900 border-purple-300',
    activeButtonClass: 'bg-purple-700 text-white border-purple-800 shadow-sm',
    activeBadgeHighlightClass: 'bg-purple-700 text-white border-purple-800 ring-1 ring-purple-400 shadow-2xs',
    dotColorClass: 'bg-purple-600'
  },
  'gluten-free': {
    id: 'gluten-free',
    label: 'Gluten-Free',
    shortDesc: 'Zero wheat, maida or gluten',
    tagKeywords: ['gluten-free', 'grain-free', 'celiac-safe', 'gf'],
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    activeButtonClass: 'bg-amber-700 text-white border-amber-800 shadow-sm',
    activeBadgeHighlightClass: 'bg-amber-700 text-white border-amber-800 ring-1 ring-amber-400 shadow-2xs',
    dotColorClass: 'bg-amber-600'
  }
};

/**
 * Checks if a dish's metadata matches one of the 4 core visual dietary labels.
 */
export function matchesVisualDietaryFilter(dish: Dish, filterId: VisualDietaryLabelId): boolean {
  if (!dish) return false;
  const tags = (dish.tags || []).map((t) => String(t).toLowerCase().trim());
  const cfg = VISUAL_DIETARY_FILTERS[filterId];
  return cfg.tagKeywords.some((kw) => tags.includes(kw));
}

/**
 * Checks if a dish satisfies all active visual dietary filters (AND logic).
 */
export function matchesAllVisualDietaryFilters(dish: Dish, activeFilters: VisualDietaryLabelId[]): boolean {
  if (!activeFilters || activeFilters.length === 0) return true;
  return activeFilters.every((filterId) => matchesVisualDietaryFilter(dish, filterId));
}

/**
 * Returns ordered visual dietary label configs present on a dish's metadata.
 */
export function getDishVisualDietaryLabels(dish: Dish): VisualDietaryFilterConfig[] {
  return VISUAL_DIETARY_FILTER_IDS
    .filter((id) => matchesVisualDietaryFilter(dish, id))
    .map((id) => VISUAL_DIETARY_FILTERS[id]);
}

