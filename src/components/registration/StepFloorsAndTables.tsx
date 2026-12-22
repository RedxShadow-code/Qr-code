import React from 'react';
import { Building2, ArrowRight, ArrowLeft, UtensilsCrossed, Sparkles } from 'lucide-react';

interface StepFloorsAndTablesProps {
  tableCount: number;
  concurrentUsersLimit?: number;
  includeRooftop: boolean;
  includeOutdoor: boolean;
  includeVipCabana: boolean;
  currencySymbol: string;
  orderWorkflow: 'view_only' | 'whatsapp' | 'live_kds';
  preloadStarterMenu: boolean;
  onTableCountChange: (val: number) => void;
  onConcurrentUsersLimitChange?: (val: number) => void;
  onIncludeRooftopChange: (val: boolean) => void;
  onIncludeOutdoorChange: (val: boolean) => void;
  onIncludeVipCabanaChange: (val: boolean) => void;
  onCurrencySymbolChange: (val: string) => void;
  onOrderWorkflowChange: (val: 'view_only' | 'whatsapp' | 'live_kds') => void;
  onPreloadStarterMenuChange: (val: boolean) => void;
  onPrev: () => void;
  onNext: () => void;
}

export const StepFloorsAndTables: React.FC<StepFloorsAndTablesProps> = ({
  tableCount,
  concurrentUsersLimit = 250,
  includeRooftop,
  includeOutdoor,
  includeVipCabana,
  currencySymbol,
  orderWorkflow,
  preloadStarterMenu,
  onTableCountChange,
  onConcurrentUsersLimitChange,
  onIncludeRooftopChange,
  onIncludeOutdoorChange,
  onIncludeVipCabanaChange,
  onCurrencySymbolChange,
  onOrderWorkflowChange,
  onPreloadStarterMenuChange,
  onPrev,
  onNext
}) => {
  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gold/30 shadow-xs space-y-6">
      <div className="border-b border-gold/20 pb-5 flex items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-dm font-bold uppercase tracking-[0.2em] text-saffron-dark block mb-1">
            04 · Dining Capacity & Workflow
          </span>
          <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
            Tables, Seating & Workflow
          </h2>
          <p className="font-dm text-xs sm:text-sm text-charcoal/70 mt-1.5">
            Configure your dining sections, table count, pricing currency, and ordering workflow.
          </p>
        </div>
        <span className="hidden sm:inline-block text-xs font-dm font-bold text-forest tabular-nums shrink-0">
          Step 4 of 5
        </span>
      </div>

      <div className="space-y-6">
        {/* Table Count Selector */}
        <div className="p-5 bg-parchment-light rounded-2xl border border-gold/25 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                Total Dining Tables
              </label>
              <span className="text-[11px] font-dm text-muted">
                Unique QR codes are provisioned for every table
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={100}
                value={tableCount}
                onChange={(e) => onTableCountChange(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))}
                className="w-16 px-2.5 py-1.5 bg-white border border-forest/35 rounded-xl text-center font-dm font-bold text-forest-dark text-base tabular-nums focus:outline-none"
              />
              <span className="text-xs font-dm font-bold text-forest-dark">Tables</span>
            </div>
          </div>

          <input
            type="range"
            min={4}
            max={60}
            step={2}
            value={tableCount}
            onChange={(e) => onTableCountChange(parseInt(e.target.value))}
            className="w-full accent-forest cursor-pointer"
          />

          <div className="flex justify-between text-[10px] font-dm text-charcoal/60 tabular-nums">
            <span>4 Tables (Bistro)</span>
            <span>16 Tables (Medium Hall)</span>
            <span>32 Tables (Large Dining)</span>
            <span>60+ Tables (Palace)</span>
          </div>
        </div>

        {/* Peak Concurrent Diners Capacity Selector (1 to 1,000+ diners) */}
        {onConcurrentUsersLimitChange && (
          <div className="p-5 bg-parchment-light rounded-2xl border border-gold/25 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                  Peak Concurrent Diners Quota
                </label>
                <span className="text-[11px] font-dm text-muted">
                  Customizes your Token Bucket RPM ceiling &amp; write-sharded order queue (1 to 1,000+)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={1500}
                  step={10}
                  value={concurrentUsersLimit}
                  onChange={(e) => onConcurrentUsersLimitChange(Math.max(10, Math.min(1500, parseInt(e.target.value) || 50)))}
                  className="w-20 px-2.5 py-1.5 bg-white border border-forest/35 rounded-xl text-center font-dm font-bold text-forest-dark text-base tabular-nums focus:outline-none"
                />
                <span className="text-xs font-dm font-bold text-forest-dark">Diners</span>
              </div>
            </div>

            <input
              type="range"
              min={10}
              max={1200}
              step={25}
              value={concurrentUsersLimit}
              onChange={(e) => onConcurrentUsersLimitChange(parseInt(e.target.value))}
              className="w-full accent-forest cursor-pointer"
            />

            <div className="flex flex-wrap gap-2">
              {[50, 250, 600, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onConcurrentUsersLimitChange(preset)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-dm font-bold border transition-colors cursor-pointer tabular-nums ${
                    concurrentUsersLimit === preset
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white border-gold/30 text-charcoal hover:border-forest/40'
                  }`}
                >
                  {preset} Concurrent Diners
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Floor & Seating Zones */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2.5">
            Active Dining Sections & Floor Zones
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Main Hall */}
            <div className="p-3.5 rounded-2xl border-2 border-forest bg-forest/5 flex items-start gap-2.5">
              <span className="w-4 h-4 rounded-full bg-forest text-white flex items-center justify-center text-[10px] mt-0.5 shrink-0 font-bold">
                ✓
              </span>
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">Main Dining Hall</span>
                <span className="text-[11px] font-dm text-charcoal/70 block mt-0.5">Primary ground seating</span>
                <span className="text-[10px] font-dm text-forest font-bold tabular-nums block mt-1">
                  01 to {String(Math.min(12, tableCount)).padStart(2, '0')}
                </span>
              </div>
            </div>

            {/* Rooftop */}
            <label
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                includeRooftop ? 'bg-forest/5 border-forest' : 'bg-parchment-light border-gold/25 opacity-75'
              }`}
            >
              <input
                type="checkbox"
                checked={includeRooftop}
                onChange={(e) => onIncludeRooftopChange(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-forest cursor-pointer"
              />
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">Rooftop Sky Terrace</span>
                <span className="text-[11px] font-dm text-charcoal/70 block mt-0.5">Open air view</span>
                <span className="text-[10px] font-dm text-muted tabular-nums block mt-1">RT-01 to RT-04</span>
              </div>
            </label>

            {/* Outdoor Lawn */}
            <label
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                includeOutdoor ? 'bg-forest/5 border-forest' : 'bg-parchment-light border-gold/25 opacity-75'
              }`}
            >
              <input
                type="checkbox"
                checked={includeOutdoor}
                onChange={(e) => onIncludeOutdoorChange(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-forest cursor-pointer"
              />
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">Garden Lawn & Patio</span>
                <span className="text-[11px] font-dm text-charcoal/70 block mt-0.5">Outdoor dining</span>
                <span className="text-[10px] font-dm text-muted tabular-nums block mt-1">P-01 to P-04</span>
              </div>
            </label>

            {/* VIP Cabana / Banquet */}
            <label
              className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-2.5 ${
                includeVipCabana ? 'bg-forest/5 border-forest' : 'bg-parchment-light border-gold/25 opacity-75'
              }`}
            >
              <input
                type="checkbox"
                checked={includeVipCabana}
                onChange={(e) => onIncludeVipCabanaChange(e.target.checked)}
                className="w-4 h-4 mt-0.5 accent-forest cursor-pointer"
              />
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">VIP AC Cabana</span>
                <span className="text-[11px] font-dm text-charcoal/70 block mt-0.5">Private celebration</span>
                <span className="text-[10px] font-dm text-muted tabular-nums block mt-1">VIP-01 to VIP-04</span>
              </div>
            </label>
          </div>
        </div>

        {/* Currency Selection */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2">
            Pricing Currency Symbol
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { symbol: '₹', label: 'INR (₹ Indian Rupee)' },
              { symbol: '$', label: 'USD ($ US Dollar)' },
              { symbol: '€', label: 'EUR (€ Euro)' },
              { symbol: '£', label: 'GBP (£ British Pound)' },
            ].map((c) => (
              <button
                key={c.symbol}
                type="button"
                onClick={() => onCurrencySymbolChange(c.symbol)}
                className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold border transition-all cursor-pointer ${
                  currencySymbol === c.symbol
                    ? 'bg-forest text-white border-forest'
                    : 'bg-parchment-light border-gold/30 text-charcoal hover:border-forest/40'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Guest Order Workflow Mode */}
        <div>
          <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider mb-2.5">
            Customer Ordering Workflow
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                id: 'view_only',
                title: 'Digital Menu Only',
                badge: 'v1 Recommended',
                desc: 'Guests scan & browse your contact-free digital menu and use the Waiter Call bell.',
              },
              {
                id: 'whatsapp',
                title: 'WhatsApp Cart Order',
                badge: 'Optional Direct Chat',
                desc: 'Guests build a cart on phone and send order notes directly to your WhatsApp.',
              },
              {
                id: 'live_kds',
                title: 'Live Kitchen KDS Stream',
                badge: 'v2 / Pro Ops',
                desc: 'Orders stream to your Kitchen Display Screen with audio chimes (upgradable anytime).',
              },
            ].map((wf) => (
              <button
                type="button"
                key={wf.id}
                onClick={() => onOrderWorkflowChange(wf.id as any)}
                className={`p-4 rounded-2xl border text-left cursor-pointer transition-all ${
                  orderWorkflow === wf.id
                    ? 'border-2 border-forest bg-forest/5'
                    : 'border-gold/30 bg-parchment-light hover:border-gold/60'
                }`}
              >
                <span className="text-[10px] font-dm font-bold uppercase tracking-wider text-saffron-dark block mb-1">
                  {wf.badge}
                </span>
                <span className="text-xs font-dm font-bold text-forest-dark block mb-1">{wf.title}</span>
                <p className="text-[11px] font-dm text-charcoal/70 leading-relaxed">{wf.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Pre-load Starter Menu items */}
        <div className="p-4 bg-parchment-light border border-saffron/30 rounded-2xl flex items-start gap-3">
          <input
            type="checkbox"
            id="preload-menu-checkbox"
            checked={preloadStarterMenu}
            onChange={(e) => onPreloadStarterMenuChange(e.target.checked)}
            className="w-5 h-5 mt-0.5 accent-forest cursor-pointer"
          />
          <label htmlFor="preload-menu-checkbox" className="cursor-pointer">
            <span className="text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Pre-load Starter Menu Catalog (Recommended)</span>
            </span>
            <span className="text-[11px] font-dm text-charcoal/75 block mt-0.5 leading-relaxed">
              Automatically seeds your catalog with 10+ authentic dishes, descriptions, prices in {currencySymbol}, and curated food photography. Edit or delete anytime in Menu Builder.
            </span>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-between pt-5 border-t border-gold/20">
        <button
          type="button"
          onClick={onPrev}
          className="px-5 py-2.5 rounded-xl border border-gold/35 hover:bg-parchment-light text-charcoal text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-charcoal/60" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="px-7 py-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer shadow-xs"
        >
          <span>Continue to Subscription Plan</span>
          <ArrowRight className="w-4 h-4 text-saffron" />
        </button>
      </div>
    </div>
  );
};
