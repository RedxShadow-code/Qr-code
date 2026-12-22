import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Printer, 
  X, 
  Utensils, 
  Check, 
  Sparkles, 
  Calendar, 
  Clock, 
  FileText, 
  QrCode, 
  Building2,
  Sliders,
  Flame,
  Award,
  Leaf
} from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { useToast } from '../context/ToastContext';
import { Dish } from '../data/menuData';

interface ThaliPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSelectedThaliId?: string;
}

export const ThaliPrintModal: React.FC<ThaliPrintModalProps> = ({
  isOpen,
  onClose,
  initialSelectedThaliId
}) => {
  const { dishes, activeTenant, formatPrice, currencySymbol } = useMenu();
  const { warning: toastWarning } = useToast();

  // Extract all Thali items from catalog
  const allThalis = useMemo(() => {
    return dishes.filter(dish => {
      const isThaliCategory = Array.isArray(dish.category)
        ? dish.category.includes('thalis') || dish.category.includes('royal-thalis')
        : dish.category === 'thalis' || dish.category === 'royal-thalis';
      const isThaliName = dish.name.toLowerCase().includes('thali') || 
                          dish.subcategory?.toLowerCase().includes('thali') ||
                          (dish.description && dish.description.toLowerCase().includes('thali'));
      return isThaliCategory || isThaliName;
    });
  }, [dishes]);

  // Selected Thalis for printing
  const [selectedThaliIds, setSelectedThaliIds] = useState<string[]>(() => {
    if (initialSelectedThaliId) return [initialSelectedThaliId];
    return allThalis.map(t => t.id);
  });

  // Print Document Configuration State
  const [menuTitle, setMenuTitle] = useState('Today\'s Royal Thali Daily Menu');
  const [menuSubtitle, setMenuSubtitle] = useState('Freshly Prepared • Authentic Heritage Recipes • Pure Desi Ghee');
  const [mealShift, setMealShift] = useState<'Lunch & Dinner' | 'Lunch Specials' | 'Dinner Royal Feast' | 'All Day'>('Lunch & Dinner');
  const [menuDate, setMenuDate] = useState(() => {
    const today = new Date();
    return today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  });
  const [chefSpecialNote, setChefSpecialNote] = useState(
    'Chef\'s Note: All thalis are served fresh with hot phulkas/naan directly from the tandoor. Unlimited refills on dal, subzi, and steamed rice.'
  );
  const [showPrices, setShowPrices] = useState(true);
  const [showQrCode, setShowQrCode] = useState(true);
  const [showInclusions, setShowInclusions] = useState(true);
  const [showDietaryBadges, setShowDietaryBadges] = useState(true);
  const [paperFormat, setPaperFormat] = useState<'a4-portrait' | 'a4-two-column' | 'table-tent'>('a4-portrait');

  // Toggle single thali selection
  const handleToggleThali = (id: string) => {
    setSelectedThaliIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  // Select all or clear
  const handleSelectAll = () => setSelectedThaliIds(allThalis.map(t => t.id));
  const handleDeselectAll = () => setSelectedThaliIds([]);

  // Active thalis to render in print sheet
  const printableThalis = useMemo(() => {
    return allThalis.filter(t => selectedThaliIds.includes(t.id));
  }, [allThalis, selectedThaliIds]);

  // Check if printing is permitted by Super Admin entitlement flag in Firestore
  const isPrintEnabled = activeTenant?.featureEntitlements?.printDailyThaliSheet === true;

  // Trigger Print (checks Firestore entitlement flag first)
  const handlePrint = () => {
    if (!isPrintEnabled) {
      toastWarning('Physical Daily Thali Menu Printing is currently disabled by the Super Admin in platform settings.', 'Printing Disabled');
      return;
    }
    window.print();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto print:p-0 print:bg-white print:static">
        
        {/* Modal Container */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          className="bg-white rounded-3xl border border-gold/40 shadow-2xl w-full max-w-5xl my-auto overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:h-auto print:border-none print:shadow-none print:rounded-none print:w-full"
        >
          
          {/* Non-printable Header & Controls */}
          <div className="p-4 sm:p-6 bg-slate-900 text-white border-b border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 bg-amber-500/20 border border-amber-500/40 text-amber-300 rounded-full text-xs font-dm font-bold">
                <Printer className="w-3.5 h-3.5" />
                <span>PHYSICAL DAILY MENU GENERATOR</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-yatra text-white flex items-center gap-2">
                <span>Print-Friendly Thali Menu Document</span>
              </h2>
              <p className="text-xs text-slate-300 font-dm">
                Generate formatted physical paper menus for dining tables, kitchen pass, or daily display boards.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                disabled={!isPrintEnabled}
                className={`px-5 py-2.5 rounded-xl text-xs font-dm font-bold flex items-center gap-2 shadow-lg transition-all ${
                  isPrintEnabled
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white cursor-pointer hover:scale-105 active:scale-95'
                    : 'bg-slate-700 text-slate-400 cursor-not-allowed opacity-60'
                }`}
                title={isPrintEnabled ? 'Print Thali Menu' : 'Disabled by Super Admin flag'}
              >
                <Printer className="w-4 h-4" />
                <span>{isPrintEnabled ? 'Print Document' : 'Printing Disabled'}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {!isPrintEnabled && (
            <div className="p-3 bg-amber-500/10 border-b border-amber-500/30 text-amber-900 text-xs font-dm px-6 flex items-center gap-2 print:hidden">
              <span className="font-bold">Notice:</span> Physical Thali printing is set to <strong>OFF</strong> for this restaurant in Super Admin settings. Contact the platform administrator to activate this entitlement.
            </div>
          )}

          {/* Main Body: Configuration Sidebar (left) + Live Print Document Preview (right) */}
          <div className="flex-1 overflow-y-auto flex flex-col lg:flex-row print:overflow-visible print:block">
            
            {/* Left Configuration Panel (Hidden in print) */}
            <div className="w-full lg:w-80 bg-slate-50 border-r border-gold/20 p-5 space-y-5 print:hidden overflow-y-auto">
              <div>
                <h3 className="font-yatra text-base text-forest-dark flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-saffron" />
                  <span>Document Settings</span>
                </h3>
                <p className="text-[11px] text-charcoal/60 font-dm mt-0.5">Customize daily sheet headers & contents</p>
              </div>

              {/* Header Title & Date */}
              <div className="space-y-3 font-dm text-xs">
                <div>
                  <label className="block font-bold text-charcoal mb-1">Document Heading</label>
                  <input
                    type="text"
                    value={menuTitle}
                    onChange={e => setMenuTitle(e.target.value)}
                    className="w-full p-2.5 bg-white border border-gold/30 rounded-xl text-xs text-charcoal focus:outline-hidden focus:border-forest"
                  />
                </div>

                <div>
                  <label className="block font-bold text-charcoal mb-1">Subtitle / Tagline</label>
                  <input
                    type="text"
                    value={menuSubtitle}
                    onChange={e => setMenuSubtitle(e.target.value)}
                    className="w-full p-2.5 bg-white border border-gold/30 rounded-xl text-xs text-charcoal focus:outline-hidden focus:border-forest"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-charcoal mb-1">Date</label>
                    <input
                      type="text"
                      value={menuDate}
                      onChange={e => setMenuDate(e.target.value)}
                      className="w-full p-2 bg-white border border-gold/30 rounded-xl text-xs text-charcoal focus:outline-hidden focus:border-forest"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-charcoal mb-1">Meal Service</label>
                    <select
                      value={mealShift}
                      onChange={e => setMealShift(e.target.value as any)}
                      className="w-full p-2 bg-white border border-gold/30 rounded-xl text-xs text-charcoal focus:outline-hidden focus:border-forest"
                    >
                      <option value="Lunch & Dinner">Lunch & Dinner</option>
                      <option value="Lunch Specials">Lunch Specials</option>
                      <option value="Dinner Royal Feast">Dinner Feast</option>
                      <option value="All Day">All Day Service</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-charcoal mb-1">Chef / Daily Notice</label>
                  <textarea
                    rows={3}
                    value={chefSpecialNote}
                    onChange={e => setChefSpecialNote(e.target.value)}
                    className="w-full p-2.5 bg-white border border-gold/30 rounded-xl text-xs text-charcoal focus:outline-hidden focus:border-forest"
                  />
                </div>
              </div>

              {/* Layout & Format Switches */}
              <div className="space-y-2.5 pt-3 border-t border-gold/20 font-dm text-xs">
                <label className="block font-bold text-charcoal">Paper Layout Style</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaperFormat('a4-portrait')}
                    className={`p-2 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                      paperFormat === 'a4-portrait' 
                        ? 'bg-forest text-white border-forest shadow-xs' 
                        : 'bg-white text-charcoal border-gold/30 hover:bg-parchment-light'
                    }`}
                  >
                    Classic Single Col
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperFormat('a4-two-column')}
                    className={`p-2 rounded-xl border text-left font-bold transition-all cursor-pointer ${
                      paperFormat === 'a4-two-column' 
                        ? 'bg-forest text-white border-forest shadow-xs' 
                        : 'bg-white text-charcoal border-gold/30 hover:bg-parchment-light'
                    }`}
                  >
                    2-Column Grid
                  </button>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-3 border-t border-gold/20 font-dm text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPrices}
                    onChange={e => setShowPrices(e.target.checked)}
                    className="rounded text-forest focus:ring-forest"
                  />
                  <span className="font-medium text-charcoal">Include Pricing (₹)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showInclusions}
                    onChange={e => setShowInclusions(e.target.checked)}
                    className="rounded text-forest focus:ring-forest"
                  />
                  <span className="font-medium text-charcoal">Include Itemized Components</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showDietaryBadges}
                    onChange={e => setShowDietaryBadges(e.target.checked)}
                    className="rounded text-forest focus:ring-forest"
                  />
                  <span className="font-medium text-charcoal">Show Dietary & Spice Badges</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showQrCode}
                    onChange={e => setShowQrCode(e.target.checked)}
                    className="rounded text-forest focus:ring-forest"
                  />
                  <span className="font-medium text-charcoal">Include Digital Menu QR Code</span>
                </label>
              </div>

              {/* Thali Inclusions Checklist */}
              <div className="space-y-2.5 pt-3 border-t border-gold/20">
                <div className="flex items-center justify-between">
                  <span className="font-dm font-bold text-xs text-charcoal">Select Thalis ({selectedThaliIds.length}/{allThalis.length})</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="text-[10px] font-dm font-bold text-forest hover:underline cursor-pointer"
                    >
                      All
                    </button>
                    <span className="text-[10px] text-charcoal/30">•</span>
                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      className="text-[10px] font-dm font-bold text-rose-600 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {allThalis.map(thali => (
                    <label 
                      key={thali.id}
                      className={`flex items-start gap-2 p-2 rounded-lg border text-xs font-dm cursor-pointer transition-colors ${
                        selectedThaliIds.includes(thali.id)
                          ? 'bg-white border-forest/40 text-forest-dark font-semibold'
                          : 'bg-transparent border-transparent text-charcoal/60 hover:bg-white'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedThaliIds.includes(thali.id)}
                        onChange={() => handleToggleThali(thali.id)}
                        className="mt-0.5 rounded text-forest focus:ring-forest"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="truncate">{thali.name}</div>
                        <div className="text-[10px] text-charcoal/50 font-mono">₹{thali.price}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Printable Document View */}
            <div className="flex-1 bg-neutral-200/60 p-4 sm:p-8 overflow-y-auto flex justify-center print:p-0 print:bg-white print:overflow-visible">
              
              {/* The Actual Printable Physical Sheet */}
              <div 
                id="thali-printable-sheet"
                className="bg-white text-black p-8 sm:p-12 rounded-xl shadow-xl border border-neutral-300 max-w-3xl w-full space-y-6 print:shadow-none print:border-none print:p-0 print:max-w-none print:rounded-none print:w-full"
                style={{ fontFamily: 'Georgia, serif' }}
              >
                
                {/* Header: Ornamental Crest & Restaurant Info */}
                <div className="text-center space-y-2 border-b-2 border-double border-neutral-800 pb-5">
                  <div className="flex items-center justify-center gap-2 text-neutral-800">
                    <span className="text-lg">✤</span>
                    <span className="text-xs uppercase tracking-widest font-sans font-bold">Traditional Vedic Dining</span>
                    <span className="text-lg">✤</span>
                  </div>

                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900" style={{ fontFamily: 'serif' }}>
                    {activeTenant.name}
                  </h1>
                  
                  <p className="text-xs italic text-neutral-600 font-sans max-w-lg mx-auto">
                    {activeTenant.tagline || 'Authentic Regional Flavors & Royal Thali Experience'}
                  </p>

                  <div className="pt-2 flex items-center justify-center gap-4 text-xs font-sans text-neutral-700">
                    <span className="font-bold uppercase tracking-wider">{menuTitle}</span>
                    <span>•</span>
                    <span>{mealShift}</span>
                    <span>•</span>
                    <span>{menuDate}</span>
                  </div>
                </div>

                {/* Subtitle / Promise banner */}
                <div className="bg-neutral-50 border-y border-neutral-300 py-1.5 px-4 text-center">
                  <p className="text-[11px] font-sans italic text-neutral-700">
                    "{menuSubtitle}"
                  </p>
                </div>

                {/* Empty State */}
                {printableThalis.length === 0 && (
                  <div className="py-12 text-center text-neutral-500 font-sans">
                    <p className="font-bold">No Thali options selected for this print sheet.</p>
                    <p className="text-xs mt-1">Select one or more Thalis from the left configuration menu.</p>
                  </div>
                )}

                {/* Thali Menu Items Grid */}
                <div className={
                  paperFormat === 'a4-two-column'
                    ? 'grid grid-cols-1 md:grid-cols-2 gap-6 print:grid-cols-2'
                    : 'space-y-6'
                }>
                  {printableThalis.map((thali, index) => (
                    <div 
                      key={thali.id}
                      className="border-b border-dashed border-neutral-300 pb-5 last:border-b-0 space-y-2.5 break-inside-avoid"
                    >
                      {/* Thali Title & Price */}
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="space-y-0.5">
                          <h3 className="text-lg sm:text-xl font-bold text-neutral-900 flex items-center gap-2">
                            <span>{thali.name}</span>
                          </h3>
                          {thali.description && (
                            <p className="text-xs italic text-neutral-700 leading-snug">
                              {thali.description}
                            </p>
                          )}
                        </div>

                        {showPrices && (
                          <div className="text-right shrink-0">
                            <span className="text-lg font-bold font-sans text-neutral-900">
                              ₹{thali.price}
                            </span>
                            <span className="block text-[9px] uppercase font-sans text-neutral-500">per person</span>
                          </div>
                        )}
                      </div>

                      {/* Dietary Badges */}
                      {showDietaryBadges && (
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-sans text-neutral-600">
                          <span className="px-2 py-0.5 border border-neutral-400 rounded-sm font-bold uppercase tracking-wider">
                            Pure Veg
                          </span>
                          {thali.tags?.includes('sattvic') && (
                            <span className="px-2 py-0.5 border border-neutral-400 rounded-sm font-bold uppercase tracking-wider">
                              Sattvic / No Onion-Garlic
                            </span>
                          )}
                          {thali.spiceLevel && (
                            <span className="text-neutral-700 italic">
                              Spice: {thali.spiceLevel}
                            </span>
                          )}
                          {thali.region && (
                            <span className="text-neutral-500">
                              Origin: {thali.region}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Inclusions breakdown */}
                      {showInclusions && thali.components && thali.components.length > 0 && (
                        <div className="bg-neutral-50/80 p-3 rounded-md border border-neutral-200 space-y-1">
                          <div className="text-[10px] font-sans uppercase tracking-wider font-bold text-neutral-700">
                            Thali Inclusions & Accompaniments:
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-sans text-neutral-800">
                            {thali.components.map((comp, cIdx) => (
                              <span key={cIdx} className="inline-flex items-center gap-1">
                                <span className="text-[10px] text-neutral-500">•</span>
                                <span className="font-semibold">{comp.name}</span>
                                {comp.quantity && (
                                  <span className="text-neutral-500 text-[10px]">({comp.quantity})</span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Chef's Special Note & Service Rules */}
                {chefSpecialNote && (
                  <div className="border border-neutral-400 p-3.5 rounded-lg bg-neutral-50 text-center font-sans space-y-1">
                    <p className="text-xs text-neutral-800 leading-relaxed font-medium">
                      {chefSpecialNote}
                    </p>
                  </div>
                )}

                {/* Footer: Digital QR Code + Contact & Table Note */}
                <div className="border-t-2 border-double border-neutral-800 pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-sans text-neutral-700">
                  <div className="space-y-0.5 text-center sm:text-left">
                    <p className="font-bold text-neutral-900">{activeTenant.name}</p>
                    <p className="text-[11px] text-neutral-600">{(activeTenant as any).address || 'Temple Ring Road, Mathura Vrindavan'}</p>
                    <p className="text-[11px] text-neutral-600">Table Reservations & Inquiries: {activeTenant.phone || '+91 98765 43210'}</p>
                  </div>

                  {showQrCode && (
                    <div className="flex items-center gap-3 border border-neutral-300 p-2 rounded-lg bg-neutral-50 shrink-0">
                      <div className="w-12 h-12 bg-neutral-900 text-white flex items-center justify-center rounded p-1">
                        <QrCode className="w-10 h-10 text-white" />
                      </div>
                      <div className="text-[10px] leading-tight text-neutral-800 space-y-0.5">
                        <p className="font-bold">Scan for Live Digital Menu</p>
                        <p className="text-neutral-500">Real-time availability & custom add-ons</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Signature Line */}
                <div className="text-center pt-2 text-[9px] font-sans text-neutral-500 tracking-widest uppercase">
                  Served with Devotion & Pure Vedic Hospitality
                </div>
              </div>

            </div>

          </div>

        </motion.div>
      </div>
    </AnimatePresence>
  );
};
