import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  CheckCircle2,
  Receipt,
  Clock,
  Search,
  Building2,
  AlertCircle,
  RefreshCw,
  UserPlus,
  Sparkles,
  X,
  UtensilsCrossed,
  Radio,
  Ban,
  Power,
  ShieldAlert
} from 'lucide-react';
import { useMenu, DispatchOrder } from '../../context/MenuContext';
import { useToast } from '../../context/ToastContext';
import {
  TableOccupancyRecord,
  TableOccupancyStatus,
  subscribeToTableOccupancy,
  setTableOccupancyStatusInFirestore,
  normalizeTableOccupancyId,
  isTableOccupancyBlocked
} from '../../services/firebaseSyncService';
import { TableOccupancy24hSummaryCard } from './TableOccupancy24hSummaryCard';

export interface ResolvedTableOccupancy {
  id: string;
  tableNumber: string;
  floorId: string;
  floorName: string;
  status: TableOccupancyStatus;
  isActive: boolean;
  guestCount: number;
  guestName?: string;
  activeOrderId?: string;
  billAmount: number;
  notes?: string;
  seatedAt?: string;
  billRequestedAt?: string;
  updatedAt?: string;
  activeOrdersCount: number;
  isLiveOrderBacked: boolean;
}

interface SeatDraft {
  table: ResolvedTableOccupancy;
  guestCount: number;
  guestName: string;
  notes: string;
}

function formatElapsedTime(isoTimestamp?: string): string {
  if (!isoTimestamp) return '';
  const ts = new Date(isoTimestamp).getTime();
  if (Number.isNaN(ts)) return '';
  const diffMins = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m`;
  const hrs = Math.floor(diffMins / 60);
  const rem = diffMins % 60;
  return `${hrs}h ${rem}m`;
}

const STATUS_META: Record<
  TableOccupancyStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    cardClass: string;
    dotClass: string;
  }
> = {
  seated: {
    label: 'Seated',
    shortLabel: 'Seated',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardClass: 'bg-white border-emerald-300/80 shadow-xs',
    dotClass: 'bg-emerald-500'
  },
  awaiting_bill: {
    label: 'Waiting for Bill Settlement',
    shortLabel: 'Awaiting Bill',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
    cardClass: 'bg-amber-50/40 border-amber-400 shadow-sm',
    dotClass: 'bg-amber-500'
  },
  empty: {
    label: 'Empty',
    shortLabel: 'Empty',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-200',
    cardClass: 'bg-parchment-light/60 border-gold/25',
    dotClass: 'bg-stone-400'
  },
  inactive: {
    label: 'Inactive (Maintenance)',
    shortLabel: 'Inactive',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    cardClass: 'bg-slate-50/90 border-slate-300 opacity-95',
    dotClass: 'bg-slate-500'
  },
  closed: {
    label: 'Closed (Orders Blocked)',
    shortLabel: 'Closed',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-300',
    cardClass: 'bg-rose-50/50 border-rose-300',
    dotClass: 'bg-rose-600'
  }
};

export const RealTimeTableOccupancy: React.FC = () => {
  const {
    activeTenant,
    floors,
    dispatchOrders,
    currencySymbol,
    tableOccupancy: contextTableOccupancy,
    updateTableOccupancy: contextUpdateTableOccupancy
  } = useMenu();
  const toast = useToast();

  const tenantId = activeTenant?.id || 'default';
  const currency = currencySymbol || '₹';

  const [occupancyRecords, setOccupancyRecords] = useState<TableOccupancyRecord[]>(
    () => (Array.isArray(contextTableOccupancy) ? contextTableOccupancy : [])
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [isUpdatingTableId, setIsUpdatingTableId] = useState<string | null>(null);

  // Filters
  const [selectedFloorId, setSelectedFloorId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TableOccupancyStatus>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Quick-Seat Modal State
  const [seatDraft, setSeatDraft] = useState<SeatDraft | null>(null);

  // Keep synced with MenuContext occupancy records when provided
  useEffect(() => {
    if (Array.isArray(contextTableOccupancy) && contextTableOccupancy.length > 0) {
      setOccupancyRecords(contextTableOccupancy);
      setIsLoading(false);
    }
  }, [contextTableOccupancy]);

  // Subscribe to real-time Firestore collection /tenants/{tenantId}/table_occupancy
  useEffect(() => {
    setIsLoading(true);
    setStreamError(null);

    const unsubscribe = subscribeToTableOccupancy(
      tenantId,
      (records) => {
        setOccupancyRecords(records);
        setIsLoading(false);
        setStreamError(null);
      },
      (err) => {
        setIsLoading(false);
        setStreamError(err.message || 'Unable to sync live table occupancy from Firestore.');
      }
    );

    return () => {
      unsubscribe();
    };
  }, [tenantId]);

  // Index live kitchen orders by normalized table number
  const activeOrdersByTable = useMemo(() => {
    const map = new Map<string, DispatchOrder[]>();
    (dispatchOrders || []).forEach((order) => {
      const isOpen =
        order.status === 'received' ||
        order.status === 'preparing' ||
        order.status === 'dispatched';
      if (!isOpen) return;

      const key = String(order.tableNumber || '')
        .trim()
        .toLowerCase();
      if (!key) return;
      const list = map.get(key) || [];
      list.push(order);
      map.set(key, list);
    });
    return map;
  }, [dispatchOrders]);

  // Merge floor definitions with Firestore occupancy records and live active orders
  const resolvedTables = useMemo(() => {
    const recordById = new Map<string, TableOccupancyRecord>();
    const recordByTable = new Map<string, TableOccupancyRecord>();

    occupancyRecords.forEach((rec) => {
      recordById.set(rec.id, rec);
      if (rec.tableNumber) {
        recordByTable.set(rec.tableNumber.trim().toLowerCase(), rec);
      }
    });

    const baseFloors =
      floors && floors.length > 0
        ? floors
        : [
            {
              id: 'floor-main',
              name: 'Main Dining Hall',
              tables: Array.from({ length: 10 }).map((_, idx) => String(idx + 1).padStart(2, '0'))
            }
          ];

    const list: ResolvedTableOccupancy[] = [];
    const seenIds = new Set<string>();

    baseFloors.forEach((floor) => {
      floor.tables.forEach((tblNum) => {
        const docId = normalizeTableOccupancyId(floor.id, tblNum);
        seenIds.add(docId);

        const rec =
          recordById.get(docId) ||
          recordByTable.get(String(tblNum).trim().toLowerCase());

        const matchingOrders =
          activeOrdersByTable.get(String(tblNum).trim().toLowerCase()) || [];
        const ordersTotal = matchingOrders.reduce(
          (sum, ord) => sum + (Number(ord.totalAmount) || 0),
          0
        );
        const latestOrder = matchingOrders[0];

        // Determine authoritative real-time status (explicit inactive/closed overrides open orders)
        let status: TableOccupancyStatus = rec?.status || 'empty';
        if (rec && isTableOccupancyBlocked(rec)) {
          status = rec.status === 'inactive' ? 'inactive' : 'closed';
        } else if (rec?.status === 'empty' && latestOrder?.createdAt && rec.updatedAt) {
          // If a brand new order came in after the table was last cleared to empty, mark seated automatically
          if (new Date(latestOrder.createdAt).getTime() > new Date(rec.updatedAt).getTime()) {
            status = 'seated';
          }
        } else if (!rec && matchingOrders.length > 0) {
          status = 'seated';
        }

        const isBlocked = status === 'inactive' || status === 'closed' || rec?.isActive === false;
        const isCleared = status === 'empty' || isBlocked;

        const billAmount = isCleared
          ? 0
          : rec?.billAmount !== undefined && rec.billAmount > 0
          ? rec.billAmount
          : ordersTotal;

        const guestCount = isCleared
          ? 0
          : rec?.guestCount && rec.guestCount > 0
          ? rec.guestCount
          : matchingOrders.length > 0
          ? 2
          : 0;

        list.push({
          id: docId,
          tableNumber: tblNum,
          floorId: floor.id,
          floorName: floor.name,
          status,
          isActive: !isBlocked,
          guestCount,
          guestName: isCleared ? undefined : rec?.guestName || latestOrder?.customerName,
          activeOrderId: isCleared ? undefined : rec?.activeOrderId || latestOrder?.id,
          billAmount,
          notes: status === 'empty' ? undefined : rec?.notes,
          seatedAt: isCleared ? undefined : rec?.seatedAt || latestOrder?.createdAt,
          billRequestedAt: status === 'awaiting_bill' ? rec?.billRequestedAt : undefined,
          updatedAt: rec?.updatedAt,
          activeOrdersCount: matchingOrders.length,
          isLiveOrderBacked: matchingOrders.length > 0
        });
      });
    });

    // Include any extra Firestore table records not listed in current floor config
    occupancyRecords.forEach((rec) => {
      if (seenIds.has(rec.id)) return;
      const matchingOrders =
        activeOrdersByTable.get(String(rec.tableNumber || '').trim().toLowerCase()) || [];
      const ordersTotal = matchingOrders.reduce(
        (sum, ord) => sum + (Number(ord.totalAmount) || 0),
        0
      );
      const normalizedStatus: TableOccupancyStatus = rec.status || (rec.isActive === false ? 'closed' : 'empty');
      const isBlocked = normalizedStatus === 'inactive' || normalizedStatus === 'closed' || rec.isActive === false;
      const isCleared = normalizedStatus === 'empty' || isBlocked;

      list.push({
        id: rec.id,
        tableNumber: rec.tableNumber,
        floorId: rec.floorId || 'floor-custom',
        floorName: rec.floorName || 'Dining Section',
        status: normalizedStatus,
        isActive: !isBlocked,
        guestCount: isCleared ? 0 : rec.guestCount || 0,
        guestName: rec.guestName,
        activeOrderId: rec.activeOrderId || matchingOrders[0]?.id,
        billAmount: isCleared ? 0 : rec.billAmount ?? ordersTotal,
        notes: rec.notes,
        seatedAt: rec.seatedAt,
        billRequestedAt: rec.billRequestedAt,
        updatedAt: rec.updatedAt,
        activeOrdersCount: matchingOrders.length,
        isLiveOrderBacked: matchingOrders.length > 0
      });
    });

    return list;
  }, [occupancyRecords, floors, activeOrdersByTable]);

  // Aggregate KPI metrics
  const stats = useMemo(() => {
    const total = resolvedTables.length;
    const seated = resolvedTables.filter((t) => t.status === 'seated').length;
    const awaitingBill = resolvedTables.filter((t) => t.status === 'awaiting_bill').length;
    const empty = resolvedTables.filter((t) => t.status === 'empty').length;
    const inactive = resolvedTables.filter((t) => t.status === 'inactive').length;
    const closed = resolvedTables.filter((t) => t.status === 'closed').length;
    const activeTotal = Math.max(0, total - inactive - closed);
    const occupancyRate = activeTotal > 0 ? Math.round(((seated + awaitingBill) / activeTotal) * 100) : 0;
    const pendingBillTotal = resolvedTables
      .filter((t) => t.status === 'awaiting_bill')
      .reduce((sum, t) => sum + (t.billAmount || 0), 0);

    return { total, seated, awaitingBill, empty, inactive, closed, activeTotal, occupancyRate, pendingBillTotal };
  }, [resolvedTables]);

  // Distinct floors for filter pills
  const floorOptions = useMemo(() => {
    const map = new Map<string, string>();
    resolvedTables.forEach((t) => {
      if (!map.has(t.floorId)) {
        map.set(t.floorId, t.floorName);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [resolvedTables]);

  // Apply search + floor + status filters
  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return resolvedTables.filter((t) => {
      if (selectedFloorId !== 'all' && t.floorId !== selectedFloorId) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q) {
        const matchTable = t.tableNumber.toLowerCase().includes(q);
        const matchFloor = t.floorName.toLowerCase().includes(q);
        const matchGuest = (t.guestName || '').toLowerCase().includes(q);
        const matchOrder = (t.activeOrderId || '').toLowerCase().includes(q);
        if (!matchTable && !matchFloor && !matchGuest && !matchOrder) return false;
      }
      return true;
    });
  }, [resolvedTables, selectedFloorId, statusFilter, searchQuery]);

  // Group filtered tables by floor
  const tablesByFloor = useMemo(() => {
    const grouped = new Map<string, { floorId: string; floorName: string; tables: ResolvedTableOccupancy[] }>();
    filteredTables.forEach((tbl) => {
      const existingGroup = grouped.get(tbl.floorId);
      if (existingGroup) {
        existingGroup.tables.push(tbl);
      } else {
        grouped.set(tbl.floorId, {
          floorId: tbl.floorId,
          floorName: tbl.floorName,
          tables: [tbl]
        });
      }
    });
    return Array.from(grouped.values());
  }, [filteredTables]);

  // Pending Bill Settlement Queue for top attention banner
  const awaitingBillTables = useMemo(
    () => resolvedTables.filter((t) => t.status === 'awaiting_bill'),
    [resolvedTables]
  );

  // Transition Helper writing to Firestore (via MenuContext when available, or direct Firestore helper)
  const handleStatusTransition = async (
    table: ResolvedTableOccupancy,
    nextStatus: TableOccupancyStatus,
    overrides?: { guestCount?: number; guestName?: string; notes?: string }
  ) => {
    setIsUpdatingTableId(table.id);
    const nowIso = new Date().toISOString();
    const isCleared = nextStatus === 'empty' || nextStatus === 'inactive' || nextStatus === 'closed';
    const isNextActive = nextStatus !== 'inactive' && nextStatus !== 'closed';

    const payload = {
      id: table.id,
      tableNumber: table.tableNumber,
      floorId: table.floorId,
      floorName: table.floorName,
      status: nextStatus,
      isActive: isNextActive,
      guestCount: isCleared
        ? 0
        : overrides?.guestCount ?? (table.guestCount || 2),
      guestName: isCleared
        ? ''
        : overrides?.guestName !== undefined
        ? overrides.guestName
        : table.guestName || '',
      activeOrderId: isCleared ? '' : table.activeOrderId || '',
      billAmount: isCleared ? 0 : table.billAmount || 0,
      notes:
        nextStatus === 'empty'
          ? ''
          : overrides?.notes !== undefined
          ? overrides.notes
          : table.notes || '',
      seatedAt: isCleared ? '' : table.seatedAt || nowIso,
      billRequestedAt:
        nextStatus === 'awaiting_bill'
          ? table.billRequestedAt || nowIso
          : '',
      updatedBy: 'Admin Terminal'
    };

    try {
      const updated =
        typeof contextUpdateTableOccupancy === 'function'
          ? await contextUpdateTableOccupancy(payload)
          : await setTableOccupancyStatusInFirestore(tenantId, payload);

      // Optimistically reflect immediately while Firestore onSnapshot confirms
      setOccupancyRecords((prev) => {
        const idx = prev.findIndex((r) => r.id === updated.id);
        if (idx >= 0) {
          const clone = [...prev];
          clone[idx] = updated;
          return clone;
        }
        return [...prev, updated];
      });

      if (nextStatus === 'seated') {
        toast?.success(`Table ${table.tableNumber} marked as Seated.`);
      } else if (nextStatus === 'awaiting_bill') {
        toast?.success(`Table ${table.tableNumber} queued for Bill Settlement.`);
      } else if (nextStatus === 'inactive') {
        toast?.info(`Table ${table.tableNumber} marked Inactive — new orders blocked.`);
      } else if (nextStatus === 'closed') {
        toast?.info(`Table ${table.tableNumber} Closed — new orders blocked.`);
      } else {
        toast?.success(`Table ${table.tableNumber} is Active & Empty.`);
      }
    } catch {
      toast?.error(`Failed to update Table ${table.tableNumber} status.`);
    } finally {
      setIsUpdatingTableId(null);
    }
  };

  const handleToggleActiveSwitch = async (table: ResolvedTableOccupancy) => {
    const isCurrentlyOpen =
      table.isActive && table.status !== 'inactive' && table.status !== 'closed';
    if (isCurrentlyOpen) {
      await handleStatusTransition(table, 'closed');
    } else {
      await handleStatusTransition(table, 'empty');
    }
  };

  const handleSeatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seatDraft) return;
    const { table, guestCount, guestName, notes } = seatDraft;
    setSeatDraft(null);
    await handleStatusTransition(table, 'seated', {
      guestCount,
      guestName: guestName.trim(),
      notes: notes.trim()
    });
  };

  return (
    <div id="real-time-table-occupancy" className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-gold/30 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-forest/10 text-forest flex items-center justify-center shrink-0">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold font-dm text-charcoal">
                Real-Time Table Occupancy
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-dm font-bold border ${
                  streamError
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                }`}
              >
                <Radio className={`w-3 h-3 ${streamError ? 'text-rose-600' : 'text-emerald-600'}`} />
                <span>{streamError ? 'Sync Notice' : 'Firestore Live Sync'}</span>
              </span>
            </div>
            <p className="text-xs text-muted font-dm mt-0.5">
              Toggle table occupancy live in Firestore or close tables to block new QR orders across {floorOptions.length} dining section{floorOptions.length === 1 ? '' : 's'}.
            </p>
          </div>
        </div>

        {/* Occupancy Utilization Pill */}
        <div className="flex items-center gap-3 bg-parchment-light px-4 py-2.5 rounded-xl border border-gold/25 shrink-0">
          <div>
            <div className="text-[10px] font-dm font-bold uppercase tracking-wider text-muted">
              Floor Utilization
            </div>
            <div className="text-lg font-bold font-dm text-charcoal tabular-nums">
              {stats.occupancyRate}% Occupied
            </div>
          </div>
          <div className="w-16 h-2 bg-stone-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-forest transition-all duration-300"
              style={{ width: `${stats.occupancyRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Firestore Error Alert if any */}
      {streamError && (
        <div
          role="alert"
          className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 text-rose-900 text-xs font-dm"
        >
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{streamError}</span>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-dm font-bold text-muted uppercase tracking-wider">
            <span>Total Tables</span>
            <Building2 className="w-4 h-4 text-charcoal/60" />
          </div>
          <div className="mt-2 text-2xl font-bold font-dm text-charcoal tabular-nums">
            {stats.total}
          </div>
          <div className="text-[11px] font-dm text-muted mt-0.5 tabular-nums">
            {stats.activeTotal} accepting orders
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-emerald-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-dm font-bold text-emerald-800 uppercase tracking-wider">
            <span>Seated</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-dm text-emerald-900 tabular-nums">
            {stats.seated}
          </div>
          <div className="text-[11px] font-dm text-emerald-700 mt-0.5">
            Active dining parties
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-amber-300 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-dm font-bold text-amber-900 uppercase tracking-wider">
            <span>Waiting for Bill</span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-dm text-amber-900 tabular-nums">
            {stats.awaitingBill}
          </div>
          <div className="text-[11px] font-dm text-amber-800 mt-0.5 tabular-nums">
            {stats.awaitingBill > 0
              ? `Pending ${currency}${stats.pendingBillTotal.toLocaleString('en-IN')}`
              : 'No pending checks'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-dm font-bold text-muted uppercase tracking-wider">
            <span>Empty / Available</span>
            <CheckCircle2 className="w-4 h-4 text-stone-500" />
          </div>
          <div className="mt-2 text-2xl font-bold font-dm text-charcoal tabular-nums">
            {stats.empty}
          </div>
          <div className="text-[11px] font-dm text-muted mt-0.5">
            Ready to seat guests
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-rose-200 shadow-2xs col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs font-dm font-bold text-rose-800 uppercase tracking-wider">
            <span>Closed / Inactive</span>
            <Ban className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-bold font-dm text-rose-900 tabular-nums">
            {stats.closed + stats.inactive}
          </div>
          <div className="text-[11px] font-dm text-rose-700 mt-0.5">
            New QR orders blocked
          </div>
        </div>
      </div>

      {/* 24-Hour Table Occupancy & Peak Seating Recharts Summary Card */}
      <TableOccupancy24hSummaryCard
        orders={dispatchOrders}
        occupancyRecords={occupancyRecords}
        floors={floors}
      />

      {/* Urgent Bill Settlement Strip */}
      {awaitingBillTables.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-amber-950 font-dm font-bold text-xs uppercase tracking-wider">
              <Receipt className="w-4 h-4 text-amber-700" />
              <span>Bill Settlement Queue ({awaitingBillTables.length})</span>
            </div>
            <span className="text-xs font-dm font-bold text-amber-900 tabular-nums">
              Total Due: {currency}
              {stats.pendingBillTotal.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {awaitingBillTables.map((tbl) => (
              <div
                key={`bill-${tbl.id}`}
                className="bg-white border border-amber-300 rounded-xl px-3 py-2 flex items-center gap-3 shadow-2xs"
              >
                <div className="text-xs font-dm">
                  <span className="font-bold text-charcoal">Table {tbl.tableNumber}</span>
                  <span className="text-muted mx-1.5">•</span>
                  <span className="font-bold text-amber-900 tabular-nums">
                    {currency}
                    {(tbl.billAmount || 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingTableId === tbl.id}
                  onClick={() => handleStatusTransition(tbl, 'empty')}
                  className="px-2.5 py-1 rounded-lg bg-forest hover:bg-forest-dark text-white text-[11px] font-dm font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  Settle &amp; Mark Empty
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search + Floor + Status Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-gold/30 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search table #, guest name, or order ID..."
              aria-label="Search tables"
              className="w-full pl-9 pr-3 py-2 bg-parchment-light border border-gold/30 rounded-xl text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            />
          </div>

          {/* Status Filter Buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all' as const, label: `All (${stats.total})` },
              { id: 'seated' as const, label: `Seated (${stats.seated})` },
              { id: 'awaiting_bill' as const, label: `Waiting for Bill (${stats.awaitingBill})` },
              { id: 'empty' as const, label: `Empty (${stats.empty})` },
              { id: 'closed' as const, label: `Closed (${stats.closed})` },
              { id: 'inactive' as const, label: `Inactive (${stats.inactive})` }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  statusFilter === tab.id
                    ? 'bg-forest text-white shadow-2xs'
                    : 'bg-parchment-light text-charcoal hover:bg-gold/15 border border-gold/25'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Floor Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-gold/15">
          <span className="text-[11px] font-dm font-bold text-muted uppercase tracking-wider mr-1 shrink-0">
            Floor:
          </span>
          <button
            type="button"
            onClick={() => setSelectedFloorId('all')}
            className={`px-3 py-1 rounded-lg text-xs font-dm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              selectedFloorId === 'all'
                ? 'bg-charcoal text-white'
                : 'text-charcoal hover:bg-parchment'
            }`}
          >
            All Floors
          </button>
          {floorOptions.map((flr) => (
            <button
              key={flr.id}
              type="button"
              onClick={() => setSelectedFloorId(flr.id)}
              className={`px-3 py-1 rounded-lg text-xs font-dm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                selectedFloorId === flr.id
                  ? 'bg-charcoal text-white'
                  : 'text-charcoal hover:bg-parchment'
              }`}
            >
              {flr.name}
            </button>
          ))}
        </div>
      </div>

      {/* Floor-Grouped Occupancy Cards */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-gold/30 p-12 text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-forest animate-spin mx-auto" />
          <p className="text-xs font-dm font-semibold text-muted">
            Connecting to live Firestore table occupancy stream...
          </p>
        </div>
      ) : tablesByFloor.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gold/30 p-10 text-center space-y-3">
          <Sparkles className="w-6 h-6 text-gold mx-auto" />
          <p className="text-sm font-dm font-bold text-charcoal">
            No tables match the current filter
          </p>
          <p className="text-xs font-dm text-muted">
            Adjust your floor or occupancy state filter to view all dining tables.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedFloorId('all');
              setStatusFilter('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-forest text-white text-xs font-dm font-bold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {tablesByFloor.map((group) => {
            const occupiedInFloor = group.tables.filter((t) => t.status !== 'empty').length;
            return (
              <section
                key={group.floorId}
                className="bg-white p-5 rounded-2xl border border-gold/30 shadow-xs space-y-4"
              >
                <div className="flex items-center justify-between border-b border-gold/20 pb-3">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-forest" />
                    <h3 className="font-dm font-bold text-sm text-charcoal">
                      {group.floorName}
                    </h3>
                  </div>
                  <span className="text-xs font-dm font-semibold text-muted tabular-nums">
                    {occupiedInFloor} / {group.tables.length} occupied
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {group.tables.map((table) => {
                    const meta = STATUS_META[table.status] || STATUS_META.empty;
                    const isBusy = isUpdatingTableId === table.id;
                    const isBlocked = table.status === 'inactive' || table.status === 'closed' || !table.isActive;
                    const isTableOpen = !isBlocked;
                    const durationLabel =
                      table.status === 'awaiting_bill'
                        ? formatElapsedTime(table.billRequestedAt || table.seatedAt || table.updatedAt)
                        : table.status === 'seated'
                        ? formatElapsedTime(table.seatedAt || table.updatedAt)
                        : '';

                    return (
                      <div
                        key={table.id}
                        data-testid={`occupancy-table-${table.tableNumber}`}
                        className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${meta.cardClass}`}
                      >
                        {/* Top Row: Table ID + Status Badge */}
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-[10px] font-dm font-bold uppercase tracking-wider text-muted">
                                {table.floorName}
                              </div>
                              <div className="text-base font-bold font-dm text-charcoal tabular-nums">
                                Table {table.tableNumber}
                              </div>
                            </div>

                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-dm font-bold border whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                              <span>{meta.shortLabel}</span>
                            </span>
                          </div>

                          {/* Real-Time Order Acceptance Toggle Switch */}
                          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/80 border border-gold/20">
                            <span className="text-[11px] font-dm font-semibold text-charcoal flex items-center gap-1.5">
                              {isTableOpen ? (
                                <Power className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              ) : (
                                <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                              )}
                              <span>{isTableOpen ? 'Accepting Orders' : 'Orders Paused'}</span>
                            </span>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={isTableOpen}
                              aria-label={`Accept orders for Table ${table.tableNumber}`}
                              data-testid={`table-active-toggle-${table.tableNumber}`}
                              disabled={isBusy}
                              onClick={() => handleToggleActiveSwitch(table)}
                              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none disabled:opacity-50 ${
                                isTableOpen ? 'bg-emerald-600' : 'bg-rose-500'
                              }`}
                            >
                              <span
                                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition ${
                                  isTableOpen ? 'translate-x-4' : 'translate-x-0'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Occupancy Details */}
                          {isBlocked ? (
                            <div
                              role="status"
                              className="p-2.5 rounded-xl bg-rose-50/90 border border-rose-200 text-[11px] font-dm text-rose-900 flex items-start gap-2"
                            >
                              <Ban className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                              <span>
                                <strong>Orders Blocked:</strong> Table is marked{' '}
                                {table.status === 'inactive' ? 'Inactive' : 'Closed'}. New dine-in orders are prevented.
                              </span>
                            </div>
                          ) : table.status === 'empty' ? (
                            <p className="text-xs font-dm text-muted">
                              Available for walk-ins or reservations.
                            </p>
                          ) : (
                            <div className="space-y-1.5 text-xs font-dm text-charcoal/90 bg-white/80 rounded-xl p-2.5 border border-gold/15">
                              <div className="flex items-center justify-between">
                                <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                                  <Users className="w-3.5 h-3.5 text-forest" />
                                  <span>{table.guestCount || 2} Guests</span>
                                </span>
                                {durationLabel && (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-muted tabular-nums">
                                    <Clock className="w-3 h-3" />
                                    <span>{durationLabel}</span>
                                  </span>
                                )}
                              </div>

                              {table.guestName && (
                                <div className="text-[11px] text-charcoal font-medium truncate">
                                  Guest: {table.guestName}
                                </div>
                              )}

                              {(table.billAmount > 0 || table.activeOrderId) && (
                                <div className="flex items-center justify-between pt-1 border-t border-gold/15 text-[11px]">
                                  <span className="font-mono text-muted truncate max-w-[120px]">
                                    {table.activeOrderId ? `#${table.activeOrderId}` : 'Running Check'}
                                  </span>
                                  <span className="font-bold text-charcoal tabular-nums">
                                    {currency}
                                    {(table.billAmount || 0).toLocaleString('en-IN')}
                                  </span>
                                </div>
                              )}

                              {table.notes && (
                                <div className="text-[11px] italic text-muted truncate">
                                  “{table.notes}”
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Quick Action Controls */}
                        <div className="flex items-center gap-2 pt-1">
                          {isBlocked && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusTransition(table, 'empty')}
                                className="flex-1 py-2 px-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Reopen Table</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleStatusTransition(
                                    table,
                                    table.status === 'inactive' ? 'closed' : 'inactive'
                                  )
                                }
                                className="py-2 px-2.5 rounded-xl bg-white hover:bg-stone-100 text-charcoal border border-stone-300 text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                {table.status === 'inactive' ? 'Mark Closed' : 'Mark Inactive'}
                              </button>
                            </>
                          )}

                          {table.status === 'empty' && !isBlocked && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  setSeatDraft({
                                    table,
                                    guestCount: 2,
                                    guestName: '',
                                    notes: ''
                                  })
                                }
                                className="flex-1 py-2 px-3 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                <span>Seat Guests</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusTransition(table, 'inactive')}
                                title="Mark table as Inactive (maintenance)"
                                className="py-2 px-2.5 rounded-xl bg-white hover:bg-rose-50 text-charcoal hover:text-rose-800 border border-gold/30 hover:border-rose-300 text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                Inactive
                              </button>
                            </>
                          )}

                          {table.status === 'seated' && !isBlocked && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusTransition(table, 'awaiting_bill')}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-dm font-bold transition-all flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                                <span>Request Bill</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusTransition(table, 'empty')}
                                className="py-2 px-2.5 rounded-xl bg-parchment hover:bg-gold/20 text-charcoal border border-gold/30 text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                Clear
                              </button>
                            </>
                          )}

                          {table.status === 'awaiting_bill' && !isBlocked && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusTransition(table, 'empty')}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold transition-all flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Settle &amp; Mark Empty</span>
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusTransition(table, 'seated')}
                                className="py-2 px-2.5 rounded-xl bg-white hover:bg-parchment text-charcoal border border-amber-300 text-xs font-dm font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                              >
                                Re-Seat
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Seat Guests Dialog */}
      {seatDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Seat Guests at Table ${seatDraft.table.tableNumber}`}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 border border-gold/40 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-dm font-bold text-base text-charcoal">
                  Seat Guests — Table {seatDraft.table.tableNumber}
                </h3>
                <p className="text-[11px] font-dm text-muted">
                  {seatDraft.table.floorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSeatDraft(null)}
                aria-label="Close modal"
                className="text-stone-400 hover:text-stone-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSeatSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1.5">
                  Party Size (Guests)
                </label>
                <div className="grid grid-cols-5 gap-1.5 mb-2">
                  {[1, 2, 4, 6, 8].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setSeatDraft({ ...seatDraft, guestCount: count })}
                      className={`py-1.5 rounded-lg text-xs font-dm font-bold border cursor-pointer tabular-nums ${
                        seatDraft.guestCount === count
                          ? 'bg-forest text-white border-forest'
                          : 'bg-parchment-light text-charcoal border-gold/30'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={seatDraft.guestCount}
                  onChange={(e) =>
                    setSeatDraft({
                      ...seatDraft,
                      guestCount: Math.max(1, Number(e.target.value) || 1)
                    })
                  }
                  className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                  Guest Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sharma Family"
                  value={seatDraft.guestName}
                  onChange={(e) => setSeatDraft({ ...seatDraft, guestName: e.target.value })}
                  className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-dm font-bold text-charcoal mb-1">
                  Host / Steward Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Anniversary setup, Jain menu requested"
                  value={seatDraft.notes}
                  onChange={(e) => setSeatDraft({ ...seatDraft, notes: e.target.value })}
                  className="w-full bg-parchment-light border border-gold/35 rounded-xl px-3 py-2 text-xs font-dm text-charcoal focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSeatDraft(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-dm font-bold text-charcoal hover:bg-parchment cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-forest hover:bg-forest-dark text-white text-xs font-dm font-bold shadow-xs cursor-pointer"
                >
                  Confirm Seating
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
