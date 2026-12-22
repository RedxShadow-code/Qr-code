import React, { useState, useMemo } from 'react';
import { OptimizedImage } from '../common/OptimizedImage';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Flame, 
  Heart, 
  Award, 
  MapPin, 
  ShieldCheck, 
  CheckCircle2, 
  X, 
  ShoppingBag, 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Volume2, 
  Compass, 
  Info,
  ChevronRight,
  Leaf,
  UtensilsCrossed
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { triggerHaptic } from '../../utils/haptics';
import { soundEffects } from '../../utils/soundEffects';
import { BRAND_ASSETS } from '../../utils/brandAssets';
import {
  CORE_DIETARY_TAG_IDS,
  CoreDietaryTagId,
  DietaryBadgeTag,
  DietaryQuickToggleBar,
} from '../menu/DietaryBadgeTag';

export interface RegionalThaliItem {
  id: string;
  name: string;
  hindiName: string;
  region: string;
  zone: 'all' | 'north' | 'west' | 'south' | 'east' | 'himalayan';
  tagline: string;
  description: string;
  image: string;
  heightClass: string; // for masonry rhythm: e.g. 'aspect-4/5', 'aspect-square', 'aspect-3/4'
  pranaScore: number;
  cookingMedium: string;
  doshaEffect: 'Tridoshic (All Body Types)' | 'Pitta & Vata Soothing' | 'Kapha Energizing' | 'Ojas Building';
  price: number;
  katoris: {
    name: string;
    portion: string;
    type: 'grain' | 'curry' | 'dal' | 'sweet' | 'digestive' | 'bread' | 'chutney';
    ayurvedicNote: string;
  }[];
  spiritualOrigin: string;
  alliumFreeGuarantee: boolean;
  dietaryTags: CoreDietaryTagId[];
}

export const REGIONAL_THALIS: RegionalThaliItem[] = [
  {
    id: 'rajasthani-royal-thali',
    name: 'Rajasthani Royal Marwadi Thali',
    hindiName: 'राजस्थानी राजसी मारवाड़ी थाली',
    region: 'Mewar & Marwar, Rajasthan',
    zone: 'west',
    tagline: 'The timeless desert feast slow-baked over cow-dung embers and drenched in golden A2 ghee.',
    description: 'Crisp golden baatis broken by hand and immersed in pure A2 Vedic cow ghee, accompanied by five-lentil Panchmel Dal, tangy Ker Sangri, and cardamom-infused Churma.',
    image: BRAND_ASSETS.thaliHero,
    heightClass: 'aspect-3/4',
    pranaScore: 99,
    cookingMedium: 'Pure A2 Vedic Desi Cow Ghee & Cold-Pressed Mustard Oil',
    doshaEffect: 'Ojas Building',
    price: 340,
    spiritualOrigin: 'Originates from the desert fortress kitchens of Mewar where travelers required grounding, shelf-stable, high-endurance sustenance for desert expeditions.',
    alliumFreeGuarantee: true,
    dietaryTags: ['jain'],
    katoris: [
      { name: 'Panchmel Dal', portion: '200ml', type: 'dal', ayurvedicNote: 'Blend of 5 pulses rich in balanced plant proteins and digested easily with toasted hing.' },
      { name: 'Bilona Ghee Baatis', portion: '3 pcs', type: 'bread', ayurvedicNote: 'Whole wheat flour dumplings slow-baked to aid steady intestinal motility.' },
      { name: 'Ker Sangri Sabzi', portion: '120g', type: 'curry', ayurvedicNote: 'Rare desert berries and beans packed with natural alkaline minerals.' },
      { name: 'Gatte Ki Kadhi', portion: '150ml', type: 'curry', ayurvedicNote: 'Steamed chickpea rolls in cultured curd broth to spark digestive fire.' },
      { name: 'Rose Petal Churma', portion: '100g', type: 'sweet', ayurvedicNote: 'Coarse wheat sweetened with native organic khand and dry fruits.' },
      { name: 'Smoked Zeera Chaas', portion: '200ml', type: 'digestive', ayurvedicNote: 'Cultured buttermilk churned with roasted cumin and pink rock salt.' },
      { name: 'Amla Methi Chutney', portion: '40g', type: 'chutney', ayurvedicNote: 'Bitter and sour elements to stimulate liver bile flow.' }
    ]
  },
  {
    id: 'gujarati-kathiyawadi-thali',
    name: 'Gujarati Kathiyawadi & Surati Mahabhog',
    hindiName: 'गुजराती काठियावाड़ी एवं सुरती महाभोग',
    region: 'Saurashtra & Surat, Gujarat',
    zone: 'west',
    tagline: 'A harmonious dance of sweet, sour, salty, and pungent rasas that leaves the stomach peaceful.',
    description: 'Winter-harvest Surati Undhiyu simmered with fenugreek muthiyas, warm Methi Theplas, Ringan No Olo (roasted eggplant), Khatti-Meethi Dal, and saffron Shrikhand.',
    image: BRAND_ASSETS.gujaratThali,
    heightClass: 'aspect-4/5',
    pranaScore: 97,
    cookingMedium: 'Cold-Pressed Peanut Oil & Pure Desi Ghee',
    doshaEffect: 'Pitta & Vata Soothing',
    price: 320,
    spiritualOrigin: 'Cultivated in the Vaishnava and Jain households of Saurashtra, emphasizing Ahimsa, non-violence, zero garlic/onion, and delicate seasonal balance.',
    alliumFreeGuarantee: true,
    dietaryTags: ['jain'],
    katoris: [
      { name: 'Surati Undhiyu', portion: '180g', type: 'curry', ayurvedicNote: 'Pot casserole of 8 country vegetables simmered with sesame and fenugreek.' },
      { name: 'Gujarati Khatti-Meethi Dal', portion: '180ml', type: 'dal', ayurvedicNote: 'Toor dal simmered with kokum fruit and unrefined jaggery.' },
      { name: 'Methi Thepla', portion: '3 pcs', type: 'bread', ayurvedicNote: 'Thin fenugreek flatbreads rolled with whole grains and cold-pressed oil.' },
      { name: 'Ringan No Olo', portion: '120g', type: 'curry', ayurvedicNote: 'Smoked country eggplant mashed with green chilies and fresh ginger.' },
      { name: 'Khaman Dhokla', portion: '2 pcs', type: 'digestive', ayurvedicNote: 'Steamed fermented chickpea sponge garnished with fresh coconut.' },
      { name: 'Kesar Elaichi Shrikhand', portion: '90g', type: 'sweet', ayurvedicNote: 'Strained yogurt infused with Kashmiri saffron threads and green cardamom.' },
      { name: 'Ghee Khichdi', portion: '150g', type: 'grain', ayurvedicNote: 'Soothing moong-rice mash designed to cleanse the metabolic channels.' }
    ]
  },
  {
    id: 'south-indian-meenakshi-thali',
    name: 'South Indian Meenakshi Banana Leaf Thali',
    hindiName: 'दक्षिण भारतीय मीनाक्षी कदली पत्र महाथाल',
    region: 'Madurai & Thanjavur, Tamil Nadu',
    zone: 'south',
    tagline: 'Alkaline antioxidant bliss served on a lush freshly cut plantain leaf with cold-pressed coconut aromas.',
    description: 'Fragrant Ponni rice crowned with drumstick Sambhar, cooling Mor Kuzhambu, Avial with 7 seasonal roots in coconut milk, pepper Rasam, and golden Payasam.',
    image: BRAND_ASSETS.southSadya,
    heightClass: 'aspect-3/4',
    pranaScore: 98,
    cookingMedium: 'Native Cold-Pressed Coconut Oil & Pure Ghee',
    doshaEffect: 'Tridoshic (All Body Types)',
    price: 310,
    spiritualOrigin: 'Rooted in the ancient Temple Naivedyam traditions of Madurai Meenakshi Amman and Thanjavur Brihadeeswarar temples, served strictly on banana leaf.',
    alliumFreeGuarantee: true,
    dietaryTags: ['gluten-free'],
    katoris: [
      { name: 'Temple Sambhar', portion: '200ml', type: 'dal', ayurvedicNote: 'Drumsticks and ash gourd simmered in freshly roasted coriander-cumin spice powder.' },
      { name: 'Pepper Cumin Rasam', portion: '150ml', type: 'digestive', ayurvedicNote: 'Pungent black pepper broth that dissolves ama (metabolic waste).' },
      { name: 'Kerala Heritage Avial', portion: '150g', type: 'curry', ayurvedicNote: 'Yam, plantain, and pumpkin gently cooked in ground coconut and fresh curry leaves.' },
      { name: 'Mor Kuzhambu', portion: '150ml', type: 'curry', ayurvedicNote: 'Cooling probiotic buttermilk stew tempered with mustard seeds.' },
      { name: 'Beetroot & Coconut Poriyal', portion: '100g', type: 'curry', ayurvedicNote: 'High in natural iron and anthocyanins for blood purification.' },
      { name: 'Steamed Ponni Heirloom Rice', portion: '250g', type: 'grain', ayurvedicNote: 'Light, non-sticky heritage grain with low glycemic load.' },
      { name: 'Paruppu Payasam', portion: '90ml', type: 'sweet', ayurvedicNote: 'Roasted moong dal simmered in coconut milk and palm jaggery.' },
      { name: 'Crisp Appalam & Inji Puli', portion: 'accompaniment', type: 'chutney', ayurvedicNote: 'Ginger and tamarind preserve that awakens gastric enzymes.' }
    ]
  },
  {
    id: 'braj-vrindavan-chhappan-thali',
    name: 'Braj & Vrindavan Chhappan Bhog Mahaprasad',
    hindiName: 'ब्रज वृन्दावन छप्पन भोग महाप्रसाद थाल',
    region: 'Mathura & Vrindavan, Uttar Pradesh',
    zone: 'north',
    tagline: 'Cooked with pure devotion, gentle hymns, and offered in sacred bronze katoris.',
    description: 'Crisp puffed Bedmi Pooris, Mathura ke Dubki Wale Aloo in spicy thin hing broth, creamy Kadhi Pakora, Makhan Mishri, and sacred Mathura Pedas.',
    image: BRAND_ASSETS.kitchen,
    heightClass: 'aspect-square',
    pranaScore: 100,
    cookingMedium: 'Pure Braj Desi Bilona Cow Ghee',
    doshaEffect: 'Tridoshic (All Body Types)',
    price: 350,
    spiritualOrigin: 'Inspired by the 56 sacred delicacies offered to Shri Radha Raman and Bankey Bihari Ji in Vrindavan Dham. Completely devoid of onion, garlic, or mushroom.',
    alliumFreeGuarantee: true,
    dietaryTags: [],
    katoris: [
      { name: 'Dubki Wale Aloo', portion: '200ml', type: 'curry', ayurvedicNote: 'Thin, spicy potato curry tempered exclusively with Mathura hing and wild ginger.' },
      { name: 'Bedmi Urad Dal Pooris', portion: '4 pcs', type: 'bread', ayurvedicNote: 'Stone-ground wheat and spiced split black lentil dough, fried golden in A2 ghee.' },
      { name: 'Braj Kadhi Pakora', portion: '180ml', type: 'curry', ayurvedicNote: 'Curd fermented in earthen pots, infused with fenugreek and crispy pakoras.' },
      { name: 'Shri Makhan Mishri', portion: '50g', type: 'sweet', ayurvedicNote: 'Freshly churned white cow butter studded with natural thread sugar crystals.' },
      { name: 'Mathura Peda', portion: '2 pcs', type: 'sweet', ayurvedicNote: 'Slow-caramelized mawa gently kissed with green cardamom.' },
      { name: 'Nimbu Pudina Shikanji', portion: '200ml', type: 'digestive', ayurvedicNote: 'Fresh mint and country lemon with black rock salt for cooling fire.' }
    ]
  },
  {
    id: 'kashmiri-pandit-wazwan-thali',
    name: 'Kashmiri Sattvic Pandit Wazwan Thali',
    hindiName: 'कश्मीरी सात्विक पण्डित वाजवान थाल',
    region: 'Kashmir Valley & Anantnag',
    zone: 'himalayan',
    tagline: 'High-altitude Himalayan warming spices, saffron sweetness, and zero allium herbs.',
    description: 'Royal Kashmiri Dum Aloo simmered in whole fennel and dry ginger broth, crisp Nadru Yakhni (lotus root in yogurt), steamed Kashmiri Haakh greens, and Saffron Modur Pulao.',
    image: BRAND_ASSETS.banarasiThali,
    heightClass: 'aspect-4/5',
    pranaScore: 98,
    cookingMedium: 'Cold-Pressed Mustard Oil & Himalayan Ghee',
    doshaEffect: 'Kapha Energizing',
    price: 360,
    spiritualOrigin: 'Preserved by the Kashmiri Pandit lineage for over a millennium, where the harsh snowy winters required heating spices (Saunf, Soonth, Hing) without tamasic meats.',
    alliumFreeGuarantee: true,
    dietaryTags: ['gluten-free'],
    katoris: [
      { name: 'Kashmiri Dum Olav (Aloo)', portion: '180g', type: 'curry', ayurvedicNote: 'Potatoes pricked and slow-simmered in mustard oil, Kashmiri mirch, and saunf.' },
      { name: 'Nadru Yakhni', portion: '180g', type: 'curry', ayurvedicNote: 'Crunchy lotus stem rounds in a fragrant velvety yogurt and dry mint broth.' },
      { name: 'Monje Haakh Saag', portion: '120g', type: 'curry', ayurvedicNote: 'Himalayan collard greens sautéed lightly in virgin mustard oil with whole green chillies.' },
      { name: 'Modur Saffron Pulao', portion: '200g', type: 'grain', ayurvedicNote: 'Basmati rice infused with hand-picked Pampore saffron, walnuts, and raisins.' },
      { name: 'Shufta Sweet Relish', portion: '80g', type: 'sweet', ayurvedicNote: 'Dry fruits and fried cottage cheese glazed in warm saffron-cardamom syrup.' },
      { name: 'Kahwa Herbal Digestif', portion: '150ml', type: 'digestive', ayurvedicNote: 'Green tea leaves brewed with cinnamon, cloves, cardamom, and almond slivers.' }
    ]
  },
  {
    id: 'bengali-sattvic-annapurna-thali',
    name: 'Bengali Sattvic Annapurna Thali',
    hindiName: 'बंगाली सात्विक अन्नपूर्णा महाथाल',
    region: 'Navadvip & Shantiniketan, Bengal',
    zone: 'east',
    tagline: 'The poetic 6-rasa progression from bitter palate-cleanser to divine date-palm nectar.',
    description: 'Opens with medicinal Neem-Begun or bitter Shukto, proceeds to fragrant Gobindobhog rice with ghee, rich Chhanar Dalna (curd-paneer kofta), Potol Posto, and authentic Mishti Doi in clay.',
    image: BRAND_ASSETS.southSadya,
    heightClass: 'aspect-3/4',
    pranaScore: 97,
    cookingMedium: 'Native Mustard Oil & Cultured Cow Ghee',
    doshaEffect: 'Pitta & Vata Soothing',
    price: 335,
    spiritualOrigin: 'Preserved in the Gaudiya Vaisnava ashrams of Navadvip and Mayapur, celebrating non-violent Sattvic culinary philosophy where food is a meditation.',
    alliumFreeGuarantee: true,
    dietaryTags: ['gluten-free'],
    katoris: [
      { name: 'Tradition Shukto', portion: '160g', type: 'digestive', ayurvedicNote: 'Bitter gourd, sweet potato, and plantain stew with radhuni wild celery seeds to stimulate Agni.' },
      { name: 'Chhanar Dalna', portion: '180g', type: 'curry', ayurvedicNote: 'Hand-kneaded cottage cheese koftas simmered in light ginger and cumin sauce.' },
      { name: 'Potol Posto', portion: '120g', type: 'curry', ayurvedicNote: 'Pointed gourd coated in rich, nutty stone-ground white poppy seed paste.' },
      { name: 'Bhaja Moonger Dal', portion: '180ml', type: 'dal', ayurvedicNote: 'Dry-roasted golden yellow lentils tempered with bay leaf and ginger.' },
      { name: 'Gobindobhog Rice & Ghee', portion: '220g', type: 'grain', ayurvedicNote: 'Heirloom aromatic short-grain rice known for sublime aroma and gentle digestion.' },
      { name: 'Clay Pot Mishti Doi', portion: '100g', type: 'sweet', ayurvedicNote: 'Slow-caramelized milk fermented in unglazed terracotta cups.' },
      { name: 'Tomato Khejur Chutney', portion: '40g', type: 'chutney', ayurvedicNote: 'Sweet and tangy tomato-date relish finished with crisp papad.' }
    ]
  },
  {
    id: 'maharashtrian-peshwai-thali',
    name: 'Maharashtrian Peshwai Naivedya Thali',
    hindiName: 'महाराष्ट्रीयन पेशवाई नैवेद्य थाली',
    region: 'Pune & Western Ghats, Maharashtra',
    zone: 'west',
    tagline: 'Rich heritage feast with warm Puran Poli, spicy Katachi Amti, and steamed Kothimbir Vadi.',
    description: 'Thin delicate Puran Poli stuffed with chana dal and organic jaggery, accompanied by steaming Katachi Amti, Bharli Vangi (stuffed baby brinjals with sesame & peanut), and Sajuk Toop.',
    image: BRAND_ASSETS.thaliHero,
    heightClass: 'aspect-square',
    pranaScore: 98,
    cookingMedium: 'Pure Sajuk Toop (Desi Cow Ghee) & Cold-Pressed Groundnut Oil',
    doshaEffect: 'Tridoshic (All Body Types)',
    price: 325,
    spiritualOrigin: 'Derived from the festival naivedya of Shrimant Peshwas in Pune and the sacred Vithoba temple of Pandharpur.',
    alliumFreeGuarantee: true,
    dietaryTags: ['jain'],
    katoris: [
      { name: 'Puran Poli with Sajuk Toop', portion: '2 pcs', type: 'bread', ayurvedicNote: 'Hand-rolled sweet flatbreads providing deep grounding and muscle recovery.' },
      { name: 'Katachi Amti', portion: '180ml', type: 'dal', ayurvedicNote: 'Tangy and spicy dal broth flavored with Goda masala (free of alliums).' },
      { name: 'Bharli Vangi', portion: '140g', type: 'curry', ayurvedicNote: 'Baby aubergines stuffed with toasted coconut, crushed peanuts, and cumin.' },
      { name: 'Kothimbir Vadi', portion: '3 pcs', type: 'digestive', ayurvedicNote: 'Steamed coriander and gram flour cakes, lightly crisped on tawa.' },
      { name: 'Varan Bhaat with Nimbu', portion: '200g', type: 'grain', ayurvedicNote: 'Simple yellow dal over steamed Indrayani rice topped with pure ghee.' },
      { name: 'Almond Basundi', portion: '90ml', type: 'sweet', ayurvedicNote: 'Slow-condensed milk stirred for 4 hours with nutmeg and toasted almonds.' }
    ]
  },
  {
    id: 'punjabi-vedic-pind-thali',
    name: 'Punjabi Vedic Pind Thali',
    hindiName: 'पंजाबी वैदिक पिण्ड महाथाली',
    region: 'Doaba & Majha, Punjab',
    zone: 'north',
    tagline: 'Hearty rural nutrition from the land of five rivers, loaded with slow-churned white Makhan.',
    description: 'Slow-simmered Sarson Ka Saag with Makki Ki Roti, velvet Paneer Pasanda in rich melon-cashew gravy (no garlic), crisp Pindi Chana, and sweet clay-pot Lassi.',
    image: BRAND_ASSETS.thaliHero,
    heightClass: 'aspect-4/5',
    pranaScore: 96,
    cookingMedium: 'Pure Desi Cow Ghee & Virgin Mustard Oil',
    doshaEffect: 'Ojas Building',
    price: 330,
    spiritualOrigin: 'Inspired by traditional Sanatan Punjabi village kitchens and sacred Gurudwara Langar principles where food is served with selfless humility and love.',
    alliumFreeGuarantee: true,
    dietaryTags: ['gluten-free'],
    katoris: [
      { name: 'Sarson Ka Saag', portion: '200g', type: 'curry', ayurvedicNote: 'Mustard greens, bathua, and spinach churned in earthen pot with maize flour.' },
      { name: 'Makki Ki Roti with Makhan', portion: '2 pcs', type: 'bread', ayurvedicNote: 'Coarse yellow cornmeal bread topped with fresh unsalted white butter.' },
      { name: 'Shahi Paneer in White Gravy', portion: '180g', type: 'curry', ayurvedicNote: 'Fresh cottage cheese in smooth cashew, poppy seed, and milk gravy.' },
      { name: 'Hing Pindi Chole', portion: '180g', type: 'curry', ayurvedicNote: 'Chickpeas simmered with tea leaves, black cardamom, and anardana (pomegranate seed).' },
      { name: 'Gajrela (Carrot Halwa)', portion: '90g', type: 'sweet', ayurvedicNote: 'Red winter carrots slow-cooked in pure milk and khoya.' },
      { name: 'Patiala Kulhad Sweet Lassi', portion: '250ml', type: 'digestive', ayurvedicNote: 'Chilled curd whipped with rose water and topped with clotted malai.' }
    ]
  },
  {
    id: 'odia-jagannath-chappan-thali',
    name: 'Odia Jagannath Mahaprasad Thali',
    hindiName: 'ओड़िया श्री जगन्नाथ महाप्रसाद थाल',
    region: 'Puri, Odisha',
    zone: 'east',
    tagline: 'Cooked in earthen pots stacked over fire wood, completely non-spicy, wholesome and celestial.',
    description: 'Authentic temple feast of Kanika (sweet saffron pulao), Dalma (split lentils with raw banana, colocasia, and pumpkin), Besara (mustard paste curry), and Chhena Poda dessert.',
    image: BRAND_ASSETS.beverage,
    heightClass: 'aspect-3/4',
    pranaScore: 100,
    cookingMedium: 'Pure Desi Ghee exclusively',
    doshaEffect: 'Tridoshic (All Body Types)',
    price: 345,
    spiritualOrigin: 'The world-famous sacred cuisine of Puri Jagannath Temple, the largest spiritual kitchen on earth, where Lakshmi Devi herself is said to cook.',
    alliumFreeGuarantee: true,
    dietaryTags: ['jain'],
    katoris: [
      { name: 'Temple Dalma', portion: '200ml', type: 'dal', ayurvedicNote: 'Roasted toor dal simmered with raw papaya, yam, eggplant, and roasted cumin powder.' },
      { name: 'Kanika Saffron Pulao', portion: '200g', type: 'grain', ayurvedicNote: 'Fragrant sweet rice cooked with cloves, cinnamon, raisins, and ghee.' },
      { name: 'Sattvic Besara', portion: '150g', type: 'curry', ayurvedicNote: 'Mixed vegetables in a light, digestive mustard seed paste.' },
      { name: 'Saaga Bhaja', portion: '100g', type: 'curry', ayurvedicNote: 'Local green leafy amaranth sautéed with green chilies and grated coconut.' },
      { name: 'Authentic Chhena Poda', portion: '1 slice (90g)', type: 'sweet', ayurvedicNote: 'Baked fresh cottage cheese cake with caramelized sugar crust.' },
      { name: 'Sweet Ghee Khaja', portion: '2 pcs', type: 'sweet', ayurvedicNote: 'Flaky layered pastry dipped in sugar syrup, offered as dry prasad.' }
    ]
  },
  {
    id: 'konkani-coastal-sattvic-thali',
    name: 'Konkani Coastal Sattvic Thali',
    hindiName: 'कोंकणी तटीय सात्विक महाथाल',
    region: 'Konkan Coast & Goa Heritage',
    zone: 'south',
    tagline: 'Fresh coastal coconut, tangy wild kokum, tender cashews, and steaming Ukdiche Modak.',
    description: 'Refreshing Sol Kadhi with crushed kokum and freshly squeezed coconut milk, raw Kaju Usal (fresh green cashew curry), Valche Bhaji, and steamed hot Ukdiche Modaks.',
    image: BRAND_ASSETS.entrance,
    heightClass: 'aspect-square',
    pranaScore: 98,
    cookingMedium: 'Cold-Pressed Coconut Oil (100% Plant-Based)',
    doshaEffect: 'Pitta & Vata Soothing',
    price: 335,
    spiritualOrigin: 'Heritage Saraswat and Konkan temple culinary tradition that honors the coastal bounty without meat, onions, or artificial coloring.',
    alliumFreeGuarantee: true,
    dietaryTags: ['vegan', 'gluten-free'],
    katoris: [
      { name: 'Pink Sol Kadhi', portion: '180ml', type: 'digestive', ayurvedicNote: 'Wild kokum fruit juice and coconut milk, nature’s most potent digestive cooling elixir.' },
      { name: 'Fresh Kaju Usal', portion: '160g', type: 'curry', ayurvedicNote: 'Tender unroasted cashews simmered in a coconut-coriander gravy.' },
      { name: 'Valche Bhaji (Malabar Spinach)', portion: '120g', type: 'curry', ayurvedicNote: 'Local climbing spinach cooked with jackfruit seeds and grated coconut.' },
      { name: 'Neer Dosa', portion: '3 pcs', type: 'bread', ayurvedicNote: 'Lace-thin delicate rice crepes that melt on the tongue instantly.' },
      { name: 'Ukdiche Modak', portion: '2 pcs', type: 'sweet', ayurvedicNote: 'Steamed rice flour dumplings filled with grated coconut and dark jaggery.' }
    ]
  }
];

export const RegionalThaliMasonry: React.FC = () => {
  const { addToCart } = useCart();
  const [selectedZone, setSelectedZone] = useState<RegionalThaliItem['zone']>('all');
  const [activeDietaryFilters, setActiveDietaryFilters] = useState<CoreDietaryTagId[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectingThali, setInspectingThali] = useState<RegionalThaliItem | null>(null);
  const [addedThaliId, setAddedThaliId] = useState<string | null>(null);

  const toggleDietaryFilter = (id: CoreDietaryTagId) => {
    setActiveDietaryFilters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const dietaryCounts = useMemo<Record<CoreDietaryTagId, number>>(() => {
    const counts: Record<CoreDietaryTagId, number> = { jain: 0, vegan: 0, 'gluten-free': 0 };
    REGIONAL_THALIS.forEach((thali) => {
      CORE_DIETARY_TAG_IDS.forEach((id) => {
        if (thali.dietaryTags.includes(id)) counts[id] += 1;
      });
    });
    return counts;
  }, []);

  const zones: { label: string; value: RegionalThaliItem['zone']; icon: string }[] = [
    { label: 'All Bharat Feasts', value: 'all', icon: '🇮🇳' },
    { label: 'Western Royal', value: 'west', icon: '🏰' },
    { label: 'North & Braj', value: 'north', icon: '🦚' },
    { label: 'Southern Sacred', value: 'south', icon: '🥥' },
    { label: 'Eastern Divine', value: 'east', icon: '🪷' },
    { label: 'Himalayan', value: 'himalayan', icon: '🏔️' },
  ];

  const filteredThalis = useMemo(() => {
    return REGIONAL_THALIS.filter(thali => {
      const matchesZone = selectedZone === 'all' || thali.zone === selectedZone;
      const matchesDietary =
        activeDietaryFilters.length === 0 ||
        activeDietaryFilters.every((id) => thali.dietaryTags.includes(id));
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q || 
        thali.name.toLowerCase().includes(q) ||
        thali.hindiName.includes(q) ||
        thali.region.toLowerCase().includes(q) ||
        thali.description.toLowerCase().includes(q) ||
        thali.dietaryTags.some(tag => tag.includes(q)) ||
        thali.katoris.some(k => k.name.toLowerCase().includes(q) || k.ayurvedicNote.toLowerCase().includes(q));
      return matchesZone && matchesDietary && matchesSearch;
    });
  }, [selectedZone, activeDietaryFilters, searchQuery]);

  const handleOrderThali = (thali: RegionalThaliItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    addToCart({
      dishId: thali.id,
      name: thali.name,
      region: thali.region,
      basePrice: thali.price,
      quantity: 1,
      components: thali.katoris.map(k => ({
        name: `${k.name} (${k.portion})`,
        countAdjustment: 0,
        extraPrice: 0
      })),
      specialRequest: `Regional Thali Platter (${thali.katoris.length} items) - 100% No Onion Garlic`
    });

    setAddedThaliId(thali.id);
    soundEffects.playVoiceMatchChime();
    triggerHaptic('success');

    setTimeout(() => {
      setAddedThaliId(null);
    }, 2200);
  };

  return (
    <section id="regional-thali-masonry-section" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto relative z-10">
      
      {/* Editorial Header */}
      <div className="text-center max-w-3xl mx-auto space-y-4 mb-10 select-none">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-saffron-light/60 text-saffron-dark rounded-full text-xs font-dm font-bold border border-saffron/30 shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-saffron" />
          <span>Vedic Culinary Cartography • क्षेत्रीय थाली महाप्रदर्शनी</span>
        </div>
        
        <h2 className="font-yatra text-3xl sm:text-5xl text-charcoal leading-tight">
          Diverse Regional <span className="text-saffron">Thali Cuisines</span>
        </h2>
        
        <p className="font-cormorant italic text-lg sm:text-xl text-muted leading-relaxed max-w-2xl mx-auto">
          "Each thali is a self-contained Ayurvedic cosmos — orchestrating the six sacred tastes (Shad-Rasa) in pure bronze katoris, prepared without onion, garlic, or synthetic oils."
        </p>

        {/* Search Bar & Zone Filter */}
        <div className="pt-4 space-y-4">
          <div className="relative max-w-md mx-auto">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by thali name, region, or dish (e.g. 'Undhiyu', 'Puran Poli', 'Braj')..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gold/40 rounded-full font-dm text-xs text-charcoal placeholder:text-muted/70 focus:outline-none focus:border-forest focus:ring-3 focus:ring-forest/10 shadow-xs transition-all"
            />
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted hover:text-charcoal cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Regional Zone Pills */}
          <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar py-1">
            {zones.map((zone) => (
              <button
                key={zone.value}
                onClick={() => setSelectedZone(zone.value)}
                className={`px-4 py-2 rounded-full font-dm text-xs font-semibold tracking-wide transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  selectedZone === zone.value
                    ? 'bg-forest text-white shadow-sm ring-2 ring-forest/20'
                    : 'bg-white text-charcoal border border-gold/30 hover:border-saffron hover:bg-saffron-light/25'
                }`}
              >
                <span>{zone.icon}</span>
                <span>{zone.label}</span>
              </button>
            ))}
          </div>

          {/* Instant Jain, Vegan & Gluten-Free Filter Toggles */}
          <div className="flex justify-center">
            <DietaryQuickToggleBar
              activeFilters={activeDietaryFilters}
              onToggle={toggleDietaryFilter}
              onClear={() => setActiveDietaryFilters([])}
              counts={dietaryCounts}
              label="Dietary:"
              testIdPrefix="regional-thali-dietary"
            />
          </div>
        </div>
      </div>

      {/* Masonry Flow Grid */}
      <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
        <AnimatePresence mode="popLayout">
          {filteredThalis.map((thali, idx) => (
            <motion.div
              key={thali.id}
              layout
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
              onClick={() => setInspectingThali(thali)}
              className="break-inside-avoid relative rounded-3xl overflow-hidden border border-gold/40 bg-white flex flex-col shadow-sm hover:shadow-xl transition-all duration-300 group cursor-pointer"
            >
              {/* Photo Area with Aspect Ratio Variation */}
              <div className={`relative w-full ${thali.heightClass} bg-parchment-dark overflow-hidden flex items-center justify-center`}>
                <OptimizedImage
                  src={thali.image}
                  alt={thali.name}
                  targetWidth={540}
                  targetHeight={420}
                  fallbackSrc={BRAND_ASSETS.thaliHero}
                  fallbackLabel={thali.name}
                  sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                  containerClassName="absolute inset-0"
                  className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
                />
                
                {/* Visual Gradient Shading */}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent pointer-events-none" />

                {/* Top Badges */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 z-10">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-md text-[10px] font-dm font-bold text-charcoal border border-gold/30 shadow-xs">
                    <MapPin className="w-3 h-3 text-saffron" />
                    <span>{thali.region}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-forest/90 backdrop-blur-md text-[10px] font-dm font-bold text-white border border-forest-light/40 shadow-xs">
                    <Sparkles className="w-3 h-3 text-gold-light" />
                    <span>{thali.pranaScore}% Prana</span>
                  </span>
                </div>

                {/* Bottom Overlay Info on Photo */}
                <div className="absolute bottom-3 left-3 right-3 z-10 text-white">
                  <p className="text-[11px] font-yatra text-gold-light mb-0.5">
                    {thali.hindiName}
                  </p>
                  <h3 className="text-lg sm:text-xl font-cormorant font-bold leading-tight group-hover:text-gold-light transition-colors">
                    {thali.name}
                  </h3>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 flex flex-col justify-between flex-grow space-y-3.5 bg-white">
                {thali.dietaryTags.length > 0 && (
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    data-testid={`regional-thali-tags-${thali.id}`}
                  >
                    {thali.dietaryTags.map((tagId) => (
                      <DietaryBadgeTag
                        key={tagId}
                        id={tagId}
                        active={activeDietaryFilters.includes(tagId)}
                        onClick={(id) => toggleDietaryFilter(id)}
                        testId={`regional-thali-${thali.id}-tag-${tagId}`}
                      />
                    ))}
                  </div>
                )}

                <p className="text-xs font-dm text-muted leading-relaxed">
                  {thali.description}
                </p>

                {/* Katori Items Summary Pills */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-dm font-bold text-charcoal/80">
                    <span className="flex items-center gap-1">
                      <UtensilsCrossed className="w-3 h-3 text-saffron" />
                      <span>{thali.katoris.length} Sacred Katoris Included</span>
                    </span>
                    <span className="text-[10px] font-mono text-saffron uppercase">
                      {thali.doshaEffect}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {thali.katoris.slice(0, 4).map((k, i) => (
                      <span
                        key={i}
                        className="text-[10px] font-dm font-medium px-2 py-0.5 rounded-lg bg-parchment border border-gold/25 text-charcoal/80"
                      >
                        {k.name}
                      </span>
                    ))}
                    {thali.katoris.length > 4 && (
                      <span className="text-[10px] font-dm font-bold px-2 py-0.5 rounded-lg bg-gold/15 text-charcoal">
                        +{thali.katoris.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Cooking Medium & Zero Allium Guarantee */}
                <div className="flex items-center justify-between text-[11px] font-dm pt-2 border-t border-gold/20 text-muted">
                  <span className="flex items-center gap-1 truncate max-w-[200px]" title={thali.cookingMedium}>
                    <Leaf className="w-3 h-3 text-emerald-600 shrink-0" />
                    <span className="truncate">{thali.cookingMedium}</span>
                  </span>
                  <span className="flex items-center gap-1 text-emerald-700 font-bold shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>No Onion/Garlic</span>
                  </span>
                </div>

                {/* Pricing & Actions */}
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <span className="text-[10px] font-dm text-muted uppercase block leading-none">Feast Price</span>
                    <span className="text-lg font-cormorant font-bold text-charcoal">₹{thali.price}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspectingThali(thali);
                      }}
                      className="px-3 py-1.5 bg-parchment-light hover:bg-gold/20 text-charcoal font-dm text-xs font-bold rounded-xl border border-gold/40 transition-colors cursor-pointer"
                    >
                      View Katoris
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleOrderThali(thali, e)}
                      className={`px-3.5 py-1.5 rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
                        addedThaliId === thali.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-saffron hover:bg-saffron-dark text-white hover:scale-105 active:scale-95'
                      }`}
                    >
                      {addedThaliId === thali.id ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Added!</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Order Thali</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {filteredThalis.length === 0 && (
        <div className="text-center py-16 bg-white rounded-3xl border border-gold/40 p-8 space-y-3">
          <UtensilsCrossed className="w-8 h-8 text-saffron mx-auto" />
          <h3 className="font-yatra text-xl text-charcoal">
            {searchQuery
              ? `No Regional Thalis Match "${searchQuery}"`
              : 'No Regional Thalis Match These Dietary Filters'}
          </h3>
          <p className="font-dm text-xs text-muted max-w-md mx-auto">
            Try clearing a dietary tag, adjusting your search keywords, or switch to "All Bharat Feasts" to explore our full culinary map.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedZone('all');
              setActiveDietaryFilters([]);
            }}
            className="px-4 py-2 bg-forest text-white font-dm text-xs font-bold rounded-full cursor-pointer hover:bg-forest-dark transition-colors"
          >
            Show All Thalis
          </button>
        </div>
      )}

      {/* Voice Assistant Tip Banner */}
      <div className="mt-12 p-4 bg-gradient-to-r from-forest/10 via-gold/15 to-saffron/10 rounded-2xl border border-gold/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-forest text-gold-light flex items-center justify-center shrink-0 shadow-xs">
            <Volume2 className="w-5 h-5 text-gold-light" />
          </div>
          <div>
            <h4 className="font-yatra text-sm text-charcoal">
              Voice-Controlled Ordering (Web Speech API)
            </h4>
            <p className="font-dm text-xs text-muted">
              You can simply say <span className="font-semibold text-forest">"Order Rajasthani Thali"</span> or <span className="font-semibold text-forest">"Gujarati Thali 2 plates"</span> using our 100% free browser voice recognition!
            </p>
          </div>
        </div>
        <span className="text-[11px] font-mono text-forest bg-white px-3 py-1 rounded-full border border-forest/20 font-bold shrink-0">
          Native Web API • 0 Paid Keys
        </span>
      </div>

      {/* Deep Inspection Modal / Lightbox */}
      <AnimatePresence>
        {inspectingThali && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setInspectingThali(null)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.93, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.93, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gold/40 max-w-2xl w-full overflow-hidden z-10 flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="relative h-48 bg-charcoal overflow-hidden shrink-0">
                <OptimizedImage
                  src={inspectingThali.image}
                  alt={inspectingThali.name}
                  priority={true}
                  targetWidth={768}
                  targetHeight={320}
                  fallbackSrc={BRAND_ASSETS.thaliHero}
                  fallbackLabel={inspectingThali.name}
                  sizes="(max-width: 767px) 100vw, 672px"
                  className="opacity-70"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal via-charcoal/40 to-transparent" />
                
                <button
                  onClick={() => setInspectingThali(null)}
                  className="absolute top-4 right-4 p-2 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors cursor-pointer z-10"
                >
                  <X className="w-5 h-5" />
                </button>

                <div className="absolute bottom-4 left-6 right-6 text-white space-y-1">
                  <span className="text-xs font-yatra text-gold-light">{inspectingThali.hindiName}</span>
                  <h3 className="text-2xl font-cormorant font-bold leading-tight">{inspectingThali.name}</h3>
                  <div className="flex items-center gap-3 text-xs font-dm text-parchment-light/90">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3 text-saffron" /> {inspectingThali.region}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Sparkles className="w-3 h-3 text-gold" /> {inspectingThali.pranaScore}% Prana Score</span>
                  </div>
                </div>
              </div>

              {/* Modal Content Scrollable Area */}
              <div className="p-6 overflow-y-auto space-y-5 flex-grow">
                {/* Spiritual & Historic Heritage */}
                <div className="p-4 rounded-2xl bg-parchment-light border border-gold/25 space-y-1.5">
                  <span className="text-[10px] font-dm font-bold text-saffron uppercase tracking-wider flex items-center gap-1">
                    <Compass className="w-3.5 h-3.5" />
                    <span>Spiritual Origin & Heritage Tradition</span>
                  </span>
                  <p className="text-xs font-dm text-charcoal/90 leading-relaxed italic">
                    "{inspectingThali.spiritualOrigin}"
                  </p>
                  {inspectingThali.dietaryTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2">
                      {inspectingThali.dietaryTags.map((tagId) => (
                        <DietaryBadgeTag
                          key={tagId}
                          id={tagId}
                          size="sm"
                          active={activeDietaryFilters.includes(tagId)}
                          onClick={(id) => toggleDietaryFilter(id)}
                        />
                      ))}
                    </div>
                  )}
                </div>

                {/* Ayurvedic Attributes Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-dm">
                  <div className="p-3 bg-white rounded-xl border border-gold/20 shadow-xs space-y-1">
                    <span className="text-[10px] text-muted block font-medium">Cooking Medium</span>
                    <span className="font-bold text-charcoal text-[11px] block">{inspectingThali.cookingMedium}</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-gold/20 shadow-xs space-y-1">
                    <span className="text-[10px] text-muted block font-medium">Dosha Harmony</span>
                    <span className="font-bold text-forest text-[11px] block">{inspectingThali.doshaEffect}</span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-gold/20 shadow-xs space-y-1 col-span-2 sm:col-span-1">
                    <span className="text-[10px] text-muted block font-medium">Purity Audit</span>
                    <span className="font-bold text-emerald-700 text-[11px] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> 100% Satvik / Ahimsa
                    </span>
                  </div>
                </div>

                {/* Complete Itemized Katori Breakdown */}
                <div className="space-y-3">
                  <h4 className="font-yatra text-sm text-charcoal flex items-center justify-between">
                    <span>Itemized Katori Breakdown ({inspectingThali.katoris.length} Sacred Offerings)</span>
                    <span className="text-[11px] font-dm font-normal text-muted">Traditional Bronze Vessels</span>
                  </h4>

                  <div className="space-y-2">
                    {inspectingThali.katoris.map((katori, kIdx) => (
                      <div
                        key={kIdx}
                        className="p-3 rounded-xl bg-white border border-gold/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-xs hover:border-gold/50 transition-colors"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-saffron-light/60 text-saffron-dark text-[10px] font-bold flex items-center justify-center font-mono">
                              {kIdx + 1}
                            </span>
                            <span className="font-dm font-bold text-xs text-charcoal">{katori.name}</span>
                            <span className="text-[10px] font-dm text-muted px-2 py-0.5 rounded-md bg-parchment">
                              {katori.portion}
                            </span>
                          </div>
                          <p className="text-[11px] font-dm text-muted/90 pl-7 leading-relaxed">
                            {katori.ayurvedicNote}
                          </p>
                        </div>

                        <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-forest-light/20 text-forest self-start sm:self-center font-bold shrink-0">
                          {katori.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Modal Footer CTA */}
              <div className="p-4 bg-parchment-light border-t border-gold/30 flex items-center justify-between gap-4 shrink-0">
                <div>
                  <span className="text-[10px] font-dm text-muted uppercase block leading-none">Complete Thali Feast</span>
                  <span className="text-xl font-cormorant font-bold text-charcoal">₹{inspectingThali.price}</span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setInspectingThali(null)}
                    className="px-4 py-2 rounded-xl border border-gold/40 text-charcoal font-dm text-xs font-bold hover:bg-gold/10 transition-colors cursor-pointer"
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleOrderThali(inspectingThali);
                      setInspectingThali(null);
                    }}
                    className="px-6 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer hover:scale-105 active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Thali to Cart</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};
