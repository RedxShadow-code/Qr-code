import React, { useState, useMemo } from 'react';
import { openExternalSafely } from '../utils/safeExternalLink';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calculator, Users, Clock, Calendar, Check, Sparkles, Building2,
  Coffee, ShieldCheck, ArrowRight, ArrowLeft, Copy, Send, Download,
  Layers, Box, Tag, Award, HeartHandshake, FileSpreadsheet, CheckCircle2,
  Percent, ChevronRight
} from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { useCurrencyStore } from '../utils/currencyStore';

export interface BulkOrderCalculatorProps {
  onApplyToEnquiry?: (details: {
    headcount: number;
    mealType: string;
    totalCost: number;
    notes: string;
  }) => void;
  isDemoMode?: boolean;
}

type EventType = 'board_meeting' | 'all_hands' | 'full_day_workshop' | 'celebration' | 'recurring_office';
type MealTier = 'standard' | 'premium' | 'custom' | 'breakfast';

interface AddonOption {
  id: string;
  name: string;
  price: number;
  icon: string;
  desc: string;
}

export const BulkOrderCalculator: React.FC<BulkOrderCalculatorProps> = ({
  onApplyToEnquiry,
  isDemoMode = false,
}) => {
  const { whatsappNumber, activeTenant, websiteConfig } = useMenu();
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

  const ADDONS: AddonOption[] = isSattvicOutlet
    ? [
        { id: 'thandai', name: 'Kesaria Thandai Bottle (200ml)', price: 45, icon: '🥛', desc: 'Cold stone-ground almond & saffron cooling elixir' },
        { id: 'chai', name: 'Ayurvedic Masala Chai Thermos', price: 25, icon: '☕', desc: 'Brewed with fresh ginger, cardamom & organic jaggery' },
        { id: 'mithai', name: 'Desi Ghee Royal Mithai (2 pcs)', price: 50, icon: '🍯', desc: 'Handmade Mohanthal, Kaju Katli or Motichoor' },
        { id: 'fruit_cup', name: 'Seasonal Fruit & Sprout Cup', price: 35, icon: '🥗', desc: 'Moong sprouts, pomegranate, raw papaya & mint' },
      ]
    : [
        { id: 'thandai', name: 'Fresh Crafted Beverage Bottle (250ml)', price: 45, icon: '🥤', desc: 'House cold-pressed refresher prepared daily' },
        { id: 'chai', name: 'Artisan Tea & Coffee Flask', price: 25, icon: '☕', desc: 'Hot brewed group beverage dispenser' },
        { id: 'mithai', name: 'House Dessert Portion (2 pcs)', price: 50, icon: '🍰', desc: 'Assorted handcrafted sweet finishes' },
        { id: 'fruit_cup', name: 'Fresh Seasonal Salad & Fruit Cup', price: 35, icon: '🥗', desc: 'Crisp garden greens and chilled seasonal fruit' },
      ];

  // Step state (1: Scope, 2: Meals & Addons, 3: Dietary & Packaging, 4: Estimate & Dispatch)
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Configuration state
  const [eventType, setEventType] = useState<EventType>('all_hands');
  const [headcount, setHeadcount] = useState<number>(45);
  const [deliveryDate, setDeliveryDate] = useState<string>('');
  const [deliveryTimeSlot, setDeliveryTimeSlot] = useState<string>('12:15 PM');
  
  // Meal selection
  const [mealTier, setMealTier] = useState<MealTier>('premium');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['thandai']);

  // Dietary Split
  const [jainPercent, setJainPercent] = useState<number>(20);
  const [glutenFreePercent, setGlutenFreePercent] = useState<number>(10);
  
  // Customization & Branding
  const [nameTagging, setNameTagging] = useState<boolean>(true);
  const [needBuffetSetup, setNeedBuffetSetup] = useState<boolean>(false);
  const [corporateNotes, setCorporateNotes] = useState<string>('');

  // Copy / Demo quote feedback
  const [copied, setCopied] = useState<boolean>(false);
  const [demoQuoteNotice, setDemoQuoteNotice] = useState<boolean>(false);

  // Base Prices
  const mealPrices: Record<MealTier, { name: string; price: number; desc: string }> = isSattvicOutlet
    ? {
        standard: {
          name: 'Standard Sattvic Box',
          price: 120,
          desc: 'Dal, 1 Seasonal Sabzi, 3 Rotis or Basmati Rice, Salad, Pickle',
        },
        premium: {
          name: 'Premium Royal Thali Box',
          price: 180,
          desc: '2 Sabzis, Signature Dal, Steamed Rice, 3 Ghee Rotis, Raita, Sweet, Papad, Pickle',
        },
        custom: {
          name: 'Executive Curated Box',
          price: 200,
          desc: 'Tailored 5-compartment meal designed specifically for executive meetings',
        },
        breakfast: {
          name: 'Morning Energy Breakfast Box',
          price: 80,
          desc: 'Hot Idli-Sambar / Poha / Moong Crepes with Filter Coffee or Masala Chai',
        },
      }
    : {
        standard: {
          name: 'Standard Signature Box',
          price: 120,
          desc: 'Signature Main Course, Side Dish, Bread or Rice, Salad & Sauce',
        },
        premium: {
          name: 'Executive Feast Box',
          price: 180,
          desc: '2 Signature Mains, Side Appetizer, Rice/Bread, Dessert & Condiments',
        },
        custom: {
          name: 'Curated Multi-Course Box',
          price: 200,
          desc: 'Tailored 5-compartment meal assembled for executive meetings',
        },
        breakfast: {
          name: 'Morning Starter Box',
          price: 80,
          desc: 'Freshly prepared morning breakfast platter with Coffee or Tea',
        },
      };

  // Preset scenarios
  const applyPreset = (type: EventType, count: number, tier: MealTier, addons: string[]) => {
    setEventType(type);
    setHeadcount(count);
    setMealTier(tier);
    setSelectedAddons(addons);
    setCurrentStep(1);
  };

  // Calculations
  const baseMealRate = mealPrices[mealTier].price;
  const addonsTotalPerPerson = selectedAddons.reduce((sum, id) => {
    const addon = ADDONS.find(a => a.id === id);
    return sum + (addon ? addon.price : 0);
  }, 0);

  const pricePerPersonBeforeDiscount = baseMealRate + addonsTotalPerPerson + (nameTagging ? 5 : 0);
  const rawSubtotal = pricePerPersonBeforeDiscount * headcount;

  // Volume Bulk Discount logic
  const discountInfo = useMemo(() => {
    if (headcount >= 250) return { percent: 20, label: 'VIP Enterprise Partner Tier (20% Off)', tierName: 'Enterprise VIP' };
    if (headcount >= 100) return { percent: 15, label: 'Volume Tier 3 (15% Off)', tierName: 'Tier 3 (100+)' };
    if (headcount >= 50) return { percent: 10, label: 'Volume Tier 2 (10% Off)', tierName: 'Tier 2 (50+)' };
    if (headcount >= 25) return { percent: 5, label: 'Corporate Group Tier 1 (5% Off)', tierName: 'Tier 1 (25+)' };
    return { percent: 0, label: 'Standard Rate (No bulk volume)', tierName: 'Standard' };
  }, [headcount]);

  const discountAmount = Math.round((rawSubtotal * discountInfo.percent) / 100);
  const discountedSubtotal = rawSubtotal - discountAmount;
  const deliveryFee = headcount >= 25 ? 0 : 250; // Free delivery for 25+ boxes
  const estimatedTaxGst = Math.round(discountedSubtotal * 0.05); // 5% food GST
  const estimatedGrandTotal = discountedSubtotal + deliveryFee + estimatedTaxGst;
  const effectiveCostPerPerson = Math.round(estimatedGrandTotal / headcount);

  // Exact dietary counts
  const jainCount = Math.round((headcount * jainPercent) / 100);
  const gfCount = Math.round((headcount * glutenFreePercent) / 100);
  const regularSattvicCount = Math.max(0, headcount - jainCount - gfCount);

  // Toggle Addon
  const toggleAddon = (id: string) => {
    setSelectedAddons(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Generate Quotation Text for WhatsApp or Copy
  const generateQuotationSummary = () => {
    const primaryDietLabel = isSattvicOutlet ? 'Regular Sattvic' : (websiteConfig?.dietaryBadgeLabel || 'Standard Menu');
    const secondaryDietLabel = isSattvicOutlet ? 'Strict Jain (No root veg)' : 'Vegetarian / Plant-Based';
    return `*${displayName.toUpperCase()} — CORPORATE BULK ESTIMATE*\n\n` +
      `• *Event Scope:* ${eventType.replace('_', ' ').toUpperCase()}\n` +
      `• *Total Headcount:* ${headcount} Attendees / Meal Boxes\n` +
      `• *Delivery Time:* ${deliveryDate || 'Next Meeting'} at ${deliveryTimeSlot}\n` +
      `• *Selected Meal:* ${mealPrices[mealTier].name} (${formatMenuPrice(baseMealRate)}/box)\n` +
      `• *Add-ons:* ${selectedAddons.length > 0 ? selectedAddons.map(id => ADDONS.find(a => a.id === id)?.name).join(', ') : 'None'}\n\n` +
      `*DIETARY BREAKDOWN:*\n` +
      `  - ${primaryDietLabel}: ${regularSattvicCount} Boxes\n` +
      `  - ${secondaryDietLabel}: ${jainCount} Boxes\n` +
      `  - Gluten-Friendly: ${gfCount} Boxes\n` +
      `  - Personalized Name Labeling: ${nameTagging ? 'Included' : 'Standard'}\n\n` +
      `*ESTIMATED INVESTMENT:*\n` +
      `  - Base Subtotal: ${formatMenuPrice(rawSubtotal)}\n` +
      `  - Bulk Discount (${discountInfo.percent}%): -${formatMenuPrice(discountAmount)}\n` +
      `  - Thermal Express Logistics: ${deliveryFee === 0 ? 'FREE (Complimentary 25+ Boxes)' : formatMenuPrice(deliveryFee)}\n` +
      `  - 5% Tax / GST: ${formatMenuPrice(estimatedTaxGst)}\n` +
      `  - *Net Total Estimate: ${formatMenuPrice(estimatedGrandTotal)}*\n` +
      `  - *Effective Cost / Attendee: ${formatMenuPrice(effectiveCostPerPerson)}*\n\n` +
      `Please confirm slot availability and issue official invoice. Thank you!`;
  };

  const handleCopyQuote = () => {
    navigator.clipboard.writeText(generateQuotationSummary());
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const handleSendToWhatsApp = () => {
    if (effectiveIsDemo) {
      setDemoQuoteNotice(true);
      setTimeout(() => setDemoQuoteNotice(false), 3500);
      return;
    }
    const text = generateQuotationSummary();
    const waUrl = `https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(text)}`;
    void openExternalSafely(waUrl);
  };

  const handleApplyToForm = () => {
    if (onApplyToEnquiry) {
      onApplyToEnquiry({
        headcount,
        mealType: mealPrices[mealTier].name,
        totalCost: estimatedGrandTotal,
        notes: `Bulk Estimate: ${headcount} pax, ${discountInfo.tierName} (${discountInfo.percent}% discount), ${isSattvicOutlet ? 'Jain' : 'Veg'}: ${jainCount}, GF: ${gfCount}. Net: ${formatMenuPrice(estimatedGrandTotal)}. Notes: ${corporateNotes}`
      });
    }
    const formElement = document.getElementById('enquiry-form-section');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="bulk-order-calculator" className="w-full bg-[#FCF8F2] border-2 border-gold/40 rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden my-12 scroll-mt-24">
      {/* Visual background accents */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-gold/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-saffron/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Banner */}
      <div className="text-center space-y-3 mb-8 relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-forest-dark text-parchment border border-gold/40 rounded-full text-xs font-dm font-semibold shadow-xs">
          <Calculator className="w-3.5 h-3.5 text-saffron" />
          <span>Corporate & Group Meeting Estimator</span>
        </div>
        <h2 className="text-3.5xl sm:text-4xl font-cormorant font-bold text-charcoal">
          Corporate Bulk Order Calculator &amp; Planning Guide
        </h2>
        <p className="font-dm text-xs sm:text-sm text-muted max-w-2xl mx-auto leading-relaxed">
          Calculate meal counts, dietary splits, volume discounts, and dispatch timelines for board meetings, town halls, and company events with {displayName}.
        </p>
        <div className="h-[2px] w-16 bg-saffron mx-auto rounded-full mt-2" />
      </div>

      {/* Quick Scenario Preset Buttons */}
      <div className="mb-8 relative z-10 bg-white/70 backdrop-blur-xs border border-gold/20 p-4 rounded-2xl">
        <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest-dark flex items-center gap-1.5 mb-2.5">
          <Sparkles className="w-3.5 h-3.5 text-saffron" /> Fast-Fill Meeting Scenarios:
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => applyPreset('board_meeting', 15, 'custom', ['thandai', 'mithai'])}
            className="p-2.5 text-left rounded-xl border border-gold/20 hover:border-saffron hover:bg-saffron/5 transition-all text-xs font-dm bg-white group cursor-pointer shadow-2xs"
          >
            <div className="font-bold text-charcoal group-hover:text-saffron">Executive Board (15 Pax)</div>
            <div className="text-[10px] text-muted">Custom Boxes + Drink + Dessert</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('all_hands', 50, 'premium', ['thandai'])}
            className="p-2.5 text-left rounded-xl border border-gold/20 hover:border-saffron hover:bg-saffron/5 transition-all text-xs font-dm bg-white group cursor-pointer shadow-2xs"
          >
            <div className="font-bold text-charcoal group-hover:text-saffron">Team All-Hands (50 Pax)</div>
            <div className="text-[10px] text-muted">10% Off · {mealPrices.premium.name}</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('full_day_workshop', 120, 'standard', ['chai', 'thandai'])}
            className="p-2.5 text-left rounded-xl border border-gold/20 hover:border-saffron hover:bg-saffron/5 transition-all text-xs font-dm bg-white group cursor-pointer shadow-2xs"
          >
            <div className="font-bold text-charcoal group-hover:text-saffron">Full-Day Summit (120 Pax)</div>
            <div className="text-[10px] text-muted">15% Off · Standard Box + Drinks</div>
          </button>

          <button
            type="button"
            onClick={() => applyPreset('celebration', 300, 'premium', ['thandai', 'mithai', 'fruit_cup'])}
            className="p-2.5 text-left rounded-xl border border-gold/20 hover:border-saffron hover:bg-saffron/5 transition-all text-xs font-dm bg-white group cursor-pointer shadow-2xs"
          >
            <div className="font-bold text-charcoal group-hover:text-saffron">Mega Townhall (300+ Pax)</div>
            <div className="text-[10px] text-muted">20% VIP Enterprise · Full Package</div>
          </button>
        </div>
      </div>

      {/* Progress Stepper Tabs */}
      <div className="grid grid-cols-4 gap-2 border-b border-gold/25 pb-4 mb-8 relative z-10">
        {[
          { step: 1, label: '1. Group Scope', icon: Users },
          { step: 2, label: '2. Meal & Add-ons', icon: Box },
          { step: 3, label: '3. Dietary Split', icon: Layers },
          { step: 4, label: '4. Quote & Dispatch', icon: CheckCircle2 },
        ].map(item => {
          const isActive = currentStep === item.step;
          const isDone = currentStep > item.step;
          const Icon = item.icon;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => setCurrentStep(item.step)}
              className={`p-3 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-2 text-xs font-dm font-bold transition-all cursor-pointer ${
                isActive
                  ? 'bg-forest text-white shadow-md'
                  : isDone
                  ? 'bg-saffron/15 text-saffron-dark border border-saffron/30 hover:bg-saffron/25'
                  : 'bg-white/80 text-muted hover:bg-white border border-gold/10'
              }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] ${
                isActive ? 'bg-saffron text-white' : isDone ? 'bg-saffron text-white' : 'bg-stone-200 text-charcoal'
              }`}>
                {isDone ? '✓' : item.step}
              </div>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Two-Column Layout (Interactive Form Left, Real-Time Invoice/Quote Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* LEFT COLUMN: STEP CONTENT (7 Cols) */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-md space-y-6">
          
          {/* STEP 1: Headcount & Event Scope */}
          {currentStep === 1 && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="border-b border-gold/15 pb-3">
                <h3 className="font-cormorant font-bold text-2xl text-charcoal">Step 1: Event Scope & Headcount</h3>
                <p className="font-dm text-xs text-muted">Specify the scale of your meeting to unlock tiered volume discounts.</p>
              </div>

              {/* Event Type selector */}
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-2">Event Category:</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'board_meeting', name: 'Board / Executive Meeting', icon: '👔' },
                    { id: 'all_hands', name: 'Team Lunch / All-Hands', icon: '👥' },
                    { id: 'full_day_workshop', name: 'Full-Day Training / Workshop', icon: '📚' },
                    { id: 'celebration', name: 'Company Celebration / Milestone', icon: '🎉' },
                    { id: 'recurring_office', name: 'Daily Corporate Subscription', icon: '🗓️' },
                  ].map(ev => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setEventType(ev.id as EventType)}
                      className={`p-3 rounded-xl text-left border transition-all text-xs font-dm cursor-pointer flex flex-col justify-between h-[80px] ${
                        eventType === ev.id
                          ? 'border-saffron bg-saffron-light/60 text-saffron-dark font-bold shadow-xs'
                          : 'border-gold/20 bg-parchment-light hover:border-gold text-charcoal'
                      }`}
                    >
                      <span className="text-base">{ev.icon}</span>
                      <span className="leading-tight">{ev.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Headcount Slider & Input */}
              <div className="bg-parchment-light p-4 rounded-2xl border border-gold/20 space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-dm font-bold text-charcoal flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-forest" /> Total Number of Attendees / Meal Boxes:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="5"
                      max="1000"
                      value={headcount}
                      onChange={(e) => setHeadcount(Math.max(5, parseInt(e.target.value) || 5))}
                      className="w-20 px-3 py-1.5 bg-white border border-gold/40 rounded-xl text-sm font-mono font-bold text-forest text-center focus:outline-none focus:border-saffron shadow-xs"
                    />
                    <span className="text-xs font-dm font-bold text-muted">Boxes</span>
                  </div>
                </div>

                <input
                  type="range"
                  min="10"
                  max="400"
                  step="5"
                  value={headcount}
                  onChange={(e) => setHeadcount(parseInt(e.target.value))}
                  className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-saffron"
                />

                <div className="flex justify-between text-[10px] font-dm text-muted font-bold">
                  <span>10 Boxes</span>
                  <span className="text-saffron-dark font-extrabold">25 (5% Off)</span>
                  <span className="text-forest font-extrabold">50 (10% Off)</span>
                  <span className="text-forest-dark font-extrabold">100 (15% Off)</span>
                  <span className="text-amber-800 font-extrabold">250+ (20% Off)</span>
                </div>
              </div>

              {/* Delivery Timing & Logistics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">Event Date:</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full p-2.5 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm focus:outline-none focus:border-saffron cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">Requested Delivery Slot:</label>
                  <select
                    value={deliveryTimeSlot}
                    onChange={(e) => setDeliveryTimeSlot(e.target.value)}
                    className="w-full p-2.5 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm focus:outline-none focus:border-saffron cursor-pointer"
                  >
                    <option value="8:30 AM (Breakfast)">8:30 AM (Breakfast)</option>
                    <option value="11:45 AM (Early Lunch)">11:45 AM (Early Lunch)</option>
                    <option value="12:15 PM (Standard Lunch)">12:15 PM (Standard Lunch)</option>
                    <option value="1:00 PM (Late Lunch)">1:00 PM (Late Lunch)</option>
                    <option value="4:00 PM (High Tea & Snacks)">4:00 PM (High Tea & Snacks)</option>
                    <option value="7:00 PM (Dinner Meeting)">7:00 PM (Dinner Meeting)</option>
                  </select>
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Meals & Add-ons */}
          {currentStep === 2 && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="border-b border-gold/15 pb-3">
                <h3 className="font-cormorant font-bold text-2xl text-charcoal">Step 2: Meal Class & Beverage Add-ons</h3>
                <p className="font-dm text-xs text-muted">Select the primary meal configuration and refreshments for your team.</p>
              </div>

              {/* Meal Tiers */}
              <div className="space-y-3">
                <label className="block text-xs font-dm font-bold text-charcoal">Primary Meal Box:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(Object.keys(mealPrices) as MealTier[]).map(tierKey => {
                    const item = mealPrices[tierKey];
                    const isSelected = mealTier === tierKey;
                    return (
                      <div
                        key={tierKey}
                        onClick={() => setMealTier(tierKey)}
                        className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-saffron bg-saffron-light/60 shadow-xs'
                            : 'border-gold/20 bg-parchment-light hover:border-gold/50'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="font-cormorant font-bold text-base text-charcoal">{item.name}</span>
                            <span className="font-dm font-bold text-saffron text-xs tabular-nums">{formatMenuPrice(item.price)}/box</span>
                          </div>
                          <p className="text-[11px] font-dm text-muted leading-relaxed">{item.desc}</p>
                        </div>
                        <div className="pt-2 mt-2 border-t border-gold/15 flex items-center justify-between text-[10px] font-dm">
                          <span className="text-forest-dark font-semibold">
                            {isSattvicOutlet ? '100% Pure Sattvic' : (websiteConfig?.dietaryBadgeLabel || 'Freshly Prepared')}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md font-bold ${
                            isSelected ? 'bg-saffron text-white' : 'bg-white text-muted border border-gold/20'
                          }`}>
                            {isSelected ? '✓ Selected' : 'Choose'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Addons Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-dm font-bold text-charcoal flex items-center justify-between">
                  <span>Beverages, Sides &amp; High-Tea Refreshments (Optional):</span>
                  <span className="text-muted text-[10px]">Select any to bundle</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ADDONS.map(addon => {
                    const isSelected = selectedAddons.includes(addon.id);
                    return (
                      <div
                        key={addon.id}
                        onClick={() => toggleAddon(addon.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                          isSelected
                            ? 'border-forest bg-forest-light/60 text-forest-dark'
                            : 'border-gold/20 bg-white hover:bg-parchment-light'
                        }`}
                      >
                        <span className="text-2xl shrink-0">{addon.icon}</span>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center">
                            <h5 className="font-dm font-bold text-xs truncate">{addon.name}</h5>
                            <span className="font-mono text-xs font-bold text-saffron shrink-0 tabular-nums">+{formatMenuPrice(addon.price)}</span>
                          </div>
                          <p className="text-[10px] text-muted leading-tight truncate">{addon.desc}</p>
                        </div>
                        <div className={`w-4 h-4 rounded-md flex items-center justify-center text-[10px] border ${
                          isSelected ? 'bg-forest text-white border-forest' : 'border-stone-300'
                        }`}>
                          {isSelected && '✓'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Dietary Split & Branding */}
          {currentStep === 3 && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="border-b border-gold/15 pb-3">
                <h3 className="font-cormorant font-bold text-2xl text-charcoal">Step 3: Dietary Split &amp; Packaging Requirements</h3>
                <p className="font-dm text-xs text-muted">
                  {isSattvicOutlet
                    ? 'Accommodate strict Jain attendees and customized corporate branding.'
                    : `Specify dietary portions and box labeling preferences for ${displayName}.`}
                </p>
              </div>

              {/* Dietary Split Proportions */}
              <div className="space-y-4 bg-parchment-light p-4 rounded-2xl border border-gold/20">
                <h4 className="text-xs font-dm font-bold text-forest-dark uppercase tracking-wider">
                  Dietary Breakdown for {headcount} Attendees:
                </h4>

                {/* Secondary Diet Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-dm font-semibold text-charcoal">
                    <span>
                      {isSattvicOutlet
                        ? 'Strict Jain (No Root Veg / Zero Onion-Garlic-Potato):'
                        : 'Vegetarian / Plant-Based Allocation:'}
                    </span>
                    <span className="text-saffron-dark font-bold">{jainPercent}% ({jainCount} Boxes)</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={jainPercent}
                    onChange={(e) => setJainPercent(parseInt(e.target.value))}
                    className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-saffron"
                  />
                </div>

                {/* Gluten Free Slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-dm font-semibold text-charcoal">
                    <span>
                      {isSattvicOutlet
                        ? 'Gluten-Friendly (Millet Roti / Steamed Rice only):'
                        : 'Gluten-Free / Allergen-Safe Preparation:'}
                    </span>
                    <span className="text-forest-dark font-bold">{glutenFreePercent}% ({gfCount} Boxes)</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="5"
                    value={glutenFreePercent}
                    onChange={(e) => setGlutenFreePercent(parseInt(e.target.value))}
                    className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-forest"
                  />
                </div>

                {/* Calculated Summary Chips */}
                <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs font-dm">
                  <div className="p-2 bg-white rounded-xl border border-gold/20">
                    <span className="text-[10px] text-muted block">
                      {isSattvicOutlet ? 'Regular Sattvic' : 'Signature Mains'}
                    </span>
                    <strong className="text-charcoal text-sm">{regularSattvicCount} Boxes</strong>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-gold/20">
                    <span className="text-[10px] text-muted block">
                      {isSattvicOutlet ? 'Strict Jain' : 'Vegetarian'}
                    </span>
                    <strong className="text-saffron-dark text-sm">{jainCount} Boxes</strong>
                  </div>
                  <div className="p-2 bg-white rounded-xl border border-gold/20">
                    <span className="text-[10px] text-muted block">Gluten-Friendly</span>
                    <strong className="text-forest text-sm">{gfCount} Boxes</strong>
                  </div>
                </div>
              </div>

              {/* Packaging & Corporate Services */}
              <div className="space-y-3">
                <label className="block text-xs font-dm font-bold text-charcoal">Packaging &amp; Executive Service Add-ons:</label>
                
                <div
                  onClick={() => setNameTagging(!nameTagging)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    nameTagging ? 'border-saffron bg-saffron-light/50' : 'border-gold/20 bg-parchment-light'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Tag className="w-5 h-5 text-saffron" />
                    <div>
                      <div className="font-dm font-bold text-xs text-charcoal">
                        Individual Employee Name Labeling (+{formatMenuPrice(5)}/box)
                      </div>
                      <div className="text-[10px] text-muted">Each meal box labeled with the attendee's name & dietary tag for frictionless boardroom distribution.</div>
                    </div>
                  </div>
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center text-xs border ${
                    nameTagging ? 'bg-saffron text-white border-saffron' : 'border-stone-300'
                  }`}>
                    {nameTagging && '✓'}
                  </div>
                </div>

                <div
                  onClick={() => setNeedBuffetSetup(!needBuffetSetup)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    needBuffetSetup ? 'border-forest bg-forest-light/50' : 'border-gold/20 bg-parchment-light'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Building2 className="w-5 h-5 text-forest" />
                    <div>
                      <div className="font-dm font-bold text-xs text-charcoal">On-site Executive Hospitality Service (For 100+ Pax)</div>
                      <div className="text-[10px] text-muted">Trained staff in traditional attire to manage layout, hot-box unboxing, and executive replenishment.</div>
                    </div>
                  </div>
                  <div className={`w-5 h-5 rounded-md flex items-center justify-center text-xs border ${
                    needBuffetSetup ? 'bg-forest text-white border-forest' : 'border-stone-300'
                  }`}>
                    {needBuffetSetup && '✓'}
                  </div>
                </div>
              </div>

              {/* Special Instructions */}
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">Additional Meeting Notes / Allergies:</label>
                <textarea
                  value={corporateNotes}
                  onChange={(e) => setCorporateNotes(e.target.value)}
                  placeholder="e.g. 5th Floor Boardroom delivery via Service Lift 2, security pre-clearance required..."
                  className="w-full h-20 p-2.5 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm focus:outline-none focus:border-saffron"
                />
              </div>
            </motion.div>
          )}

          {/* STEP 4: Estimate & Dispatch Summary */}
          {currentStep === 4 && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="border-b border-gold/15 pb-3">
                <h3 className="font-cormorant font-bold text-2xl text-charcoal">Step 4: Corporate Estimate & 1-Click Quotation</h3>
                <p className="font-dm text-xs text-muted">Your customized bulk estimate is compiled. Dispatch to our corporate helpdesk via WhatsApp or copy.</p>
              </div>

              {/* Quick Summary Card */}
              <div className="bg-parchment-light p-4 rounded-2xl border border-gold/25 space-y-3">
                <div className="flex justify-between items-center border-b border-gold/15 pb-2">
                  <span className="font-dm font-bold text-xs text-forest-dark uppercase tracking-wide">
                    {eventType.replace('_', ' ')} Estimate
                  </span>
                  <span className="px-2.5 py-0.5 bg-saffron text-white text-[10px] font-dm font-bold rounded-full">
                    {discountInfo.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-dm">
                  <div>
                    <span className="text-[10px] text-muted block">Headcount:</span>
                    <strong className="text-charcoal font-bold text-sm">{headcount} Attendees</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">Meal Class:</span>
                    <strong className="text-charcoal font-bold truncate block">{mealPrices[mealTier].name}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">Target Time:</span>
                    <strong className="text-charcoal font-bold">{deliveryTimeSlot}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">Per Attendee:</span>
                    <strong className="text-saffron-dark font-bold text-sm tabular-nums">{formatMenuPrice(effectiveCostPerPerson)}</strong>
                  </div>
                </div>
              </div>

              {demoQuoteNotice && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-dm text-emerald-900 font-semibold">
                  Sandbox Preview: Quotation generated in memory for {displayName}. No live WhatsApp message was sent.
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={handleSendToWhatsApp}
                  className="w-full py-3.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-saffron" />
                  <span>{effectiveIsDemo ? 'Preview Sandbox Quotation' : 'Send Official Quotation on WhatsApp'}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleCopyQuote}
                    className="py-2.5 bg-white hover:bg-parchment-light border border-gold/40 text-charcoal rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
                  >
                    <Copy className="w-3.5 h-3.5 text-saffron" />
                    <span>{copied ? '✓ Copied to Clipboard!' : 'Copy Summary Text'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleApplyToForm}
                    className="py-2.5 bg-saffron/15 hover:bg-saffron hover:text-white border border-saffron/40 text-saffron-dark rounded-xl text-xs font-dm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                    <span>Auto-Fill Enquiry Form Below</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Stepper Navigation Buttons */}
          <div className="flex justify-between items-center pt-4 border-t border-gold/15">
            <button
              type="button"
              disabled={currentStep === 1}
              onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
              className="px-4 py-2 bg-parchment-light hover:bg-parchment border border-gold/30 rounded-xl text-xs font-dm font-semibold text-charcoal transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <span className="text-[11px] font-dm text-muted">
              Step {currentStep} of 4
            </span>

            {currentStep < 4 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(prev => Math.min(4, prev + 1))}
                className="px-5 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSendToWhatsApp}
                className="px-5 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Submit Quote</span>
                <Send className="w-3.5 h-3.5 text-saffron" />
              </button>
            )}
          </div>

        </div>

        {/* RIGHT COLUMN: LIVE REAL-TIME INVOICE & SAVINGS BREAKDOWN (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="bg-charcoal text-parchment p-6 sm:p-7 rounded-3xl border border-gold shadow-2xl relative overflow-hidden space-y-6">
            <div className="absolute top-0 right-0 w-36 h-36 bg-saffron/10 rounded-full blur-2xl pointer-events-none" />

            <div className="border-b border-white/10 pb-4">
              <div className="flex justify-between items-center">
                <span className="font-yatra text-gold text-xs uppercase tracking-widest">
                  Live Cost Itemization
                </span>
                <span className="px-2.5 py-0.5 bg-white/10 text-parchment-light text-[10px] font-dm font-bold rounded-full border border-white/15">
                  {headcount} Boxes
                </span>
              </div>
              <h4 className="font-cormorant font-bold text-2xl text-parchment mt-1">
                Estimated Investment
              </h4>
            </div>

            {/* Line Items */}
            <div className="space-y-3 text-xs font-dm text-parchment-light/85">
              <div className="flex justify-between">
                <div>
                  <div className="font-medium text-white">{mealPrices[mealTier].name}</div>
                  <div className="text-[10px] text-parchment-light/60">{formatMenuPrice(baseMealRate)} × {headcount} attendees</div>
                </div>
                <span className="font-mono font-bold text-white tabular-nums">{formatMenuPrice(baseMealRate * headcount)}</span>
              </div>

              {selectedAddons.length > 0 && (
                <div className="flex justify-between">
                  <div>
                    <div className="font-medium text-white">Beverages &amp; Add-ons ({selectedAddons.length})</div>
                    <div className="text-[10px] text-parchment-light/60">{formatMenuPrice(addonsTotalPerPerson)} × {headcount} attendees</div>
                  </div>
                  <span className="font-mono font-bold text-white tabular-nums">{formatMenuPrice(addonsTotalPerPerson * headcount)}</span>
                </div>
              )}

              {nameTagging && (
                <div className="flex justify-between">
                  <div className="text-parchment-light/80">Personalized Box Name Tagging</div>
                  <span className="font-mono tabular-nums">{formatMenuPrice(5 * headcount)}</span>
                </div>
              )}

              {discountInfo.percent > 0 && (
                <div className="flex justify-between text-emerald-400 font-bold bg-emerald-950/40 p-2 rounded-lg border border-emerald-500/30">
                  <div className="flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5" />
                    <span>{discountInfo.tierName} Volume Savings ({discountInfo.percent}%)</span>
                  </div>
                  <span className="font-mono tabular-nums">-{formatMenuPrice(discountAmount)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <div className="text-parchment-light/80">Thermal Hot-Box Dispatch</div>
                <span className="font-mono font-bold text-emerald-400 tabular-nums">
                  {deliveryFee === 0 ? 'FREE (25+ Boxes)' : formatMenuPrice(deliveryFee)}
                </span>
              </div>

              <div className="flex justify-between">
                <div className="text-parchment-light/80">Estimated Tax (5%)</div>
                <span className="font-mono tabular-nums">{formatMenuPrice(estimatedTaxGst)}</span>
              </div>
            </div>

            {/* Total Highlight */}
            <div className="border-t border-white/15 pt-4 space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="font-cormorant font-bold text-xl text-parchment">Net Estimated Total:</span>
                <span className="font-yatra text-2xl sm:text-3xl text-saffron tabular-nums">
                  {formatMenuPrice(estimatedGrandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-[11px] font-dm text-parchment-light/75">
                <span>Effective Cost per Attendee:</span>
                <span className="font-bold text-white font-mono tabular-nums">{formatMenuPrice(effectiveCostPerPerson)} / person</span>
              </div>
            </div>

            {/* Guaranteed Corporate Standard Badges */}
            <div className="border-t border-white/10 pt-4 space-y-2 text-[11px] font-dm text-parchment-light/70">
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-saffron shrink-0" />
                <span>30-Minute Early Warm Delivery Guarantee</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-saffron shrink-0" />
                <span>Eco-Friendly Bio-Cutlery Included</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-saffron shrink-0" />
                <span>Official Corporate Tax Invoicing</span>
              </div>
            </div>
          </div>

          {/* Quick Help Box */}
          {!effectiveIsDemo && (
            <div className="bg-white border border-gold/30 p-5 rounded-2xl shadow-xs space-y-2 text-center">
              <h5 className="font-cormorant font-bold text-lg text-charcoal">Need Custom Catering Menu or Tasting Session?</h5>
              <p className="font-dm text-xs text-muted">
                We arrange sample box deliveries for corporate admin teams before formal signing.
              </p>
              <a
                href={`https://wa.me/${cleanWhatsApp}?text=${encodeURIComponent(`Hello ${displayName}! I would like to request a corporate sample tasting box for our admin team.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-dm font-bold text-forest hover:text-forest-dark underline pt-1 cursor-pointer"
              >
                <span>Schedule an Admin Sample Box →</span>
              </a>
            </div>
          )}

        </div>

      </div>

    </div>
  );
};
