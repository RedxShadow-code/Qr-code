import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ArrowLeft, ShieldCheck, AlertCircle } from 'lucide-react';
import { DEFAULT_PLAN_CONFIGS } from '../../types/entitlements';
import { CurrencySwitcher } from '../common/CurrencySwitcher';
import { useCurrencyStore } from '../../utils/currencyStore';
import { getCurrencySymbol, normalizeCurrencyCode } from '../../utils/currency';
import { calculateRestaurantCapacitySpec } from '../../utils/capacityPricing';

interface StepPlanSelectionProps {
  selectedPlan: 'starter' | 'pro' | 'enterprise';
  billingCycle: 'monthly' | 'annual';
  restaurantName: string;
  slug: string;
  ownerName: string;
  tableCount: number;
  concurrentUsersLimit?: number;
  currencySymbol: string;
  isSubmitting: boolean;
  onSelectPlan: (plan: 'starter' | 'pro' | 'enterprise') => void;
  onSelectBillingCycle: (cycle: 'monthly' | 'annual') => void;
  onConcurrentUsersLimitChange?: (val: number) => void;
  onCurrencySymbolChange?: (symbol: string) => void;
  onPrev: () => void;
  onSubmit: (e?: React.FormEvent) => void;
}

export const StepPlanSelection: React.FC<StepPlanSelectionProps> = ({
  selectedPlan,
  billingCycle,
  restaurantName,
  slug,
  ownerName,
  tableCount,
  concurrentUsersLimit = 250,
  currencySymbol,
  isSubmitting,
  onSelectPlan,
  onSelectBillingCycle,
  onConcurrentUsersLimitChange,
  onCurrencySymbolChange,
  onPrev,
  onSubmit
}) => {
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const { saasCurrency, setSaasCurrency, formatSaasPrice } = useCurrencyStore();
  const activeCurrencyCode = saasCurrency || normalizeCurrencyCode(currencySymbol);

  const starterMonthlyInr = billingCycle === 'annual' ? Math.round(DEFAULT_PLAN_CONFIGS.starter.annualPrice / 12) : DEFAULT_PLAN_CONFIGS.starter.monthlyPrice;
  const proMonthlyInr = billingCycle === 'annual' ? Math.round(DEFAULT_PLAN_CONFIGS.pro.annualPrice / 12) : DEFAULT_PLAN_CONFIGS.pro.monthlyPrice;
  const enterpriseMonthlyInr = billingCycle === 'annual' ? Math.round(DEFAULT_PLAN_CONFIGS.enterprise.annualPrice / 12) : DEFAULT_PLAN_CONFIGS.enterprise.monthlyPrice;

  const activeSpec = calculateRestaurantCapacitySpec(concurrentUsersLimit, selectedPlan, billingCycle);

  const handleCurrencyChange = (nextCode: typeof saasCurrency) => {
    setSaasCurrency(nextCode);
    if (onCurrencySymbolChange) {
      onCurrencySymbolChange(getCurrencySymbol(nextCode));
    }
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
      <div className="border-b border-gold/20 pb-5 flex items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-dm font-bold uppercase tracking-[0.2em] text-saffron-dark block mb-1">
            05 · Plan & Launch
          </span>
          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            14-Day Trial &amp; Capacity Provisioning
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/70 mt-1.5">
            Every restaurant launches on a 14-day Trial Tier (no permanent free tier) with dedicated tenant isolation and custom diner concurrency.
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs font-dm font-bold text-forest tabular-nums shrink-0">
          Step 5 of 5
        </span>
      </div>

      {/* Billing Interval & Currency Toggle */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center justify-center gap-2 p-1 bg-parchment-light rounded-xl border border-gold/25 w-full sm:w-auto sm:min-w-[290px]">
          <button
            type="button"
            onClick={() => onSelectBillingCycle('monthly')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer ${
              billingCycle === 'monthly'
                ? 'bg-forest text-white shadow-2xs'
                : 'text-charcoal/70 hover:text-forest-dark'
            }`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => onSelectBillingCycle('annual')}
            className={`flex-1 py-2 px-3 rounded-lg text-xs font-dm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              billingCycle === 'annual'
                ? 'bg-forest text-white shadow-2xs'
                : 'text-charcoal/70 hover:text-forest-dark'
            }`}
          >
            <span>Annual Billing</span>
            <span className="text-[10px] font-dm font-extrabold text-saffron uppercase">
              −20%
            </span>
          </button>
        </div>

        <CurrencySwitcher
          value={activeCurrencyCode}
          onChange={handleCurrencyChange}
          variant="diner"
          size="sm"
          label="Billing Currency:"
          testIdPrefix="register-currency"
        />
      </div>

      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Starter Plan */}
        <button
          type="button"
          onClick={() => onSelectPlan('starter')}
          className={`p-6 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-5 ${
            selectedPlan === 'starter'
              ? 'border-2 border-forest bg-parchment-light'
              : 'border-gold/30 bg-white hover:border-gold/60'
          }`}
        >
          <div className="space-y-2.5">
            <span className="text-[10px] font-dm font-bold text-muted uppercase tracking-[0.18em] block">
              Starter · 14-Day Trial
            </span>
            <h3 className="font-yatra text-xl text-forest-dark">{DEFAULT_PLAN_CONFIGS.starter.name}</h3>
            <div className="text-2xl font-dm font-bold text-forest-dark tabular-nums">
              {formatSaasPrice(starterMonthlyInr)}
              <span className="text-xs font-normal text-charcoal/60"> / month</span>
            </div>
            <p className="text-[11px] font-dm text-forest font-bold tabular-nums">
              14-Day Trial · {DEFAULT_PLAN_CONFIGS.starter.concurrentUsersIncluded} concurrent diners
            </p>
            <ul className="text-xs font-dm text-charcoal/80 space-y-2 pt-2 border-t border-gold/20">
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Up to {DEFAULT_PLAN_CONFIGS.starter.tableLimit} dining tables & QR codes
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Up to {DEFAULT_PLAN_CONFIGS.starter.dishLimit ?? 100} menu dishes
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Direct WhatsApp ordering & dietary tags
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Thermal print & PNG standee studio
              </li>
            </ul>
          </div>

          <div
            className={`py-2.5 rounded-xl text-center text-xs font-dm font-bold transition-all ${
              selectedPlan === 'starter'
                ? 'bg-forest text-white'
                : 'bg-parchment border border-gold/30 text-charcoal'
            }`}
          >
            {selectedPlan === 'starter' ? 'Selected (14-Day Trial)' : 'Start 14-Day Starter Trial'}
          </div>
        </button>

        {/* Pro Plan */}
        <button
          type="button"
          onClick={() => onSelectPlan('pro')}
          className={`p-6 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-5 ${
            selectedPlan === 'pro'
              ? 'border-2 border-saffron bg-parchment-light'
              : 'border-gold/35 bg-white hover:border-saffron/60'
          }`}
        >
          <div className="space-y-2.5">
            <span className="text-[10px] font-dm font-bold text-saffron-dark uppercase tracking-[0.18em] block">
              Pro Restaurant · Recommended
            </span>
            <h3 className="font-yatra text-xl text-forest-dark">Complete Dining Suite</h3>
            <div className="text-2xl font-dm font-bold text-forest-dark tabular-nums">
              {formatSaasPrice(proMonthlyInr)}
              <span className="text-xs font-normal text-charcoal/60"> / month</span>
            </div>
            <p className="text-[11px] font-dm text-forest font-bold tabular-nums">
              14-Day Trial · {DEFAULT_PLAN_CONFIGS.pro.concurrentUsersIncluded} concurrent diners
            </p>
            <ul className="text-xs font-dm text-charcoal/80 space-y-2 pt-2 border-t border-gold/20">
              <li className="flex items-center gap-1.5 font-semibold text-charcoal">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Up to {DEFAULT_PLAN_CONFIGS.pro.tableLimit} tables · Unlimited dishes
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Live Kitchen KDS, Menu Scheduling & Bell
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Occupancy Charts, Heatmaps & CSV Export
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Staff Shifts, Low-Stock & Post-Meal Reviews
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Real-time Firestore Cloud Sync
              </li>
            </ul>
          </div>

          <div
            className={`py-2.5 rounded-xl text-center text-xs font-dm font-bold transition-all ${
              selectedPlan === 'pro'
                ? 'bg-saffron text-white'
                : 'bg-parchment border border-gold/30 text-charcoal'
            }`}
          >
            {selectedPlan === 'pro' ? 'Selected (14-Day Trial)' : 'Start 14-Day Pro Trial'}
          </div>
        </button>

        {/* Enterprise Plan */}
        <button
          type="button"
          onClick={() => onSelectPlan('enterprise')}
          className={`p-6 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-5 ${
            selectedPlan === 'enterprise'
              ? 'border-2 border-forest bg-parchment-light'
              : 'border-gold/30 bg-white hover:border-gold/60'
          }`}
        >
          <div className="space-y-2.5">
            <span className="text-[10px] font-dm font-bold text-muted uppercase tracking-[0.18em] block">
              Enterprise · 14-Day Trial
            </span>
            <h3 className="font-yatra text-xl text-forest-dark">Multi-Outlet Chain</h3>
            <div className="text-2xl font-dm font-bold text-forest-dark tabular-nums">
              {formatSaasPrice(enterpriseMonthlyInr)}
              <span className="text-xs font-normal text-charcoal/60"> / month</span>
            </div>
            <p className="text-[11px] font-dm text-forest font-bold tabular-nums">
              14-Day Trial · {DEFAULT_PLAN_CONFIGS.enterprise.concurrentUsersIncluded}+ concurrent diners
            </p>
            <ul className="text-xs font-dm text-charcoal/80 space-y-2 pt-2 border-t border-gold/20">
              <li className="flex items-center gap-1.5 font-semibold text-charcoal">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Up to {DEFAULT_PLAN_CONFIGS.enterprise.tableLimit} tables · Multi-branch console
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Custom branded domain & DNS onboarding
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Daily print sheets & thermal POS presets
              </li>
              <li className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-forest shrink-0" /> Dedicated priority support
              </li>
            </ul>
          </div>

          <div
            className={`py-2.5 rounded-xl text-center text-xs font-dm font-bold transition-all ${
              selectedPlan === 'enterprise'
                ? 'bg-forest text-white'
                : 'bg-parchment border border-gold/30 text-charcoal'
            }`}
          >
            {selectedPlan === 'enterprise' ? 'Selected (14-Day Trial)' : 'Start 14-Day Enterprise Trial'}
          </div>
        </button>
      </div>

      {/* Per-Restaurant Concurrency Capacity Customizer (1 -> 1,000+ Diners) */}
      {onConcurrentUsersLimitChange && (
        <div className="p-4 bg-parchment-light rounded-2xl border border-gold/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-dm font-bold text-forest-dark block">
                Concurrent Diners Scaling Quota: {activeSpec.concurrentUsers.toLocaleString()} Active Diners
              </span>
              <span className="text-[11px] font-dm text-muted">
                Token Bucket: {activeSpec.tokenBucketRpmLimit.toLocaleString()} RPM · {activeSpec.writeShardCount}× Sharded Partition · {activeSpec.edgeCacheHitRatioPercent}% Edge Cache
              </span>
            </div>
            <span className="text-xs font-dm font-bold text-saffron-dark tabular-nums">
              {activeSpec.extraBlocksCount > 0
                ? `+${formatSaasPrice(activeSpec.capacityAddonInr)} (${activeSpec.extraBlocksCount}×100 capacity)`
                : `Included in ${selectedPlan.toUpperCase()}`}
            </span>
          </div>
          <input
            type="range"
            min={25}
            max={1200}
            step={25}
            value={concurrentUsersLimit}
            onChange={(e) => onConcurrentUsersLimitChange(Number(e.target.value))}
            className="w-full accent-forest cursor-pointer"
          />
        </div>
      )}

      {/* Summary Review Panel */}
      <div className="p-4 bg-parchment-light rounded-2xl border border-gold/25 space-y-2.5 text-xs font-dm">
        <span className="font-bold text-forest-dark block uppercase tracking-wider text-[11px]">
          Restaurant Onboarding Summary Review
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[11px] text-charcoal/90">
          <div>
            <span className="text-muted block">Restaurant</span>
            <strong className="text-forest-dark text-xs">{restaurantName || 'New Outlet'}</strong>
          </div>
          <div>
            <span className="text-muted block">Menu URL Slug</span>
            <span className="font-dm text-forest font-bold">/{slug || 'new-outlet'}</span>
          </div>
          <div>
            <span className="text-muted block">Owner / Admin</span>
            <strong className="text-charcoal">{ownerName || 'Restaurant Owner'}</strong>
          </div>
          <div>
            <span className="text-muted block">Capacity &amp; Tables</span>
            <strong className="text-forest-dark font-bold tabular-nums">
              {tableCount} Tables · {activeSpec.concurrentUsers} Diners
            </strong>
          </div>
          <div>
            <span className="text-muted block">After 14-Day Trial</span>
            <strong className="uppercase text-saffron-dark font-bold tabular-nums">
              {formatSaasPrice(activeSpec.totalSaaSPriceInr)} / {billingCycle === 'annual' ? 'yr' : 'mo'}
            </strong>
          </div>
        </div>
        {selectedPlan === 'starter' && tableCount > DEFAULT_PLAN_CONFIGS.starter.tableLimit && (
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2 text-xs font-dm text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Starter Plan caps dining rooms at <strong>{DEFAULT_PLAN_CONFIGS.starter.tableLimit} tables</strong> (you selected {tableCount}). Upgrade to Pro or reduce table count in Step 4.
            </span>
          </div>
        )}
      </div>

      {/* Terms & Conditions Checkbox */}
      <div className="pt-1">
        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-forest cursor-pointer"
          />
          <span className="text-xs font-dm text-charcoal/75 leading-relaxed">
            I agree to the{' '}
            <Link
              to="/legal?tab=terms"
              target="_blank"
              rel="noopener noreferrer"
              className="text-forest underline underline-offset-2 font-bold hover:text-saffron-dark"
            >
              Platform Terms of Service
            </Link>{' '}
            and{' '}
            <Link
              to="/legal?tab=privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="text-forest underline underline-offset-2 font-bold hover:text-saffron-dark"
            >
              Restaurant Partner Privacy Policy
            </Link>
            . Every outlet starts on a 14-day Trial Tier before transitioning to the selected paid plan.
          </span>
        </label>
      </div>

      <div className="flex items-center justify-between pt-5 border-t border-gold/20">
        <button
          type="button"
          onClick={onPrev}
          disabled={isSubmitting}
          className="px-5 py-2.5 rounded-xl border border-gold/35 hover:bg-parchment-light text-charcoal text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <ArrowLeft className="w-4 h-4 text-charcoal/60" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={() => onSubmit()}
          disabled={isSubmitting || !agreedToTerms}
          className="px-8 py-3.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-sm font-dm font-bold transition-all flex items-center gap-2.5 cursor-pointer shadow-sm active:scale-[0.98] disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Provisioning Cloud Restaurant...</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 text-saffron" />
              <span>Complete Registration & Launch</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
