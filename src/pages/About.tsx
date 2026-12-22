import React from 'react';
import { motion } from 'framer-motion';
import { Flame, Heart, Leaf, ShieldCheck, Sparkles, UtensilsCrossed } from 'lucide-react';
import { useMenu } from '../context/MenuContext';

interface AboutProps {
  hideHeader?: boolean;
}

export const About: React.FC<AboutProps> = ({ hideHeader = false }) => {
  const { activeTenant, restaurantName, websiteConfig } = useMenu();
  const displayName = restaurantName || activeTenant?.name || 'Our Kitchen';
  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    activeTenant?.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';

  const pillars = isSattvicOutlet
    ? [
        {
          icon: <Leaf className="w-5 h-5 text-saffron-dark" />,
          title: 'Pure Sattvic Sourcing',
          desc: 'Seasonal farm produce, whole spices, and zero onion or garlic in every preparation.',
        },
        {
          icon: <Flame className="w-5 h-5 text-saffron-dark" />,
          title: 'Freshly Cooked Daily',
          desc: 'Meals are prepared in small batches honoring traditional brass-vessel methods.',
        },
        {
          icon: <Heart className="w-5 h-5 text-saffron-dark" />,
          title: 'Mindful Hospitality',
          desc: 'Nourishing thalis crafted for clarity, balance, and warm temple-town service.',
        },
      ]
    : [
        {
          icon: <Leaf className="w-5 h-5 text-saffron-dark" />,
          title: 'Responsible Sourcing',
          desc: `Daily fresh ingredients chosen for flavor, consistency, and seasonal quality at ${displayName}.`,
        },
        {
          icon: <UtensilsCrossed className="w-5 h-5 text-saffron-dark" />,
          title: 'House-Crafted Recipes',
          desc: 'Every sauce, broth, spice blend, and bake is prepared from scratch by our culinary team.',
        },
        {
          icon: <ShieldCheck className="w-5 h-5 text-saffron-dark" />,
          title: 'Kitchen Standards',
          desc: 'Transparent dietary tagging and hygienic preparation for every guest and table.',
        },
      ];

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      {!hideHeader && (
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-semibold border border-saffron/20">
            <Sparkles className="w-3.5 h-3.5 text-saffron" />
            <span>{isSattvicOutlet ? 'Our Lineage' : 'About Us'}</span>
          </div>
          <h1 className="font-yatra text-4xl sm:text-5xl text-charcoal leading-tight">
            {isSattvicOutlet ? 'Story of Sri Harivansh' : `The Story of ${displayName}`}
          </h1>
          <p className="font-cormorant italic text-lg sm:text-xl text-muted leading-relaxed">
            {isSattvicOutlet
              ? 'Rooted in devotion, seasonal purity, and the calm grace of Vedic culinary craft.'
              : `Built around honest ingredients, attentive service, and memorable dishes shared at the table.`}
          </p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-2xl overflow-hidden border border-gold/40 bg-white shadow-xs"
        >
          <img
            src={
              isSattvicOutlet
                ? '/images/spiritual_founder_1782798569206.jpg'
                : '/images/heritage_restaurant_entrance_1782899708343.jpg'
            }
            alt={isSattvicOutlet ? 'Sri Harivansh kitchen heritage' : `${displayName} dining room`}
            loading="lazy"
            className="w-full h-72 sm:h-80 object-cover"
          />
        </motion.div>

        <div className="space-y-4">
          <p className="font-dm text-xs font-bold uppercase tracking-widest text-saffron-dark">
            {isSattvicOutlet ? 'Culinary Philosophy' : 'Kitchen Philosophy'}
          </p>
          <h2 className="font-yatra text-3xl text-charcoal leading-snug">
            {isSattvicOutlet
              ? 'Simple ingredients prepared with calm intention'
              : `Crafted daily with care at ${displayName}`}
          </h2>
          <p className="font-dm text-sm sm:text-base text-muted leading-relaxed">
            {isSattvicOutlet
              ? 'Every thali begins before sunrise with hand-picked vegetables, fresh dairy, and whole spices toasted in pure ghee. Our menu keeps regional Indian recipes faithful, wholesome, and light on the palate.'
              : `Our kitchen focuses on timeless technique paired with welcoming table hospitality. Whether you are visiting for a quick lunch or a family gathering, every dish is prepared to order and clearly tagged for dietary preferences.`}
          </p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-5">
        {pillars.map((pillar) => (
          <div
            key={pillar.title}
            className="p-6 rounded-2xl bg-white border border-gold/30 shadow-xs space-y-3"
          >
            <div className="w-10 h-10 rounded-xl bg-saffron-light border border-saffron/20 flex items-center justify-center">
              {pillar.icon}
            </div>
            <h3 className="font-dm font-bold text-base text-charcoal">{pillar.title}</h3>
            <p className="font-dm text-sm text-muted leading-relaxed">{pillar.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};
