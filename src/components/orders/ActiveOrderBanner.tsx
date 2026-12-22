import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Utensils, ChefHat, Bell, Clock, ChevronRight, X, WifiOff } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useMenu } from '../../context/MenuContext';
import { offlineOrderSync, QueuedOfflineOrder } from '../../services/offlineOrderSync';

export const ActiveOrderBanner: React.FC = () => {
  const { activeOrderId, orderStatus, dispatchOrders, activeTableNumber } = useMenu();
  const [offlineOrders, setOfflineOrders] = useState<QueuedOfflineOrder[]>([]);
  const [isDismissed, setIsDismissed] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = offlineOrderSync.subscribe((all) => {
      setOfflineOrders(all.filter(o => o.status === 'pending' || o.status === 'failed'));
    });
    return () => unsubscribe();
  }, []);

  // Do not show on the order tracking page itself, on cashier/KDS/admin pages
  const isExcludedPage = [
    '/order-status',
    '/status',
    '/track',
    '/kitchen-kds',
    '/kitchen',
    '/manager',
    '/cashier',
    '/billing',
    '/cash',
    '/dashboard',
    '/admin'
  ].some(path => location.pathname.startsWith(path));

  if (isExcludedPage || isDismissed) {
    return null;
  }

  const hasOffline = offlineOrders.length > 0;
  const activeOrder = dispatchOrders.find(o => o.id === activeOrderId);

  // If no active order and no offline order, return null
  if (!activeOrderId && !hasOffline) {
    return null;
  }

  const displayId = activeOrderId || (hasOffline ? offlineOrders[0].id : '');
  const stage = activeOrder?.status || (hasOffline ? 'received' : 'preparing');

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 50, opacity: 0 }}
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-40"
      >
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-2xl border border-gold/40 shadow-xl flex items-center justify-between gap-3">
          <Link
            to={`/order-status/${displayId}`}
            className="flex items-center gap-3 flex-1 min-w-0 group"
          >
            <div className="w-9 h-9 rounded-xl bg-saffron/20 border border-saffron/40 text-saffron flex items-center justify-center shrink-0">
              {hasOffline ? (
                <WifiOff className="w-4 h-4 text-amber-400 animate-pulse" />
              ) : stage === 'preparing' ? (
                <ChefHat className="w-4 h-4 text-amber-400 animate-bounce" />
              ) : stage === 'dispatched' ? (
                <Bell className="w-4 h-4 text-indigo-400 animate-pulse" />
              ) : (
                <Clock className="w-4 h-4 text-emerald-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-saffron uppercase">
                  #{displayId.substring(0, 14)}
                </span>
                <span className="text-[10px] font-dm text-slate-400">
                  Table {activeOrder?.tableNumber || activeTableNumber || '01'}
                </span>
              </div>
              <p className="text-xs font-dm font-bold text-white truncate group-hover:text-gold transition-colors flex items-center gap-1.5">
                {hasOffline
                  ? 'Order Saved Offline · Ready to Sync'
                  : stage === 'preparing'
                    ? 'Cooking in Kitchen (Est. ~10m)'
                    : stage === 'dispatched'
                      ? 'Plated & Dispatched to Table!'
                      : 'Order Confirmed in KDS'}
              </p>
            </div>

            <div className="flex items-center gap-1 text-xs font-dm font-bold text-gold shrink-0">
              <span>Track</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsDismissed(true)}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
