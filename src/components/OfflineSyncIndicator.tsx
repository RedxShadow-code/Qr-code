import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  Clock, 
  Utensils, 
  X,
  Trash2
} from 'lucide-react';
import { offlineOrderSync, QueuedOfflineOrder } from '../services/offlineOrderSync';
import { triggerHaptic } from '../utils/haptics';

export const OfflineSyncIndicator: React.FC = () => {
  const [orders, setOrders] = useState<QueuedOfflineOrder[]>([]);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  useEffect(() => {
    // Subscribe to order queue
    const unsubscribe = offlineOrderSync.subscribe((allOrders) => {
      setOrders(allOrders);
    });

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Listen for sync completion event
    const handleSyncedEvent = (e: any) => {
      const detail = e.detail;
      if (detail && detail.succeeded > 0) {
        setSuccessToast(`Successfully transmitted ${detail.succeeded} queued order${detail.succeeded > 1 ? 's' : ''} to kitchen!`);
        setTimeout(() => setSuccessToast(null), 5000);
      }
    };
    window.addEventListener('offline-orders-synced', handleSyncedEvent);

    return () => {
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('offline-orders-synced', handleSyncedEvent);
    };
  }, []);

  const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'failed');

  const handleManualSync = async () => {
    setIsSyncing(true);
    triggerHaptic('medium');
    try {
      await offlineOrderSync.processPendingOrders();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRemoveOrder = (id: string) => {
    offlineOrderSync.removeOrder(id);
    triggerHaptic('light');
  };

  // If no pending orders and no success toast, don't show floating banner
  if (pendingOrders.length === 0 && !successToast) {
    return null;
  }

  return (
    <>
      {/* Floating Status Notification Bar */}
      <div className="fixed top-20 right-4 z-45 max-w-sm w-full pointer-events-none">
        <AnimatePresence>
          {successToast && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="pointer-events-auto mb-2 p-3.5 bg-emerald-900/95 text-white rounded-2xl shadow-xl border border-emerald-500/50 backdrop-blur-md flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <p className="text-xs font-dm font-semibold">{successToast}</p>
              </div>
              <button
                onClick={() => setSuccessToast(null)}
                className="text-white/70 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {pendingOrders.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto p-3 bg-charcoal/95 text-white rounded-2xl shadow-2xl border border-gold/40 backdrop-blur-md flex items-center justify-between gap-3"
            >
              <div 
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2.5 cursor-pointer flex-grow"
              >
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30 shrink-0">
                  {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4 text-rose-400" />}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-dm font-bold text-xs text-parchment-light">
                      {pendingOrders.length} Order{pendingOrders.length > 1 ? 's' : ''} Queued Offline
                    </span>
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  </div>
                  <p className="text-[11px] font-dm text-white/70 line-clamp-1">
                    {isOnline ? 'Network ready · Tap to sync now' : 'Auto-transmits upon reconnection'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  className="px-2.5 py-1.5 bg-forest hover:bg-forest-light text-white rounded-xl text-xs font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs disabled:opacity-50"
                  title="Transmit Pending Orders"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Sync</span>
                </button>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="p-1.5 text-white/70 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  title="View Queued Orders"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Detailed Modal to inspect Queued Offline Orders */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-55 flex items-center justify-center p-4">
            <div className="absolute inset-0" onClick={() => setIsModalOpen(false)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-gold/40 max-w-md w-full overflow-hidden z-10 flex flex-col max-h-[85vh]"
            >
              {/* Modal Header */}
              <div className="bg-forest p-4 text-white flex items-center justify-between border-b border-gold/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-gold-light border border-gold/20">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-yatra text-base">Offline Order Queue</h3>
                    <p className="text-[11px] font-dm text-parchment-light/80">
                      Pending Background Transmission
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Queue List */}
              <div className="p-4 overflow-y-auto space-y-3 flex-grow">
                {pendingOrders.map(order => (
                  <div
                    key={order.id}
                    className="p-3.5 rounded-2xl bg-parchment-light border border-gold/30 space-y-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Utensils className="w-4 h-4 text-forest" />
                        <span className="font-dm font-bold text-xs text-charcoal">
                          Table #{order.tableNumber}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold border border-amber-200">
                          {order.status === 'syncing' ? 'Syncing...' : 'Pending'}
                        </span>
                      </div>
                      <span className="text-xs font-dm font-bold text-forest">
                        ₹{order.totalAmount}
                      </span>
                    </div>

                    <p className="text-xs font-dm text-muted line-clamp-2">
                      {order.itemsSummary}
                    </p>

                    <div className="flex items-center justify-between pt-1 border-t border-gold/20 text-[11px] font-dm text-muted">
                      <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      <button
                        onClick={() => handleRemoveOrder(order.id)}
                        className="text-rose-600 hover:text-rose-800 flex items-center gap-1 font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Modal Footer */}
              <div className="p-4 bg-parchment-dark/60 border-t border-gold/20 flex gap-2">
                <button
                  onClick={handleManualSync}
                  disabled={isSyncing || pendingOrders.length === 0}
                  className="flex-1 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Transmit All Now</span>
                </button>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 bg-white border border-gold/30 hover:bg-gold/10 text-charcoal rounded-xl text-xs font-dm font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
