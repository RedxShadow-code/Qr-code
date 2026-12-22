import React, { useState } from 'react';
import { 
  CreditCard, 
  Receipt, 
  BarChart2, 
  LogOut, 
  User, 
  ExternalLink,
  CheckCircle2,
  DollarSign,
  Banknote
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';
import { useAuth } from '../context/AuthContext';
import { PanelAuthGate } from '../components/auth/PanelAuthGate';
import { CompletedOrdersTab } from '../components/admin/CompletedOrdersTab';
import { LiveSalesPricingTable } from '../components/admin/LiveSalesPricingTable';
import { ReceiptGenerator } from '../components/cashier/ReceiptGenerator';
import { CashRegisterTab } from '../components/cashier/CashRegisterTab';
import { 
  StaffMember, 
  getActiveStaffSession, 
  clearActiveStaffSession 
} from '../services/staffRosterService';

export const CashierPanel: React.FC = () => {
  const { activeTenant, dispatchOrders } = useMenu();
  const { user, isSuperAdmin } = useAuth();

  const [activeStaff, setActiveStaff] = useState<StaffMember | null>(() => {
    const session = getActiveStaffSession();
    if (session && (session.role === 'cashier' || session.role === 'owner' || session.role === 'manager')) {
      return {
        id: session.memberId,
        memberId: session.memberId,
        name: session.name,
        email: session.email,
        role: session.role,
        panelUrl: '/cashier',
        pin: '',
        password: '',
        isPasswordSet: true,
        status: 'active',
        createdAt: session.authenticatedAt
      };
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState<'cash-register' | 'billing-history' | 'receipt-generator' | 'sales-pricing'>('cash-register');

  const isSuperOnly = !activeStaff && (isSuperAdmin || user?.role === 'super-admin');
  const isOwnerOrStaff = !isSuperOnly && (user?.role === 'owner' || user?.role === 'manager' || user?.role === 'cashier' || user?.role === 'admin');
  const isAuthorized = Boolean(activeStaff || isOwnerOrStaff);

  const handleLogout = () => {
    clearActiveStaffSession();
    setActiveStaff(null);
  };

  if (!isAuthorized) {
    return (
      <PanelAuthGate
        requiredRole="cashier"
        panelTitle="Cashier & Billing Settlement Panel"
        panelSubtitle="Restricted to authorized front-desk cashiers. Whitelisted Google Gmail ID or Member ID required."
        panelPath="/cashier"
        onAuthenticated={(member) => setActiveStaff(member)}
      />
    );
  }

  return (
    <div id="cashier-panel-root" className="min-h-screen bg-parchment pb-16">
      
      {/* Top Header */}
      <header className="bg-white border-b border-gold/30 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-yatra text-lg sm:text-xl text-charcoal leading-none">
                  Cashier &amp; Settlement Panel
                </h1>
                <span className="font-mono text-[10px] bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                  /cashier
                </span>
              </div>
              <p className="text-[11px] font-dm text-muted">
                {activeTenant?.name || 'Restaurant Operations'} • Invoices, Bills &amp; UPI Ledger
              </p>
            </div>
          </div>

          {/* User Badge */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-parchment/60 px-3 py-1.5 rounded-xl border border-gold/20 text-xs font-dm">
              <User className="w-3.5 h-3.5 text-forest" />
              <div>
                <span className="font-bold text-charcoal">{activeStaff?.name || user?.name || 'Cashier'}</span>
                <span className="text-[10px] text-muted block font-mono">
                  {activeStaff?.memberId || 'CSH-ACTIVE'}
                </span>
              </div>
            </div>

            <Link
              to="/menu"
              className="px-3 py-1.5 rounded-xl bg-parchment hover:bg-gold/15 border border-gold/30 text-charcoal text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
            >
              <span>Menu</span>
              <ExternalLink className="w-3 h-3 text-muted" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-dm font-semibold transition-all flex items-center gap-1 cursor-pointer"
              title="Sign out of cashier panel"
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
        <div className="bg-white p-2 rounded-2xl border border-gold/30 shadow-xs flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('cash-register')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'cash-register'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Banknote className="w-4 h-4" />
            <span>Cash Tender & Change Calculator</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('billing-history')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'billing-history'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>Completed Orders & Bill Invoices</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('receipt-generator')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'receipt-generator'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Receipt Generator & POS Slip</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sales-pricing')}
            className={`px-4 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'sales-pricing'
                ? 'bg-forest text-white shadow-sm'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Pricing & Daily Ledger</span>
          </button>
        </div>

        {/* Tab Views */}
        <div>
          {activeTab === 'cash-register' && <CashRegisterTab />}
          {activeTab === 'billing-history' && <CompletedOrdersTab />}
          {activeTab === 'receipt-generator' && <ReceiptGenerator />}
          {activeTab === 'sales-pricing' && <LiveSalesPricingTable />}
        </div>
      </main>
    </div>
  );
};
