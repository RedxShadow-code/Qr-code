import React, { useState } from 'react';
import { 
  ChefHat, 
  ClipboardList, 
  LogOut, 
  User, 
  ExternalLink,
  Users,
  CheckCircle2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { PanelAuthGate } from '../components/auth/PanelAuthGate';
import { LiveDispatchTab } from '../components/admin/LiveDispatchTab';
import { CompletedOrdersTab } from '../components/admin/CompletedOrdersTab';
import { OfflineIndicator } from '../components/OfflineIndicator';
import { 
  StaffMember, 
  getActiveStaffSession, 
  clearActiveStaffSession 
} from '../services/staffRosterService';

export const DispatchPanel: React.FC = () => {
  const { activeTenant, dispatchOrders } = useMenu();
  const { user, isSuperAdmin } = useAuth();

  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(() => {
    const session = getActiveStaffSession();
    if (session && (session.role === 'dispatch' || session.role === 'owner' || session.role === 'manager')) {
      return {
        id: session.memberId,
        memberId: session.memberId,
        name: session.name,
        email: session.email,
        role: session.role,
        panelUrl: '/dispatch',
        pin: '',
        password: '',
        isPasswordSet: true,
        status: 'active',
        createdAt: session.authenticatedAt
      };
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<'live-dispatch' | 'completed'>('live-dispatch');

  const isSuperOnly = !activeStaff && (isSuperAdmin || user?.role === 'super-admin');
  const isOwnerOrStaff = !isSuperOnly && (user?.role === 'owner' || user?.role === 'manager' || user?.role === 'dispatch' || user?.role === 'admin');
  const isAuthorized = Boolean(activeStaff || isOwnerOrStaff);

  const handleLogout = () => {
    clearActiveStaffSession();
    setActiveStaff(null);
  };

  if (!isAuthorized) {
    return (
      <PanelAuthGate
        requiredRole="dispatch"
        panelTitle="Floor Captain & Dispatch Panel"
        panelSubtitle="Restricted to authorized floor captains & dispatchers. Whitelisted Google Gmail ID or Member ID required."
        panelPath="/dispatch"
        onAuthenticated={(member) => setActiveStaff(member)}
      />
    );
  }

  const liveOrdersCount = dispatchOrders.filter(
    o => o.status === 'received' || o.status === 'preparing' || o.status === 'dispatched'
  ).length;

  return (
    <div id="dispatch-panel-root" className="min-h-screen bg-parchment pb-16">
      <OfflineIndicator 
        variant="light" 
        offlineMessage="Dispatch Panel Offline: Local queue active. Dispatched statuses will sync when connection returns." 
      />
      
      {/* Top Header */}
      <header className="bg-white border-b border-gold/30 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-yatra text-lg sm:text-xl text-charcoal leading-none">
                  Floor Captain Dispatch Panel
                </h1>
                <span className="font-mono text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                  /dispatch
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted">
                {activeTenant?.name || 'Restaurant Operations'} • Table Service & Order Queue
              </p>
            </div>
          </div>

          {/* User Badge */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-parchment/60 px-3 py-1.5 rounded-xl border border-gold/20 text-xs font-dm">
              <User className="w-3.5 h-3.5 text-forest" />
              <div>
                <span className="font-bold text-charcoal">{activeStaff?.name || user?.name || 'Captain'}</span>
                <span className="text-[10px] text-muted block font-mono">
                  {activeStaff?.memberId || 'CAP-ACTIVE'}
                </span>
              </div>
            </div>

            <Link
              to="/kitchen"
              className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/15 border border-gold/30 text-charcoal text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
            >
              <span>Kitchen KDS</span>
              <ExternalLink className="w-3 h-3 text-muted" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
              title="Sign out of dispatch panel"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('live-dispatch')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'live-dispatch'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Active Table & Takeaway Dispatch</span>
            {liveOrdersCount > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500 text-white font-bold">
                {liveOrdersCount} Active
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('completed')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'completed'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Delivered & Completed Orders</span>
          </button>
        </div>

        {/* Tab Views */}
        <div>
          {activeTab === 'live-dispatch' && <LiveDispatchTab />}
          {activeTab === 'completed' && <CompletedOrdersTab />}
        </div>
      </main>
    </div>
  );
};
