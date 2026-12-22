import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check, ShoppingBag, Wind, Flame, Droplets, Heart, Info, ArrowRight, HelpCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useMenu } from '../context/MenuContext';
import { menuData, Dish } from '../data/menuData';
import { BRAND_ASSETS } from '../utils/brandAssets';

type DoshaType = 'vata' | 'pitta' | 'kapha';

interface DoshaProfile {
  id: DoshaType;
  name: string;
  sanskritName: string;
  elements: string;
  icon: React.ReactNode;
  color: string;
  bgGrad: string;
  accentText: string;
  description: string;
  traits: string[];
  balancingSecrets: string[];
  recommendedIngredients: string[];
  dishIds: string[]; // Dishes from menuData that balance this dosha
}

const doshaProfiles: DoshaProfile[] = [
  {
    id: 'vata',
    name: 'Vata',
    sanskritName: 'वात ✦ Wind & Ether',
    elements: 'Air & Space',
    icon: <Wind className="w-6 h-6" />,
    color: '#0284C7', // Sky Blue
    bgGrad: 'from-sky-50 to-sky-100/50',
    accentText: 'text-sky-700',
    description: 'Vata controls motion, breathing, heartbeats, and tissue movement. When balanced, it fosters rich creativity, dynamic energy, and flexible thinking. When imbalanced, it manifests as anxiety, restlessness, coldness, and dryness.',
    traits: [
      'Light, thin body frame with creative & artistic intellect',
      'Prefers warm, humid environments',
      'Often experiences variable appetite and quick fatigue',
      'Learns quickly but forgets quickly; active mind'
    ],
    balancingSecrets: [
      'Favor warm, moist, cooked, and grounding food portions',
      'Introduce healthy, nourishing fats like pure organic Ghee',
      'Stick to a consistent, calm eating routine',
      'Enjoy sweet, sour, and salty tastes'
    ],
    recommendedIngredients: ['Warm Ghee', 'Cumin & Ginger', 'Cardamom', 'Fresh Basmati Rice'],
    dishIds: ['2', '5', '8'] // Example dish IDs from menuData (Kitchari, Saffron Rice, Golden Milk etc.)
  },
  {
    id: 'pitta',
    name: 'Pitta',
    sanskritName: 'पित्त ✦ Fire & Water',
    elements: 'Fire & Water',
    icon: <Flame className="w-6 h-6" />,
    color: '#EA580C', // Amber Orange
    bgGrad: 'from-amber-50 to-amber-100/50',
    accentText: 'text-amber-700',
    description: 'Pitta governs digestion, metabolism, temperature, and intellect. When balanced, it expresses as deep intelligence, high leadership, and perfect digestion. When imbalanced, it triggers heat, anger, impatience, and acidity.',
    traits: [
      'Medium build with sharp intellect, determination, and focus',
      'Thrives in cooler climates; strong digestion and robust appetite',
      'Articulate speakers, organized, but prone to perfectionism',
      'Sensitive skin and body temperature'
    ],
    balancingSecrets: [
      'Favor cooling, refreshing, and moderately dry foods',
      'Incorporate cooling herbs like Mint, Coriander, and Fennel',
      'Avoid spicy, fried, highly acidic, or fermented meals',
      'Enjoy sweet, bitter, and astringent flavors'
    ],
    recommendedIngredients: ['Fennel', 'Fresh Coconut', 'Rose Petals', 'Coriander'],
    dishIds: ['3', '6', '9'] // Example dish IDs from menuData
  },
  {
    id: 'kapha',
    name: 'Kapha',
    sanskritName: 'कफ ✦ Earth & Water',
    elements: 'Earth & Water',
    icon: <Droplets className="w-6 h-6" />,
    color: '#16A34A', // Forest Green
    bgGrad: 'from-green-50 to-green-100/50',
    accentText: 'text-green-700',
    description: 'Kapha governs structure, lubrication, and emotional stability. When balanced, it expresses as profound calmness, sweet compassion, loyalty, and immune strength. When imbalanced, it leads to lethargy, congestion, and attachment.',
    traits: [
      'Strong, broad skeletal frame with great physical endurance',
      'Gentle, compassionate, loving, and highly stable nature',
      'Slow digestion; easily accumulates water or weight',
      'Deep, restful sleep; dislikes damp, cold climates'
    ],
    balancingSecrets: [
      'Favor light, warm, dry, and stimulating meals',
      'Incorporate warm warming spices like Black Pepper, Ginger, and Mustard seeds',
      'Keep portions light and minimize heavy oils or dairy',
      'Enjoy pungent, bitter, and astringent tastes'
    ],
    recommendedIngredients: ['Ginger Powder', 'Black Pepper', 'Tulsi', 'Turmeric'],
    dishIds: ['1', '4', '7'] // Example dish IDs from menuData
  }
];

export const AyurvedicRecommender: React.FC = () => {
  const [activeDosha, setActiveDosha] = useState<DoshaType>('pitta');
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [calculatedDosha, setCalculatedDosha] = useState<DoshaType | null>(null);
  const [addedItems, setAddedItems] = useState<Record<string, boolean>>({});
  const { addToCart } = useCart();

  const quizQuestions = [
    {
      id: 1,
      text: "How would you describe your general physical frame?",
      options: [
        { label: "Light, slender, and bony. Hard to gain weight.", value: "vata" },
        { label: "Medium build, muscular, and well-proportioned.", value: "pitta" },
        { label: "Broad, strong, and well-developed. Tends to gain weight easily.", value: "kapha" }
      ]
    },
    {
      id: 2,
      text: "Which climate or environment makes you feel most comfortable?",
      options: [
        { label: "Warm, sunny, or damp weather. I dislike cold & wind.", value: "vata" },
        { label: "Cool, airy climates. I overheat easily and dislike strong sun.", value: "pitta" },
        { label: "Warm, dry climates. I feel heavy in cold or rainy seasons.", value: "kapha" }
      ]
    },
    {
      id: 3,
      text: "How would you describe your mind and thought pattern?",
      options: [
        { label: "Creative, fast-moving, changing ideas frequently.", value: "vata" },
        { label: "Highly focused, analytical, goal-oriented, and precise.", value: "pitta" },
        { label: "Calm, slow, methodical, peaceful, and emotional.", value: "kapha" }
      ]
    }
  ];

  const handleOptionSelect = (qId: number, value: string) => {
    setQuizAnswers(prev => ({ ...prev, [qId]: value }));
  };

  const calculateResult = () => {
    const counts = { vata: 0, pitta: 0, kapha: 0 };
    Object.values(quizAnswers).forEach(val => {
      counts[val as DoshaType] += 1;
    });

    let highest: DoshaType = 'pitta';
    let max = -1;
    (Object.keys(counts) as DoshaType[]).forEach(k => {
      if (counts[k] > max) {
        max = counts[k];
        highest = k;
      }
    });

    setCalculatedDosha(highest);
    setActiveDosha(highest);
    setQuizFinished(true);
  };

  const resetQuiz = () => {
    setQuizAnswers({});
    setQuizFinished(false);
    setCalculatedDosha(null);
  };

  const handleAddToCart = (dish: Dish) => {
    const defaultComponents = dish.components.map(c => ({
      name: c.name,
      countAdjustment: 0,
      extraPrice: c.extraPrice || 0
    }));

    addToCart({
      dishId: dish.id,
      name: dish.name,
      region: dish.region,
      basePrice: dish.price,
      quantity: 1,
      spiceLevel: dish.hasSpiceLevel ? 'Medium' : undefined,
      sweetnessLevel: dish.hasSweetnessLevel ? 'Regular' : undefined,
      components: defaultComponents,
      specialRequest: ''
    });

    setAddedItems(prev => ({ ...prev, [dish.id]: true }));
    setTimeout(() => {
      setAddedItems(prev => ({ ...prev, [dish.id]: false }));
    }, 1500);
  };

  const getDishesForDosha = (dishIds: string[]): Dish[] => {
    return menuData.filter(d => dishIds.includes(d.id));
  };

  const { websiteConfig } = useMenu();
  const selectedProfile = doshaProfiles.find(p => p.id === activeDosha)!;

  const sectionTitle = websiteConfig?.ayurvedicSectionTitle || 'Ayurvedic Energy Harmonizer';
  const badgeText = websiteConfig?.ayurvedicBadgeText || '✦ Charaka Samhita Precision ✦';
  const sectionDesc = websiteConfig?.ayurvedicDescription || 'According to the Charaka Samhita, we are all composed of three fundamental life forces. Explore your dominant energy type below and dine on targeted, consecrated dishes cooked to restore your inner balance.';
  const fontFamily = websiteConfig?.ayurvedicFontFamily || 'font-yatra';
  const headingColor = websiteConfig?.ayurvedicHeadingColor || '#2C1810';
  const textColor = websiteConfig?.ayurvedicTextColor || '#6B5E55';
  const accentColor = websiteConfig?.ayurvedicAccentColor || '#C8650A';
  const themeBg = websiteConfig?.ayurvedicThemeBg || 'parchment';

  const getBgClass = () => {
    switch (themeBg as string) {
      case 'white':
      case 'white-clean':
        return 'bg-white border-slate-200 shadow-xl';
      case 'sage':
        return 'bg-gradient-to-br from-[#EDF5F0] to-[#E2EEE7] border-emerald-300 shadow-xl';
      case 'amber':
      case 'amber-glow':
        return 'bg-gradient-to-br from-[#FEF7EE] to-[#FDE8D0] border-amber-300 shadow-xl';
      case 'sand':
        return 'bg-gradient-to-br from-[#F5F0EB] to-[#ECE3D9] border-stone-300 shadow-xl';
      case 'forest-dark':
        return 'bg-gradient-to-br from-[#0F2A1D] to-[#081810] text-parchment border-emerald-800 shadow-xl';
      case 'maroon-royal':
        return 'bg-gradient-to-br from-[#3B1214] to-[#250B0C] text-parchment border-rose-900 shadow-xl';
      case 'midnight-slate':
        return 'bg-gradient-to-br from-[#18181B] to-[#09090B] text-parchment border-zinc-700 shadow-xl';
      case 'parchment':
      default:
        return 'bg-gradient-to-br from-parchment to-parchment-light border-gold/45 shadow-2xl';
    }
  };

  return (
    <div id="ayurvedic-wellness-recommender" className={`w-full py-12 md:py-16 ${getBgClass()} rounded-3xl border overflow-hidden relative transition-all`}>
      
      {/* Background aesthetics */}
      <div className="absolute inset-0 bg-[radial-gradient(#C8650A_0.75px,transparent_0.75px)] [background-size:20px_20px] opacity-5 pointer-events-none" />
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-saffron/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-80 h-80 bg-forest/10 rounded-full blur-3xl pointer-events-none" />
      
      <div className="max-w-6xl mx-auto px-6 lg:px-10 relative z-10">
        
        {/* Header Section */}
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <div 
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-dm font-semibold border shadow-xs select-none"
            style={{ 
              backgroundColor: `${accentColor}15`, 
              borderColor: `${accentColor}30`, 
              color: accentColor 
            }}
          >
            <Heart className="w-3.5 h-3.5 animate-pulse" style={{ color: accentColor }} />
            <span className="uppercase tracking-widest text-[9px] font-bold">{badgeText}</span>
          </div>
          <h2 
            className={`text-3.5xl md:text-4.5xl ${fontFamily} tracking-wide leading-tight`}
            style={{ color: headingColor }}
          >
            {sectionTitle}
          </h2>
          {websiteConfig?.ayurvedicSectionSubtitle && (
            <p 
              className="font-cormorant italic text-lg sm:text-xl -mt-1"
              style={{ color: accentColor }}
            >
              {websiteConfig.ayurvedicSectionSubtitle}
            </p>
          )}
          <p 
            className="text-xs sm:text-sm font-dm leading-relaxed"
            style={{ color: textColor }}
          >
            {sectionDesc}
          </p>
        </div>

        {/* Outer container splitting interactive assessment with Dosha Info Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT PANEL: Prakriti Quick Assessment Tool (4 cols) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-gold/25 shadow-xl p-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-saffron/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="flex items-center gap-2 border-b border-gold/15 pb-4 mb-5">
              <HelpCircle className="w-5 h-5 text-saffron" />
              <h3 className="font-yatra text-base text-charcoal tracking-wide">Prakriti Assessment Quiz</h3>
            </div>

            {!quizFinished ? (
              <div className="space-y-6">
                <p className="text-xs font-dm text-muted leading-relaxed">
                  Answer these simple physical and mental traits to compute your dominant current dosha recommendation automatically.
                </p>

                <div className="space-y-5">
                  {quizQuestions.map((q, idx) => (
                    <div key={q.id} className="space-y-2.5">
                      <span className="text-[10px] font-dm text-saffron font-bold uppercase tracking-wider block">Question {idx + 1} of 3</span>
                      <p className="font-dm text-xs font-medium text-charcoal/90">{q.text}</p>
                      
                      <div className="space-y-1.5">
                        {q.options.map((opt) => {
                          const isSelected = quizAnswers[q.id] === opt.value;
                          return (
                            <button
                              key={opt.value}
                              onClick={() => handleOptionSelect(q.id, opt.value)}
                              className={`w-full p-3 text-left font-dm text-xs rounded-xl border transition-all duration-200 cursor-pointer ${
                                isSelected
                                  ? 'bg-forest/10 border-forest text-forest-dark font-semibold shadow-xs'
                                  : 'bg-parchment-light border-gold/15 text-charcoal/85 hover:bg-gold/5 hover:border-gold/30'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={calculateResult}
                  disabled={Object.keys(quizAnswers).length < 3}
                  className={`w-full py-3.5 rounded-xl font-dm text-xs font-semibold uppercase tracking-wider transition-all shadow-md ${
                    Object.keys(quizAnswers).length < 3
                      ? 'bg-gray-100 text-gray-400 border border-gray-200 cursor-not-allowed'
                      : 'bg-saffron hover:bg-saffron-dark text-white cursor-pointer hover:-translate-y-0.5'
                  }`}
                >
                  Calculate My Dosha
                </button>
              </div>
            ) : (
              <div className="text-center space-y-6 py-4">
                <div className="w-20 h-20 rounded-full bg-forest/10 border-2 border-forest flex items-center justify-center mx-auto shadow-inner animate-pulse">
                  <Sparkles className="w-9 h-9 text-forest" />
                </div>
                
                <div className="space-y-2">
                  <span className="text-[10px] font-dm text-muted uppercase tracking-widest font-bold block">Your Calculated Dominant Energy</span>
                  <h4 className="text-3.5xl font-yatra text-forest-dark capitalize leading-none">
                    {calculatedDosha}
                  </h4>
                  <span className="text-xs font-yatra text-gold italic">
                    {doshaProfiles.find(p => p.id === calculatedDosha)?.sanskritName}
                  </span>
                </div>

                <p className="text-xs font-dm text-muted leading-relaxed px-2">
                  We have automatically adapted the healing secrets and specialized dish recommendations in the panel to the right to help harmonize your energy.
                </p>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    onClick={() => {
                      if (calculatedDosha) setActiveDosha(calculatedDosha);
                    }}
                    className="w-full py-3 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-semibold transition-all cursor-pointer shadow-md"
                  >
                    View Recommended Foods Below
                  </button>
                  <button
                    onClick={resetQuiz}
                    className="w-full py-2 bg-transparent text-saffron hover:text-saffron-dark font-dm text-[11px] font-bold underline transition-all cursor-pointer"
                  >
                    Retake General Assessment Quiz
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* RIGHT PANEL: Dynamic Tabbed Dosha Cabinet (7 cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-6">
            
            {/* Tab Switches */}
            <div className="flex bg-white p-1.5 rounded-xl border border-gold/20 shadow-md">
              {doshaProfiles.map((p) => {
                const isActive = activeDosha === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => setActiveDosha(p.id)}
                    className={`flex-1 py-3 rounded-lg font-dm text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer ${
                      isActive
                        ? 'bg-charcoal text-white shadow-md scale-102'
                        : 'text-charcoal/70 hover:bg-gold/10 hover:text-charcoal'
                    }`}
                  >
                    <span style={{ color: isActive ? '#FFFFFF' : p.color }}>{p.icon}</span>
                    <span>{p.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Main Information Panel */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeDosha}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.35 }}
                className={`bg-white rounded-2xl border border-gold/25 p-6 sm:p-8 shadow-xl space-y-6 relative overflow-hidden`}
              >
                
                {/* Floating Corner element icon */}
                <div 
                  className={`absolute -top-10 -right-10 w-28 h-28 rounded-full flex items-center justify-center opacity-8 pointer-events-none`}
                  style={{ backgroundColor: selectedProfile.color + '20' }}
                >
                  <div className="scale-150 transform translate-x-2 translate-y-2" style={{ color: selectedProfile.color }}>
                    {selectedProfile.icon}
                  </div>
                </div>

                {/* Profile Header */}
                <div className="border-b border-gold/15 pb-4">
                  <div className="flex items-center gap-2 text-xs font-dm font-semibold text-muted mb-1.5">
                    <span>Elements:</span>
                    <span className="font-bold text-charcoal/85 bg-parchment px-2 py-0.5 rounded border border-gold/15">
                      {selectedProfile.elements}
                    </span>
                  </div>
                  <h3 className="text-3xl font-yatra text-charcoal tracking-wide leading-none">
                    {selectedProfile.name} Profile
                  </h3>
                  <span className="text-xs font-yatra text-gold-dark mt-1 block">
                    {selectedProfile.sanskritName}
                  </span>
                </div>

                {/* Overview Text */}
                <p className="font-dm text-xs sm:text-sm text-charcoal/80 leading-relaxed">
                  {selectedProfile.description}
                </p>

                {/* Dual Lists grid: Traits & Balancing Secrets */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  <div className="space-y-3 bg-parchment-light p-4 rounded-xl border border-gold/15">
                    <span className="text-[10px] font-dm text-muted uppercase tracking-wider font-bold block flex items-center gap-1.5">
                      <Info className="w-3 h-3 text-gold-dark" />
                      Common Physical Traits
                    </span>
                    <ul className="space-y-2">
                      {selectedProfile.traits.map((trait, idx) => (
                        <li key={idx} className="flex gap-2 items-start text-[11px] font-dm text-charcoal/85 leading-normal">
                          <span className="text-gold font-bold mt-0.5">•</span>
                          <span>{trait}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3 bg-forest/5 p-4 rounded-xl border border-forest/15">
                    <span className="text-[10px] font-dm text-forest-dark uppercase tracking-wider font-bold block flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-forest" />
                      Ayurvedic Balancing Secrets
                    </span>
                    <ul className="space-y-2">
                      {selectedProfile.balancingSecrets.map((secret, idx) => (
                        <li key={idx} className="flex gap-2 items-start text-[11px] font-dm text-charcoal/85 leading-normal">
                          <Check className="w-3 h-3 text-forest flex-shrink-0 mt-0.5" />
                          <span>{secret}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Recommended Ayurvedic Ingredients tag cloud */}
                <div className="space-y-2">
                  <span className="text-[10px] font-dm text-muted uppercase tracking-widest font-bold block">Highly Healing Ingredients:</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedProfile.recommendedIngredients.map((ing) => (
                      <span key={ing} className="px-3 py-1 bg-white border border-gold/25 rounded-full font-dm text-xs font-semibold text-charcoal/90 shadow-2xs flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-saffron" />
                        {ing}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Clickable Recommended Menu Portions Grid */}
                <div className="space-y-3 pt-4 border-t border-gold/15">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-dm text-saffron-dark uppercase tracking-widest font-bold">
                      Sattvic Food Remedies to Re-balance
                    </span>
                    <span className="text-[10px] font-dm text-muted italic">Click portion to order</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {getDishesForDosha(selectedProfile.dishIds).map((dish) => (
                      <motion.div
                        key={dish.id}
                        whileHover={{ scale: 1.02 }}
                        className="bg-white rounded-xl border border-gold/15 hover:border-saffron/40 p-3 flex flex-col justify-between group cursor-pointer shadow-2xs hover:shadow-md transition-all relative overflow-hidden"
                      >
                        <div className="space-y-1.5">
                          {/* Mini Thumbnail */}
                          <div className="w-full h-20 rounded-lg overflow-hidden bg-parchment border border-gold/10 relative">
                            <img 
                              src={dish.image || BRAND_ASSETS.thaliHero} 
                              alt={dish.name} 
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-1 right-1 bg-white/90 text-[9px] font-dm font-bold text-saffron px-1.5 py-0.5 rounded shadow-xs">
                              ₹{dish.price}
                            </span>
                          </div>
                          
                          <h4 className="font-yatra text-xs text-charcoal tracking-wide truncate group-hover:text-saffron-dark leading-snug">
                            {dish.name}
                          </h4>
                          <p className="text-[10px] font-dm text-muted leading-tight line-clamp-2">
                            {dish.description}
                          </p>
                        </div>

                        {/* Order portions button trigger */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddToCart(dish);
                          }}
                          className={`w-full py-1.5 mt-3 rounded-lg font-dm text-[10px] font-bold transition-all flex items-center justify-center gap-1 ${
                            addedItems[dish.id]
                              ? 'bg-forest text-white'
                              : 'bg-saffron/10 hover:bg-saffron text-saffron-dark hover:text-white border border-saffron/20'
                          }`}
                        >
                          {addedItems[dish.id] ? (
                            <>
                              <Check className="w-3 h-3 text-white" />
                              <span>Portion Added!</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3 h-3" />
                              <span>Add Portion</span>
                            </>
                          )}
                        </button>
                      </motion.div>
                    ))}
                  </div>
                </div>

              </motion.div>
            </AnimatePresence>

          </div>

        </div>

      </div>

    </div>
  );
};
