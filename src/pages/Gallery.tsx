import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, X } from 'lucide-react';
import { useMenu } from '../context/MenuContext';

interface GalleryProps {
  hideHeader?: boolean;
}

interface GalleryItem {
  id: string;
  src: string;
  title: string;
  category: 'Dishes' | 'Atmosphere' | 'Beverages';
  caption: string;
}

const SATTVIC_ITEMS: GalleryItem[] = [
  {
    id: 'thali-hero',
    src: '/images/sattvic_thali_hero_1782735771765.jpg',
    title: 'Royal Sattvic Thali',
    category: 'Dishes',
    caption: 'Balanced seasonal platter served in gleaming brass tableware.',
  },
  {
    id: 'kitchen-atmosphere',
    src: '/images/sattvic_kitchen_atmosphere_1782735786161.jpg',
    title: 'The Quiet Kitchen',
    category: 'Atmosphere',
    caption: 'Early morning prep with freshly ground spices and warm lighting.',
  },
  {
    id: 'entrance',
    src: '/images/heritage_restaurant_entrance_1782899708343.jpg',
    title: 'Courtyard Entrance',
    category: 'Atmosphere',
    caption: 'A serene stone archway welcoming diners to the dining hall.',
  },
  {
    id: 'saffron-drink',
    src: '/images/sattvic_saffron_beverage_1782735803169.jpg',
    title: 'Kesar Badam Elixir',
    category: 'Beverages',
    caption: 'Warm cardamom and saffron milk garnished with slivered pistachios.',
  },
  {
    id: 'office-box',
    src: '/images/artisan_office_lunchbox_1797439349542.jpg',
    title: 'Daily Tiffin Service',
    category: 'Dishes',
    caption: 'Neatly packed homestyle meals for offices and quiet lunches.',
  },
  {
    id: 'founder',
    src: '/images/spiritual_founder_1782798569206.jpg',
    title: 'Culinary Lineage',
    category: 'Atmosphere',
    caption: 'Decades of traditional hospitality carried forward with care.',
  },
];

const GENERAL_ITEMS: GalleryItem[] = [
  {
    id: 'biryani',
    src: '/images/biryani_feast_1797439347305.jpg',
    title: 'Signature Feast',
    category: 'Dishes',
    caption: 'Aromatic slow-cooked rice and spiced accompaniments for the table.',
  },
  {
    id: 'italian',
    src: '/images/italian_pizza_pasta_1797439349210.jpg',
    title: 'Artisan Plates',
    category: 'Dishes',
    caption: 'Hand-stretched flatbreads and house-made pasta served fresh.',
  },
  {
    id: 'buddha-bowl',
    src: '/images/vegan_buddha_bowl_1797439348900.jpg',
    title: 'Seasonal Harvest Bowl',
    category: 'Dishes',
    caption: 'Crisp roasted greens, grains, and house citrus dressing.',
  },
  {
    id: 'dining-room',
    src: '/images/heritage_restaurant_entrance_1782899708343.jpg',
    title: 'Main Dining Entrance',
    category: 'Atmosphere',
    caption: 'Warm architectural details framing the guest arrival.',
  },
  {
    id: 'lunchbox',
    src: '/images/artisan_office_lunchbox_1797439349542.jpg',
    title: 'Curated Lunch Box',
    category: 'Dishes',
    caption: 'Fresh weekday boxes packed for convenient sharing.',
  },
  {
    id: 'beverage',
    src: '/images/sattvic_saffron_beverage_1782735803169.jpg',
    title: 'House Spiced Beverage',
    category: 'Beverages',
    caption: 'Slow-infused signature drink finished with aromatic spices.',
  },
];

export const Gallery: React.FC<GalleryProps> = ({ hideHeader = false }) => {
  const { activeTenant, restaurantName, websiteConfig } = useMenu();
  const displayName = restaurantName || activeTenant?.name || 'Our Kitchen';
  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    activeTenant?.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';

  const [selectedCategory, setSelectedCategory] = useState<'All' | 'Dishes' | 'Atmosphere' | 'Beverages'>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const items = isSattvicOutlet ? SATTVIC_ITEMS : GENERAL_ITEMS;
  const filtered = useMemo(
    () => (selectedCategory === 'All' ? items : items.filter((item) => item.category === selectedCategory)),
    [items, selectedCategory]
  );

  const categories: Array<'All' | 'Dishes' | 'Atmosphere' | 'Beverages'> = [
    'All',
    'Dishes',
    'Atmosphere',
    'Beverages',
  ];

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      {!hideHeader && (
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-semibold border border-saffron/20">
            <Camera className="w-3.5 h-3.5 text-saffron" />
            <span>Gallery</span>
          </div>
          <h1 className="font-yatra text-4xl sm:text-5xl text-charcoal leading-tight">
            {isSattvicOutlet ? 'Sacred Kitchen Gallery' : `${displayName} Gallery`}
          </h1>
          <p className="font-cormorant italic text-lg sm:text-xl text-muted">
            Moments from the kitchen, dining hall, and seasonal table.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`px-4 py-2 rounded-full text-xs font-dm font-semibold transition-colors cursor-pointer border ${
              selectedCategory === category
                ? 'bg-saffron text-white border-saffron'
                : 'bg-white text-charcoal border-gold/30 hover:border-saffron/60'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightboxItem(item)}
            className="group text-left rounded-2xl overflow-hidden bg-white border border-gold/30 shadow-xs hover:shadow-md transition-shadow cursor-pointer"
          >
            <div className="overflow-hidden aspect-[4/3] bg-parchment-dark">
              <img
                src={item.src}
                alt={item.title}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-4 space-y-1">
              <p className="font-dm text-[11px] font-semibold uppercase tracking-wider text-saffron-dark">
                {item.category}
              </p>
              <h3 className="font-dm font-bold text-base text-charcoal">{item.title}</h3>
              <p className="font-dm text-xs text-muted leading-relaxed">{item.caption}</p>
            </div>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {lightboxItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
            onClick={() => setLightboxItem(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setLightboxItem(null)}
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={lightboxItem.src}
                alt={lightboxItem.title}
                className="w-full max-h-[70vh] object-cover"
              />
              <div className="p-5 space-y-1">
                <h3 className="font-dm font-bold text-lg text-charcoal">{lightboxItem.title}</h3>
                <p className="font-dm text-sm text-muted">{lightboxItem.caption}</p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
