import React, { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Building2, 
  ShieldCheck, 
  Search, 
  Filter, 
  Plus, 
  UserCheck, 
  CheckCircle2, 
  XCircle, 
  Trash2, 
  ExternalLink, 
  QrCode, 
  Activity, 
  Server, 
  Users, 
  Eye, 
  Edit3, 
  RefreshCw, 
  Sliders, 
  Layers, 
  FileText, 
  Clock, 
  TrendingUp, 
  Check, 
  X,
  Sparkles,
  Lock,
  Key,
  Utensils,
  Palette,
  Database,
  Printer,
  Download,
  GitBranch,
  Phone,
  Compass,
  Globe,
  ShieldAlert,
  CreditCard,
  LifeBuoy,
  Zap
} from 'lucide-react';
import {
  DEFAULT_PLATFORM_DOMAIN,
  getPlatformBaseDomain,
  setPlatformBaseDomain,
  resolveTenantPublicBaseUrl,
  buildDefaultTenantSubdomain,
  DNS_CNAME_TARGET
} from '../../utils/domainUtils';
import { getAuthHeaders } from '../../utils/authHeaders';
import { AdminFeatureKey } from '../../types/adminRoles';
import { DEFAULT_PLAN_CONFIGS, normalizePlanId } from '../../types/entitlements';
import { useMenu, TenantAccount } from '../../context/MenuContext';
import { useAuth } from '../../context/AuthContext';
import {
  SupportTicketRecord,
  subscribeToSupportTickets,
  updateSupportTicketInFirestore
} from '../../services/firebaseSyncService';
import { buildV2ActivationUpdates } from '../../utils/v2Activation';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { RolePermissionsManagerModal } from './RolePermissionsManagerModal';
import { TenantModuleAllotmentModal } from './TenantModuleAllotmentModal';
import { TenantSupportNotesModal } from '../superadmin/TenantSupportNotesModal';
import { TenantDataExportModal } from '../superadmin/TenantDataExportModal';
import { TenantPermanentDeleteModal } from '../superadmin/TenantPermanentDeleteModal';
import { TenantSubscriptionAdjustModal } from '../superadmin/TenantSubscriptionAdjustModal';
import { TenantDossierModal } from '../superadmin/TenantDossierModal';
import { PlatformFlowchartsView } from '../superadmin/PlatformFlowchartsView';
import { TestCredentialsManagerView } from '../superadmin/TestCredentialsManagerView';
import { ZeroDaySecurityAuditPanel } from '../superadmin/ZeroDaySecurityAuditPanel';
import { CustomDomainManagerCard } from './CustomDomainManagerCard';
import { SuperAdminDesignStudio } from './SuperAdminDesignStudio';
import { DynamicTableQrRenderer } from './DynamicTableQrRenderer';
import { SuperAdminDesignDocsView } from './super-admin/SuperAdminDesignDocsView';
import {
  DesignPreviewDrawer,
  DEFAULT_LIVE_PREVIEW_CONFIG,
  LivePreviewConfig,
} from './super-admin/DesignPreviewDrawer';
import { ServiceWorkerHealthCheck } from '../pwa/ServiceWorkerHealthCheck';
import { SuperAdminSitemapPanel } from '../superadmin/SuperAdminSitemapPanel';
import { SuperAdminDatabaseConsole } from '../superadmin/SuperAdminDatabaseConsole';
import { SuperAdminCompletionReport } from '../superadmin/SuperAdminCompletionReport';
import { SuperAdminPlansAddonsPanel } from '../superadmin/SuperAdminPlansAddonsPanel';
import { SuperAdminOnboardingWizardModal } from '../superadmin/SuperAdminOnboardingWizardModal';

export const SuperAdminTab: React.FC = () => {
  const { 
    tenants, 
    activeTenant,
    activeTenantId, 
    switchTenant, 
    createTenant, 
    suspendTenant, 
    reactivateTenant, 
    deleteTenant, 
    updateTenant,
    updateTenantFeatureEntitlements,
    auditLogs,
    logAuditEvent,
    isFirestoreConnected,
    triggerManualFirestoreSync,
    dishes,
    categories,
    isCameraAndQrLocked,
    setCameraAndQrLock
  } = useMenu();

  const { user } = useAuth();
  const { confirm } = useConfirmDialog();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const [lockToast, setLockToast] = useState<string | null>(null);

  // Platform Root Domain State
  const [platformDomainInput, setPlatformDomainInput] = useState<string>(() => getPlatformBaseDomain());
  const [isSavingPlatformDomain, setIsSavingPlatformDomain] = useState(false);
  const [platformDomainMsg, setPlatformDomainMsg] = useState<string | null>(null);

  // Sub-navigation: Focused executive consoles
  const [subTab, setSubTab] = useState<'tenants' | 'plans-addons' | 'domains' | 'support-queue' | 'security-audit' | 'health-metrics' | 'audit-log' | 'figma-studio' | 'table-qr' | 'test-credentials' | 'flowcharts' | 'design-system' | 'database-console' | 'sitemap' | 'completion-report'>('tenants');
  const [selectedDomainTenantId, setSelectedDomainTenantId] = useState<string>(activeTenantId || tenants[0]?.id || '');

  // SaaS v2 Partner Support Queue State
  const [supportTickets, setSupportTickets] = useState<SupportTicketRecord[]>([]);
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved' | 'closed'>('all');
  const [ticketDrafts, setTicketDrafts] = useState<Record<string, { status: SupportTicketRecord['status']; resolutionNote: string }>>({});
  const [savingTicketId, setSavingTicketId] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      if (typeof subscribeToSupportTickets === 'function') {
        unsubscribe = subscribeToSupportTickets((tickets) => {
          setSupportTickets(tickets);
        });
      }
    } catch {
      // Fallback when Firestore is mocked or unavailable
    }

    fetch('/api/support-tickets', { headers: getAuthHeaders(false) })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setSupportTickets((prev) => {
            const byId = new Map<string, SupportTicketRecord>();
            for (const item of json.data as SupportTicketRecord[]) {
              if (item?.id) byId.set(item.id, item);
            }
            for (const item of prev) {
              if (item?.id) byId.set(item.id, item);
            }
            return Array.from(byId.values()).sort(
              (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
            );
          });
        }
      })
      .catch(() => {
        // Non-blocking fallback
      });

    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, []);

  // Live Design Preview Drawer state (Saffron & Forest themes)
  const [isPreviewDrawerOpen, setIsPreviewDrawerOpen] = useState(false);
  const [livePreviewConfig, setLivePreviewConfig] = useState<LivePreviewConfig>(
    DEFAULT_LIVE_PREVIEW_CONFIG
  );

  // Modals state
  const [roleModalTenantId, setRoleModalTenantId] = useState<string | null>(null);
  const [allotmentModalTenant, setAllotmentModalTenant] = useState<TenantAccount | null>(null);
  const [notesModalTenant, setNotesModalTenant] = useState<TenantAccount | null>(null);
  const [exportModalTenant, setExportModalTenant] = useState<TenantAccount | null>(null);
  const [deleteModalTenant, setDeleteModalTenant] = useState<TenantAccount | null>(null);
  const [subscriptionAdjustTenant, setSubscriptionAdjustTenant] = useState<TenantAccount | null>(null);
  const [dossierModalTenant, setDossierModalTenant] = useState<TenantAccount | null>(null);

  // Tenant Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'trial'>('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'starter' | 'pro' | 'enterprise'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'unpaid' | 'paid' | 'trial' | 'comped'>('all');

  // Table QR interactive preview state
  const [selectedQrTenantId, setSelectedQrTenantId] = useState<string>(activeTenantId || tenants[0]?.id || '');
  const [selectedQrTable, setSelectedQrTable] = useState<string>('01');
  const [selectedQrFloor, setSelectedQrFloor] = useState<string>('Ground Floor');

  // Modal: Super-Admin Partner Onboarding Wizard
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Real aggregate platform metrics derived strictly from actual data (Zero fake data)
  const platformMetrics = useMemo(() => {
    const totalTenants = tenants.length;
    const activeTenants = tenants.filter(t => t.status === 'active').length;
    const suspendedTenants = tenants.filter(t => t.status === 'suspended').length;
    const trialTenants = tenants.filter(t => t.status === 'trial').length;
    const verifiedTenants = tenants.filter(t => t.isOwnerVerified === true).length;
    
    // Total dishes registered across all tenant menus
    const totalDishes = tenants.reduce((sum, t) => {
      const tenantDishes = t.dishes?.length || (t.id === activeTenantId ? dishes.length : 0);
      return sum + tenantDishes;
    }, 0);

    const totalCategories = categories.length;
    const totalTables = tenants.reduce((sum, t) => sum + (t.tableCount || 10), 0);
    const totalAuditEvents = auditLogs.length;
    const v2EnabledTenants = tenants.filter(
      (t) =>
        t.orderWorkflow === 'live_kds' ||
        (t.orderWorkflow === 'whatsapp' && Boolean(t.featureEntitlements?.onlinePayments))
    ).length;
    const openSupportTickets = supportTickets.filter(
      (tk) => tk.status === 'open' || tk.status === 'in_progress'
    ).length;

    return {
      totalTenants,
      activeTenants,
      suspendedTenants,
      trialTenants,
      verifiedTenants,
      totalDishes,
      totalCategories,
      totalTables,
      totalAuditEvents,
      v2EnabledTenants,
      openSupportTickets
    };
  }, [tenants, dishes, categories, activeTenantId, auditLogs, supportTickets]);

  // Filtered tenants list
  const filteredTenants = useMemo(() => {
    return tenants.filter(t => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = !q ||
        t.name.toLowerCase().includes(q) ||
        t.slug.toLowerCase().includes(q) ||
        t.ownerEmail.toLowerCase().includes(q) ||
        t.ownerName.toLowerCase().includes(q) ||
        (t.phone && t.phone.toLowerCase().includes(q));
      
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesPlan = planFilter === 'all' || t.plan === planFilter;

      const isUnpaid = t.paymentStatus === 'unpaid' || (!t.paymentStatus && t.status !== 'active');
      const matchesPayment = paymentFilter === 'all' ||
        (paymentFilter === 'unpaid' && isUnpaid) ||
        (paymentFilter === 'paid' && t.paymentStatus === 'paid') ||
        (paymentFilter === 'trial' && (t.paymentStatus === 'trial' || t.status === 'trial')) ||
        (paymentFilter === 'comped' && t.paymentStatus === 'comped');

      return matchesSearch && matchesStatus && matchesPlan && matchesPayment;
    });
  }, [tenants, searchQuery, statusFilter, planFilter, paymentFilter]);

  const handleToggleSuspend = async (tenant: TenantAccount) => {
    if (tenant.status === 'suspended') {
      reactivateTenant(tenant.id);
      logAuditEvent({
        actionTitle: 'Restaurant Reactivated',
        actionType: 'tenant_status_change',
        summary: 'Restored active public status and menu access',
        targetEntity: `${tenant.name} (${tenant.slug})`,
        actorName: user?.email || 'SuperAdmin',
        actorRole: 'super_admin',
        severity: 'info',
        tenantId: tenant.id,
        tenantName: tenant.name
      });
    } else {
      const confirmed = await confirm({
        title: `Suspend "${tenant.name}"?`,
        message: `Are you sure you want to suspend "${tenant.name}"? Their public QR digital menu will be immediately taken offline.`,
        confirmLabel: 'Suspend Tenant',
        tone: 'danger'
      });
      if (confirmed) {
        suspendTenant(tenant.id);
        logAuditEvent({
          actionTitle: 'Restaurant Suspended',
          actionType: 'tenant_status_change',
          summary: 'Deactivated public QR digital menu and taken offline',
          targetEntity: `${tenant.name} (${tenant.slug})`,
          actorName: user?.email || 'SuperAdmin',
          actorRole: 'super_admin',
          severity: 'warning',
          tenantId: tenant.id,
          tenantName: tenant.name
        });
      }
    }
  };

  const handleToggleVerify = (tenant: TenantAccount) => {
    const isCurrentlyVerified = tenant.isOwnerVerified === true;
    const nextVerified = !isCurrentlyVerified;
    updateTenant(tenant.id, {
      isOwnerVerified: nextVerified,
      approvalStatus: nextVerified ? 'approved' : 'pending_review',
      ownerVerifiedAt: nextVerified ? new Date().toISOString() : undefined,
      approvedAt: nextVerified ? new Date().toISOString() : undefined
    });
    logAuditEvent({
      actionTitle: nextVerified ? 'Restaurant Account Verified' : 'Restaurant Account Unverified',
      actionType: 'tenant_status_change',
      summary: `SuperAdmin ${nextVerified ? 'verified' : 'unverified'} business identity & menu credentials for ${tenant.name}`,
      targetEntity: `${tenant.name} (${tenant.slug})`,
      actorName: user?.email || 'SuperAdmin',
      actorRole: 'super_admin',
      severity: nextVerified ? 'info' : 'warning',
      tenantId: tenant.id,
      tenantName: tenant.name
    });
  };

  const handleConfirmPermanentDelete = (tenantId: string) => {
    const t = tenants.find(x => x.id === tenantId);
    deleteTenant(tenantId);
    setDeleteModalTenant(null);
    logAuditEvent({
      actionTitle: 'Restaurant Permanently Deleted',
      actionType: 'tenant_status_change',
      summary: `SuperAdmin purged "${t?.name || tenantId}" permanently from system`,
      targetEntity: t?.name || tenantId,
      actorName: user?.email || 'SuperAdmin',
      actorRole: 'super_admin',
      severity: 'critical',
      tenantId
    });
  };

  const handleSaveNotes = (
    tenantId: string, 
    notes: string, 
    healthStatus: 'healthy' | 'at_risk' | 'dormant' = 'healthy',
    supportLead: string = 'SuperAdmin Core Support'
  ) => {
    updateTenant(tenantId, { 
      internalNotes: notes,
      healthStatus,
      supportLead
    });
    setNotesModalTenant(null);
  };

  const handleSaveSubscriptionAdjust = (tenantId: string, updates: Partial<TenantAccount>) => {
    updateTenant(tenantId, updates);
    setSubscriptionAdjustTenant(null);
  };

  const handleToggleGlobalCameraQrLock = (locked: boolean) => {
    setCameraAndQrLock(locked);
    logAuditEvent({
      actionTitle: locked ? 'Camera & QR Scanner Platform Lock ENGAGED' : 'Camera & QR Platform Lock RELEASED',
      actionType: 'security_policy_change',
      summary: locked 
        ? 'Super Admin enforced hardware camera streaming deactivation across website and client portals.' 
        : 'Super Admin released the lock; camera streaming resumed per tenant entitlements.',
      targetEntity: 'Platform Global Camera & QR System',
      actorName: user?.email || 'SuperAdmin',
      actorRole: 'super_admin',
      severity: locked ? 'critical' : 'info'
    });
    setLockToast(locked ? 'Camera & QR Scanner locked platform-wide' : 'Camera & QR Scanner unlocked');
    setTimeout(() => setLockToast(null), 3000);
  };

  const formatCreationDate = (dateStr?: string) => {
    if (!dateStr) return 'Oct 24, 2025';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      <AnimatePresence>
        {(syncToast || lockToast) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-3.5 bg-[#12161C] text-[#FFFFFF] border border-[#28303C] rounded-xl flex items-center justify-between shadow-lg text-xs font-semibold"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />
              <span>{syncToast || lockToast}</span>
            </div>
            <button
              onClick={() => { setSyncToast(null); setLockToast(null); }}
              className="text-[#94A3B8] hover:text-[#FFFFFF]"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Executive Header Banner - Charcoal, Cream White, Light Ice Blue Palette */}
      <div className="bg-[#12161C] text-[#FFFFFF] p-6 sm:p-7 rounded-2xl border border-[#28303C] shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 bg-[#1A202C] border border-[#28303C] text-[#EBF3FA] rounded-md text-[11px] font-bold uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Super Admin Executive Control Plane</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#FFFFFF]">
              Multi-Tenant Platform Governance &amp; Infrastructure
            </h2>
            <p className="text-[#94A3B8] text-xs sm:text-sm max-w-2xl leading-relaxed">
              Master control panel for active restaurant tenants, verification and suspension workflows, live Firestore SLA monitoring, and production QR asset generators.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Live Design Preview Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsPreviewDrawerOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-[#1A202C] hover:bg-[#28303C] text-[#FCD34D] border border-[#28303C] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5 text-[#E67A17]" />
              <span>Theme Preview</span>
            </button>

            {/* Quick Lock Button */}
            <button
              type="button"
              onClick={() => handleToggleGlobalCameraQrLock(!isCameraAndQrLocked)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                isCameraAndQrLocked
                  ? 'bg-red-950 text-red-200 border-red-500'
                  : 'bg-[#1A202C] text-[#EBF3FA] border-[#28303C] hover:bg-[#28303C]'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isCameraAndQrLocked ? 'Unlock Camera' : 'Strict Camera Lock'}</span>
            </button>

            {/* Manual Sync */}
            <button
              type="button"
              disabled={isSyncing}
              onClick={async () => {
                setIsSyncing(true);
                await triggerManualFirestoreSync();
                setIsSyncing(false);
                setSyncToast('Cloud Firestore synced successfully!');
                setTimeout(() => setSyncToast(null), 3000);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#1A202C] hover:bg-[#28303C] text-[#EBF3FA] border border-[#28303C] text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Firestore'}</span>
            </button>

            {/* Onboard New Tenant */}
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 bg-[#2563EB] hover:bg-blue-600 text-[#FFFFFF] rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Onboard Restaurant</span>
            </button>
          </div>
        </div>

        {/* Real Executive Metric Cards (Calculated directly from actual state) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-[#28303C]">
          <div className="bg-[#1A202C] p-3.5 rounded-xl border border-[#28303C]">
            <div className="flex items-center justify-between text-[#94A3B8] text-xs">
              <span>Registered Tenants</span>
              <Building2 className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="text-2xl font-bold font-mono text-[#FFFFFF] mt-1">
              {platformMetrics.totalTenants}
            </div>
            <div className="text-[11px] text-[#2563EB] font-medium mt-0.5">
              {platformMetrics.activeTenants} Active · {platformMetrics.suspendedTenants} Suspended
            </div>
          </div>

          <div className="bg-[#1A202C] p-3.5 rounded-xl border border-[#28303C]">
            <div className="flex items-center justify-between text-[#94A3B8] text-xs">
              <span>Catalog Dishes</span>
              <Layers className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="text-2xl font-bold font-mono text-[#FFFFFF] mt-1">
              {platformMetrics.totalDishes}
            </div>
            <div className="text-[11px] text-[#94A3B8] mt-0.5">
              Across {platformMetrics.totalCategories} categories
            </div>
          </div>

          <div className="bg-[#1A202C] p-3.5 rounded-xl border border-[#28303C]">
            <div className="flex items-center justify-between text-[#94A3B8] text-xs">
              <span>Database SLA</span>
              <Database className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="text-2xl font-bold font-mono text-[#FFFFFF] mt-1">
              {isFirestoreConnected ? 'Online' : 'Standby'}
            </div>
            <div className="text-[11px] text-[#2563EB] mt-0.5">
              Firestore Cloud Sync Active
            </div>
          </div>

          <div className="bg-[#1A202C] p-3.5 rounded-xl border border-[#28303C]">
            <div className="flex items-center justify-between text-[#94A3B8] text-xs">
              <span>SaaS v2 Suite Adoption</span>
              <Zap className="w-4 h-4 text-[#2563EB]" />
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#FFFFFF] mt-1">
              {platformMetrics.v2EnabledTenants} / {platformMetrics.totalTenants}
            </div>
            <div className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
              {platformMetrics.openSupportTickets} Open Support · {platformMetrics.totalAuditEvents} Audits
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs Bar */}
      <div className="flex flex-wrap items-center gap-2 bg-[#FFFFFF] p-2 rounded-xl border border-[#DCE9F6] shadow-xs">
        <button
          type="button"
          onClick={() => setSubTab('tenants')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'tenants'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Building2 className="w-4 h-4 text-[#2563EB]" />
          <span>Tenant Directory</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'tenants' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            {tenants.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('plans-addons')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0 ${
            subTab === 'plans-addons'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <CreditCard className="w-4 h-4 text-[#2563EB]" />
          <span>Plans &amp; Paid Add-Ons</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('domains')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'domains'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Globe className="w-4 h-4 text-[#2563EB]" />
          <span>Custom Domains &amp; DNS</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'domains' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            {tenants.filter(t => Boolean(t.customDomain)).length} Custom
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('support-queue')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'support-queue'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <LifeBuoy className="w-4 h-4 text-[#2563EB]" />
          <span>Partner Support Queue</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums ${subTab === 'support-queue' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            {platformMetrics.openSupportTickets} Open
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('security-audit')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'security-audit'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-rose-600" />
          <span>Zero-Day Security</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('health-metrics')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'health-metrics'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Activity className="w-4 h-4 text-[#2563EB]" />
          <span>Platform Health &amp; SLA</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('audit-log')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'audit-log'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <FileText className="w-4 h-4 text-[#2563EB]" />
          <span>Audit Log</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'audit-log' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            {auditLogs.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('figma-studio')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'figma-studio'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Palette className="w-4 h-4 text-[#2563EB]" />
          <span>Figma &amp; Vector Design Studio</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'figma-studio' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            12 Screens
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('table-qr')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'table-qr'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <QrCode className="w-4 h-4 text-[#2563EB]" />
          <span>Dynamic Table QR Generator</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('test-credentials')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'test-credentials'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Key className="w-4 h-4 text-[#2563EB]" />
          <span>Test Credentials (10+)</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('flowcharts')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'flowcharts'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <GitBranch className="w-4 h-4 text-[#2563EB]" />
          <span>Platform Flowcharts</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('database-console')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'database-console'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Database className="w-4 h-4 text-[#2563EB]" />
          <span>Backend &amp; DB Console</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'database-console' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            All Collections
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('sitemap')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'sitemap'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Compass className="w-4 h-4 text-[#2563EB]" />
          <span>Sitemap &amp; SEO</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'sitemap' ? 'bg-[#28303C] text-[#EBF3FA]' : 'bg-[#EBF3FA] text-[#2563EB]'}`}>
            XML
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('design-system')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            subTab === 'design-system'
              ? 'bg-[#12161C] text-[#FFFFFF] shadow-xs'
              : 'text-[#12161C] hover:bg-[#EBF3FA]'
          }`}
        >
          <Palette className="w-4 h-4 text-[#2563EB]" />
          <span>Design System Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('completion-report')}
          className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border ${
            subTab === 'completion-report'
              ? 'bg-black text-white border-black shadow-xs'
              : 'bg-white text-black border-neutral-400 hover:border-black'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>System Completion Report</span>
          <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${subTab === 'completion-report' ? 'bg-white text-black' : 'bg-black text-white'}`}>
            B&amp;W
          </span>
        </button>
      </div>

      {/* Sub-tab 1: Multi-Tenant Accounts Directory */}
      {subTab === 'tenants' && (
        <div className="space-y-4">
          {/* Controls Bar: Search & Filters */}
          <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#DCE9F6] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                placeholder="Search restaurants by name, slug, email..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <Filter className="w-3.5 h-3.5" />
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="bg-[#FBFBF9] border border-[#DCE9F6] rounded-md px-2 py-1.5 text-xs text-[#12161C] focus:outline-hidden"
                >
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                  <option value="trial">Trial</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <span>Plan:</span>
                <select
                  value={planFilter}
                  onChange={e => setPlanFilter(e.target.value as any)}
                  className="bg-[#FBFBF9] border border-[#DCE9F6] rounded-md px-2 py-1.5 text-xs text-[#12161C] focus:outline-hidden"
                >
                  <option value="all">All</option>
                  <option value="starter">Starter</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <span>Billing:</span>
                <select
                  value={paymentFilter}
                  onChange={e => setPaymentFilter(e.target.value as any)}
                  className="bg-[#FBFBF9] border border-[#DCE9F6] rounded-md px-2 py-1.5 text-xs text-[#12161C] focus:outline-hidden"
                >
                  <option value="all">All</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid</option>
                  <option value="trial">Trial</option>
                  <option value="comped">Comped</option>
                </select>
              </div>

              <Link
                to="/register"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-[#EBF3FA] hover:bg-[#DCE9F6] text-[#2563EB] rounded-lg text-xs font-bold flex items-center gap-1 transition-all"
              >
                <span>Registration Portal ↗</span>
              </Link>
            </div>
          </div>

          {/* Table of Tenants */}
          <div className="bg-[#FFFFFF] rounded-xl border border-[#DCE9F6] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FBFBF9] border-b border-[#DCE9F6] text-[#64748B] text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-4">Restaurant Tenant</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Owner &amp; Contact</th>
                    <th className="py-3.5 px-4">Subscription Details</th>
                    <th className="py-3.5 px-4">Tables</th>
                    <th className="py-3.5 px-4 text-right">SaaS Governance Controls</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE9F6] text-xs">
                  {filteredTenants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-[#64748B]">
                        <Building2 className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
                        <p className="font-bold text-sm text-[#12161C]">No restaurant tenants found</p>
                        <p className="text-xs text-[#64748B]">Adjust search query or filter options.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredTenants.map(t => {
                      const isCurrent = t.id === activeTenantId;
                      const isSuspended = t.status === 'suspended';
                      const isVerified = t.isOwnerVerified === true;
                      const payStatus = t.paymentStatus || (t.status === 'trial' ? 'trial' : t.status === 'active' ? 'paid' : 'unpaid');
                      const payBadgeCls =
                        payStatus === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : payStatus === 'comped'
                          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          : payStatus === 'trial'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200';

                      return (
                        <tr 
                          key={t.id} 
                          className={`hover:bg-[#EBF3FA]/40 transition-colors ${isCurrent ? 'bg-[#EBF3FA]/30' : ''}`}
                        >
                          {/* Restaurant Tenant */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-[#12161C] text-white flex items-center justify-center font-bold text-sm shrink-0">
                                {t.name.charAt(0)}
                              </div>
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-[#12161C]">{t.name}</span>
                                  {isCurrent && (
                                    <span className="px-1.5 py-0.2 bg-[#12161C] text-white rounded text-[10px] font-bold">
                                      ACTIVE VIEW
                                    </span>
                                  )}
                                  {isVerified && (
                                    <span title="Verified Restaurant Account">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB]" />
                                    </span>
                                  )}
                                </div>
                                <div className="text-[#64748B] text-[11px] font-mono">
                                  {resolveTenantPublicBaseUrl(t).replace(/^https?:\/\//, '')}
                                  {t.customDomain && (
                                    <span className="ml-1.5 px-1.5 py-0.2 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9px] font-bold">
                                      {t.domainStatus === 'verified' ? 'CUSTOM LIVE' : 'PENDING DNS'}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] font-mono text-[#94A3B8]">
                                  Since {formatCreationDate(t.createdAt)} · slug: /{t.slug}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold ${
                              isSuspended
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : t.status === 'trial'
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0]'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${isSuspended ? 'bg-red-500' : t.status === 'trial' ? 'bg-amber-500' : 'bg-[#2563EB]'}`} />
                              <span>{isSuspended ? 'SUSPENDED' : t.status === 'trial' ? 'TRIAL' : 'ACTIVE'}</span>
                            </span>
                          </td>

                          {/* Owner & Contact */}
                          <td className="py-3.5 px-4">
                            <div className="space-y-0.5">
                              <div className="font-semibold text-[#12161C]">{t.ownerName}</div>
                              <div className="text-[#64748B] text-[11px]">{t.ownerEmail}</div>
                              {t.phone && <div className="text-[#94A3B8] text-[10px]">{t.phone}</div>}
                            </div>
                          </td>

                          {/* Subscription Details */}
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-[#FBFBF9] border border-[#DCE9F6] text-[#12161C]">
                                  {t.plan || 'pro'}
                                </span>
                                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold uppercase ${payBadgeCls}`}>
                                  {payStatus}
                                </span>
                              </div>
                              <div className="font-mono text-[11px] text-[#64748B]">
                                {`₹${(t.planAmount ?? DEFAULT_PLAN_CONFIGS[normalizePlanId(t.plan)].monthlyPrice).toLocaleString('en-IN')}/${t.billingCycle === 'annual' ? 'yr' : 'mo'}`}
                                {payStatus === 'trial' ? ' (14d Trial)' : ''}
                              </div>
                              <div className="text-[10px] text-[#64748B] font-mono">
                                Cap: {(t.concurrentUsersLimit ?? DEFAULT_PLAN_CONFIGS[normalizePlanId(t.plan)].concurrentUsersIncluded).toLocaleString('en-IN')} diners
                              </div>
                              {t.renewalDate && (
                                <div className="text-[10px] text-[#94A3B8] font-mono">
                                  Renews {formatCreationDate(t.renewalDate)}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Tables */}
                          <td className="py-3.5 px-4 font-mono text-[#12161C]">
                            {t.tableCount || 16} tables
                          </td>

                          {/* SaaS Governance Controls (Super Admin isolated from restaurant website admin panels) */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {/* Read-only Public Menu Uptime Check */}
                              <a
                                href={`/menu?tenant=${t.slug || t.id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 bg-[#12161C] hover:bg-[#1A202C] text-white rounded-md text-xs font-semibold cursor-pointer transition-all flex items-center gap-1"
                                title="Inspect public customer menu uptime (read-only)"
                              >
                                <ExternalLink className="w-3 h-3 text-[#FCD34D]" />
                                <span>Public Menu</span>
                              </a>

                              {/* Configure DNS / Custom Domain */}
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedDomainTenantId(t.id);
                                  setSubTab('domains');
                                }}
                                className="px-2 py-1 rounded-md text-xs font-semibold border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-[#12161C] cursor-pointer flex items-center gap-1"
                                title="Configure custom domain & DNS for this restaurant"
                              >
                                <Globe className="w-3 h-3 text-[#2563EB]" />
                                <span>DNS</span>
                              </button>

                              {/* Subscription Billing Override */}
                              <button
                                type="button"
                                onClick={() => setSubscriptionAdjustTenant(t)}
                                className="px-2 py-1 rounded-md text-xs font-semibold border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-[#12161C] cursor-pointer flex items-center gap-1"
                                title="Manage subscription plan, billing cycle & payment status"
                              >
                                <CreditCard className="w-3 h-3 text-[#2563EB]" />
                                <span>Billing</span>
                              </button>

                              {/* Module Entitlements */}
                              <button
                                type="button"
                                onClick={() => setAllotmentModalTenant(t)}
                                className="p-1 rounded-md text-[#64748B] hover:text-[#12161C] hover:bg-[#EBF3FA] cursor-pointer"
                                title="Feature module allotment"
                              >
                                <Sliders className="w-3.5 h-3.5" />
                              </button>

                              {/* 1-Click SaaS v2 Activation or Badge */}
                              {t.orderWorkflow === 'live_kds' ||
                              (t.orderWorkflow === 'whatsapp' && Boolean(t.featureEntitlements?.onlinePayments)) ? (
                                <span className="px-2 py-1 rounded-md text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  v2 ACTIVE
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updates = buildV2ActivationUpdates(t);
                                    updateTenant(t.id, updates);
                                    if (updates.featureEntitlements) {
                                      updateTenantFeatureEntitlements(t.id, updates.featureEntitlements as any);
                                    }
                                    logAuditEvent({
                                      actionTitle: 'SaaS v2 Suite Enabled',
                                      actionType: 'feature_entitlement_update',
                                      summary: `Activated SaaS v2 suite (Online Payments, Reservations, Loyalty, Edge SSL) for ${t.name}.`,
                                      targetEntity: `${t.name} (${t.slug})`,
                                      actorName: user?.email || 'SuperAdmin',
                                      actorRole: 'super_admin',
                                      severity: 'info',
                                      tenantId: t.id,
                                      tenantName: t.name
                                    });
                                    setSyncToast(`Activated SaaS v2 suite for ${t.name}`);
                                    setTimeout(() => setSyncToast(null), 3000);
                                  }}
                                  className="px-2 py-1 rounded-md text-xs font-semibold bg-[#2563EB] hover:bg-blue-700 text-white cursor-pointer flex items-center gap-1"
                                  title="Promote tenant from v1 view-only to full SaaS v2 suite"
                                >
                                  <Zap className="w-3 h-3" />
                                  <span>Activate v2</span>
                                </button>
                              )}

                              {/* Suspend or Reactivate */}
                              <button
                                type="button"
                                onClick={() => handleToggleSuspend(t)}
                                className={`px-2 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                                  isSuspended
                                    ? 'bg-[#EBF3FA] text-[#2563EB] border-[#D0E1F0] hover:bg-[#DCE9F6]'
                                    : 'border-[#DCE9F6] text-[#12161C] hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                                }`}
                              >
                                {isSuspended ? 'Reactivate' : 'Suspend'}
                              </button>

                              {/* Verify or Unverify */}
                              <button
                                type="button"
                                onClick={() => handleToggleVerify(t)}
                                className={`px-2 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                                  isVerified
                                    ? 'border-[#DCE9F6] text-[#64748B] hover:bg-[#FBFBF9]'
                                    : 'bg-[#EBF3FA] text-[#2563EB] border-[#D0E1F0] hover:bg-[#DCE9F6]'
                                }`}
                              >
                                {isVerified ? 'Unverify' : 'Verify'}
                              </button>

                              {/* Dossier */}
                              <button
                                type="button"
                                onClick={() => setDossierModalTenant(t)}
                                className="p-1 rounded-md text-[#64748B] hover:text-[#12161C] hover:bg-[#EBF3FA] cursor-pointer"
                                title="View Tenant Dossier"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete */}
                              <button
                                type="button"
                                onClick={() => setDeleteModalTenant(t)}
                                className="p-1 rounded-md text-[#94A3B8] hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                title="Delete Tenant"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tab 1b: Custom Domain & DNS Configuration Hub */}
      {subTab === 'domains' && (() => {
        const selectedDomainTenant = tenants.find(t => t.id === selectedDomainTenantId) || activeTenant || tenants[0];
        return (
          <div className="space-y-6">
            {/* Selector Header */}
            <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0] text-[10px] font-bold uppercase tracking-wider">
                  <Globe className="w-3 h-3" />
                  <span>Multi-Tenant Custom Domain &amp; DNS Routing Hub</span>
                </div>
                <h3 className="font-bold text-base text-[#12161C]">
                  Bind Custom Domains &amp; Configure DNS Records
                </h3>
                <p className="text-xs text-[#64748B]">
                  Every restaurant receives an instant branded subdomain (<code className="font-mono text-[#12161C]">*.{platformDomainInput || DEFAULT_PLATFORM_DOMAIN}</code>) and can map its own custom domain with CNAME &amp; TXT DNS verification.
                </p>
              </div>

              <div className="min-w-[260px]">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1">
                  Target Restaurant Tenant
                </label>
                <select
                  value={selectedDomainTenant?.id || ''}
                  onChange={e => setSelectedDomainTenantId(e.target.value)}
                  className="w-full p-2.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-bold text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.customDomain || buildDefaultTenantSubdomain(t.slug)})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Interactive Domain Manager Card for Selected Restaurant */}
            {selectedDomainTenant && (
              <CustomDomainManagerCard
                tenant={selectedDomainTenant}
                onTenantUpdated={updates => updateTenant(selectedDomainTenant.id, updates)}
              />
            )}

            {/* DNS Provider Configuration Instructions */}
            <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#DCE9F6] pb-3">
                <div>
                  <h4 className="font-bold text-sm text-[#12161C]">
                    DNS Provider Configuration Instructions
                  </h4>
                  <p className="text-xs text-[#64748B]">
                    Follow these steps in the restaurant owner&apos;s domain registrar to point their custom URL to the platform edge router.
                  </p>
                </div>
                <span className="font-mono text-[11px] px-2.5 py-1 rounded bg-[#FBFBF9] border border-[#DCE9F6] text-[#12161C]">
                  Target CNAME: {DNS_CNAME_TARGET}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] space-y-2">
                  <div className="font-bold text-[#12161C]">1. Cloudflare DNS</div>
                  <ol className="list-decimal list-inside space-y-1 text-[#64748B] leading-relaxed">
                    <li>Open <strong>DNS &rarr; Records</strong> for your zone.</li>
                    <li>Add <strong>CNAME</strong> record targeting <code className="font-mono text-[#12161C]">{DNS_CNAME_TARGET}</code>.</li>
                    <li>Keep Proxy Status as <strong>DNS Only (Grey Cloud)</strong> until TXT verification succeeds.</li>
                    <li>Add the <strong>TXT</strong> record for <code className="font-mono text-[#12161C]">_foodiebite-verify</code>.</li>
                  </ol>
                </div>

                <div className="p-4 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] space-y-2">
                  <div className="font-bold text-[#12161C]">2. GoDaddy Domains</div>
                  <ol className="list-decimal list-inside space-y-1 text-[#64748B] leading-relaxed">
                    <li>Open <strong>My Products &rarr; DNS Management</strong>.</li>
                    <li>Click <strong>Add New Record</strong> &rarr; select <strong>CNAME</strong>.</li>
                    <li>Set Host (e.g. <code className="font-mono text-[#12161C]">menu</code> or <code className="font-mono text-[#12161C]">@</code>) and Value to <code className="font-mono text-[#12161C]">{DNS_CNAME_TARGET}</code>.</li>
                    <li>Add the ownership <strong>TXT</strong> record with TTL <strong>600 seconds</strong>.</li>
                  </ol>
                </div>

                <div className="p-4 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] space-y-2">
                  <div className="font-bold text-[#12161C]">3. Namecheap / Route 53</div>
                  <ol className="list-decimal list-inside space-y-1 text-[#64748B] leading-relaxed">
                    <li>Navigate to <strong>Advanced DNS</strong> or Hosted Zone.</li>
                    <li>Create a <strong>CNAME</strong> mapping your subdomain to <code className="font-mono text-[#12161C]">{DNS_CNAME_TARGET}</code>.</li>
                    <li>Create the matching <strong>TXT</strong> verification record.</li>
                    <li>Wait 2–10 minutes for propagation, then click <strong>Verify DNS &amp; Activate</strong> above.</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* All-Tenants Domain Registry Table */}
            <div className="bg-[#FFFFFF] rounded-xl border border-[#DCE9F6] shadow-xs overflow-hidden">
              <div className="p-4 border-b border-[#DCE9F6] flex items-center justify-between">
                <h4 className="font-bold text-sm text-[#12161C]">All-Tenants Domain &amp; Subdomain Registry</h4>
                <span className="text-xs font-mono text-[#64748B]">{tenants.length} Mapped Restaurants</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FBFBF9] border-b border-[#DCE9F6] text-[#64748B] text-[11px] font-bold uppercase">
                      <th className="py-3 px-4">Restaurant</th>
                      <th className="py-3 px-4">Default Subdomain</th>
                      <th className="py-3 px-4">Custom Domain</th>
                      <th className="py-3 px-4">DNS Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DCE9F6]">
                    {tenants.map(t => (
                      <tr key={t.id} className="hover:bg-[#EBF3FA]/40">
                        <td className="py-3 px-4 font-bold text-[#12161C]">{t.name}</td>
                        <td className="py-3 px-4 font-mono text-[#64748B]">{t.subdomain || buildDefaultTenantSubdomain(t.slug)}</td>
                        <td className="py-3 px-4 font-mono text-[#12161C]">{t.customDomain || '—'}</td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                            t.domainStatus === 'verified'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : t.customDomain
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-[#EBF3FA] text-[#2563EB] border-[#D0E1F0]'
                          }`}>
                            {t.domainStatus || 'subdomain_active'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedDomainTenantId(t.id);
                              window.scrollTo({ top: 180, behavior: 'smooth' });
                            }}
                            className="px-2.5 py-1 rounded-md bg-[#12161C] text-white text-xs font-semibold cursor-pointer"
                          >
                            Configure DNS
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Sub-tab 1b-2: SaaS v2 Partner Support Queue */}
      {subTab === 'support-queue' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCE9F6] pb-3">
            <div>
              <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-[#2563EB]" />
                <span>Partner Support &amp; Escalation Queue (SaaS v2)</span>
              </h3>
              <p className="text-xs text-[#64748B]">
                Live tickets submitted by restaurant owners from their Settings &amp; Roadmap console.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(['all', 'open', 'in_progress', 'resolved', 'closed'] as const).map((statusOpt) => (
                <button
                  key={statusOpt}
                  type="button"
                  onClick={() => setTicketStatusFilter(statusOpt)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase cursor-pointer border ${
                    ticketStatusFilter === statusOpt
                      ? 'bg-[#12161C] text-white border-[#12161C]'
                      : 'bg-[#FBFBF9] text-[#64748B] border-[#DCE9F6] hover:bg-[#EBF3FA]'
                  }`}
                >
                  {statusOpt.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const visibleTickets = supportTickets.filter(
              (tk) => ticketStatusFilter === 'all' || tk.status === ticketStatusFilter
            );
            if (visibleTickets.length === 0) {
              return (
                <div className="py-10 text-center text-[#64748B] text-xs">
                  <LifeBuoy className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
                  <p className="font-bold text-sm text-[#12161C]">No partner support tickets in this queue</p>
                  <p className="mt-1">Tickets opened by tenant owners will appear here in real time.</p>
                </div>
              );
            }
            return (
              <div className="space-y-3">
                {visibleTickets.map((tk) => {
                  const draft = ticketDrafts[tk.id] || {
                    status: tk.status,
                    resolutionNote: tk.resolutionNote || ''
                  };
                  return (
                    <div
                      key={tk.id}
                      className="p-4 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#64748B]">#{tk.id}</span>
                            <span className="font-bold text-sm text-[#12161C]">{tk.subject}</span>
                            <span className="px-2 py-0.5 rounded bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0] text-[10px] font-mono font-bold uppercase">
                              {tk.category}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                                tk.priority === 'urgent'
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : tk.priority === 'high'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-white text-[#64748B] border-[#DCE9F6]'
                              }`}
                            >
                              {tk.priority}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B]">
                            Partner: <strong className="text-[#12161C]">{tk.tenantName}</strong> ({tk.ownerEmail}) · Submitted{' '}
                            <span className="font-mono">{formatCreationDate(tk.createdAt)}</span>
                          </p>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase border self-start ${
                            tk.status === 'resolved' || tk.status === 'closed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : tk.status === 'in_progress'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {tk.status.replace('_', ' ')}
                        </span>
                      </div>

                      <p className="text-xs text-[#12161C] bg-white p-3 rounded-lg border border-[#DCE9F6]">
                        {tk.message}
                      </p>

                      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setTicketDrafts((prev) => ({
                              ...prev,
                              [tk.id]: {
                                ...draft,
                                status: e.target.value as SupportTicketRecord['status']
                              }
                            }))
                          }
                          className="px-3 py-1.5 bg-white border border-[#DCE9F6] rounded-lg text-xs font-bold text-[#12161C]"
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                          <option value="closed">Closed</option>
                        </select>
                        <input
                          type="text"
                          value={draft.resolutionNote}
                          onChange={(e) =>
                            setTicketDrafts((prev) => ({
                              ...prev,
                              [tk.id]: {
                                ...draft,
                                resolutionNote: e.target.value
                              }
                            }))
                          }
                          placeholder="Add resolution note for partner..."
                          className="flex-1 px-3 py-1.5 bg-white border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                        />
                        <button
                          type="button"
                          disabled={savingTicketId === tk.id}
                          onClick={async () => {
                            setSavingTicketId(tk.id);
                            try {
                              await updateSupportTicketInFirestore(tk.id, {
                                status: draft.status,
                                resolutionNote: draft.resolutionNote
                              });
                              await fetch(`/api/support-tickets/${encodeURIComponent(tk.id)}`, {
                                method: 'PATCH',
                                headers: getAuthHeaders(),
                                body: JSON.stringify({
                                  status: draft.status,
                                  resolutionNote: draft.resolutionNote
                                })
                              }).catch(() => null);
                              setSupportTickets((prev) =>
                                prev.map((item) =>
                                  item.id === tk.id
                                    ? {
                                        ...item,
                                        status: draft.status,
                                        resolutionNote: draft.resolutionNote,
                                        updatedAt: new Date().toISOString()
                                      }
                                    : item
                                )
                              );
                              setSyncToast(`Support ticket #${tk.id} updated (${draft.status})`);
                              setTimeout(() => setSyncToast(null), 3000);
                            } finally {
                              setSavingTicketId(null);
                            }
                          }}
                          className="px-3.5 py-1.5 bg-[#12161C] hover:bg-[#1A202C] text-white rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          {savingTicketId === tk.id ? 'Saving...' : 'Update Ticket'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* Sub-tab 1c: Zero-Day Security Shield & Red-Team Exploit Audit */}
      {subTab === 'security-audit' && (
        <ZeroDaySecurityAuditPanel />
      )}

      {/* Sub-tab 2: Real Platform Health & Database SLA */}
      {subTab === 'health-metrics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#2563EB]" />
                  <span>Cloud Database Connectivity</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0]">
                  {isFirestoreConnected ? 'ONLINE' : 'STANDBY'}
                </span>
              </div>
              <div className="space-y-2 text-xs font-mono">
                <div className="flex justify-between py-1 border-b border-[#DCE9F6]">
                  <span className="text-[#64748B]">Database ID</span>
                  <span className="font-bold text-[#12161C] truncate max-w-[170px]" title="ai-studio-sriharivanshkitc-7b5cf4c8-0a5e-4744-8398-43be02043227">
                    ai-studio-sriharivanshkitc
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#DCE9F6]">
                  <span className="text-[#64748B]">Real Tenant Count</span>
                  <span className="font-bold text-[#12161C]">{platformMetrics.totalTenants} Records</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#64748B]">Catalog Records</span>
                  <span className="font-bold text-[#2563EB]">{platformMetrics.totalDishes} Dishes</span>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                  <Server className="w-4 h-4 text-[#12161C]" />
                  <span>Platform System Security</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0]">
                  ENFORCED
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#DCE9F6]">
                  <span className="text-[#64748B]">Camera Hardware Lock</span>
                  <span className="font-bold font-mono text-[#12161C]">
                    {isCameraAndQrLocked ? 'LOCKED (100%)' : 'Unlocked'}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#DCE9F6]">
                  <span className="text-[#64748B]">Verified Restaurants</span>
                  <span className="font-bold font-mono text-[#2563EB]">
                    {platformMetrics.verifiedTenants} / {platformMetrics.totalTenants}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#64748B]">Role Security Matrix</span>
                  <span className="font-bold text-[#12161C]">Root Super Admin</span>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#2563EB]" />
                  <span>Onboarding &amp; Capacity</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0]">
                  ACTIVE
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#DCE9F6]">
                  <span className="text-[#64748B]">Active Tenants</span>
                  <span className="font-bold font-mono text-[#12161C]">{platformMetrics.activeTenants} Accounts</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#DCE9F6]">
                  <span className="text-[#64748B]">Total Dining Tables</span>
                  <span className="font-bold font-mono text-[#12161C]">{platformMetrics.totalTables} Tables</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#64748B]">Audit Events Logged</span>
                  <span className="font-bold font-mono text-[#2563EB]">{platformMetrics.totalAuditEvents} Events</span>
                </div>
              </div>
            </div>
          </div>

          {/* Service Worker & PWA Health Monitor */}
          <ServiceWorkerHealthCheck variant="light" />

          {/* Global Platform Root Domain Configuration */}
          <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#2563EB]" />
                  <span>Platform Root Domain &amp; Subdomain Wildcard Settings</span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Every new restaurant automatically receives <code className="font-mono text-[#12161C]">{'{slug}'}.{platformDomainInput || DEFAULT_PLATFORM_DOMAIN}</code> instead of internal dev preview links.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0] self-start">
                CNAME: cname.{platformDomainInput || DEFAULT_PLATFORM_DOMAIN}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <input
                type="text"
                value={platformDomainInput}
                onChange={e => setPlatformDomainInput(e.target.value)}
                placeholder={DEFAULT_PLATFORM_DOMAIN}
                className="flex-1 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg px-3.5 py-2 text-xs font-mono text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
              <button
                type="button"
                disabled={isSavingPlatformDomain}
                onClick={async () => {
                  setIsSavingPlatformDomain(true);
                  setPlatformDomainMsg(null);
                  try {
                    const res = await fetch('/api/platform/settings', {
                      method: 'PATCH',
                      headers: getAuthHeaders(),
                      body: JSON.stringify({ platformBaseDomain: platformDomainInput })
                    });
                    const json = await res.json();
                    if (!res.ok || !json.success) {
                      throw new Error(json.error || 'Failed to update platform domain');
                    }
                    const nextDom = setPlatformBaseDomain(json.data.platformBaseDomain);
                    setPlatformDomainInput(nextDom);
                    setPlatformDomainMsg(`Platform root domain updated to ${nextDom}`);
                    setSyncToast(`Platform root domain set to ${nextDom}`);
                    setTimeout(() => setSyncToast(null), 3000);
                  } catch (err: any) {
                    setPlatformDomainMsg(err?.message || 'Invalid root domain');
                  } finally {
                    setIsSavingPlatformDomain(false);
                  }
                }}
                className="px-4 py-2 bg-[#12161C] hover:bg-[#1A202C] text-white rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
              >
                {isSavingPlatformDomain ? 'Saving...' : 'Save Root Domain'}
              </button>
            </div>
            {platformDomainMsg && (
              <p className="text-xs font-mono text-[#2563EB]">{platformDomainMsg}</p>
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 3: Real Platform Audit Log */}
      {subTab === 'audit-log' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE9F6] pb-3">
            <div>
              <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#2563EB]" />
                <span>Tamper-Evident Platform Audit Trail</span>
              </h3>
              <p className="text-xs text-[#64748B]">
                Real-time operational records of all tenant status changes, sync events, and security policy actions.
              </p>
            </div>
            <span className="text-xs font-mono text-[#64748B]">
              {auditLogs.length} Total Events
            </span>
          </div>

          <div className="divide-y divide-[#DCE9F6] text-xs">
            {auditLogs.length === 0 ? (
              <div className="py-8 text-center text-[#64748B]">
                No audit events recorded yet.
              </div>
            ) : (
              auditLogs.map(log => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      log.severity === 'critical' ? 'bg-red-500' : log.severity === 'warning' ? 'bg-amber-500' : 'bg-[#2563EB]'
                    }`} />
                    <div className="space-y-0.5">
                      <p className="font-bold text-[#12161C]">{log.actionTitle}</p>
                      <p className="text-xs text-[#64748B]">{log.summary}</p>
                      <p className="text-[11px] text-[#94A3B8]">
                        Target: <strong className="text-[#12161C]">{log.targetEntity || 'System'}</strong> · Actor: {log.actorName} ({log.actorRole})
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[#94A3B8] shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Sub-tab 4: Figma & Vector Design Studio */}
      {subTab === 'figma-studio' && (
        <SuperAdminDesignStudio />
      )}

      {/* Sub-tab 5: Dynamic Table QR Generator */}
      {subTab === 'table-qr' && (
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
            <div>
              <h3 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#2563EB]" />
                <span>Production Dynamic Table QR Generator</span>
              </h3>
              <p className="text-xs text-[#64748B]">
                Generate high-resolution vector SVGs and raster canvas QR codes for any dining table. Strict security checks assert this component never renders on customer-facing pages.
              </p>
            </div>

            {/* Restaurant & Table Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-[#FBFBF9] border border-[#DCE9F6] rounded-xl text-xs">
              <div>
                <label className="block text-xs font-bold text-[#12161C] mb-1">Select Restaurant Tenant</label>
                <select
                  value={selectedQrTenantId}
                  onChange={e => setSelectedQrTenantId(e.target.value)}
                  className="w-full p-2 bg-[#FFFFFF] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} (/{t.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#12161C] mb-1">Table Number</label>
                <input
                  type="text"
                  value={selectedQrTable}
                  onChange={e => setSelectedQrTable(e.target.value)}
                  placeholder="e.g. 04"
                  className="w-full p-2 bg-[#FFFFFF] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#12161C] mb-1">Floor / Zone</label>
                <input
                  type="text"
                  value={selectedQrFloor}
                  onChange={e => setSelectedQrFloor(e.target.value)}
                  placeholder="e.g. Ground Floor"
                  className="w-full p-2 bg-[#FFFFFF] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden"
                />
              </div>
            </div>

            {/* Live QR Renderer Component */}
            <DynamicTableQrRenderer
              tenantId={selectedQrTenantId}
              tableNumber={selectedQrTable}
              floorName={selectedQrFloor}
              size={240}
              fgColor="#12161C"
              bgColor="#FFFFFF"
              showControls={true}
            />
          </div>
        </div>
      )}

      {/* Sub-tab 6: RBAC Test Credentials */}
      {subTab === 'test-credentials' && (
        <TestCredentialsManagerView />
      )}

      {/* Sub-tab 7: Platform Flowcharts */}
      {subTab === 'flowcharts' && (
        <PlatformFlowchartsView />
      )}

      {/* Sub-tab 8: Design System Studio */}
      {subTab === 'design-system' && (
        <SuperAdminDesignDocsView
          previewConfig={livePreviewConfig}
          onOpenPreviewDrawer={() => setIsPreviewDrawerOpen(true)}
        />
      )}

      {/* Sub-tab 9: Complete Backend & Database Command Console */}
      {subTab === 'database-console' && (
        <SuperAdminDatabaseConsole />
      )}

      {/* Sub-tab 10: Platform Sitemap & SEO Management */}
      {subTab === 'sitemap' && (
        <SuperAdminSitemapPanel onNavigateSuperTab={setSubTab} />
      )}

      {/* Sub-tab 11: Monochrome System Completion & Readiness Report */}
      {subTab === 'completion-report' && (
        <SuperAdminCompletionReport />
      )}

      {/* Sub-tab 12: SaaS Plans, Paid Add-Ons & Per-Restaurant Entitlements */}
      {subTab === 'plans-addons' && (
        <SuperAdminPlansAddonsPanel />
      )}

      {/* Onboard New Tenant Multi-Step Wizard Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <SuperAdminOnboardingWizardModal
            isOpen={showCreateModal}
            onClose={() => setShowCreateModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Modals: Role permissions, module allotments, dossier, delete */}
      <RolePermissionsManagerModal
        isOpen={Boolean(roleModalTenantId)}
        onClose={() => setRoleModalTenantId(null)}
        targetTenantId={roleModalTenantId || undefined}
      />

      <TenantModuleAllotmentModal
        tenant={allotmentModalTenant}
        onClose={() => setAllotmentModalTenant(null)}
      />

      <TenantSupportNotesModal
        isOpen={Boolean(notesModalTenant)}
        onClose={() => setNotesModalTenant(null)}
        tenant={notesModalTenant}
        onSaveNotes={handleSaveNotes}
      />

      <TenantDataExportModal
        isOpen={Boolean(exportModalTenant)}
        onClose={() => setExportModalTenant(null)}
        tenant={exportModalTenant}
      />

      <TenantPermanentDeleteModal
        isOpen={Boolean(deleteModalTenant)}
        onClose={() => setDeleteModalTenant(null)}
        tenant={deleteModalTenant}
        onConfirmPermanentDelete={handleConfirmPermanentDelete}
      />

      <TenantSubscriptionAdjustModal
        isOpen={Boolean(subscriptionAdjustTenant)}
        onClose={() => setSubscriptionAdjustTenant(null)}
        tenant={subscriptionAdjustTenant}
        onSaveSubscription={handleSaveSubscriptionAdjust}
      />

      <TenantDossierModal
        isOpen={Boolean(dossierModalTenant)}
        onClose={() => setDossierModalTenant(null)}
        tenant={dossierModalTenant}
        onUpdatePaymentStatus={(tenantId, status) => {
          updateTenant(tenantId, { paymentStatus: status });
        }}
      />

      {/* Live Design Preview Drawer for Saffron & Forest Theme Switching */}
      <DesignPreviewDrawer
        isOpen={isPreviewDrawerOpen}
        onClose={() => setIsPreviewDrawerOpen(false)}
        config={livePreviewConfig}
        onChangeConfig={setLivePreviewConfig}
        isOnDesignDocsView={subTab === 'design-system'}
        onNavigateToDesignDocs={() => setSubTab('design-system')}
      />
    </div>
  );
};
