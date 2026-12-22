import React, { useState, useEffect } from 'react';
import { 
  Utensils, 
  QrCode, 
  BarChart2, 
  CheckCircle2, 
  LogOut, 
  ShieldCheck, 
  User, 
  ExternalLink,
  ChefHat,
  Sparkles,
  ClipboardList,
  LayoutGrid,
  Clock,
  PackageCheck,
  CalendarClock
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { PanelAuthGate } from '../components/auth/PanelAuthGate';
import { MenuCatalogTab } from '../components/admin/MenuCatalogTab';
import { ManagerQrTableGenerator } from '../components/manager/ManagerQrTableGenerator';
import { RealTimeTableOccupancy } from '../components/manager/RealTimeTableOccupancy';
import { EmployeeShiftTrackerWidget } from '../components/manager/EmployeeShiftTrackerWidget';
import { LowStockAlertWidget } from '../components/manager/LowStockAlertWidget';
import { MenuSchedulingWidget } from '../components/manager/MenuSchedulingWidget';
import { AnalyticsDashboardTab } from '../components/admin/AnalyticsDashboardTab';
import { CompletedOrdersTab } from '../components/admin/CompletedOrdersTab';
import { LiveDispatchTab } from '../components/admin/LiveDispatchTab';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { 
  StaffMember, 
  getActiveStaffSession, 
  clearActiveStaffSession 
} from '../services/staffRosterService';

export const ManagerPanel: React.FC = () => {
  const { activeTenant, dishes, dispatchOrders } = useMenu();
  const { user, isSuperAdmin } = useAuth();

  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(() => {
    const session = getActiveStaffSession();
    if (session && (session.role === 'manager' || session.role === 'owner')) {
      return {
        id: session.memberId,
        memberId: session.memberId,
        name: session.name,
        email: session.email,
        role: session.role,
        panelUrl: '/manager',
        pin: '',
        password: '',
        isPasswordSet: true,
        status: 'active',
        createdAt: session.authenticatedAt
      };
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<'table-occupancy' | 'low-stock' | 'staff-shifts' | 'menu-scheduling' | 'menu-catalog' | 'live-orders' | 'qr-codes' | 'sales-analytics' | 'completed-orders'>('table-occupancy');

  const isSuperOnly = !activeStaff && (isSuperAdmin || user?.role === 'super-admin');
  const isOwnerOrManager = !isSuperOnly && (user?.role === 'owner' || user?.role === 'manager' || user?.role === 'admin');
  const isAuthorized = Boolean(activeStaff || isOwnerOrManager);

  const handleLogout = () => {
    clearActiveStaffSession();
    setActiveStaff(null);
  };

  if (!isAuthorized) {
    return (
      <PanelAuthGate
        requiredRole="manager"
        panelTitle="Operations Manager Panel"
        panelSubtitle="Restricted to authorized restaurant managers. Whitelisted Google Gmail ID or Member ID required."
        panelPath="/manager"
        onAuthenticated={(member) => setActiveStaff(member)}
      />
    );
  }

  const unavailableDishesCount = dishes.filter(d => d.isAvailable === false).length;
  const liveOrdersCount = dispatchOrders.filter(o => 
    o.status === 'received' || o.status === 'preparing' || o.status === 'dispatched'
  ).length;

  return (
    <div id="manager-panel-root" className="min-h-screen bg-parchment pb-16">
      <OfflineIndicator 
        variant="light" 
        offlineMessage="Manager Terminal Offline: Running on local cache. 86 toggles & catalog changes will sync when online." 
      />
      
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-gold/30 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Utensils className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-yatra text-lg sm:text-xl text-charcoal leading-none">
                  Manager Operations Panel
                </h1>
                <span className="font-mono text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                  /manager
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted">
                {activeTenant?.name || 'Restaurant Operations'} • Menu 86 & QR Dispatch
              </p>
            </div>
          </div>

          {/* User Badge & Actions */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-parchment/60 px-3 py-1.5 rounded-xl border border-gold/20 text-xs font-dm">
              <User className="w-3.5 h-3.5 text-forest" />
              <div>
                <span className="font-bold text-charcoal">{activeStaff?.name || user?.name || 'Manager'}</span>
                <span className="text-[10px] text-muted block font-mono">
                  {activeStaff?.memberId || 'MGR-ACTIVE'} ({activeStaff?.email || user?.email || 'Verified'})
                </span>
              </div>
            </div>

            <Link
              to="/menu"
              target="_blank"
              className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/15 border border-gold/30 text-charcoal text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
            >
              <span>Live Menu</span>
              <ExternalLink className="w-3 h-3 text-muted" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
              title="Sign out of manager panel"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar">
          {activeTenant?.featureEntitlements?.tableOccupancy !== false && (
            <button
              type="button"
              onClick={() => setActiveTab('table-occupancy')}
              className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'table-occupancy'
                  ? 'bg-forest text-white shadow-sm'
                  : 'text-charcoal hover:bg-parchment'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Table Occupancy</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('low-stock')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'low-stock'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <PackageCheck className="w-4 h-4" />
            <span>Low-Stock Alerts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('staff-shifts')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'staff-shifts'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Employee Shifts</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('menu-scheduling')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'menu-scheduling'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>Menu Scheduling</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('menu-catalog')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
              activeTab === 'menu-catalog'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Menu & 86 Item Toggles</span>
            {unavailableDishesCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-600 text-white font-bold">
                {unavailableDishesCount} 86'd
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('live-orders')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'live-orders'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Live Orders & Bulk Dispatch</span>
            {liveOrdersCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500 text-white font-bold">
                {liveOrdersCount} Active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('qr-codes')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'qr-codes'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Table QR Generator</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sales-analytics')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'sales-analytics'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            <span>Sales & Thali Popularity</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed-orders')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === 'completed-orders'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Completed Orders History</span>
          </button>
        </div>

        {/* Tab Views */}
        <div>
          {activeTab === 'table-occupancy' && activeTenant?.featureEntitlements?.tableOccupancy !== false && (
            <div className="space-y-6">
              <RealTimeTableOccupancy />
              <LowStockAlertWidget compact />
              <EmployeeShiftTrackerWidget compact />
            </div>
          )}
          {activeTab === 'low-stock' && <LowStockAlertWidget />}
          {activeTab === 'staff-shifts' && <EmployeeShiftTrackerWidget />}
          {activeTab === 'menu-scheduling' && (
            activeTenant?.featureEntitlements?.menuScheduling === false ? (
              <div className="bg-white rounded-2xl border border-gold/35 p-8 text-center space-y-3">
                <CalendarClock className="w-10 h-10 text-saffron mx-auto" />
                <h2 className="font-yatra text-2xl text-charcoal">Daypart Menu Scheduling (Pro Feature)</h2>
                <p className="font-dm text-sm text-muted max-w-lg mx-auto">
                  Automated breakfast, lunch, and dinner menu shifts are available on Pro and Enterprise plans or via platform add-on entitlement.
                </p>
                <Link
                  to="/product#pricing"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest text-white font-dm text-xs font-bold hover:bg-forest-dark transition-colors"
                >
                  <span>View Plan Upgrades</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <MenuSchedulingWidget />
            )
          )}
          {activeTab === 'menu-catalog' && <MenuCatalogTab />}
          {activeTab === 'live-orders' && <LiveDispatchTab />}
          {activeTab === 'qr-codes' && <ManagerQrTableGenerator />}
          {activeTab === 'sales-analytics' && (
            activeTenant?.featureEntitlements?.revenueAnalytics === false ? (
              <div className="bg-white rounded-2xl border border-gold/35 p-8 text-center space-y-3">
                <BarChart2 className="w-10 h-10 text-saffron mx-auto" />
                <h2 className="font-yatra text-2xl text-charcoal">Sales & Peak-Hour Analytics (Pro Feature)</h2>
                <p className="font-dm text-sm text-muted max-w-lg mx-auto">
                  24h occupancy trends, 7-day revenue charts, peak ordering hour heatmaps, and CSV export are included in Pro and Enterprise plans.
                </p>
                <Link
                  to="/product#pricing"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-forest text-white font-dm text-xs font-bold hover:bg-forest-dark transition-colors"
                >
                  <span>View Plan Upgrades</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            ) : (
              <AnalyticsDashboardTab />
            )
          )}
          {activeTab === 'completed-orders' && <CompletedOrdersTab />}
        </div>
      </main>
    </div>
  );
};
