import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bell, 
  X, 
  CheckCircle2, 
  Sparkles, 
  Send, 
  Clock, 
  MapPin, 
  Check,
  GlassWater,
  UtensilsCrossed,
  Sparkle,
  Receipt,
  MessageSquare
} from 'lucide-react';
import { useMenu } from '../context/MenuContext';
import { useToast } from '../context/ToastContext';
import { ambientAudioEngine } from '../utils/ambientAudioEngine';

interface TableServiceCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  tableNumber?: string;
  isDemoMode?: boolean;
}

const SERVICE_PRESETS = [
  { id: 'water', label: 'Water Refill / Mineral Water', icon: GlassWater, desc: 'Fresh drinking water or copper vessel refill' },
  { id: 'cutlery', label: 'Extra Plates & Cutlery', icon: UtensilsCrossed, desc: 'Brass thali plates, spoons, or finger bowl' },
  { id: 'clean', label: 'Table Cleaning / Napkins', icon: Sparkle, desc: 'Wipe table or fresh linen napkins' },
  { id: 'bill', label: 'Request Dining Bill', icon: Receipt, desc: 'Bring physical folio / bill folder to table' },
  { id: 'captain', label: 'Call Floor Captain', icon: Bell, desc: 'Inquire about ingredients, recommendations, or custom prep' }
];

export const TableServiceCallModal: React.FC<TableServiceCallModalProps> = ({
  isOpen,
  onClose,
  tableNumber,
  isDemoMode = false
}) => {
  const { activeTableNumber, activeFloor, addDispatchOrder } = useMenu();
  const { success: toastSuccess, error: toastError } = useToast();

  const [selectedService, setSelectedService] = useState('water');
  const [customNote, setCustomNote] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const currentTable = tableNumber || activeTableNumber || '01';
  const currentFloor = activeFloor || 'Dining Hall';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const preset = SERVICE_PRESETS.find(p => p.id === selectedService);
    const serviceTitle = preset?.label || 'General Assistance';
    const fullSummary = `[TABLE SERVICE CALL] ${serviceTitle}${customNote.trim() ? ` — Note: "${customNote.trim()}"` : ''}`;

    try {
      if (!isDemoMode) {
        addDispatchOrder({
          customerName: `Table ${currentTable} (${currentFloor})`,
          phone: 'Dine-in Guest',
          orderType: 'dine-in',
          itemsSummary: fullSummary,
          totalAmount: 0,
          address: `Dining Section: ${currentFloor}, Table: ${currentTable}`,
          status: 'received'
        });
      }

      setIsSubmitted(true);
      ambientAudioEngine.playWaiterCallChime();
      toastSuccess(
        isDemoMode
          ? `Sandbox Preview: Simulated "${serviceTitle}" alert for Table ${currentTable}`
          : `Service call dispatched to Floor Captain for Table ${currentTable}!`
      );
      
      setTimeout(() => {
        setIsSubmitted(false);
        onClose();
      }, 2200);
    } catch (err) {
      console.error(err);
      toastError('Failed to send service alert. Please signal floor staff.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-3xl border border-gold/40 shadow-2xl max-w-md w-full overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gold/20 bg-parchment-light/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-saffron/10 border border-saffron/20 flex items-center justify-center text-saffron">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-yatra text-forest-dark">
                Call Floor Staff / Assistance
              </h2>
              <div className="flex items-center gap-2 text-xs font-dm text-muted">
                <span className="font-bold text-saffron">Table {currentTable}</span>
                <span>•</span>
                <span>{currentFloor}</span>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-charcoal/50 hover:text-charcoal hover:bg-black/5 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {isSubmitted ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center border border-emerald-200">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-yatra text-forest-dark">
              {isDemoMode ? 'Sandbox Alert Simulated!' : 'Floor Captain Notified!'}
            </h3>
            <p className="text-xs font-dm text-muted max-w-xs mx-auto">
              {isDemoMode
                ? `Demo preview for Table ${currentTable} — no live restaurant order was dispatched.`
                : <>Our service captain has received your request for <strong>Table {currentTable}</strong> and will be at your table in moments.</>}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <p className="text-xs font-dm text-charcoal/70">
              Select what you need at your table. Our dispatch crew and floor attendants receive your alert instantly:
            </p>

            {/* Service Options */}
            <div className="space-y-2">
              {SERVICE_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const isSelected = selectedService === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setSelectedService(preset.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-saffron bg-saffron/5 shadow-2xs'
                        : 'border-gold/20 hover:border-gold/40 hover:bg-parchment-light/30'
                    }`}
                  >
                    <div className={`p-2 rounded-xl border ${
                      isSelected 
                        ? 'bg-saffron text-white border-saffron' 
                        : 'bg-parchment-dark/30 text-charcoal/70 border-gold/20'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-grow">
                      <div className="text-xs font-dm font-bold text-forest-dark">
                        {preset.label}
                      </div>
                      <div className="text-[11px] font-dm text-muted">
                        {preset.desc}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-saffron shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Custom note */}
            <div className="space-y-1.5">
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                Special Note or Dietary Question (Optional)
              </label>
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="e.g., Please bring warm water without ice"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gold/30 bg-parchment-light/20 text-xs font-dm focus:outline-none focus:border-saffron"
                maxLength={100}
              />
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-dm font-bold text-charcoal/60 hover:text-charcoal cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Notify Floor Staff</span>
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};
