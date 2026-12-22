import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  ShieldCheck, 
  Key, 
  Mail, 
  Trash2, 
  Check, 
  Copy, 
  ExternalLink, 
  RefreshCw, 
  AlertCircle, 
  UserX, 
  UserCheck, 
  Lock,
  Search,
  Sparkles
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { useToast } from '../../context/ToastContext';
import { resolveTenantRouteUrl } from '../../utils/domainUtils';
import { 
  StaffMember, 
  StaffPanelRole, 
  getStaffRoster, 
  addStaffMember, 
  updateStaffMember, 
  deleteStaffMember 
} from '../../services/staffRosterService';
import { EmployeeShiftTrackerWidget } from '../manager/EmployeeShiftTrackerWidget';

export const StaffRosterManagerTab: React.FC = () => {
  const { activeTenant } = useMenu();
  const { confirm } = useConfirmDialog();
  const { warning: toastWarning } = useToast();
  const tenantId = activeTenant?.id || 'default';

  const [roster, setRoster] = useState<StaffMember[]>(() => getStaffRoster(tenantId));
  const [copiedUrlKey, setCopiedUrlKey] = useState<string | null>(null);
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Form State for Adding New Staff
  const [newName, setNewName] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<StaffPanelRole>('manager');
  const [newPin, setNewPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const refreshRoster = () => {
    setRoster(getStaffRoster(tenantId));
  };

  const handleCopyUrl = (panelUrl: string, key: string) => {
    const fullUrl = resolveTenantRouteUrl(panelUrl, activeTenant, {
      tenant: activeTenant?.slug || activeTenant?.id
    });
    navigator.clipboard.writeText(fullUrl);
    setCopiedUrlKey(key);
    setTimeout(() => setCopiedUrlKey(null), 2000);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const res = addStaffMember(tenantId, {
      name: newName,
      memberId: newMemberId,
      email: newEmail,
      role: newRole,
      pin: newPin,
      password: newPassword
    });

    if (res.success) {
      setFormSuccess(`Staff member "${newName}" added successfully! Authorized Gmail: ${newEmail.toLowerCase()}`);
      refreshRoster();
      setNewName('');
      setNewMemberId('');
      setNewEmail('');
      setNewPin('');
      setNewPassword('');
      setIsAddingMember(false);
    } else {
      setFormError(res.error || 'Failed to add staff member.');
    }
  };

  const handleToggleStatus = (member: StaffMember) => {
    const nextStatus = member.status === 'active' ? 'suspended' : 'active';
    updateStaffMember(tenantId, member.memberId, { status: nextStatus });
    refreshRoster();
  };

  const handleDelete = async (member: StaffMember) => {
    if (member.role === 'owner' && roster.filter(m => m.role === 'owner').length <= 1) {
      toastWarning('Cannot delete the primary owner account.', 'Protected Account');
      return;
    }
    const ok = await confirm({
      title: 'Remove Staff Member',
      message: `Are you sure you want to remove ${member.name} (${member.memberId}) from the staff roster?`,
      confirmLabel: 'Remove Staff',
      tone: 'danger',
    });
    if (ok) {
      deleteStaffMember(tenantId, member.memberId);
      refreshRoster();
    }
  };

  const filteredRoster = roster.filter(m => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.name.toLowerCase().includes(q) ||
      m.memberId.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q)
    );
  });

  const roleMeta: Record<StaffPanelRole, { title: string; badge: string; url: string; desc: string }> = {
    manager: {
      title: 'Operations Manager',
      badge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      url: '/manager',
      desc: 'Menu catalog, 86 availability toggles, table QR generator, and sales overview'
    },
    kitchen: {
      title: 'Head Chef / KDS',
      badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      url: '/kitchen',
      desc: 'Kitchen display tickets, item prep timers, and audio bell chime'
    },
    dispatch: {
      title: 'Floor Captain / Dispatch',
      badge: 'bg-amber-100 text-amber-800 border-amber-200',
      url: '/dispatch',
      desc: 'Table seating status, takeaway order pickup calls, and waiter station'
    },
    cashier: {
      title: 'Cashier & Billing',
      badge: 'bg-cyan-100 text-cyan-800 border-cyan-200',
      url: '/cashier',
      desc: 'Bill settlement, cash/card ledger, invoice printing, and receipts'
    },
    owner: {
      title: 'Restaurant Owner',
      badge: 'bg-saffron-light text-saffron-dark border-saffron/30',
      url: '/owner',
      desc: 'Full administrative authority, branding, financials, and staff management'
    },
    'super-admin': {
      title: 'Platform Super Admin',
      badge: 'bg-amber-100 text-amber-900 border-amber-300',
      url: '/super-admin',
      desc: 'Platform-wide multi-tenant governance, tier quotas, and system health'
    },
    waiter: {
      title: 'Table Service / Waiter',
      badge: 'bg-teal-100 text-teal-800 border-teal-200',
      url: '/dispatch',
      desc: 'Table service call response, diner requests, and water refills'
    }
  };

  return (
    <div id="staff-roster-manager-tab" className="space-y-6">
      
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-gold/30 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-forest-light text-forest-dark text-xs font-dm font-bold border border-forest/20">
            <ShieldCheck className="w-3.5 h-3.5 text-forest" />
            <span>Google Gmail Whitelist & Multi-Panel Security</span>
          </div>
          <h3 className="font-yatra text-2xl text-charcoal">
            Staff Roster & Dedicated Slash Panel Access
          </h3>
          <p className="text-xs font-dm text-charcoal/70 max-w-2xl leading-relaxed">
            Separate operational panels for each department. Authorize your staff member's Google Gmail ID and assign their Member ID and PIN. Staff members access only their assigned slash URL (e.g. <code className="bg-parchment px-1.5 py-0.5 rounded font-mono text-forest">/manager</code>, <code className="bg-parchment px-1.5 py-0.5 rounded font-mono text-forest">/kitchen</code>).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddingMember(true)}
          className="px-5 py-2.5 rounded-2xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Live Employee Shift Check-In & Duration Tracker */}
      <EmployeeShiftTrackerWidget />

      {/* Direct Panel Slash Links Bar */}
      <div className="bg-parchment/60 p-5 rounded-3xl border border-gold/20 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-dm font-bold text-forest-dark uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-saffron" />
            <span>Direct Slash URLs for Restaurant Staff</span>
          </span>
          <span className="text-[11px] font-dm text-muted">
            Share these dedicated URLs with your staff
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(['manager', 'kitchen', 'dispatch', 'cashier'] as StaffPanelRole[]).map((role) => {
            const meta = roleMeta[role];
            return (
              <div 
                key={role}
                className="p-3 bg-white rounded-2xl border border-gold/30 shadow-2xs space-y-2 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-charcoal">{meta.title}</span>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${meta.badge}`}>
                      {meta.url}
                    </span>
                  </div>
                  <p className="text-[11px] font-dm text-muted leading-tight">
                    {meta.desc}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(meta.url, role)}
                    className="flex-1 py-1.5 px-2 bg-parchment hover:bg-gold/15 text-charcoal text-[11px] font-dm font-semibold rounded-xl border border-gold/30 transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {copiedUrlKey === role ? (
                      <>
                        <Check className="w-3 h-3 text-forest" />
                        <span className="text-forest">Copied Link</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-muted" />
                        <span>Copy URL</span>
                      </>
                    )}
                  </button>

                  <a
                    href={meta.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 bg-parchment hover:bg-gold/15 text-charcoal rounded-xl border border-gold/30 transition-all flex items-center justify-center cursor-pointer"
                    title={`Open ${meta.title} in new tab`}
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-muted hover:text-forest" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Stats Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, member ID, or Gmail..."
            className="w-full pl-9 pr-4 py-2 bg-white rounded-xl border border-gold/30 text-xs font-dm text-charcoal focus:ring-2 focus:ring-forest/20 focus:outline-hidden"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-dm text-muted">
          <span>Active Staff Members: <strong>{roster.filter(m => m.status === 'active').length}</strong></span>
          <span>•</span>
          <span>Total: <strong>{roster.length}</strong></span>
        </div>
      </div>

      {/* Staff Roster Table */}
      <div className="bg-white rounded-3xl border border-gold/30 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-dm">
            <thead className="bg-parchment/60 border-b border-gold/20 text-muted uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4 font-bold">Staff Member</th>
                <th className="py-3 px-4 font-bold">Member ID</th>
                <th className="py-3 px-4 font-bold">Authorized Google Gmail</th>
                <th className="py-3 px-4 font-bold">Panel & Role</th>
                <th className="py-3 px-4 font-bold">Staff PIN</th>
                <th className="py-3 px-4 font-bold">Status</th>
                <th className="py-3 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/10">
              {filteredRoster.map((member) => {
                const meta = roleMeta[member.role] || roleMeta.manager;
                return (
                  <tr key={member.id} className="hover:bg-parchment/20 transition-colors">
                    {/* Name */}
                    <td className="py-3 px-4">
                      <div className="font-bold text-charcoal text-xs">
                        {member.name}
                      </div>
                      <div className="text-[10px] text-muted">
                        Added: {new Date(member.createdAt).toLocaleDateString()}
                      </div>
                    </td>

                    {/* Member ID */}
                    <td className="py-3 px-4">
                      <span className="font-mono bg-parchment text-forest-dark font-bold px-2 py-0.5 rounded-md border border-gold/30 text-xs">
                        {member.memberId}
                      </span>
                    </td>

                    {/* Authorized Gmail */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5 text-xs text-charcoal">
                        <Mail className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span className="font-mono text-[11px]">{member.email}</span>
                      </div>
                      <span className="text-[9px] text-emerald-700 font-semibold">
                        ✓ Google Auth Whitelisted
                      </span>
                    </td>

                    {/* Role & Direct Link */}
                    <td className="py-3 px-4">
                      <div className="space-y-1">
                        <span className={`inline-block text-[10px] font-mono px-2 py-0.5 rounded-full border ${meta.badge}`}>
                          {meta.title}
                        </span>
                        <div>
                          <a
                            href={meta.url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] text-forest hover:underline flex items-center gap-1"
                          >
                            <span>{meta.url}</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      </div>
                    </td>

                    {/* Staff PIN */}
                    <td className="py-3 px-4">
                      <span className="font-mono bg-stone-100 text-stone-700 font-bold px-2 py-0.5 rounded text-xs">
                        {member.pin}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      {member.status === 'active' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                          Suspended
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(member)}
                          className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                            member.status === 'active'
                              ? 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          }`}
                          title={member.status === 'active' ? 'Suspend access' : 'Activate access'}
                        >
                          {member.status === 'active' ? (
                            <UserX className="w-3.5 h-3.5" />
                          ) : (
                            <UserCheck className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(member)}
                          className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                          title="Delete staff member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Staff Member Modal */}
      {isAddingMember && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-gold/40 shadow-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-gold/20">
              <div className="space-y-0.5">
                <h4 className="font-yatra text-xl text-charcoal">Add Staff Member</h4>
                <p className="text-xs font-dm text-muted">
                  Assign Member ID and whitelist Google Gmail ID for direct slash access
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingMember(false)}
                className="p-1 rounded-lg text-muted hover:text-charcoal cursor-pointer"
              >
                ✕
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-dm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-dm font-bold text-charcoal">
                  Staff Member Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Ramesh Sharma"
                  className="w-full px-3 py-2 rounded-xl border border-gold/40 text-xs font-dm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-dm font-bold text-charcoal">
                    Role & Panel
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) => {
                      const r = e.target.value as StaffPanelRole;
                      setNewRole(r);
                      if (!newMemberId || newMemberId.startsWith('MGR') || newMemberId.startsWith('KTC') || newMemberId.startsWith('CAP') || newMemberId.startsWith('CSH')) {
                        const prefixes: Record<StaffPanelRole, string> = {
                          manager: 'MGR',
                          kitchen: 'KTC',
                          dispatch: 'CAP',
                          cashier: 'CSH',
                          owner: 'OWN',
                          'super-admin': 'ADM',
                          waiter: 'SRV'
                        };
                        setNewMemberId(`${prefixes[r]}-${Math.floor(100 + Math.random() * 900)}`);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-gold/40 text-xs font-dm bg-white"
                  >
                    <option value="manager">Manager (/manager)</option>
                    <option value="kitchen">Kitchen KDS (/kitchen)</option>
                    <option value="dispatch">Dispatch (/dispatch)</option>
                    <option value="cashier">Cashier (/cashier)</option>
                    <option value="waiter">Table Waiter (/dispatch)</option>
                    <option value="owner">Owner (/owner)</option>
                    <option value="super-admin">Super Admin (/super-admin)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-dm font-bold text-charcoal">
                    Custom Member ID
                  </label>
                  <input
                    type="text"
                    value={newMemberId}
                    onChange={(e) => setNewMemberId(e.target.value.toUpperCase())}
                    placeholder="e.g. MGR-702"
                    className="w-full px-3 py-2 rounded-xl border border-gold/40 text-xs font-mono uppercase"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-dm font-bold text-charcoal flex items-center justify-between">
                  <span>Authorized Google Gmail ID</span>
                  <span className="text-[10px] text-saffron">Required for Google Auth</span>
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="ramesh.manager@gmail.com"
                  className="w-full px-3 py-2 rounded-xl border border-gold/40 text-xs font-dm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-dm font-bold text-charcoal">
                    4-Digit Staff PIN
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Set 4-digit PIN"
                    className="w-full px-3 py-2 rounded-xl border border-gold/40 text-xs font-mono text-center"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-dm font-bold text-charcoal">
                    Initial Password
                  </label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Staff@2026"
                    className="w-full px-3 py-2 rounded-xl border border-gold/40 text-xs font-dm"
                    required
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingMember(false)}
                  className="flex-1 py-2 px-3 rounded-xl border border-gold/30 text-xs font-dm font-semibold text-charcoal cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="flex-1 py-2 px-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold shadow-md cursor-pointer"
                >
                  Save & Authorize
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
