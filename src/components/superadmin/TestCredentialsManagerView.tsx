import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Key,
  ShieldCheck,
  Plus,
  Power,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Lock,
  Mail,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  Filter,
  Sparkles,
  Store,
  Layers,
  ChefHat,
  Sliders,
  X,
  Eye,
  EyeOff
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useMenu } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import {
  getMergedTestCredentials,
  createCustomTestCredential,
  setTestCredentialStatus,
  deleteCustomTestCredential,
  verifyTestCredentialLogin,
  TestCredentialWithStatus
} from '../../services/testCredentialsService';
import { NEUTRAL_TENANT_SLUG } from '../../utils/tenantDisplay';

type CredentialRole = 'super-admin' | 'owner' | 'manager' | 'kitchen' | 'dispatch' | 'cashier' | 'waiter' | 'user';
type CredentialAuthType = 'without_gmail' | 'with_gmail' | 'both';

export const TestCredentialsManagerView: React.FC = () => {
  const navigate = useNavigate();
  const { signInWithTestCredential } = useAuth();
  const { tenants, activeTenant, switchTenant } = useMenu();
  const { confirm } = useConfirmDialog();

  // Credential list state
  const [credentials, setCredentials] = useState<TestCredentialWithStatus[]>(() => getMergedTestCredentials());
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'deactivated'>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  // Action toasts & feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loggingInId, setLoggingInId] = useState<string | null>(null);

  // Modal: Create New Test Credential
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<CredentialRole>('manager');
  const [newAuthType, setNewAuthType] = useState<CredentialAuthType>('without_gmail');
  const [newMemberId, setNewMemberId] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPin, setNewPin] = useState('');
  const [newTenantId, setNewTenantId] = useState(activeTenant?.id || tenants[0]?.id || NEUTRAL_TENANT_SLUG);
  const [newDescription, setNewDescription] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Interactive Live Login Test Simulator state
  const [testIdentifier, setTestIdentifier] = useState('');
  const [testSecret, setTestSecret] = useState('');
  const [showTestSecret, setShowTestSecret] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; cred?: TestCredentialWithStatus } | null>(null);

  const refreshList = () => {
    setCredentials(getMergedTestCredentials());
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Toggle active / deactivated status
  const handleToggleStatus = (cred: TestCredentialWithStatus) => {
    const nextStatus = cred.status === 'active' ? 'deactivated' : 'active';
    const res = setTestCredentialStatus(cred.id, nextStatus);
    if (res.success) {
      refreshList();
      showToast(
        nextStatus === 'deactivated'
          ? `🚫 Credential "${cred.memberId}" DEACTIVATED. It cannot be used to log in.`
          : `✓ Credential "${cred.memberId}" ACTIVATED. Ready for testing with or without Gmail!`
      );
    } else {
      showToast(`Error: ${res.error || 'Failed to update status'}`);
    }
  };

  // Delete custom credential
  const handleDelete = async (cred: TestCredentialWithStatus) => {
    if (!cred.isCustom) {
      showToast('Built-in system credentials cannot be deleted; use Deactivate instead.');
      return;
    }
    const confirmed = await confirm({
      title: 'Delete Test Credential',
      message: `Permanently delete custom test credential "${cred.memberId} (${cred.title})"?`,
      confirmLabel: 'Delete Credential',
      tone: 'danger',
    });
    if (confirmed) {
      deleteCustomTestCredential(cred.id);
      refreshList();
      showToast(`Deleted custom credential "${cred.memberId}".`);
    }
  };

  // Instant 1-Click Login
  const handleInstantLogin = async (cred: TestCredentialWithStatus) => {
    if (cred.status === 'deactivated') {
      showToast(`Cannot log in: Credential "${cred.memberId}" is currently DEACTIVATED.`);
      return;
    }

    setLoggingInId(cred.id);
    showToast(`Signing in as ${cred.title} (${cred.memberId})...`);

    if (cred.tenantId) {
      switchTenant(cred.tenantId);
    }

    try {
      const res = await signInWithTestCredential(cred.id);
      if (res.success) {
        showToast(`✓ Logged in! Redirecting to ${cred.targetUrl}...`);
        setTimeout(() => {
          navigate(cred.targetUrl);
        }, 600);
      } else {
        const failure = res as { error?: string };
        showToast(`Login failed: ${failure.error || 'Failed'}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error && err.message ? err.message : 'Failed';
      showToast(`Login error: ${msg}`);
    } finally {
      setTimeout(() => setLoggingInId(null), 800);
    }
  };

  // Copy details to clipboard
  const handleCopyDetails = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast(`Copied ${label} to clipboard: "${text}"`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Quick Auto-fill generators for creation modal
  const handleAutoGenerateMemberId = () => {
    const rolePrefix =
      newRole === 'super-admin' ? 'ADM' :
      newRole === 'owner' ? 'OWN' :
      newRole === 'manager' ? 'MGR' :
      newRole === 'kitchen' ? 'KTC' :
      newRole === 'dispatch' ? 'CAP' :
      newRole === 'cashier' ? 'CSH' :
      newRole === 'waiter' ? 'SRV' : 'USR';
    const rand = Math.floor(100 + Math.random() * 900);
    setNewMemberId(`${rolePrefix}-TEST-${rand}`);
  };

  const handleAutoGeneratePassword = () => {
    const passwords = ['Tester@2026', 'Testing#99', 'SecurePass@2026', 'Vrindavan@2026', 'MasterTest@88'];
    setNewPassword(passwords[Math.floor(Math.random() * passwords.length)]);
  };

  const handleAutoGeneratePin = () => {
    setNewPin(String(Math.floor(1000 + Math.random() * 9000)));
  };

  // Handle Create Form Submit
  const handleCreateCredential = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const res = createCustomTestCredential({
      title: newTitle || `${newRole.toUpperCase()} Test Account`,
      name: newName || 'QA Test Engineer',
      role: newRole,
      memberId: newMemberId,
      email: newEmail,
      password: newPassword,
      pin: newPin,
      tenantId: newTenantId,
      authType: newAuthType,
      description: newDescription
    });

    if (res.success && res.credential) {
      refreshList();
      setShowCreateModal(false);
      showToast(`✓ New Test Credential created: "${res.credential.memberId}" (${res.credential.title})!`);
      // Reset form
      setNewTitle('');
      setNewName('');
      setNewMemberId('');
      setNewEmail('');
      setNewPassword('Test@2026');
      setNewPin('1234');
      setNewDescription('');
    } else {
      setCreateError(res.error || 'Failed to create test credential');
    }
  };

  // Test Simulator verification
  const handleRunTestSimulation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testIdentifier.trim() || !testSecret.trim()) {
      setTestResult({
        success: false,
        message: 'Please enter both Member ID / Email and Password or 4-digit PIN.'
      });
      return;
    }

    const res = verifyTestCredentialLogin(testIdentifier, testSecret);
    if (res.success && res.credential) {
      setTestResult({
        success: true,
        message: `✓ Verification Succeeded! Role: ${res.credential.role.toUpperCase()} (Target: ${res.credential.targetUrl}). Status: ACTIVE.`,
        cred: res.credential
      });
    } else {
      setTestResult({
        success: false,
        message: res.error || 'Authentication rejected.'
      });
    }
  };

  // Filtering
  const filteredCredentials = credentials.filter(c => {
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.memberId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.role.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus =
      statusFilter === 'all' ||
      c.status === statusFilter;

    const matchesRole =
      roleFilter === 'all' ||
      c.role === roleFilter;

    return matchesSearch && matchesStatus && matchesRole;
  });

  const activeCount = credentials.filter(c => c.status === 'active').length;
  const deactivatedCount = credentials.filter(c => c.status === 'deactivated').length;
  const customCount = credentials.filter(c => c.isCustom).length;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="p-3.5 bg-slate-900 border-2 border-amber-400 text-white rounded-2xl text-xs font-dm font-bold flex items-center justify-between shadow-xl"
        >
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-white/60 hover:text-white cursor-pointer ml-3"
          >
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Header Banner */}
      <div className="p-6 rounded-3xl border border-slate-700 bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[11px] font-dm font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-amber-400" />
                <span>Super Admin Test Credentials Engine</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                {activeCount} Active
              </span>
              {deactivatedCount > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-mono">
                  {deactivatedCount} Deactivated
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Create, Manage & Deactivate Test Credentials (With or Without Gmail)
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-dm">
              Make test credentials for any restaurant role (Owner, Manager, Kitchen, Cashier, Dispatch, Waiter, Super Admin) that can be used for instant testing <strong>without requiring a real Gmail account</strong>. You can activate or deactivate any credential at any time with one click.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                handleAutoGenerateMemberId();
                handleAutoGeneratePin();
                setShowCreateModal(true);
              }}
              className="px-5 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-dm font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg flex items-center gap-2 transition-all cursor-pointer hover:scale-[1.02] active:scale-95"
            >
              <Plus className="w-4 h-4 text-black stroke-[3]" />
              <span>Make New Test Credential</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-slate-700/80 text-xs font-dm">
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-slate-400 block text-[11px]">Total Credentials</span>
            <span className="text-lg font-bold text-white mt-0.5 block">{credentials.length} Accounts</span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-emerald-400 block text-[11px]">Active (Can Log In)</span>
            <span className="text-lg font-bold text-emerald-300 mt-0.5 block">{activeCount} Ready</span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-rose-400 block text-[11px]">Deactivated (Blocked)</span>
            <span className="text-lg font-bold text-rose-300 mt-0.5 block">{deactivatedCount} Suspended</span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700">
            <span className="text-amber-400 block text-[11px]">Custom Made by Super Admin</span>
            <span className="text-lg font-bold text-amber-300 mt-0.5 block">{customCount} Custom</span>
          </div>
        </div>
      </div>

      {/* Interactive Live Credential Authenticator Simulator */}
      <div className="p-5 sm:p-6 bg-white border border-slate-200 rounded-3xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-dm font-bold text-sm text-slate-900">
                Live Credential Login Simulator
              </h3>
              <p className="text-xs text-slate-500">
                Verify any Member ID or Email with Password/PIN without leaving this screen.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200">
            Simulator Engine v1.0
          </span>
        </div>

        <form onSubmit={handleRunTestSimulation} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5 space-y-1">
            <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
              Member ID or Email:
            </label>
            <input
              type="text"
              value={testIdentifier}
              onChange={(e) => setTestIdentifier(e.target.value)}
              placeholder="e.g. OWN-000, MGR-701, or custom ID"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
            />
          </div>

          <div className="md:col-span-4 space-y-1">
            <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
              Password or 4-digit PIN:
            </label>
            <div className="relative">
              <input
                type={showTestSecret ? 'text' : 'password'}
                value={testSecret}
                onChange={(e) => setTestSecret(e.target.value)}
                placeholder="e.g. Owner@2026 or 1234"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowTestSecret(!showTestSecret)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showTestSecret ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-dm font-bold transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-95 shadow-sm"
            >
              <Key className="w-3.5 h-3.5 text-amber-400" />
              <span>Simulate Login</span>
            </button>
          </div>
        </form>

        {testResult && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-3.5 rounded-xl border text-xs font-dm flex items-center justify-between gap-3 ${
              testResult.success
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            <div className="flex items-center gap-2">
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{testResult.message}</span>
            </div>

            {testResult.success && testResult.cred && (
              <button
                type="button"
                onClick={() => handleInstantLogin(testResult.cred!)}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] shrink-0 transition-all cursor-pointer"
              >
                Launch Panel →
              </button>
            )}
          </motion.div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, Member ID, email, role..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Status Filter */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(['all', 'active', 'deactivated'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded-lg text-xs font-dm font-bold capitalize transition-all cursor-pointer ${
                  statusFilter === s
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {/* Role Filter Dropdown */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-dm font-bold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value="all">All Roles</option>
            <option value="super-admin">Super Admin</option>
            <option value="owner">Restaurant Owner</option>
            <option value="manager">Floor Manager</option>
            <option value="kitchen">Kitchen Chef</option>
            <option value="cashier">Billing Cashier</option>
            <option value="dispatch">Dispatch Captain</option>
            <option value="waiter">Waiter / Attendant</option>
            <option value="user">Diner / Guest</option>
          </select>

          <button
            type="button"
            onClick={refreshList}
            className="p-2 text-slate-500 hover:text-slate-900 bg-slate-100 rounded-xl cursor-pointer transition-all"
            title="Refresh List"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Credentials Table / Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCredentials.map((cred) => {
          const isActive = cred.status === 'active';

          return (
            <div
              key={cred.id}
              className={`p-5 rounded-2xl border transition-all relative flex flex-col justify-between ${
                isActive
                  ? 'bg-white border-slate-200 shadow-xs hover:border-amber-400'
                  : 'bg-slate-100/80 border-slate-300 opacity-80'
              }`}
            >
              {/* Top Row: Title, Badges, Deactivate Toggle */}
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}>
                        {isActive ? '● ACTIVE' : '○ DEACTIVATED'}
                      </span>

                      {cred.isCustom && (
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-mono bg-purple-100 text-purple-700 font-bold border border-purple-200">
                          CUSTOM
                        </span>
                      )}

                      <span className="px-2 py-0.5 rounded-md text-[10px] font-dm font-bold bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                        {cred.role}
                      </span>
                    </div>

                    <h4 className="font-dm font-bold text-sm text-slate-900 line-clamp-1">
                      {cred.title}
                    </h4>
                  </div>

                  {/* Activate / Deactivate Toggle Button */}
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(cred)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-dm font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                      isActive
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                    title={isActive ? 'Click to DEACTIVATE this credential' : 'Click to ACTIVATE this credential'}
                  >
                    <Power className="w-3 h-3" />
                    <span>{isActive ? 'Deactivate' : 'Activate'}</span>
                  </button>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 line-clamp-2 font-dm">
                  {cred.description}
                </p>

                {/* Credential Data Box */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 font-mono text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] uppercase">Member ID:</span>
                    <button
                      type="button"
                      onClick={() => handleCopyDetails(cred.memberId, `mid-${cred.id}`, 'Member ID')}
                      className="font-bold text-slate-900 hover:text-amber-600 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{cred.memberId}</span>
                      {copiedId === `mid-${cred.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] uppercase">Email:</span>
                    <button
                      type="button"
                      onClick={() => handleCopyDetails(cred.email, `eml-${cred.id}`, 'Email')}
                      className="text-slate-800 hover:text-amber-600 flex items-center gap-1 truncate max-w-[190px] cursor-pointer"
                      title={cred.email}
                    >
                      <span className="truncate">{cred.email}</span>
                      {copiedId === `eml-${cred.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 text-[10px] uppercase">Password / PIN:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyDetails(cred.password, `pwd-${cred.id}`, 'Password')}
                        className="font-bold text-slate-900 hover:text-amber-600 flex items-center gap-1 cursor-pointer"
                        title="Copy Password"
                      >
                        <span>{cred.password}</span>
                        {copiedId === `pwd-${cred.id}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-slate-400" />}
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={() => handleCopyDetails(cred.pin, `pin-${cred.id}`, 'PIN')}
                        className="text-amber-700 font-bold hover:text-amber-800 flex items-center gap-0.5 cursor-pointer"
                        title="Copy 4-digit PIN"
                      >
                        <span>PIN: {cred.pin}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-slate-200/80">
                    <span className="text-slate-400 text-[10px] uppercase">Target Panel:</span>
                    <span className="text-indigo-600 font-bold text-[11px]">{cred.targetUrl}</span>
                  </div>
                </div>
              </div>

              {/* Bottom Action Strip */}
              <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {cred.isCustom && (
                  <button
                    type="button"
                    onClick={() => handleDelete(cred)}
                    className="p-2 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                    title="Delete custom credential"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    disabled={!isActive || loggingInId === cred.id}
                    onClick={() => handleInstantLogin(cred)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-xs ${
                      isActive
                        ? 'bg-slate-900 hover:bg-slate-800 text-white'
                        : 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Key className="w-3.5 h-3.5 text-amber-400" />
                    <span>{loggingInId === cred.id ? 'Signing In...' : '⚡ Test Login Now'}</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCredentials.length === 0 && (
        <div className="p-12 text-center bg-white border border-slate-200 rounded-3xl space-y-3">
          <Key className="w-8 h-8 text-slate-300 mx-auto" />
          <h4 className="font-dm font-bold text-slate-700 text-sm">No credentials matching your filter</h4>
          <p className="text-xs text-slate-500">Try adjusting your search terms or status filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('all');
              setRoleFilter('all');
            }}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-dm font-bold text-slate-800"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* MODAL: Create New Test Credential */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-dm font-bold text-lg text-slate-900">
                    Make New Test Credential
                  </h3>
                  <p className="text-xs text-slate-500">
                    Create credentials for testing without or with Gmail.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 bg-rose-50 border border-rose-300 text-rose-800 text-xs rounded-xl font-dm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCredential} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Title */}
                <div className="space-y-1">
                  <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                    Credential Title:
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. QA Manager Tablet Test"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>

                {/* Tester Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                    Tester Name:
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Maya Tester"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Role & Auth Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                    Assigned Role / Permission:
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => {
                      const r = e.target.value as CredentialRole;
                      setNewRole(r);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white cursor-pointer font-bold"
                  >
                    <option value="owner">Restaurant Owner (/owner)</option>
                    <option value="manager">Floor Manager (/manager)</option>
                    <option value="kitchen">Kitchen Chef (/kitchen)</option>
                    <option value="cashier">Billing Cashier (/cashier)</option>
                    <option value="dispatch">Dispatch Captain (/dispatch)</option>
                    <option value="waiter">Service Attendant (/menu)</option>
                    <option value="super-admin">Platform Super Admin (/super-admin)</option>
                    <option value="user">Diner / Guest (/welcome)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                    Testing Mode:
                  </label>
                  <select
                    value={newAuthType}
                    onChange={(e) => setNewAuthType(e.target.value as CredentialAuthType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white cursor-pointer font-bold"
                  >
                    <option value="without_gmail">Without Gmail (Member ID + PIN/Pass)</option>
                    <option value="with_gmail">With Gmail ID</option>
                    <option value="both">Both (Flexible Login)</option>
                  </select>
                </div>
              </div>

              {/* Target Restaurant Tenant */}
              <div className="space-y-1">
                <label className="text-[11px] font-dm font-dm font-bold text-slate-700 uppercase tracking-wider block">
                  Assign to Restaurant Tenant:
                </label>
                <select
                  value={newTenantId}
                  onChange={(e) => setNewTenantId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white cursor-pointer font-bold"
                >
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.slug})
                    </option>
                  ))}
                </select>
              </div>

              {/* Member ID with Auto-generate */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                    Custom Member ID:
                  </label>
                  <button
                    type="button"
                    onClick={handleAutoGenerateMemberId}
                    className="text-[11px] font-dm text-amber-600 hover:text-amber-700 font-bold cursor-pointer"
                  >
                    ⚡ Auto-Generate
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newMemberId}
                  onChange={(e) => setNewMemberId(e.target.value.toUpperCase())}
                  placeholder="e.g. MGR-TEST-101"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500 uppercase"
                />
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                  Email Address:
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder={newAuthType === 'without_gmail' ? 'test.qa@platform.local' : 'qa.tester@gmail.com'}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-amber-500"
                />
              </div>

              {/* Password & PIN with Auto-generate */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                      Password:
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoGeneratePassword}
                      className="text-[11px] font-dm text-amber-600 hover:text-amber-700 font-bold cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Test@2026"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                      4-Digit Staff PIN:
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoGeneratePin}
                      className="text-[11px] font-dm text-amber-600 hover:text-amber-700 font-bold cursor-pointer"
                    >
                      Generate
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="1234"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs text-slate-900 focus:outline-none focus:bg-white"
                  />
                </div>
              </div>

              {/* Note / Purpose */}
              <div className="space-y-1">
                <label className="text-[11px] font-dm font-bold text-slate-700 uppercase tracking-wider block">
                  Testing Description / Note:
                </label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="e.g. For verifying kitchen order tickets on second test tablet"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-dm text-slate-900 focus:outline-none focus:bg-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-dm font-bold text-xs rounded-xl cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-dm font-bold text-xs rounded-xl shadow-md cursor-pointer flex items-center gap-2"
                >
                  <Plus className="w-4 h-4 text-amber-400" />
                  <span>Create & Activate Credential</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};
