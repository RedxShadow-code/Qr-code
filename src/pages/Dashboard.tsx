import React, { useState, useEffect } from 'react';
import { getTenantDisplayName, getTenantSlug } from '../utils/tenantDisplay';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, 
  Utensils, 
  QrCode, 
  BarChart2, 
  BarChart3,
  Settings, 
  ShoppingBag, 
  CreditCard, 
  Users, 
  ChefHat, 
  ExternalLink, 
  LogOut, 
  ShieldCheck, 
  Shield, 
  Sparkles, 
  Eye, 
  CheckCircle2, 
  AlertTriangle, 
  Sliders, 
  Receipt, 
  Clock, 
  ArrowRight, 
  Lock, 
  Key, 
  Store, 
  RefreshCw,
  Layers,
  FileText,
  Crown,
  Briefcase,
  ClipboardCheck,
  PackageCheck,
  Truck,
  Bike,
  Send,
  Timer,
  BellRing,
  Archive,
  Wallet,
  Calculator,
  Tag,
  SlidersHorizontal,
  Printer,
  Grid,
  TrendingUp,
  UserCheck,
  CheckCheck,
  Palette,
  BookOpen,
  ToggleRight,
  Download,
  MessageSquareHeart,
  CalendarClock,
  CalendarCheck,
  Gift
} from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth, AppUserRole } from '../context/AuthContext';
import { useMenu } from '../context/MenuContext';
import { JaliTexture } from '../components/JaliTexture';
import { RestaurantTestingPanelModal } from '../components/testing/RestaurantTestingPanelModal';
import { V2LockedFeaturePanel } from '../components/common/V2LockedFeaturePanel';

// Tab Components
import { MenuCatalogTab } from '../components/admin/MenuCatalogTab';
import { QRCodeTab } from '../components/admin/QRCodeTab';
import { AnalyticsDashboardTab } from '../components/admin/AnalyticsDashboardTab';
import { LiveDispatchTab } from '../components/admin/LiveDispatchTab';
import { CompletedOrdersTab } from '../components/admin/CompletedOrdersTab';
import { RestaurantSettingsTab } from '../components/admin/RestaurantSettingsTab';
import { SuperAdminTab } from '../components/admin/SuperAdminTab';
import { StaffRosterManagerTab } from '../components/admin/StaffRosterManagerTab';
import { OwnerFeedbackInboxCard } from '../components/admin/OwnerFeedbackInboxCard';
import { ReceiptGenerator } from '../components/cashier/ReceiptGenerator';
import { LiveSalesPricingTable } from '../components/admin/LiveSalesPricingTable';
import { TEST_CREDENTIALS } from '../data/testCredentials';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { RealTimeTableOccupancy } from '../components/manager/RealTimeTableOccupancy';
import { TableOccupancy24hSummaryCard } from '../components/manager/TableOccupancy24hSummaryCard';
import { EmployeeShiftTrackerWidget } from '../components/manager/EmployeeShiftTrackerWidget';
import { LowStockAlertWidget } from '../components/manager/LowStockAlertWidget';
import { MenuSchedulingWidget } from '../components/manager/MenuSchedulingWidget';
import { ReservationsTab } from '../components/admin/ReservationsTab';
import { LoyaltyRewardsTab } from '../components/admin/LoyaltyRewardsTab';
import {
  build24HourOccupancySeries,
  build7DaySalesRevenueSeries,
  downloadOccupancyAndRevenueCsv
} from '../utils/tableOccupancyAnalytics';

export type UnifiedDashboardView = 'owner' | 'manager' | 'dispatch' | 'cashier' | 'super-admin' | 'kitchen';

export interface DashboardProps {
  forcedRole?: UnifiedDashboardView;
}

export const Dashboard: React.FC<DashboardProps> = ({ forcedRole }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isSuperAdmin, logout, signInWithTestCredential, quickSignInAs } = useAuth();
  const { activeTenant, tenants, switchTenant, dishes, dispatchOrders, tableOccupancy, floors, currencySymbol, activateTenantV2Suite } = useMenu();

  // Role perspective override (allows owners & super-admins to inspect manager, dispatch, or cashier views)
  const [viewOverride, setViewOverride] = useState<UnifiedDashboardView | null>(() => {
    const viewParam = searchParams.get('view') as UnifiedDashboardView;
    if (viewParam && ['owner', 'manager', 'dispatch', 'cashier', 'super-admin', 'kitchen'].includes(viewParam)) {
      return viewParam;
    }
    return null;
  });

  const [showTestingModal, setShowTestingModal] = useState(false);
  const [isSwitchingTenant, setIsSwitchingTenant] = useState(false);

  // Sub-tabs for each role view
  const [ownerTab, setOwnerTab] = useState<'menu' | 'occupancy' | 'reservations' | 'loyalty' | 'qr' | 'dispatch' | 'analytics' | 'feedback' | 'settings' | 'staff'>('menu');
  const [managerTab, setManagerTab] = useState<'menu-86' | 'menu-scheduling' | 'occupancy' | 'reservations' | 'low-stock' | 'qr-codes' | 'shifts' | 'analytics' | 'history'>('menu-86');
  const [dispatchTab, setDispatchTab] = useState<'live-queue' | 'completed'>('live-queue');
  const [cashierTab, setCashierTab] = useState<'receipts' | 'settled' | 'pricing'>('receipts');

  // Compute effective role from AuthContext
  const baseRole: AppUserRole = user?.role || (isSuperAdmin ? 'super-admin' : 'guest');

  // If user is owner or manager, allow viewOverride within restaurant operational views ONLY
  const effectiveView: UnifiedDashboardView = (() => {
    if (forcedRole) return forcedRole;
    if (viewOverride && viewOverride !== 'super-admin' && (baseRole === 'owner' || baseRole === 'admin')) {
      return viewOverride;
    }
    if (baseRole === 'owner' || baseRole === 'admin') return 'owner';
    if (baseRole === 'manager') return 'manager';
    if (baseRole === 'dispatch') return 'dispatch';
    if (baseRole === 'cashier') return 'cashier';
    if (baseRole === 'kitchen') return 'kitchen';
    return 'owner';
  })();

  const isElevatedUser = baseRole === 'owner' || baseRole === 'admin';
  const isViewOnlyWorkflow = activeTenant?.orderWorkflow === 'view_only';
  const showTestingTrigger = Boolean(isSuperAdmin);
  const unavailableDishesCount = dishes.filter(d => d.isAvailable === false).length;
  const pendingOrdersCount = dispatchOrders.filter(o => o.status === 'received' || o.status === 'preparing').length;

  const handleRoleSwitch = (newView: UnifiedDashboardView) => {
    setViewOverride(newView);
    setSearchParams({ view: newView });
  };

  // Block Super Admin from accessing restaurant operational panels inside /dashboard
  if (user && (baseRole === 'super-admin' || isSuperAdmin)) {
    return (
      <div className="min-h-screen bg-parchment-light flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-gold/40 shadow-2xl p-6 sm:p-8 space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-warm-900 text-amber-400 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-mono font-bold uppercase tracking-wider">
              Tenant Privacy Isolation
            </span>
            <h2 className="font-yatra text-2xl text-charcoal">
              Restaurant Operations Workspace Restricted
            </h2>
            <p className="text-xs sm:text-sm font-dm text-muted leading-relaxed">
              Super Admin accounts govern platform infrastructure only and cannot enter individual restaurant management panels. Only the restaurant owner and management team members can access their website admin dashboard.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/super-admin')}
              className="flex-1 py-3 px-4 rounded-xl bg-warm-900 hover:bg-slate-800 text-white text-xs font-dm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>Return to Super Admin Console</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="flex-1 py-3 px-4 rounded-xl bg-saffron-600 hover:bg-saffron-700 text-white text-xs font-dm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Crown className="w-4 h-4 text-gold-200" />
              <span>Owner Login Gate</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If unauthenticated or guest, render high-polish login and persona selection gate
  if (!user || user.role === 'guest' || user.role === 'user') {
    return (
      <div className="min-h-screen bg-parchment-light relative flex flex-col justify-between">
        <JaliTexture opacity={0.03} />

        {/* Top bar */}
        <header className="bg-white/80 backdrop-blur-md border-b border-gold/30 px-6 py-4 flex items-center justify-between z-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-forest text-gold flex items-center justify-center font-yatra font-bold text-xl shadow-xs">
              SH
            </div>
            <div>
              <span className="font-yatra text-lg text-charcoal font-bold block leading-none">
                {getTenantDisplayName(activeTenant)}
              </span>
              <span className="text-[11px] font-dm text-muted">
                Multi-Tenant QR Digital Menu Platform
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/menu"
              className="px-4 py-2 rounded-xl bg-warm-50 hover:bg-gold-100 border border-gold-200 text-warm-900 text-xs font-dm font-bold transition-all flex items-center gap-1.5"
            >
              <Utensils className="w-3.5 h-3.5 text-saffron-600" />
              <span>Diner Menu</span>
            </Link>
            <Link
              to="/admin"
              className="px-4 py-2 rounded-xl bg-saffron-500 hover:bg-saffron-600 text-white text-xs font-dm font-bold transition-all flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Staff Sign In</span>
            </Link>
          </div>
        </header>

        {/* Main Authentication Gate */}
        <main className="max-w-4xl mx-auto px-4 py-12 w-full z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl border border-gold-200 shadow-xl p-6 sm:p-10 space-y-8"
          >
            <div className="text-center space-y-2">
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-saffron-50 text-saffron-700 border border-saffron-200 inline-block">
                UNIFIED DASHBOARD ACCESS
              </span>
              <h1 className="font-yatra text-2xl sm:text-3xl text-warm-900">
                Sign In to Restaurant Dashboard
              </h1>
              <p className="text-sm font-dm text-warm-600 max-w-lg mx-auto">
                Role-based workspace for Restaurant Owners, Floor Managers, Dispatchers, and Cashiers.
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="text-xs font-dm font-bold text-warm-600 uppercase tracking-wider text-center">
                Choose Your Department Terminal
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* 1. Owner */}
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="p-4 rounded-2xl bg-saffron-50 hover:bg-saffron-100 border border-saffron-200 hover:border-saffron-400 transition-all text-left flex flex-col justify-between group cursor-pointer shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-xs ring-2 ring-amber-300/50">
                        <Crown className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 border border-amber-300">
                        OWNER
                      </span>
                    </div>
                    <div>
                      <h3 className="font-dm font-bold text-charcoal text-sm group-hover:text-amber-950 flex items-center gap-1.5">
                        <span>Restaurant Owner</span>
                      </h3>
                      <p className="text-[11px] font-dm text-muted leading-snug mt-1">
                        Executive authority: menu builder, 86 stockouts, QR studio, and staff PINs.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-2 border-t border-amber-200/80 flex items-center justify-between text-[11px] font-dm font-bold text-amber-900">
                    <span className="flex items-center gap-1">
                      <Store className="w-3.5 h-3.5 text-amber-700" />
                      <span>Enter Studio</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>

                {/* 2. Manager */}
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="p-4 rounded-2xl bg-warm-50 hover:bg-warm-100 border border-warm-200 hover:border-warm-400 transition-all text-left flex flex-col justify-between group cursor-pointer shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-saffron to-saffron-dark text-white flex items-center justify-center shadow-xs ring-2 ring-gold/30">
                        <Briefcase className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-gold/25 text-warm-900 border border-gold/50">
                        MANAGER
                      </span>
                    </div>
                    <div>
                      <h3 className="font-dm font-bold text-charcoal text-sm group-hover:text-warm-950 flex items-center gap-1.5">
                        <span>Operations Manager</span>
                      </h3>
                      <p className="text-[11px] font-dm text-muted leading-snug mt-1">
                        Floor supervisor: 86 item toggles, dining table QRs, and sales telemetry.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-2 border-t border-gold/40 flex items-center justify-between text-[11px] font-dm font-bold text-warm-900">
                    <span className="flex items-center gap-1">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-saffron-dark" />
                      <span>Sign In to Enter</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>

                {/* 3. Dispatcher */}
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="p-4 rounded-2xl bg-warm-50 hover:bg-warm-100 border border-warm-200 hover:border-warm-400 transition-all text-left flex flex-col justify-between group cursor-pointer shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-purple-700 text-white flex items-center justify-center shadow-xs ring-2 ring-purple-300/50">
                        <Truck className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-purple-200/80 text-purple-900 border border-purple-300">
                        DISPATCH
                      </span>
                    </div>
                    <div>
                      <h3 className="font-dm font-bold text-charcoal text-sm group-hover:text-purple-950 flex items-center gap-1.5">
                        <span>Dispatcher / Captain</span>
                      </h3>
                      <p className="text-[11px] font-dm text-muted leading-snug mt-1">
                        Expediting station: live packing queue, ticket bumps, and runner delivery.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-2 border-t border-purple-200/80 flex items-center justify-between text-[11px] font-dm font-bold text-purple-900">
                    <span className="flex items-center gap-1">
                      <PackageCheck className="w-3.5 h-3.5 text-purple-700" />
                      <span>Sign In to Enter</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>

                {/* 4. Cashier */}
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="p-4 rounded-2xl bg-warm-50 hover:bg-warm-100 border border-warm-200 hover:border-warm-400 transition-all text-left flex flex-col justify-between group cursor-pointer shadow-xs"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-saffron to-saffron-dark text-white flex items-center justify-center shadow-xs ring-2 ring-amber-300/50">
                        <Receipt className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 border border-amber-300">
                        CASHIER
                      </span>
                    </div>
                    <div>
                      <h3 className="font-dm font-bold text-charcoal text-sm group-hover:text-warm-950 flex items-center gap-1.5">
                        <span>Front Desk Cashier</span>
                      </h3>
                      <p className="text-[11px] font-dm text-muted leading-snug mt-1">
                        POS register: thermal receipts, GST breakdowns, pricing, and settlements.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 pt-2 border-t border-amber-200/80 flex items-center justify-between text-[11px] font-dm font-bold text-amber-900">
                    <span className="flex items-center gap-1">
                      <CreditCard className="w-3.5 h-3.5 text-saffron-dark" />
                      <span>Enter Register</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </button>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-4 border-t border-gold/20 flex flex-wrap items-center justify-between gap-3 text-xs font-dm">
              <span className="text-muted">
                Configured with Multi-Tenant Architecture & Dynamic Firestore Sync
              </span>

              <div className="flex items-center gap-3">
                <Link
                  to="/admin"
                  className="text-saffron-700 hover:text-saffron-800 font-bold underline"
                >
                  Owner &amp; Staff Sign In
                </Link>
                <span>·</span>
                <Link
                  to="/register"
                  className="text-amber-800 hover:text-amber-900 font-bold underline"
                >
                  Register New Restaurant
                </Link>
              </div>
            </div>
          </motion.div>
        </main>

        <footer className="text-center py-6 text-xs text-muted font-dm z-10">
          Multi-Tenant SaaS Platform • Secure Role-Based Access Control
        </footer>

        <RestaurantTestingPanelModal
          isOpen={showTestingModal}
          onClose={() => setShowTestingModal(false)}
        />
      </div>
    );
  }

  return (
    <div id="unified-dashboard-root" className="min-h-screen bg-parchment-light pb-20 relative">
      <OfflineIndicator 
        variant="light" 
        offlineMessage="Dashboard Offline: Operating on locally cached menus and tickets. Updates will sync automatically when connection returns." 
      />
      <JaliTexture opacity={0.03} />

      {/* Top Header */}
      <header className="bg-white border-b border-gold/30 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Brand & Active Role Title */}
          <div className="flex items-center gap-3">
            <Link to="/" className="w-10 h-10 rounded-xl bg-forest text-gold flex items-center justify-center font-yatra font-bold text-xl shadow-xs shrink-0">
              SH
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-yatra text-lg sm:text-xl text-charcoal leading-none">
                  Unified Dashboard
                </h1>
                
                {/* Active View Badge */}
                <span className={`font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                  effectiveView === 'owner' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                  effectiveView === 'manager' ? 'bg-saffron-light text-warm-800 border border-gold/50' :
                  effectiveView === 'dispatch' ? 'bg-purple-100 text-purple-800 border border-purple-300' :
                  effectiveView === 'cashier' ? 'bg-amber-100 text-amber-800 border border-amber-300' :
                  effectiveView === 'super-admin' ? 'bg-rose-100 text-rose-800 border border-rose-300' :
                  'bg-slate-100 text-slate-800'
                }`}>
                  {effectiveView} View
                </span>

                {viewOverride && viewOverride !== baseRole && (
                  <span className="hidden md:inline-block text-[10px] font-dm text-muted italic">
                    (Perspective of {baseRole})
                  </span>
                )}
              </div>

              {/* Active Restaurant Selector */}
              <div className="flex items-center gap-2 text-[11px] font-dm text-muted">
                <Store className="w-3 h-3 text-gold" />
                <span className="font-bold text-charcoal">
                  {getTenantDisplayName(activeTenant)}
                </span>
                {tenants.length > 1 && (
                  <select
                    value={activeTenant?.id}
                    onChange={(e) => switchTenant(e.target.value)}
                    className="bg-parchment/60 hover:bg-parchment border border-gold/30 rounded-md px-1.5 py-0.5 text-[10px] font-dm text-charcoal cursor-pointer outline-none"
                  >
                    {tenants.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>

          {/* User Details & Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Testing Panel Trigger (Demo / Super Admin / Test Credentials Only) */}
            {showTestingTrigger && (
              <button
                type="button"
                onClick={() => setShowTestingModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 rounded-xl text-xs font-dm font-bold text-amber-900 transition-colors shadow-2xs cursor-pointer"
                title="Open Testing Panel & Role Simulator"
              >
                <span className="hidden sm:inline">Testing Panel</span>
                <span className="sm:hidden">Test</span>
              </button>
            )}

            {/* Live Customer Menu Preview Link */}
            <Link
              to={`/menu?tenant=${getTenantSlug(activeTenant)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-parchment hover:bg-gold/15 border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal transition-all cursor-pointer"
            >
              <span>Live Menu</span>
              <ExternalLink className="w-3.5 h-3.5 text-muted" />
            </Link>

            {/* User Session Profile Badge */}
            <div className="hidden lg:flex items-center gap-2 bg-parchment/60 px-3 py-1.5 rounded-xl border border-gold/20 text-xs font-dm">
              <div className="w-6 h-6 rounded-full bg-forest text-gold text-[10px] font-bold flex items-center justify-center">
                {user.name.charAt(0)}
              </div>
              <div className="leading-tight">
                <span className="font-bold text-charcoal block truncate max-w-[120px]">
                  {user.name}
                </span>
                <span className="text-[10px] text-muted block capitalize">
                  {user.role}
                </span>
              </div>
            </div>

            {/* Sign Out Button */}
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/dashboard');
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Elevated Role Perspective Switcher Bar (For Owners & Super-Admins) */}
        {isElevatedUser && (
          <div className="bg-warm-900 text-white px-4 sm:px-6 py-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-dm">
            <div className="flex items-center gap-2">
              <span className="text-slate-400 flex items-center gap-1 font-semibold">
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>Switch View Perspective:</span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'owner', label: 'Owner', icon: Crown, activeClass: 'bg-amber-500 text-warm-950 font-bold', v2Locked: false },
                { id: 'manager', label: 'Manager', icon: Briefcase, activeClass: 'bg-saffron-dark text-white font-bold', v2Locked: false },
                { id: 'dispatch', label: 'Dispatcher', icon: Truck, activeClass: 'bg-purple-500 text-white font-bold', v2Locked: isViewOnlyWorkflow },
                { id: 'cashier', label: 'Cashier', icon: Receipt, activeClass: 'bg-amber-500 text-warm-950 font-bold', v2Locked: isViewOnlyWorkflow },
                { id: 'kitchen', label: 'KDS Terminal', icon: ChefHat, activeClass: 'bg-orange-500 text-white font-bold', v2Locked: isViewOnlyWorkflow }
              ].map(item => {
                const IconComponent = item.icon;
                const isActive = effectiveView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'kitchen' && !isViewOnlyWorkflow) {
                        navigate('/kitchen');
                      } else {
                        handleRoleSwitch(item.id as UnifiedDashboardView);
                      }
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-dm transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                      isActive
                        ? `${item.activeClass} shadow-xs ring-2 ring-white/30`
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {item.v2Locked && (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-amber-400/20 text-amber-300 text-[9px] font-mono font-bold">
                        <Lock className="w-2.5 h-2.5" />
                        <span>v2</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">

        {/* Quick KPI Metric Highlights Banner */}
        <div className="space-y-2.5">
          {effectiveView !== 'owner' && effectiveView !== 'manager' && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                data-testid="dashboard-summary-export-csv-btn"
                onClick={() => {
                  const occ = build24HourOccupancySeries({
                    orders: dispatchOrders,
                    occupancyRecords: tableOccupancy,
                    floors
                  });
                  const sales = build7DaySalesRevenueSeries({ orders: dispatchOrders });
                  downloadOccupancyAndRevenueCsv({
                    occupancySeries: occ.series,
                    salesSeries: sales.series,
                    currencyCode: activeTenant?.websiteConfig?.currencyCode || currencySymbol,
                    restaurantName: activeTenant?.name || 'Restaurant'
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-dm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-gold-light" />
                <span>Export to CSV</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-xs">
              <span className="text-xs text-muted font-dm block">Total Dishes</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-bold font-dm text-charcoal">{dishes.length}</span>
                <span className="text-[11px] font-dm text-saffron font-semibold">Active Menu</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-xs">
              <span className="text-xs text-muted font-dm block">Sold Out / 86 Items</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className={`text-2xl font-bold font-dm ${unavailableDishesCount > 0 ? 'text-rose-600' : 'text-charcoal'}`}>
                  {unavailableDishesCount}
                </span>
                <span className="text-[11px] font-dm text-muted font-medium">Real-time</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-xs">
              <span className="text-xs text-muted font-dm block">Active Orders</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-bold font-dm text-charcoal">{pendingOrdersCount}</span>
                <span className="text-[11px] font-dm text-amber-600 font-semibold">Kitchen/Floor</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-xs">
              <span className="text-xs text-muted font-dm block">Dining Tables</span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-bold font-dm text-charcoal">
                  {activeTenant?.tableCount || 12}
                </span>
                <span className="text-[11px] font-dm text-forest font-semibold">QR Standees</span>
              </div>
            </div>
          </div>
        </div>

        {/* 24-Hour Table Occupancy & 7-Day Sales Revenue Summary Card (visible on Dashboard overview) */}
        {((effectiveView === 'owner' && ownerTab !== 'occupancy') ||
          (effectiveView === 'manager' && managerTab !== 'occupancy')) && (
          <TableOccupancy24hSummaryCard compact />
        )}

        {/* Employee Shift Tracker Widget (visible on Owner & Manager overview) */}
        {((effectiveView === 'owner' && ownerTab !== 'staff') ||
          (effectiveView === 'manager' && managerTab !== 'shifts')) && (
          <EmployeeShiftTrackerWidget compact />
        )}

        {/* Kitchen Low-Stock Alert System (visible on Manager overview) */}
        {effectiveView === 'manager' && managerTab !== 'low-stock' && (
          <LowStockAlertWidget compact />
        )}

        {/* ========================================================================= */}
        {/* VIEW 1: RESTAURANT OWNER DASHBOARD                                         */}
        {/* ========================================================================= */}
        {effectiveView === 'owner' && (
          <div className="space-y-6">
            {/* Visual Differentiation Banner for Owner */}
            <div className="bg-gradient-to-r from-amber-500/15 via-amber-50 to-orange-50 border-2 border-amber-400/50 rounded-3xl p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 text-white flex items-center justify-center shadow-md shrink-0 ring-4 ring-amber-400/20">
                    <Crown className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-200 text-amber-900 border border-amber-300 uppercase tracking-wider flex items-center gap-1">
                        <Crown className="w-3 h-3 text-amber-800" />
                        Executive & Ownership Role
                      </span>
                      <span className="text-xs font-dm text-muted font-medium">
                        Active Restaurant: <strong className="text-charcoal">{activeTenant?.name}</strong>
                      </span>
                    </div>
                    <h2 className="font-yatra text-xl sm:text-2xl text-charcoal leading-tight">
                      Restaurant Owner Command Studio
                    </h2>
                    <p className="text-xs font-dm text-charcoal/70 max-w-2xl leading-relaxed">
                      Comprehensive business authority: define digital menu hierarchy, manage 86 stockouts, generate printable table standees, inspect scan telemetry, and provision operational staff credentials.
                    </p>
                  </div>
                </div>

                {/* Key Responsibilities Pill Badges */}
                <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-amber-300 text-[11px] font-dm font-semibold text-amber-950 shadow-2xs">
                    <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                    <span>Menu Architecture & Subcategories</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-amber-300 text-[11px] font-dm font-semibold text-amber-950 shadow-2xs">
                    <QrCode className="w-3.5 h-3.5 text-amber-600" />
                    <span>Table QR Standee Studio</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-amber-300 text-[11px] font-dm font-semibold text-amber-950 shadow-2xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                    <span>Staff Terminals & Access Control</span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Owner Tab Navigation */}
            <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setOwnerTab('menu')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  ownerTab === 'menu' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Utensils className="w-4 h-4" />
                <span>Menu Builder & 86 Toggles</span>
                {unavailableDishesCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-rose-600 text-white font-bold">
                    {unavailableDishesCount} 86'd
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('occupancy')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  ownerTab === 'occupancy' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <ToggleRight className="w-4 h-4" />
                <span>Table Occupancy</span>
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('qr')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  ownerTab === 'qr' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>QR Code Generator</span>
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('dispatch')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  ownerTab === 'dispatch' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Live Orders & Dispatch</span>
                {isViewOnlyWorkflow ? (
                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                    ownerTab === 'dispatch' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}>
                    <Lock className="w-2.5 h-2.5" />
                    <span>v2</span>
                  </span>
                ) : (
                  pendingOrdersCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-200 text-amber-950 font-bold">
                      {pendingOrdersCount}
                    </span>
                  )
                )}
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('analytics')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  ownerTab === 'analytics' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Analytics & Scans</span>
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('feedback')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  ownerTab === 'feedback' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <MessageSquareHeart className="w-4 h-4" />
                <span>Guest Feedback</span>
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('settings')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  ownerTab === 'settings' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Palette className="w-4 h-4" />
                <span>Restaurant Branding & Settings</span>
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('reservations')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  ownerTab === 'reservations' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Reservations & Waitlist</span>
                {isViewOnlyWorkflow && (
                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                    ownerTab === 'reservations' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}>
                    <Lock className="w-2.5 h-2.5" />
                    <span>v2</span>
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('loyalty')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  ownerTab === 'loyalty' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Gift className="w-4 h-4" />
                <span>Loyalty CRM</span>
                {isViewOnlyWorkflow && (
                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                    ownerTab === 'loyalty' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}>
                    <Lock className="w-2.5 h-2.5" />
                    <span>v2</span>
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setOwnerTab('staff')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  ownerTab === 'staff' ? 'bg-amber-600 text-white shadow-sm border border-amber-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Staff Terminals</span>
              </button>
            </div>

            {/* Owner Tab Content */}
            <div>
              {ownerTab === 'menu' && <MenuCatalogTab />}
              {ownerTab === 'occupancy' && <RealTimeTableOccupancy />}
              {ownerTab === 'reservations' && (
                isViewOnlyWorkflow ? (
                  <V2LockedFeaturePanel
                    title="Table Reservations & Waitlist Engine"
                    subtitle="Advance dining slot bookings, automated priority waitlist, and floor table seating sync unlock in SaaS v2."
                    v2Capabilities={[
                      'Time-slot capacity gating & priority waitlist promotion',
                      '1-click floor table assignment synced to occupancy board',
                      'Instant WhatsApp & calendar confirmation links',
                    ]}
                    primaryActionLabel="Open Table Occupancy"
                    onPrimaryAction={() => setOwnerTab('occupancy')}
                    onActivateV2={() => activateTenantV2Suite()}
                  />
                ) : (
                  <ReservationsTab />
                )
              )}
              {ownerTab === 'loyalty' && (
                isViewOnlyWorkflow ? (
                  <V2LockedFeaturePanel
                    title="Guest Loyalty & Rewards CRM"
                    subtitle="Earn & redeem repeat-diner points rules, membership tiers, and instant checkout redemptions unlock in SaaS v2."
                    v2Capabilities={[
                      'Configurable points per order & instant checkout redemptions',
                      'Silver, Gold & Royal member multipliers',
                      'Real-time Firestore guest wallet ledger',
                    ]}
                    primaryActionLabel="Return to Menu Builder"
                    onPrimaryAction={() => setOwnerTab('menu')}
                    onActivateV2={() => activateTenantV2Suite()}
                  />
                ) : (
                  <LoyaltyRewardsTab />
                )
              )}
              {ownerTab === 'qr' && <QRCodeTab />}
              {ownerTab === 'dispatch' && (
                isViewOnlyWorkflow ? (
                  <V2LockedFeaturePanel
                    title="Live Orders & Kitchen Dispatch"
                    subtitle="Your workspace is running in v1 Scan-to-View QR Digital Menu mode. Live diner cart checkout and kitchen dispatch are locked until SaaS v2."
                    v2Capabilities={[
                      'Instant diner table ordering & automated KDS routing',
                      'Runner delivery queue & prep pacing SLA timers',
                      'Digital bill settlement & online checkout hooks',
                    ]}
                    primaryActionLabel="Return to Menu Builder"
                    onPrimaryAction={() => setOwnerTab('menu')}
                    onActivateV2={() => activateTenantV2Suite()}
                  />
                ) : (
                  <LiveDispatchTab />
                )
              )}
              {ownerTab === 'analytics' && (
                <div className="space-y-6">
                  <AnalyticsDashboardTab />
                  <OwnerFeedbackInboxCard />
                </div>
              )}
              {ownerTab === 'feedback' && <OwnerFeedbackInboxCard />}
              {ownerTab === 'settings' && <RestaurantSettingsTab />}
              {ownerTab === 'staff' && <StaffRosterManagerTab />}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: OPERATIONS MANAGER DASHBOARD                                      */}
        {/* ========================================================================= */}
        {effectiveView === 'manager' && (
          <div className="space-y-6">
            {/* Visual Differentiation Banner for Manager */}
            <div className="bg-gradient-to-r from-amber-500/15 via-parchment-light to-parchment-light border-2 border-gold/50 rounded-3xl p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-saffron to-saffron-dark text-white flex items-center justify-center shadow-md shrink-0 ring-4 ring-gold/20">
                    <Briefcase className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-gold/30 text-warm-900 border border-gold/50 uppercase tracking-wider flex items-center gap-1">
                        <Briefcase className="w-3 h-3 text-warm-800" />
                        Operations & Shift Supervision
                      </span>
                      <span className="text-xs font-dm text-muted font-medium">
                        Floor Zone: <strong className="text-charcoal">{activeTenant?.tableCount || 12} Tables</strong>
                      </span>
                    </div>
                    <h2 className="font-yatra text-xl sm:text-2xl text-charcoal leading-tight">
                      Floor Operations Manager Workstation
                    </h2>
                    <p className="text-xs font-dm text-charcoal/70 max-w-2xl leading-relaxed">
                      Supervise dining floor flow, execute real-time 86 out-of-stock toggles during peak kitchen rushes, inspect table standee QR deployments, and monitor shift sales telemetry.
                    </p>
                  </div>
                </div>

                {/* Key Responsibilities Pill Badges */}
                <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-gold/50 text-[11px] font-dm font-semibold text-warm-950 shadow-2xs">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                    <span>Real-Time 86 Availability Toggles</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-gold/50 text-[11px] font-dm font-semibold text-warm-950 shadow-2xs">
                    <Grid className="w-3.5 h-3.5 text-saffron" />
                    <span>Dining Table Floor Plan</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-gold/50 text-[11px] font-dm font-semibold text-warm-950 shadow-2xs">
                    <TrendingUp className="w-3.5 h-3.5 text-saffron" />
                    <span>Shift Sales & Popularity Metrics</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Manager Navigation Tabs */}
            <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setManagerTab('menu-86')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  managerTab === 'menu-86' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <AlertTriangle className="w-4 h-4 text-amber-300" />
                <span>Menu & 86 Item Toggles</span>
                {unavailableDishesCount > 0 && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-600 text-white font-bold">
                    {unavailableDishesCount} 86'd
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('menu-scheduling')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  managerTab === 'menu-scheduling' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <CalendarClock className="w-4 h-4" />
                <span>Menu Scheduling</span>
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('occupancy')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  managerTab === 'occupancy' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <ToggleRight className="w-4 h-4" />
                <span>Table Occupancy</span>
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('low-stock')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  managerTab === 'low-stock' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <PackageCheck className="w-4 h-4" />
                <span>Low-Stock Alerts</span>
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('qr-codes')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  managerTab === 'qr-codes' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Grid className="w-4 h-4" />
                <span>QR Code Generator</span>
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('shifts')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  managerTab === 'shifts' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Employee Shifts</span>
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('analytics')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  managerTab === 'analytics' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Sales & Telemetry</span>
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('reservations')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  managerTab === 'reservations' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <CalendarCheck className="w-4 h-4" />
                <span>Reservations</span>
                {isViewOnlyWorkflow && (
                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                    managerTab === 'reservations' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900 border border-amber-200'
                  }`}>
                    <Lock className="w-2.5 h-2.5" />
                    <span>v2</span>
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setManagerTab('history')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  managerTab === 'history' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Order History</span>
              </button>
            </div>

            {/* Manager Content */}
            <div>
              {managerTab === 'menu-86' && <MenuCatalogTab />}
              {managerTab === 'menu-scheduling' && <MenuSchedulingWidget />}
              {managerTab === 'occupancy' && <RealTimeTableOccupancy />}
              {managerTab === 'reservations' && (
                isViewOnlyWorkflow ? (
                  <V2LockedFeaturePanel
                    title="Table Reservations & Waitlist Engine"
                    subtitle="Host seating queue, priority waitlist promotion, and table assignment unlock in SaaS v2."
                    v2Capabilities={[
                      'Live waitlist & confirmed reservation host queue',
                      '1-click floor table assignment & seating status sync',
                      'Automated slot capacity checks on guest booking',
                    ]}
                    primaryActionLabel="Open Table Occupancy"
                    onPrimaryAction={() => setManagerTab('occupancy')}
                    onActivateV2={() => activateTenantV2Suite()}
                  />
                ) : (
                  <ReservationsTab />
                )
              )}
              {managerTab === 'low-stock' && <LowStockAlertWidget />}
              {managerTab === 'qr-codes' && <QRCodeTab />}
              {managerTab === 'shifts' && <EmployeeShiftTrackerWidget />}
              {managerTab === 'analytics' && <AnalyticsDashboardTab />}
              {managerTab === 'history' && <CompletedOrdersTab />}
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 3: DISPATCHER / RUNNER DASHBOARD                                     */}
        {/* ========================================================================= */}
        {effectiveView === 'dispatch' && (
          isViewOnlyWorkflow ? (
            <V2LockedFeaturePanel
              title="Dispatcher & Expediting Console"
              subtitle="Runner expediting and live packing queues are reserved for SaaS v2 interactive ordering workflows."
              v2Capabilities={[
                'Live pickup pass tickets & runner assignment alerts',
                'Preparation countdown timers & course coordination',
                'Completed order ledger & handoff confirmation',
              ]}
              primaryActionLabel="Switch to Owner Menu View"
              onPrimaryAction={() => handleRoleSwitch('owner')}
              onActivateV2={() => activateTenantV2Suite()}
            />
          ) : (
          <div className="space-y-6">
            {/* Visual Differentiation Banner for Dispatcher */}
            <div className="bg-gradient-to-r from-purple-500/15 via-purple-50 to-fuchsia-50 border-2 border-purple-400/50 rounded-3xl p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-purple-700 text-white flex items-center justify-center shadow-md shrink-0 ring-4 ring-purple-400/20">
                    <PackageCheck className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-200 text-purple-900 border border-purple-300 uppercase tracking-wider flex items-center gap-1">
                        <Truck className="w-3 h-3 text-purple-800" />
                        Expediting & Runner Logistics
                      </span>
                      <span className="text-xs font-dm text-muted font-medium">
                        Active Queue: <strong className="text-purple-900">{pendingOrdersCount} Tickets</strong>
                      </span>
                    </div>
                    <h2 className="font-yatra text-xl sm:text-2xl text-charcoal leading-tight">
                      Dispatch & Expediting Terminal
                    </h2>
                    <p className="text-xs font-dm text-charcoal/70 max-w-2xl leading-relaxed">
                      Coordinate kitchen pickup handoffs, monitor preparation timers, verify order completeness, bump tickets to dispatched status, and coordinate runners to diner tables.
                    </p>
                  </div>
                </div>

                {/* Key Responsibilities Pill Badges */}
                <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-purple-300 text-[11px] font-dm font-semibold text-purple-950 shadow-2xs">
                    <Send className="w-3.5 h-3.5 text-purple-600" />
                    <span>Table Delivery & Runner Dispatch</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-purple-300 text-[11px] font-dm font-semibold text-purple-950 shadow-2xs">
                    <Timer className="w-3.5 h-3.5 text-purple-600" />
                    <span>Prep Pacing & Ticket Bump</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-purple-300 text-[11px] font-dm font-semibold text-purple-950 shadow-2xs">
                    <Archive className="w-3.5 h-3.5 text-purple-600" />
                    <span>Completed Orders Archive</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Dispatch Navigation Tabs */}
            <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDispatchTab('live-queue')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  dispatchTab === 'live-queue' ? 'bg-purple-600 text-white shadow-sm border border-purple-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <PackageCheck className="w-4 h-4" />
                <span>Live Packing & Dispatch Queue</span>
                {pendingOrdersCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-200 text-purple-950 font-bold">
                    {pendingOrdersCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDispatchTab('completed')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  dispatchTab === 'completed' ? 'bg-purple-600 text-white shadow-sm border border-purple-700' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Archive className="w-4 h-4" />
                <span>Completed Orders Archive</span>
              </button>
            </div>

            {/* Dispatch Content */}
            <div>
              {dispatchTab === 'live-queue' && <LiveDispatchTab />}
              {dispatchTab === 'completed' && <CompletedOrdersTab />}
            </div>
          </div>
          )
        )}

        {/* ========================================================================= */}
        {/* VIEW 4: FRONT DESK CASHIER DASHBOARD                                      */}
        {/* ========================================================================= */}
        {effectiveView === 'cashier' && (
          isViewOnlyWorkflow ? (
            <V2LockedFeaturePanel
              title="Cashier POS & Thermal Billing Register"
              subtitle="Front-desk billing terminals, itemized GST receipts, and table settlements unlock in SaaS v2 interactive ordering."
              v2Capabilities={[
                '80mm & 58mm thermal POS receipt printing with tax splits',
                'Per-table settlement & split-bill reconciliation',
                'Direct UPI/Razorpay payment capture verification',
              ]}
              primaryActionLabel="Switch to Owner Menu View"
              onPrimaryAction={() => handleRoleSwitch('owner')}
              onActivateV2={() => activateTenantV2Suite()}
            />
          ) : (
          <div className="space-y-6">
            {/* Visual Differentiation Banner for Cashier */}
            <div className="bg-gradient-to-r from-amber-500/15 via-amber-50 to-parchment-light border-2 border-gold-light/50 rounded-3xl p-5 sm:p-6 shadow-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-saffron to-saffron-dark text-white flex items-center justify-center shadow-md shrink-0 ring-4 ring-gold-light/20">
                    <Receipt className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-200 text-amber-900 border border-amber-300 uppercase tracking-wider flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-amber-800" />
                        Billing POS & Financial Settlement
                      </span>
                      <span className="text-xs font-dm text-muted font-medium">
                        Register Status: <strong className="text-amber-800">Online & Ready</strong>
                      </span>
                    </div>
                    <h2 className="font-yatra text-xl sm:text-2xl text-charcoal leading-tight">
                      Cashier & POS Front Desk Terminal
                    </h2>
                    <p className="text-xs font-dm text-charcoal/70 max-w-2xl leading-relaxed">
                      Produce compliant thermal receipts with GST breakdowns, process table settlements, manage dynamic live dish pricing, and reconcile daily register totals.
                    </p>
                  </div>
                </div>

                {/* Key Responsibilities Pill Badges */}
                <div className="flex flex-wrap lg:flex-col items-start lg:items-end gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-amber-300 text-[11px] font-dm font-semibold text-warm-950 shadow-2xs">
                    <Printer className="w-3.5 h-3.5 text-saffron" />
                    <span>Thermal POS Printing</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-amber-300 text-[11px] font-dm font-semibold text-warm-950 shadow-2xs">
                    <Wallet className="w-3.5 h-3.5 text-saffron" />
                    <span>Table Bill Settlement</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-amber-300 text-[11px] font-dm font-semibold text-warm-950 shadow-2xs">
                    <Tag className="w-3.5 h-3.5 text-saffron" />
                    <span>Live Pricing & Discounts</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Cashier Navigation Tabs */}
            <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setCashierTab('receipts')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  cashierTab === 'receipts' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Receipt className="w-4 h-4" />
                <span>Receipt Generator & POS Printer</span>
              </button>

              <button
                type="button"
                onClick={() => setCashierTab('settled')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  cashierTab === 'settled' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <Wallet className="w-4 h-4" />
                <span>Settled Billing History</span>
              </button>

              <button
                type="button"
                onClick={() => setCashierTab('pricing')}
                className={`px-4 py-2.5 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                  cashierTab === 'pricing' ? 'bg-saffron text-white shadow-sm border border-saffron-dark' : 'text-charcoal hover:bg-parchment'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Sales Pricing Table</span>
              </button>
            </div>

            {/* Cashier Content */}
            <div>
              {cashierTab === 'receipts' && <ReceiptGenerator />}
              {cashierTab === 'settled' && <CompletedOrdersTab />}
              {cashierTab === 'pricing' && <LiveSalesPricingTable />}
            </div>
          </div>
          )
        )}

        {/* ========================================================================= */}
        {/* VIEW: KDS TERMINAL (LOCKED IN V1 VIEW-ONLY)                               */}
        {/* ========================================================================= */}
        {effectiveView === 'kitchen' && isViewOnlyWorkflow && (
          <V2LockedFeaturePanel
            title="Kitchen Display Screen (KDS) Terminal"
            subtitle="Live KDS audio order routing is locked while this restaurant runs in v1 Scan-to-View QR Digital Menu mode."
            v2Capabilities={[
              'Fullscreen kitchen ticket cards with instant audio chimes',
              'Station-by-station prep filtering & 1-tap bump actions',
              'Course firing priority for busy dinner rushes',
            ]}
            primaryActionLabel="Switch to Owner Menu View"
            onPrimaryAction={() => handleRoleSwitch('owner')}
            onActivateV2={() => activateTenantV2Suite()}
          />
        )}

        {/* ========================================================================= */}
        {/* VIEW 5: SUPER ADMIN PLATFORM GOVERNANCE VIEW                              */}
        {/* ========================================================================= */}
        {effectiveView === 'super-admin' && (
          <div className="space-y-6">
            <SuperAdminTab />
          </div>
        )}

      </main>

      {/* Interactive Testing Panel Modal */}
      <RestaurantTestingPanelModal
        isOpen={showTestingModal}
        onClose={() => setShowTestingModal(false)}
      />
    </div>
  );
};
