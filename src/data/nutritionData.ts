export interface NutritionInfo {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  pranaLevel: 'Peak (High-Frequency)' | 'High' | 'Harmonious';
  doshaImpact: string; // e.g. "Balances Vata and Pitta"
  sattvicBenefits: string[]; // e.g. ["Nourishes Ojas", "Ignites Agni without irritation"]
}

export const nutritionData: Record<string, NutritionInfo> = {
  'dal-baati-churma': {
    calories: '620 kcal',
    protein: '18g',
    carbs: '85g',
    fat: '22g',
    pranaLevel: 'High',
    doshaImpact: 'Balances Vata; increases Agni (digestive fire)',
    sattvicBenefits: [
      'Gives intense physical strength and endurance',
      'Whole lentils provide pure plant-based protein',
      'Slow-baked baati provides complex carbs for sustained meditation'
    ]
  },
  'ghevar': {
    calories: '450 kcal',
    protein: '6g',
    carbs: '65g',
    fat: '18g',
    pranaLevel: 'Harmonious',
    doshaImpact: 'Cooling; pacifies Pitta and Vata',
    sattvicBenefits: [
      'Nourishes deep body tissues (Dhatus)',
      'Saffron Rabdi increases serotonin and visual contentment',
      'Sweet taste (Madhura Rasa) brings peacefulness and grounding'
    ]
  },
  'ker-sangri-sabzi': {
    calories: '280 kcal',
    protein: '8g',
    carbs: '38g',
    fat: '11g',
    pranaLevel: 'High',
    doshaImpact: 'Tridoshic (balances Vata, Pitta, and Kapha)',
    sattvicBenefits: [
      'Desert berries are rich in trace minerals and antioxidants',
      'Supports gut health and eases slow digestion',
      'Aids detox and purifies blood channels'
    ]
  },
  'pesarattu': {
    calories: '310 kcal',
    protein: '14g',
    carbs: '46g',
    fat: '7g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Pacifies Kapha and Pitta',
    sattvicBenefits: [
      'Green moong is the most Sattvic and easily digestible legume',
      'Extremely light on the stomach, prevents lethargy',
      'Ginger chutney boosts circulation and immune response'
    ]
  },
  'gongura-pachadi': {
    calories: '110 kcal',
    protein: '2g',
    carbs: '15g',
    fat: '5g',
    pranaLevel: 'High',
    doshaImpact: 'Stimulates sluggish Agni; pacifies Kapha',
    sattvicBenefits: [
      'Sorrel leaves are packed with iron and Vitamin C',
      'Tangy flavor helps absorb other essential nutrients',
      'Encourages digestive enzymes flow'
    ]
  },
  'pulihora': {
    calories: '340 kcal',
    protein: '6g',
    carbs: '58g',
    fat: '10g',
    pranaLevel: 'High',
    doshaImpact: 'Pacifies Vata; mildly increases Pitta',
    sattvicBenefits: [
      'Tamarind acts as a natural electrolyte balancer',
      'Peanuts provide healthy fats to support joint lubrication',
      'Turmeric acts as a potent anti-inflammatory agent'
    ]
  },
  'thandai': {
    calories: '290 kcal',
    protein: '8g',
    carbs: '32g',
    fat: '14g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Instantly cools Pitta; pacifies Vata',
    sattvicBenefits: [
      'Rose petals soothe the emotional heart (Sadhaka Pitta)',
      'Almonds and cardamom nourish brain tissue and memory',
      'Fennel seeds ease gas and bloating'
    ]
  },
  'bedmi-poori': {
    calories: '490 kcal',
    protein: '11g',
    carbs: '62g',
    fat: '21g',
    pranaLevel: 'High',
    doshaImpact: 'Pacifies Vata; increases strength and physical vigor',
    sattvicBenefits: [
      'Uraddal stuffing strengthens muscle tone',
      'Vedic aloo gravy is cooked without stimulating onions or garlic',
      'Provides grounding earthy energy'
    ]
  },
  'tehri': {
    calories: '380 kcal',
    protein: '9g',
    carbs: '68g',
    fat: '8g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Balances all three doshas (Tridoshic)',
    sattvicBenefits: [
      'One-pot cooking retains full cellular prana',
      'Saffron and cumin stimulate mental brightness',
      'Rich in plant fibers to sweep gastrointestinal tract'
    ]
  },
  'dhokla': {
    calories: '180 kcal',
    protein: '7g',
    carbs: '28g',
    fat: '4g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Very light; pacifies Kapha',
    sattvicBenefits: [
      'Fermented gram flour improves bioavailability of vitamins',
      'Steaming avoids heavy frying oils, keeping mind light',
      'Mustard seeds aid in clear respiration'
    ]
  },
  'undhiyu': {
    calories: '410 kcal',
    protein: '12g',
    carbs: '54g',
    fat: '16g',
    pranaLevel: 'High',
    doshaImpact: 'Grounding; pacifies Vata and Kapha',
    sattvicBenefits: [
      'Earth-baked vegetables provide dense mineral content',
      'Fenugreek dumplings act as a blood sugar regulator',
      'Deeply nourishing for physical stamina'
    ]
  },
  'aam-panna': {
    calories: '120 kcal',
    protein: '1g',
    carbs: '29g',
    fat: '0g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Instantly subdues Pitta and heat-exhaustion',
    sattvicBenefits: [
      'Green mango prevents loss of critical body salts',
      'Mint leaves cool the liver and intestinal lining',
      'Roasted cumin speeds sluggish summer digestion'
    ]
  },
  'filter-coffee': {
    calories: '140 kcal',
    protein: '4g',
    carbs: '18g',
    fat: '5g',
    pranaLevel: 'Harmonious',
    doshaImpact: 'Mildly stimulates Vata and Pitta',
    sattvicBenefits: [
      'Chicory blend reduces acid load compared to pure coffee',
      'Boosts morning focus for study of scriptures',
      'Warm milk calms nervous agitation'
    ]
  },
  'pongal': {
    calories: '360 kcal',
    protein: '10g',
    carbs: '58g',
    fat: '9g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Highly soothing; pacifies Vata and Pitta',
    sattvicBenefits: [
      'Easiest meal for the body to assimilate and digest',
      'Black pepper stimulates micro-circulation',
      'Pure ghee nourishes cognitive powers and memory (Medha)'
    ]
  },
  'rasam': {
    calories: '90 kcal',
    protein: '2g',
    carbs: '16g',
    fat: '2g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Pacifies Kapha; intensely ignites weak Agni',
    sattvicBenefits: [
      'Tamarind broth acts as a supreme digestive elixir',
      'Black pepper and cumin clear respiratory channels',
      'Highly detoxifying; sweeps cellular metabolic waste'
    ]
  },
  'mishti-doi': {
    calories: '240 kcal',
    protein: '6g',
    carbs: '34g',
    fat: '8g',
    pranaLevel: 'Harmonious',
    doshaImpact: 'Satisfies Pitta; builds deep structural strength',
    sattvicBenefits: [
      'Clay pot fermentation adds vital earthy microbes (probiotics)',
      'Jaggery provides rich natural iron content',
      'Promotes deep restorative sleep'
    ]
  },
  'sandesh': {
    calories: '160 kcal',
    protein: '5g',
    carbs: '22g',
    fat: '6g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Pacifies Pitta and Vata; builds Ojas',
    sattvicBenefits: [
      'Fresh homemade cottage cheese (chhena) is highly Sattvic',
      'Date palm jaggery does not spike insulin levels',
      'Calms mind and balances nervous systems'
    ]
  },
  'luchi': {
    calories: '430 kcal',
    protein: '8g',
    carbs: '58g',
    fat: '18g',
    pranaLevel: 'High',
    doshaImpact: 'Pacifies Vata; builds body tissue',
    sattvicBenefits: [
      'Provides quick, warming physical energy',
      'Aloo gravy has zero onion/garlic, avoiding aggressive mindsets',
      'Encourages feelings of pure satisfaction'
    ]
  },
  'puran-poli': {
    calories: '460 kcal',
    protein: '12g',
    carbs: '74g',
    fat: '12g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Balances Vata and Pitta; deeply calming',
    sattvicBenefits: [
      'Jaggery and chana dal provide a robust source of iron and protein',
      'Cardamom content aids in optimal assimilation',
      'Fosters serene mental state and devotional mood'
    ]
  },
  'sabudana-khichdi': {
    calories: '320 kcal',
    protein: '4g',
    carbs: '64g',
    fat: '6g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Excellent for fasting; calms Pitta',
    sattvicBenefits: [
      'Tapioca is starch-pure, giving instant energy recovery',
      'Peanuts provide essential amino acids and warmth',
      'Highly soothing to upset stomach or during spiritual fasts'
    ]
  },
  'solkadhi': {
    calories: '130 kcal',
    protein: '2g',
    carbs: '10g',
    fat: '10g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Pacifies Pitta and Kapha; aids fat digestion',
    sattvicBenefits: [
      'Kokum contains hydroxycitric acid, enhancing digestion',
      'Coconut milk provides high-grade medium chain fatty acids',
      'Extremely cooling to the liver and blood channels'
    ]
  },
  'makki-roti-sarson-saag': {
    calories: '480 kcal',
    protein: '14g',
    carbs: '60g',
    fat: '20g',
    pranaLevel: 'High',
    doshaImpact: 'Pacifies Kapha; stimulates sluggish Vata',
    sattvicBenefits: [
      'Mustard greens are dense with Vitamin K, iron, and fiber',
      'Cornmeal roti is naturally gluten-free and highly alkaline',
      'White butter lubricates joints and builds neural health'
    ]
  },
  'lassi': {
    calories: '320 kcal',
    protein: '9g',
    carbs: '38g',
    fat: '14g',
    pranaLevel: 'High',
    doshaImpact: 'Lubricates digestive channels; pacifies Vata',
    sattvicBenefits: [
      'Fresh churned yogurt is full of live active lactobacilli',
      'Thick clotted cream (Malai) calms stress and anxiety',
      'Deeply cooling during intense physical exertion'
    ]
  },
  'avial': {
    calories: '290 kcal',
    protein: '5g',
    carbs: '32g',
    fat: '16g',
    pranaLevel: 'Peak (High-Frequency)',
    doshaImpact: 'Highly pacifying to Pitta and Vata',
    sattvicBenefits: [
      'Abundance of diverse vegetables offers full spectrum nutrition',
      'Cold-pressed coconut oil is high in heart-healthy lauric acid',
      'Coconut fibers clean the colon walls'
    ]
  },
  'banana-chips': {
    calories: '210 kcal',
    protein: '2g',
    carbs: '28g',
    fat: '10g',
    pranaLevel: 'High',
    doshaImpact: 'Provides grounding Vata-calming calories',
    sattvicBenefits: [
      'Plantains are rich in resistant starch for microflora',
      'Coconut oil frying retains full natural antioxidant profile',
      'Lightly salted with rock salt (Saindhava) to balance minerals'
    ]
  }
};

export const getNutritionForDish = (dishId: string): NutritionInfo => {
  return nutritionData[dishId] || {
    calories: '250 kcal',
    protein: '6g',
    carbs: '35g',
    fat: '8g',
    pranaLevel: 'Harmonious',
    doshaImpact: 'Balances all three doshas (Tridoshic)',
    sattvicBenefits: [
      'Freshly prepared from organic ingredients',
      'Boosts cellular prana and calms mental ripples',
      'Prepared in a high-vibrational environment'
    ]
  };
};
