import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Truck, 
  ChefHat, 
  CheckCircle2, 
  Clock, 
  X, 
  Layers, 
  ChevronDown, 
  Check, 
  AlertCircle,
  IndianRupee,
  RefreshCw
} from 'lucide-react';
import { DispatchOrder } from '../../context/MenuContext';

export interface BulkActionsProps {
  /**
   * Number of currently selected orders
   */
  selectedCount: number;
  /**
   * Total number of orders selectable in current view
   */
  totalSelectableCount: number;
  /**
   * Sum of total amounts of selected orders
   */
  selectedTotalAmount?: number;
  /**
   * Currency symbol (default '₹')
   */
  currencySymbol?: string;
  /**
   * Callback to mark all selected orders as dispatched
   */
  onMarkAsDispatched: () => void;
  /**
   * Callback to perform bulk status update with chosen status
   */
  onBulkStatusUpdate: (status: DispatchOrder['status']) => void;
  /**
   * Callback to clear selection
   */
  onClearSelection: () => void;
  /**
   * Loading / updating indicator state
   */
  isUpdating?: boolean;
}

export const BulkActions: React.FC<BulkActionsProps> = ({
  selectedCount,
  totalSelectableCount,
  selectedTotalAmount = 0,
  currencySymbol = '₹',
  onMarkAsDispatched,
  onBulkStatusUpdate,
  onClearSelection,
  isUpdating = false
}) => {
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);

  if (selectedCount === 0) {
    return null;
  }

  const statusOptions: Array<{
    status: DispatchOrder['status'];
    label: string;
    description: string;
    icon: React.ReactNode;
    color: string;
  }> = [
    {
      status: 'dispatched',
      label: 'Dispatched (Runner in transit)',
      description: 'Handed off to floor runner or delivery driver',
      icon: <Truck className="w-4 h-4 text-purple-400" />,
      color: 'hover:bg-purple-950/40 text-purple-300'
    },
    {
      status: 'preparing',
      label: 'Preparing (Kitchen cooking)',
      description: 'Fire in kitchen, actively being cooked',
      icon: <ChefHat className="w-4 h-4 text-amber-400" />,
      color: 'hover:bg-amber-950/40 text-amber-300'
    },
    {
      status: 'delivered',
      label: 'Delivered / Completed',
      description: 'Served to table or handed to customer',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
      color: 'hover:bg-emerald-950/40 text-emerald-300'
    },
    {
      status: 'received',
      label: 'Reset to Received',
      description: 'Initial order placement in queue',
      icon: <Clock className="w-4 h-4 text-slate-400" />,
      color: 'hover:bg-slate-800 text-slate-300'
    }
  ];

  return (
    <AnimatePresence>
      <motion.aside
        key="floating-bulk-actions-footer"
        role="region"
        aria-label="Bulk Order Actions"
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 50, scale: 0.95 }}
        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
        className="fixed bottom-6 inset-x-0 mx-auto z-40 max-w-2xl px-4 pointer-events-none"
      >
        <div className="pointer-events-auto bg-stone-900/95 text-stone-100 rounded-2xl p-3 sm:p-4 shadow-2xl border-2 border-gold/70 backdrop-blur-md ring-4 ring-black/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          {/* Left: Count & Batch Value Summary */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-forest border border-forest-light text-gold flex items-center justify-center shrink-0 shadow-xs">
              <Layers className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-gold/20 text-gold border border-gold/40">
                  {selectedCount} Selected
                </span>
                <span className="text-stone-400 text-xs font-dm truncate">
                  of {totalSelectableCount} in view
                </span>
              </div>
              {selectedTotalAmount > 0 && (
                <div className="text-xs font-dm text-stone-300 mt-0.5 flex items-center gap-1">
                  <span>Batch total:</span>
                  <span className="font-yatra text-gold font-bold">
                    {currencySymbol}{selectedTotalAmount.toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Primary Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap justify-end relative">
            {/* 1. Mark as Dispatched Primary Button */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={onMarkAsDispatched}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white font-dm font-bold text-xs flex items-center gap-1.5 shadow-md hover:shadow-purple-500/25 transition-all cursor-pointer disabled:opacity-50"
              title="Instantly mark all selected orders as dispatched to runner"
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Mark as Dispatched</span>
            </button>

            {/* 2. Bulk Status Update Dropdown Button */}
            <div className="relative">
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => setIsStatusMenuOpen(!isStatusMenuOpen)}
                className="px-3 py-2 rounded-xl bg-forest hover:bg-forest-dark text-stone-100 border border-gold/40 font-dm font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                title="Change status of selected orders to preparing, delivered, etc."
              >
                <span>Bulk Status Update</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isStatusMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Status Picker Menu Popover */}
              <AnimatePresence>
                {isStatusMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -10 }}
                    animate={{ opacity: 1, scale: 1, y: -8 }}
                    exit={{ opacity: 0, scale: 0.95, y: -10 }}
                    transition={{ duration: 0.15 }}
                    className="absolute bottom-full right-0 mb-2 w-64 bg-stone-900 border border-gold/50 rounded-2xl p-2 shadow-2xl z-50 text-xs font-dm space-y-1"
                  >
                    <div className="px-2.5 py-1.5 border-b border-stone-800 text-[11px] font-mono uppercase tracking-wider text-gold font-bold">
                      Select Target Status
                    </div>

                    {statusOptions.map(option => (
                      <button
                        key={option.status}
                        type="button"
                        onClick={() => {
                          onBulkStatusUpdate(option.status);
                          setIsStatusMenuOpen(false);
                        }}
                        className={`w-full p-2 rounded-xl text-left flex items-start gap-2.5 transition-colors cursor-pointer ${option.color}`}
                      >
                        <div className="mt-0.5 shrink-0">{option.icon}</div>
                        <div>
                          <div className="font-bold text-stone-100">{option.label}</div>
                          <div className="text-[10px] text-stone-400 leading-tight mt-0.5">
                            {option.description}
                          </div>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Clear Selection X Button */}
            <button
              type="button"
              disabled={isUpdating}
              onClick={onClearSelection}
              className="p-2 rounded-xl text-stone-400 hover:text-rose-400 hover:bg-stone-800 transition-colors cursor-pointer disabled:opacity-50"
              title="Clear selection"
              aria-label="Clear selection"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
};
