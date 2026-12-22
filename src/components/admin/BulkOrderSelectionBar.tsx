import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckSquare, 
  Square, 
  Truck, 
  ChefHat, 
  CheckCircle2, 
  Clock, 
  Trash2, 
  X, 
  Layers,
  Send,
  IndianRupee,
  AlertCircle
} from 'lucide-react';
import { DispatchOrder } from '../../context/MenuContext';

export interface BulkOrderSelectionBarProps {
  selectedCount: number;
  totalSelectableCount: number;
  selectedTotalAmount: number;
  currencySymbol?: string;
  isAllSelected: boolean;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onBatchUpdateStatus: (status: DispatchOrder['status']) => void;
  onBatchDelete?: () => void;
  isUpdating?: boolean;
}

export const BulkOrderSelectionBar: React.FC<BulkOrderSelectionBarProps> = ({
  selectedCount,
  totalSelectableCount,
  selectedTotalAmount,
  currencySymbol = '₹',
  isAllSelected,
  onToggleSelectAll,
  onClearSelection,
  onBatchUpdateStatus,
  onBatchDelete,
  isUpdating = false
}) => {
  return (
    <div className="space-y-3">
      {/* Quick Select All Header Toggle Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-parchment-light/80 border border-gold/30 rounded-2xl px-4 py-2.5 text-xs font-dm">
        <button
          type="button"
          onClick={onToggleSelectAll}
          disabled={totalSelectableCount === 0 || isUpdating}
          className="flex items-center gap-2 font-bold text-charcoal hover:text-forest transition-colors cursor-pointer disabled:opacity-50"
        >
          {isAllSelected && selectedCount > 0 ? (
            <CheckSquare className="w-4 h-4 text-forest" />
          ) : selectedCount > 0 ? (
            <div className="w-4 h-4 rounded border-2 border-forest bg-forest/20 flex items-center justify-center">
              <div className="w-2 h-0.5 bg-forest rounded-full" />
            </div>
          ) : (
            <Square className="w-4 h-4 text-muted" />
          )}
          <span>
            {isAllSelected && selectedCount > 0
              ? 'Deselect All'
              : `Select All Orders (${totalSelectableCount})`}
          </span>
        </button>

        {selectedCount > 0 && (
          <button
            type="button"
            onClick={onClearSelection}
            className="text-muted hover:text-crimson font-medium text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear selection</span>
          </button>
        )}
      </div>

      {/* Sticky / Animated Bulk Action Bar when 1+ orders are selected */}
      <AnimatePresence>
        {selectedCount > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="sticky top-16 z-30 bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-xl border-2 border-amber-400/80 ring-4 ring-amber-400/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            {/* Visual Summary Counter */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 font-bold flex items-center justify-center shrink-0 shadow-sm">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40">
                    {selectedCount} {selectedCount === 1 ? 'Order' : 'Orders'} Selected
                  </span>
                  <span className="text-slate-400 text-xs font-dm">
                    (of {totalSelectableCount} in view)
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-dm text-slate-300">Total Batch Value:</span>
                  <span className="font-yatra text-amber-300 text-base font-bold">
                    {currencySymbol}{selectedTotalAmount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Batch Status Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mr-1 hidden sm:inline">
                Batch Actions:
              </span>

              {/* 1. Mark as Dispatched */}
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onBatchUpdateStatus('dispatched')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-dm font-bold bg-purple-600 hover:bg-purple-500 text-white transition-all shadow-sm hover:shadow-purple-500/20 cursor-pointer disabled:opacity-50"
                title="Mark all selected orders as dispatched to runners / tables"
              >
                <Truck className="w-3.5 h-3.5" />
                <span>Mark Dispatched</span>
              </button>

              {/* 2. Mark as Preparing */}
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onBatchUpdateStatus('preparing')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-dm font-bold bg-amber-600 hover:bg-amber-500 text-white transition-all shadow-sm hover:shadow-amber-500/20 cursor-pointer disabled:opacity-50"
                title="Send selected orders to kitchen active preparation"
              >
                <ChefHat className="w-3.5 h-3.5" />
                <span>Mark Preparing</span>
              </button>

              {/* 3. Mark as Delivered / Fulfilled */}
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onBatchUpdateStatus('delivered')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-dm font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-sm hover:shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                title="Mark selected orders as delivered / settled"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Delivered</span>
              </button>

              {/* 4. Mark as Received */}
              <button
                type="button"
                disabled={isUpdating}
                onClick={() => onBatchUpdateStatus('received')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-dm font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer disabled:opacity-50"
                title="Reset selected orders to received state"
              >
                <Clock className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Mark Received</span>
                <span className="sm:hidden">Received</span>
              </button>

              {/* 5. Batch Delete */}
              {onBatchDelete && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={onBatchDelete}
                  className="p-2 rounded-xl text-rose-300 hover:text-white bg-rose-950/40 hover:bg-rose-900 border border-rose-800/60 transition-all cursor-pointer disabled:opacity-50"
                  title="Delete selected order records"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
