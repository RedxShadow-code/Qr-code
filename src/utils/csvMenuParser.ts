import { Dish } from '../data/menuData';

/**
 * Menu CSV Importer & Exporter Utility
 * Enables high-speed batch management for restaurant menus
 */

export interface ParsedCsvDish {
  name: string;
  category: string;
  subcategory?: string;
  price: number;
  description: string;
  spiceLevel?: 'Mild' | 'Medium' | 'Spicy';
  tags: string[];
  region?: string;
  isAvailable: boolean;
  image?: string;
  isValid: boolean;
  validationError?: string;
}

const CSV_HEADERS = [
  'Dish Name',
  'Category',
  'Subcategory',
  'Price (INR)',
  'Description',
  'Spice Level',
  'Dietary Tags',
  'Region',
  'Availability',
  'Image URL'
];

/**
 * Generates a clean CSV string for a sample template
 */
export function generateSampleCsvTemplate(): string {
  const sampleRows = [
    [
      'Royal Rajasthani Thali',
      'main-course',
      'Royal Thali & Platters',
      '450',
      'Authentic Dal Baati Churma, Ker Sangri, and Gatte ki Sabzi prepared in pure desi cow ghee.',
      'Medium',
      'no-onion-garlic, vegan',
      'Rajasthan',
      'TRUE',
      '/images/sattvic_thali_hero_1782735771765.jpg'
    ],
    [
      'Kesariya Thandai',
      'beverages',
      'Ayurvedic Elixirs & Chaas',
      '180',
      'Cooling summer nectar infused with crushed almonds, wild fennel, saffron and green cardamom.',
      'Mild',
      'gluten-free, no-onion-garlic',
      'Uttar Pradesh',
      'TRUE',
      '/images/sattvic_saffron_beverage_1782735803169.jpg'
    ],
    [
      'Steamed Kanchipuram Idli',
      'breakfast',
      'Classic Dosa & Idli',
      '220',
      'Heritage fermented rice-lentil steamed cakes tempered with cumin, whole pepper and curry leaves.',
      'Mild',
      'gluten-free, vegan, no-onion-garlic',
      'Tamil Nadu',
      'TRUE',
      '/images/sattvic_kitchen_atmosphere_1782735786161.jpg'
    ]
  ];

  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  
  const headerLine = CSV_HEADERS.map(escapeCell).join(',');
  const dataLines = sampleRows.map(row => row.map(escapeCell).join(','));
  
  return [headerLine, ...dataLines].join('\n');
}

/**
 * Exports dishes to a downloadable CSV string
 */
export function exportDishesToCsv(dishes: Dish[]): string {
  const escapeCell = (val: string | number | undefined | null) => {
    if (val === undefined || val === null) return '""';
    const str = String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headerLine = CSV_HEADERS.map(h => escapeCell(h)).join(',');
  
  const dataLines = dishes.map(dish => {
    const cat = Array.isArray(dish.category) ? dish.category[0] || 'main-course' : String(dish.category);
    const tags = Array.isArray(dish.tags) ? dish.tags.join(', ') : '';
    const isAvail = dish.isAvailable !== false ? 'TRUE' : 'FALSE';

    return [
      escapeCell(dish.name),
      escapeCell(cat),
      escapeCell(dish.subcategory || ''),
      escapeCell(dish.price),
      escapeCell(dish.description),
      escapeCell(dish.spiceLevel || 'Medium'),
      escapeCell(tags),
      escapeCell(dish.region || 'India'),
      escapeCell(isAvail),
      escapeCell(dish.image || '')
    ].join(',');
  });

  return [headerLine, ...dataLines].join('\n');
}

/**
 * Parses raw CSV string into validated dish objects
 */
export function parseMenuCsv(csvContent: string): {
  items: ParsedCsvDish[];
  totalRows: number;
  validCount: number;
  errorCount: number;
} {
  const lines = csvContent
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  if (lines.length <= 1) {
    return { items: [], totalRows: 0, validCount: 0, errorCount: 0 };
  }

  // Parse CSV line taking quotes into account
  const parseLine = (text: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        if (inQuotes && text[i + 1] === '"') {
          cur += '"';
          i++; // skip next quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(cur.trim());
    return result;
  };

  // Skip header line
  const rows = lines.slice(1);
  const items: ParsedCsvDish[] = [];

  for (let i = 0; i < rows.length; i++) {
    const cols = parseLine(rows[i]);
    const name = cols[0] || '';
    const category = cols[1] || '';
    const subcategory = cols[2] || '';
    const priceRaw = cols[3] || '0';
    const description = cols[4] || '';
    const spiceRaw = cols[5] || 'Medium';
    const tagsRaw = cols[6] || '';
    const region = cols[7] || 'India';
    const availRaw = cols[8] || 'TRUE';
    const image = cols[9] || '';

    // Validation
    let isValid = true;
    let validationError = '';

    if (!name || name.trim().length < 2) {
      isValid = false;
      validationError = 'Dish name is required (min 2 chars).';
    }

    const price = parseFloat(priceRaw.replace(/[^0-9.]/g, ''));
    if (isNaN(price) || price <= 0) {
      isValid = false;
      validationError = 'Valid price greater than 0 is required.';
    }

    let spiceLevel: 'Mild' | 'Medium' | 'Spicy' = 'Medium';
    const lowerSpice = spiceRaw.toLowerCase();
    if (lowerSpice.includes('mild')) spiceLevel = 'Mild';
    else if (lowerSpice.includes('spic') || lowerSpice.includes('hot')) spiceLevel = 'Spicy';

    const tags = tagsRaw
      .split(/[,;|]/)
      .map(t => t.trim().toLowerCase().replace(/\s+/g, '-'))
      .filter(t => t.length > 0);

    const isAvailable = availRaw.toUpperCase() !== 'FALSE' && availRaw !== '0';

    items.push({
      name,
      category: category.toLowerCase().replace(/\s+/g, '-'),
      subcategory,
      price: isNaN(price) ? 0 : price,
      description,
      spiceLevel,
      tags: tags.length > 0 ? tags : ['no-onion-garlic'],
      region,
      isAvailable,
      image: image || undefined,
      isValid,
      validationError: isValid ? undefined : validationError
    });
  }

  const validCount = items.filter(i => i.isValid).length;
  const errorCount = items.length - validCount;

  return {
    items,
    totalRows: items.length,
    validCount,
    errorCount
  };
}
