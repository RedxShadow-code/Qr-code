import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  BarChart3, 
  ArrowLeft, 
  ShieldCheck, 
  Store, 
  LayoutDashboard,
  LogOut,
  User
} from 'lucide-react';
import { AnalyticsDashboard } from '../components/AnalyticsDashboard';
import { PanelAuthGate } from '../components/auth/PanelAuthGate';
import { useAuth } from '../context/AuthContext';
import { useMenu } from '../context/MenuContext';
import { 
  StaffMember, 
  getActiveStaffSession, 
  clearActiveStaffSession 
} from '../services/staffRosterService';

export const AnalyticsPage: React.FC = () => {
  const { user, isSuperAdmin } = useAuth();
  const { activeTenant } = useMenu();

  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(() => {
    const session = getActiveStaffSession();
    if (session && (session.role === 'manager' || session.role === 'owner' || session.role === 'cashier')) {
      return {
        id: session.memberId,
        memberId: session.memberId,
        name: session.name,
        email: session.email,
        role: session.role,
        panelUrl: '/analytics',
        pin: '',
        password: '',
        isPasswordSet: true,
        status: 'active',
        createdAt: session.authenticatedAt
      };
    }
    return null;
  });

  const isSuperUser = Boolean(isSuperAdmin || user?.role === 'super-admin');
  const isOwnerOrManager = Boolean(
    user && !isSuperUser && (user.role === 'owner' || user.role === 'admin' || user.role === 'manager')
  );
  const isAuthorized = Boolean((activeStaff || isOwnerOrManager) && !isSuperUser);

  const handleLogout = () => {
    clearActiveStaffSession();
    setActiveStaff(null);
  };

  if (!isAuthorized) {
    return (
      <PanelAuthGate
        requiredRole="manager"
        panelTitle="Sales & Order Frequency Analytics"
        panelSubtitle="Restricted to restaurant owners and managers. Authorized Google Account or Staff Member ID required."
        panelPath="/analytics"
        onAuthenticated={(member) => setActiveStaff(member)}
      />
    );
  }

  return (
    <div id="analytics-page-root" className="min-h-screen bg-parchment pb-20">
      
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-gold/30 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/admin"
              className="w-9 h-9 rounded-xl bg-parchment hover:bg-gold/20 border border-gold/30 flex items-center justify-center text-charcoal transition-all"
              title="Return to Admin Workspace"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-yatra text-base text-charcoal">Restaurant Analytics</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  {activeTenant?.name || 'Sri Harivansh'}
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted">
                Real-time Firestore aggregated order frequencies & popular dish trends
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin"
              className="px-3 py-1.5 bg-parchment hover:bg-gold/20 border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal transition-all hidden sm:flex items-center gap-1.5"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-forest" />
              <span>Admin Panel</span>
            </Link>
            
            <Link
              to="/cashier"
              className="px-3 py-1.5 bg-parchment hover:bg-gold/20 border border-gold/30 rounded-xl text-xs font-dm font-bold text-charcoal transition-all hidden sm:flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5 text-saffron-dark" />
              <span>Cashier Desk</span>
            </Link>

            {activeStaff && (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
                title="Logout from active session"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Analytics Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <AnalyticsDashboard />
      </main>

    </div>
  );
};
