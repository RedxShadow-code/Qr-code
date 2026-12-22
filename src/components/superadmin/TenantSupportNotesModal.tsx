import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  X, 
  Save, 
  UserCheck, 
  Calendar, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Activity,
  HeartPulse,
  Sparkles
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';

interface TenantSupportNotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: TenantAccount | null;
  onSaveNotes: (
    tenantId: string, 
    notes: string, 
    healthStatus: 'healthy' | 'at_risk' | 'dormant',
    supportLead: string
  ) => void;
}

export const TenantSupportNotesModal: React.FC<TenantSupportNotesModalProps> = ({
  isOpen,
  onClose,
  tenant,
  onSaveNotes
}) => {
  if (!isOpen || !tenant) return null;

  const [notes, setNotes] = useState<string>(tenant.internalNotes || '');
  const [healthStatus, setHealthStatus] = useState<'healthy' | 'at_risk' | 'dormant'>(
    tenant.healthStatus || 'healthy'
  );
  const [supportLead, setSupportLead] = useState<string>(
    tenant.supportLead || 'SuperAdmin Core Support'
  );
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    onSaveNotes(tenant.id, notes, healthStatus, supportLead);
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 800);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl text-slate-100 flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="p-6 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-dm font-bold text-white flex items-center gap-2">
                  <span>Support & Onboarding Notes</span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-slate-800 text-amber-300 border border-slate-700">
                    {tenant.name}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-dm mt-0.5">
                  Private operational scratchpad & account health tracker (Super Admin eyes only)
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
          <div className="p-6 space-y-6 overflow-y-auto flex-1 font-dm">
            {/* Account Health & Churn Alert Status */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <HeartPulse className="w-3.5 h-3.5 text-rose-400" />
                <span>Account Health & Churn Risk</span>
              </label>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setHealthStatus('healthy')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    healthStatus === 'healthy'
                      ? 'bg-emerald-950/40 border-emerald-500 text-emerald-300 ring-1 ring-emerald-500'
                      : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      Healthy
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">Regular QR traffic & live active menu</p>
                </button>

                <button
                  type="button"
                  onClick={() => setHealthStatus('at_risk')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    healthStatus === 'at_risk'
                      ? 'bg-amber-950/40 border-amber-500 text-amber-300 ring-1 ring-amber-500'
                      : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      At-Risk
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">Low engagement or pending onboarding</p>
                </button>

                <button
                  type="button"
                  onClick={() => setHealthStatus('dormant')}
                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                    healthStatus === 'dormant'
                      ? 'bg-rose-950/40 border-rose-500 text-rose-300 ring-1 ring-rose-500'
                      : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-rose-400" />
                      Dormant
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">No activity {'>'}30 days, high churn risk</p>
                </button>
              </div>
            </div>

            {/* Support Lead Assignment */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Assigned Support Specialist</span>
              </label>
              <input
                type="text"
                value={supportLead}
                onChange={(e) => setSupportLead(e.target.value)}
                placeholder="e.g. Priyanshu (Onboarding Specialist)"
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-hidden focus:border-amber-400 transition-all"
              />
            </div>

            {/* Notes Textarea */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-400" />
                  <span>Internal Call Logs, Setup Notes & Special Requests</span>
                </label>
                {tenant.internalNotesLastUpdated && (
                  <span className="text-[10px] text-slate-500 font-mono">
                    Last updated: {new Date(tenant.internalNotesLastUpdated).toLocaleDateString()}
                  </span>
                )}
              </div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={6}
                placeholder="Write internal support notes here: e.g. Owner requested customized standee print template. Onboarding call scheduled for Friday 4 PM. Contact phone verified."
                className="w-full p-4 bg-slate-950 border border-slate-700 rounded-2xl text-xs text-slate-200 placeholder-slate-600 focus:outline-hidden focus:border-amber-400 transition-all font-sans leading-relaxed"
              />
            </div>

            {/* Quick Helper Prompts */}
            <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/60 text-xs text-slate-400 flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                <strong>Best Practice:</strong> Log key milestone dates, owner preferences (e.g. Sattvic only, custom spice tags), table count confirmations, and any billing or domain setup agreements here.
              </p>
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
              onClick={handleSave}
              disabled={isSaved}
              className="px-6 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 rounded-xl font-dm font-bold text-xs shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-950" />
                  <span>Notes Saved!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Internal Notes</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
