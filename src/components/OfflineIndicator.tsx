import React, { useState, useEffect, useCallback } from 'react';
import { WifiOff, Wifi, RefreshCw, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export interface OfflineIndicatorProps {
  /**
   * Visual theme mode:
   * - 'auto': auto-detects based on dark/light context
   * - 'light': warm parchment/forest/gold theme (Dashboard, Manager, Dispatch)
   * - 'dark': high-contrast slate/emerald/amber theme (Kitchen KDS)
   */
  variant?: 'light' | 'dark' | 'auto';
  /**
   * Custom offline message
   */
  offlineMessage?: string;
  /**
   * Optional custom wrapper class
   */
  className?: string;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  variant = 'light',
  offlineMessage,
  className = ''
}) => {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [wasOffline, setWasOffline] = useState<boolean>(false);
  const [showReconnected, setShowReconnected] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);

  const checkConnection = useCallback(async () => {
    setIsChecking(true);
    try {
      // Lightweight cache-busted probe
      const res = await fetch(`/favicon.ico?_ping=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store'
      });
      if (res.ok || res.type === 'opaque') {
        setIsOnline(true);
        if (wasOffline) {
          setShowReconnected(true);
          setTimeout(() => setShowReconnected(false), 4000);
          setWasOffline(false);
        }
      } else {
        setIsOnline(false);
        setWasOffline(true);
      }
    } catch {
      setIsOnline(false);
      setWasOffline(true);
    } finally {
      setIsChecking(false);
    }
  }, [wasOffline]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      setWasOffline(false);
      const timer = setTimeout(() => {
        setShowReconnected(false);
      }, 4000);
      return () => clearTimeout(timer);
    };

    const handleOffline = () => {
      setIsOnline(false);
      setWasOffline(true);
      setShowReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setIsOnline(false);
      setWasOffline(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Do not render anything when fully online and not showing the restored toast
  if (isOnline && !showReconnected) {
    return null;
  }

  const isDark = variant === 'dark';

  return (
    <AnimatePresence>
      {!isOnline ? (
        <motion.aside
          key="offline-indicator-disconnected"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -20, height: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className={`w-full sticky top-0 z-50 border-b shadow-md backdrop-blur-md ${className} ${
            isDark
              ? 'bg-amber-950/95 border-amber-600/50 text-amber-100'
              : 'bg-amber-500/95 text-charcoal-dark border-amber-600/70'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs font-dm">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`p-1.5 rounded-lg shrink-0 ${
                isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-white/30 text-amber-950'
              }`}>
                <WifiOff className="w-4 h-4 animate-pulse" />
              </span>
              <div className="truncate">
                <span className="font-bold uppercase tracking-wider text-[10px] sm:text-[11px] mr-1.5">
                  Offline Mode Active:
                </span>
                <span className="font-medium text-xs">
                  {offlineMessage || (isDark 
                    ? 'Operating on local kitchen tickets. KDS live sync will resume once network reconnects.' 
                    : 'Network connection lost. Changes are stored locally and will sync once back online.')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={checkConnection}
                disabled={isChecking}
                className={`px-3 py-1 rounded-lg text-xs font-bold font-dm flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                  isDark
                    ? 'bg-amber-600/40 hover:bg-amber-600/60 text-amber-200 border border-amber-500/40'
                    : 'bg-forest text-white hover:bg-forest-dark'
                }`}
                title="Probe network connectivity"
              >
                <RefreshCw className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`} />
                <span>{isChecking ? 'Testing...' : 'Check Connection'}</span>
              </button>
            </div>
          </div>
        </motion.aside>
      ) : showReconnected ? (
        <motion.aside
          key="offline-indicator-reconnected"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -20, height: 0 }}
          animate={{ opacity: 1, y: 0, height: 'auto' }}
          exit={{ opacity: 0, y: -20, height: 0 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className={`w-full sticky top-0 z-50 border-b shadow-md backdrop-blur-md ${className} ${
            isDark
              ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100'
              : 'bg-forest text-white border-forest-dark shadow-sm'
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 text-xs font-dm">
            <div className="flex items-center gap-2.5">
              <span className={`p-1.5 rounded-lg shrink-0 ${
                isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/20 text-white'
              }`}>
                <Wifi className="w-4 h-4 text-emerald-300" />
              </span>
              <span className="font-medium text-xs">
                <strong>Back Online:</strong> Network connection restored. Live database synchronization is re-established.
              </span>
            </div>
            <span className="text-[10px] font-mono opacity-80 hidden sm:inline">
              Syncing live tickets...
            </span>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
};
