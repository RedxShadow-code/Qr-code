import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  X, 
  Lock, 
  Key, 
  Users, 
  Utensils, 
  QrCode, 
  ClipboardList, 
  ChefHat, 
  Building2, 
  LayoutGrid, 
  Package, 
  BarChart2, 
  Sparkles,
  Info,
  Mail
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import { useConfirmDialog } from '../../context/ConfirmDialogContext';
import { 
  ADMIN_AVAILABLE_FEATURES, 
  AdminFeatureKey, 
  CustomRolePanel, 
  DEFAULT_RESTAURANT_ROLES 
} from '../../types/adminRoles';

interface RolePermissionsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetTenantId?: string; // If specified, manage roles for that tenant; otherwise active tenant
}

export const RolePermissionsManagerModal: React.FC<RolePermissionsManagerModalProps> = ({
  isOpen,
  onClose,
  targetTenantId
}) => {
  const { 
    activeTenant, 
    tenants, 
    addCustomRoleToTenant, 
    updateTenantCustomRole, 
    deleteTenantCustomRole,
    activeStaffRoleId,
    setActiveStaffRoleId
  } = useMenu();
  const { confirm } = useConfirmDialog();

  const tenant = targetTenantId ? (tenants.find(t => t.id === targetTenantId) || activeTenant) : activeTenant;
  const roles = tenant.customRoles && tenant.customRoles.length > 0 
    ? tenant.customRoles 
    : DEFAULT_RESTAURANT_ROLES;

  // New Role Form State
  const [isCreating, setIsCreating] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [rolePasscode, setRolePasscode] = useState('');
  const [roleEmail, setRoleEmail] = useState('');
  const [selectedFeatures, setSelectedFeatures] = useState<AdminFeatureKey[]>([
    'menu-catalog',
    'qr-codes'
  ]);
  const [roleColor, setRoleColor] = useState('bg-saffron text-white');

  const startCreate = () => {
    setIsCreating(true);
    setEditingRoleId(null);
    setRoleName('');
    setRoleDescription('');
    setRolePasscode('1234');
    setRoleEmail('');
    setSelectedFeatures(['menu-catalog', 'qr-codes']);
    setRoleColor('bg-purple-700 text-white');
  };

  const startEdit = (role: CustomRolePanel) => {
    setEditingRoleId(role.id);
    setIsCreating(true);
    setRoleName(role.name);
    setRoleDescription(role.description);
    setRolePasscode(role.passcode || '1234');
    setRoleEmail(role.assignedEmail || (role.id === 'role-owner' ? (tenant.ownerEmail || 'owner@restaurant.com') : ''));
    setSelectedFeatures(role.allowedFeatures);
    setRoleColor(role.badgeColor || 'bg-saffron text-white');
  };

  const toggleFeature = (key: AdminFeatureKey) => {
    setSelectedFeatures(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleSaveRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;

    if (selectedFeatures.length === 0) {
      // Fallback to default catalog features if none selected
      setSelectedFeatures(['menu-catalog', 'qr-codes']);
    }

    if (editingRoleId) {
      updateTenantCustomRole(tenant.id, editingRoleId, {
        name: roleName.trim(),
        description: roleDescription.trim() || 'Custom staff role with assigned permissions',
        passcode: rolePasscode.trim() || '1234',
        assignedEmail: roleEmail.trim() || undefined,
        allowedFeatures: selectedFeatures.length > 0 ? selectedFeatures : ['menu-catalog', 'qr-codes'],
        badgeColor: roleColor
      });
      const roleType = editingRoleId.includes('kitchen') ? 'kitchen' : 'owner';
      try {
        localStorage.setItem(`custom_pin_${tenant.id}_${roleType}`, rolePasscode.trim() || '1234');
      } catch {
        // ignore
      }
    } else {
      addCustomRoleToTenant(tenant.id, {
        name: roleName.trim(),
        description: roleDescription.trim() || 'Custom staff role with assigned permissions',
        roleType: 'custom',
        isDefault: false,
        passcode: rolePasscode.trim() || '1234',
        assignedEmail: roleEmail.trim() || undefined,
        allowedFeatures: selectedFeatures.length > 0 ? selectedFeatures : ['menu-catalog', 'qr-codes'],
        badgeColor: roleColor
      });
    }

    setIsCreating(false);
    setEditingRoleId(null);
  };

  const getFeatureIcon = (iconName: string) => {
    switch (iconName) {
      case 'Utensils': return <Utensils className="w-4 h-4 text-saffron" />;
      case 'QrCode': return <QrCode className="w-4 h-4 text-emerald-600" />;
      case 'ClipboardList': return <ClipboardList className="w-4 h-4 text-sky-600" />;
      case 'ChefHat': return <ChefHat className="w-4 h-4 text-emerald-600" />;
      case 'Building2': return <Building2 className="w-4 h-4 text-purple-600" />;
      case 'LayoutGrid': return <LayoutGrid className="w-4 h-4 text-amber-600" />;
      case 'Package': return <Package className="w-4 h-4 text-indigo-600" />;
      case 'BarChart2': return <BarChart2 className="w-4 h-4 text-rose-600" />;
      default: return <ShieldCheck className="w-4 h-4 text-saffron" />;
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="bg-white rounded-3xl border border-gold/40 shadow-2xl max-w-3xl w-full p-6 sm:p-8 space-y-6 max-h-[90vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gold/20 pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-forest/10 border border-forest/20 text-forest-dark rounded-full text-[11px] font-dm font-bold">
                  <Users className="w-3 h-3 text-forest" />
                  <span>{tenant.name} • Access Governance</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-saffron/10 border border-saffron/30 text-saffron-dark rounded-full text-[11px] font-dm font-bold">
                  <Mail className="w-3 h-3 text-saffron" />
                  <span>Owner Email: {tenant.ownerEmail || 'officialgungungupta13@gmail.com'}</span>
                </div>
              </div>
              <h3 className="font-yatra text-2xl text-forest-dark flex items-center gap-2 pt-1">
                <ShieldCheck className="w-6 h-6 text-saffron" />
                <span>Role Panels & Permission Allotment</span>
              </h3>
              <p className="text-xs font-dm text-charcoal/70">
                Manage access roles, verified emails, and exact feature permissions for {tenant.name}.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-charcoal/40 hover:text-charcoal hover:bg-parchment-light transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Explainer Banner */}
          <div className="p-4 bg-parchment-light/80 border border-gold/30 rounded-2xl flex items-start gap-3 text-xs font-dm text-charcoal/80">
            <Info className="w-4 h-4 text-saffron shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-forest-dark">Restaurant Access & Identity:</p>
                <span className="text-[11px] font-mono text-charcoal/60 bg-white px-2 py-0.5 rounded border border-gold/30">
                  Tenant ID: {tenant.id}
                </span>
              </div>
              <p>
                Staff members log in with their assigned role and email. Features not allotted to their role will be completely hidden from their view. You can also assign a 4-digit PIN for instant terminal switching.
              </p>
            </div>
          </div>

          {/* Roles List */}
          {!isCreating && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                  Configured Panels & Staff Emails ({roles.length})
                </h4>
                <button
                  type="button"
                  onClick={startCreate}
                  className="px-3.5 py-2 bg-saffron hover:bg-saffron-dark text-white rounded-xl text-xs font-dm font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Create Custom Staff Panel</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                {roles.map(role => {
                  const isActiveInSession = activeStaffRoleId === role.id;
                  const displayEmail = role.assignedEmail || (role.id === 'role-owner' ? (tenant.ownerEmail || 'officialgungungupta13@gmail.com') : (role.id === 'role-kitchen' ? `kitchen@${tenant.slug || 'restaurant'}.com` : `staff-${role.name.toLowerCase().replace(/[^a-z0-9]/g, '')}@${tenant.slug || 'restaurant'}.com`));

                  return (
                    <div 
                      key={role.id}
                      className={`p-4.5 rounded-2xl border transition-all ${
                        isActiveInSession 
                          ? 'bg-saffron/5 border-saffron shadow-sm ring-1 ring-saffron/30'
                          : 'bg-white border-gold/30 hover:border-gold shadow-2xs'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-yatra text-base text-forest-dark">{role.name}</span>
                            {role.isDefault && (
                              <span className="px-2 py-0.5 bg-gold/20 text-charcoal/80 rounded-md text-[10px] font-dm font-bold">
                                PRIMARY DEFAULT
                              </span>
                            )}
                            {isActiveInSession && (
                              <span className="px-2 py-0.5 bg-saffron text-white rounded-md text-[10px] font-dm font-bold">
                                CURRENTLY ACTIVE
                              </span>
                            )}
                          </div>

                          {/* Email Display Pill */}
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-parchment-light border border-gold/30 text-xs font-dm text-charcoal/90">
                            <Mail className="w-3.5 h-3.5 text-saffron shrink-0" />
                            <span>Staff Email: <strong className="font-mono text-forest-dark">{displayEmail}</strong></span>
                            {role.passcode && (
                              <span className="ml-2 pl-2 border-l border-gold/30 text-[11px] text-charcoal/60 font-mono">
                                PIN: ****
                              </span>
                            )}
                          </div>

                          <p className="text-xs font-dm text-charcoal/70 max-w-xl">{role.description}</p>
                          
                          {/* Feature Badges list */}
                          <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                            <span className="text-[10px] font-dm font-bold text-charcoal/50 mr-1">Allotted Features:</span>
                            {role.allowedFeatures.map(fKey => {
                              const meta = ADMIN_AVAILABLE_FEATURES.find(f => f.key === fKey);
                              return (
                                <span 
                                  key={fKey}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-parchment-light border border-gold/30 text-[10px] font-dm text-charcoal font-medium"
                                >
                                  {meta ? getFeatureIcon(meta.iconName) : <Check className="w-2.5 h-2.5 text-emerald-600" />}
                                  <span>{meta?.label || fKey}</span>
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveStaffRoleId(role.id);
                              onClose();
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all cursor-pointer ${
                              isActiveInSession
                                ? 'bg-saffron text-white'
                                : 'bg-forest hover:bg-forest-dark text-white shadow-2xs'
                            }`}
                          >
                            {isActiveInSession ? 'Active Panel' : 'Switch To Panel'}
                          </button>

                          <button
                            type="button"
                            onClick={() => startEdit(role)}
                            className="p-2 rounded-xl bg-parchment-light border border-gold/30 text-charcoal/70 hover:text-charcoal hover:bg-gold/10 transition-colors cursor-pointer"
                            title="Edit Permissions & Email"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {!role.isDefault && (
                            <button
                              type="button"
                              onClick={async () => {
                                const confirmed = await confirm({
                                  title: `Delete "${role.name}"?`,
                                  message: `Delete the custom panel "${role.name}"?`,
                                  confirmLabel: 'Delete Panel',
                                  tone: 'danger'
                                });
                                if (confirmed) {
                                  deleteTenantCustomRole(tenant.id, role.id);
                                }
                              }}
                              className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                              title="Delete Role"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Create / Edit Role Form */}
          {isCreating && (
            <form onSubmit={handleSaveRole} className="space-y-5 bg-parchment-light/60 p-5 rounded-2xl border border-gold/30">
              <div className="flex items-center justify-between border-b border-gold/20 pb-3">
                <h4 className="font-yatra text-lg text-forest-dark flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-saffron" />
                  <span>{editingRoleId ? 'Edit Staff Role, Email & Permissions' : 'Create New Staff Role Panel'}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingRoleId(null);
                  }}
                  className="text-xs font-dm text-charcoal/60 hover:text-charcoal cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    Panel / Role Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Menu & Pricing Specialist, Floor Captain, Bar Lead"
                    value={roleName}
                    onChange={e => setRoleName(e.target.value)}
                    className="w-full p-2.5 bg-white border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-saffron"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    Assigned Staff Email / Account ID *
                  </label>
                  <div className="relative">
                    <Mail className="w-3.5 h-3.5 text-gold absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="e.g. manager@sriharivansh.com"
                      value={roleEmail}
                      onChange={e => setRoleEmail(e.target.value)}
                      className="w-full pl-8.5 pr-3 py-2.5 bg-white border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-saffron"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    Description / Responsibility
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Authorized to update daily specials, edit item prices, and toggle 86 item availability."
                    value={roleDescription}
                    onChange={e => setRoleDescription(e.target.value)}
                    className="w-full p-2.5 bg-white border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-hidden focus:border-saffron"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-dm font-bold text-charcoal">
                    Quick Access PIN / Passcode (4-Digits)
                  </label>
                  <div className="relative">
                    <Key className="w-3.5 h-3.5 text-gold absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="e.g. 5678"
                      value={rolePasscode}
                      onChange={e => setRolePasscode(e.target.value)}
                      className="w-full pl-8.5 pr-3 py-2.5 bg-white border border-gold/30 rounded-xl text-xs font-mono text-charcoal focus:outline-hidden focus:border-saffron"
                    />
                  </div>
                </div>
              </div>

              {/* Feature Allotment Checkboxes */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                    Allot Accessible Features & Tabs ({selectedFeatures.length}/{ADMIN_AVAILABLE_FEATURES.length} Selected)
                  </label>
                  <div className="flex items-center gap-2 text-xs font-dm">
                    <button
                      type="button"
                      onClick={() => setSelectedFeatures(ADMIN_AVAILABLE_FEATURES.map(f => f.key))}
                      className="text-saffron hover:underline font-bold"
                    >
                      Select All
                    </button>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFeatures([])}
                      className="text-charcoal/50 hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ADMIN_AVAILABLE_FEATURES.map(f => {
                    const isChecked = selectedFeatures.includes(f.key);

                    return (
                      <label
                        key={f.key}
                        onClick={() => toggleFeature(f.key)}
                        className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                          isChecked 
                            ? 'bg-white border-saffron shadow-xs ring-1 ring-saffron/20'
                            : 'bg-white/60 border-gold/25 hover:bg-white hover:border-gold/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // Handled by container
                          className="mt-1 h-4 w-4 rounded-sm border-gold/40 text-saffron focus:ring-saffron"
                        />
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5 font-dm font-bold text-xs text-charcoal">
                            {getFeatureIcon(f.iconName)}
                            <span>{f.label}</span>
                          </div>
                          <p className="text-[11px] font-dm text-charcoal/60 leading-snug">
                            {f.description}
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gold/20">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreating(false);
                    setEditingRoleId(null);
                  }}
                  className="px-4 py-2 bg-white border border-gold/30 rounded-xl text-xs font-dm text-charcoal hover:bg-parchment-light transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingRoleId ? 'Save Changes' : 'Create & Allot Panel'}</span>
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
