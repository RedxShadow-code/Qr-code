import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface PwaConnectionStatusProps {
  /**
   * Theme styling:
   * - 'dark': for high-contrast KDS terminals and dark surfaces (e.g., Kitchen KDS)
   * - 'light': for parchment/white dashboard interfaces
   * - 'subtle': minimal floating pill or inline ribbon
   */
  variant?: 'dark' | 'light' | 'subtle';
  /**
   * Custom message for offline state
   */
  offlineMessage?: string;
  /**
   * Optional custom position class (default: sticky top-0 z-50)
   */
  className?: string;
}

export const PwaConnectionStatus: React.FC<PwaConnectionStatusProps> = ({
  variant = 'light',
  offlineMessage,
  className = ''
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [showRestored, setShowRestored] = useState<boolean>(false);
  const [isPinging, setIsPinging] = useState<boolean>(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowRestored(true);
      const timer = setTimeout(() => {
        setShowRestored(false);
      }, 3500);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setShowRestored(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleManualPing = async () => {
    setIsPinging(true);
    try {
      // Lightweight fetch probe with cache-busting
      const response = await fetch(`/favicon.ico?_ping=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store'
      });
      if (response.ok || response.type === 'opaque') {
        setIsOnline(true);
        setShowRestored(true);
        setTimeout(() => setShowRestored(false), 3500);
      } else {
        setIsOnline(false);
      }
    } catch {
      setIsOnline(false);
    } finally {
      setIsPinging(false);
    }
  };

  // If online and not showing the restored toast, render nothing
  if (isOnline && !showRestored) {
    return null;
  }

  const isDark = variant === 'dark';

  return (
    <AnimatePresence>
      {!isOnline ? (
        <motion.div
          key="pwa-offline-banner"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          className={`w-full ${className || 'sticky top-0 z-50'} ${
            isDark
              ? 'bg-amber-950/95 border-b border-amber-600/40 text-amber-200'
              : 'bg-amber-500 text-slate-950 border-b border-amber-600 shadow-sm'
          } px-4 py-2 text-xs font-dm flex items-center justify-between gap-3 backdrop-blur-xs`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-1 rounded-md bg-amber-400/20 text-amber-300 shrink-0">
              <WifiOff className="w-4 h-4 animate-pulse" />
            </span>
            <div className="truncate">
              <span className="font-bold uppercase tracking-wider text-[11px] mr-1.5 inline-block">
                PWA Offline Mode:
              </span>
              <span className="font-medium">
                {offlineMessage || (isDark 
                  ? 'Operating on cached tickets. Local queue active; live sync will resume upon reconnection.' 
                  : 'Internet connection lost. You can continue working with cached data.')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleManualPing}
              disabled={isPinging}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                isDark
                  ? 'bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40'
                  : 'bg-slate-950 hover:bg-slate-900 text-white shadow-2xs'
              }`}
            >
              <RefreshCw className={`w-3 h-3 ${isPinging ? 'animate-spin' : ''}`} />
              <span>{isPinging ? 'Checking...' : 'Check Signal'}</span>
            </button>
          </div>
        </motion.div>
      ) : showRestored ? (
        <motion.div
          key="pwa-online-banner"
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -16 }}
          transition={{ duration: 0.25 }}
          className={`w-full ${className || 'sticky top-0 z-50'} ${
            isDark
              ? 'bg-emerald-950/95 border-b border-emerald-500/40 text-emerald-200'
              : 'bg-emerald-600 text-white border-b border-emerald-700 shadow-sm'
          } px-4 py-2 text-xs font-dm flex items-center justify-center gap-2.5 backdrop-blur-xs`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="font-medium">
            <strong>Connection Restored:</strong> Live real-time synchronization is re-established.
          </span>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
