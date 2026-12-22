import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { LandingAmbientBackdrop } from './LandingAmbientBackdrop';
import { CurrencySwitcher } from '../common/CurrencySwitcher';
import { useCurrencyStore } from '../../utils/currencyStore';
import { DEFAULT_PLAN_CONFIGS, SaaSPlanId } from '../../types/entitlements';
import { calculateRestaurantCapacitySpec } from '../../utils/capacityPricing';

const LandingCurrencySwitcherBar: React.FC = () => {
  const { saasCurrency, setSaasCurrency } = useCurrencyStore();
  return (
    <CurrencySwitcher
      value={saasCurrency}
      onChange={setSaasCurrency}
      variant="editorial"
      size="md"
      label="Display Pricing In:"
      testIdPrefix="landing-currency"
    />
  );
};

const LandingPlanPriceTag: React.FC<{ inrAmount: number; inverted?: boolean }> = ({
  inrAmount,
  inverted = false,
}) => {
  const { formatSaasPrice } = useCurrencyStore();
  return (
    <span className={`font-yatra text-4xl tabular-nums ${inverted ? 'text-white' : 'text-warm-900'}`}>
      {formatSaasPrice(inrAmount)}
    </span>
  );
};

const LandingComparePriceCell: React.FC<{ inrAmount: number; suffix: string }> = ({
  inrAmount,
  suffix,
}) => {
  const { formatSaasPrice } = useCurrencyStore();
  return (
    <div className="text-xs font-normal text-warm-600 tabular-nums">
      {formatSaasPrice(inrAmount)}
      {suffix}
    </div>
  );
};

const LandingCapacityCalculator: React.FC = () => {
  const [concurrentDiners, setConcurrentDiners] = useState<number>(250);
  const [selectedPlan, setSelectedPlan] = useState<SaaSPlanId>('pro');
  const { formatSaasPrice } = useCurrencyStore();

  const spec = calculateRestaurantCapacitySpec(concurrentDiners, selectedPlan, 'monthly');

  return (
    <div className="mt-10 bg-white/75 backdrop-blur-xl rounded-2xl border border-white/90 ring-1 ring-saffron-500/20 p-6 sm:p-8 shadow-2xl shadow-saffron-900/12 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-warm-200 pb-5">
        <div>
          <p className="font-dm text-xs font-bold uppercase tracking-[0.2em] text-saffron-700">
            Capacity &amp; Scale Estimator
          </p>
          <h3 className="font-yatra text-2xl text-warm-900 mt-1">
            Estimate Concurrency (1 to 1,000+ Diners)
          </h3>
          <p className="font-dm text-xs text-warm-700 mt-1">
            Preview monthly pricing and traffic capacity as your dining room scales.
          </p>
        </div>

        <div className="inline-flex p-1 bg-warm-100 rounded-xl border border-warm-300 shrink-0">
          {(['starter', 'pro', 'enterprise'] as const).map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() => setSelectedPlan(pid)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-dm font-bold capitalize transition-colors cursor-pointer ${
                selectedPlan === pid
                  ? 'bg-saffron-500 text-white shadow-xs'
                  : 'text-warm-700 hover:text-warm-900'
              }`}
            >
              {pid}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between text-xs font-dm font-bold text-warm-900">
            <label htmlFor="landing-concurrent-diners">Peak Concurrent Diners per Restaurant</label>
            <span className="text-base font-yatra text-saffron-600 tabular-nums">
              {spec.concurrentUsers.toLocaleString()} concurrent users
            </span>
          </div>
          <input
            id="landing-concurrent-diners"
            type="range"
            min={1}
            max={1200}
            step={25}
            value={concurrentDiners}
            onChange={(e) => setConcurrentDiners(Number(e.target.value))}
            className="w-full accent-saffron-600 cursor-pointer"
          />
          <div className="flex justify-between font-dm text-[11px] text-warm-600 tabular-nums">
            <span>1 Diner</span>
            <span>50 (Starter)</span>
            <span>250 (Pro)</span>
            <span>600 (Banquet)</span>
            <span>1,000+ (Flagship)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
            {[50, 250, 600, 1000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setConcurrentDiners(preset)}
                className={`py-2 px-3 rounded-xl border text-xs font-dm font-bold tabular-nums transition-colors cursor-pointer ${
                  concurrentDiners === preset
                    ? 'border-saffron-500 bg-saffron-100 text-saffron-800 shadow-2xs'
                    : 'border-warm-300 bg-warm-100/70 text-warm-900 hover:border-saffron-400'
                }`}
              >
                {preset} Diners
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-saffron-50/85 backdrop-blur-md border border-white/90 ring-1 ring-saffron-400/30 shadow-md shadow-saffron-900/10">
            <span className="text-[11px] font-dm font-semibold text-warm-700 block">Monthly Total</span>
            <strong className="font-yatra text-xl text-saffron-700 tabular-nums block mt-0.5">
              {formatSaasPrice(spec.totalSaaSPriceInr)}
            </strong>
            <span className="text-[10px] font-dm text-warm-700 tabular-nums">
              {spec.extraBlocksCount > 0 ? `+${spec.extraBlocksCount}×100 capacity` : 'Included in tier'}
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/75 backdrop-blur-md border border-white/90 ring-1 ring-saffron-500/20 shadow-md shadow-saffron-900/10">
            <span className="text-[11px] font-dm font-semibold text-warm-700 block">Request Quota</span>
            <strong className="font-dm text-sm font-bold text-warm-900 tabular-nums block mt-1">
              {spec.tokenBucketRpmLimit.toLocaleString()} RPM
            </strong>
            <span className="text-[10px] font-dm text-saffron-700 font-semibold tabular-nums">
              Burst {spec.tokenBucketBurstLimit}/s
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/75 backdrop-blur-md border border-white/90 ring-1 ring-saffron-500/20 shadow-md shadow-saffron-900/10">
            <span className="text-[11px] font-dm font-semibold text-warm-700 block">Write Shards</span>
            <strong className="font-dm text-sm font-bold text-warm-900 tabular-nums block mt-1">
              {spec.writeShardCount}× Active
            </strong>
            <span className="text-[10px] font-dm text-warm-700 tabular-nums">
              {spec.edgeCacheHitRatioPercent}% Edge cache
            </span>
          </div>
          <div className="p-3.5 rounded-xl bg-white/75 backdrop-blur-md border border-white/90 ring-1 ring-saffron-500/20 shadow-md shadow-saffron-900/10">
            <span className="text-[11px] font-dm font-semibold text-warm-700 block">Infra Cost</span>
            <strong className="font-dm text-sm font-bold text-warm-900 tabular-nums block mt-1">
              {formatSaasPrice(spec.estimatedCloudInfraCostInr)}
            </strong>
            <span className="text-[10px] font-dm text-saffron-600 font-semibold tabular-nums">
              {spec.estimatedGrossMarginPercent}% margin
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const LandingPricingSection: React.FC = () => {
  return (
    <>
      <section
        id="pricing"
        className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-br from-saffron-100/90 via-gold-100/85 to-crimson-100/75 border-y border-saffron-300/60 px-4 sm:px-6 lg:px-8"
      >
        <LandingAmbientBackdrop intensity="vibrant" tone="gold" />
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10 space-y-2.5">
            <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-700">
              Transparent Trial-to-Paid Pricing
            </p>
            <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 [text-wrap:balance]">
              Simple Plans That Scale from 1 to 1,000+ Concurrent Diners
            </h2>
            <p className="font-dm text-sm sm:text-base text-warm-700">
              0% commission. Start every outlet on a 14-day Trial Tier.
            </p>
            <div className="pt-3 flex justify-center">
              <LandingCurrencySwitcherBar />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            <div className="bg-white/75 backdrop-blur-xl rounded-2xl p-8 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:shadow-2xl hover:shadow-saffron-500/20 hover:ring-saffron-500/40 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-6">
              <div>
                <p className="font-dm text-xs font-bold uppercase tracking-wider text-warm-700 mb-2">Starter · 14-Day Trial</p>
                <h3 className="font-yatra text-2xl text-warm-900 mb-1">{DEFAULT_PLAN_CONFIGS.starter.name}</h3>
                <p className="font-dm text-xs text-warm-600 mb-6">{DEFAULT_PLAN_CONFIGS.starter.subtitle}</p>

                <div className="pb-6 mb-6 border-b border-warm-200">
                  <div className="flex items-baseline gap-2">
                    <LandingPlanPriceTag inrAmount={DEFAULT_PLAN_CONFIGS.starter.monthlyPrice} />
                    <span className="font-dm text-xs text-warm-600">/ mo after 14-day trial</span>
                  </div>
                  <p className="font-dm text-xs font-semibold text-saffron-700 mt-2 tabular-nums">
                    {DEFAULT_PLAN_CONFIGS.starter.concurrentUsersIncluded} concurrent diners · {DEFAULT_PLAN_CONFIGS.starter.tableLimit} tables
                  </p>
                </div>

                <ul className="space-y-3 font-dm text-xs sm:text-sm text-warm-800">
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Up to {DEFAULT_PLAN_CONFIGS.starter.tableLimit} Tables &amp; {DEFAULT_PLAN_CONFIGS.starter.dishLimit ?? 100} Dishes</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Custom Restaurant Slug &amp; Isolated Storefront</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Table Locks &amp; Thermal POS Print</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Dietary Filters &amp; Guest Feedback</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Instant 86 Stock Toggles</span></li>
                </ul>
              </div>

              <Link
                to="/register-restaurant?plan=starter"
                className="w-full text-center py-3 rounded-xl border border-saffron-300 bg-saffron-50 text-xs sm:text-sm font-bold text-warm-900 hover:bg-saffron-100 hover:border-saffron-500 transition-colors"
              >
                Start 14-Day Starter Trial
              </Link>
            </div>

            <div className="bg-gradient-to-br from-warm-900/95 via-saffron-900/95 to-crimson-900/95 backdrop-blur-xl text-white rounded-2xl p-8 border border-gold-300/60 ring-4 ring-saffron-500/25 shadow-2xl shadow-saffron-900/30 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="font-dm text-xs font-bold uppercase tracking-wider text-gold-300">Recommended</p>
                  <span className="font-dm text-xs font-semibold text-saffron-300">Most Popular</span>
                </div>
                <h3 className="font-yatra text-2xl text-white mb-1">{DEFAULT_PLAN_CONFIGS.pro.name}</h3>
                <p className="font-dm text-xs text-warm-200 mb-6">{DEFAULT_PLAN_CONFIGS.pro.subtitle}</p>

                <div className="pb-6 mb-6 border-b border-white/15">
                  <div className="flex items-baseline gap-2">
                    <LandingPlanPriceTag inrAmount={DEFAULT_PLAN_CONFIGS.pro.monthlyPrice} inverted />
                    <span className="font-dm text-xs text-warm-200">/ mo after 14-day trial</span>
                  </div>
                  <p className="font-dm text-xs font-semibold text-gold-300 mt-2 tabular-nums">
                    {DEFAULT_PLAN_CONFIGS.pro.concurrentUsersIncluded} concurrent diners · {DEFAULT_PLAN_CONFIGS.pro.tableLimit} Tables &amp; Unlimited Dishes
                  </p>
                </div>

                <ul className="space-y-3 font-dm text-xs sm:text-sm text-warm-100">
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-gold-300 shrink-0" /><span>Up to {DEFAULT_PLAN_CONFIGS.pro.tableLimit} Tables · Unlimited Dishes</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-gold-300 shrink-0" /><span>24h Occupancy, Revenue Charts &amp; CSV Export</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-gold-300 shrink-0" /><span>Daypart Scheduling &amp; Peak Heatmaps</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-gold-300 shrink-0" /><span>Shift Tracker &amp; Low-Stock Alerts</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-gold-300 shrink-0" /><span>Table Service Bell &amp; Kitchen KDS</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-gold-300 shrink-0" /><span>Bulk CSV Import &amp; Multilingual Menus</span></li>
                </ul>
              </div>

              <Link
                to="/register-restaurant?plan=pro"
                className="w-full text-center py-3 rounded-xl bg-gradient-to-r from-saffron-500 to-crimson-500 hover:from-saffron-400 hover:to-crimson-500 text-white text-xs sm:text-sm font-bold shadow-lg transition-all"
              >
                Start 14-Day Pro Trial
              </Link>
            </div>

            <div className="bg-white/75 backdrop-blur-xl rounded-2xl p-8 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:shadow-2xl hover:shadow-saffron-500/20 hover:ring-saffron-500/40 hover:-translate-y-1 transition-all flex flex-col justify-between space-y-6">
              <div>
                <p className="font-dm text-xs font-bold uppercase tracking-wider text-warm-700 mb-2">Enterprise · 14-Day Trial</p>
                <h3 className="font-yatra text-2xl text-warm-900 mb-1">{DEFAULT_PLAN_CONFIGS.enterprise.name}</h3>
                <p className="font-dm text-xs text-warm-600 mb-6">{DEFAULT_PLAN_CONFIGS.enterprise.subtitle}</p>

                <div className="pb-6 mb-6 border-b border-warm-200">
                  <div className="flex items-baseline gap-2">
                    <LandingPlanPriceTag inrAmount={DEFAULT_PLAN_CONFIGS.enterprise.monthlyPrice} />
                    <span className="font-dm text-xs text-warm-600">/ mo · {DEFAULT_PLAN_CONFIGS.enterprise.concurrentUsersIncluded}+ Diners</span>
                  </div>
                  <p className="font-dm text-xs font-semibold text-saffron-700 mt-2 tabular-nums">
                    {DEFAULT_PLAN_CONFIGS.enterprise.concurrentUsersIncluded} concurrent diners · Up to {DEFAULT_PLAN_CONFIGS.enterprise.tableLimit} Tables
                  </p>
                </div>

                <ul className="space-y-3 font-dm text-xs sm:text-sm text-warm-800">
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Up to {DEFAULT_PLAN_CONFIGS.enterprise.tableLimit} Tables &amp; Multi-Outlet Routing</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>High-Traffic Rush Protection &amp; Edge Caching</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Custom Domain Binding &amp; DNS Verify</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>Printable Menu Sheets &amp; White-Label UI</span></li>
                  <li className="flex items-center gap-2.5"><Check className="w-4 h-4 text-saffron-600 shrink-0" /><span>24/7 Priority Hospitality SLA</span></li>
                </ul>
              </div>

              <Link
                to="/register-restaurant?plan=enterprise"
                className="w-full text-center py-3 rounded-xl border border-saffron-300 bg-saffron-50 text-xs sm:text-sm font-bold text-warm-900 hover:bg-saffron-100 hover:border-saffron-500 transition-colors"
              >
                Start 14-Day Enterprise Trial
              </Link>
            </div>
          </div>

          <LandingCapacityCalculator />
        </div>
      </section>

      <section
        id="compare"
        className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-br from-gold-100/75 via-warm-50 to-saffron-100/80 px-4 sm:px-6 lg:px-8"
      >
        <LandingAmbientBackdrop intensity="subtle" tone="saffron" />
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-10 space-y-2.5">
            <p className="font-dm text-xs font-bold uppercase tracking-[0.22em] text-saffron-700">
              Tier Breakdown
            </p>
            <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 [text-wrap:balance]">
              Compare Platform Capabilities
            </h2>
            <p className="font-dm text-sm sm:text-base text-warm-600">
              Every plan includes a 14-day trial and 0% commission.
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/90 ring-1 ring-saffron-500/20 shadow-2xl shadow-saffron-900/12 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-warm-200 bg-warm-50">
                    <th className="py-5 px-6 font-dm font-bold text-warm-900 text-sm w-2/5">
                      Feature Capabilities
                    </th>
                    <th className="py-5 px-6 text-center font-dm font-bold text-warm-900 text-sm w-1/5">
                      <div>Starter Tier</div>
                      <LandingComparePriceCell inrAmount={DEFAULT_PLAN_CONFIGS.starter.monthlyPrice} suffix="/mo · 14d Trial" />
                    </th>
                    <th className="py-5 px-6 text-center font-dm font-bold text-warm-900 text-sm w-1/5 bg-saffron-50/70 border-x border-warm-200">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-saffron-600 mb-0.5">
                        Recommended
                      </div>
                      <div>Professional</div>
                      <LandingComparePriceCell inrAmount={DEFAULT_PLAN_CONFIGS.pro.monthlyPrice} suffix="/mo · 14d Trial" />
                    </th>
                    <th className="py-5 px-6 text-center font-dm font-bold text-warm-900 text-sm w-1/5">
                      <div>Enterprise</div>
                      <LandingComparePriceCell inrAmount={DEFAULT_PLAN_CONFIGS.enterprise.monthlyPrice} suffix="/mo · 14d Trial" />
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-warm-200 text-warm-800 font-dm">
                  <tr className="bg-warm-50/60">
                    <td colSpan={4} className="py-3 px-6 font-bold text-[11px] uppercase tracking-wider text-warm-600">
                      Core Catalog &amp; Capacity
                    </td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Maximum active dishes</td>
                    <td className="py-4 px-6 text-center tabular-nums font-semibold">{DEFAULT_PLAN_CONFIGS.starter.dishLimit ?? 100} Dishes</td>
                    <td className="py-4 px-6 text-center font-bold text-warm-900 bg-saffron-50/50 border-x border-warm-200">Unlimited</td>
                    <td className="py-4 px-6 text-center font-semibold">Unlimited</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Maximum dining tables</td>
                    <td className="py-4 px-6 text-center tabular-nums font-semibold">{DEFAULT_PLAN_CONFIGS.starter.tableLimit} Tables</td>
                    <td className="py-4 px-6 text-center font-bold text-warm-900 bg-saffron-50/50 border-x border-warm-200 tabular-nums">{DEFAULT_PLAN_CONFIGS.pro.tableLimit} Tables</td>
                    <td className="py-4 px-6 text-center font-semibold tabular-nums">{DEFAULT_PLAN_CONFIGS.enterprise.tableLimit} Tables</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Included concurrent diners</td>
                    <td className="py-4 px-6 text-center tabular-nums font-semibold">{DEFAULT_PLAN_CONFIGS.starter.concurrentUsersIncluded} Diners</td>
                    <td className="py-4 px-6 text-center font-bold text-warm-900 bg-saffron-50/50 border-x border-warm-200 tabular-nums">{DEFAULT_PLAN_CONFIGS.pro.concurrentUsersIncluded} Diners</td>
                    <td className="py-4 px-6 text-center font-semibold tabular-nums">{DEFAULT_PLAN_CONFIGS.enterprise.concurrentUsersIncluded}+ Diners</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Zero-App Instant QR Scans &amp; 86 Toggles</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Table Locks &amp; Thermal POS Print</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Post-Meal Guest Feedback Inbox</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>

                  <tr className="bg-warm-50/60">
                    <td colSpan={4} className="py-3 px-6 font-bold text-[11px] uppercase tracking-wider text-warm-600">
                      Operations, Analytics &amp; Staff Terminals
                    </td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Service Bell &amp; Daypart Scheduling</td>
                    <td className="py-4 px-6 text-center text-warm-400">—</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Occupancy, Revenue &amp; Heatmaps + CSV</td>
                    <td className="py-4 px-6 text-center text-warm-400">—</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Shift Tracker &amp; Low-Stock Alerts</td>
                    <td className="py-4 px-6 text-center text-warm-400">—</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Live Kitchen KDS &amp; Dispatch</td>
                    <td className="py-4 px-6 text-center text-warm-400">—</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold bg-saffron-50/50 border-x border-warm-200">✓</td>
                    <td className="py-4 px-6 text-center text-saffron-600 font-bold">✓</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Order Commission Fee</td>
                    <td className="py-4 px-6 text-center font-bold text-saffron-600 tabular-nums">0%</td>
                    <td className="py-4 px-6 text-center font-bold text-saffron-600 bg-saffron-50/50 border-x border-warm-200 tabular-nums">0%</td>
                    <td className="py-4 px-6 text-center font-bold text-saffron-600 tabular-nums">0%</td>
                  </tr>
                  <tr>
                    <td className="py-4 px-6 font-medium">Custom Domain &amp; DNS Verify</td>
                    <td className="py-4 px-6 text-center text-warm-400">—</td>
                    <td className="py-4 px-6 text-center bg-saffron-50/50 border-x border-warm-200">Included (CNAME/TXT)</td>
                    <td className="py-4 px-6 text-center font-semibold">Included + Dedicated SSL</td>
                  </tr>

                  <tr className="bg-warm-50">
                    <td className="py-5 px-6 font-bold text-warm-900">Get started today (14-Day Trial)</td>
                    <td className="py-5 px-6 text-center">
                      <Link
                        to="/register-restaurant?plan=starter"
                        className="inline-block px-4 py-2 rounded-xl border border-warm-300 text-warm-900 hover:bg-white font-semibold transition-colors"
                      >
                        Start Starter Trial
                      </Link>
                    </td>
                    <td className="py-5 px-6 text-center bg-saffron-50/50 border-x border-warm-200">
                      <Link
                        to="/register-restaurant?plan=pro"
                        className="inline-block px-4 py-2 rounded-xl bg-saffron-500 text-white hover:bg-saffron-600 font-bold transition-colors"
                      >
                        Start 14-Day Pro Trial
                      </Link>
                    </td>
                    <td className="py-5 px-6 text-center">
                      <Link
                        to="/register-restaurant?plan=enterprise"
                        className="inline-block px-4 py-2 rounded-xl border border-warm-300 text-warm-900 hover:bg-white font-semibold transition-colors"
                      >
                        Start Enterprise Trial
                      </Link>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
