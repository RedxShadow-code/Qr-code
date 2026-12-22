export interface IngredientStockItem {
  id: string;
  name: string;
  category: 'Dairy & Ghee' | 'Grains & Flours' | 'Spices & Aromatics' | 'Produce & Fresh' | 'Nuts & Dry Fruits';
  currentStock: number;
  unit: 'kg' | 'liters' | 'grams' | 'tins' | 'packs';
  minThreshold: number;       // Level below which warning is triggered
  criticalThreshold: number;  // Level below which urgent kitchen alert is triggered
  affectedDishes: string[];   // Dishes that depend on this ingredient
  lastRestocked?: string;
  supplierNotes?: string;
}

export const DEFAULT_KEY_INGREDIENTS: IngredientStockItem[] = [
  {
    id: 'desi-ghee',
    name: 'A2 Gir Cow Desi Ghee',
    category: 'Dairy & Ghee',
    currentStock: 4.5,
    unit: 'liters',
    minThreshold: 8.0,
    criticalThreshold: 3.0,
    affectedDishes: ['Shahi Rajbhog Thali', 'Dal Baati Churma', 'Moong Dal Halwa', 'Ghee Phulkas'],
    lastRestocked: '2 days ago',
    supplierNotes: 'Direct farm sourced churned bilona ghee'
  },
  {
    id: 'basmati-rice',
    name: 'Aged Kashmiri Long-Grain Basmati Rice',
    category: 'Grains & Flours',
    currentStock: 18,
    unit: 'kg',
    minThreshold: 20,
    criticalThreshold: 7,
    affectedDishes: ['Saffron Jeera Pulav', 'Vrindavan Khichdi', 'Dum Biryani', 'Kheer'],
    lastRestocked: 'Yesterday',
    supplierNotes: '2-year aged aromatic grain'
  },
  {
    id: 'malai-paneer',
    name: 'Fresh Malai Paneer (Chenna)',
    category: 'Dairy & Ghee',
    currentStock: 2.2,
    unit: 'kg',
    minThreshold: 6.0,
    criticalThreshold: 2.0,
    affectedDishes: ['Paneer Makhani', 'Shahi Paneer Thali', 'Paneer Tikka Starter', 'Rasgulla'],
    lastRestocked: 'This morning',
    supplierNotes: 'Daily morning fresh batch from local dairy'
  },
  {
    id: 'kashmiri-saffron',
    name: 'Pure Mogra Kashmiri Kesar (Saffron)',
    category: 'Spices & Aromatics',
    currentStock: 12,
    unit: 'grams',
    minThreshold: 25,
    criticalThreshold: 8,
    affectedDishes: ['Kesar Pista Thandai', 'Saffron Rice', 'Rajbhog', 'Rabdi'],
    lastRestocked: 'Last week',
    supplierNotes: 'Grade A1 certified red stigmas'
  },
  {
    id: 'fresh-khoya',
    name: 'Pure Mawa / Khoya',
    category: 'Dairy & Ghee',
    currentStock: 3.0,
    unit: 'kg',
    minThreshold: 5.0,
    criticalThreshold: 1.5,
    affectedDishes: ['Gulab Jamun', 'Mathura Peda', 'Gajar Halwa'],
    lastRestocked: '3 days ago'
  },
  {
    id: 'green-cardamom',
    name: 'Idukki Green Cardamom Pods (Elaichi)',
    category: 'Spices & Aromatics',
    currentStock: 350,
    unit: 'grams',
    minThreshold: 500,
    criticalThreshold: 150,
    affectedDishes: ['Masala Chai', 'Payasam', 'Royal Kheer', 'Curries'],
    lastRestocked: '4 days ago'
  },
  {
    id: 'cashews-almonds',
    name: 'W240 Cashew Nuts & Mamra Almonds',
    category: 'Nuts & Dry Fruits',
    currentStock: 4.8,
    unit: 'kg',
    minThreshold: 8.0,
    criticalThreshold: 2.5,
    affectedDishes: ['Kaju Curry Gravy', 'Dry Fruit Halwa', 'Garnish'],
    lastRestocked: '5 days ago'
  }
];
