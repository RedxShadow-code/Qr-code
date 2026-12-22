/**
 * Real-time Fuzzy Search Utility for Menu Dishes
 * 
 * Provides resilient, typo-tolerant search across dish names, Hindi names,
 * culinary regions, ingredients, and dietary tags (e.g. 'vegan', 'gluten-free', 'jain').
 */

import { Dish } from '../data/menuData';

export interface FuzzySearchResult {
  dish: Dish;
  score: number;
  matchedFields: string[];
}

/**
 * Standard Levenshtein distance algorithm for typo tolerance
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          Math.min(
            matrix[i][j - 1] + 1,     // insertion
            matrix[i - 1][j] + 1      // deletion
          )
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Normalizes text: trims, lowercases, removes non-alphanumeric accents/symbols
 */
export function normalizeText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Dietary tag aliases mapping to normalize diverse diner search terms
 */
export const DIETARY_TAG_MAP: Record<string, string[]> = {
  'vegan': ['vegan', 'plant-based', 'dairy-free'],
  'gluten-free': ['gluten-free', 'glutenfree', 'gf', 'wheat-free', 'no-wheat'],
  'jain': ['jain', 'jain-friendly', 'jain-compliant', 'strict-jain'],
  'no-onion-garlic': ['no-onion-garlic', 'without-onion-garlic', 'satvik', 'sattvic', 'swaminarayan', 'pure-veg', 'vaishnav'],
  'spicy': ['spicy', 'hot', 'tikha', 'mirch', 'extra-spicy'],
  'sweet': ['sweet', 'meetha', 'mithai', 'dessert'],
  'beverage': ['drink', 'beverage', 'sharbat', 'lassi', 'chaas', 'cooler'],
  'thali': ['thali', 'platter', 'meal', 'bhojan'],
  'organic': ['organic', 'natural', 'pure', 'farm-fresh'],
  'ayurvedic': ['ayurvedic', 'healing', 'immunity', 'herbal']
};

/**
 * Checks if a word fuzzy-matches a target word allowing small edit distances
 */
function isFuzzyWordMatch(queryWord: string, targetWord: string): boolean {
  if (queryWord === targetWord) return true;
  if (targetWord.startsWith(queryWord)) return true;
  if (targetWord.includes(queryWord)) return true;

  const len = queryWord.length;
  if (len <= 2) return false;

  const maxAllowedDistance = len <= 4 ? 1 : 2;
  const dist = levenshteinDistance(queryWord, targetWord);
  return dist <= maxAllowedDistance;
}

/**
 * Searches and scores a dish against a search query
 */
export function scoreDish(dish: Dish, query: string): { score: number; matchedFields: string[] } {
  const cleanQuery = normalizeText(query);
  if (!cleanQuery) {
    return { score: 100, matchedFields: [] };
  }

  const queryWords = cleanQuery.split(/[\s,+/]+/).filter(w => w.length > 0);
  if (queryWords.length === 0) {
    return { score: 100, matchedFields: [] };
  }

  let totalScore = 0;
  const matchedFields = new Set<string>();

  // Extract searchable tokens from dish
  const nameNorm = normalizeText(dish.name);
  const hindiNorm = normalizeText((dish as any).hindiName || '');
  const descNorm = normalizeText(dish.description || '');
  const regionNorm = normalizeText(dish.region || '');
  const subcatNorm = normalizeText(dish.subcategory || '');
  const categoriesNorm = (dish.category || []).map(normalizeText);
  const tagsNorm = (dish.tags || []).map(normalizeText);
  const componentsNorm = (dish.components || []).map(c => normalizeText(c.name));

  // Check query words
  let matchedWordCount = 0;

  for (const qWord of queryWords) {
    let wordMatched = false;

    // 1. Dietary tag check with alias resolution
    for (const [canonicalTag, aliases] of Object.entries(DIETARY_TAG_MAP)) {
      if (aliases.some(alias => isFuzzyWordMatch(qWord, alias))) {
        // Does the dish have this tag?
        const hasTag = tagsNorm.some(t => t.includes(canonicalTag) || aliases.some(a => t.includes(a)));
        const matchesJain = canonicalTag === 'jain' && ((dish as any).isJain || tagsNorm.includes('jain-friendly') || tagsNorm.includes('jain'));
        const matchesGlutenFree = canonicalTag === 'gluten-free' && ((dish as any).isGlutenFree || tagsNorm.includes('gluten-free'));
        const matchesNoOnionGarlic = canonicalTag === 'no-onion-garlic' && tagsNorm.includes('no-onion-garlic');
        const matchesVegan = canonicalTag === 'vegan' && tagsNorm.includes('vegan');

        if (hasTag || matchesJain || matchesGlutenFree || matchesNoOnionGarlic || matchesVegan) {
          totalScore += 75;
          matchedFields.add(`dietary: ${canonicalTag}`);
          wordMatched = true;
        }
      }
    }

    // 2. Direct Dish Name matching
    if (nameNorm === qWord) {
      totalScore += 100;
      matchedFields.add('name: exact');
      wordMatched = true;
    } else if (nameNorm.startsWith(qWord)) {
      totalScore += 80;
      matchedFields.add('name: prefix');
      wordMatched = true;
    } else if (nameNorm.includes(qWord)) {
      totalScore += 65;
      matchedFields.add('name');
      wordMatched = true;
    } else {
      const nameWords = nameNorm.split(/\s+/);
      for (const nw of nameWords) {
        if (isFuzzyWordMatch(qWord, nw)) {
          totalScore += 50;
          matchedFields.add('name (fuzzy)');
          wordMatched = true;
          break;
        }
      }
    }

    // 3. Hindi Name matching
    if (hindiNorm) {
      if (hindiNorm.includes(qWord)) {
        totalScore += 70;
        matchedFields.add('hindi name');
        wordMatched = true;
      }
    }

    // 4. Region matching (e.g. 'Vrindavan', 'Mathura', 'Braj', 'North Indian')
    if (regionNorm) {
      if (regionNorm === qWord || regionNorm.includes(qWord) || isFuzzyWordMatch(qWord, regionNorm)) {
        totalScore += 60;
        matchedFields.add(`region: ${dish.region}`);
        wordMatched = true;
      }
    }

    // 5. Category & Subcategory matching
    if (subcatNorm && (subcatNorm.includes(qWord) || isFuzzyWordMatch(qWord, subcatNorm))) {
      totalScore += 45;
      matchedFields.add(`subcategory: ${dish.subcategory}`);
      wordMatched = true;
    }
    for (const cat of categoriesNorm) {
      if (cat.includes(qWord) || isFuzzyWordMatch(qWord, cat)) {
        totalScore += 40;
        matchedFields.add(`category: ${cat}`);
        wordMatched = true;
      }
    }

    // 6. Ingredients / Components matching
    for (const comp of componentsNorm) {
      if (comp.includes(qWord) || isFuzzyWordMatch(qWord, comp)) {
        totalScore += 35;
        matchedFields.add(`ingredient: ${comp}`);
        wordMatched = true;
      }
    }

    // 7. Description matching
    if (descNorm.includes(qWord)) {
      totalScore += 20;
      matchedFields.add('description');
      wordMatched = true;
    }

    if (wordMatched) {
      matchedWordCount++;
    }
  }

  // If multi-word search, penalize dishes that only matched a fraction of the words
  if (queryWords.length > 1) {
    const matchRatio = matchedWordCount / queryWords.length;
    if (matchRatio < 0.5) {
      totalScore = 0; // drop if less than half words matched
    } else {
      totalScore *= matchRatio;
    }
  }

  return {
    score: totalScore,
    matchedFields: Array.from(matchedFields)
  };
}

/**
 * Filter and sort dishes using real-time fuzzy search
 */
export function fuzzyFilterDishes(dishes: Dish[], query: string): Dish[] {
  if (!query || !query.trim()) {
    return dishes;
  }

  const results: FuzzySearchResult[] = [];

  for (const dish of dishes) {
    const { score, matchedFields } = scoreDish(dish, query);
    if (score > 0) {
      results.push({ dish, score, matchedFields });
    }
  }

  // Sort descending by match score
  results.sort((a, b) => b.score - a.score);

  return results.map(r => r.dish);
}
