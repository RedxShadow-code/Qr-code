import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Smartphone, 
  Palette, 
  QrCode, 
  BookOpen, 
  Layers, 
  Bell, 
  HelpCircle, 
  MapPin, 
  ShieldCheck, 
  X, 
  ArrowRight,
  Sparkles,
  Music,
  Compass,
  Calendar,
  Briefcase,
  Receipt
} from 'lucide-react';

interface SubNavBarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenThemeModal?: () => void;
  onOpenBranchLocator?: () => void;
}

export const SubNavBar: React.FC<SubNavBarProps> = ({
  isOpen,
  onClose,
  onOpenThemeModal,
  onOpenBranchLocator
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="sub-navigation-bar"
          initial={{ opacity: 0, height: 0, y: -8 }}
          animate={{ opacity: 1, height: 'auto', y: 0 }}
          exit={{ opacity: 0, height: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="border-b border-stone-200/90 bg-[#FAF9F6]/98 backdrop-blur-xl shadow-lg relative z-40 overflow-hidden"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
            {/* Top Bar with Category Title & Close Button */}
            <div className="flex items-center justify-between border-b border-stone-200/60 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-saffron animate-pulse" />
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-stone-500">
                  Platform Directory & Sub-Navigation
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200/60 transition-colors cursor-pointer"
                aria-label="Close Sub-Navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 4 Clean Columns of High-Quality Animated Navigation Modules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-dm">
              
              {/* Column 1: Diner Experience */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold px-2 py-1">
                  Guest Dining
                </div>

                <Link
                  to="/menu"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Smartphone className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Live Digital Menu
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Interactive guest ordering with 86 stock sync
                    </div>
                  </div>
                </Link>

                <Link
                  to="/reserve"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: -6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Calendar className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Table Reservations
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Advance dining bookings & guest seating
                    </div>
                  </div>
                </Link>

                <Link
                  to="/office-box"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Briefcase className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Office Meal Boxes
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Corporate lunch deliveries & subscriptions
                    </div>
                  </div>
                </Link>

                <Link
                  to="/orders"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: -6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Receipt className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors flex items-center gap-1.5">
                      <span>Past Orders & Receipts</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-200 text-amber-900">Firestore</span>
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Item details, total prices & timestamps
                    </div>
                  </div>
                </Link>
              </div>

              {/* Column 2: Design & Aesthetics */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold px-2 py-1">
                  Design & Aesthetics
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    if (onOpenThemeModal) onOpenThemeModal();
                  }}
                  className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group cursor-pointer"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 12 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Palette className="w-4 h-4 text-amber-700" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Color Theme Studio
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Sattvic Gold, Emerald Forest, Minimalist Slate
                    </div>
                  </div>
                </button>

                <a
                  href="#how-it-works"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: -8 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Sparkles className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      3-Step Launch Architecture
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Upload menu, generate QR, receive orders
                    </div>
                  </div>
                </a>

                {onOpenBranchLocator && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenBranchLocator();
                    }}
                    className="w-full text-left flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group cursor-pointer"
                  >
                    <motion.div
                      whileHover={{ scale: 1.15, rotate: 6 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      className="w-8 h-8 rounded-lg bg-rose-100 text-rose-800 flex items-center justify-center shrink-0 shadow-2xs"
                    >
                      <MapPin className="w-4 h-4" strokeWidth={2} />
                    </motion.div>
                    <div>
                      <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                        Kitchen Locations & Maps
                      </div>
                      <div className="text-[11px] text-stone-500 font-normal">
                        Google Maps routing & kitchen directions
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Column 3: Features & Simulator */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold px-2 py-1">
                  Features & Tools
                </div>

                <a
                  href="#demo"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 8 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Bell className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Table Bell Simulator
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Water refills, cutlery calls & live alerts
                    </div>
                  </div>
                </a>

                <a
                  href="#comparison"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: -6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Layers className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Tier Comparison Matrix
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Starter, Pro & Multi-location enterprise
                    </div>
                  </div>
                </a>

                <Link
                  to="/feature-list"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <Compass className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Full Feature Matrix
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      P0 launch specs & zero-maintenance SLA
                    </div>
                  </div>
                </Link>
              </div>

              {/* Column 4: Documentation & Sign In */}
              <div className="space-y-1">
                <div className="text-[10px] font-mono uppercase tracking-wider text-stone-400 font-bold px-2 py-1">
                  Manual & Access
                </div>

                <Link
                  to="/manual"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <BookOpen className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Operator User Manual
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Step-by-step guides & musical diagrams
                    </div>
                  </div>
                </Link>

                <a
                  href="#faq"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white hover:shadow-2xs border border-transparent hover:border-stone-200/80 transition-all group"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: -6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <HelpCircle className="w-4 h-4" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 group-hover:text-forest-dark transition-colors">
                      Owner FAQ (12 Questions)
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Offline sync, QR printing & hardware
                    </div>
                  </div>
                </a>

                <Link
                  to="/admin"
                  onClick={onClose}
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-stone-100/90 border border-stone-200 transition-all group bg-stone-50/80"
                >
                  <motion.div
                    whileHover={{ scale: 1.15, rotate: 6 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                    className="w-8 h-8 rounded-lg bg-stone-900 text-white flex items-center justify-center shrink-0 shadow-2xs"
                  >
                    <ShieldCheck className="w-4 h-4 text-gold-light" strokeWidth={2} />
                  </motion.div>
                  <div>
                    <div className="font-bold text-stone-900 transition-colors">
                      Partner Sign In
                    </div>
                    <div className="text-[11px] text-stone-500 font-normal">
                      Restaurant owner & manager control
                    </div>
                  </div>
                </Link>
              </div>

            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
