import thaliHeroImg from '../assets/images/sattvic_thali_hero_1782735771765.jpg';
import gujaratThaliImg from '../assets/images/gujarat_sattvic_thali_1795192478955.jpg';
import southSadyaImg from '../assets/images/south_indian_sadya_1795192478828.jpg';
import banarasiThaliImg from '../assets/images/banarasi_festive_thali_1795192480748.jpg';
import entranceImg from '../assets/images/heritage_restaurant_entrance_1782899708343.jpg';
import kitchenImg from '../assets/images/sattvic_kitchen_atmosphere_1782735786161.jpg';
import beverageImg from '../assets/images/sattvic_saffron_beverage_1782735803169.jpg';
import founderImg from '../assets/images/spiritual_founder_1782798569206.jpg';
import fineDiningImg from '../assets/images/showcase_fine_dining_1796886629264.jpg';
import cafeBakeryImg from '../assets/images/showcase_cafe_bakery_1796886631088.jpg';
import craftGrillImg from '../assets/images/showcase_craft_grill_1796886628666.jpg';
import biryaniFeastImg from '../assets/images/biryani_feast_1797439347305.jpg';
import italianPizzaPastaImg from '../assets/images/italian_pizza_pasta_1797439349210.jpg';
import veganBowlImg from '../assets/images/vegan_buddha_bowl_1797439348900.jpg';
import officeLunchBoxImg from '../assets/images/artisan_office_lunchbox_1797439349542.jpg';

export const BRAND_ASSETS = {
  thaliHero: thaliHeroImg,
  gujaratThali: gujaratThaliImg,
  southSadya: southSadyaImg,
  banarasiThali: banarasiThaliImg,
  entrance: entranceImg,
  kitchen: kitchenImg,
  beverage: beverageImg,
  founder: founderImg,
  fineDiningShowcase: fineDiningImg,
  cafeBakeryShowcase: cafeBakeryImg,
  craftGrillShowcase: craftGrillImg,
  biryaniFeast: biryaniFeastImg,
  italianPizzaPasta: italianPizzaPastaImg,
  veganBowl: veganBowlImg,
  officeLunchBox: officeLunchBoxImg,
  heroSlides: [
    thaliHeroImg,
    entranceImg,
    kitchenImg,
    beverageImg,
  ],
  platformFormats: [
    {
      id: 'format-fine-dining',
      state: 'Fine Dining',
      title: 'Tasting Menus & Table Service',
      subtitle: 'Tasting courses, wine & pairing notes, table reservation sync, and instant VIP service bells.',
      image: fineDiningImg,
    },
    {
      id: 'format-cafe-bakery',
      state: 'Cafés & Bakeries',
      title: 'All-Day Brunch & Brew Menus',
      subtitle: 'Automated breakfast-to-high-tea menu scheduling, custom milk/size add-ons, and zero-app QR ordering.',
      image: cafeBakeryImg,
    },
    {
      id: 'format-craft-grill',
      state: 'Grills, Bars & QSR',
      title: 'Live 86 Sync & Kitchen KDS',
      subtitle: 'Instant sold-out toggles, priority Kitchen Display tickets, table occupancy locks & thermal POS labels.',
      image: craftGrillImg,
    },
    {
      id: 'format-regional-heritage',
      state: 'Regional & Thali',
      title: 'Multi-State Culinary Portals',
      subtitle: 'State-by-state dish discovery, custom thali builders, dietary filters & printable daily menu sheets.',
      image: thaliHeroImg,
    },
  ],
  regionalThalis: [
    {
      id: 'rajasthan-royal-thali',
      state: 'Rajasthan',
      title: 'Marwari Royal Bati Thali',
      subtitle: 'Roasted wheat baati finished in A2 bilona ghee with panchrangi dal & churma',
      image: thaliHeroImg,
    },
    {
      id: 'gujarat-kathiyawadi-thali',
      state: 'Gujarat',
      title: 'Kathiyawadi Sattvic Utsav Thali',
      subtitle: 'Seasonal surti undhiyu, hand-patted bajra rotla, dhokla & saffron shrikhand',
      image: gujaratThaliImg,
    },
    {
      id: 'kerala-onam-sadya',
      state: 'Kerala',
      title: 'Dakshin Banana Leaf Sadya',
      subtitle: 'Steaming matta rice, parippu dal, coconut avial, lacy appam & golden payasam',
      image: southSadyaImg,
    },
    {
      id: 'uttar-pradesh-banarasi-thali',
      state: 'Uttar Pradesh',
      title: 'Kashi Bedmi & Festive Kansa Thali',
      subtitle: 'Spiced crisp bedmi poori, heirloom aloo tamatar, saffron kofta & warm jalebi',
      image: banarasiThaliImg,
    }
  ]
};
