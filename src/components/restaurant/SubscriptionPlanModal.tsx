import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Check, 
  Sparkles, 
  CreditCard, 
  ShieldCheck, 
  Zap, 
  Building2, 
  QrCode, 
  CheckCircle2, 
  Receipt,
  FileText,
  AlertCircle
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';
import { DEFAULT_PLAN_CONFIGS } from '../../types/entitlements';
import { useCurrencyStore } from '../../utils/currencyStore';

interface SubscriptionPlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: TenantAccount;
  onUpdatePlan: (
    newPlan: 'starter' | 'pro' | 'enterprise',
    billingCycle: 'monthly' | 'annual',
    billingDetails?: {
      gstin?: string;
      billingEmail?: string;
      billingAddress?: string;
    }
  ) => void;
}

export const SubscriptionPlanModal: React.FC<SubscriptionPlanModalProps> = ({
  isOpen,
  onClose,
  tenant,
  onUpdatePlan
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>(
    tenant.billingCycle || 'monthly'
  );
  const [selectedPlan, setSelectedPlan] = useState<'starter' | 'pro' | 'enterprise'>(
    tenant.plan || 'pro'
  );
  const [showInvoicingTab, setShowInvoicingTab] = useState(false);
  const [gstin, setGstin] = useState(tenant.gstin || '');
  const [billingEmail, setBillingEmail] = useState(tenant.billingEmail || tenant.ownerEmail || '');
  const [billingAddress, setBillingAddress] = useState(tenant.billingAddress || '');
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  if (!isOpen) return null;

  const { formatSaasPrice } = useCurrencyStore();
  const currentPlan = tenant.plan || 'pro';

  interface PlanTierInfo {
    name: string;
    badge?: string;
    tagline: string;
    monthlyPrice: number;
    annualPrice: number;
    tableLimit: number;
    concurrentUsersIncluded: number;
    features: string[];
  }

  const PLAN_DETAILS: Record<'starter' | 'pro' | 'enterprise', PlanTierInfo> = {
    starter: {
      name: 'Starter',
      badge: '14-DAY TRIAL',
      tagline: '14-day Trial Tier for cafés, sweet shops & quick service outlets',
      monthlyPrice: DEFAULT_PLAN_CONFIGS.starter.monthlyPrice,
      annualPrice: DEFAULT_PLAN_CONFIGS.starter.annualPrice,
      tableLimit: DEFAULT_PLAN_CONFIGS.starter.tableLimit,
      concurrentUsersIncluded: DEFAULT_PLAN_CONFIGS.starter.concurrentUsersIncluded,
      features: [
        '14-Day Trial Tier included at onboarding',
        'Up to 15 Dedicated Dining Tables',
        'Up to 50 Concurrent Diners (Scalable +100 blocks)',
        'Instant Table QR Code Generator & SWR Offline PWA',
        'Real-time 86 Sold-out Dish Toggling'
      ]
    },
    pro: {
      name: 'Pro',
      badge: 'MOST POPULAR',
      tagline: '14-day Trial Tier & full automation for busy dining halls',
      monthlyPrice: DEFAULT_PLAN_CONFIGS.pro.monthlyPrice,
      annualPrice: DEFAULT_PLAN_CONFIGS.pro.annualPrice,
      tableLimit: DEFAULT_PLAN_CONFIGS.pro.tableLimit,
      concurrentUsersIncluded: DEFAULT_PLAN_CONFIGS.pro.concurrentUsersIncluded,
      features: [
        '14-Day Trial Tier included at onboarding',
        'Up to 40 Dedicated Dining Tables',
        'Up to 250 Concurrent Diners (×2 write-sharded)',
        'Live Waiter Service Bell & Daypart Scheduling',
        'Theme Studio, Standee Print & Full Palette Control'
      ]
    },
    enterprise: {
      name: 'Enterprise',
      badge: '1,000+ DINER SCALE',
      tagline: 'Multi-branch restaurant chains & flagship high-concurrency hubs',
      monthlyPrice: DEFAULT_PLAN_CONFIGS.enterprise.monthlyPrice,
      annualPrice: DEFAULT_PLAN_CONFIGS.enterprise.annualPrice,
      tableLimit: DEFAULT_PLAN_CONFIGS.enterprise.tableLimit,
      concurrentUsersIncluded: DEFAULT_PLAN_CONFIGS.enterprise.concurrentUsersIncluded,
      features: [
        '14-Day Trial Tier included at onboarding',
        'Up to 200 Dining Tables & Multi-Floor Sections',
        'Up to 1,000+ Concurrent Diners (×8 write-sharded)',
        'Custom Domain / White-Label Branding',
        'Dedicated 24/7 SLA & Account Engineering Support'
      ]
    }
  };

  const handleConfirmPlanChange = (targetPlan: 'starter' | 'pro' | 'enterprise') => {
    setSelectedPlan(targetPlan);
    onUpdatePlan(targetPlan, billingCycle, {
      gstin,
      billingEmail,
      billingAddress
    });
    setSaveSuccessMsg(`Successfully updated subscription to the ${PLAN_DETAILS[targetPlan].name} Plan!`);
    setTimeout(() => {
      setSaveSuccessMsg('');
      onClose();
    }, 1800);
  };

  const handleSaveBillingDetails = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdatePlan(selectedPlan, billingCycle, {
      gstin,
      billingEmail,
      billingAddress
    });
    setSaveSuccessMsg('Billing profile and tax details saved successfully.');
    setTimeout(() => setSaveSuccessMsg(''), 2500);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="bg-white rounded-3xl border border-gold/30 shadow-2xl w-full max-w-5xl overflow-hidden my-6 flex flex-col max-h-[92vh]"
        >
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-forest-dark via-forest to-forest-dark text-white flex items-center justify-between relative shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-saffron">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-yatra text-xl text-parchment">
                  Subscription & Plan Management
                </h2>
                <p className="font-dm text-xs text-parchment/70">
                  Manage tiers, table allowances, and billing preferences for <span className="text-white font-bold">{tenant.name}</span>
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab Navigation: Plans vs Billing Info */}
          <div className="bg-parchment-light/60 border-b border-gold/20 px-6 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInvoicingTab(false)}
                className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                  !showInvoicingTab 
                    ? 'bg-forest text-white shadow-xs' 
                    : 'bg-white text-charcoal/70 hover:bg-white/80 border border-gold/30'
                }`}
              >
                Plan Comparison & Upgrades
              </button>
              <button
                type="button"
                onClick={() => setShowInvoicingTab(true)}
                className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  showInvoicingTab 
                    ? 'bg-forest text-white shadow-xs' 
                    : 'bg-white text-charcoal/70 hover:bg-white/80 border border-gold/30'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>GST & Billing Profile</span>
              </button>
            </div>

            {/* Monthly / Annual Switch (only on Plans view) */}
            {!showInvoicingTab && (
              <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-gold/30">
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-forest text-white shadow-2xs'
                      : 'text-charcoal/60 hover:text-charcoal'
                  }`}
                >
                  Monthly Billing
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    billingCycle === 'annual'
                      ? 'bg-saffron text-white shadow-2xs'
                      : 'text-charcoal/60 hover:text-charcoal'
                  }`}
                >
                  <span>Annual</span>
                  <span className="px-1.5 py-0.2 bg-emerald-600 text-white rounded-md text-[9px] font-extrabold uppercase">
                    SAVE 20%
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Success Banner */}
          {saveSuccessMsg && (
            <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl font-dm text-xs font-bold flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{saveSuccessMsg}</span>
            </div>
          )}

          {/* Body Content */}
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            {!showInvoicingTab ? (
              <>
                {/* Current Active Plan Status Bar */}
                <div className="p-4 rounded-2xl bg-forest/5 border border-forest/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest">
                      Current Subscription
                    </span>
                    <div className="flex items-center gap-2">
                      <h4 className="font-yatra text-base text-charcoal capitalize">
                        {PLAN_DETAILS[currentPlan]?.name} Plan
                      </h4>
                      <span className={`px-2.5 py-0.5 border rounded-full text-[10px] font-bold uppercase ${
                        tenant.paymentStatus === 'trial'
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      }`}>
                        {tenant.paymentStatus === 'comped'
                          ? 'Comped Access'
                          : tenant.paymentStatus === 'trial'
                            ? '14-Day Trial Active'
                            : 'Active Paid'}
                      </span>
                    </div>
                    <p className="text-xs font-dm text-charcoal/60">
                      {tenant.paymentStatus === 'trial' && tenant.trialEndsAt
                        ? `Trial ends: ${new Date(tenant.trialEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                        : `Renewal date: ${tenant.renewalDate || 'Next month on 1st'}`}{' '}
                      • Table Quota: {tenant.tableCount || 15} Tables • Peak Concurrency: {(tenant.concurrentUsersLimit ?? PLAN_DETAILS[currentPlan].concurrentUsersIncluded).toLocaleString()} diners
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-dm text-charcoal/70">
                      Need custom hardware or multi-city expansion?
                    </span>
                    <a
                      href="mailto:support@platform.saas?subject=Enterprise Custom Inquiry"
                      className="px-3 py-1.5 bg-white border border-gold/30 hover:bg-parchment-light rounded-xl font-dm text-xs font-bold text-forest transition-colors inline-flex items-center gap-1"
                    >
                      <span>Contact Sales</span>
                    </a>
                  </div>
                </div>

                {/* 3 Tier Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                  {(['starter', 'pro', 'enterprise'] as const).map(tierKey => {
                    const plan = PLAN_DETAILS[tierKey];
                    const isCurrent = currentPlan === tierKey;
                    const price = billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
                    const periodLabel = billingCycle === 'annual' ? '/year' : '/month';

                    return (
                      <div
                        key={tierKey}
                        className={`rounded-2xl p-5 border transition-all flex flex-col justify-between relative ${
                          tierKey === 'pro'
                            ? 'border-saffron ring-2 ring-saffron/20 bg-gradient-to-b from-saffron/5 to-white shadow-md'
                            : isCurrent
                            ? 'border-forest ring-1 ring-forest/20 bg-forest/5'
                            : 'border-gold/30 bg-white hover:border-gold/60'
                        }`}
                      >
                        {/* Plan Header Tag */}
                        {plan.badge && (
                          <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 bg-saffron text-white rounded-full text-[10px] font-extrabold tracking-wider uppercase shadow-xs">
                            {plan.badge}
                          </span>
                        )}

                        <div className="space-y-4">
                          <div>
                            <div className="flex items-center justify-between">
                              <h3 className="font-yatra text-xl text-charcoal">{plan.name}</h3>
                              {isCurrent && (
                                <span className="px-2 py-0.5 bg-forest text-white rounded-md text-[10px] font-bold">
                                  Current Plan
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-dm text-charcoal/60 mt-1 min-h-[32px]">
                              {plan.tagline}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-gold/15">
                            <div className="flex items-baseline gap-1">
                              <span className="text-3xl font-extrabold text-charcoal font-dm">
                                {formatSaasPrice(price)}
                              </span>
                              <span className="text-xs font-dm text-charcoal/60 font-bold">
                                {periodLabel}
                              </span>
                            </div>
                            <p className="text-[11px] font-dm text-amber-700 font-bold mt-0.5">
                              Starts with 14-Day Trial · {plan.concurrentUsersIncluded} concurrent diners included
                            </p>
                            {billingCycle === 'annual' && (
                              <p className="text-[11px] font-dm text-emerald-700 font-bold mt-0.5">
                                Equivalent to {formatSaasPrice(Math.round(price / 12))}/mo billed yearly
                              </p>
                            )}
                          </div>

                          <div className="space-y-2.5 pt-3 border-t border-gold/15">
                            <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-charcoal/50">
                              Included Features:
                            </span>
                            <ul className="space-y-2 text-xs font-dm text-charcoal/80">
                              {plan.features.map((feat, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <Check className="w-3.5 h-3.5 text-forest shrink-0 mt-0.5" />
                                  <span>{feat}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="pt-6 mt-6 border-t border-gold/15">
                          {isCurrent ? (
                            <button
                              type="button"
                              disabled
                              className="w-full py-2.5 bg-forest/15 text-forest-dark rounded-xl font-dm text-xs font-bold flex items-center justify-center gap-1.5 cursor-not-allowed"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Active Plan</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleConfirmPlanChange(tierKey)}
                              className={`w-full py-2.5 rounded-xl font-dm text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs ${
                                tierKey === 'pro'
                                  ? 'bg-saffron hover:bg-saffron-dark text-white'
                                  : 'bg-forest hover:bg-forest-dark text-white'
                              }`}
                            >
                              <Zap className="w-3.5 h-3.5" />
                              <span>Switch to {plan.name}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* GST & Invoicing Profile Tab */
              <form onSubmit={handleSaveBillingDetails} className="max-w-2xl mx-auto space-y-5">
                <div className="p-4 rounded-2xl bg-parchment-light/60 border border-gold/20 flex items-start gap-3">
                  <Receipt className="w-5 h-5 text-forest shrink-0 mt-0.5" />
                  <div className="text-xs font-dm text-charcoal/80 space-y-1">
                    <p className="font-bold text-charcoal">Tax Invoicing & Business Receipts</p>
                    <p className="text-charcoal/60 leading-relaxed">
                      Invoices are automatically issued on each renewal cycle. Provide your verified Goods & Services Tax Identification Number (GSTIN) to claim business input tax credit.
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    Billing Contact Email
                  </label>
                  <input
                    type="email"
                    value={billingEmail}
                    onChange={e => setBillingEmail(e.target.value)}
                    placeholder="accounts@restaurant.com"
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest"
                  />
                  <p className="text-[11px] text-charcoal/50">Receipts and renewal reminders will be emailed here.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    GSTIN / Tax ID (Optional for Input Tax Credit)
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={e => setGstin(e.target.value.toUpperCase())}
                    placeholder="e.g. 07AAAAA0000A1Z5"
                    maxLength={15}
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-xs font-mono text-charcoal uppercase focus:outline-hidden focus:border-forest"
                  />
                  <p className="text-[11px] text-charcoal/50">15-digit alphanumeric Indian GST number.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    Official Business Billing Address
                  </label>
                  <textarea
                    rows={3}
                    value={billingAddress}
                    onChange={e => setBillingAddress(e.target.value)}
                    placeholder="Registered legal entity address, city, state, and pin code..."
                    className="w-full p-3 bg-white border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-forest resize-none"
                  />
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-gold/20">
                  <button
                    type="button"
                    onClick={() => setShowInvoicingTab(false)}
                    className="px-4 py-2.5 rounded-xl border border-gold/30 text-charcoal/70 hover:bg-parchment-light text-xs font-dm font-bold transition-colors"
                  >
                    Back to Plans
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl font-dm text-xs font-bold transition-all shadow-xs cursor-pointer"
                  >
                    Save Billing Profile
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
