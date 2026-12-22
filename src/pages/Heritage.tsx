import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ImageIcon, Award, Sparkles, UtensilsCrossed } from 'lucide-react';
import { About } from './About';
import { Gallery } from './Gallery';
import { Journal } from './Journal';
import { RegionalThaliMasonry } from '../components/heritage/RegionalThaliMasonry';
import { JaliTexture } from '../components/JaliTexture';
import { useMenu } from '../context/MenuContext';

type HeritageTab = 'story' | 'thalis' | 'gallery' | 'chronicles';

export const Heritage: React.FC = () => {
  const { activeTenant, restaurantName, websiteConfig } = useMenu();
  const displayName = restaurantName || activeTenant?.name || 'Culinary';
  const isSattvicOutlet =
    activeTenant?.slug === 'sri-harivansh' ||
    activeTenant?.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';
  const [activeTab, setActiveTab] = useState<HeritageTab>('story');

  // Parse hash or search params to set initial tab if needed
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as HeritageTab;
    if (tabParam && ['story', 'thalis', 'gallery', 'chronicles'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  const tabItems = [
    { id: 'story', label: 'Our Story', icon: <Award className="w-4 h-4" /> },
    { id: 'thalis', label: 'Regional Thalis', icon: <UtensilsCrossed className="w-4 h-4" /> },
    { id: 'gallery', label: isSattvicOutlet ? 'Sacred Gallery' : 'Kitchen Gallery', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'chronicles', label: isSattvicOutlet ? "Satvik's Journal" : 'Culinary Journal', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="bg-parchment min-h-screen text-charcoal pb-12 relative overflow-hidden"
    >
      <JaliTexture variant="stars" opacity={0.24} />

      {/* Main Luxury Header */}
      <header className="py-12 bg-parchment-dark border-b border-gold text-center relative z-10 select-none">
        <div className="max-w-3xl mx-auto px-4 space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-saffron-light text-saffron-dark rounded-full text-xs font-dm font-semibold border border-saffron/20 shadow-xs">
            <Sparkles className="w-3.5 h-3.5 text-saffron" />
            <span>{isSattvicOutlet ? 'Sri Harivansh Heritage' : `${displayName} Story`}</span>
          </div>
          <h1 className="font-yatra text-4.5xl sm:text-5xl text-charcoal leading-tight">
            {isSattvicOutlet ? 'Heritage & Chronicles' : `${displayName} & Kitchen Craft`}
          </h1>
          <p className="font-cormorant italic text-lg sm:text-xl text-muted leading-relaxed max-w-xl mx-auto">
            {isSattvicOutlet
              ? '"Discover our spiritual origins, honest culinary methods, diverse regional thali feasts, and active journaling of pure Vedic food life."'
              : `"Explore the sourcing philosophy, signature recipes, culinary craft, and kitchen stories behind ${displayName}."`}
          </p>
        </div>

        {/* Tab Selector Buttons */}
        <div className="max-w-2xl mx-auto px-4 mt-8">
          <div className="flex bg-white p-1 rounded-full border border-gold/30 shadow-xs">
            {tabItems.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as HeritageTab)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-3 sm:px-4 rounded-full font-dm text-xs font-semibold tracking-wide transition-all whitespace-nowrap cursor-pointer relative ${
                  activeTab === tab.id
                    ? 'text-white'
                    : 'text-charcoal hover:text-saffron'
                }`}
              >
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeHeritageTab"
                    className="absolute inset-0 bg-saffron rounded-full z-0"
                    transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                  />
                )}
                <span className="relative z-10">{tab.icon}</span>
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Render selected content tab */}
      <main className="relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
          >
            {activeTab === 'story' && <About hideHeader={true} />}
            {activeTab === 'thalis' && <RegionalThaliMasonry />}
            {activeTab === 'gallery' && <Gallery hideHeader={true} />}
            {activeTab === 'chronicles' && <Journal hideHeader={true} />}
          </motion.div>
        </AnimatePresence>
      </main>
    </motion.div>
  );
};
