import React from 'react';
import { PerformanceStressTest } from '../components/diagnostics/PerformanceStressTest';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Flame, Server, ExternalLink } from 'lucide-react';
import { FoodieBiteLogo } from '../components/common/FoodieBiteLogo';

export const PerformanceStressTestPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-parchment pb-20 select-none">
      
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gold/30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Admin Panel</span>
            </Link>

            <Link to="/" className="flex items-center">
              <FoodieBiteLogo size="sm" showTagline={false} />
            </Link>

            <div className="hidden sm:block h-5 w-px bg-stone-300" />
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-stone-600">
              <Flame className="w-4 h-4 text-amber-600" />
              <span>Concurrency & High-Load Auditor</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/diagnostics"
              className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/15 text-charcoal border border-gold/30 text-xs font-dm font-semibold transition-all"
            >
              System Health
            </Link>
            <Link
              to="/kitchen-kds"
              className="px-3 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all shadow-xs flex items-center gap-1"
            >
              <span>Live KDS</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        
        {/* Intro Banner */}
        <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-amber-800">
              Platform Engineering Reliability
            </span>
            <h1 className="font-yatra text-2xl text-charcoal">
              High Concurrent Table Ordering Stress Test
            </h1>
            <p className="text-xs font-dm text-charcoal/70 max-w-2xl leading-relaxed">
              Execute controlled high-velocity simulated diner traffic spikes against the live backend API. Measures latency percentiles, throughput rates, and validates that rate-limiting and crash boundaries operate under peak load.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-white border border-gold/40 text-xs font-dm font-bold text-forest shadow-2xs flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span>Sentry Telemetry Enabled</span>
            </span>
          </div>
        </div>

        {/* The Stress Test Component */}
        <PerformanceStressTest />

      </main>
    </div>
  );
};
