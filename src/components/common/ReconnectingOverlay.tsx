import React, { useState, useEffect, useRef } from 'react';
import { WifiOff, Wifi, RefreshCw, CheckCircle2, ShieldCheck } from 'lucide-react';
import { triggerHaptic } from '../../utils/haptics';

export const ReconnectingOverlay: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    return typeof navigator !== 'undefined' ? navigator.onLine : true;
  });
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [showReconnectedToast, setShowReconnectedToast] = useState(false);

  const countdownIntervalRef = useRef<any>(null);

  // Ping backend to confirm reachability
  const checkReachability = async (): Promise<boolean> => {
    try {
      setIsReconnecting(true);
      const res = await fetch('/api/health', { method: 'GET', cache: 'no-store' });
      return res.ok;
    } catch {
      return false;
    } finally {
      setIsReconnecting(false);
    }
  };

  const handleManualRetry = async () => {
    triggerHaptic('light');
    const reachable = await checkReachability();
    if (reachable) {
      setIsOnline(true);
      setShowReconnectedToast(true);
      triggerHaptic('success');
      setTimeout(() => setShowReconnectedToast(false), 3500);
    }
  };

  useEffect(() => {
    const handleOnlineEvent = async () => {
      const reachable = await checkReachability();
      if (reachable) {
        setIsOnline(true);
        setShowReconnectedToast(true);
        triggerHaptic('success');
        setTimeout(() => setShowReconnectedToast(false), 3500);
      }
    };

    const handleOfflineEvent = () => {
      setIsOnline(false);
      setCountdown(5);
      triggerHaptic('error');
    };

    window.addEventListener('online', handleOnlineEvent);
    window.addEventListener('offline', handleOfflineEvent);

    return () => {
      window.removeEventListener('online', handleOnlineEvent);
      window.removeEventListener('offline', handleOfflineEvent);
    };
  }, []);

  // Countdown timer for automatic retry when offline
  useEffect(() => {
    if (!isOnline) {
      countdownIntervalRef.current = setInterval(async () => {
        setCountdown((prev) => {
          if (prev <= 1) {
            checkReachability().then((ok) => {
              if (ok) {
                setIsOnline(true);
                setShowReconnectedToast(true);
                triggerHaptic('success');
                setTimeout(() => setShowReconnectedToast(false), 3500);
              }
            });
            return 5;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    }

    return () => {
      if (countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    };
  }, [isOnline]);

  if (isOnline && !showReconnectedToast) {
    return null;
  }

  // Toast when connection is restored
  if (showReconnectedToast) {
    return (
      <aside aria-label="Connection Restored Notice" className="fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-5 duration-300">
        <div className="bg-emerald-900 text-white px-4 py-2.5 rounded-2xl shadow-xl border border-emerald-700 flex items-center gap-2.5 text-xs font-dm font-semibold">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Network Reconnected &bull; Cloud Sync Resumed</span>
        </div>
      </aside>
    );
  }

  // Persistent bar when offline
  return (
    <aside aria-label="Network Interrupted Notice" className="fixed top-0 left-0 right-0 z-50 bg-amber-600 text-white px-4 py-2.5 shadow-md border-b border-amber-700 text-xs font-dm animate-in slide-in-from-top-2 duration-200">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <WifiOff className="w-4 h-4 text-amber-200 animate-pulse shrink-0" />
          <span>
            <strong>Network Connection Interrupted:</strong> You are viewing cached menu data. Reconnecting in {countdown}s...
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleManualRetry}
            disabled={isReconnecting}
            className="px-3 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-[11px] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isReconnecting ? 'animate-spin' : ''}`} />
            <span>{isReconnecting ? 'Testing...' : 'Retry Connection'}</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
