import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Utensils, 
  Sparkles, 
  ClipboardList, 
  Layers, 
  Package, 
  TrendingUp, 
  BarChart2, 
  Image as ImageIcon, 
  QrCode, 
  LayoutGrid, 
  Sliders, 
  Building2, 
  ShieldCheck, 
  ChefHat, 
  Palette, 
  Radio, 
  ArrowRight,
  ArrowLeft,
  UserCheck,
  CheckCircle2,
  Lock,
  Key,
  Users,
  Plus,
  Info,
  ChevronRight,
  ChevronDown,
  Shield,
  HelpCircle,
  X,
  BookOpen,
  ExternalLink,
  Flame,
  Activity,
  Search,
  Filter,
  ShieldAlert,
  Server,
  ToggleRight,
  CalendarCheck,
  Gift,
  LogOut
} from 'lucide-react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { JaliTexture } from '../components/JaliTexture';
import { IsolatedErrorBoundary } from '../components/common/ErrorBoundary';
import { SuperAdminTab } from '../components/admin/SuperAdminTab';
import { RestaurantSettingsTab } from '../components/admin/RestaurantSettingsTab';
import { MenuCatalogTab } from '../components/admin/MenuCatalogTab';
import { LiveDispatchTab } from '../components/admin/LiveDispatchTab';
import { HomepageSectionsManagerTab } from '../components/admin/HomepageSectionsManagerTab';
import { OfficeBoxConfigTab } from '../components/admin/OfficeBoxConfigTab';
import { LiveSalesPricingTable } from '../components/admin/LiveSalesPricingTable';
import { HeroManagerTab } from '../components/admin/HeroManagerTab';
import { AnalyticsDashboardTab } from '../components/admin/AnalyticsDashboardTab';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';
import { QRCodeTab } from '../components/admin/QRCodeTab';
import { GatewayCardsManagerTab } from '../components/admin/GatewayCardsManagerTab';
import { OrderHistoryTab } from '../components/admin/OrderHistoryTab';
import { CompletedOrdersTab } from '../components/admin/CompletedOrdersTab';
import { WelcomeStudioTab } from '../components/admin/WelcomeStudioTab';
import { StaffRosterManagerTab } from '../components/admin/StaffRosterManagerTab';
import { RolePermissionsManagerModal } from '../components/admin/RolePermissionsManagerModal';
import { OnboardingStepper } from '../components/admin/OnboardingStepper';
import { AuditLogViewerModal } from '../components/admin/AuditLogViewerModal';
import { RateLimiterTelemetryModal } from '../components/admin/RateLimiterTelemetryModal';
import { RestaurantAdminSidebar } from '../components/admin/RestaurantAdminSidebar';
import { CmsManagerTab } from '../components/admin/CmsManagerTab';
import { SystemScalabilityReport } from '../components/admin/SystemScalabilityReport';
import { FigmaDesignExporterTab } from '../components/admin/FigmaDesignExporterTab';
import { RealTimeTableOccupancy } from '../components/manager/RealTimeTableOccupancy';
import { ReservationsTab } from '../components/admin/ReservationsTab';
import { LoyaltyRewardsTab } from '../components/admin/LoyaltyRewardsTab';
import { V2LockedFeaturePanel } from '../components/common/V2LockedFeaturePanel';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { 
  AdminFeatureKey, 
  ADMIN_AVAILABLE_FEATURES, 
  DEFAULT_RESTAURANT_ROLES, 
  CustomRolePanel 
} from '../types/adminRoles';

interface AdminProps {
  defaultMode?: 'restaurant-workspace' | 'super-admin';
}

export const Admin: React.FC<AdminProps> = ({ defaultMode }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  
  const initialMode = defaultMode || 
    (searchParams.get('mode') === 'super-admin' || location.pathname === '/super-admin' 
      ? 'super-admin' 
      : 'restaurant-workspace');

  const { 
    restaurantName, 
    dispatchOrders, 
    dishes, 
    categories, 
    tenants, 
    activeTenant, 
    switchTenant,
    activeStaffRoleId,
    setActiveStaffRoleId,
    activateTenantV2Suite
  } = useMenu();

  const { 
    user, 
    isSuperAdmin, 
    setIsAuthModalOpen, 
    quickSignInAs,
    signInWithGooglePopup,
    signInWithTestCredential,
    logout
  } = useAuth();
  const userEmail = user?.email?.toLowerCase();
  const hasSuperAdminAccess = 
    isSuperAdmin || 
    user?.isSuperAdmin === true ||
    user?.role === 'super-admin' ||
    userEmail === 'officialgungungupta13@gmail.com' ||
    userEmail === 'admin@sriharivansh.com' ||
    userEmail === 'admin@foodbite.app';
  const isStaffOrAdmin = Boolean(
    user &&
      !hasSuperAdminAccess &&
      user.role !== 'super-admin' &&
      (user.role === 'owner' ||
        user.role === 'manager' ||
        user.role === 'kitchen' ||
        user.role === 'dispatch' ||
        user.role === 'cashier' ||
        user.role === 'admin')
  );

  const [isSpectatorPreview, setIsSpectatorPreview] = useState(
    () => searchParams.get('preview') === 'sandbox' || searchParams.get('preview') === 'spectator'
  );
  const [gatePin, setGatePin] = useState('');
  const [gatePinError, setGatePinError] = useState<string | null>(null);
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleSignInError, setGoogleSignInError] = useState<string | null>(null);

  useEffect(() => {
    const previewMode = searchParams.get('preview');
    if (previewMode === 'sandbox' || previewMode === 'spectator') {
      setIsSpectatorPreview(true);
    }
  }, [searchParams]);

  const handleDirectGoogleLogin = async () => {
    setIsGoogleSigningIn(true);
    setGoogleSignInError(null);
    const res = await signInWithGooglePopup('owner');
    setIsGoogleSigningIn(false);
    if (!res.success && res.error) {
      setGoogleSignInError(res.error);
    }
  };

  const handleTestCredentialLogin = async (credId: string) => {
    await signInWithTestCredential(credId);
    setActiveStaffRoleId('role-owner');
  };

  const handleGatePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGatePinError(null);
    const pin = gatePin.trim();
    if (!pin) return;

    // 1. Check Owner PIN
    const ownerCustomPin = localStorage.getItem(`custom_pin_${activeTenant.id}_owner`);
    const ownerRolePin = activeTenant.customRoles?.find(r => r.roleType === 'owner' || r.id === 'role-owner')?.passcode || '1234';
    const effectiveOwnerPin = ownerCustomPin || ownerRolePin;

    // 2. Check Kitchen PIN
    const kitchenCustomPin = localStorage.getItem(`custom_pin_${activeTenant.id}_kitchen`);
    const kitchenRolePin = activeTenant.customRoles?.find(r => r.roleType === 'kitchen' || r.id === 'role-kitchen')?.passcode || '0000';
    const effectiveKitchenPin = kitchenCustomPin || kitchenRolePin;

    if (pin === effectiveOwnerPin) {
      await quickSignInAs('owner');
      setActiveStaffRoleId('role-owner');
      setGatePin('');
    } else if (pin === effectiveKitchenPin) {
      await quickSignInAs('kitchen');
      setActiveStaffRoleId('role-kitchen');
      setGatePin('');
    } else {
      setGatePinError('Invalid Restaurant Staff PIN. Enter your 4-digit Owner or Management Team PIN.');
    }
  };

  // Master Mode: 'restaurant-workspace' or 'super-admin'
  const [masterMode, setMasterMode] = useState<'restaurant-workspace' | 'super-admin'>(initialMode);

  // Sync mode if URL changes
  useEffect(() => {
    if (defaultMode) {
      setMasterMode(defaultMode);
    } else if (location.pathname === '/super-admin' || searchParams.get('mode') === 'super-admin') {
      setMasterMode('super-admin');
    } else if (location.pathname === '/owner' || searchParams.get('mode') === 'restaurant-workspace') {
      setMasterMode('restaurant-workspace');
    }
  }, [defaultMode, location.pathname, searchParams]);

  // Role permissions modal
  const [showRoleModal, setShowRoleModal] = useState(false);

  // Centralized Audit Log and Rate Limit Telemetry Modals
  const [isAuditLogOpen, setIsAuditLogOpen] = useState(false);
  const [isRateLimitOpen, setIsRateLimitOpen] = useState(false);

  // Access Guide Drawer/Modal
  const [showAccessGuide, setShowAccessGuide] = useState(false);

  // PIN verification dialog when switching roles with passcode
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);

  // Available roles for active tenant
  const activeRoles: CustomRolePanel[] = activeTenant?.customRoles && activeTenant.customRoles.length > 0
    ? activeTenant.customRoles
    : DEFAULT_RESTAURANT_ROLES;

  const currentRole = activeRoles.find(r => r.id === activeStaffRoleId) || activeRoles[0] || DEFAULT_RESTAURANT_ROLES[0];

  const isViewOnlyWorkflow = activeTenant?.orderWorkflow === 'view_only';
  const isOfficeBoxLocked = activeTenant?.featureEntitlements?.officeBoxService === false;

  // Active Feature Tab within Restaurant Workspace - default to menu-catalog in v1 QR Menu mode
  const [activeFeatureTab, setActiveFeatureTab] = useState<AdminFeatureKey>(() =>
    activeTenant?.orderWorkflow === 'view_only' ? 'menu-catalog' : 'live-orders'
  );

  // Sync default landing tab when switching into a view_only restaurant
  useEffect(() => {
    if (activeTenant?.orderWorkflow === 'view_only') {
      setActiveFeatureTab((prev) =>
        prev === 'live-orders' || prev === 'completed-orders' || prev === 'table-dispatch'
          ? 'menu-catalog'
          : prev
      );
    }
  }, [activeTenant?.id, activeTenant?.orderWorkflow]);

  // Sub-tabs state for complex features
  const [storefrontSubTab, setStorefrontSubTab] = useState<'homepage-sections' | 'gateway' | 'hero'>('homepage-sections');
  const [analyticsSubTab, setAnalyticsSubTab] = useState<'firestore-analytics' | 'charts' | 'pricing'>('firestore-analytics');

  // Optional category filter for tabs
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<'all' | 'daily-operations' | 'tables-qr' | 'analytics-insights' | 'storefront-marketing' | 'settings-config'>('all');

  // Keep activeFeatureTab valid when role changes
  useEffect(() => {
    if (currentRole && currentRole.allowedFeatures && currentRole.allowedFeatures.length > 0) {
      if (!currentRole.allowedFeatures.includes(activeFeatureTab)) {
        setActiveFeatureTab(
          isViewOnlyWorkflow && currentRole.allowedFeatures.includes('menu-catalog')
            ? 'menu-catalog'
            : currentRole.allowedFeatures[0]
        );
      }
    }
  }, [currentRole, activeFeatureTab, isViewOnlyWorkflow]);

  // Count active live kitchen orders
  const activeOrdersCount = dispatchOrders.filter(o => 
    o.status === 'received' || o.status === 'preparing' || o.status === 'dispatched'
  ).length;

  const unavailableDishesCount = dishes.filter(d => d.isAvailable === false).length;

  const handleRoleSelect = (role: CustomRolePanel) => {
    if (role.id === currentRole.id) return;

    // If role has a passcode set and is not the current role, prompt PIN
    if (role.passcode && role.passcode !== '0000' && role.passcode !== '1234') {
      setPendingRoleId(role.id);
      setEnteredPin('');
      setPinError(false);
    } else {
      setActiveStaffRoleId(role.id);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRoleId) return;
    const targetRole = activeRoles.find(r => r.id === pendingRoleId);
    if (targetRole && targetRole.passcode === enteredPin) {
      setActiveStaffRoleId(pendingRoleId);
      setPendingRoleId(null);
      setEnteredPin('');
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  // Helper to render feature icons
  const getFeatureIcon = (featureKey: AdminFeatureKey) => {
    switch (featureKey) {
      case 'live-orders': return <ClipboardList className="w-4 h-4" />;
      case 'completed-orders': return <CheckCircle2 className="w-4 h-4" />;
      case 'menu-catalog': return <Utensils className="w-4 h-4" />;
      case 'table-dispatch': return <ChefHat className="w-4 h-4" />;
      case 'table-occupancy': return <ToggleRight className="w-4 h-4" />;
      case 'reservations': return <CalendarCheck className="w-4 h-4" />;
      case 'loyalty-rewards': return <Gift className="w-4 h-4" />;
      case 'qr-codes': return <QrCode className="w-4 h-4" />;
      case 'sales-analytics': return <BarChart2 className="w-4 h-4" />;
      case 'storefront-gateway': return <LayoutGrid className="w-4 h-4" />;
      case 'office-box': return <Package className="w-4 h-4" />;
      case 'welcome-studio': return <Sparkles className="w-4 h-4" />;
      case 'staff-roster': return <Users className="w-4 h-4" />;
      case 'restaurant-profile': return <Building2 className="w-4 h-4" />;
      case 'scalability-report': return <Server className="w-4 h-4" />;
      default: return <Sparkles className="w-4 h-4" />;
    }
  };

  // Filter allowed features by role
  const roleAllowedFeatures = ADMIN_AVAILABLE_FEATURES.filter(f => 
    currentRole.allowedFeatures.includes(f.key)
  );

  // Filter by category if selected
  const displayedFeatures = selectedCategoryFilter === 'all' 
    ? roleAllowedFeatures 
    : roleAllowedFeatures.filter(f => f.category === selectedCategoryFilter);

  // Group features by category
  const categoriesList = [
    { id: 'daily-operations', name: 'Daily Operations', icon: '⚡', desc: 'Orders, Menu & Table Dispatch' },
    { id: 'tables-qr', name: 'QR & Dining Tables', icon: '📱', desc: 'Standees & Table Links' },
    { id: 'analytics-insights', name: 'Insights & Revenue', icon: '📈', desc: 'Charts & Sales Tables' },
    { id: 'storefront-marketing', name: 'Storefront & Marketing', icon: '🎨', desc: 'Homepage & Office Thalis' },
    { id: 'settings-config', name: 'Settings & Identity', icon: '⚙️', desc: 'Brand & Hours' },
  ];

  // Strictly isolate Restaurant Website Admin away from Super Admin accounts
  if (masterMode === 'restaurant-workspace' && hasSuperAdminAccess) {
    return (
      <div className="relative overflow-hidden min-h-screen bg-parchment flex items-center justify-center p-4">
        <JaliTexture variant="jali" opacity={0.25} />
        <div className="relative z-10 max-w-lg w-full bg-white rounded-3xl border border-gold/40 shadow-2xl p-6 sm:p-8 space-y-5 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-700">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-amber-300 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider">
              <Lock className="w-3 h-3" />
              <span>Tenant Website Isolation Policy</span>
            </span>
            <h2 className="font-yatra text-2xl text-forest-dark">
              Restaurant Owner &amp; Team Only
            </h2>
            <p className="text-xs sm:text-sm font-dm text-charcoal/75 leading-relaxed">
              You are signed in as a Platform <strong>Super Admin</strong> ({user?.email}). By platform privacy design, Super Admins cannot access individual restaurant website admin panels. Only the restaurant owner and authorized management team members can manage their website workspace.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <Link
              to="/super-admin"
              className="flex-1 py-3 px-4 rounded-xl bg-warm-900 hover:bg-warm-800 text-white text-xs font-dm font-bold flex items-center justify-center gap-2 transition-all shadow-sm"
            >
              <ShieldCheck className="w-4 h-4 text-gold-400" />
              <span>Open Super Admin Control Plane</span>
            </Link>
            <button
              type="button"
              onClick={() => logout()}
              className="flex-1 py-3 px-4 rounded-xl bg-saffron-600 hover:bg-saffron-700 text-white text-xs font-dm font-bold flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-gold-200" />
              <span>Sign Out to Switch Account</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // If the user is neither authenticated restaurant staff/owner nor previewing as spectator, show security gate
  if (masterMode === 'restaurant-workspace' && !isStaffOrAdmin && !isSpectatorPreview) {
    return (
      <div className="relative overflow-hidden min-h-screen bg-parchment flex items-center justify-center p-4">
        <JaliTexture variant="jali" opacity={0.25} />
        
        <div className="relative z-10 max-w-lg w-full bg-white rounded-3xl border border-gold/40 shadow-2xl p-6 sm:p-8 space-y-6">
          {/* Back to Platform Link */}
          <div className="flex items-center justify-between pb-2 border-b border-gold/20">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-dm font-bold text-charcoal/70 hover:text-forest-dark transition-colors group"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Foodie Bite Platform</span>
            </Link>
            <Link
              to="/menu"
              className="text-xs font-dm font-bold text-saffron hover:underline"
            >
              Diner Demo ↗
            </Link>
          </div>

          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-forest/10 border border-forest/20 flex items-center justify-center text-forest shadow-inner">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-full text-xs font-dm font-bold">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>Protected Restaurant Workspace</span>
            </div>
            <h2 className="font-yatra text-2xl sm:text-3xl text-forest-dark">
              Staff & Owner Sign-In
            </h2>
            <p className="text-xs sm:text-sm font-dm text-charcoal/70 leading-relaxed">
              Operational controls (item 86 stock toggles, live kitchen dispatch, and menu editing) are restricted to authorized restaurant staff. Spectators cannot turn items on or off.
            </p>
          </div>

          {/* Direct Google Sign-In */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleDirectGoogleLogin}
              disabled={isGoogleSigningIn}
              className="w-full py-3 px-4 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-stone-800 text-xs font-dm font-bold transition-all shadow-xs flex items-center justify-center gap-3 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{isGoogleSigningIn ? 'Signing in with Google...' : 'Continue with Google Account'}</span>
            </button>
            {googleSignInError && (
              <p className="text-xs font-dm text-rose-600 font-semibold text-center">
                ⚠️ {googleSignInError}
              </p>
            )}
          </div>

          <div className="relative flex py-1 items-center">
            <div className="flex-grow border-t border-gold/20" />
            <span className="flex-shrink mx-3 text-[10px] font-dm uppercase text-stone-400 font-bold tracking-wider">or sign in with credentials</span>
            <div className="flex-grow border-t border-gold/20" />
          </div>

          {/* Quick Staff PIN Pad */}
          <form onSubmit={handleGatePinSubmit} className="space-y-4 bg-parchment/60 p-4 rounded-2xl border border-gold/20">
            <div className="flex items-center justify-between">
              <label htmlFor="staff-gate-pin-input" className="text-xs font-dm font-bold text-saffron-700 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-saffron-500" />
                <span>Staff / Owner PIN</span>
              </label>
              <span className="text-[10px] font-mono text-warm-500">4–6 digits</span>
            </div>
            
            <div className="flex items-center gap-2">
              <input
                id="staff-gate-pin-input"
                type="password"
                maxLength={6}
                value={gatePin}
                onChange={(e) => {
                  setGatePin(e.target.value.replace(/\D/g, ''));
                  setGatePinError(null);
                }}
                placeholder="Enter 4-digit Staff PIN"
                className="flex-1 px-4 py-3 rounded-xl border border-gold/40 bg-white font-mono text-lg tracking-widest text-center text-forest-dark focus:outline-hidden focus:ring-2 focus:ring-forest/30"
                autoFocus
              />
              <button
                type="submit"
                disabled={!gatePin}
                className="px-5 py-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold tracking-wide transition-all shadow-md hover:shadow-lg disabled:opacity-40 cursor-pointer"
              >
                Unlock
              </button>
            </div>

            {gatePinError && (
              <p className="text-xs font-dm text-rose-600 font-semibold text-center">
                ⚠️ {gatePinError}
              </p>
            )}
          </form>

          {/* Alternative Auth Methods */}
          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsAuthModalOpen(true)}
              className="w-full py-2.5 px-4 rounded-xl border border-gold/40 hover:border-gold bg-white hover:bg-parchment text-forest-dark text-xs font-dm font-bold transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-4 h-4 text-saffron" />
              <span>Sign In with Email & Password Modal</span>
            </button>

            <div className="flex items-center justify-between gap-3 pt-2 text-xs font-dm">
              <Link
                to="/menu"
                className="text-forest hover:text-forest-dark underline font-medium cursor-pointer"
              >
                ← Back to Diner Menu
              </Link>
              <button
                type="button"
                onClick={() => setIsSpectatorPreview(true)}
                className="text-charcoal/60 hover:text-charcoal underline cursor-pointer"
                title="View admin interface in read-only mode"
              >
                Preview Read-Only Spectator Mode
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden min-h-screen bg-parchment pb-20">
      <JaliTexture variant="jali" opacity={0.20} />
      
      <div id="admin-panel" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 select-none">
        
        {/* Spectator Read-Only Mode Banner */}
        {!isStaffOrAdmin && (
          <div className="bg-amber-50 border-2 border-amber-300 text-amber-950 p-4 rounded-3xl shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-200 text-amber-900 rounded-xl shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-dm font-bold text-sm text-amber-950">
                  Spectator Mode (Read-Only)
                </h4>
                <p className="text-xs font-dm text-amber-800">
                  You are viewing the restaurant workspace as a guest. All 86 stock on/off toggles, menu edits, and delete actions are strictly locked to prevent unauthorized changes.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsSpectatorPreview(false);
                  if (searchParams.get('preview')) {
                    const next = new URLSearchParams(searchParams);
                    next.delete('preview');
                    setSearchParams(next, { replace: true });
                  }
                }}
                className="px-4 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer"
              >
                Sign In as Staff
              </button>
            </div>
          </div>
        )}

        {/* Top Header Bar: Isolated per view (Super Admin vs Restaurant Admin) */}
        {masterMode === 'super-admin' ? (
          <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-3xl border border-slate-700 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 shrink-0">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-yatra text-xl sm:text-2xl text-white">Platform Super Admin</span>
                  <span className="px-2 py-0.5 bg-amber-400/20 text-amber-300 border border-amber-400/30 rounded-md text-[10px] font-dm font-bold uppercase tracking-wider">
                    Control Plane
                  </span>
                </div>
                <p className="text-xs font-dm text-slate-300">
                  Global multi-tenant governance, entitlements, audit logs & telemetry
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/menu?table=1"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-2xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Preview digital menu"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Guest Menu ↗</span>
              </Link>

              <Link
                to="/manual"
                className="px-3.5 py-2 rounded-2xl bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-200 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Open user manual"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>Manual</span>
              </Link>

              {/* Centralized Audit Log Modal Trigger (ONLY Super Admin - Hidden from Restaurant Admins) */}
              {hasSuperAdminAccess && (
                <button
                  type="button"
                  onClick={() => setIsAuditLogOpen(true)}
                  className="px-3.5 py-2 rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Inspect centralized audit log trail across all restaurants"
                >
                  <Activity className="w-3.5 h-3.5 text-amber-400" />
                  <span>Audit Logs</span>
                </button>
              )}

              {/* Rate Limiter Telemetry Modal Trigger (ONLY Super Admin - Hidden from Restaurant Admins) */}
              {hasSuperAdminAccess && (
                <button
                  type="button"
                  onClick={() => setIsRateLimitOpen(true)}
                  className="px-3.5 py-2 rounded-2xl bg-forest/30 hover:bg-forest/45 border border-gold/40 text-parchment text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Inspect backend rate limiting and token bucket"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-gold" />
                  <span>Rate Limits</span>
                </button>
              )}

              {/* Figma & Vector Design Asset Studio Trigger (ONLY Super Admin - Not for Restaurant) */}
              {hasSuperAdminAccess && (
                <button
                  type="button"
                  onClick={() => {
                    setMasterMode('super-admin');
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-500/40 text-purple-200 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                  title="Super Admin Figma Studio: Download separate PNG & SVG for every platform page"
                >
                  <Palette className="w-3.5 h-3.5 text-purple-300" />
                  <span>Figma Studio (PNG/SVG)</span>
                </button>
              )}

            </div>
          </div>
        ) : (
          /* Top Header Bar for Restaurant Admin: Clean, strictly restaurant features (NO Figma Kit) */
          <div className="bg-white/95 backdrop-blur-md p-3.5 sm:p-4 rounded-3xl border border-gold/40 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-2xl bg-forest/10 border border-gold/30 text-forest-dark shrink-0">
                <Building2 className="w-6 h-6 text-forest" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-yatra text-xl sm:text-2xl text-forest-dark">{restaurantName}</span>
                  <span className="px-2 py-0.5 bg-forest/10 text-forest-dark rounded-md text-[10px] font-dm font-bold uppercase tracking-wider">
                    Live Online
                  </span>
                </div>
                <p className="text-xs font-dm text-charcoal/70">
                  {activeTenant?.tagline || 'Digital QR Menu & Real-Time Restaurant Management'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Back to Foodie Bite SaaS Platform Link */}
              <Link
                to="/"
                className="px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Return to Foodie Bite home"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-slate-600" />
                <span>Foodie Bite Platform</span>
              </Link>

              {/* Live Customer Menu Link */}
              <Link
                to="/menu?table=1"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-2xl bg-saffron/10 border border-saffron/30 text-saffron-dark hover:bg-saffron/20 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                title="Open the live customer-facing digital menu in a new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Customer Menu ↗</span>
              </Link>

              <Link
                to="/manual"
                className="px-3.5 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 hover:bg-amber-500/20 text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Open the step-by-step visual User Manual"
              >
                <BookOpen className="w-3.5 h-3.5 text-amber-700" />
                <span>Manual</span>
              </Link>

              <button
                type="button"
                onClick={() => setShowAccessGuide(true)}
                className="px-3.5 py-2 rounded-2xl bg-parchment-light border border-gold/30 text-charcoal/80 hover:text-charcoal hover:border-gold text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                title="Learn how restaurant panels and staff role permissions work"
              >
                <HelpCircle className="w-3.5 h-3.5 text-saffron" />
                <span className="hidden sm:inline">How Access Works</span>
                <span className="sm:hidden">Guide</span>
              </button>

              {/* Active Restaurant Switcher (Scoped to Owner/Team) */}
              <div className="flex items-center gap-2">
                <select
                  value={activeTenant?.id || ''}
                  onChange={(e) => switchTenant(e.target.value)}
                  className="bg-white border border-gold/40 rounded-2xl px-3 py-2 text-xs font-dm font-bold text-charcoal focus:outline-hidden focus:border-saffron cursor-pointer shadow-2xs"
                  title="Select restaurant profile"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} (/{t.slug})
                    </option>
                  ))}
                </select>

                <Link
                  to="/register"
                  className="px-3 py-2 rounded-2xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                  title="Register a new restaurant on our platform"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-300" />
                  <span className="hidden sm:inline">Register Restaurant</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 1: SUPER ADMIN PLATFORM (Strictly Super Admin Governance Only) */}
        {masterMode === 'super-admin' ? (
          hasSuperAdminAccess ? (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <IsolatedErrorBoundary title="Super Admin Platform Error" message="An issue occurred in the Super Admin console. Other restaurant features are unaffected.">
                <SuperAdminTab />
              </IsolatedErrorBoundary>
            </motion.div>
          ) : (
            <div className="p-8 bg-slate-900 border border-slate-700 rounded-3xl text-white space-y-4 max-w-xl mx-auto text-center my-12 shadow-2xl">
              <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-2xl flex items-center justify-center mx-auto border border-red-500/30">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="font-serif text-2xl font-bold text-amber-300">
                Super Admin Privileges Required
              </h2>
              <p className="text-xs text-warm-200 leading-relaxed">
                Centralized audit logs and cross-tenant governance are restricted to verified Super Administrators.
                Signed in as ({user?.email || 'Restaurant Staff'}).
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <Link
                  to="/super-admin"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <ShieldCheck className="w-4 h-4 text-slate-950" />
                  <span>Open Super Admin Control Plane</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMasterMode('restaurant-workspace')}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-all cursor-pointer border border-slate-600"
                >
                  Return to Restaurant Workspace
                </button>
              </div>
            </div>
          )
        ) : (
          /* VIEW 2: RESTAURANT ADMIN WORKSPACE */
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            {/* Dedicated Restaurant Sidebar with Live Operational Sanity Check */}
            <RestaurantAdminSidebar
              activeTab={activeFeatureTab}
              onSelectTab={(tab) => setActiveFeatureTab(tab)}
              onOpenRoleModal={() => setShowRoleModal(true)}
              activeOrdersCount={activeOrdersCount}
            />

            {/* Main Content Workspace Area */}
            <div className="flex-1 w-full min-w-0 space-y-6">

              {/* Quick Operational Role & Access Bar */}
              <div className="bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl border border-gold/30 shadow-2xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-xs font-dm font-bold text-charcoal/70 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-saffron" />
                    <span>Staff Role:</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-forest/10 border border-gold/30 text-xs font-dm font-bold text-forest-dark flex items-center gap-1.5">
                    {currentRole.name}
                    <span className="text-[10px] text-charcoal/60">({currentRole.allowedFeatures.length} accessible modules)</span>
                  </span>

                  <div className="flex items-center gap-1.5 ml-1">
                    {activeRoles.map(role => (
                      <button
                        key={role.id}
                        type="button"
                        onClick={() => handleRoleSelect(role)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-dm font-medium transition-all cursor-pointer ${
                          role.id === currentRole.id
                            ? 'bg-forest text-white font-bold shadow-2xs'
                            : 'bg-parchment-light hover:bg-gold/20 text-charcoal/80 border border-gold/20'
                        }`}
                      >
                        {role.name}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRoleModal(true)}
                  className="text-xs font-dm font-bold text-forest hover:text-forest-dark flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Manage Roles</span>
                </button>
              </div>

              {/* RENDERED ACTIVE FEATURE PANELS */}
              
              {/* Feature 1: Live WhatsApp Orders & Pipeline */}
              {activeFeatureTab === 'live-orders' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {isViewOnlyWorkflow ? (
                    <V2LockedFeaturePanel
                      title="Live Kitchen Ordering & KDS Queue"
                      subtitle="This outlet is running in v1 Scan-to-View QR Digital Menu mode. Online cart checkout and live kitchen order routing are locked until SaaS v2."
                      v2Capabilities={[
                        'Real-time diner cart & WhatsApp/KDS ticket dispatch',
                        'Course-paced kitchen display chimes & table prep timers',
                        'Instant online payment capture & digital receipts',
                      ]}
                      primaryActionLabel="Go to Menu Catalog & 86"
                      onPrimaryAction={() => setActiveFeatureTab('menu-catalog')}
                      secondaryActionLabel="View Subscription Roadmap"
                      onSecondaryAction={() => setActiveFeatureTab('restaurant-profile')}
                      onActivateV2={() => activateTenantV2Suite()}
                    />
                  ) : (
                    <OrderHistoryTab />
                  )}
                </motion.div>
              )}

              {/* Feature: Completed Orders Ledger & Performance (Direct Firestore) */}
              {activeFeatureTab === 'completed-orders' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {isViewOnlyWorkflow ? (
                    <V2LockedFeaturePanel
                      title="Completed Orders Ledger"
                      subtitle="Order settlement ledgers unlock automatically when your restaurant enables interactive ordering in SaaS v2."
                      v2Capabilities={[
                        'Itemized daily order ledger & GST-ready CSV exports',
                        'Guest repeat-order analytics & dish velocity trends',
                        'Shift closing reconciliation for cash & digital payments',
                      ]}
                      primaryActionLabel="Go to Menu Catalog & 86"
                      onPrimaryAction={() => setActiveFeatureTab('menu-catalog')}
                      onActivateV2={() => activateTenantV2Suite()}
                    />
                  ) : (
                    <IsolatedErrorBoundary title="Completed Orders Ledger Error" message="Unable to render completed orders. Other tabs remain fully operational.">
                      <CompletedOrdersTab />
                    </IsolatedErrorBoundary>
                  )}
                </motion.div>
              )}

              {/* Feature 2: Menu Catalog & 86 Availability (Daily updates) */}
              {activeFeatureTab === 'menu-catalog' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Menu Catalog Error" message="Unable to load menu catalog. Please try reloading this section.">
                    <MenuCatalogTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature 3: Table Bookings & Seating Dispatch */}
              {activeFeatureTab === 'table-dispatch' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {isViewOnlyWorkflow ? (
                    <V2LockedFeaturePanel
                      title="Table Runner & Expediting Dispatch"
                      subtitle="Runner dispatch and ticket bumping are reserved for v2 interactive ordering workflows. Use Table Occupancy to manage table availability in v1."
                      v2Capabilities={[
                        'Live kitchen pass pickup queue & runner table assignment',
                        'One-tap ticket bump alerts synced to diner QR screens',
                        'Automated waiter bell escalation & SLA timers',
                      ]}
                      primaryActionLabel="Open Table Occupancy"
                      onPrimaryAction={() => setActiveFeatureTab('table-occupancy')}
                      secondaryActionLabel="Return to Menu Catalog"
                      onSecondaryAction={() => setActiveFeatureTab('menu-catalog')}
                      onActivateV2={() => activateTenantV2Suite()}
                    />
                  ) : (
                    <IsolatedErrorBoundary title="Table Dispatch Error" message="Unable to load live dispatch. Other operations are unaffected.">
                      <LiveDispatchTab />
                    </IsolatedErrorBoundary>
                  )}
                </motion.div>
              )}

              {/* Feature 3b: Real-Time Table Occupancy & Order Gatekeeper */}
              {activeFeatureTab === 'table-occupancy' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Table Occupancy Error" message="Unable to load live table occupancy controls. Other tabs continue working normally.">
                    <RealTimeTableOccupancy />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature 3c: SaaS v2 Table Reservations & Waitlist Engine */}
              {activeFeatureTab === 'reservations' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {(isViewOnlyWorkflow || activeTenant?.featureEntitlements?.tableReservations === false) ? (
                    <V2LockedFeaturePanel
                      title="Table Reservations & Waitlist Engine"
                      subtitle="Advance table slots, capacity gating, priority waitlists, and floor table seating sync unlock in SaaS v2."
                      v2Capabilities={[
                        'Real-time time-slot capacity checks & overflow priority waitlist',
                        '1-click floor table assignment linked to Table Occupancy',
                        'Guest confirmations & WhatsApp / .ics calendar invites',
                      ]}
                      primaryActionLabel="Open Table Occupancy"
                      onPrimaryAction={() => setActiveFeatureTab('table-occupancy')}
                      onActivateV2={() => activateTenantV2Suite()}
                    />
                  ) : (
                    <IsolatedErrorBoundary title="Reservations Engine Error" message="Unable to load Reservations & Waitlist console. Other tabs continue working normally.">
                      <ReservationsTab />
                    </IsolatedErrorBoundary>
                  )}
                </motion.div>
              )}

              {/* Feature 3d: SaaS v2 Guest Loyalty & Rewards CRM */}
              {activeFeatureTab === 'loyalty-rewards' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {(isViewOnlyWorkflow || activeTenant?.featureEntitlements?.loyaltyRewards === false) ? (
                    <V2LockedFeaturePanel
                      title="Guest Loyalty & Rewards CRM"
                      subtitle="Repeat diner points balances, Silver/Gold/Royal tiers, and checkout instant point redemptions unlock in SaaS v2."
                      v2Capabilities={[
                        'Per-restaurant earn & redeem point rules with tier multipliers',
                        'Phone-based instant wallet lookup inside Diner Cart Checkout',
                        'Live Firestore loyalty ledger with manual bonus adjustments',
                      ]}
                      primaryActionLabel="Return to Menu Catalog"
                      onPrimaryAction={() => setActiveFeatureTab('menu-catalog')}
                      onActivateV2={() => activateTenantV2Suite()}
                    />
                  ) : (
                    <IsolatedErrorBoundary title="Loyalty CRM Error" message="Unable to load Guest Loyalty & Rewards CRM. Other tabs continue working normally.">
                      <LoyaltyRewardsTab />
                    </IsolatedErrorBoundary>
                  )}
                </motion.div>
              )}

              {/* Feature 4: Table QR Code Generator & Standees */}
              {activeFeatureTab === 'qr-codes' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="QR Management Utility Error" message="Unable to load QR utility. Other tabs continue working normally.">
                    <QRCodeTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature 5: Sales Analytics & Pricing */}
              {activeFeatureTab === 'sales-analytics' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 bg-white/80 p-1.5 rounded-2xl border border-gold/30 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setAnalyticsSubTab('firestore-analytics')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        analyticsSubTab === 'firestore-analytics'
                          ? 'bg-forest text-white shadow-xs'
                          : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                      }`}
                    >
                      <BarChart2 className="w-3.5 h-3.5" />
                      <span>Firestore Order Frequency & Items</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAnalyticsSubTab('charts')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        analyticsSubTab === 'charts'
                          ? 'bg-purple-700 text-white shadow-xs'
                          : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Menu Catalog Performance</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAnalyticsSubTab('pricing')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        analyticsSubTab === 'pricing'
                          ? 'bg-purple-700 text-white shadow-xs'
                          : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                      }`}
                    >
                      <TrendingUp className="w-3.5 h-3.5" />
                      <span>Live Sales & Pricing Table</span>
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={analyticsSubTab}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <IsolatedErrorBoundary title="Analytics View Error" message="This analytics view encountered an issue. Switch to another analytics view or reload.">
                        {analyticsSubTab === 'firestore-analytics' && <AnalyticsDashboard />}
                        {analyticsSubTab === 'charts' && <AnalyticsDashboardTab />}
                        {analyticsSubTab === 'pricing' && <LiveSalesPricingTable />}
                      </IsolatedErrorBoundary>
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}

              {/* Feature: Content Management System (CMS) & Announcements */}
              {activeFeatureTab === 'content-cms' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="CMS Manager Error" message="Unable to load Content Management System. Other tabs remain accessible.">
                    <CmsManagerTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature 6: Storefront Gateway, Homepage Highlights & Hero Slides */}
              {activeFeatureTab === 'storefront-gateway' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center gap-2 bg-white/80 p-1.5 rounded-2xl border border-gold/30 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setStorefrontSubTab('homepage-sections')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        storefrontSubTab === 'homepage-sections'
                          ? 'bg-purple-700 text-white shadow-xs'
                          : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                      }`}
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Homepage Highlights & Customizer</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStorefrontSubTab('gateway')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        storefrontSubTab === 'gateway'
                          ? 'bg-purple-700 text-white shadow-xs'
                          : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>Gateway Portal Cards</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStorefrontSubTab('hero')}
                      className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        storefrontSubTab === 'hero'
                          ? 'bg-purple-700 text-white shadow-xs'
                          : 'text-charcoal/70 hover:bg-parchment-light hover:text-charcoal'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Hero Slides & Banners</span>
                    </button>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={storefrontSubTab}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                    >
                      <IsolatedErrorBoundary title="Storefront Customizer Error" message="This storefront module encountered an issue. Other settings remain accessible.">
                        {storefrontSubTab === 'homepage-sections' && <HomepageSectionsManagerTab />}
                        {storefrontSubTab === 'gateway' && <GatewayCardsManagerTab />}
                        {storefrontSubTab === 'hero' && <HeroManagerTab />}
                      </IsolatedErrorBoundary>
                    </motion.div>
                  </AnimatePresence>
                </div>
              )}

              {/* Feature 7: Office Box Designer */}
              {activeFeatureTab === 'office-box' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {isOfficeBoxLocked ? (
                    <V2LockedFeaturePanel
                      title="Corporate Office Box Subscriptions"
                      subtitle="Corporate weekly meal box subscriptions are disabled for this workspace to keep your v1 QR digital menu focused and clutter-free."
                      v2Capabilities={[
                        'Recurring Mon–Sat corporate meal box schedules & calendars',
                        'Team portion customization & bulk office delivery slots',
                        'Automated weekly corporate invoicing & delivery manifests',
                      ]}
                      primaryActionLabel="Return to Menu Catalog"
                      onPrimaryAction={() => setActiveFeatureTab('menu-catalog')}
                    />
                  ) : (
                    <IsolatedErrorBoundary title="Office Box Settings Error" message="Unable to load Office Box designer. Other features continue working.">
                      <OfficeBoxConfigTab />
                    </IsolatedErrorBoundary>
                  )}
                </motion.div>
              )}

              {/* Feature: Welcome Page Studio & Branding */}
              {activeFeatureTab === 'welcome-studio' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Welcome Studio Error" message="Unable to load Welcome Studio. Other tabs are working.">
                    <WelcomeStudioTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature: Staff Roster & Multi-Panel Google Whitelist */}
              {activeFeatureTab === 'staff-roster' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Staff Roster Error" message="Unable to load staff roster. Other administrative tools remain accessible.">
                    <StaffRosterManagerTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature 8: Restaurant Brand Identity & Theme */}
              {activeFeatureTab === 'restaurant-profile' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Restaurant Settings Error" message="Unable to load restaurant settings. You can retry this section anytime.">
                    <RestaurantSettingsTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature: System Scalability & Firebase Limits Report */}
              {hasSuperAdminAccess && activeFeatureTab === 'scalability-report' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Scalability Report Error" message="Unable to load System Scalability report. Other tabs remain accessible.">
                    <SystemScalabilityReport />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Feature: Figma Design System Exporter */}
              {hasSuperAdminAccess && activeFeatureTab === 'figma-export' && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <IsolatedErrorBoundary title="Figma Exporter Error" message="Unable to load Figma Design System Exporter. Other tabs remain accessible.">
                    <FigmaDesignExporterTab />
                  </IsolatedErrorBoundary>
                </motion.div>
              )}

              {/* Collapsible Restaurant Onboarding & Setup Checklist (Kept at bottom/expandable so it doesn't distract everyday operations) */}
              <div className="pt-4 border-t border-gold/20">
                <OnboardingStepper onNavigateToTab={(tab) => setActiveFeatureTab(tab)} />
              </div>

            </div>
          </div>
        )}

      </div>

      {/* Staff PIN Passcode Verification Modal */}
      <AnimatePresence>
        {pendingRoleId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl border border-gold/40 shadow-2xl max-w-sm w-full p-6 space-y-5"
            >
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 bg-amber-100 text-amber-800 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
                  <Key className="w-6 h-6" />
                </div>
                <h3 className="font-yatra text-xl text-forest-dark">Enter Staff Passcode</h3>
                <p className="text-xs font-dm text-charcoal/70">
                  Switching to: <strong>{activeRoles.find(r => r.id === pendingRoleId)?.name}</strong>
                </p>
              </div>

              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div>
                  <input
                    type="password"
                    maxLength={6}
                    autoFocus
                    placeholder="Enter 4-digit PIN"
                    value={enteredPin}
                    onChange={e => {
                      setEnteredPin(e.target.value);
                      setPinError(false);
                    }}
                    className={`w-full text-center text-xl font-mono tracking-widest p-3 bg-parchment-light border rounded-2xl focus:outline-hidden ${
                      pinError ? 'border-rose-500 bg-rose-50' : 'border-gold/40 focus:border-saffron'
                    }`}
                  />
                  {pinError && (
                    <p className="text-rose-600 text-xs font-dm font-bold text-center mt-1.5">
                      Incorrect PIN. Try again.
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingRoleId(null);
                      setEnteredPin('');
                      setPinError(false);
                    }}
                    className="w-1/2 py-2.5 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal hover:bg-gold/10 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="w-1/2 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold shadow-xs transition-all cursor-pointer"
                  >
                    Unlock Panel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Role & Permissions Manager Modal */}
      <RolePermissionsManagerModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
      />

      {/* Access & Delegation Explainer Drawer / Modal */}
      <AnimatePresence>
        {showAccessGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl border border-gold/40 shadow-2xl max-w-2xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-gold/20 pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-forest/10 border border-forest/20 text-forest-dark rounded-full text-[11px] font-dm font-bold">
                    <Shield className="w-3 h-3 text-forest" />
                    <span>Multi-Tenant Architecture Guide</span>
                  </div>
                  <h3 className="font-yatra text-2xl text-forest-dark">
                    How Admin Panels & Role Permissions Work
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAccessGuide(false)}
                  className="p-2 rounded-xl text-charcoal/40 hover:text-charcoal hover:bg-parchment-light transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 font-dm text-xs text-charcoal/80">
                <div className="p-4 bg-parchment-light/80 border border-gold/30 rounded-2xl space-y-2">
                  <h4 className="font-yatra text-base text-forest-dark flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-saffron" />
                    <span>1. Two Primary Panels for Every Restaurant by Default</span>
                  </h4>
                  <p>
                    Every restaurant is provisioned with 2 simple, default panels:
                  </p>
                  <ul className="list-disc list-inside space-y-1 pl-1 text-charcoal">
                    <li>
                      <strong>👑 Restaurant Owner / Manager Panel:</strong> Full master access to all menu editing, category hierarchies, pricing, QR standee generation, branding, themes, and staff permission settings.
                    </li>
                    <li>
                      <strong>👨‍🍳 Kitchen & Order Staff Panel:</strong> Streamlined, high-speed, distraction-free queue of live incoming WhatsApp orders, preparation lifecycle, and table seating dispatch.
                    </li>
                  </ul>
                </div>

                <div className="p-4 bg-purple-50/70 border border-purple-200 rounded-2xl space-y-2">
                  <h4 className="font-yatra text-base text-purple-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-purple-700" />
                    <span>2. Custom Staff Panels for Larger Teams</span>
                  </h4>
                  <p>
                    If a restaurant is large or has distinct staff departments (e.g. <em>Menu Specialists</em>, <em>Storefront Marketers</em>, <em>Floor Captains</em>, <em>Bar Leads</em>), new panels can be created from either:
                  </p>
                  <ul className="list-disc list-inside space-y-1 pl-1 text-purple-950">
                    <li>The <strong>🛡️ Super Admin Platform</strong> (Platform-wide Role Governance)</li>
                    <li>The <strong>👑 Restaurant Owner Panel</strong> (Manage / Add Staff Roles button)</li>
                  </ul>
                </div>

                <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-2">
                  <h4 className="font-yatra text-base text-amber-900 flex items-center gap-2">
                    <Key className="w-4 h-4 text-amber-700" />
                    <span>3. Granular Feature Checkbox Allotment</span>
                  </h4>
                  <p>
                    When creating or editing a staff panel, you simply check or uncheck the 8 available platform features:
                  </p>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {ADMIN_AVAILABLE_FEATURES.map(f => (
                      <div key={f.key} className="p-2 bg-white rounded-lg border border-amber-200/60 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-forest shrink-0" />
                        <span className="font-bold text-[11px] text-charcoal">{f.label}</span>
                      </div>
                    ))}
                  </div>
                  <p className="pt-1 text-[11px] text-amber-900/80">
                    Any unchecked feature is completely locked and invisible when that staff member logs in.
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-gold/20">
                <button
                  type="button"
                  onClick={() => setShowAccessGuide(false)}
                  className="px-5 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold transition-all shadow-xs cursor-pointer"
                >
                  Got It, Close Guide
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Centralized Audit Log Viewer Modal */}
      <AuditLogViewerModal
        isOpen={isAuditLogOpen}
        onClose={() => setIsAuditLogOpen(false)}
        scopeTenantId={masterMode === 'restaurant-workspace' ? activeTenant.id : undefined}
      />

      {/* API Rate Limiting Telemetry Modal */}
      <RateLimiterTelemetryModal
        isOpen={isRateLimitOpen}
        onClose={() => setIsRateLimitOpen(false)}
      />
    </div>
  );
};
