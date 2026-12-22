import React, { useState, useEffect } from 'react';
import { openExternalSafely } from '../utils/safeExternalLink';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  HelpCircle, Check, Users, Shield, Clock, Send, Calendar, Box, Leaf, ArrowRight, MessageSquare,
  Sparkles, RotateCcw, Plus, Trash2, X, Calculator, Utensils
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LotusDivider } from '../components/LotusDivider';
import { SattvicParticles } from '../components/SattvicParticles';
import { JaliTexture } from '../components/JaliTexture';
import { BulkOrderCalculator } from '../components/BulkOrderCalculator';
import { useMenu, defaultCustomBoxConfig } from '../context/MenuContext';
import { useCurrencyStore } from '../utils/currencyStore';
import { BRAND_ASSETS } from '../utils/brandAssets';
import { recordDemoOrder } from '../utils/demoOrderSession';

type MealType = 'standard' | 'premium' | 'breakfast' | 'custom' | 'none';

interface DayPlan {
  day: string;
  meal: MealType;
}

export interface CustomItem {
  id: string;
  name: string;
  category: 'grain' | 'dal' | 'curry' | 'side' | 'sweet';
  desc: string;
  badge?: string;
  color: string;
  image?: string;
}

export const CUSTOM_ITEMS: CustomItem[] = defaultCustomBoxConfig.items.map(it => ({
  id: it.id,
  name: it.name,
  category: it.category,
  desc: it.desc,
  color: it.color,
  image: it.image
}));

export interface OfficeBoxServiceProps {
  isDemoMode?: boolean;
}

export const OfficeBoxService: React.FC<OfficeBoxServiceProps> = ({ isDemoMode = false }) => {
  const navigate = useNavigate();
  const {
    whatsappNumber,
    startOrderTracking,
    customBoxConfig,
    dishes,
    activeTenant,
    websiteConfig,
  } = useMenu();
  const { formatMenuPrice } = useCurrencyStore();
  const cleanWhatsApp = whatsappNumber.replace(/[^0-9]/g, '');
  const displayName = activeTenant?.name || websiteConfig?.restaurantName || 'Sri Harivansh Kitchens';
  const isSattvicOutlet =
    !activeTenant ||
    activeTenant.slug === 'sri-harivansh' ||
    activeTenant.id === 'sri-harivansh' ||
    websiteConfig?.dietaryModel === 'pure-sattvic';
  const effectiveIsDemo =
    isDemoMode || (typeof window !== 'undefined' && window.location.pathname === '/demo');

  const boxItems = customBoxConfig?.items && customBoxConfig.items.length > 0 ? customBoxConfig.items : CUSTOM_ITEMS;
  const adminMinDishes = customBoxConfig?.minDishes || 3;

  const [customBoxes, setCustomBoxes] = useState<Record<string, string[]>>({});

  // Helper to get real-time synced item price from live dishes table
  const getItemRealtimePrice = (item: { id: string; name: string; price?: number }): number => {
    const liveDish = dishes.find(d => 
      d.id === item.id || 
      d.name.toLowerCase() === item.name.toLowerCase() || 
      d.name.toLowerCase().includes(item.name.toLowerCase()) || 
      item.name.toLowerCase().includes(d.name.toLowerCase())
    );
    if (liveDish && liveDish.price) {
      return Math.round(liveDish.price * 0.35); // Real-time portion price derived from live dish
    }
    return item.price || 45;
  };

  // Weekly planner state (Mon to Sat)
  const [weeklyPlan, setWeeklyPlan] = useState<DayPlan[]>([
    { day: 'Monday', meal: 'standard' },
    { day: 'Tuesday', meal: 'standard' },
    { day: 'Wednesday', meal: 'premium' },
    { day: 'Thursday', meal: 'standard' },
    { day: 'Friday', meal: 'premium' },
    { day: 'Saturday', meal: 'none' },
  ]);

  // Recurring corporate subscription scheduler & bulk delivery time slot state
  type RecurrenceCadence = 'weekly' | 'biweekly' | 'monthly';
  const [recurrenceCadence, setRecurrenceCadence] = useState<RecurrenceCadence>('weekly');
  const [teamHeadcount, setTeamHeadcount] = useState<number>(25);
  const [subscriptionStartDate, setSubscriptionStartDate] = useState<string>(() => {
    const nextMon = new Date();
    nextMon.setDate(nextMon.getDate() + ((1 + 7 - nextMon.getDay()) % 7 || 7));
    return nextMon.toISOString().split('T')[0];
  });
  const BULK_DELIVERY_SLOTS = [
    {
      id: '08:00 AM - 08:45 AM (Breakfast Dispatch)',
      shortTime: '08:00 – 08:45 AM',
      label: 'Morning Breakfast Wave',
      cutoff: 'Cutoff 6:00 AM',
    },
    {
      id: '11:30 AM - 12:00 PM (Early Lunch)',
      shortTime: '11:30 – 12:00 PM',
      label: 'Early Lunch Batch',
      cutoff: 'Cutoff 9:00 AM',
    },
    {
      id: '12:00 PM - 12:30 PM (Peak Corporate Lunch)',
      shortTime: '12:00 – 12:30 PM',
      label: 'Peak Corporate Lunch',
      cutoff: 'Cutoff 9:30 AM',
    },
    {
      id: '12:30 PM - 01:00 PM (Second Lunch Wave)',
      shortTime: '12:30 – 01:00 PM',
      label: 'Second Lunch Wave',
      cutoff: 'Cutoff 10:00 AM',
    },
    {
      id: '04:00 PM - 04:30 PM (High-Tea & Snacks)',
      shortTime: '04:00 – 04:30 PM',
      label: 'Evening High-Tea',
      cutoff: 'Cutoff 1:30 PM',
    },
    {
      id: '07:00 PM - 07:30 PM (Late Shift Dinner)',
      shortTime: '07:00 – 07:30 PM',
      label: 'Late Shift Dinner',
      cutoff: 'Cutoff 4:30 PM',
    },
  ] as const;

  // Custom meal box builder state
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  const [customerMaxDishes, setCustomerMaxDishes] = useState<number>(Math.max(adminMinDishes, 5));
  const [activeCategory, setActiveCategory] = useState<'grain' | 'dal' | 'curry' | 'side' | 'sweet'>('grain');
  const [isConsecrated, setIsConsecrated] = useState<boolean>(false);
  const [mantraType, setMantraType] = useState<'krishna' | 'gayatri' | 'none'>('none');
  const [consecrateProgress, setConsecrateProgress] = useState<number>(0);
  const [isConsecrating, setIsConsecrating] = useState<boolean>(false);
  const [thaliSelections, setThaliSelections] = useState<Record<string, string>>({
    grain: '',
    dal: '',
    curry: '',
    side: '',
    sweet: '',
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sync state when day changes or customBoxes are updated
  const boxItemsRef = React.useRef(boxItems);
  boxItemsRef.current = boxItems;

  useEffect(() => {
    const ids = customBoxes[selectedDay] || [];
    const loadedSelections: Record<string, string> = {
      grain: '',
      dal: '',
      curry: '',
      side: '',
      sweet: '',
    };
    ids.forEach(id => {
      const match = boxItemsRef.current.find(item => item.id === id);
      if (match) {
        loadedSelections[match.category] = id;
      }
    });
    setThaliSelections(loadedSelections);
    setIsConsecrated(false);
    setMantraType('none');
  }, [selectedDay, customBoxes]);

  // Toast auto-clear effect
  useEffect(() => {
    if (toastMsg) {
      const timer = setTimeout(() => {
        setToastMsg(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toastMsg]);

  const selectedCount = Object.values(thaliSelections).filter(v => v !== '').length;
  const isThaliValid = selectedCount >= adminMinDishes && selectedCount <= customerMaxDishes;

  const handleToggleItem = (item: CustomItem) => {
    setThaliSelections(prev => {
      const updated = { ...prev };
      if (updated[item.category] === item.id) {
        updated[item.category] = ''; // Deselect
      } else {
        const currentCount = Object.values(prev).filter(v => v !== '').length;
        if (updated[item.category] === '' && currentCount >= customerMaxDishes) {
          setToastMsg(`Maximum of ${customerMaxDishes} dishes per box reached.`);
          return prev;
        }
        updated[item.category] = item.id; // Select
      }
      return updated;
    });
  };

  const handleSurpriseMe = () => {
    const randomSelections: Record<string, string> = {
      grain: '',
      dal: '',
      curry: '',
      side: '',
      sweet: '',
    };
    
    const categories: ('grain' | 'dal' | 'curry' | 'side' | 'sweet')[] = ['grain', 'dal', 'curry', 'side', 'sweet'];
    categories.forEach(cat => {
      const items = boxItems.filter(item => item.category === cat);
      if (items.length > 0) {
        const randomItem = items[Math.floor(Math.random() * items.length)];
        randomSelections[cat] = randomItem.id;
      }
    });

    setThaliSelections(randomSelections);
    setToastMsg(
      isSattvicOutlet
        ? 'Sattvic thali balanced & completed automatically! Feel free to adjust.'
        : `${displayName} lunch box assembled automatically! Feel free to adjust.`
    );
  };

  const handleClearThali = () => {
    setThaliSelections({
      grain: '',
      dal: '',
      curry: '',
      side: '',
      sweet: '',
    });
    setIsConsecrated(false);
    setMantraType('none');
    setToastMsg(isSattvicOutlet ? 'Thali reset. Start building your meal!' : 'Custom box cleared. Start selecting items!');
  };

  const handleConsecrate = (mantra: 'krishna' | 'gayatri') => {
    setIsConsecrating(true);
    setMantraType(mantra);
    setConsecrateProgress(0);
    const interval = setInterval(() => {
      setConsecrateProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsConsecrating(false);
          setIsConsecrated(true);
          setToastMsg(
            mantra === 'krishna'
              ? 'Mahaprasad offered to Sri Krishna! High spiritual vitality infused.'
              : 'Thali consecrated with Gayatri Mantra! Pure positive vibes.'
          );
          return 100;
        }
        return prev + 10;
      });
    }, 150);
  };

  const handleSaveThali = () => {
    const ids = [
      thaliSelections.grain,
      thaliSelections.dal,
      thaliSelections.curry,
      thaliSelections.side,
      thaliSelections.sweet
    ].filter(Boolean);

    setCustomBoxes(prev => ({
      ...prev,
      [selectedDay]: ids
    }));

    // Auto-select "custom" as the meal type for this day in weeklyPlan
    setWeeklyPlan(prev =>
      prev.map(p => (p.day === selectedDay ? { ...p, meal: 'custom' } : p))
    );

    setToastMsg(
      isSattvicOutlet
        ? `Custom Thali saved successfully for ${selectedDay}!`
        : `Custom Lunch Box saved successfully for ${selectedDay}!`
    );
  };

  // Pricing configs per box
  const prices: Record<MealType, number> = {
    standard: 120,
    premium: 180,
    breakfast: 80,
    custom: 200,
    none: 0,
  };

  const mealComponents: Record<MealType, string> = isSattvicOutlet
    ? {
        standard: 'Dal, 1 Seasonal Sabzi, 3 Rotis OR Steamed Rice, Salad, Pickle',
        premium: '2 Sabzis, Signature Dal, Steamed Rice, 3 Rotis, Raita, Traditional Sweet, Papad, Pickle',
        breakfast: 'Rotating South/North Indian Specialties (Upma/Poha/Idli-Sambar/Paratha) + Filter Coffee/Chai',
        custom: 'Individually curated. Pick up to 5 items from our full kitchen menu.',
        none: 'No meals delivered this day.',
      }
    : {
        standard: 'Signature Main Course, Side Dish, Bread or Rice, Crisp Salad & House Sauce',
        premium: '2 Signature Mains, Side Starter, Rice/Bread, Chef Dessert & Condiments',
        breakfast: 'Freshly prepared morning breakfast platter + Brewed Coffee or Tea',
        custom: `Individually curated from ${displayName}. Select preferred items per compartment.`,
        none: 'No meals delivered this day.',
      };

  // Enquiry Form State
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [officeArea, setOfficeArea] = useState(
    isSattvicOutlet ? 'Banjara Hills' : 'Central Business District'
  );
  const [boxesPerDay, setBoxesPerDay] = useState('25');
  const [preferredPlan, setPreferredPlan] = useState('Weekly recurring subscription');
  const [deliveryTime, setDeliveryTime] = useState('12:00 PM - 12:30 PM (Peak Corporate Lunch)');
  const [message, setMessage] = useState('');
  const [isEnquired, setIsEnquired] = useState(false);

  const handleApplyWeekPreset = (preset: 'mon-fri' | 'mon-sat' | 'light-week') => {
    if (preset === 'mon-fri') {
      setWeeklyPlan([
        { day: 'Monday', meal: 'standard' },
        { day: 'Tuesday', meal: 'standard' },
        { day: 'Wednesday', meal: 'premium' },
        { day: 'Thursday', meal: 'standard' },
        { day: 'Friday', meal: 'premium' },
        { day: 'Saturday', meal: 'none' },
      ]);
      setToastMsg('Applied Mon–Fri Standard Corporate Week schedule.');
    } else if (preset === 'mon-sat') {
      setWeeklyPlan([
        { day: 'Monday', meal: 'standard' },
        { day: 'Tuesday', meal: 'premium' },
        { day: 'Wednesday', meal: 'standard' },
        { day: 'Thursday', meal: 'premium' },
        { day: 'Friday', meal: 'standard' },
        { day: 'Saturday', meal: 'breakfast' },
      ]);
      setToastMsg('Applied Mon–Sat 6-Day Office Week schedule.');
    } else {
      setWeeklyPlan([
        { day: 'Monday', meal: 'breakfast' },
        { day: 'Tuesday', meal: 'standard' },
        { day: 'Wednesday', meal: 'none' },
        { day: 'Thursday', meal: 'standard' },
        { day: 'Friday', meal: 'premium' },
        { day: 'Saturday', meal: 'none' },
      ]);
      setToastMsg('Applied Hybrid Office (3–4 Day) schedule.');
    }
  };

  // Auto-fill from Bulk Order Calculator
  const handleApplyBulkEstimate = (details: {
    headcount: number;
    mealType: string;
    totalCost: number;
    notes: string;
  }) => {
    setTeamHeadcount(details.headcount);
    setBoxesPerDay(String(details.headcount));
    setPreferredPlan('Per box per day');
    setMessage(prev => {
      const addition = `[Bulk Order Estimate: ${details.headcount} Attendees, ${details.mealType}, Approx. ${formatMenuPrice(details.totalCost)}. ${details.notes}]`;
      return prev ? `${prev}\n\n${addition}` : addition;
    });
    setToastMsg(`Estimated ${details.headcount} meal boxes applied to enquiry form!`);
  };

  // Dynamic pricing based on real-time central dish updates
  const getDynamicMealPrice = (meal: MealType, day?: string): number => {
    if (meal !== 'custom') return prices[meal];
    if (day && customBoxes[day] && customBoxes[day].length > 0) {
      const itemsSum = customBoxes[day].reduce((sum, itemId) => {
        const item = boxItems.find(it => it.id === itemId);
        return sum + (item ? getItemRealtimePrice(item) : 45);
      }, 0);
      return Math.max(prices.custom, itemsSum);
    }
    return prices.custom;
  };

  // Recalculate cost
  const getWeeklyCost = () => {
    return weeklyPlan.reduce((acc, curr) => acc + getDynamicMealPrice(curr.meal, curr.day), 0);
  };

  const cadenceDiscountPercent =
    recurrenceCadence === 'monthly' ? 12 : recurrenceCadence === 'biweekly' ? 6 : 0;
  const activeDeliveryDaysCount = weeklyPlan.filter((d) => d.meal !== 'none').length;
  const teamWeeklyGross = getWeeklyCost() * teamHeadcount;
  const teamWeeklySavings = Math.round((teamWeeklyGross * cadenceDiscountPercent) / 100);
  const teamWeeklyNet = teamWeeklyGross - teamWeeklySavings;

  const handleMealChange = (day: string, type: MealType) => {
    setWeeklyPlan(prev =>
      prev.map(p => (p.day === day ? { ...p, meal: type } : p))
    );
  };

  const handleEnquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsEnquired(true);

    const planSummary = weeklyPlan
      .map(p => {
        let text = `  - ${p.day}: ${p.meal.toUpperCase()} (${formatMenuPrice(prices[p.meal])})`;
        if (p.meal === 'custom' && customBoxes[p.day]?.length > 0) {
          const itemsList = customBoxes[p.day]
            .map(id => boxItems.find(item => item.id === id)?.name)
            .filter(Boolean)
            .join(', ');
          text += `\n    └─ Selected Items: ${itemsList}`;
        }
        return text;
      })
      .join('\n');

    const trackId = startOrderTracking();
    if (effectiveIsDemo) {
      recordDemoOrder({
        tenantId: activeTenant?.id || activeTenant?.slug || 'sri-harivansh',
        tenantName: displayName,
        deliveryType: 'office',
        tableNumber: 'CORP',
        customerName: contactName || companyName || 'Corporate Team',
        customerPhone: contactPhone || undefined,
        deliveryAddress: officeArea,
        paymentMethod: 'Corporate Account (Simulated)',
        items: weeklyPlan
          .filter(p => p.meal !== 'none')
          .map(p => ({
            name: `${p.day} · ${p.meal.toUpperCase()} Office Box (${boxesPerDay} pax)`,
            quantity: 1,
            price: getDynamicMealPrice(p.meal, p.day) * Math.max(1, Number(boxesPerDay) || teamHeadcount),
          })),
        totalAmount: teamWeeklyNet,
        notes: `${companyName || 'Corporate Team'} · ${officeArea} · ${deliveryTime}`,
      });
      return;
    }

    const formDetails = `Hello ${displayName}!\n\nI am setting up Recurring Corporate Office Box Service:\n\nCompany: ${companyName}\nContact: ${contactName}\nPhone: ${contactPhone}\nEmail: ${contactEmail}\nOffice Area: ${officeArea}\nTeam Size / Boxes Per Day: ${boxesPerDay}\nRecurring Cadence: ${recurrenceCadence.toUpperCase()} (${cadenceDiscountPercent}% savings)\nStart Date: ${subscriptionStartDate}\nBulk Delivery Window: ${deliveryTime}\nPreferred Setup: ${preferredPlan}\nNote: ${message}\n\n*Proposed Weekly Schedule (${activeDeliveryDaysCount} active days/wk):*\n${planSummary}\n*Team Weekly Estimate:* ${formatMenuPrice(teamWeeklyNet)}/wk\n*Track ID: #${trackId}*\n\nPlease confirm our corporate dispatch slot. Thank you!`;
    const waUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(formDetails)}`;

    setTimeout(() => {
      void openExternalSafely(waUrl);
    }, 1200);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-parchment min-h-screen text-charcoal pb-16 relative overflow-hidden"
    >
      {isSattvicOutlet && <SattvicParticles />}
      <JaliTexture variant="mandala" opacity={0.24} />
      
      <div className="relative z-10 w-full">
        {/* SECTION 1: HERO */}
      <section id="office-hero" className="bg-forest-dark text-white py-16 md:py-24 border-b border-gold select-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <div className="space-y-6">
              <span className="inline-block font-dm text-[11px] font-bold uppercase tracking-[0.2em] text-saffron">
                {displayName} · Corporate Lunch Boxes
              </span>
              <h1
                data-testid="office-box-hero-heading"
                className="font-yatra text-4xl sm:text-5xl lg:text-6xl text-parchment leading-tight tracking-wide"
              >
                {isSattvicOutlet
                  ? 'Sattvic Meals for Your Office'
                  : `Fresh Corporate Boxes from ${displayName}`}
              </h1>
              <p className="font-cormorant italic text-lg sm:text-xl text-parchment-light max-w-xl leading-relaxed">
                {isSattvicOutlet
                  ? '"Pure vegetarian meal boxes, customised by your team, delivered fresh every morning to your workplace in Hyderabad."'
                  : `"Curated daily corporate lunch boxes, team schedules, and custom compartment trays prepared fresh by ${displayName}."`}
              </p>
              
              <div className="flex flex-col sm:flex-row flex-wrap gap-3.5 pt-4">
                <a
                  href="#planner-section"
                  className="px-7 py-3.5 bg-saffron hover:bg-saffron-dark text-white rounded-full font-dm text-sm font-semibold transition-all text-center shadow-md cursor-pointer"
                >
                  Configure My Planner
                </a>
                <a
                  href="#bulk-order-calculator"
                  className="px-7 py-3.5 bg-forest hover:bg-forest-dark text-white border border-gold/40 rounded-full font-dm text-sm font-semibold transition-all text-center shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calculator className="w-4 h-4 text-saffron" />
                  <span>Bulk Order Calculator</span>
                </a>
                {effectiveIsDemo ? (
                  <a
                    href="#enquiry-form-section"
                    className="px-7 py-3.5 bg-white text-forest-dark hover:bg-parchment transition-all rounded-full font-dm text-sm font-semibold text-center flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Send className="w-4 h-4 text-forest" />
                    <span>Schedule &amp; Simulate KOT</span>
                  </a>
                ) : (
                  <a
                    href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${displayName}! I would like to know more about your Office Box Meals.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-7 py-3.5 bg-white text-forest-dark hover:bg-parchment transition-all rounded-full font-dm text-sm font-semibold text-center flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <MessageSquare className="w-4 h-4 text-forest" />
                    <span>Talk on WhatsApp</span>
                  </a>
                )}
              </div>
            </div>

            {/* Visual Header Framed Box Showcase */}
            <div className="hidden lg:flex justify-center items-center">
              <div className="w-full max-w-md rounded-2xl overflow-hidden border border-gold/40 bg-[#133721] shadow-2xl">
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={websiteConfig?.officeBoxTeaserImage || BRAND_ASSETS.officeLunchBox}
                    alt={`${displayName} Office Lunch Box`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-left">
                    <span className="text-[10px] font-dm font-bold uppercase tracking-widest text-saffron block">
                      {websiteConfig?.dietaryBadgeLabel || (isSattvicOutlet ? '100% Pure Sattvic' : 'Fresh Office Prep')}
                    </span>
                    <h3 className="font-yatra text-parchment text-xl">
                      Scheduled Morning Dispatch
                    </h3>
                  </div>
                </div>
                <div className="p-4 flex items-center justify-between text-xs font-dm text-parchment-light/85">
                  <span>Starting at {formatMenuPrice(prices.breakfast)} / box</span>
                  <span className="font-semibold text-saffron">Thermal Sealed</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* SECTION 2: HOW IT WORKS */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 select-none">
        <div className="text-center space-y-2 mb-12">
          <span className="font-dm text-xs font-semibold text-saffron uppercase tracking-widest block">Workflow</span>
          <h2 className="text-3.5xl font-cormorant font-medium text-charcoal">How It Works</h2>
          <div className="h-[2px] w-12 bg-saffron mx-auto rounded-full mt-2" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
          
          <div className="bg-white p-6 rounded-2xl border border-gold text-center relative shadow-xs flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-saffron text-white flex items-center justify-center font-dm font-bold text-sm mb-4">1</div>
            <h4 className="font-cormorant font-bold text-lg text-charcoal mb-2">Company Signs Up</h4>
            <p className="font-dm text-xs text-muted">Admin registers details and creates our secure organization workspace.</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gold text-center relative shadow-xs flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-saffron text-white flex items-center justify-center font-dm font-bold text-sm mb-4">2</div>
            <h4 className="font-cormorant font-bold text-lg text-charcoal mb-2">Employees Customise</h4>
            <p className="font-dm text-xs text-muted">Each employee logs in and selects meals day by day to fit their preferences.</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gold text-center relative shadow-xs flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-saffron text-white flex items-center justify-center font-dm font-bold text-sm mb-4">3</div>
            <h4 className="font-cormorant font-bold text-lg text-charcoal mb-2">We Cook Fresh</h4>
            <p className="font-dm text-xs text-muted">
              {isSattvicOutlet
                ? 'Meals are hand-cooked under strict hygiene and prayers in the morning.'
                : `Prepared fresh every morning by ${displayName} under strict quality standards.`}
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gold text-center relative shadow-xs flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-saffron text-white flex items-center justify-center font-dm font-bold text-sm mb-4">4</div>
            <h4 className="font-cormorant font-bold text-lg text-charcoal mb-2">Delivered to Office</h4>
            <p className="font-dm text-xs text-muted">Arrives in thermal bags before lunch hours, hot and ready to consume.</p>
          </div>

        </div>
      </section>

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 3: RECURRING CORPORATE WEEKLY MEAL SUBSCRIPTION SCHEDULER */}
      <section id="planner-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-gold rounded-3xl p-6 sm:p-10 shadow-lg space-y-8">
          
          <div className="text-center space-y-2.5">
            <span className="font-dm text-xs font-bold uppercase tracking-widest text-saffron-dark block">
              Recurring Corporate Weekly Meal Subscription Scheduler
            </span>
            <h2 className="text-3.5xl font-cormorant font-medium text-charcoal">
              Schedule Recurring Office Meals &amp; Dispatch Windows
            </h2>
            <p className="font-dm text-sm text-muted max-w-2xl mx-auto">
              Configure your team&apos;s recurring weekly menu, choose billing cadence, and lock a dedicated bulk delivery slot.
            </p>
          </div>

          {/* Recurring Cadence, Team Headcount & Bulk Delivery Window Controls */}
          <div
            data-testid="recurring-subscription-scheduler"
            className="p-5 sm:p-6 bg-parchment-light rounded-2xl border border-gold/30 space-y-5"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Billing Cadence */}
              <div className="space-y-2">
                <label className="block text-xs font-dm font-bold uppercase tracking-wider text-forest-dark">
                  Recurring Cadence
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-white p-1 rounded-xl border border-gold/25">
                  {([
                    { id: 'weekly', label: 'Weekly' },
                    { id: 'biweekly', label: 'Bi-Weekly (-6%)' },
                    { id: 'monthly', label: 'Monthly (-12%)' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`cadence-${opt.id}`}
                      aria-pressed={recurrenceCadence === opt.id}
                      onClick={() => {
                        setRecurrenceCadence(opt.id);
                        setPreferredPlan(
                          opt.id === 'monthly'
                            ? 'Monthly subscription'
                            : opt.id === 'biweekly'
                            ? 'Bi-weekly recurring subscription'
                            : 'Weekly recurring subscription'
                        );
                      }}
                      className={`py-2 px-2 rounded-lg text-[11px] font-dm font-bold transition-all cursor-pointer ${
                        recurrenceCadence === opt.id
                          ? 'bg-forest text-white shadow-2xs'
                          : 'text-charcoal/75 hover:text-forest-dark'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Team Size / Boxes per Day */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="team-headcount-input" className="text-xs font-dm font-bold uppercase tracking-wider text-forest-dark">
                    Team Boxes / Day
                  </label>
                  <div className="flex items-center gap-1">
                    {[10, 25, 50, 100].map((presetQty) => (
                      <button
                        key={presetQty}
                        type="button"
                        onClick={() => {
                          setTeamHeadcount(presetQty);
                          setBoxesPerDay(String(presetQty));
                        }}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border cursor-pointer ${
                          teamHeadcount === presetQty
                            ? 'bg-saffron text-white border-saffron'
                            : 'bg-white text-charcoal border-gold/30 hover:border-saffron'
                        }`}
                      >
                        {presetQty}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="team-headcount-input"
                  type="number"
                  min={5}
                  max={1000}
                  value={teamHeadcount}
                  onChange={(e) => {
                    const val = Math.max(5, Number(e.target.value) || 5);
                    setTeamHeadcount(val);
                    setBoxesPerDay(String(val));
                  }}
                  className="w-full px-3.5 py-2 bg-white border border-gold/30 rounded-xl text-sm font-mono font-bold text-charcoal focus:outline-hidden focus:border-saffron"
                />
              </div>

              {/* Subscription Start Week & Schedule Presets */}
              <div className="space-y-2">
                <label htmlFor="subscription-start-date" className="block text-xs font-dm font-bold uppercase tracking-wider text-forest-dark">
                  Subscription Start Date
                </label>
                <input
                  id="subscription-start-date"
                  type="date"
                  value={subscriptionStartDate}
                  onChange={(e) => setSubscriptionStartDate(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white border border-gold/30 rounded-xl text-xs font-dm font-semibold text-charcoal focus:outline-hidden focus:border-saffron"
                />
              </div>
            </div>

            {/* Bulk Delivery Time Slot Selector */}
            <div data-testid="bulk-delivery-slot-selector" className="pt-4 border-t border-gold/20 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-saffron-dark" />
                  <span className="text-xs font-dm font-bold uppercase tracking-wider text-forest-dark">
                    Bulk Delivery Time Slot Selector
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyWeekPreset('mon-fri')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gold/30 hover:border-forest text-[11px] font-dm font-semibold text-charcoal cursor-pointer"
                  >
                    Mon–Fri Workweek
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyWeekPreset('mon-sat')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gold/30 hover:border-forest text-[11px] font-dm font-semibold text-charcoal cursor-pointer"
                  >
                    Mon–Sat 6-Day
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyWeekPreset('light-week')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-gold/30 hover:border-forest text-[11px] font-dm font-semibold text-charcoal cursor-pointer"
                  >
                    Hybrid Week
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5" role="group" aria-label="Bulk corporate delivery time slots">
                {BULK_DELIVERY_SLOTS.map((slot) => {
                  const isSelected = deliveryTime === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      data-testid={`delivery-slot-${slot.shortTime.replace(/[^a-zA-Z0-9]/g, '')}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        setDeliveryTime(slot.id);
                        setToastMsg(`Bulk delivery wave locked for ${slot.shortTime}`);
                      }}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-forest text-white border-forest shadow-xs'
                          : 'bg-white text-charcoal border-gold/30 hover:border-saffron'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="block text-xs font-dm font-bold truncate">{slot.shortTime}</span>
                        <span className={`block text-[11px] font-dm truncate ${isSelected ? 'text-parchment/85' : 'text-muted'}`}>
                          {slot.label}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-mono font-semibold shrink-0 ${
                          isSelected ? 'text-amber-300' : 'text-saffron-dark'
                        }`}
                      >
                        {slot.cutoff}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
            
            {/* Days selection Grid */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {weeklyPlan.map((p) => (
                <div key={p.day} className="p-4 border border-gold/20 rounded-2xl bg-parchment-light flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-3 border-b border-gold/15 pb-2">
                    <span className="font-dm font-bold text-sm text-forest-dark uppercase tracking-wide">
                      {p.day}
                    </span>
                    <span className="font-dm font-semibold text-xs text-saffron tabular-nums">
                      {formatMenuPrice(prices[p.meal])} / box
                    </span>
                  </div>

                  <select
                    aria-label={`${p.day} meal plan`}
                    value={p.meal}
                    onChange={(e) => handleMealChange(p.day, e.target.value as MealType)}
                    className="w-full p-2.5 bg-white border border-gold/30 rounded-xl text-xs font-dm cursor-pointer focus:outline-hidden focus:border-saffron"
                  >
                    <option value="standard">
                      {isSattvicOutlet ? 'Standard Sattvic Box' : 'Standard Signature Box'} ({formatMenuPrice(prices.standard)})
                    </option>
                    <option value="premium">
                      {isSattvicOutlet ? 'Premium Thali Box' : 'Executive Feast Box'} ({formatMenuPrice(prices.premium)})
                    </option>
                    <option value="breakfast">Breakfast Box ({formatMenuPrice(prices.breakfast)})</option>
                    <option value="custom">Custom Box ({formatMenuPrice(prices.custom)})</option>
                    <option value="none">No Delivery / Holiday ({formatMenuPrice(0)})</option>
                  </select>

                  <div className="mt-3 min-h-[40px]">
                    {p.meal === 'custom' && customBoxes[p.day] && customBoxes[p.day].length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-dm text-muted"><strong>Custom Selection:</strong></p>
                        <div className="flex flex-wrap gap-1">
                          {customBoxes[p.day].map(id => {
                            const match = boxItems.find(item => item.id === id);
                            return (
                              <span key={id} className="inline-block text-[9px] px-2 py-0.5 bg-saffron/10 text-saffron-dark rounded-md border border-saffron/20 font-medium">
                                {match?.name}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[11px] font-dm text-muted leading-relaxed">
                        <strong>Includes:</strong> {mealComponents[p.meal]}
                      </p>
                    )}
                  </div>

                  {p.meal === 'custom' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDay(p.day);
                        const el = document.getElementById('custom-box-designer');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="mt-3 w-full py-1.5 bg-saffron/10 hover:bg-saffron text-saffron hover:text-white border border-saffron/30 rounded-lg text-xs font-dm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>
                        {customBoxes[p.day]?.length
                          ? isSattvicOutlet ? 'Modify Custom Thali' : 'Modify Custom Box'
                          : isSattvicOutlet ? 'Design Custom Thali' : 'Design Custom Box'}
                      </span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Price Calculations Output Box */}
            <div className="p-6 border border-gold bg-parchment-light rounded-2xl space-y-4">
              <div className="border-b border-gold/20 pb-2">
                <h3 className="font-cormorant font-bold text-xl text-charcoal">
                  Recurring Schedule Summary
                </h3>
                <p className="text-[11px] font-dm text-muted mt-0.5">
                  {activeDeliveryDaysCount} delivery days/wk · {teamHeadcount} boxes/day · {deliveryTime.split(' (')[0]}
                </p>
              </div>

              <div className="space-y-2.5 text-xs font-dm text-charcoal">
                {weeklyPlan.map(p => (
                  <div key={p.day} className="flex justify-between">
                    <span className="text-muted">{p.day}</span>
                    <span className="font-medium tabular-nums">
                      {p.meal === 'none' ? 'No Delivery' : `${p.meal.toUpperCase()} (${formatMenuPrice(prices[p.meal])})`}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gold/20 pt-3.5 space-y-2">
                <div className="flex items-center justify-between font-dm text-xs text-muted">
                  <span>Per-Person Weekly Rate:</span>
                  <span className="font-semibold text-charcoal tabular-nums">{formatMenuPrice(getWeeklyCost())}</span>
                </div>
                {teamWeeklySavings > 0 && (
                  <div className="flex items-center justify-between font-dm text-xs text-forest font-semibold">
                    <span>Corporate Retainer Discount ({cadenceDiscountPercent}%):</span>
                    <span className="tabular-nums">-{formatMenuPrice(teamWeeklySavings)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between font-dm text-sm font-bold pt-1">
                  <span>Team Weekly Total ({teamHeadcount} pax):</span>
                  <span className="text-saffron-dark tabular-nums" data-testid="team-weekly-total">
                    {formatMenuPrice(teamWeeklyNet)}
                  </span>
                </div>
                <div className="flex items-center justify-between font-dm text-xs text-muted">
                  <span>Projected Monthly ({teamHeadcount} pax):</span>
                  <span className="tabular-nums">{formatMenuPrice(Math.round(teamWeeklyNet * 4.3))}</span>
                </div>
              </div>

              <div className="pt-2">
                <a
                  href="#enquiry-form-section"
                  className="block w-full py-3 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-center font-dm font-semibold text-sm transition-all shadow-md cursor-pointer"
                >
                  Lock Recurring Dispatch &amp; Enquire
                </a>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* SECTION 4: BOX OPTION CARDS */}
      <section id="box-options" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 select-none">
        <div className="text-center space-y-2 mb-12">
          <h2 className="text-3.5xl font-cormorant font-medium text-charcoal">Box Class Configurations</h2>
          <div className="h-[2px] w-12 bg-saffron mx-auto rounded-full mt-2" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <div className="bg-white border border-gold p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-dm uppercase px-2 py-0.5 bg-forest-light text-forest-dark border border-forest/15 rounded-sm">
                  Most Popular
                </span>
                <span className="font-dm font-bold text-saffron tabular-nums">{formatMenuPrice(prices.standard)}/box</span>
              </div>
              <h3 className="font-cormorant font-bold text-lg text-charcoal mb-3">
                {isSattvicOutlet ? 'Standard Sattvic Box' : 'Standard Signature Box'}
              </h3>
              <p className="text-xs font-dm text-muted leading-relaxed">
                {mealComponents.standard}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleApplyWeekPreset('mon-fri')}
              className="group mt-6 w-full py-2 bg-parchment hover:bg-saffron hover:text-white border border-gold/20 rounded-lg text-xs font-dm transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs hover:shadow-xs"
            >
              <Utensils className="w-3.5 h-3.5 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
              <span>Select This Box</span>
            </button>
          </div>

          <div className="bg-white border border-gold p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-dm uppercase px-2 py-0.5 bg-saffron-light text-saffron-dark border border-saffron/15 rounded-sm">
                  Best Value
                </span>
                <span className="font-dm font-bold text-saffron tabular-nums">{formatMenuPrice(prices.premium)}/box</span>
              </div>
              <h3 className="font-cormorant font-bold text-lg text-charcoal mb-3">
                {isSattvicOutlet ? 'Premium Thali Box' : 'Executive Feast Box'}
              </h3>
              <p className="text-xs font-dm text-muted leading-relaxed">
                {mealComponents.premium}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleApplyWeekPreset('mon-sat')}
              className="group mt-6 w-full py-2 bg-parchment hover:bg-saffron hover:text-white border border-gold/20 rounded-lg text-xs font-dm transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs hover:shadow-xs"
            >
              <Utensils className="w-3.5 h-3.5 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
              <span>Select This Box</span>
            </button>
          </div>

          <div className="bg-white border border-gold p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-dm uppercase px-2 py-0.5 bg-gold-light text-gold rounded-sm">
                  Morning Fresh
                </span>
                <span className="font-dm font-bold text-saffron tabular-nums">{formatMenuPrice(prices.breakfast)}/box</span>
              </div>
              <h3 className="font-cormorant font-bold text-lg text-charcoal mb-3">Breakfast Box</h3>
              <p className="text-xs font-dm text-muted leading-relaxed">
                {mealComponents.breakfast}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleApplyWeekPreset('light-week')}
              className="group mt-6 w-full py-2 bg-parchment hover:bg-saffron hover:text-white border border-gold/20 rounded-lg text-xs font-dm transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs hover:shadow-xs"
            >
              <Utensils className="w-3.5 h-3.5 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
              <span>Select This Box</span>
            </button>
          </div>

          <div className="bg-white border border-gold p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-dm uppercase px-2 py-0.5 bg-gray-100 text-charcoal/70 rounded-sm">
                  A La Carte
                </span>
                <span className="font-dm font-bold text-saffron tabular-nums">{formatMenuPrice(prices.custom)}/box</span>
              </div>
              <h3 className="font-cormorant font-bold text-lg text-charcoal mb-3">Custom Box</h3>
              <p className="text-xs font-dm text-muted leading-relaxed">
                {mealComponents.custom}
              </p>
            </div>
            <a
              href="#custom-box-designer"
              className="group mt-6 w-full py-2 bg-parchment hover:bg-saffron hover:text-white border border-gold/20 rounded-lg text-xs font-dm transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs hover:shadow-xs"
            >
              <Utensils className="w-3.5 h-3.5 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
              <span>Build Custom Box</span>
            </a>
          </div>

        </div>
      </section>

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 4.5: INTERACTIVE CUSTOM BOX BUILDER */}
      <section id="custom-box-designer" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 scroll-mt-24">
        <div className="bg-[#FCF8F2] border-2 border-gold rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden">
          {/* Accent decoration */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-gold/5 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-saffron/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="text-center space-y-3 mb-10">
            <span className="font-dm text-xs font-semibold text-saffron uppercase tracking-widest block">
              {isSattvicOutlet ? 'Sattvic Custom Box Designer' : `${displayName} · Custom Box Designer`}
            </span>
            <h2 className="text-3.5xl font-cormorant font-bold text-charcoal">
              {isSattvicOutlet ? 'Design Your Balanced Sacred Thali' : 'Design Your Custom Corporate Lunch Box'}
            </h2>
            <p className="font-dm text-sm text-muted max-w-xl mx-auto">
              {isSattvicOutlet
                ? 'Sattvic cooking focuses on the balance of the six tastes and high "Prana". Select 1 option from the categories below to build a balanced Ayurvedic lunch.'
                : `Pick up to ${customerMaxDishes} dishes across courses from ${displayName} to build a bespoke employee lunch box.`}
            </p>
            <div className="h-[2px] w-12 bg-saffron mx-auto rounded-full mt-2" />
          </div>

          {/* Toast Message banner */}
          <AnimatePresence>
            {toastMsg && (
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-forest-dark text-parchment px-6 py-3 rounded-full shadow-lg border border-gold/30 text-xs font-dm font-semibold flex items-center gap-2"
              >
                <Leaf className="w-4 h-4 text-saffron shrink-0" />
                <span>{toastMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Configurator Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left side: Category & Items Selector (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Day Selector Row */}
              <div className="bg-white border border-gold/20 p-2.5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="font-dm text-xs font-bold text-forest-dark uppercase tracking-wide">
                  Active Custom Day:
                </span>
                <div className="flex flex-wrap gap-1">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map(day => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-dm font-semibold transition-all cursor-pointer ${
                        selectedDay === day
                          ? 'bg-saffron text-white shadow-xs'
                          : 'bg-white text-muted hover:bg-parchment border border-gold/10'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              {/* Customer Box Quantity Rule Selector */}
              <div className="bg-parchment/60 border border-gold/40 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-dm font-extrabold uppercase tracking-wider text-forest-dark flex items-center gap-1.5">
                    <Box className="w-4 h-4 text-saffron" /> Custom Thali Quantity Rules
                  </span>
                  <span className="text-[11px] font-dm text-muted">
                    Admin Minimum Requirement: <strong className="text-saffron-dark">{adminMinDishes} Dishes</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-dm font-bold text-charcoal">Your Desired Box Size:</label>
                  <select
                    value={customerMaxDishes}
                    onChange={(e) => setCustomerMaxDishes(Math.max(adminMinDishes, parseInt(e.target.value)))}
                    className="bg-white border border-gold/40 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-forest focus:outline-none focus:border-saffron shadow-2xs cursor-pointer"
                  >
                    {[3, 4, 5, 6, 7, 8, 9, 10].filter(n => n >= adminMinDishes).map(n => (
                      <option key={n} value={n}>{n} Dishes Max Box</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category Navigation Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 border-b border-gold/20 pb-4">
                {(['grain', 'dal', 'curry', 'side', 'sweet'] as const).map(cat => {
                  const isTrattoriaOutlet =
                    activeTenant?.slug === 'trattoria-bella' || activeTenant?.id === 'trattoria-bella';
                  const label = isSattvicOutlet
                    ? cat === 'grain' ? 'Grains'
                      : cat === 'dal' ? 'Dals & Soups'
                      : cat === 'curry' ? 'Curries'
                      : cat === 'side' ? 'Accompaniments'
                      : 'Desserts'
                    : isTrattoriaOutlet
                      ? cat === 'grain' ? 'Focaccia & Risotto'
                        : cat === 'dal' ? 'Soups & Bisques'
                        : cat === 'curry' ? 'Pizza & Pasta'
                        : cat === 'side' ? 'Antipasti & Salad'
                        : 'Italian Dolci'
                      : cat === 'grain' ? 'Rice & Breads'
                        : cat === 'dal' ? 'Dals & Salan'
                        : cat === 'curry' ? 'Signature Mains'
                        : cat === 'side' ? 'Raita & Salad'
                        : 'Shahi Sweets';
                  
                  const isSelected = thaliSelections[cat] !== '';
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2.5 py-3 rounded-xl text-xs font-dm font-semibold transition-all flex flex-col items-center justify-between gap-1 cursor-pointer ${
                        activeCategory === cat
                          ? 'bg-forest text-white shadow-md'
                          : 'bg-white text-muted hover:bg-parchment border border-gold/10'
                      }`}
                    >
                      <span className="truncate text-center w-full">{label}</span>
                      <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-saffron' : 'bg-transparent'}`} />
                    </button>
                  );
                })}
              </div>

              {/* Item Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[360px] overflow-y-auto pr-2 custom-scrollbar">
                {boxItems.filter(item => item.category === activeCategory).map(item => {
                  const isSelected = thaliSelections[activeCategory] === item.id;
                  return (
                    <motion.div
                      whileHover={{ scale: 1.01 }}
                      key={item.id}
                      onClick={() => handleToggleItem(item)}
                      className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex gap-3 h-[140px] text-left relative overflow-hidden ${
                        isSelected
                          ? 'border-saffron bg-saffron-light shadow-xs'
                          : 'border-gold/20 bg-white hover:border-gold/50 hover:bg-parchment-light'
                      }`}
                    >
                      {/* Admin Centered Dish Image */}
                      <div className="w-24 h-full rounded-xl overflow-hidden shrink-0 border border-gold/30 relative bg-charcoal">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-amber-100 flex items-center justify-center text-amber-700 text-xs font-bold">
                            {isSattvicOutlet ? 'Sattvic' : 'Fresh'}
                          </div>
                        )}
                        {isSelected && (
                          <div className="absolute inset-0 bg-saffron/45 flex items-center justify-center">
                            <div className="bg-saffron text-white rounded-full p-1.5 shadow">
                              <Check className="w-4 h-4 stroke-[3]" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                        <div>
                          <h4 className="font-cormorant font-bold text-base text-charcoal leading-tight truncate">
                            {item.name}
                          </h4>
                          <p className="text-[11px] font-dm text-muted mt-1 leading-relaxed line-clamp-2">
                            {item.desc}
                          </p>
                        </div>
                        <div className="flex items-center justify-between border-t border-gold/15 pt-1.5 mt-auto">
                          <span className="text-[9px] font-mono text-forest-dark uppercase tracking-wider font-bold tabular-nums">
                            {formatMenuPrice(getItemRealtimePrice(item))} · {item.category.toUpperCase()}
                          </span>
                          <span className={`text-[9px] font-dm font-bold px-2.5 py-0.5 rounded-full ${
                            isSelected ? 'bg-saffron text-white' : 'bg-parchment text-saffron'
                          }`}>
                            {isSelected ? '✓ Selected' : '+ Select Item'}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Thali builder Quick control actions */}
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className="group flex-1 py-2.5 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-xl text-amber-900 text-xs font-dm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs hover:shadow-sm"
                >
                  <Utensils className="w-3.5 h-3.5 text-amber-700 group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>{isSattvicOutlet ? 'Surprise Me (Auto-Assemble Balanced Thali)' : 'Auto-Assemble Balanced Box'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleClearThali}
                  className="px-4 py-2.5 bg-white hover:bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-dm font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-red-500" />
                  <span>{isSattvicOutlet ? 'Reset Thali' : 'Reset Box'}</span>
                </button>
              </div>

            </div>

            {/* Right side: Golden Thali / Box Visual Compartment Graphic (5 cols) */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-6">
              
              {/* Consecrated Blessing Badge */}
              <div className="min-h-[28px] flex items-center justify-center">
                {isSattvicOutlet && isConsecrated ? (
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="flex items-center gap-1.5 px-3.5 py-1 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-full text-xs font-dm font-semibold shadow-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                    <span>Consecrated Maha-Prasadam (Blessed)</span>
                  </motion.div>
                ) : (
                  <span className="text-xs font-dm text-muted italic">
                    {isSattvicOutlet
                      ? 'Building Balanced Ayurveda Thali...'
                      : `Curating ${displayName} Lunch Box...`}
                  </span>
                )}
              </div>

              {/* The Visual Thali Plate Container */}
              <div className="relative">
                {/* Visual Steam Effect above Thali if Built */}
                {Object.values(thaliSelections).some(v => v !== '') && (
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex gap-4 pointer-events-none z-10 select-none opacity-40">
                    <span className="w-1.5 h-8 bg-gradient-to-t from-white/20 to-transparent rounded-full filter blur-xs" />
                    <span className="w-1.5 h-12 bg-gradient-to-t from-white/30 to-transparent rounded-full filter blur-xs" />
                    <span className="w-1.5 h-8 bg-gradient-to-t from-white/20 to-transparent rounded-full filter blur-xs" />
                  </div>
                )}

                {/* Outer Brass / Gold Thali */}
                <div className={`relative w-72 h-72 sm:w-80 sm:h-80 md:w-96 md:h-96 rounded-full border-[10px] bg-gradient-to-br from-[#FCF8F2] via-[#F4E6D2] to-[#EAD5BA] shadow-2xl flex items-center justify-center p-4 transition-all duration-700 ${
                  isConsecrated 
                    ? 'border-emerald-600 shadow-[0_0_25px_rgba(16,185,129,0.35)]' 
                    : 'border-[#C8650A]'
                }`}>
                  {/* Outer brass metallic rim highlights */}
                  <div className="absolute inset-1 border-2 border-[#D97706]/20 rounded-full pointer-events-none" />
                  <div className="absolute inset-4 border border-[#B8860B]/30 rounded-full pointer-events-none" />
                  
                  {/* Central Lotus Emblem */}
                  <div className="absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white border border-[#C8650A]/20 flex flex-col items-center justify-center text-center p-2 z-10 shadow-inner">
                    <Leaf className={`w-5 h-5 transition-transform duration-1000 ${isConsecrated ? 'text-emerald-600 scale-110 rotate-12' : 'text-[#C8650A]'}`} />
                    <span className="font-yatra text-[10px] text-[#C8650A] mt-1 leading-none">
                      {isSattvicOutlet ? 'Sattvic' : 'Curated'}
                    </span>
                    <span className="font-dm text-[8px] text-muted tracking-widest uppercase mt-1">
                      {isSattvicOutlet ? (isConsecrated ? 'Prasad' : 'Prana') : 'Fresh'}
                    </span>
                  </div>

                  {/* Pentagonal Katori arrangements */}
                  {[
                    { category: 'grain', label: isSattvicOutlet ? 'Grain/Bread' : 'Base / Bread', pos: 'top-[4%] left-1/2 -translate-x-1/2' },
                    { category: 'dal', label: isSattvicOutlet ? 'Sacred Dal' : 'Soup / Side', pos: 'top-[28%] right-[4%]' },
                    { category: 'curry', label: isSattvicOutlet ? 'Sattvic Sabzi' : 'Main Course', pos: 'bottom-[8%] right-[16%]' },
                    { category: 'side', label: 'Accompaniment', pos: 'bottom-[8%] left-[16%]' },
                    { category: 'sweet', label: 'Dessert', pos: 'top-[28%] left-[4%]' },
                  ].map((slot) => {
                    const itemId = thaliSelections[slot.category];
                    const match = boxItems.find(item => item.id === itemId);
                    
                    return (
                      <div
                        key={slot.category}
                        className={`absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full flex flex-col items-center justify-center text-center p-2 transition-all duration-300 select-none ${slot.pos} ${
                          match
                            ? 'bg-white border-2 border-[#C8650A] shadow-md hover:scale-105 cursor-pointer'
                            : 'border-2 border-dashed border-stone-400 bg-white hover:border-[#C8650A]/50 hover:bg-parchment-light cursor-pointer'
                        }`}
                        onClick={() => {
                          if (match) {
                            setThaliSelections(prev => ({ ...prev, [slot.category]: '' }));
                          } else {
                            setActiveCategory(slot.category as 'grain' | 'dal' | 'curry' | 'side' | 'sweet');
                          }
                        }}
                        title={match ? `Click to remove ${match.name}` : `Click to choose ${slot.label}`}
                      >
                        {match ? (
                          <div className="relative w-full h-full rounded-full overflow-hidden flex flex-col items-center justify-center group">
                            {match.image ? (
                              <img src={match.image} alt={match.name} className="absolute inset-0 w-full h-full object-cover" />
                            ) : null}
                            <div className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-1.5 z-10">
                              <span className="text-[9px] font-dm font-bold text-white leading-tight line-clamp-2">{match.name.replace(' (3 pcs)', '')}</span>
                              <span className="text-[8px] text-saffron font-bold mt-0.5">Remove</span>
                            </div>
                            {!match.image && (
                              <div className="space-y-0.5 z-10">
                                <span className="text-[9px] sm:text-[10px] font-cormorant font-bold text-charcoal leading-tight line-clamp-2">
                                  {match.name.replace(' (3 pcs)', '')}
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <Plus className="w-4 h-4 text-stone-500 mx-auto" />
                            <span className="text-[8px] font-dm font-semibold text-stone-600 uppercase tracking-wider block">
                              {slot.label}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Consecrate Meal / Offering interactive module — only for pure-sattvic outlet */}
              {isSattvicOutlet && (
                <div className="w-full max-w-sm bg-white border border-gold/15 rounded-2xl p-4 text-center space-y-3 shadow-xs">
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-xs font-dm font-bold text-charcoal">Sacred Offering rituals</span>
                    <span title="Offer the built meal as an act of prayer before saving.">
                      <HelpCircle className="w-3.5 h-3.5 text-muted cursor-help" />
                    </span>
                  </div>
                  
                  {isConsecrating ? (
                    <div className="space-y-1.5 py-1">
                      <div className="flex justify-between text-[10px] font-dm text-charcoal">
                        <span>Offering thali with peaceful prayers...</span>
                        <span>{consecrateProgress}%</span>
                      </div>
                      <div className="w-full bg-stone-200 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-saffron h-full transition-all duration-150" style={{ width: `${consecrateProgress}%` }} />
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-center gap-2">
                      <button
                        type="button"
                        disabled={!Object.values(thaliSelections).some(v => v !== '')}
                        onClick={() => handleConsecrate('krishna')}
                        className="px-3 py-1.5 bg-saffron hover:bg-saffron-dark text-white text-[10px] font-dm font-semibold rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Offer to Sri Krishna
                      </button>
                      <button
                        type="button"
                        disabled={!Object.values(thaliSelections).some(v => v !== '')}
                        onClick={() => handleConsecrate('gayatri')}
                        className="px-3 py-1.5 bg-forest hover:bg-forest-dark text-white text-[10px] font-dm font-semibold rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        Offer Gayatri Mantra
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* SAVE / APPLY TO PLANNER */}
              <button
                type="button"
                onClick={handleSaveThali}
                disabled={!isThaliValid}
                className="group w-full max-w-sm py-3.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Utensils className="w-4 h-4 text-parchment-light group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300 shrink-0" />
                <span>
                  Save {isSattvicOutlet ? 'Custom Thali' : 'Custom Box'} ({selectedCount}/{customerMaxDishes} Dishes)
                </span>
              </button>
              
              {!isThaliValid && (
                <p className="text-[11px] font-dm text-red-600 max-w-xs text-center leading-relaxed font-bold">
                  * Please select between {adminMinDishes} (minimum) and {customerMaxDishes} (max) dishes to save your custom box. Currently selected: {selectedCount}.
                </p>
              )}

            </div>

          </div>

        </div>
      </section>

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 5: PRICING MODES */}
      <section id="pricing-models" className="max-w-4xl mx-auto px-4 py-8 select-none">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          <div className="p-6 bg-white border border-gold rounded-2xl text-center space-y-4 shadow-xs">
            <h4 className="font-cormorant font-bold text-xl text-charcoal">Per Box / Per Day</h4>
            <p className="text-xs font-dm text-muted">
              Perfect for dynamic schedules, irregular trainings, meetings or floating teams.
            </p>
            <ul className="text-xs font-dm text-charcoal space-y-2 py-3 text-left max-w-[220px] mx-auto">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-forest shrink-0" /> Flexible commitment</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-forest shrink-0" /> Order only as needed</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-forest shrink-0" /> Min. 5 boxes / delivery</li>
            </ul>
          </div>

          <div className="p-6 bg-white border-2 border-saffron rounded-2xl text-center space-y-4 shadow-md relative">
            <span className="absolute top-0 right-1/2 translate-x-1/2 -translate-y-1/2 bg-saffron text-white text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full">
              Recommended
            </span>
            <h4 className="font-cormorant font-bold text-xl text-charcoal">Monthly Subscription</h4>
            <p className="text-xs font-dm text-muted">
              Ideal for companies and corporate departments securing lunch plans regularly.
            </p>
            <ul className="text-xs font-dm text-charcoal space-y-2 py-3 text-left max-w-[220px] mx-auto">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-forest shrink-0" /> Priority morning logistics</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-forest shrink-0" /> Dedicated account support</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-forest shrink-0" /> Substantial monthly discounts</li>
            </ul>
          </div>

        </div>
      </section>

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 5.5: CORPORATE BULK ORDER CALCULATOR & STEP-BY-STEP ESTIMATOR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <BulkOrderCalculator onApplyToEnquiry={handleApplyBulkEstimate} isDemoMode={effectiveIsDemo} />
      </section>

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 6: WHY CHOOSE US */}
      <section id="why-offices" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 select-none">
        <div className="bg-forest text-white p-8 sm:p-12 rounded-3xl border border-gold shadow-lg">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <h2 className="text-3.5xl font-cormorant text-parchment font-medium mb-4">
                {isSattvicOutlet
                  ? 'Why Corporate Hyderabad Prefers Us'
                  : `Why Teams Choose ${displayName}`}
              </h2>
              <p className="font-dm text-sm text-parchment-light/80 leading-relaxed max-w-md">
                {isSattvicOutlet
                  ? 'Our kitchen operates on deep hygiene, strict Sattvic rules, and pristine ingredient vetting. Here is how we guarantee standard high culinary delivery.'
                  : `${displayName} prepares fresh corporate trays daily with transparent allergen labeling, punctual batch dispatch, and dedicated account invoicing.`}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm font-dm">
              <div className="space-y-1.5">
                <Check className="w-5 h-5 text-parchment shrink-0" />
                <h4 className="font-semibold text-white">
                  {isSattvicOutlet ? '100% Pure Consecrated Kitchen' : 'Dedicated Allergen-Safe Prep'}
                </h4>
                <p className="text-xs text-parchment-light/70">
                  {isSattvicOutlet
                    ? 'Absolutely no non-veg cross contamination, ever.'
                    : 'Separated prep stations with labeled vegetarian and allergen controls.'}
                </p>
              </div>
              <div className="space-y-1.5">
                <Check className="w-5 h-5 text-parchment shrink-0" />
                <h4 className="font-semibold text-white">Personalized Employee Profiles</h4>
                <p className="text-xs text-parchment-light/70">Allowing employees to toggle diet preferences seamlessly.</p>
              </div>
              <div className="space-y-1.5">
                <Check className="w-5 h-5 text-parchment shrink-0" />
                <h4 className="font-semibold text-white">Fresh Cooking Every Morning</h4>
                <p className="text-xs text-parchment-light/70">No stale or chemically preserved dishes delivered.</p>
              </div>
              <div className="space-y-1.5">
                <Check className="w-5 h-5 text-parchment shrink-0" />
                <h4 className="font-semibold text-white">
                  {isSattvicOutlet ? 'Timely Gachibowli Logistics' : 'Punctual Office Batch Dispatch'}
                </h4>
                <p className="text-xs text-parchment-light/70">Dependable and dedicated thermal-sealed dispatch team.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {isSattvicOutlet && (
        <>
          {/* LOTUS DIVIDER */}
          <LotusDivider />

          {/* THE BRUTALLY HONEST CORPORATE MEAL COMPARISON (Sattvic Tenant Only) */}
          <section id="corporate-audit-comparison" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
            <div className="bg-charcoal border border-gold text-parchment rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-44 h-44 bg-saffron/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-44 h-44 bg-forest/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="max-w-3xl mx-auto space-y-6 text-center mb-10">
                <span className="font-yatra text-gold text-xs tracking-widest uppercase block">
                  ✦ सत्यमेव जयते नानृतम् ✦
                </span>
                <h2 className="font-yatra text-2xl sm:text-3xl text-parchment leading-tight">
                  Corporate Lunch: <span className="text-saffron">A Brutally Honest Audit</span>
                </h2>
                <p className="font-dm text-xs sm:text-sm text-parchment-light/80 max-w-2xl mx-auto">
                  Most offices buy standard catering boxes because they are cheap. But let us be 100% honest: what is the true cost on your staff's health, energy levels, and afternoon productivity? Let's contrast standard delivery with our Sacred Sattvic model.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Standard Corporate Catering */}
                <div className="bg-[#1a1a1a] border border-white/10 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                    <span className="text-xl">⚠️</span>
                    <h3 className="font-yatra text-base text-red-400">Standard Corporate Catering</h3>
                  </div>
                  <ul className="space-y-3.5 font-dm text-xs text-parchment-light/85">
                    <li className="flex items-start gap-2">
                      <span className="text-red-500 font-bold">✕</span>
                      <span><strong>Reheated &amp; Stale:</strong> Food cooked in bulk at 3:00 AM, frozen, and reheated in microwave-grade plastic. The prana is completely dead.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-500 font-bold">✕</span>
                      <span><strong>Refined Seed Oils &amp; MSG:</strong> Cheap palm oil, soybean oil, and chemical additives used to keep food looking wet even after 10 hours.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-500 font-bold">✕</span>
                      <span><strong>The 2:00 PM Slump:</strong> Loaded with heavy onions, garlic, and MSG, inducing tamasic drowsiness. Your staff needs 3 cups of tea just to stay awake.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-red-500 font-bold">✕</span>
                      <span><strong>Hidden Acid Reflux:</strong> Highly acidic, spiced with artificial pepper extracts, leading to long-term gut irritation and corporate fatigue.</span>
                    </li>
                  </ul>
                </div>

                {/* Our Sacred Sattvic Boxes */}
                <div className="bg-[#2a1b12] border border-saffron/30 rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-saffron/20">
                    <span className="text-xl">🌱</span>
                    <h3 className="font-yatra text-base text-gold">Our Sacred Sattvic Boxes</h3>
                  </div>
                  <ul className="space-y-3.5 font-dm text-xs text-parchment-light/85">
                    <li className="flex items-start gap-2">
                      <span className="text-saffron font-bold">✓</span>
                      <span><strong>Fresh Within 3 Hours:</strong> Strictly cooked on the same morning and packed into bio-containers immediately. High spiritual vitality (Prana).</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-saffron font-bold">✓</span>
                      <span><strong>100% Pure Ghee &amp; Cold-Pressed Oils:</strong> No soybean, palm, or hydrogenated fat. We cook using only genuine cow ghee and cold-pressed sesame/mustard oils.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-saffron font-bold">✓</span>
                      <span><strong>No Onion or Garlic:</strong> Promotes sattvic state of mind—enhancing focus, mental agility, and light digestion without afternoon fatigue.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-saffron font-bold">✓</span>
                      <span><strong>Ayurvedic Balance:</strong> Hand-ground ginger, rock salt, cumin, and cardamom soothe the digestive fire (Agni), keeping employees light, positive, and productive.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* LOTUS DIVIDER */}
      <LotusDivider />

      {/* SECTION 7: ENQUIRY SIGNUP FORM */}
      <section id="enquiry-form-section" className="max-w-3xl mx-auto px-4 py-8">
        <div className="bg-white border border-gold p-8 rounded-3xl shadow-lg">
          <div className="text-center space-y-2 mb-8">
            <h2 className="text-3xl font-cormorant font-medium text-charcoal">Get Your Office Started</h2>
            <p className="font-dm text-xs text-muted">We will review your proposed setup and connect with you within 24 hours.</p>
          </div>

          {isEnquired ? (
            <div className="p-8 bg-white border border-gold rounded-2xl text-center space-y-4">
              <div className="w-12 h-12 bg-forest-light text-forest rounded-full flex items-center justify-center mx-auto">
                <Check className="w-6 h-6 stroke-[3]" />
              </div>
              <h3 className="font-cormorant font-bold text-2xl text-charcoal">
                {effectiveIsDemo ? 'Corporate Order Logged in Demo!' : 'Enquiry Submitted!'}
              </h3>
              <p className="font-dm text-sm text-muted">
                {effectiveIsDemo
                  ? `Your corporate weekly lunch box schedule (${formatMenuPrice(teamWeeklyNet)}/wk) was routed to the live Order & Kitchen KOT simulator for ${displayName}.`
                  : 'Opening WhatsApp to deliver your corporate subscription details directly to our helpdesk...'}
              </p>
              {effectiveIsDemo && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/demo?view=order&tenant=${activeTenant?.slug || 'sri-harivansh'}`)
                  }
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold cursor-pointer"
                >
                  <span>Open Order &amp; KOT Simulator</span>
                  <ArrowRight className="w-4 h-4 text-saffron" />
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleEnquirySubmit} className="space-y-4 text-xs font-dm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Enter organization name"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="e.g. +91 9876543210"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="e.g. admin@company.com"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">
                    {isSattvicOutlet ? 'Hyderabad Area *' : 'Office / Delivery Zone *'}
                  </label>
                  <select
                    value={officeArea}
                    onChange={(e) => setOfficeArea(e.target.value)}
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer"
                  >
                    {(isSattvicOutlet
                      ? ['Banjara Hills', 'Jubilee Hills', 'Madhapur', 'Hitech City', 'Gachibowli', 'Kondapur', 'Begumpet', 'Other']
                      : ['Central Business District', 'Tech Park / Campus', 'Downtown Core', 'North Commercial Zone', 'Airport Corridor', 'Other']
                    ).map(area => (
                      <option key={area} value={area}>{area}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Approx. Boxes Per Day *</label>
                  <input
                    type="number"
                    required
                    min="5"
                    value={boxesPerDay}
                    onChange={(e) => setBoxesPerDay(e.target.value)}
                    placeholder="Minimum 5 boxes"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Preferred Pricing Setup *</label>
                  <select
                    value={preferredPlan}
                    onChange={(e) => setPreferredPlan(e.target.value)}
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer"
                  >
                    <option value="Weekly recurring subscription">Weekly recurring subscription</option>
                    <option value="Bi-weekly recurring subscription">Bi-weekly recurring subscription (-6%)</option>
                    <option value="Monthly subscription">Monthly subscription (-12%)</option>
                    <option value="Per box per day">Per box per day</option>
                    <option value="Not sure yet">Not sure yet</option>
                  </select>
                </div>
                <div>
                  <label className="block text-charcoal font-medium mb-1.5">Bulk Delivery Time Slot *</label>
                  <select
                    value={deliveryTime}
                    onChange={(e) => setDeliveryTime(e.target.value)}
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-sm cursor-pointer"
                  >
                    {BULK_DELIVERY_SLOTS.map((slot) => (
                      <option key={slot.id} value={slot.id}>
                        {slot.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-charcoal font-medium mb-1.5">Message / Custom Needs (Optional)</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Any extra preferences (e.g., Jain meal constraints, alternate timing, etc.)"
                  className="w-full h-24 p-3 bg-white border border-gold/30 rounded-xl text-sm focus:outline-hidden"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="group w-full py-3.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-semibold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Utensils className="w-4 h-4 text-parchment-light group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300" />
                  <span>Send Enquiry</span>
                  <Send className="w-4 h-4 text-parchment-light group-hover:translate-x-1 transition-transform duration-200" />
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
      
      </div>

    </motion.div>
  );
};
