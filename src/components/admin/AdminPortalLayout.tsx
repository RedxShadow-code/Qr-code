import React, { ReactNode, useState } from 'react';
import { 
  ShieldCheck, 
  Building2, 
  Users, 
  ExternalLink, 
  FileText, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  Lock, 
  Key, 
  ArrowLeft,
  ChevronDown,
  Sparkles,
  LayoutDashboard,
  Shield,
  Clock,
  Gauge,
  Sliders,
  History,
  Info,
  Plus
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useMenu } from '../../context/MenuContext';
import { useOptionalAuth, isSuperAdminEmailAddress } from '../../context/AuthContext';
import { JaliTexture } from '../JaliTexture';
import { CustomRolePanel } from '../../types/adminRoles';
import { RestaurantTestingPanelModal } from '../testing/RestaurantTestingPanelModal';

interface AdminPortalLayoutProps {
  portalType: 'super-admin' | 'restaurant-owner';
  activeTabTitle?: string;
  badgeText?: string;
  actions?: ReactNode;
  onOpenAuditLogs?: () => void;
  onOpenRateLimitModal?: () => void;
  children: ReactNode;
}

export const AdminPortalLayout: React.FC<AdminPortalLayoutProps> = ({
  portalType,
  activeTabTitle,
  badgeText,
  actions,
  onOpenAuditLogs,
  onOpenRateLimitModal,
  children
}) => {
  const navigate = useNavigate();
  const { 
    activeTenant, 
    tenants, 
    switchTenant, 
    activeStaffRoleId, 
    setActiveStaffRoleId, 
    activeTenantRoles,
    isCurrentTenantSuspended,
    reactivateTenant,
    auditLogs
  } = useMenu();

  const [showTenantDropdown, setShowTenantDropdown] = useState(false);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showTestingModal, setShowTestingModal] = useState(false);
  const [pendingRoleId, setPendingRoleId] = useState<string | null>(null);
  const [pinCode, setPinCode] = useState('');
  const [pinError, setPinError] = useState(false);

  const auth = useOptionalAuth();
  const currentRole = activeTenantRoles?.find(r => r.id === activeStaffRoleId) || activeTenantRoles?.[0];
  const isSuperAdminPortal = portalType === 'super-admin';
  const hasSuperAdminAccess = Boolean(
    isSuperAdminPortal ||
      auth?.isSuperAdmin ||
      auth?.user?.isSuperAdmin ||
      auth?.user?.role === 'super-admin' ||
      isSuperAdminEmailAddress(auth?.user?.email)
  );
  const showTestingTrigger = Boolean(
    hasSuperAdminAccess ||
      auth?.user?.credentialId ||
      (typeof window !== 'undefined' && window.location.search.includes('demo=true'))
  );

  const handleSelectRole = (role: CustomRolePanel) => {
    if (role.id === currentRole?.id) return;
    if (role.passcode && role.passcode.trim().length > 0) {
      setPendingRoleId(role.id);
      setPinCode('');
      setPinError(false);
    } else {
      setActiveStaffRoleId(role.id);
      setShowRoleModal(false);
    }
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingRoleId) return;
    const target = activeTenantRoles?.find(r => r.id === pendingRoleId);
    if (target && target.passcode === pinCode) {
      setActiveStaffRoleId(pendingRoleId);
      setPendingRoleId(null);
      setShowRoleModal(false);
      setPinCode('');
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  return (
    <div id="admin-portal-shell" className="min-h-screen bg-parchment flex flex-col selection:bg-saffron selection:text-white">
      {/* Top Universal Admin Header with Consistent Scaling */}
      <header className="bg-charcoal text-parchment border-b border-gold/30 sticky top-0 z-40 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-18 gap-4">
            
            {/* Left: Platform Identity & Portal Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <Link 
                to="/welcome" 
                className="flex items-center gap-2 group shrink-0 focus:outline-none"
                title="Return to Digital Gateway"
              >
                <div className="w-9 h-9 rounded-lg bg-saffron/20 border border-saffron/40 flex items-center justify-center text-saffron group-hover:bg-saffron group-hover:text-charcoal transition-all">
                  <ShieldCheck className="w-5 h-5" />
                </div>
              </Link>

              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-serif text-sm sm:text-base font-bold text-parchment truncate">
                    {isSuperAdminPortal ? 'Platform Super Admin' : activeTenant?.name || 'Restaurant Workspace'}
                  </span>
                  <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border ${
                    isSuperAdminPortal 
                      ? 'bg-purple-950/80 text-purple-300 border-purple-700/50' 
                      : 'bg-saffron/20 text-saffron border-saffron/40'
                  }`}>
                    {badgeText || (isSuperAdminPortal ? 'Root Operations' : activeTenant?.plan?.toUpperCase() || 'PRO')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-parchment/60 font-mono truncate">
                  <span>{isSuperAdminPortal ? 'System Multi-Tenant Controller' : `/${activeTenant?.slug || 'tenant'}`}</span>
                  {activeTabTitle && (
                    <>
                      <span>•</span>
                      <span className="text-saffron-light">{activeTabTitle}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Middle / Right: Controls & Global Actions */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              
              {/* Tenant Switcher (Shared across both portals) */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTenantDropdown(!showTenantDropdown)}
                  className="flex items-center gap-2 px-3 py-1.5 bg-charcoal-light/80 hover:bg-charcoal-light border border-gold/20 hover:border-gold/50 rounded-lg text-xs transition-colors"
                >
                  <Building2 className="w-3.5 h-3.5 text-saffron" />
                  <span className="font-medium max-w-[110px] sm:max-w-[160px] truncate">
                    {activeTenant?.name}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-parchment/60" />
                </button>

                {showTenantDropdown && (
                  <div className="absolute right-0 mt-2 w-72 bg-charcoal border border-gold/40 rounded-xl shadow-2xl z-50 overflow-hidden py-1 divide-y divide-charcoal-light">
                    <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-saffron bg-charcoal-dark flex items-center justify-between">
                      <span>Switch Restaurant Tenant</span>
                      <span className="text-parchment/50 font-normal">{tenants.length} instances</span>
                    </div>
                    <div className="max-h-64 overflow-y-auto py-1">
                      {tenants.map(t => (
                        <button
                          key={t.id}
                          onClick={() => {
                            switchTenant(t.id);
                            setShowTenantDropdown(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-saffron/10 transition-colors ${
                            t.id === activeTenant?.id ? 'bg-saffron/20 text-saffron font-bold' : 'text-parchment/80'
                          }`}
                        >
                          <div className="truncate pr-2">
                            <p className="truncate">{t.name}</p>
                            <p className="text-[10px] font-mono text-parchment/50">/{t.slug} • {t.tableCount} tables</p>
                          </div>
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                            t.status === 'suspended' ? 'bg-rose-900/60 text-rose-300' : 'bg-emerald-900/60 text-emerald-300'
                          }`}>
                            {t.status}
                          </span>
                        </button>
                      ))}
                    </div>
                    <div className="p-2 bg-charcoal-dark/90">
                      <button
                        type="button"
                        onClick={() => {
                          setShowTenantDropdown(false);
                          navigate('/super-admin');
                        }}
                        className="w-full px-3 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Onboard New Restaurant</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Portal Mode Switcher Toggle */}
              {isSuperAdminPortal ? (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-saffron/20 hover:bg-saffron/30 text-saffron border border-saffron/50 rounded-lg text-xs font-semibold transition-all"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Restaurant Owner Panel</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/super-admin')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-900/40 hover:bg-purple-900/60 text-purple-300 border border-purple-700/50 rounded-lg text-xs font-semibold transition-all"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Super Admin Portal</span>
                </button>
              )}

              {/* Staff Role Switcher */}
              <button
                type="button"
                onClick={() => setShowRoleModal(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-charcoal-light hover:bg-charcoal-light/80 border border-gold/30 rounded-lg text-xs text-parchment transition-colors"
                title="Change active staff delegation role"
              >
                <Users className="w-3.5 h-3.5 text-gold" />
                <span className="hidden md:inline font-medium">{currentRole?.name?.split(' ')[0] || 'Staff'}</span>
              </button>

              {/* Centralized Audit Logs Quick Button */}
              {onOpenAuditLogs && (
                <button
                  type="button"
                  onClick={onOpenAuditLogs}
                  className="relative p-2 bg-charcoal-light/80 hover:bg-charcoal-light text-parchment/80 hover:text-parchment border border-gold/20 rounded-lg text-xs transition-colors"
                  title="Centralized Audit Logs & Activity History"
                >
                  <History className="w-4 h-4 text-gold" />
                  {auditLogs?.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-saffron text-charcoal font-black rounded-full text-[9px] flex items-center justify-center font-mono shadow-sm">
                      {auditLogs.length > 99 ? '99+' : auditLogs.length}
                    </span>
                  )}
                </button>
              )}

              {/* Rate Limit Inspector / Telemetry Button */}
              {onOpenRateLimitModal && (
                <button
                  type="button"
                  onClick={onOpenRateLimitModal}
                  className="p-2 bg-charcoal-light/80 hover:bg-charcoal-light text-parchment/80 hover:text-parchment border border-gold/20 rounded-lg text-xs transition-colors"
                  title="API Rate Limiting & Traffic Monitor"
                >
                  <Gauge className="w-4 h-4 text-emerald-400" />
                </button>
              )}

              {/* Restaurant Testing Panel Modal Trigger (Super Admin & Demo Only) */}
              {showTestingTrigger && (
                <button
                  type="button"
                  onClick={() => setShowTestingModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 rounded-lg text-xs font-dm font-bold text-amber-300 transition-colors shadow-xs cursor-pointer"
                  title="Open Restaurant Owner Testing Panel & Role Switcher"
                >
                  <span>Testing Panel</span>
                </button>
              )}

              {/* Preview Live Menu Button */}
              <Link
                to={`/menu?tenant=${activeTenant?.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-forest-dark hover:bg-forest text-parchment border border-emerald-500/40 rounded-lg text-xs font-semibold transition-all shadow-sm"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Customer Menu</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Global Suspended Banner */}
        {isCurrentTenantSuspended && (
          <div className="bg-rose-950 text-rose-200 border-t border-b border-rose-800/80 px-4 py-2 text-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                <strong>Warning:</strong> Restaurant tenant <strong>{activeTenant.name}</strong> is currently <strong>SUSPENDED</strong>. Public menu and ordering routes are blocked.
              </span>
            </div>
            <button
              onClick={() => reactivateTenant(activeTenant.id)}
              className="px-3 py-1 bg-rose-800 hover:bg-rose-700 text-white rounded font-bold text-[11px] transition-colors shrink-0 shadow-sm"
            >
              Reactivate Instance
            </button>
          </div>
        )}
      </header>

      {/* Main Standardized Scaling Content Container */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {actions && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white/80 backdrop-blur-sm border border-gold/20 p-4 rounded-xl shadow-xs">
            {actions}
          </div>
        )}
        {children}
      </main>

      {/* Role Switcher Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-parchment-light border border-gold/50 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gold/30">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-saffron" />
                <h3 className="font-serif text-lg font-bold text-charcoal">Switch Session Role</h3>
              </div>
              <button
                onClick={() => {
                  setShowRoleModal(false);
                  setPendingRoleId(null);
                }}
                className="text-charcoal/50 hover:text-charcoal font-bold text-sm"
              >
                ✕
              </button>
            </div>

            {pendingRoleId ? (
              <form onSubmit={handlePinSubmit} className="space-y-4">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <span>Please enter the staff passcode to access this restricted role.</span>
                </div>
                <div>
                  <label className="block text-xs font-bold text-charcoal uppercase tracking-wider mb-1">Passcode PIN</label>
                  <input
                    type="password"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    placeholder="Enter staff passcode"
                    autoFocus
                    className="w-full px-3 py-2 border border-gold/40 rounded-lg font-mono text-center text-lg tracking-widest bg-white focus:outline-hidden focus:border-saffron"
                  />
                  {pinError && <p className="text-xs text-rose-600 font-bold mt-1">Incorrect passcode. Please check with the restaurant owner.</p>}
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setPendingRoleId(null)}
                    className="px-3 py-2 text-xs font-bold text-charcoal/70 hover:text-charcoal"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-saffron text-white rounded-lg text-xs font-bold shadow-sm hover:bg-saffron-dark"
                  >
                    Unlock & Switch
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-charcoal/70">Select the delegated operational role for this workspace session:</p>
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {activeTenantRoles?.map(role => (
                    <div
                      key={role.id}
                      onClick={() => handleSelectRole(role)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        role.id === currentRole?.id
                          ? 'border-saffron bg-saffron/10 shadow-xs'
                          : 'border-gold/20 hover:border-gold/50 bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-charcoal">{role.name}</span>
                          {role.id === currentRole?.id && (
                            <span className="text-[10px] bg-saffron text-white px-1.5 py-0.5 rounded font-bold">Active</span>
                          )}
                        </div>
                        <p className="text-[11px] text-charcoal/60 line-clamp-1 mt-0.5">{role.description}</p>
                      </div>
                      <span className="text-xs text-saffron font-bold">Select →</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Restaurant Testing Panel Modal */}
      <RestaurantTestingPanelModal 
        isOpen={showTestingModal} 
        onClose={() => setShowTestingModal(false)} 
      />
    </div>
  );
};
