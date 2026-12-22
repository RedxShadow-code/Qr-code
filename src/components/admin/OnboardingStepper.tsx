import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  Clock, 
  Building2, 
  Utensils, 
  QrCode, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles, 
  X, 
  Phone, 
  MapPin, 
  MessageSquare, 
  Plus, 
  ArrowRight,
  HelpCircle,
  Eye,
  Sliders,
  Calendar,
  Save
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { AdminFeatureKey } from '../../types/adminRoles';

interface OnboardingStepperProps {
  onNavigateToTab?: (tab: AdminFeatureKey) => void;
}

export const OnboardingStepper: React.FC<OnboardingStepperProps> = ({ onNavigateToTab }) => {
  const { 
    activeTenant, 
    updateTenant, 
    websiteConfig, 
    updateWebsiteConfig, 
    contactPhone, 
    updateContactPhone, 
    whatsappNumber, 
    updateWhatsAppNumber,
    categories,
    addCategory,
    dishes
  } = useMenu();

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isDismissed, setIsDismissed] = useState<boolean>(false);
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Form states initialized from context
  const [storeName, setStoreName] = useState(activeTenant?.name || '');
  const [tagline, setTagline] = useState(activeTenant?.tagline || '');
  const [phone, setPhone] = useState(contactPhone || activeTenant?.phone || '');
  const [whatsapp, setWhatsapp] = useState(whatsappNumber || '+91 98765 43210');
  const [address, setAddress] = useState(websiteConfig?.restaurantAddress || 'Near ISKCON Temple, Raman Reti, Vrindavan, UP 281121');
  
  // Store Hours
  const [lunchHours, setLunchHours] = useState('11:30 AM – 3:30 PM');
  const [dinnerHours, setDinnerHours] = useState('7:00 PM – 11:00 PM');
  const [daysOpen, setDaysOpen] = useState('Daily (Mon – Sun)');
  const [orderCutoff, setOrderCutoff] = useState('10:30 PM');

  // Menu Category Quick Add
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🍲');

  // Table QR count
  const [tableCount, setTableCount] = useState<number>(activeTenant?.tableCount || 12);

  const steps = [
    { id: 1, title: 'Store Identity & Contact', icon: <Building2 className="w-4 h-4" /> },
    { id: 2, title: 'Operating Hours & Service', icon: <Clock className="w-4 h-4" /> },
    { id: 3, title: 'Menu Categories & Daily Specials', icon: <Utensils className="w-4 h-4" /> },
    { id: 4, title: 'Table QR Standees & Launch', icon: <QrCode className="w-4 h-4" /> },
  ];

  // Helper trigger save feedback
  const triggerFeedback = (msg: string) => {
    setSaveToast(msg);
    setTimeout(() => setSaveToast(null), 3000);
  };

  // Step 1 Save
  const handleSaveStep1 = () => {
    if (activeTenant) {
      updateTenant(activeTenant.id, {
        name: storeName,
        tagline: tagline,
        phone: phone
      });
    }
    updateContactPhone(phone);
    updateWhatsAppNumber(whatsapp);
    updateWebsiteConfig({ restaurantAddress: address });
    triggerFeedback('Store details & contact saved!');
    setCurrentStep(2);
  };

  // Step 2 Save
  const handleSaveStep2 = () => {
    const formattedHours = `Lunch: ${lunchHours} | Dinner: ${dinnerHours} • ${daysOpen}`;
    updateWebsiteConfig({ operatingHours: formattedHours });
    triggerFeedback('Operating timings updated!');
    setCurrentStep(3);
  };

  // Step 3 Save
  const handleAddCategoryQuick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    addCategory({
      name: newCatName.trim(),
      hindiName: '',
      description: 'Daily fresh culinary selections and regional specialties.',
      subcategories: ['Chef Specials', 'Daily Favorites']
    });
    setNewCatName('');
    triggerFeedback(`Category "${newCatName}" added!`);
  };

  // Step 4 Save
  const handleSaveStep4 = () => {
    if (activeTenant) {
      updateTenant(activeTenant.id, { tableCount });
    }
    triggerFeedback('Setup complete! Your restaurant is live.');
    if (onNavigateToTab) {
      onNavigateToTab('qr-codes');
    }
  };

  if (isDismissed) {
    return (
      <div className="bg-white/80 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-gold/30 shadow-2xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-saffron/10 rounded-lg text-saffron">
            <Sparkles className="w-4 h-4" />
          </div>
          <span className="text-xs font-dm font-bold text-charcoal">
            Restaurant Setup Wizard is minimized.
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsDismissed(false)}
          className="text-xs font-dm font-bold text-forest hover:text-forest-dark hover:underline cursor-pointer flex items-center gap-1"
        >
          <span>Re-open Setup Wizard</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white/95 backdrop-blur-md rounded-3xl border border-gold/40 shadow-sm overflow-hidden transition-all select-none">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-forest/10 via-parchment-light to-amber-500/10 p-5 sm:p-6 border-b border-gold/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 bg-saffron text-white text-[10px] font-dm font-bold uppercase rounded-md tracking-wider shadow-2xs">
              Quick Setup Wizard
            </span>
            <span className="text-xs font-dm font-bold text-forest-dark">
              Step {currentStep} of {steps.length} • {Math.round((currentStep / steps.length) * 100)}% Complete
            </span>
          </div>
          <h2 className="font-yatra text-xl sm:text-2xl text-forest-dark">
            New Restaurant Launch & Setup Stepper
          </h2>
          <p className="text-xs font-dm text-charcoal/70">
            Configure your store timings, contact details, daily menu categories, and generate acrylic-ready table QR codes.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="px-3 py-1.5 bg-white/80 border border-gold/30 hover:bg-white text-charcoal/70 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer"
          >
            {isCollapsed ? 'Expand Steps ▾' : 'Collapse Steps ▴'}
          </button>
          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="p-1.5 rounded-xl text-charcoal/40 hover:text-charcoal hover:bg-white transition-colors cursor-pointer"
            title="Dismiss Stepper"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Bar & Step Indicators */}
      <div className="p-4 sm:px-6 bg-parchment-light/40 border-b border-gold/20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {steps.map((step) => {
            const isCompleted = currentStep > step.id;
            const isCurrent = currentStep === step.id;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={`text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                  isCurrent
                    ? 'bg-white border-saffron shadow-xs ring-2 ring-saffron/20'
                    : isCompleted
                    ? 'bg-forest/5 border-forest/30 text-forest-dark'
                    : 'bg-white/60 border-gold/20 text-charcoal/60 hover:bg-white'
                }`}
              >
                <div className={`p-2 rounded-xl shrink-0 ${
                  isCurrent
                    ? 'bg-saffron text-white'
                    : isCompleted
                    ? 'bg-forest text-white'
                    : 'bg-charcoal/10 text-charcoal/50'
                }`}>
                  {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : step.icon}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-dm uppercase font-bold text-charcoal/40 block leading-tight">
                    Step 0{step.id}
                  </span>
                  <span className="text-xs font-dm font-bold text-forest-dark block truncate">
                    {step.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Step Content */}
      <AnimatePresence mode="wait">
        {!isCollapsed && (
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="p-5 sm:p-8 space-y-6"
          >
            {/* Feedback Toast */}
            {saveToast && (
              <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-dm font-bold flex items-center gap-2 animate-fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{saveToast}</span>
              </div>
            )}

            {/* STEP 1: STORE IDENTITY & CONTACT */}
            {currentStep === 1 && (
              <div className="space-y-5">
                <div className="border-b border-gold/20 pb-3">
                  <h3 className="font-yatra text-lg text-forest-dark">
                    Step 1: Restaurant Name, Tagline & Direct Contact
                  </h3>
                  <p className="text-xs font-dm text-charcoal/70">
                    These contact details appear at the top of your guest QR menu, footer, and WhatsApp order routing.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-dm text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Restaurant Brand Name</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Building2 className="w-4 h-4 text-saffron shrink-0" />
                      <input
                        type="text"
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="e.g. Royal Spice Bistro"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Tagline / Culinary Philosophy</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Sparkles className="w-4 h-4 text-saffron shrink-0" />
                      <input
                        type="text"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        placeholder="e.g. Pure Sattvic Vrindavan Heritage Cuisine"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Primary Phone (Reservations & Inquiries)</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Phone className="w-4 h-4 text-forest shrink-0" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. +91 98450 12345"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">WhatsApp Order Routing Number</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      <input
                        type="text"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="font-bold text-charcoal">Physical Dining Address</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <MapPin className="w-4 h-4 text-rose-600 shrink-0" />
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="e.g. Near ISKCON Temple, Raman Reti, Vrindavan, UP 281121"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-gold/20">
                  <button
                    type="button"
                    onClick={handleSaveStep1}
                    className="px-5 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <span>Save Contact & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: STORE OPERATING HOURS */}
            {currentStep === 2 && (
              <div className="space-y-5">
                <div className="border-b border-gold/20 pb-3">
                  <h3 className="font-yatra text-lg text-forest-dark">
                    Step 2: Store Operating Hours & Kitchen Service Slots
                  </h3>
                  <p className="text-xs font-dm text-charcoal/70">
                    Define lunch, dinner, and daily kitchen timings so guests know when dine-in and online ordering are active.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-dm text-xs">
                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Lunch Service Slot</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      <input
                        type="text"
                        value={lunchHours}
                        onChange={(e) => setLunchHours(e.target.value)}
                        placeholder="e.g. 11:30 AM – 3:30 PM"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Dinner Service Slot</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Clock className="w-4 h-4 text-indigo-600 shrink-0" />
                      <input
                        type="text"
                        value={dinnerHours}
                        onChange={(e) => setDinnerHours(e.target.value)}
                        placeholder="e.g. 7:00 PM – 11:00 PM"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Operating Days</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Calendar className="w-4 h-4 text-forest shrink-0" />
                      <input
                        type="text"
                        value={daysOpen}
                        onChange={(e) => setDaysOpen(e.target.value)}
                        placeholder="e.g. Daily (Monday – Sunday)"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-charcoal">Last Kitchen Order Cutoff</label>
                    <div className="flex items-center gap-2 bg-white border border-gold/30 rounded-xl px-3 py-2.5 focus-within:border-saffron">
                      <Clock className="w-4 h-4 text-rose-600 shrink-0" />
                      <input
                        type="text"
                        value={orderCutoff}
                        onChange={(e) => setOrderCutoff(e.target.value)}
                        placeholder="e.g. 10:30 PM"
                        className="w-full bg-transparent focus:outline-hidden text-xs text-charcoal"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gold/20">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="px-4 py-2 border border-gold/30 bg-white hover:bg-parchment-light rounded-xl font-dm text-xs font-bold text-charcoal flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveStep2}
                    className="px-5 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <span>Save Hours & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: DAILY MENU CATEGORIES */}
            {currentStep === 3 && (
              <div className="space-y-5">
                <div className="border-b border-gold/20 pb-3">
                  <h3 className="font-yatra text-lg text-forest-dark">
                    Step 3: Define Daily Menu Categories & Thali Offerings
                  </h3>
                  <p className="text-xs font-dm text-charcoal/70">
                    Categories organize your digital menu on mobile phones. You currently have <strong>{categories.length} categories</strong> and <strong>{dishes.length} active dishes</strong>.
                  </p>
                </div>

                {/* Existing Categories List */}
                <div className="space-y-2 font-dm">
                  <label className="text-xs font-bold text-charcoal">Active Menu Categories:</label>
                  <div className="flex flex-wrap gap-2">
                    {categories.map(cat => (
                      <div key={cat.id} className="px-3 py-1.5 bg-parchment border border-gold/30 rounded-xl text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5 shadow-2xs">
                        <span>🍲</span>
                        <span>{cat.name}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Add Category Form */}
                <form onSubmit={handleAddCategoryQuick} className="p-4 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-3 font-dm text-xs">
                  <div className="flex items-center gap-2 font-bold text-forest-dark">
                    <Plus className="w-4 h-4 text-saffron" />
                    <span>Add a New Category Quickly</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="Category Name (e.g. Royal Braj Thalis, Desi Ghee Sweets)"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        className="w-full bg-white border border-gold/40 rounded-xl px-3 py-2 text-xs text-charcoal focus:outline-hidden focus:border-saffron"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Icon (🍲, 🫓, 🍨)"
                        value={newCatIcon}
                        onChange={(e) => setNewCatIcon(e.target.value)}
                        className="w-16 bg-white border border-gold/40 rounded-xl px-2 py-2 text-center text-xs text-charcoal focus:outline-hidden"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-2xs cursor-pointer"
                      >
                        + Add Category
                      </button>
                    </div>
                  </div>
                </form>

                <div className="flex items-center justify-between pt-3 border-t border-gold/20">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="px-4 py-2 border border-gold/30 bg-white hover:bg-parchment-light rounded-xl font-dm text-xs font-bold text-charcoal flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="px-5 py-2.5 bg-saffron hover:bg-saffron-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <span>Categories Ready & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: TABLE QR STANDEES & LAUNCH */}
            {currentStep === 4 && (
              <div className="space-y-5">
                <div className="border-b border-gold/20 pb-3">
                  <h3 className="font-yatra text-lg text-forest-dark">
                    Step 4: Table QR Codes & Dining Standee Generation
                  </h3>
                  <p className="text-xs font-dm text-charcoal/70">
                    Set the number of tables in your dining hall to automatically generate high-resolution print standees for each table.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-dm text-xs">
                  <div className="p-4 bg-parchment-light/60 border border-gold/30 rounded-2xl space-y-3">
                    <label className="font-bold text-charcoal block">Total Dining Tables:</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={tableCount}
                        onChange={(e) => setTableCount(parseInt(e.target.value) || 1)}
                        className="w-24 bg-white border border-gold/40 rounded-xl px-3 py-2 text-center text-lg font-mono font-bold text-forest-dark focus:outline-hidden focus:border-saffron"
                      />
                      <span className="text-xs text-charcoal/70">
                        Will generate QR codes for <strong>Table 01 to Table {tableCount.toString().padStart(2, '0')}</strong>.
                      </span>
                    </div>
                  </div>

                  <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 font-bold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>Ready for Instant Launch!</span>
                    </div>
                    <p className="text-xs text-emerald-950/80 leading-relaxed">
                      Your store hours, menu hierarchy, and table standees are synchronized. You can print acrylic standees directly from the Table QR tab.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-gold/20">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="px-4 py-2 border border-gold/30 bg-white hover:bg-parchment-light rounded-xl font-dm text-xs font-bold text-charcoal flex items-center gap-1.5 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveStep4}
                    className="px-6 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-gold" />
                    <span>Complete Setup & Open QR Generator</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
