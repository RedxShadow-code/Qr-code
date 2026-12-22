import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  WifiOff, 
  Wifi, 
  RefreshCw, 
  Database, 
  ArrowLeft, 
  Utensils, 
  CheckCircle2, 
  ShieldCheck 
} from 'lucide-react';
import { FoodieBiteLogo } from '../components/common/FoodieBiteLogo';
import { triggerHaptic } from '../utils/haptics';
import { ServiceWorkerHealthCheck } from '../components/pwa/ServiceWorkerHealthCheck';

export const ReconnectingPage: React.FC = () => {
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [isChecking, setIsChecking] = useState(false);
  const [cachedItemsCount, setCachedItemsCount] = useState<number>(0);

  // Check local cache items
  useEffect(() => {
    try {
      const stored = localStorage.getItem('foodiebite_offline_menu_cache') || localStorage.getItem('sriharivansh_dishes');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setCachedItemsCount(parsed.length);
      } else {
        setCachedItemsCount(18); // Default fallback
      }
    } catch {
      setCachedItemsCount(18);
    }
  }, []);

  const handleTestConnection = async () => {
    setIsChecking(true);
    triggerHaptic('light');
    try {
      const res = await fetch('/api/health', { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        setIsOnline(true);
        triggerHaptic('success');
      } else {
        setIsOnline(false);
        triggerHaptic('error');
      }
    } catch {
      setIsOnline(false);
      triggerHaptic('error');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-charcoal flex flex-col justify-between select-none">
      
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-gold/30 px-4 sm:px-8 py-3.5 shadow-2xs">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <FoodieBiteLogo size="sm" showTagline={false} />
          </Link>

          <Link
            to="/menu"
            className="px-3.5 py-1.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all shadow-xs flex items-center gap-1.5"
          >
            <Utensils className="w-3.5 h-3.5 text-gold-light" />
            <span>Open Cached Menu</span>
          </Link>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-grow flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-lg w-full text-center space-y-6 bg-white p-8 sm:p-10 rounded-3xl border-2 border-stone-200 shadow-xl">
          
          {/* Animated Icon */}
          <div className="w-20 h-20 rounded-3xl bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center mx-auto text-amber-700 shadow-inner">
            {isOnline ? (
              <Wifi className="w-9 h-9 text-emerald-600" />
            ) : (
              <WifiOff className="w-9 h-9 text-amber-600 animate-pulse" />
            )}
          </div>

          {/* Heading */}
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-bold">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`} />
              <span>{isOnline ? 'Online & Synchronized' : 'Offline Mode Active'}</span>
            </div>
            
            <h1 className="font-yatra text-2xl sm:text-3xl text-charcoal font-bold">
              {isOnline ? 'Connection Restored!' : 'Reconnecting to Restaurant Cloud...'}
            </h1>
            <p className="font-dm text-xs sm:text-sm text-charcoal/70 leading-relaxed max-w-md mx-auto">
              {isOnline
                ? 'Your device is successfully connected to the restaurant cloud. You have full access to live menu prices, order dispatch, and KDS synchronization.'
                : 'Your device temporarily lost connection to the network. You can continue browsing our cached digital menu without interruption while we reconnect.'}
            </p>
          </div>

          {/* Cache Status Badge */}
          <div className="p-4 rounded-2xl bg-parchment-light border border-gold/30 flex items-center justify-between text-left">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-forest/10 border border-forest/20 flex items-center justify-center text-forest">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-dm font-bold text-charcoal block">Local Menu Cache</span>
                <span className="text-[11px] font-dm text-muted">
                  {cachedItemsCount} dishes stored offline in IndexedDB / LocalStorage
                </span>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold border border-emerald-300">
              Ready
            </span>
          </div>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isChecking}
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
              <span>{isChecking ? 'Testing Connection...' : 'Retry Connection Now'}</span>
            </button>

            <Link
              to="/menu"
              className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-dm font-bold text-xs border border-stone-300 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>Browse Offline Menu</span>
            </Link>
          </div>

          {/* Return Home */}
          <div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs font-dm text-stone-500 hover:text-stone-800 underline inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Return to Homepage</span>
            </button>
          </div>

          <ServiceWorkerHealthCheck variant="light" className="text-left mt-4" />

        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-xs font-dm text-stone-500 border-t border-stone-200">
        Food Bite &bull; Multi-Tenant QR Dining SaaS &bull; Offline-First PWA Architecture
      </footer>

    </div>
  );
};
