import { Dish, MenuCategoryMeta } from './menuData';
import { BRAND_ASSETS } from '../utils/brandAssets';

export interface StarterPack {
  categories: MenuCategoryMeta[];
  dishes: Dish[];
}

export function getStarterMenuPack(
  category: string,
  dietaryModel: string,
  currencySymbol: string = '₹'
): StarterPack {
  const isSattvic = dietaryModel === 'pure-sattvic';
  const isPureVeg = dietaryModel === 'pure-veg' || isSattvic;

  // Base categories
  const categories: MenuCategoryMeta[] = [
    {
      id: 'starters',
      name: 'Appetizers & Starters',
      hindiName: 'स्वादिष्ट शुरुआत',
      description: 'Crisp, aromatic appetizers prepared fresh to order',
      subcategories: ['Chef Specials', 'Crispy Bites', 'Platters & Tikka']
    },
    {
      id: 'mains',
      name: 'Main Courses & Breads',
      hindiName: 'विशेष मुख्य व्यंजन',
      description: 'Rich slow-cooked curries, artisanal breads, and fragrant rice',
      subcategories: ['Heritage Curries', 'Slow-cooked Dals', 'Tandoor & Breads', 'Fragrant Rice']
    },
    {
      id: 'beverages-desserts',
      name: 'Beverages & Sweets',
      hindiName: 'पेय एवं मिष्ठान',
      description: 'Chilled artisanal coolers, traditional hot brews, and handcrafted desserts',
      subcategories: ['Artisanal Coolers', 'Hot Brews', 'Royal Sweets']
    }
  ];

  let dishes: Dish[] = [];

  if (category === 'Cafe & Bistro') {
    dishes = [
      {
        id: 'starter-cafe-1',
        name: 'Truffle & Herb Garlic Toast',
        region: 'Continental / Cafe',
        category: ['starters', 'snacks-starters'],
        subcategory: 'Crispy Bites',
        tags: isPureVeg ? ['pure-veg'] : ['vegetarian'],
        description: 'Artisanal sourdough topped with roasted garlic herb butter and subtle black truffle oil.',
        price: 240,
        components: [
          { name: 'Artisan Sourdough', quantity: '4 slices', adjustable: false },
          { name: 'Herb Butter', quantity: '30g', adjustable: false }
        ],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.cafeBakeryShowcase,
        isSignature: true,
        stockCount: 25
      },
      {
        id: 'starter-cafe-2',
        name: 'Peri-Peri Crusted Paneer Fingers',
        region: 'Fusion Cafe',
        category: ['starters', 'snacks-starters'],
        subcategory: 'Chef Specials',
        tags: ['pure-veg'],
        description: 'Golden fried fresh cottage cheese batons dusted with tangy African bird-eye chilli blend.',
        price: 280,
        components: [
          { name: 'Fresh Paneer', quantity: '200g', adjustable: false },
          { name: 'Dip Sauce', quantity: '40ml', adjustable: false }
        ],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Spicy',
        image: BRAND_ASSETS.craftGrillShowcase,
        isSignature: true,
        stockCount: 30
      },
      {
        id: 'starter-cafe-3',
        name: 'Smoked Jalapeno Cheese Poppers',
        region: 'Tex-Mex Cafe',
        category: ['starters'],
        subcategory: 'Crispy Bites',
        tags: ['pure-veg'],
        description: 'Melt-in-mouth cheddar and mozzarella infused with wood-smoked pickled jalapenos.',
        price: 260,
        components: [{ name: 'Popper Bites', quantity: '6 pieces', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.cafeBakeryShowcase,
        stockCount: 20
      },
      {
        id: 'starter-cafe-4',
        name: 'Creamy Pesto Penne Bowl',
        region: 'Italian Bistro',
        category: ['mains'],
        subcategory: 'Heritage Curries',
        tags: ['pure-veg'],
        description: 'Al dente durum wheat penne tossed in fresh basil pine nut pesto with sun-dried cherry tomatoes.',
        price: 360,
        components: [{ name: 'Penne & Sauce', quantity: '350g', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.fineDiningShowcase,
        isSignature: true,
        stockCount: 20
      },
      {
        id: 'starter-cafe-5',
        name: 'Artisanal Cold Brew & Hazelnut Affogato',
        region: 'Specialty Beverage',
        category: ['beverages-desserts'],
        subcategory: 'Artisanal Coolers',
        tags: ['pure-veg'],
        description: '18-hour slow-dripped Arabica coffee poured over handcrafted roasted hazelnut gelato.',
        price: 220,
        components: [{ name: 'Espresso Brew', quantity: '180ml', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        isAvailable: true,
        isActive: true,
        image: BRAND_ASSETS.beverage,
        stockCount: 40
      }
    ];
  } else if (category === 'Thali Restaurant' || isSattvic) {
    dishes = [
      {
        id: 'starter-thali-1',
        name: 'Royal Heritage Shahi Thali',
        region: 'Vrindavan Heritage',
        category: ['mains'],
        subcategory: 'Chef Specials',
        tags: isSattvic ? ['no-onion-garlic', 'pure-sattvic'] : ['pure-veg'],
        description: 'Complete royal dining experience featuring 2 seasonal sabzis, Dal Makhani, Paneer, 3 Phulkas with A2 Ghee, Rice, and Sweet.',
        price: 390,
        components: [
          { name: 'Paneer Gravy', quantity: '150g', adjustable: false },
          { name: 'Dal & Sabzi', quantity: '200g', adjustable: false },
          { name: 'Phulkas with Ghee', quantity: '3 pcs', adjustable: true },
          { name: 'Dessert', quantity: '1 cup', adjustable: false }
        ],
        hasSpiceLevel: true,
        hasSweetnessLevel: true,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.thaliHero,
        isSignature: true,
        stockCount: 50
      },
      {
        id: 'starter-thali-2',
        name: 'Crispy Dahi Ke Kebab',
        region: 'Awadh / Mathura',
        category: ['starters', 'snacks-starters'],
        subcategory: 'Crispy Bites',
        tags: isSattvic ? ['no-onion-garlic', 'pure-sattvic'] : ['pure-veg'],
        description: 'Hung curd croquettes infused with roasted cumin, green cardamom, and fresh mint, griddled with pure desi ghee.',
        price: 290,
        components: [{ name: 'Kebab Pieces', quantity: '4 pieces', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.banarasiThali,
        isSignature: true,
        stockCount: 30
      },
      {
        id: 'starter-thali-3',
        name: 'Paneer Makhani (No Onion, No Garlic)',
        region: 'Sattvic North Indian',
        category: ['mains'],
        subcategory: 'Heritage Curries',
        tags: isSattvic ? ['no-onion-garlic', 'pure-sattvic'] : ['pure-veg'],
        description: 'Velvety vine-ripened tomato gravy simmered with fresh cream, cashews, and fragrant green cardamom with cottage cheese.',
        price: 340,
        components: [{ name: 'Curry & Paneer', quantity: '350g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: true,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.gujaratThali,
        isSignature: true,
        stockCount: 35
      },
      {
        id: 'starter-thali-4',
        name: 'Brijwasi Slow-Cooked Dal Makhani',
        region: 'Vrindavan / Punjab',
        category: ['mains'],
        subcategory: 'Slow-cooked Dals',
        tags: isSattvic ? ['no-onion-garlic', 'pure-sattvic'] : ['pure-veg'],
        description: 'Whole black lentils and kidney beans slow-simmered overnight over charcoal with A2 butter and cream.',
        price: 290,
        components: [{ name: 'Lentil Stew', quantity: '300g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Mild',
        image: BRAND_ASSETS.kitchen,
        isSignature: true,
        stockCount: 40
      },
      {
        id: 'starter-thali-5',
        name: 'Kesar Pista Kulhad Lassi',
        region: 'Vrindavan',
        category: ['beverages-desserts'],
        subcategory: 'Artisanal Coolers',
        tags: ['pure-veg', 'no-onion-garlic'],
        description: 'Thick hand-churned sweet yoghurt flavored with Kashmiri saffron strands, crushed pistachios, and silver leaf.',
        price: 150,
        components: [{ name: 'Clay Pot Lassi', quantity: '300ml', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        isAvailable: true,
        isActive: true,
        image: BRAND_ASSETS.beverage,
        stockCount: 45
      }
    ];
  } else {
    // Standard Multi-Cuisine Indian Restaurant
    dishes = [
      {
        id: 'starter-multi-1',
        name: 'Tandoori Malai Paneer Tikka',
        region: 'North Indian',
        category: ['starters', 'snacks-starters'],
        subcategory: 'Platters & Tikka',
        tags: ['pure-veg'],
        description: 'Creamy marinated cottage cheese roasted in clay oven with bell peppers, onion petals, and royal spices.',
        price: 310,
        components: [{ name: 'Paneer Skewer', quantity: '6 pieces', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.craftGrillShowcase,
        isSignature: true,
        stockCount: 30
      },
      {
        id: 'starter-multi-2',
        name: 'Crispy Corn & Water Chestnut Pepper Salt',
        region: 'Indo-Chinese',
        category: ['starters', 'snacks-starters'],
        subcategory: 'Crispy Bites',
        tags: ['pure-veg'],
        description: 'Crisp fried tender golden corn and crunchy water chestnuts tossed with scallions and crushed black pepper.',
        price: 270,
        components: [{ name: 'Crispy Basket', quantity: '250g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Spicy',
        image: BRAND_ASSETS.fineDiningShowcase,
        stockCount: 25
      },
      {
        id: 'starter-multi-3',
        name: 'Dum Biryani with Mint Burani Raita',
        region: 'Hyderabadi',
        category: ['mains'],
        subcategory: 'Fragrant Rice',
        tags: ['pure-veg'],
        description: 'Fragrant aged long-grain basmati rice layered with marinated vegetables, saffron milk, and fried onions cooked in sealed clay handi.',
        price: 350,
        components: [
          { name: 'Biryani Handi', quantity: '450g', adjustable: false },
          { name: 'Burani Raita', quantity: '100ml', adjustable: false }
        ],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Spicy',
        image: BRAND_ASSETS.thaliHero,
        isSignature: true,
        stockCount: 40
      },
      {
        id: 'starter-multi-4',
        name: 'Paneer Butter Masala',
        region: 'Punjabi Classic',
        category: ['mains'],
        subcategory: 'Heritage Curries',
        tags: ['pure-veg'],
        description: 'Charred paneer cubes cooked in a buttery tomato gravy spiced with dried fenugreek leaves (kasoori methi).',
        price: 320,
        components: [{ name: 'Curry Bowl', quantity: '350g', adjustable: false }],
        hasSpiceLevel: true,
        hasSweetnessLevel: false,
        isAvailable: true,
        isActive: true,
        spiceLevel: 'Medium',
        image: BRAND_ASSETS.gujaratThali,
        isSignature: true,
        stockCount: 35
      },
      {
        id: 'starter-multi-5',
        name: 'Fresh Mint Mojito Cooler',
        region: 'Beverages',
        category: ['beverages-desserts'],
        subcategory: 'Artisanal Coolers',
        tags: ['pure-veg'],
        description: 'Crushed garden fresh mint leaves, lime chunks, cane sugar syrup, and chilled sparkling soda over crushed ice.',
        price: 140,
        components: [{ name: 'Mojito Glass', quantity: '330ml', adjustable: false }],
        hasSpiceLevel: false,
        hasSweetnessLevel: true,
        isAvailable: true,
        isActive: true,
        image: BRAND_ASSETS.beverage,
        stockCount: 50
      }
    ];
  }

  return { categories, dishes };
}
