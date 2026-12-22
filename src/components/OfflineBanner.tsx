import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, CloudCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { isDeviceOnline, subscribeToNetworkStatus } from '../services/serviceWorkerRegistration';

export const OfflineBanner: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(isDeviceOnline());
  const [showReconnected, setShowReconnected] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = subscribeToNetworkStatus((online) => {
      setIsOnline(online);
      if (online) {
        setShowReconnected(true);
        const timer = setTimeout(() => setShowReconnected(false), 3000);
        return () => clearTimeout(timer);
      }
    });

    return unsubscribe;
  }, []);

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="bg-amber-900 text-amber-100 px-4 py-2 text-xs font-dm flex items-center justify-center gap-2 sticky top-0 z-50 shadow-md"
        >
          <WifiOff className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
          <span>
            <strong>Offline Mode:</strong> Internet connection unstable. Browsing cached digital menu.
          </span>
        </motion.div>
      )}

      {showReconnected && isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="bg-emerald-900 text-emerald-100 px-4 py-2 text-xs font-dm flex items-center justify-center gap-2 sticky top-0 z-50 shadow-md"
        >
          <Wifi className="w-4 h-4 text-emerald-300 shrink-0" />
          <span>
            <strong>Online:</strong> Connection restored. Live kitchen sync active.
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
