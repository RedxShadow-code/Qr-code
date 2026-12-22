import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  CreditCard, 
  X, 
  Save, 
  Zap, 
  Sparkles, 
  Gift, 
  Calendar, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Building2,
  Receipt
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';

interface TenantSubscriptionAdjustModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: TenantAccount | null;
  onSaveSubscription: (
    tenantId: string,
    updates: {
      plan: 'starter' | 'pro' | 'enterprise';
      paymentStatus: 'paid' | 'trial' | 'comped' | 'past_due' | 'unpaid' | 'pending';
      billingCycle: 'monthly' | 'annual';
      tableCount: number;
      compedReason?: string;
      discountCode?: string;
      renewalDate?: string;
    }
  ) => void;
}

export const TenantSubscriptionAdjustModal: React.FC<TenantSubscriptionAdjustModalProps> = ({
  isOpen,
  onClose,
  tenant,
  onSaveSubscription
}) => {
  if (!isOpen || !tenant) return null;

  const [plan, setPlan] = useState<'starter' | 'pro' | 'enterprise'>(tenant.plan || 'pro');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'trial' | 'comped' | 'past_due' | 'unpaid' | 'pending'>(
    tenant.paymentStatus || (tenant.status === 'trial' ? 'trial' : 'unpaid')
  );
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(tenant.billingCycle || 'monthly');
  const [tableCount, setTableCount] = useState<number>(tenant.tableCount || 15);
  const [compedReason, setCompedReason] = useState<string>(tenant.compedReason || '');
  const [discountCode, setDiscountCode] = useState<string>(tenant.discountCode || '');
  const [renewalDate, setRenewalDate] = useState<string>(tenant.renewalDate || '2026-10-01');
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    onSaveSubscription(tenant.id, {
      plan,
      paymentStatus,
      billingCycle,
      tableCount: Number(tableCount),
      compedReason: compedReason.trim() || undefined,
      discountCode: discountCode.trim() || undefined,
      renewalDate
    });
    setIsSaved(true);
    setTimeout(() => {
      setIsSaved(false);
      onClose();
    }, 900);
  };

  const handleExtendTrialDays = (days: number) => {
    const current = new Date(renewalDate || Date.now());
    current.setDate(current.getDate() + days);
    setRenewalDate(current.toISOString().split('T')[0]);
    setPaymentStatus('trial');
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-white rounded-2xl border border-gold/40 shadow-2xl max-w-2xl w-full overflow-hidden my-8"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-forest-dark via-forest to-forest-dark p-5 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-saffron">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-yatra text-lg tracking-wide text-parchment">
                  Subscription & Plan Override
                </h3>
                <p className="font-dm text-xs text-parchment/80">
                  Manage billing state, comp access, or extend trials for <span className="font-bold text-white">{tenant.name}</span>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form */}
          <div className="p-6 space-y-5 text-charcoal">
            {/* Quick Summary Pill */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs font-dm">
              <div>
                <span className="text-slate-500 font-bold uppercase text-[10px] block">Restaurant Slug</span>
                <span className="font-mono font-bold text-slate-800">/{tenant.slug}</span>
              </div>
              <div>
                <span className="text-slate-500 font-bold uppercase text-[10px] block">Current Plan</span>
                <span className="capitalize font-bold text-forest">{tenant.plan}</span>
              </div>
              <div>
                <span className="text-slate-500 font-bold uppercase text-[10px] block">Total Dining Tables</span>
                <span className="font-bold text-slate-800">{tenant.tableCount || 12} Tables</span>
              </div>
            </div>

            {/* Plan Tier Selection */}
            <div className="space-y-2">
              <label className="block font-dm text-xs font-bold text-charcoal uppercase tracking-wider">
                Assigned SaaS Tier
              </label>
              <div className="grid grid-cols-3 gap-3">
                {(['starter', 'pro', 'enterprise'] as const).map(p => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPlan(p);
                      if (p === 'starter') setTableCount(Math.min(tableCount, 15));
                      if (p === 'pro') setTableCount(Math.max(tableCount, 25));
                      if (p === 'enterprise') setTableCount(Math.max(tableCount, 60));
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      plan === p
                        ? 'border-forest bg-forest/5 ring-2 ring-forest/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-yatra text-sm capitalize text-charcoal">{p}</span>
                      {plan === p && <CheckCircle2 className="w-4 h-4 text-forest" />}
                    </div>
                    <p className="text-[11px] text-charcoal/60 font-dm">
                      {p === 'starter' ? 'Up to 15 Tables' : p === 'pro' ? 'Up to 40 Tables' : 'Unlimited Multi-Floor'}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Payment & Comp Status */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-dm text-xs font-bold text-charcoal">
                  Payment / Settlement Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={e => setPaymentStatus(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-hidden focus:border-forest"
                >
                  <option value="unpaid">Payment Pending / Unpaid</option>
                  <option value="paid">Active Paid Account (Payment Received)</option>
                  <option value="trial">Active Free Trial</option>
                  <option value="comped">100% Comped / VIP Partner</option>
                  <option value="past_due">Past Due / Payment Delinquent</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-dm text-xs font-bold text-charcoal">
                  Billing Cycle
                </label>
                <select
                  value={billingCycle}
                  onChange={e => setBillingCycle(e.target.value as any)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-hidden focus:border-forest"
                >
                  <option value="monthly">Monthly Recurring Billing</option>
                  <option value="annual">Annual Prepaid (20% Discount)</option>
                </select>
              </div>
            </div>

            {/* Custom Table Allowance Quota */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-dm text-xs font-bold text-charcoal">
                  Dining Table Quota Allowance
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={tableCount}
                  onChange={e => setTableCount(parseInt(e.target.value) || 12)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm font-bold text-charcoal focus:outline-hidden focus:border-forest"
                />
                <p className="text-[11px] text-charcoal/50">Overrides standard tier limit if customer has special deal.</p>
              </div>

              <div className="space-y-1.5">
                <label className="block font-dm text-xs font-bold text-charcoal">
                  Next Renewal / Trial Expiry Date
                </label>
                <input
                  type="date"
                  value={renewalDate}
                  onChange={e => setRenewalDate(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
                />
                <div className="flex items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-500 font-bold">Quick Extend:</span>
                  <button
                    type="button"
                    onClick={() => handleExtendTrialDays(14)}
                    className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                  >
                    +14 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExtendTrialDays(30)}
                    className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                  >
                    +30 Days
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExtendTrialDays(60)}
                    className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                  >
                    +60 Days
                  </button>
                </div>
              </div>
            </div>

            {/* Comp Reason / Discount Code */}
            <div className="space-y-1.5">
              <label className="block font-dm text-xs font-bold text-charcoal flex items-center gap-1.5">
                <Gift className="w-3.5 h-3.5 text-forest" />
                <span>Comped Access Justification or Sales Note</span>
              </label>
              <input
                type="text"
                value={compedReason}
                onChange={e => setCompedReason(e.target.value)}
                placeholder="e.g. Pilot Launch Partner in Vrindavan, 100% comp for 6 months"
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-dm font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaved}
              className={`px-5 py-2.5 rounded-xl font-dm text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
                isSaved 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-forest hover:bg-forest-dark text-white'
              }`}
            >
              {isSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Subscription Updated!</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>Save Plan Override</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
