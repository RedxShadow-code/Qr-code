import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import {
  Clock,
  ChefHat,
  Users,
  AlertTriangle,
  CheckCircle2,
  Coffee,
  LogIn,
  LogOut,
  Plus,
  Sparkles,
  Timer
} from 'lucide-react';
import { useOptionalMenu } from '../../context/MenuContext';
import {
  formatClockTime,
  formatDurationMinutes,
  summarizeShiftRoster,
  type ShiftScheduleState,
  type StaffDepartment,
  type StaffShiftRecord,
  type StaffShiftWithMetrics
} from '../../utils/employeeShiftAnalytics';
import {
  checkInStaffShift,
  checkOutStaffShift,
  createManualStaffShift,
  getOrSeedStaffShifts,
  saveCachedStaffShifts,
  startStaffBreak,
  subscribeToStaffShifts,
  updateExpectedShiftDuration
} from '../../services/staffShiftService';

export interface EmployeeShiftTrackerWidgetProps {
  tenantId?: string;
  shifts?: StaffShiftRecord[];
  onShiftsChange?: (nextShifts: StaffShiftRecord[]) => void;
  compact?: boolean;
  referenceNow?: Date | number | string;
  actorName?: string;
  className?: string;
}

type ShiftFilterTab = 'all' | 'kitchen' | 'checked_in' | 'alerts';

const DEPARTMENT_LABELS: Record<StaffDepartment, string> = {
  kitchen: 'Kitchen Line',
  dispatch: 'Pass & Dispatch',
  floor: 'Dining Floor',
  cashier: 'Billing Desk',
  management: 'Floor Ops'
};

const SCHEDULE_STATE_BADGE: Record<
  ShiftScheduleState,
  { label: string; badgeClass: string }
> = {
  on_track: {
    label: 'Checked In',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  overtime: {
    label: 'Overtime',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300'
  },
  late_checkin: {
    label: 'Late Check-In',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200'
  },
  on_break: {
    label: 'On Break',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  completed: {
    label: 'Checked Out',
    badgeClass: 'bg-stone-100 text-stone-700 border-stone-300'
  },
  upcoming: {
    label: 'Scheduled',
    badgeClass: 'bg-parchment text-charcoal/80 border-gold/40'
  }
};

export const EmployeeShiftTrackerWidget: React.FC<EmployeeShiftTrackerWidgetProps> = ({
  tenantId: propTenantId,
  shifts: propShifts,
  onShiftsChange,
  compact = false,
  referenceNow,
  actorName = 'Operations Manager',
  className = ''
}) => {
  const menuCtx = useOptionalMenu();
  const effectiveTenantId = propTenantId || menuCtx?.activeTenant?.id || 'default';

  const [internalShifts, setInternalShifts] = useState<StaffShiftRecord[]>(() =>
    propShifts ?? getOrSeedStaffShifts(effectiveTenantId, referenceNow)
  );
  const [liveNowTick, setLiveNowTick] = useState<number>(() => Date.now());
  const [filterTab, setFilterTab] = useState<ShiftFilterTab>('all');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  // Manual schedule form state
  const [newStaffName, setNewStaffName] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newDepartment, setNewDepartment] = useState<StaffDepartment>('kitchen');
  const [newStation, setNewStation] = useState('Tandoor & Bread Pass');
  const [newExpectedMins, setNewExpectedMins] = useState<number>(480);
  const [newCheckInNow, setNewCheckInNow] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);

  // Sync controlled prop changes or tenant switches
  useEffect(() => {
    if (propShifts) {
      setInternalShifts(propShifts);
    } else {
      setInternalShifts(getOrSeedStaffShifts(effectiveTenantId, referenceNow));
    }
  }, [propShifts, effectiveTenantId, referenceNow]);

  // Real-time Firestore subscription when uncontrolled
  useEffect(() => {
    if (propShifts) return;
    let isMounted = true;
    const unsubscribe = subscribeToStaffShifts(
      effectiveTenantId,
      (remoteRecords) => {
        if (!isMounted || remoteRecords.length === 0) return;
        setInternalShifts((prev) => {
          const mergedMap = new Map<string, StaffShiftRecord>();
          prev.forEach((s) => mergedMap.set(s.id, s));
          remoteRecords.forEach((r) => mergedMap.set(r.id, r));
          const merged = Array.from(mergedMap.values());
          saveCachedStaffShifts(effectiveTenantId, merged);
          return merged;
        });
      },
      () => {
        // Offline / unauthenticated fallback keeps cached roster active silently
      }
    );
    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [effectiveTenantId, propShifts]);

  // Periodic elapsed-time refresh (paused when referenceNow is fixed for testing)
  useEffect(() => {
    if (referenceNow !== undefined) return;
    const timer = window.setInterval(() => {
      setLiveNowTick(Date.now());
    }, 30000);
    return () => window.clearInterval(timer);
  }, [referenceNow]);

  const effectiveNow = referenceNow ?? liveNowTick;
  const activeShifts = propShifts ?? internalShifts;

  const { enrichedShifts, summary } = useMemo(
    () => summarizeShiftRoster(activeShifts, effectiveNow),
    [activeShifts, effectiveNow]
  );

  const filteredShifts = useMemo(() => {
    const base = enrichedShifts.filter((s) => {
      if (filterTab === 'kitchen') {
        return s.department === 'kitchen' || s.department === 'dispatch';
      }
      if (filterTab === 'checked_in') {
        return s.status === 'checked_in' || s.status === 'on_break';
      }
      if (filterTab === 'alerts') {
        return s.metrics.isOvertime || s.metrics.isLateCheckIn;
      }
      return true;
    });
    return compact && filterTab === 'all' ? base.slice(0, 6) : base;
  }, [enrichedShifts, filterTab, compact]);

  const chartData = useMemo(
    () =>
      enrichedShifts.slice(0, compact ? 6 : 8).map((s) => ({
        name: s.staffName.split(' ').slice(0, 2).join(' '),
        memberId: s.memberId,
        expectedHours: Number((s.metrics.expectedMinutes / 60).toFixed(2)),
        actualHours: Number((s.metrics.actualMinutes / 60).toFixed(2)),
        isOvertime: s.metrics.isOvertime
      })),
    [enrichedShifts, compact]
  );

  const commitShifts = (nextShifts: StaffShiftRecord[]) => {
    if (!propShifts) {
      setInternalShifts(nextShifts);
    }
    onShiftsChange?.(nextShifts);
  };

  const handleCheckIn = (shift: StaffShiftWithMetrics) => {
    const next = checkInStaffShift(
      effectiveTenantId,
      activeShifts,
      shift,
      actorName,
      effectiveNow
    );
    commitShifts(next);
  };

  const handleStartBreak = (shift: StaffShiftWithMetrics) => {
    const next = startStaffBreak(
      effectiveTenantId,
      activeShifts,
      shift,
      actorName,
      effectiveNow
    );
    commitShifts(next);
  };

  const handleCheckOut = (shift: StaffShiftWithMetrics) => {
    const next = checkOutStaffShift(
      effectiveTenantId,
      activeShifts,
      shift,
      actorName,
      effectiveNow
    );
    commitShifts(next);
  };

  const handleExpectedDurationChange = (shift: StaffShiftWithMetrics, nextMins: number) => {
    const next = updateExpectedShiftDuration(
      effectiveTenantId,
      activeShifts,
      shift,
      nextMins,
      actorName,
      effectiveNow
    );
    commitShifts(next);
  };

  const handleAddShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) {
      setFormError('Please enter staff member name.');
      return;
    }
    setFormError(null);
    const next = createManualStaffShift(
      effectiveTenantId,
      activeShifts,
      {
        staffName: newStaffName,
        memberId: newMemberId || `KTC-${Math.floor(410 + Math.random() * 500)}`,
        department: newDepartment,
        station: newStation,
        expectedMinutes: newExpectedMins,
        startImmediately: newCheckInNow
      },
      actorName,
      effectiveNow
    );
    commitShifts(next);
    setNewStaffName('');
    setNewMemberId('');
    setShowAddForm(false);
  };

  const insightBannerClasses =
    summary.optimizationSeverity === 'alert'
      ? 'bg-rose-50 border-rose-300 text-rose-900'
      : summary.optimizationSeverity === 'attention'
      ? 'bg-amber-50 border-amber-300 text-amber-950'
      : 'bg-emerald-50 border-emerald-200 text-emerald-950';

  return (
    <section
      aria-label="Employee Shift Tracker"
      data-testid="employee-shift-tracker-widget"
      className={`bg-white rounded-2xl border border-gold/30 shadow-xs p-5 sm:p-6 space-y-5 ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gold/15 pb-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-forest/10 text-forest border border-forest/20 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold font-dm text-charcoal">
                Employee Shift Tracker
              </h3>
              <span className="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-mono font-bold uppercase tracking-wider">
                Kitchen &amp; Floor Staffing
              </span>
            </div>
            <p className="text-xs font-dm text-muted mt-0.5">
              Monitor live staff check-ins, breaks, and expected vs. actual shift durations to optimize kitchen station coverage.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Controls */}
          <div
            role="group"
            aria-label="Shift Tracker Filter"
            className="inline-flex bg-parchment/80 p-1 rounded-xl border border-gold/25 flex-wrap"
          >
            {(
              [
                { id: 'all', label: `All Staff (${enrichedShifts.length})` },
                { id: 'kitchen', label: `Kitchen Line (${summary.kitchenPlannedCount})` },
                { id: 'checked_in', label: `Checked In (${summary.activeCheckedInCount})` },
                {
                  id: 'alerts',
                  label: `Alerts (${summary.overtimeCount + summary.lateCheckInCount})`
                }
              ] as Array<{ id: ShiftFilterTab; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                data-testid={`shift-filter-${tab.id}`}
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-dm font-bold transition-all cursor-pointer ${
                  filterTab === tab.id
                    ? 'bg-forest text-white shadow-2xs'
                    : 'text-charcoal/80 hover:text-charcoal hover:bg-white/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="shift-add-toggle-btn"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-dm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-gold-light" />
            <span>{showAddForm ? 'Close Form' : 'Schedule Shift'}</span>
          </button>
        </div>
      </div>

      {/* Inline Add Shift Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddShiftSubmit}
          data-testid="shift-add-form"
          className="bg-parchment/60 border border-gold/30 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
              Assign New Staff Shift Slot
            </span>
            {formError && (
              <span className="text-xs font-dm font-semibold text-rose-700">{formError}</span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Staff Name (e.g. Chef Arjun)"
              value={newStaffName}
              onChange={(e) => setNewStaffName(e.target.value)}
              data-testid="shift-input-name"
              className="px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            />
            <input
              type="text"
              placeholder="Member ID (e.g. KTC-412)"
              value={newMemberId}
              onChange={(e) => setNewMemberId(e.target.value)}
              data-testid="shift-input-member-id"
              className="px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
            />
            <select
              value={newDepartment}
              onChange={(e) => setNewDepartment(e.target.value as StaffDepartment)}
              data-testid="shift-input-department"
              className="px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            >
              <option value="kitchen">Kitchen Line</option>
              <option value="dispatch">Pass &amp; Dispatch</option>
              <option value="floor">Dining Floor</option>
              <option value="cashier">Billing Desk</option>
              <option value="management">Floor Ops</option>
            </select>
            <input
              type="text"
              placeholder="Station (e.g. Tandoor Station)"
              value={newStation}
              onChange={(e) => setNewStation(e.target.value)}
              data-testid="shift-input-station"
              className="px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
            />
            <div className="flex items-center gap-2">
              <select
                value={newExpectedMins}
                onChange={(e) => setNewExpectedMins(Number(e.target.value))}
                data-testid="shift-input-duration"
                className="flex-1 px-3 py-2 rounded-lg bg-white border border-gold/30 text-xs font-dm text-charcoal focus:outline-none focus:border-forest"
              >
                <option value={240}>4h Shift</option>
                <option value={360}>6h Shift</option>
                <option value={480}>8h Shift</option>
                <option value={540}>9h Shift</option>
                <option value={600}>10h Shift</option>
              </select>
              <button
                type="submit"
                data-testid="shift-submit-btn"
                className="px-3.5 py-2 rounded-lg bg-forest hover:bg-forest/90 text-white text-xs font-dm font-bold cursor-pointer shrink-0"
              >
                Save Shift
              </button>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-dm text-charcoal/80 cursor-pointer">
            <input
              type="checkbox"
              checked={newCheckInNow}
              onChange={(e) => setNewCheckInNow(e.target.checked)}
              className="rounded border-gold/40 text-forest focus:ring-forest"
            />
            <span>Check in employee immediately upon saving</span>
          </label>
        </form>
      )}

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div
          data-testid="shift-kpi-active"
          className="rounded-xl bg-parchment/60 border border-gold/25 p-3.5 flex flex-col justify-between"
        >
          <span className="text-[11px] font-dm font-medium text-muted flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-forest" />
            Active Check-Ins
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-xl sm:text-2xl font-bold font-dm text-charcoal tabular-nums">
              {summary.activeCheckedInCount}
            </span>
            <span className="text-[11px] font-dm font-semibold text-sky-700 tabular-nums">
              {summary.onBreakCount} on break · {summary.scheduledCount} queued
            </span>
          </div>
        </div>

        <div
          data-testid="shift-kpi-kitchen"
          className="rounded-xl bg-parchment/60 border border-gold/25 p-3.5 flex flex-col justify-between"
        >
          <span className="text-[11px] font-dm font-medium text-muted flex items-center gap-1.5">
            <ChefHat className="w-3.5 h-3.5 text-amber-700" />
            Kitchen Staffing
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-xl sm:text-2xl font-bold font-dm text-charcoal tabular-nums">
              {summary.kitchenActiveCount}/{summary.kitchenPlannedCount}
            </span>
            <span className="text-[11px] font-dm font-semibold text-emerald-700">
              Line &amp; pass active
            </span>
          </div>
        </div>

        <div
          data-testid="shift-kpi-hours"
          className="rounded-xl bg-parchment/60 border border-gold/25 p-3.5 flex flex-col justify-between"
        >
          <span className="text-[11px] font-dm font-medium text-muted flex items-center gap-1.5">
            <Timer className="w-3.5 h-3.5 text-indigo-700" />
            Expected vs. Actual Hours
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-lg sm:text-xl font-bold font-dm text-charcoal tabular-nums">
              {formatDurationMinutes(summary.totalActualMinutes)}
              <span className="text-xs font-normal text-muted">
                {' '}
                / {formatDurationMinutes(summary.totalExpectedMinutes)}
              </span>
            </span>
            <span className="text-[11px] font-mono font-bold text-forest tabular-nums">
              {summary.utilizationPct}%
            </span>
          </div>
        </div>

        <div
          data-testid="shift-kpi-alerts"
          className="rounded-xl bg-parchment/60 border border-gold/25 p-3.5 flex flex-col justify-between"
        >
          <span className="text-[11px] font-dm font-medium text-muted flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Overtime &amp; Late Alerts
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span
              className={`text-xl sm:text-2xl font-bold font-dm tabular-nums ${
                summary.overtimeCount + summary.lateCheckInCount > 0
                  ? 'text-amber-800'
                  : 'text-charcoal'
              }`}
            >
              {summary.overtimeCount + summary.lateCheckInCount}
            </span>
            <span className="text-[11px] font-dm font-semibold text-muted tabular-nums">
              {summary.overtimeCount} OT · {summary.lateCheckInCount} late
            </span>
          </div>
        </div>
      </div>

      {/* Main Content Split: Duration Chart + Live Check-In Roster */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Expected vs Actual Shift Duration Chart */}
        <div
          data-testid="shift-duration-comparison-chart"
          className="xl:col-span-5 rounded-xl border border-gold/20 bg-parchment/30 p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-dm font-bold text-charcoal uppercase tracking-wider">
                Expected vs. Actual Shift Duration (hrs)
              </h4>
              <p className="text-[11px] font-dm text-muted">
                Spot stations approaching shift cap or running overtime.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-dm font-semibold text-muted shrink-0">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-400 inline-block" />
                Expected
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#1E3D2F] inline-block" />
                Actual
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#C2410C] inline-block" />
                Overtime
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 8, right: 8, left: -18, bottom: 8 }}
                barGap={4}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: '#4A4A4A' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={42}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                  unit="h"
                  domain={[0, 'auto']}
                />
                <Tooltip
                  formatter={(value: number, label: string) => [
                    `${value} hrs`,
                    label === 'expectedHours' ? 'Expected Shift' : 'Actual Logged'
                  ]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #D4AF37',
                    fontSize: '11px'
                  }}
                />
                <Bar
                  dataKey="expectedHours"
                  name="expectedHours"
                  fill="#94A3B8"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                />
                <Bar dataKey="actualHours" name="actualHours" radius={[4, 4, 0, 0]} maxBarSize={18}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.memberId}
                      fill={entry.isOvertime ? '#C2410C' : '#1E3D2F'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Active Staff Check-Ins & Expected vs. Actual Roster */}
        <div className="xl:col-span-7 space-y-2.5">
          {filteredShifts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gold/40 bg-parchment/40 p-8 text-center">
              <CheckCircle2 className="w-7 h-7 text-forest/60 mx-auto mb-2" />
              <p className="text-xs font-dm font-semibold text-charcoal">
                No shifts match the selected filter.
              </p>
            </div>
          ) : (
            filteredShifts.map((shift) => {
              const stateStyle = SCHEDULE_STATE_BADGE[shift.metrics.scheduleState];
              const varianceAbs = Math.abs(shift.metrics.varianceMinutes);
              const varianceLabel = shift.metrics.isOvertime
                ? `+${formatDurationMinutes(varianceAbs)} OT`
                : shift.status === 'checked_out'
                ? `${shift.metrics.varianceMinutes >= 0 ? '+' : '-'}${formatDurationMinutes(
                    varianceAbs
                  )} diff`
                : `${formatDurationMinutes(shift.metrics.remainingMinutes)} left`;

              return (
                <div
                  key={shift.id}
                  data-testid={`shift-row-${shift.memberId}`}
                  className="rounded-xl border border-gold/25 bg-white hover:border-gold/50 transition-colors p-3.5 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                      <div className="px-2 py-1 rounded-lg bg-stone-900 text-white font-mono text-[10px] font-bold shrink-0">
                        {shift.memberId}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-dm font-bold text-charcoal truncate">
                            {shift.staffName}
                          </span>
                          <span
                            data-testid={`shift-status-${shift.memberId}`}
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-dm font-bold ${stateStyle.badgeClass}`}
                          >
                            {stateStyle.label}
                          </span>
                        </div>
                        <p className="text-[11px] font-dm text-muted truncate">
                          {DEPARTMENT_LABELS[shift.department]} · {shift.station || 'General Station'} ·{' '}
                          <span className="tabular-nums">
                            Sched {formatClockTime(shift.scheduledStartIso)} –{' '}
                            {formatClockTime(shift.scheduledEndIso)}
                          </span>
                          {shift.checkedInAt && (
                            <span className="text-forest font-semibold ml-1.5 tabular-nums">
                              · In at {formatClockTime(shift.checkedInAt)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Expected Duration Dropdown & Check-In/Break/Check-Out Controls */}
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <select
                        aria-label={`Expected shift duration for ${shift.staffName}`}
                        data-testid={`shift-duration-select-${shift.memberId}`}
                        value={shift.metrics.expectedMinutes}
                        onChange={(e) =>
                          handleExpectedDurationChange(shift, Number(e.target.value))
                        }
                        className="px-2 py-1.5 rounded-lg bg-parchment/80 border border-gold/30 text-[11px] font-dm font-semibold text-charcoal cursor-pointer tabular-nums"
                      >
                        <option value={240}>Exp: 4h</option>
                        <option value={360}>Exp: 6h</option>
                        <option value={480}>Exp: 8h</option>
                        <option value={540}>Exp: 9h</option>
                        <option value={600}>Exp: 10h</option>
                      </select>

                      {shift.status !== 'checked_in' && (
                        <button
                          type="button"
                          data-testid={`shift-checkin-btn-${shift.memberId}`}
                          onClick={() => handleCheckIn(shift)}
                          className="px-2.5 py-1.5 rounded-lg bg-forest hover:bg-forest/90 text-white text-[11px] font-dm font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <LogIn className="w-3 h-3" />
                          <span>{shift.status === 'on_break' ? 'Resume' : 'Check In'}</span>
                        </button>
                      )}

                      {shift.status === 'checked_in' && (
                        <button
                          type="button"
                          data-testid={`shift-break-btn-${shift.memberId}`}
                          onClick={() => handleStartBreak(shift)}
                          className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-[11px] font-dm font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Coffee className="w-3 h-3" />
                          <span>Break</span>
                        </button>
                      )}

                      {(shift.status === 'checked_in' || shift.status === 'on_break') && (
                        <button
                          type="button"
                          data-testid={`shift-checkout-btn-${shift.memberId}`}
                          onClick={() => handleCheckOut(shift)}
                          className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-charcoal border border-stone-300 text-[11px] font-dm font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <LogOut className="w-3 h-3" />
                          <span>Check Out</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expected vs Actual Duration Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-dm tabular-nums">
                      <span className="text-charcoal/80">
                        Actual:{' '}
                        <strong className="text-charcoal">
                          {formatDurationMinutes(shift.metrics.actualMinutes)}
                        </strong>{' '}
                        <span className="text-muted">
                          / Expected {formatDurationMinutes(shift.metrics.expectedMinutes)}
                        </span>
                      </span>
                      <span
                        data-testid={`shift-variance-${shift.memberId}`}
                        className={`font-bold ${
                          shift.metrics.isOvertime
                            ? 'text-amber-800'
                            : shift.metrics.isLateCheckIn
                            ? 'text-rose-700'
                            : 'text-forest'
                        }`}
                      >
                        {varianceLabel} ({shift.metrics.progressPct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-md bg-parchment overflow-hidden border border-gold/15">
                      <div
                        className={`h-full transition-all duration-300 ${
                          shift.metrics.isOvertime
                            ? 'bg-[#C2410C]'
                            : shift.status === 'on_break'
                            ? 'bg-sky-500'
                            : shift.status === 'checked_out'
                            ? 'bg-stone-400'
                            : 'bg-[#1E3D2F]'
                        }`}
                        style={{ width: `${shift.metrics.barWidthPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Staffing Optimization Recommendation */}
      <div
        data-testid="shift-optimization-insight"
        className={`rounded-xl border px-4 py-3 flex items-start sm:items-center gap-3 text-xs font-dm ${insightBannerClasses}`}
      >
        <Sparkles className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" />
        <div>
          <strong className="font-bold mr-1.5">Kitchen Staffing Insight:</strong>
          <span>{summary.optimizationInsight}</span>
        </div>
      </div>
    </section>
  );
};
