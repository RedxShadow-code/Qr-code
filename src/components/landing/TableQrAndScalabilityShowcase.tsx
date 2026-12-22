import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Layers,
  ShieldCheck,
  Building2,
  Zap,
  ArrowRight,
  Store,
} from 'lucide-react';
import { generateQrDataUrl, buildQrTargetUrl } from '../../utils/qrUtils';
import { useOptionalMenu } from '../../context/MenuContext';
import { UNIFIED_COLOR_SCALES } from '../../styles/themeColors';
import { LandingAmbientBackdrop } from './LandingAmbientBackdrop';

interface DemoTable {
  id: string;
  number: string;
  floor: string;
  seats: number;
  themeColor: string;
  themeName: string;
}

const DEMO_TABLES: DemoTable[] = [
  { id: 't-01', number: '01', floor: 'Main Dining Hall', seats: 4, themeColor: UNIFIED_COLOR_SCALES.saffron[600], themeName: 'Royal Saffron' },
  { id: 't-04', number: '04', floor: 'Royal Verandah', seats: 6, themeColor: UNIFIED_COLOR_SCALES.warm[900], themeName: 'Espresso Charcoal' },
  { id: 't-09', number: '09', floor: 'Rooftop Courtyard', seats: 4, themeColor: UNIFIED_COLOR_SCALES.saffron[700], themeName: 'Spiced Terracotta' },
  { id: 't-15', number: 'VIP-01', floor: 'Maharaja Banquet', seats: 12, themeColor: UNIFIED_COLOR_SCALES.gold[700], themeName: 'Antique Brass' },
];

export const TableQrAndScalabilityShowcase: React.FC = () => {
  const menuCtx = useOptionalMenu();
  const availableTenants = useMemo(
    () => (menuCtx?.tenants && menuCtx.tenants.length > 0 ? menuCtx.tenants.slice(0, 4) : []),
    [menuCtx?.tenants]
  );

  const [selectedTenantSlug, setSelectedTenantSlug] = useState<string>('sri-harivansh');
  const selectedTenant = useMemo(
    () => availableTenants.find((t) => t.slug === selectedTenantSlug) || availableTenants[0] || null,
    [availableTenants, selectedTenantSlug]
  );

  const tenantTables: DemoTable[] = useMemo(() => {
    if (!selectedTenant || !selectedTenant.floors || selectedTenant.floors.length === 0) {
      return DEMO_TABLES;
    }
    const rawAccent = selectedTenant.websiteConfig?.primaryColor || UNIFIED_COLOR_SCALES.saffron[600];
    const accent = /^#(059669|1E3D2F|132E22|2D5A43|15803D|0D9488)$/i.test(rawAccent)
      ? UNIFIED_COLOR_SCALES.saffron[600]
      : rawAccent;
    const derived: DemoTable[] = [];
    for (const floor of selectedTenant.floors) {
      for (const tbl of floor.tables || []) {
        derived.push({
          id: `${selectedTenant.slug}-${floor.id}-${tbl}`,
          number: tbl,
          floor: floor.name || 'Main Floor',
          seats: 4,
          themeColor: accent,
          themeName: selectedTenant.name,
        });
        if (derived.length >= 4) break;
      }
      if (derived.length >= 4) break;
    }
    return derived.length > 0 ? derived : DEMO_TABLES;
  }, [selectedTenant]);

  const [selectedTableIndex, setSelectedTableIndex] = useState<number>(0);
  const selectedTable = tenantTables[selectedTableIndex % tenantTables.length] || DEMO_TABLES[0];
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  // Scalability Calculator State
  const [tableCount, setTableCount] = useState<number>(30);
  const [turnoverPerDay, setTurnoverPerDay] = useState<number>(4);
  const avgGuestsPerTable = 3.5;

  const tenantSlugForQr = selectedTenant?.slug || 'sri-harivansh';
  const tenantDisplayName = selectedTenant?.name || 'Sri Harivansh Kitchens';
  const tenantDisplayTagline = selectedTenant?.tagline || 'Multi-Tenant QR Menu · Instant Service';
  const brandedBaseUrl = buildQrTargetUrl({ route: 'menu', tenant: tenantSlugForQr }).split('/menu')[0];

  const workingTableUrl = buildQrTargetUrl({
    route: 'menu',
    tenant: tenantSlugForQr,
    tableNumber: selectedTable.number,
    floor: selectedTable.floor,
    source: 'interactive_landing_demo',
    baseUrl: brandedBaseUrl,
  });

  useEffect(() => {
    let active = true;
    setIsGenerating(true);

    generateQrDataUrl(workingTableUrl, {
      color: selectedTable.themeColor,
      bgColor: '#FFFFFF',
      width: 480,
      margin: 2,
      errorCorrectionLevel: 'H',
    })
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Failed generating demo QR:', err);
        if (active) setIsGenerating(false);
      });

    return () => {
      active = false;
    };
  }, [workingTableUrl, selectedTable]);

  const dailyGuests = Math.round(tableCount * turnoverPerDay * avgGuestsPerTable);
  const monthlyGuests = dailyGuests * 30;
  const paperMenuSavings = Math.round(tableCount * 120 + 2500);
  const peakScansPerMin = Math.round(tableCount * 2.8);

  return (
    <section className="relative overflow-hidden py-16 sm:py-20 bg-gradient-to-br from-saffron-100/90 via-warm-50 to-gold-100/85 border-b border-saffron-300/60 px-4 sm:px-6 lg:px-8">
      <LandingAmbientBackdrop intensity="vibrant" tone="saffron" />
      <div className="relative z-10 max-w-7xl mx-auto space-y-16">
      {/* ============================================================= */}
      {/* PART A: TABLE QR GENERATOR & PHYSICAL DEPLOYMENT BREAKDOWN    */}
      {/* ============================================================= */}
      <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/90 ring-1 ring-saffron-500/20 p-6 sm:p-10 shadow-2xl shadow-saffron-900/12">
        <div className="max-w-2xl mb-8 space-y-2.5">
          <p className="font-dm text-xs font-bold uppercase tracking-[0.2em] text-saffron-700">
            Table Standees · 300 DPI &amp; Thermal Print
          </p>
          <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 leading-tight [text-wrap:balance]">
            Print-Ready Table QR Standees Built In
          </h2>
          <p className="font-dm text-sm text-warm-700 leading-relaxed">
            Set up dining zones, control table locks, and print 300 DPI standees or 80mm thermal slips.
          </p>
        </div>

        {/* 4-Step Editorial Deployment Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 py-5 border-y border-warm-200 mb-8">
          <div className="space-y-1">
            <span className="font-dm text-xs font-bold text-saffron-600 tabular-nums">01.</span>
            <h3 className="font-dm font-bold text-sm text-warm-900">Define Floors</h3>
            <p className="font-dm text-xs text-warm-600 leading-relaxed">
              Group tables across halls, rooftops, and patios.
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-dm text-xs font-bold text-saffron-600 tabular-nums">02.</span>
            <h3 className="font-dm font-bold text-sm text-warm-900">Generate QRs</h3>
            <p className="font-dm text-xs text-warm-600 leading-relaxed">
              Each code binds directly to its outlet and table ID.
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-dm text-xs font-bold text-saffron-600 tabular-nums">03.</span>
            <h3 className="font-dm font-bold text-sm text-warm-900">Print Standees</h3>
            <p className="font-dm text-xs text-warm-600 leading-relaxed">
              Export 300 DPI table cards or 80mm thermal labels.
            </p>
          </div>
          <div className="space-y-1">
            <span className="font-dm text-xs font-bold text-saffron-600 tabular-nums">04.</span>
            <h3 className="font-dm font-bold text-sm text-warm-900">Lock Tables Live</h3>
            <p className="font-dm text-xs text-warm-600 leading-relaxed">
              Pause inactive or reserved tables anytime.
            </p>
          </div>
        </div>

        {/* Interactive Table QR Standee Previewer */}
        <div className="bg-gradient-to-br from-saffron-100/65 via-white/70 to-gold-100/65 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-white/85 ring-1 ring-saffron-400/25 shadow-lg shadow-saffron-900/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Outlet + Table Selection & Live Destination URL */}
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-1.5">
                <p className="font-dm text-xs font-bold uppercase tracking-[0.18em] text-saffron-600">
                  Live QR Preview
                </p>
                <h3 className="font-yatra text-2xl sm:text-3xl text-warm-900 leading-tight">
                  Test Branded Table Standees
                </h3>
                <p className="font-dm text-sm text-warm-600 leading-relaxed">
                  Pick an outlet and table to test its scoped QR menu link.
                </p>
              </div>

              {availableTenants.length > 1 && (
                <div className="space-y-1.5">
                  <span className="block font-dm text-[11px] font-bold uppercase tracking-wider text-warm-600">
                    Restaurant Outlet
                  </span>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Select restaurant outlet">
                    {availableTenants.map((tenant) => {
                      const active = tenant.slug === tenantSlugForQr;
                      return (
                        <button
                          key={tenant.slug}
                          type="button"
                          aria-pressed={active}
                          onClick={() => {
                            setSelectedTenantSlug(tenant.slug);
                            setSelectedTableIndex(0);
                          }}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-dm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-warm-900 text-white border-warm-900 shadow-2xs'
                              : 'bg-white text-warm-900 border-warm-200 hover:bg-warm-100'
                          }`}
                        >
                          {tenant.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="group" aria-label="Select demo dining table">
                {tenantTables.map((tbl, idx) => {
                  const isSelected = selectedTable.id === tbl.id;
                  return (
                    <button
                      key={tbl.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedTableIndex(idx)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-warm-900 text-white border-warm-900 shadow-xs font-bold'
                          : 'bg-white hover:bg-warm-100 text-warm-900 border-warm-200 font-medium'
                      }`}
                    >
                      <div className="text-[11px] opacity-75 truncate">{tbl.floor}</div>
                      <div className="text-sm font-bold tabular-nums mt-0.5">Table {tbl.number}</div>
                      <div className="text-[11px] opacity-75 tabular-nums">{tbl.seats} Seats</div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3.5 rounded-xl bg-white/80 backdrop-blur-sm border border-white/90 ring-1 ring-saffron-500/15 shadow-sm space-y-1">
                <span className="block font-dm text-[11px] font-bold uppercase tracking-wider text-warm-600">
                  Destination URL
                </span>
                <div className="font-mono text-xs text-saffron-700 font-semibold truncate">
                  {workingTableUrl}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={workingTableUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-dm font-bold text-white bg-saffron-500 hover:bg-saffron-600 shadow-xs transition-colors text-xs sm:text-sm whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>Open Menu · Table {selectedTable.number}</span>
                </a>

                <Link
                  to="/admin?preview=sandbox"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-dm font-semibold text-warm-900 bg-white hover:bg-warm-100 border border-warm-300 transition-colors text-xs sm:text-sm whitespace-nowrap shrink-0"
                >
                  <Store className="w-4 h-4 text-saffron-600 shrink-0" />
                  <span>Inspect QR Suite Sandbox</span>
                </Link>
              </div>
            </div>

            {/* Right: Physical Standee Card Preview */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-[290px] bg-white/90 backdrop-blur-xl text-warm-900 rounded-2xl p-6 border border-white ring-1 ring-gold-400/45 shadow-2xl shadow-saffron-900/15 text-center space-y-4">
                <div className="space-y-1">
                  <p className="font-dm text-[11px] font-bold uppercase tracking-[0.2em] text-saffron-600 truncate">
                    {tenantDisplayName}
                  </p>
                  <p className="font-cormorant italic text-sm text-warm-600 truncate">
                    {tenantDisplayTagline}
                  </p>
                </div>

                <div className="py-1 border-y border-warm-200 font-dm text-xs font-bold tracking-[0.2em] text-warm-900 uppercase tabular-nums">
                  Table {selectedTable.number} · {selectedTable.floor}
                </div>

                <div className="bg-warm-50 p-3 rounded-xl border border-warm-200 flex items-center justify-center min-h-[168px]">
                  {isGenerating ? (
                    <span className="font-dm text-xs text-warm-600">Generating QR...</span>
                  ) : qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`Table ${selectedTable.number} QR Code`}
                      className="w-40 h-40 object-contain mx-auto"
                    />
                  ) : null}
                </div>

                <p className="font-dm text-xs text-warm-600 leading-snug">
                  Scan with phone camera to view the menu.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================= */}
      {/* PART B: MULTI-TENANT CAPACITY & INTERACTIVE CALCULATOR        */}
      {/* ============================================================= */}
      <div className="space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p className="font-dm text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">
            Scale &amp; Speed
          </p>
          <h2 className="font-yatra text-3xl sm:text-4xl text-warm-900 leading-tight [text-wrap:balance]">
            Built for Cafés and High-Volume Banquet Halls
          </h2>
          <p className="font-dm text-sm text-warm-600 leading-relaxed">
            Fast mobile loading even during packed weekend dining rushes.
          </p>
        </div>

        {/* 4 Clean Scale Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/40 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all space-y-2">
            <div className="w-10 h-10 rounded-xl bg-saffron-100 text-saffron-700 flex items-center justify-center group-hover:bg-saffron-500 group-hover:text-white transition-colors">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="font-yatra text-2xl text-warm-900 tabular-nums pt-1">Unlimited</div>
            <h3 className="font-dm text-sm font-bold text-warm-900">Outlets</h3>
            <p className="font-dm text-xs text-warm-700 leading-relaxed">
              Separate catalogs, staff logins, and custom links per location.
            </p>
          </div>

          <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-crimson-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-crimson-500/40 hover:shadow-2xl hover:shadow-crimson-500/15 hover:-translate-y-1.5 transition-all space-y-2">
            <div className="w-10 h-10 rounded-xl bg-crimson-100 text-crimson-700 flex items-center justify-center group-hover:bg-crimson-500 group-hover:text-white transition-colors">
              <Zap className="w-5 h-5" />
            </div>
            <div className="font-yatra text-2xl text-warm-900 tabular-nums pt-1">10,000+ / sec</div>
            <h3 className="font-dm text-sm font-bold text-warm-900">Concurrent Scans</h3>
            <p className="font-dm text-xs text-warm-700 leading-relaxed">
              Edge-cached menus open instantaneously at peak hours.
            </p>
          </div>

          <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-gold-500/25 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-gold-500/45 hover:shadow-2xl hover:shadow-gold-500/20 hover:-translate-y-1.5 transition-all space-y-2">
            <div className="w-10 h-10 rounded-xl bg-gold-100 text-gold-700 flex items-center justify-center group-hover:bg-gold-500 group-hover:text-white transition-colors">
              <Layers className="w-5 h-5" />
            </div>
            <div className="font-yatra text-2xl text-warm-900 tabular-nums pt-1">5 to 500+</div>
            <h3 className="font-dm text-sm font-bold text-warm-900">Tables per Outlet</h3>
            <p className="font-dm text-xs text-warm-700 leading-relaxed">
              Scales from boutique rooms to multi-floor banquet venues.
            </p>
          </div>

          <div className="group bg-white/75 backdrop-blur-xl rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-500/20 shadow-xl shadow-saffron-900/10 hover:bg-white/90 hover:ring-saffron-500/40 hover:shadow-2xl hover:shadow-saffron-500/20 hover:-translate-y-1.5 transition-all space-y-2">
            <div className="w-10 h-10 rounded-xl bg-saffron-100 text-saffron-700 flex items-center justify-center group-hover:bg-saffron-600 group-hover:text-white transition-colors">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="font-yatra text-2xl text-warm-900 tabular-nums pt-1">99.98%</div>
            <h3 className="font-dm text-sm font-bold text-warm-900">Offline Resilience</h3>
            <p className="font-dm text-xs text-warm-700 leading-relaxed">
              Cached browsing continues smoothly even on weak Wi-Fi.
            </p>
          </div>
        </div>

        {/* Interactive Dining Room Capacity Calculator */}
        <div className="bg-white/75 backdrop-blur-xl rounded-2xl border border-white/90 ring-1 ring-saffron-500/20 p-6 sm:p-10 shadow-2xl shadow-saffron-900/12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-1">
                <p className="font-dm text-xs font-bold uppercase tracking-[0.2em] text-saffron-600">
                  Print Savings Estimator
                </p>
                <h3 className="font-yatra text-2xl sm:text-3xl text-warm-900">
                  Estimate Your Monthly Throughput
                </h3>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between font-dm text-xs font-bold text-warm-900">
                  <label htmlFor="capacity-tables-range">Number of Dining Tables</label>
                  <span className="text-saffron-600 tabular-nums text-sm">{tableCount} Tables</span>
                </div>
                <input
                  id="capacity-tables-range"
                  type="range"
                  min="5"
                  max="150"
                  step="5"
                  value={tableCount}
                  onChange={(e) => setTableCount(Number(e.target.value))}
                  className="w-full accent-[#C85D1A] cursor-pointer"
                />
                <div className="flex justify-between font-dm text-[11px] text-warm-600 tabular-nums">
                  <span>5 (Cafe)</span>
                  <span>50 (Full Dining)</span>
                  <span>150+ (Banquet)</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between font-dm text-xs font-bold text-warm-900">
                  <label htmlFor="capacity-turnover-range">Daily Table Turnover</label>
                  <span className="text-warm-900 tabular-nums text-sm">{turnoverPerDay} Seatings / Day</span>
                </div>
                <input
                  id="capacity-turnover-range"
                  type="range"
                  min="1"
                  max="8"
                  step="1"
                  value={turnoverPerDay}
                  onChange={(e) => setTurnoverPerDay(Number(e.target.value))}
                  className="w-full accent-[#1F1A15] cursor-pointer"
                />
                <div className="flex justify-between font-dm text-[11px] text-warm-600 tabular-nums">
                  <span>1 seating</span>
                  <span>4 seatings</span>
                  <span>8 seatings</span>
                </div>
              </div>
            </div>

            {/* Output Summary Panel */}
            <div className="lg:col-span-5 bg-gradient-to-br from-saffron-50/80 via-white/80 to-gold-50/80 backdrop-blur-md rounded-2xl p-6 border border-white/90 ring-1 ring-saffron-400/25 shadow-lg shadow-saffron-900/10 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-0.5">
                  <span className="font-dm text-xs text-warm-600 block">Daily Diners</span>
                  <div className="font-yatra text-2xl text-warm-900 tabular-nums">
                    {dailyGuests.toLocaleString()}
                  </div>
                  <span className="font-dm text-[11px] text-saffron-600 font-semibold tabular-nums">
                    ~{monthlyGuests.toLocaleString()} / mo
                  </span>
                </div>

                <div className="space-y-0.5">
                  <span className="font-dm text-xs text-warm-600 block">Print Savings</span>
                  <div className="font-yatra text-2xl text-saffron-600 tabular-nums">
                    ₹{paperMenuSavings.toLocaleString()}
                  </div>
                  <span className="font-dm text-[11px] text-warm-600">per month est.</span>
                </div>

                <div className="space-y-0.5 pt-2 border-t border-warm-200">
                  <span className="font-dm text-xs text-warm-600 block">Peak Scan Burst</span>
                  <div className="font-dm text-lg font-bold text-warm-900 tabular-nums">
                    {peakScansPerMin} / min
                  </div>
                </div>

                <div className="space-y-0.5 pt-2 border-t border-warm-200">
                  <span className="font-dm text-xs text-warm-600 block">KDS Sync Latency</span>
                  <div className="font-dm text-lg font-bold text-warm-900 tabular-nums">
                    &lt; 1 sec
                  </div>
                </div>
              </div>

              <Link
                to="/register-restaurant"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-dm font-bold text-white bg-saffron-500 hover:bg-saffron-600 text-xs sm:text-sm transition-colors"
              >
                <span>Start 14-Day Trial for {tableCount} Tables</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
};
