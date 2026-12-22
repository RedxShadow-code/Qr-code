import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  Users,
  Shield,
  ShoppingBag,
  CalendarDays,
  Armchair,
  UserCog,
  Utensils,
  Newspaper,
  Settings,
  Terminal,
  RefreshCw,
  Search,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import {
  superAdminDatabaseService,
  AdminUserRecord,
  AdminAccountRecord,
  AdminOrderRecord,
  AdminReservationRecord,
  AdminTableOccupancyRecord,
  AdminStaffMemberRecord,
  AdminTenantMenuPayload,
  AdminContentItemRecord,
  PlatformSitemapConfig
} from '../../services/superAdminDatabaseService';
import { NEUTRAL_TENANT_SLUG } from '../../utils/tenantDisplay';

function getErrorMessage(err: unknown, fallback = 'Operation failed'): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

type CollectionKey =
  | 'users'
  | 'admins'
  | 'orders'
  | 'reservations'
  | 'table_occupancy'
  | 'staff'
  | 'menu'
  | 'content_items'
  | 'platform_settings'
  | 'api_probes';

const COLLECTION_NAV: Array<{
  key: CollectionKey;
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  tenantScoped?: boolean;
}> = [
  { key: 'users', label: 'Users Directory', path: '/users', icon: Users },
  { key: 'admins', label: 'Super Admins', path: '/admins', icon: Shield },
  { key: 'orders', label: 'Cross-Tenant Orders', path: '/orders', icon: ShoppingBag, tenantScoped: true },
  { key: 'reservations', label: 'Table Bookings', path: '/reservations', icon: CalendarDays, tenantScoped: true },
  { key: 'table_occupancy', label: 'Live Table Occupancy', path: '/tenants/{id}/table_occupancy', icon: Armchair, tenantScoped: true },
  { key: 'staff', label: 'Staff Roster & PINs', path: '/tenants/{id}/staff', icon: UserCog, tenantScoped: true },
  { key: 'menu', label: 'Menu & 86 Stock', path: '/tenants/{id}/dishes', icon: Utensils, tenantScoped: true },
  { key: 'content_items', label: 'CMS Announcements', path: '/tenants/{id}/content_items', icon: Newspaper, tenantScoped: true },
  { key: 'platform_settings', label: 'Platform Settings', path: '/platform_settings', icon: Settings },
  { key: 'api_probes', label: 'Backend API Runner', path: '/api/*', icon: Terminal }
];

export const SuperAdminDatabaseConsole: React.FC = () => {
  const { tenants, activeTenantId } = useMenu();
  const [activeCollection, setActiveCollection] = useState<CollectionKey>('users');
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    activeTenantId || tenants[0]?.id || NEUTRAL_TENANT_SLUG
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Collection state
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [admins, setAdmins] = useState<AdminAccountRecord[]>([]);
  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [reservations, setReservations] = useState<AdminReservationRecord[]>([]);
  const [occupancy, setOccupancy] = useState<AdminTableOccupancyRecord[]>([]);
  const [staff, setStaff] = useState<AdminStaffMemberRecord[]>([]);
  const [menuData, setMenuData] = useState<AdminTenantMenuPayload>({ categories: [], dishes: [] });
  const [contentItems, setContentItems] = useState<AdminContentItemRecord[]>([]);
  const [sitemapCfg, setSitemapCfg] = useState<PlatformSitemapConfig | null>(null);
  const [probeResult, setProbeResult] = useState<{
    endpoint: string;
    status: number;
    ok: boolean;
    latencyMs: number;
    payload: unknown;
  } | null>(null);

  // Inline create form states
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newStaffMemberId, setNewStaffMemberId] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('manager');
  const [newStaffPin, setNewStaffPin] = useState('1234');
  const [newCmsTitle, setNewCmsTitle] = useState('');
  const [newCmsType, setNewCmsType] = useState<'announcement' | 'article' | 'highlight' | 'faq'>('announcement');
  const [newCmsContent, setNewCmsContent] = useState('');
  const [newResName, setNewResName] = useState('');
  const [newResPhone, setNewResPhone] = useState('+91 98765 00000');
  const [newResGuests, setNewResGuests] = useState(4);
  const [newOccTable, setNewOccTable] = useState('01');

  const flashNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
  };

  const loadCollection = useCallback(async () => {
    setLoading(true);
    try {
      switch (activeCollection) {
        case 'users': {
          setUsers(await superAdminDatabaseService.listUsers());
          break;
        }
        case 'admins': {
          setAdmins(await superAdminDatabaseService.listAdmins());
          break;
        }
        case 'orders': {
          setOrders(await superAdminDatabaseService.listOrders(selectedTenantId));
          break;
        }
        case 'reservations': {
          setReservations(await superAdminDatabaseService.listReservations(selectedTenantId));
          break;
        }
        case 'table_occupancy': {
          setOccupancy(await superAdminDatabaseService.listTableOccupancy(selectedTenantId));
          break;
        }
        case 'staff': {
          setStaff(await superAdminDatabaseService.listStaffRoster(selectedTenantId));
          break;
        }
        case 'menu': {
          setMenuData(await superAdminDatabaseService.getTenantMenu(selectedTenantId));
          break;
        }
        case 'content_items': {
          setContentItems(await superAdminDatabaseService.listContentItems(selectedTenantId));
          break;
        }
        case 'platform_settings': {
          setSitemapCfg(await superAdminDatabaseService.getSitemapConfig());
          break;
        }
        case 'api_probes': {
          const probe = await superAdminDatabaseService.runEndpointProbe('/api/health', 'GET');
          setProbeResult({ endpoint: '/api/health', ...probe });
          break;
        }
      }
    } catch (err: unknown) {
      flashNotice('err', getErrorMessage(err, `Failed to load ${activeCollection}`));
    } finally {
      setLoading(false);
    }
  }, [activeCollection, selectedTenantId]);

  useEffect(() => {
    loadCollection();
  }, [loadCollection]);

  const currentMeta = COLLECTION_NAV.find(c => c.key === activeCollection)!;
  const q = searchQuery.toLowerCase().trim();

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#12161C] flex items-center gap-2">
            <Database className="w-5 h-5 text-[#2563EB]" />
            <span>Complete Backend &amp; Database Command Console</span>
          </h3>
          <p className="text-xs text-[#64748B]">
            Direct frontend console for every Firestore collection and Express backend API (<code className="font-mono text-[#12161C]">{currentMeta.path}</code>).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          {currentMeta.tenantScoped && (
            <select
              aria-label="Select Target Tenant"
              value={selectedTenantId}
              onChange={e => setSelectedTenantId(e.target.value)}
              className="px-3 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs font-semibold text-[#12161C]"
            >
              {(activeCollection === 'orders' || activeCollection === 'reservations') && (
                <option value="all">All Tenants</option>
              )}
              {tenants.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.id})
                </option>
              ))}
            </select>
          )}

          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Filter records..."
              className="pl-8 pr-3 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] w-44 focus:outline-hidden focus:border-[#2563EB]"
            />
          </div>

          <button
            type="button"
            onClick={loadCollection}
            disabled={loading}
            className="px-3 py-2 rounded-lg bg-[#12161C] hover:bg-[#1E293B] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Loading...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Collection Switcher Strip */}
      <div className="flex flex-wrap gap-1.5 bg-[#FFFFFF] p-2 rounded-xl border border-[#DCE9F6] shadow-xs">
        {COLLECTION_NAV.map(col => {
          const Icon = col.icon;
          const isActive = activeCollection === col.key;
          return (
            <button
              key={col.key}
              type="button"
              onClick={() => {
                setActiveCollection(col.key);
                setNotice(null);
                if (
                  (col.key === 'table_occupancy' ||
                    col.key === 'staff' ||
                    col.key === 'menu' ||
                    col.key === 'content_items') &&
                  selectedTenantId === 'all'
                ) {
                  setSelectedTenantId(tenants[0]?.id || NEUTRAL_TENANT_SLUG);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#12161C] text-white'
                  : 'text-[#64748B] hover:bg-[#EBF3FA] hover:text-[#12161C]'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#2563EB]'}`} />
              <span>{col.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. USERS COLLECTION */}
      {activeCollection === 'users' && (
        <div className="bg-[#FFFFFF] rounded-xl border border-[#DCE9F6] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#DCE9F6] flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#12161C]">Platform Users Registry (/users)</h4>
            <span className="text-xs font-mono tabular-nums text-[#64748B]">{users.length} Users</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FBFBF9] border-b border-[#DCE9F6] text-[11px] font-bold uppercase text-[#64748B]">
                  <th className="py-2.5 px-3">Name &amp; Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Tenant</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE9F6]">
                {users
                  .filter(
                    u =>
                      !q ||
                      String(u.email || '').toLowerCase().includes(q) ||
                      String(u.name || '').toLowerCase().includes(q) ||
                      String(u.role || '').toLowerCase().includes(q)
                  )
                  .map(u => (
                    <tr key={u.uid} className="hover:bg-[#EBF3FA]/40">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-[#12161C]">{u.name}</div>
                        <div className="font-mono text-[11px] text-[#64748B]">{u.email}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role || 'owner'}
                          onChange={async e => {
                            try {
                              const updated = await superAdminDatabaseService.updateUser(u.uid, { role: e.target.value });
                              setUsers(prev => prev.map(row => (row.uid === u.uid ? updated : row)));
                              flashNotice('ok', `Updated ${u.email} role to ${e.target.value}.`);
                            } catch (err: unknown) {
                              flashNotice('err', getErrorMessage(err));
                            }
                          }}
                          className="px-2 py-1 bg-[#FBFBF9] border border-[#DCE9F6] rounded text-xs font-mono text-[#12161C]"
                        >
                          <option value="super-admin">super-admin</option>
                          <option value="owner">owner</option>
                          <option value="manager">manager</option>
                          <option value="kitchen">kitchen</option>
                          <option value="dispatch">dispatch</option>
                          <option value="cashier">cashier</option>
                          <option value="waiter">waiter</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#12161C]">{u.tenantId || 'platform'}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] uppercase">
                        <span className={u.status === 'suspended' ? 'text-red-600 font-bold' : 'text-emerald-700 font-bold'}>
                          {u.status || 'active'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
                            try {
                              const updated = await superAdminDatabaseService.updateUser(u.uid, { status: nextStatus });
                              setUsers(prev => prev.map(row => (row.uid === u.uid ? updated : row)));
                              flashNotice('ok', `${u.email} is now ${nextStatus}.`);
                            } catch (err: unknown) {
                              flashNotice('err', getErrorMessage(err));
                            }
                          }}
                          className="px-2.5 py-1 rounded border border-[#DCE9F6] text-[11px] font-bold text-[#12161C] hover:bg-[#FBFBF9] cursor-pointer"
                        >
                          {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 2. ADMINS COLLECTION */}
      {activeCollection === 'admins' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE9F6] pb-4">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">Super Admin Registry (/admins)</h4>
              <p className="text-xs text-[#64748B]">Grant or revoke root Firestore Super Admin UIDs.</p>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
                try {
                  const created = await superAdminDatabaseService.grantAdmin(newAdminUid.trim(), newAdminEmail.trim());
                  setAdmins(prev => [...prev, created]);
                  setNewAdminUid('');
                  setNewAdminEmail('');
                  flashNotice('ok', `Granted Super Admin access to ${created.email}.`);
                } catch (err: unknown) {
                  flashNotice('err', getErrorMessage(err));
                }
              }}
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              <input
                type="text"
                value={newAdminUid}
                onChange={e => setNewAdminUid(e.target.value)}
                placeholder="Firebase UID"
                className="px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs"
              />
              <input
                type="email"
                value={newAdminEmail}
                onChange={e => setNewAdminEmail(e.target.value)}
                placeholder="admin@domain.com"
                className="px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Grant Admin</span>
              </button>
            </form>
          </div>

          <div className="divide-y divide-[#DCE9F6] text-xs">
            {admins.map(a => (
              <div key={a.uid} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[#12161C]">{a.email}</div>
                  <div className="font-mono text-[11px] text-[#64748B]">
                    UID: {a.uid} · {a.isRoot ? 'Root Authority' : 'Delegated Admin'}
                  </div>
                </div>
                {!a.isRoot && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await superAdminDatabaseService.revokeAdmin(a.uid);
                        setAdmins(prev => prev.filter(x => x.uid !== a.uid));
                        flashNotice('ok', `Revoked admin access for ${a.email}.`);
                      } catch (err: unknown) {
                        flashNotice('err', getErrorMessage(err));
                      }
                    }}
                    className="px-2.5 py-1 rounded border border-red-200 text-red-600 text-[11px] font-bold hover:bg-red-50 cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. ORDERS COLLECTION */}
      {activeCollection === 'orders' && (
        <div className="bg-[#FFFFFF] rounded-xl border border-[#DCE9F6] shadow-xs overflow-hidden">
          <div className="p-4 border-b border-[#DCE9F6] flex items-center justify-between">
            <h4 className="font-bold text-sm text-[#12161C]">Cross-Tenant Orders (/orders &amp; /tenants/&#123;id&#125;/orders)</h4>
            <span className="text-xs font-mono tabular-nums text-[#64748B]">{orders.length} Orders</span>
          </div>
          {orders.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No orders found for the current filter.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FBFBF9] border-b border-[#DCE9F6] text-[11px] font-bold uppercase text-[#64748B]">
                    <th className="py-2.5 px-3">Order ID</th>
                    <th className="py-2.5 px-3">Tenant / Table</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3 text-right">Update State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE9F6]">
                  {orders
                    .filter(o => !q || String(o.id).toLowerCase().includes(q) || String(o.customerName || '').toLowerCase().includes(q))
                    .map(o => (
                      <tr key={o.id} className="hover:bg-[#EBF3FA]/40">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#12161C]">{o.id}</td>
                        <td className="py-2.5 px-3 text-[#64748B]">
                          <span className="font-mono text-[#12161C]">{o.tenantId}</span> · T{o.tableNumber} · {o.customerName || 'Guest'}
                        </td>
                        <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-[#12161C]">₹{Number(o.totalAmount || 0).toFixed(0)}</td>
                        <td className="py-2.5 px-3 font-mono uppercase text-[#2563EB] font-bold">{o.status}</td>
                        <td className="py-2.5 px-3 text-right">
                          <select
                            aria-label={`Order status ${o.id}`}
                            value={o.status}
                            onChange={async e => {
                              try {
                                const updated = await superAdminDatabaseService.updateOrderStatus(o.id, e.target.value);
                                setOrders(prev => prev.map(row => (row.id === o.id ? updated : row)));
                                flashNotice('ok', `Order ${o.id} updated to ${e.target.value}.`);
                              } catch (err: unknown) {
                                flashNotice('err', getErrorMessage(err));
                              }
                            }}
                            className="px-2 py-1 bg-[#FBFBF9] border border-[#DCE9F6] rounded text-xs font-mono"
                          >
                            <option value="received">received</option>
                            <option value="preparing">preparing</option>
                            <option value="ready">ready</option>
                            <option value="dispatched">dispatched</option>
                            <option value="completed">completed</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 4. RESERVATIONS COLLECTION */}
      {activeCollection === 'reservations' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE9F6] pb-4">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">Reservations Hub (/reservations)</h4>
              <p className="text-xs text-[#64748B]">Inspect, create, seat, or cancel bookings across tenants.</p>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!newResName.trim()) return;
                try {
                  const targetTenant = selectedTenantId === 'all' ? tenants[0]?.id || NEUTRAL_TENANT_SLUG : selectedTenantId;
                  const created = await superAdminDatabaseService.createReservation({
                    tenantId: targetTenant,
                    name: newResName.trim(),
                    phone: newResPhone.trim(),
                    guests: newResGuests,
                    date: new Date().toISOString().slice(0, 10),
                    time: '20:00',
                    seatingArea: 'Main Dining Hall'
                  });
                  setReservations(prev => [created, ...prev]);
                  setNewResName('');
                  flashNotice('ok', `Created booking #${created.id} for ${created.name}.`);
                } catch (err: unknown) {
                  flashNotice('err', getErrorMessage(err));
                }
              }}
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              <input
                type="text"
                value={newResName}
                onChange={e => setNewResName(e.target.value)}
                placeholder="Guest Name"
                className="px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              />
              <input
                type="number"
                min={1}
                max={40}
                value={newResGuests}
                onChange={e => setNewResGuests(Number(e.target.value) || 2)}
                className="w-16 px-2 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Booking</span>
              </button>
            </form>
          </div>

          <div className="divide-y divide-[#DCE9F6] text-xs">
            {reservations.length === 0 ? (
              <div className="py-6 text-center text-[#64748B]">No reservations found.</div>
            ) : (
              reservations.map(r => (
                <div key={r.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[#12161C]">
                      {r.name} · <span className="font-mono text-[#2563EB]">#{r.id}</span>
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {r.tenantId} · {r.guests} guests · {r.date} {r.time} · {r.seatingArea}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Reservation status ${r.id}`}
                      value={r.status}
                      onChange={async e => {
                        try {
                          const updated = await superAdminDatabaseService.updateReservationStatus(r.id, e.target.value, r.tenantId);
                          setReservations(prev => prev.map(row => (row.id === r.id ? updated : row)));
                          flashNotice('ok', `Booking #${r.id} -> ${e.target.value}.`);
                        } catch (err: unknown) {
                          flashNotice('err', getErrorMessage(err));
                        }
                      }}
                      className="px-2 py-1 bg-[#FBFBF9] border border-[#DCE9F6] rounded text-xs font-mono"
                    >
                      <option value="confirmed">confirmed</option>
                      <option value="seated">seated</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await superAdminDatabaseService.deleteReservation(r.id, r.tenantId);
                          setReservations(prev => prev.filter(row => row.id !== r.id));
                          flashNotice('ok', `Deleted reservation #${r.id}.`);
                        } catch (err: unknown) {
                          flashNotice('err', getErrorMessage(err));
                        }
                      }}
                      className="p-1.5 text-[#64748B] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 5. TABLE OCCUPANCY */}
      {activeCollection === 'table_occupancy' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE9F6] pb-4">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">Live Table Occupancy (/tenants/{selectedTenantId}/table_occupancy)</h4>
              <p className="text-xs text-[#64748B]">Inspect &amp; override real-time seated / awaiting_bill / empty tables.</p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <input
                type="text"
                value={newOccTable}
                onChange={e => setNewOccTable(e.target.value)}
                placeholder="Table # (e.g. 05)"
                className="w-28 px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  const tableNum = newOccTable.trim() || '01';
                  const id = `table-${tableNum.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
                  try {
                    const saved = await superAdminDatabaseService.updateTableOccupancy(selectedTenantId, id, {
                      id,
                      tenantId: selectedTenantId,
                      tableNumber: tableNum,
                      status: 'seated',
                      guestCount: 4
                    });
                    setOccupancy(prev => {
                      const exists = prev.some(x => x.id === saved.id);
                      return exists ? prev.map(x => (x.id === saved.id ? saved : x)) : [saved, ...prev];
                    });
                    flashNotice('ok', `Table ${tableNum} marked as SEATED.`);
                  } catch (err: unknown) {
                    flashNotice('err', getErrorMessage(err));
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer"
              >
                Seat Table
              </button>
            </div>
          </div>

          {occupancy.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#64748B]">
              No active occupancy documents stored yet for {selectedTenantId}. Click &ldquo;Seat Table&rdquo; above to create one.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {occupancy.map(t => (
                <div key={t.id} className="p-3.5 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#12161C]">Table {t.tableNumber}</div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      {t.status} · {t.guestCount || 0} guests · ₹{t.billAmount || 0}
                    </div>
                  </div>
                  <select
                    aria-label={`Table ${t.tableNumber} state`}
                    value={t.status}
                    onChange={async e => {
                      try {
                        const saved = await superAdminDatabaseService.updateTableOccupancy(selectedTenantId, t.id, {
                          ...t,
                          status: e.target.value
                        });
                        setOccupancy(prev => prev.map(x => (x.id === t.id ? saved : x)));
                        flashNotice('ok', `Table ${t.tableNumber} -> ${e.target.value}.`);
                      } catch (err: unknown) {
                        flashNotice('err', getErrorMessage(err));
                      }
                    }}
                    className="px-2 py-1 bg-[#FFFFFF] border border-[#DCE9F6] rounded text-xs font-mono"
                  >
                    <option value="empty">empty</option>
                    <option value="seated">seated</option>
                    <option value="awaiting_bill">awaiting_bill</option>
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. STAFF ROSTER */}
      {activeCollection === 'staff' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE9F6] pb-4">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">Staff Roster (/tenants/{selectedTenantId}/staff)</h4>
              <p className="text-xs text-[#64748B]">Provision &amp; manage restaurant team members and PIN credentials.</p>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!newStaffName.trim()) return;
                try {
                  const saved = await superAdminDatabaseService.upsertStaffMember(selectedTenantId, {
                    memberId: newStaffMemberId.trim() || undefined,
                    name: newStaffName.trim(),
                    role: newStaffRole,
                    pin: newStaffPin.trim() || '1234',
                    status: 'active'
                  });
                  setStaff(prev => [saved, ...prev.filter(x => x.memberId !== saved.memberId)]);
                  setNewStaffMemberId('');
                  setNewStaffName('');
                  flashNotice('ok', `Saved staff member ${saved.name} (${saved.memberId}).`);
                } catch (err: unknown) {
                  flashNotice('err', getErrorMessage(err));
                }
              }}
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              <input
                type="text"
                value={newStaffMemberId}
                onChange={e => setNewStaffMemberId(e.target.value)}
                placeholder="ID (e.g. MGR-709)"
                className="w-28 px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs"
              />
              <input
                type="text"
                value={newStaffName}
                onChange={e => setNewStaffName(e.target.value)}
                placeholder="Staff Name"
                className="px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              />
              <select
                value={newStaffRole}
                onChange={e => setNewStaffRole(e.target.value)}
                className="px-2 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              >
                <option value="manager">manager</option>
                <option value="kitchen">kitchen</option>
                <option value="dispatch">dispatch</option>
                <option value="cashier">cashier</option>
                <option value="owner">owner</option>
              </select>
              <input
                type="text"
                value={newStaffPin}
                onChange={e => setNewStaffPin(e.target.value)}
                placeholder="PIN"
                className="w-16 px-2 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Staff</span>
              </button>
            </form>
          </div>

          <div className="divide-y divide-[#DCE9F6] text-xs">
            {staff.map(m => (
              <div key={m.memberId} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-[#12161C]">
                    {m.name} · <span className="font-mono text-[#2563EB]">{m.memberId}</span>
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    {m.role} · {m.email} · PIN: {m.pin} · {m.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await superAdminDatabaseService.deleteStaffMember(selectedTenantId, m.memberId);
                      setStaff(prev => prev.filter(x => x.memberId !== m.memberId));
                      flashNotice('ok', `Removed staff ${m.memberId}.`);
                    } catch (err: unknown) {
                      flashNotice('err', getErrorMessage(err));
                    }
                  }}
                  className="p-1.5 text-[#64748B] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. MENU & 86 STOCK */}
      {activeCollection === 'menu' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE9F6] pb-3">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">Menu Catalog &amp; 86 Stock (/tenants/{selectedTenantId}/dishes)</h4>
              <p className="text-xs text-[#64748B]">
                {menuData.categories.length} Categories · {menuData.dishes.length} Dishes
              </p>
            </div>
          </div>

          {menuData.dishes.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#64748B]">No dishes registered for {selectedTenantId}.</div>
          ) : (
            <div className="divide-y divide-[#DCE9F6] text-xs">
              {menuData.dishes
                .filter(d => !q || String(d.name || '').toLowerCase().includes(q))
                .map(dish => {
                  const available = dish.isAvailable !== false && dish.inStock !== false;
                  return (
                    <div key={dish.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-[#12161C]">{dish.name}</div>
                        <div className="text-[11px] font-mono text-[#64748B]">
                          ID: {dish.id} · Category: {dish.category || 'menu'} · ₹{dish.price}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const updated = await superAdminDatabaseService.toggleDishStock(selectedTenantId, dish.id, !available);
                            setMenuData(prev => ({
                              ...prev,
                              dishes: prev.dishes.map(x => (x.id === dish.id ? updated : x))
                            }));
                            flashNotice('ok', `${dish.name} marked ${!available ? 'IN STOCK' : '86 SOLD OUT'}.`);
                          } catch (err: unknown) {
                            flashNotice('err', getErrorMessage(err));
                          }
                        }}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          available
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {available ? 'In Stock (Click to 86)' : '86 Sold Out (Restock)'}
                      </button>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* 8. CMS CONTENT ITEMS */}
      {activeCollection === 'content_items' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCE9F6] pb-4">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">CMS Content Items (/tenants/{selectedTenantId}/content_items)</h4>
              <p className="text-xs text-[#64748B]">Publish restaurant announcements, seasonal stories, highlights, and FAQs.</p>
            </div>
            <form
              onSubmit={async e => {
                e.preventDefault();
                if (!newCmsTitle.trim()) return;
                try {
                  const saved = await superAdminDatabaseService.upsertContentItem(selectedTenantId, {
                    title: newCmsTitle.trim(),
                    type: newCmsType,
                    content: newCmsContent.trim() || newCmsTitle.trim(),
                    status: 'published'
                  });
                  setContentItems(prev => [saved, ...prev]);
                  setNewCmsTitle('');
                  setNewCmsContent('');
                  flashNotice('ok', `Published "${saved.title}".`);
                } catch (err: unknown) {
                  flashNotice('err', getErrorMessage(err));
                }
              }}
              className="flex flex-wrap items-center gap-2 text-xs"
            >
              <select
                value={newCmsType}
                onChange={e => setNewCmsType(e.target.value as 'announcement' | 'article' | 'highlight' | 'faq')}
                className="px-2 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              >
                <option value="announcement">announcement</option>
                <option value="highlight">highlight</option>
                <option value="article">article</option>
                <option value="faq">faq</option>
              </select>
              <input
                type="text"
                value={newCmsTitle}
                onChange={e => setNewCmsTitle(e.target.value)}
                placeholder="Headline..."
                className="px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              />
              <input
                type="text"
                value={newCmsContent}
                onChange={e => setNewCmsContent(e.target.value)}
                placeholder="Body summary..."
                className="px-2.5 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publish</span>
              </button>
            </form>
          </div>

          {contentItems.length === 0 ? (
            <div className="py-6 text-center text-xs text-[#64748B]">No CMS items published yet for {selectedTenantId}.</div>
          ) : (
            <div className="divide-y divide-[#DCE9F6] text-xs">
              {contentItems.map(item => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-[#12161C]">
                      {item.title} · <span className="font-mono text-[#2563EB] uppercase">{item.type}</span>
                    </div>
                    <div className="text-[11px] text-[#64748B]">{item.content}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await superAdminDatabaseService.deleteContentItem(selectedTenantId, item.id);
                        setContentItems(prev => prev.filter(x => x.id !== item.id));
                        flashNotice('ok', `Deleted CMS item "${item.title}".`);
                      } catch (err: unknown) {
                        flashNotice('err', getErrorMessage(err));
                      }
                    }}
                    className="p-1.5 text-[#64748B] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 9. PLATFORM SETTINGS */}
      {activeCollection === 'platform_settings' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4 text-xs">
          <h4 className="font-bold text-sm text-[#12161C]">Global Platform &amp; SEO Documents (/platform_settings)</h4>
          <pre className="p-4 rounded-xl bg-[#0F172A] text-[#E2E8F0] font-mono text-[11px] overflow-auto max-h-72">
            {JSON.stringify(
              {
                platform_settings_seo_sitemap: sitemapCfg || { loading: true },
                activeTenantsCount: tenants.length
              },
              null,
              2
            )}
          </pre>
        </div>
      )}

      {/* 10. BACKEND API PROBE RUNNER */}
      {activeCollection === 'api_probes' && (
        <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-sm text-[#12161C]">Backend Express Route Diagnostics</h4>
              <p className="text-xs text-[#64748B]">Execute live authenticated API probes and inspect real latency &amp; JSON responses.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'GET /api/health', url: '/api/health', method: 'GET' as const },
                { label: 'GET /api/analytics/scalability', url: '/api/analytics/scalability', method: 'GET' as const },
                { label: 'GET /api/rate-limit-metrics', url: '/api/rate-limit-metrics', method: 'GET' as const },
                { label: 'GET /api/security/audit', url: '/api/security/audit', method: 'GET' as const },
                { label: 'POST /api/rate-limits/reset', url: '/api/rate-limits/reset', method: 'POST' as const }
              ].map(btn => (
                <button
                  key={btn.url}
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await superAdminDatabaseService.runEndpointProbe(btn.url, btn.method, {});
                      setProbeResult({ endpoint: btn.url, ...res });
                      flashNotice(res.ok ? 'ok' : 'err', `${btn.label} -> HTTP ${res.status} (${res.latencyMs}ms)`);
                    } catch (err: unknown) {
                      flashNotice('err', getErrorMessage(err));
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-xs font-mono font-bold text-[#12161C] cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {probeResult && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-[#12161C]">{probeResult.endpoint}</span>
                <span className={probeResult.ok ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}>
                  HTTP {probeResult.status} · {probeResult.latencyMs}ms
                </span>
              </div>
              <pre className="p-4 rounded-xl bg-[#0F172A] text-[#E2E8F0] font-mono text-[11px] overflow-auto max-h-80">
                {JSON.stringify(probeResult.payload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
