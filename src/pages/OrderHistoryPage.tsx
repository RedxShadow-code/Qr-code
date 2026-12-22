import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, UtensilsCrossed } from 'lucide-react';
import { OrderHistory } from '../components/orders/OrderHistory';
import { OrderHistoryAnalyticsCharts } from '../components/orders/OrderHistoryAnalyticsCharts';
import { DynamicSeoHead } from '../components/DynamicSeoHead';
import { useMenu, DispatchOrder } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { fetchAllOrdersFromFirestore } from '../services/firebaseSyncService';
import { getActiveStaffSession } from '../services/staffRosterService';

export const OrderHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeTenant, restaurantName, currencySymbol, dispatchOrders = [] } = useMenu();
  const { user, isSuperAdmin } = useAuth();
  const [tenantOrders, setTenantOrders] = useState<DispatchOrder[]>([]);

  const staffSession = getActiveStaffSession();
  const isManagerialRole =
    isSuperAdmin ||
    user?.role === 'manager' ||
    user?.role === 'owner' ||
    user?.role === 'admin' ||
    user?.role === 'super-admin' ||
    staffSession?.role === 'manager' ||
    staffSession?.role === 'owner';

  const tenantId = activeTenant?.id || 'sri-harivansh';

  useEffect(() => {
    let mounted = true;
    fetchAllOrdersFromFirestore(tenantId)
      .then((fetched) => {
        if (mounted && Array.isArray(fetched)) {
          setTenantOrders(fetched);
        }
      })
      .catch(() => {
        // Offline/fallback handled cleanly via MenuContext dispatchOrders
      });
    return () => {
      mounted = false;
    };
  }, [tenantId]);

  const combinedOrders = useMemo(() => {
    const byId = new Map<string, DispatchOrder>();
    [...tenantOrders, ...dispatchOrders].forEach((order) => {
      if (order?.id && !byId.has(order.id)) {
        byId.set(order.id, order);
      }
    });
    const all = Array.from(byId.values());
    if (isManagerialRole || !user) {
      return all;
    }
    const mine = all.filter(
      (o) => o.userId === user.uid || (user.email && o.userEmail === user.email)
    );
    return mine.length > 0 ? mine : all;
  }, [tenantOrders, dispatchOrders, isManagerialRole, user]);

  return (
    <div className="min-h-screen bg-parchment pb-20">
      <DynamicSeoHead />

      {/* Top Banner Navigation */}
      <div className="bg-[#FAF7F2] border-b border-stone-200/80 sticky top-14 z-30 backdrop-blur-md bg-opacity-95">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-xs font-dm font-bold text-stone-700 hover:text-amber-800 transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Dining</span>
          </button>

          <div className="flex items-center gap-3">
            <Link
              to="/menu"
              className="px-3.5 py-1.5 rounded-xl bg-amber-100/80 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-dm font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <UtensilsCrossed className="w-3.5 h-3.5 text-amber-700" />
              <span>Explore Digital Menu</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Manager Recharts Revenue Trend & Top-Selling Dishes Analytics */}
      {activeTenant?.featureEntitlements?.revenueAnalytics !== false && (
        <OrderHistoryAnalyticsCharts
          orders={combinedOrders}
          currencySymbol={currencySymbol || '₹'}
          restaurantName={activeTenant?.name || restaurantName || 'Sri Harivansh Kitchens'}
        />
      )}

      {/* Main Container */}
      <div className="py-2">
        <OrderHistory />
      </div>
    </div>
  );
};
