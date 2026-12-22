import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Database, Save, X, Zap } from 'lucide-react';
import type { Dish } from '../../data/menuData';

interface QuickEditDishModalProps {
  dish: Dish | null;
  tenantId: string;
  currencySymbol: string;
  name: string;
  price: string;
  description: string;
  isSaving: boolean;
  onNameChange: (val: string) => void;
  onPriceChange: (val: string) => void;
  onDescriptionChange: (val: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const QuickEditDishModal: React.FC<QuickEditDishModalProps> = ({
  dish,
  tenantId,
  currencySymbol,
  name,
  price,
  description,
  isSaving,
  onNameChange,
  onPriceChange,
  onDescriptionChange,
  onClose,
  onSubmit,
}) => (
  <AnimatePresence>
    {dish && (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white rounded-3xl p-6 max-w-lg w-full shadow-2xl border border-gold/50 relative overflow-hidden"
        >
          <div className="flex items-center justify-between pb-4 border-b border-gold/30">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-saffron/10 text-saffron rounded-xl border border-saffron/20">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-yatra text-forest-dark">Quick Edit Dish Details</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-mono bg-forest/10 text-forest px-1.5 py-0.5 rounded border border-forest/20 flex items-center gap-1">
                    <Database className="w-2.5 h-2.5" />
                    Firestore: tenants/{tenantId}/dishes/{dish.id}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-charcoal/50 hover:text-charcoal hover:bg-parchment-light rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/70 mb-1">
                Dish Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="e.g. Signature Paneer Bowl"
                className="w-full bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2 text-sm font-dm focus:outline-none focus:border-saffron focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/70 mb-1">
                Price ({currencySymbol}) *
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/60 font-dm font-bold text-sm">
                  {currencySymbol}
                </span>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={price}
                  onChange={(e) => onPriceChange(e.target.value)}
                  placeholder="220"
                  className="w-full bg-parchment-light border border-gold/40 rounded-xl pl-8 pr-3.5 py-2 text-sm font-dm font-bold focus:outline-none focus:border-saffron focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/70 mb-1">
                Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Describe culinary preparation, key ingredients, and taste profile..."
                className="w-full bg-parchment-light border border-gold/40 rounded-xl p-3 text-xs font-dm focus:outline-none focus:border-saffron focus:bg-white resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-gold/20">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-dm font-bold text-charcoal/70 hover:bg-parchment-light rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold shadow-md cursor-pointer flex items-center gap-1.5 transition-all disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving to Firestore...' : 'Save to Firestore'}</span>
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    )}
  </AnimatePresence>
);
