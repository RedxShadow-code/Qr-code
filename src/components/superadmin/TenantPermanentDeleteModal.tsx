import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Trash2, 
  AlertTriangle, 
  X, 
  ShieldAlert, 
  Layers, 
  Package, 
  QrCode,
  Lock
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';

interface TenantPermanentDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: TenantAccount | null;
  onConfirmPermanentDelete: (tenantId: string) => void;
}

export const TenantPermanentDeleteModal: React.FC<TenantPermanentDeleteModalProps> = ({
  isOpen,
  onClose,
  tenant,
  onConfirmPermanentDelete
}) => {
  if (!isOpen || !tenant) return null;

  const [confirmInput, setConfirmInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // User must type the exact restaurant slug or name to unlock deletion
  const requiredConfirmation = tenant.slug;
  const isMatch = confirmInput.trim().toLowerCase() === requiredConfirmation.toLowerCase() ||
                  confirmInput.trim().toLowerCase() === tenant.name.trim().toLowerCase();

  const handleDelete = () => {
    if (!isMatch) return;
    setIsDeleting(true);
    setTimeout(() => {
      onConfirmPermanentDelete(tenant.id);
      setIsDeleting(false);
      onClose();
    }, 400);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-slate-900 border border-rose-900/60 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl text-slate-100 flex flex-col"
        >
          {/* Danger Warning Header */}
          <div className="p-6 border-b border-rose-900/40 bg-rose-950/40 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-dm font-bold text-white flex items-center gap-2">
                  <span>Permanent Restaurant Deletion</span>
                </h3>
                <p className="text-xs text-rose-300/80 font-dm mt-0.5">
                  Irreversible action — wipes categories, dishes, and QR links
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-5 font-dm">
            <div className="p-4 bg-rose-950/30 border border-rose-800/40 rounded-2xl text-xs text-rose-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">You are about to permanently delete:</p>
                <p className="text-white font-dm text-sm font-bold">{tenant.name} ({tenant.slug})</p>
                <p className="text-rose-300/70 text-[11px] leading-relaxed">
                  This action will permanently purge all {(tenant.dishes || []).length} dishes, {(tenant.categories || []).length} categories, and disable all printed dining table QR codes immediately.
                </p>
              </div>
            </div>

            {/* Verification Prompt */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                Type the restaurant slug <span className="font-mono text-rose-400 bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800/50">{requiredConfirmation}</span> to confirm:
              </label>
              <input
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder={`Type "${requiredConfirmation}"`}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-hidden focus:border-rose-500 transition-all font-mono"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:bg-slate-800 text-xs font-dm font-bold transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={!isMatch || isDeleting}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:hover:bg-rose-600 text-white rounded-xl font-dm font-bold text-xs shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-4 h-4" />
              <span>{isDeleting ? 'Deleting Tenant...' : 'Permanently Delete Restaurant'}</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
