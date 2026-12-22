import type { StaffMember, StaffPanelRole } from '../services/staffRosterService';

export type ShiftStatus = 'checked_in' | 'on_break' | 'checked_out' | 'scheduled';
export type StaffDepartment = 'kitchen' | 'floor' | 'dispatch' | 'cashier' | 'management';

export interface StaffShiftRecord {
  id: string;
  tenantId: string;
  memberId: string;
  staffName: string;
  role?: StaffPanelRole | string;
  department: StaffDepartment;
  station?: string;
  shiftLabel?: string;
  expectedMinutes: number;
  actualMinutesLogged?: number;
  breakMinutes?: number;
  status: ShiftStatus;
  scheduledStartIso: string;
  scheduledEndIso: string;
  checkedInAt?: string;
  checkedOutAt?: string;
  breakStartedAt?: string;
  updatedAt: string;
  updatedBy?: string;
}

export type ShiftScheduleState =
  | 'on_track'
  | 'overtime'
  | 'late_checkin'
  | 'on_break'
  | 'completed'
  | 'upcoming';

export interface ShiftDurationMetrics {
  expectedMinutes: number;
  actualMinutes: number;
  elapsedExpectedMinutes: number;
  varianceMinutes: number;
  remainingMinutes: number;
  progressPct: number;
  barWidthPct: number;
  isOvertime: boolean;
  isLateCheckIn: boolean;
  scheduleState: ShiftScheduleState;
}

export interface StaffShiftWithMetrics extends StaffShiftRecord {
  metrics: ShiftDurationMetrics;
}

export interface ShiftSummaryStats {
  totalShifts: number;
  activeCheckedInCount: number;
  onBreakCount: number;
  scheduledCount: number;
  completedCount: number;
  kitchenActiveCount: number;
  kitchenPlannedCount: number;
  floorActiveCount: number;
  overtimeCount: number;
  lateCheckInCount: number;
  totalExpectedMinutes: number;
  totalActualMinutes: number;
  utilizationPct: number;
  optimizationInsight: string;
  optimizationSeverity: 'healthy' | 'attention' | 'alert';
}

export function formatDurationMinutes(totalMinutes: number): string {
  const safeMins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hrs = Math.floor(safeMins / 60);
  const mins = safeMins % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatClockTime(isoString?: string): string {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function mapRoleToDepartment(role?: string): {
  department: StaffDepartment;
  defaultStation: string;
} {
  switch (role) {
    case 'kitchen':
      return { department: 'kitchen', defaultStation: 'Hot Line & Curry Prep' };
    case 'dispatch':
      return { department: 'dispatch', defaultStation: 'Kitchen Pass & Expediting' };
    case 'cashier':
      return { department: 'cashier', defaultStation: 'Billing & Settlement Desk' };
    case 'waiter':
      return { department: 'floor', defaultStation: 'Main Dining Floor' };
    case 'manager':
    case 'owner':
      return { department: 'management', defaultStation: 'Floor & Kitchen Supervision' };
    default:
      return { department: 'floor', defaultStation: 'Service Support' };
  }
}

export function calculateShiftDurationMetrics(
  shift: StaffShiftRecord,
  referenceNow?: Date | number | string
): ShiftDurationMetrics {
  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNowMs = Number.isNaN(nowDate.getTime()) ? Date.now() : nowDate.getTime();

  const expectedMinutes = Math.max(15, Math.round(Number(shift.expectedMinutes) || 480));
  const baseLogged = Math.max(0, Math.round(Number(shift.actualMinutesLogged) || 0));

  let actualMinutes = baseLogged;

  if (shift.status === 'checked_in' && shift.checkedInAt) {
    const checkInMs = new Date(shift.checkedInAt).getTime();
    if (!Number.isNaN(checkInMs) && safeNowMs >= checkInMs) {
      actualMinutes = baseLogged + Math.round((safeNowMs - checkInMs) / 60000);
    }
  } else if (shift.status === 'checked_out' && actualMinutes === 0 && shift.checkedInAt && shift.checkedOutAt) {
    const startMs = new Date(shift.checkedInAt).getTime();
    const endMs = new Date(shift.checkedOutAt).getTime();
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs) {
      actualMinutes = Math.round((endMs - startMs) / 60000);
    }
  }

  const schedStartMs = new Date(shift.scheduledStartIso).getTime();
  let elapsedExpectedMinutes = 0;
  if (!Number.isNaN(schedStartMs) && safeNowMs > schedStartMs) {
    elapsedExpectedMinutes = Math.min(
      expectedMinutes,
      Math.round((safeNowMs - schedStartMs) / 60000)
    );
  }

  const varianceMinutes = actualMinutes - expectedMinutes;
  const remainingMinutes = Math.max(0, expectedMinutes - actualMinutes);
  const progressPct = Math.min(150, Math.round((actualMinutes / expectedMinutes) * 100));
  const barWidthPct = Math.min(100, progressPct);
  const isOvertime = actualMinutes > expectedMinutes;
  const isLateCheckIn =
    shift.status === 'scheduled' &&
    !Number.isNaN(schedStartMs) &&
    safeNowMs > schedStartMs + 10 * 60000;

  let scheduleState: ShiftScheduleState = 'on_track';
  if (shift.status === 'checked_out') {
    scheduleState = 'completed';
  } else if (shift.status === 'on_break') {
    scheduleState = 'on_break';
  } else if (isOvertime) {
    scheduleState = 'overtime';
  } else if (isLateCheckIn) {
    scheduleState = 'late_checkin';
  } else if (shift.status === 'scheduled') {
    scheduleState = 'upcoming';
  }

  return {
    expectedMinutes,
    actualMinutes,
    elapsedExpectedMinutes,
    varianceMinutes,
    remainingMinutes,
    progressPct,
    barWidthPct,
    isOvertime,
    isLateCheckIn,
    scheduleState
  };
}

export function summarizeShiftRoster(
  shifts: StaffShiftRecord[],
  referenceNow?: Date | number | string
): {
  enrichedShifts: StaffShiftWithMetrics[];
  summary: ShiftSummaryStats;
} {
  const enrichedShifts: StaffShiftWithMetrics[] = (shifts || []).map((shift) => ({
    ...shift,
    metrics: calculateShiftDurationMetrics(shift, referenceNow)
  }));

  let activeCheckedInCount = 0;
  let onBreakCount = 0;
  let scheduledCount = 0;
  let completedCount = 0;
  let kitchenActiveCount = 0;
  let kitchenPlannedCount = 0;
  let floorActiveCount = 0;
  let overtimeCount = 0;
  let lateCheckInCount = 0;
  let totalExpectedMinutes = 0;
  let totalActualMinutes = 0;

  enrichedShifts.forEach((s) => {
    totalExpectedMinutes += s.metrics.expectedMinutes;
    totalActualMinutes += s.metrics.actualMinutes;

    const isKitchenGroup = s.department === 'kitchen' || s.department === 'dispatch';
    if (isKitchenGroup) kitchenPlannedCount += 1;

    if (s.status === 'checked_in') {
      activeCheckedInCount += 1;
      if (isKitchenGroup) kitchenActiveCount += 1;
      if (s.department === 'floor' || s.department === 'cashier') floorActiveCount += 1;
    } else if (s.status === 'on_break') {
      onBreakCount += 1;
    } else if (s.status === 'scheduled') {
      scheduledCount += 1;
    } else if (s.status === 'checked_out') {
      completedCount += 1;
    }

    if (s.metrics.isOvertime && s.status !== 'checked_out') {
      overtimeCount += 1;
    }
    if (s.metrics.isLateCheckIn) {
      lateCheckInCount += 1;
    }
  });

  const utilizationPct =
    totalExpectedMinutes > 0
      ? Math.min(150, Math.round((totalActualMinutes / totalExpectedMinutes) * 100))
      : 0;

  let optimizationInsight =
    'Kitchen line and dining floor staffing are balanced against scheduled shift durations.';
  let optimizationSeverity: ShiftSummaryStats['optimizationSeverity'] = 'healthy';

  if (lateCheckInCount > 0) {
    optimizationSeverity = 'alert';
    optimizationInsight = `${lateCheckInCount} scheduled ${
      lateCheckInCount === 1 ? 'staff member has' : 'staff members have'
    } passed shift start time without checking in. Reassign station cover or confirm arrival.`;
  } else if (kitchenActiveCount === 0 && kitchenPlannedCount > 0) {
    optimizationSeverity = 'alert';
    optimizationInsight =
      'No kitchen or pass staff currently checked in. Check in scheduled kitchen leads before rush tickets arrive.';
  } else if (overtimeCount > 0) {
    optimizationSeverity = 'attention';
    optimizationInsight = `${overtimeCount} active ${
      overtimeCount === 1 ? 'employee has' : 'employees have'
    } exceeded expected shift duration. Consider handover to incoming shift crew.`;
  } else if (kitchenActiveCount < 2 && kitchenPlannedCount >= 2) {
    optimizationSeverity = 'attention';
    optimizationInsight =
      'Kitchen line has fewer than 2 active stations checked in. Prepare dinner shift check-ins ahead of peak dining rush.';
  }

  return {
    enrichedShifts,
    summary: {
      totalShifts: enrichedShifts.length,
      activeCheckedInCount,
      onBreakCount,
      scheduledCount,
      completedCount,
      kitchenActiveCount,
      kitchenPlannedCount,
      floorActiveCount,
      overtimeCount,
      lateCheckInCount,
      totalExpectedMinutes,
      totalActualMinutes,
      utilizationPct,
      optimizationInsight,
      optimizationSeverity
    }
  };
}

/**
 * Generates an operational daily shift schedule anchored to the current tenant's real staff roster.
 */
export function createDefaultShiftRosterFromStaff(
  tenantId: string,
  staffRoster: StaffMember[],
  referenceNow?: Date | number | string
): StaffShiftRecord[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const nowDate = referenceNow ? new Date(referenceNow) : new Date();
  const safeNow = Number.isNaN(nowDate.getTime()) ? new Date() : nowDate;
  const nowMs = safeNow.getTime();
  const nowIso = safeNow.toISOString();

  const operationalMembers = (staffRoster || []).filter(
    (m) => m.status === 'active' && m.role !== 'super-admin'
  );

  const shifts: StaffShiftRecord[] = [];

  operationalMembers.forEach((member, idx) => {
    const { department, defaultStation } = mapRoleToDepartment(member.role);

    if (member.role === 'kitchen') {
      // Active head chef who is nearing shift completion (7h 15m logged vs 8h expected)
      const startMs = nowMs - 435 * 60000;
      const endMs = startMs + 480 * 60000;
      shifts.push({
        id: `shift_${safeTenant}_${member.memberId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        tenantId: safeTenant,
        memberId: member.memberId,
        staffName: member.name,
        role: member.role,
        department: 'kitchen',
        station: 'Hot Line & Thali Pass',
        shiftLabel: 'All-Day Kitchen Lead (8h)',
        expectedMinutes: 480,
        actualMinutesLogged: 0,
        breakMinutes: 20,
        status: 'checked_in',
        scheduledStartIso: new Date(startMs).toISOString(),
        scheduledEndIso: new Date(endMs).toISOString(),
        checkedInAt: new Date(startMs).toISOString(),
        updatedAt: nowIso,
        updatedBy: 'System Roster Sync'
      });
    } else if (member.role === 'dispatch') {
      // Active kitchen expediter currently checked in (5h 20m active vs 8h expected)
      const startMs = nowMs - 320 * 60000;
      const endMs = startMs + 480 * 60000;
      shifts.push({
        id: `shift_${safeTenant}_${member.memberId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        tenantId: safeTenant,
        memberId: member.memberId,
        staffName: member.name,
        role: member.role,
        department: 'dispatch',
        station: 'Expediting & Runner Pass',
        shiftLabel: 'Lunch–Dinner Bridge (8h)',
        expectedMinutes: 480,
        actualMinutesLogged: 0,
        breakMinutes: 0,
        status: 'checked_in',
        scheduledStartIso: new Date(startMs).toISOString(),
        scheduledEndIso: new Date(endMs).toISOString(),
        checkedInAt: new Date(startMs).toISOString(),
        updatedAt: nowIso,
        updatedBy: 'System Roster Sync'
      });
    } else if (member.role === 'manager') {
      // Active floor & shift manager checked in
      const startMs = nowMs - 285 * 60000;
      const endMs = startMs + 540 * 60000;
      shifts.push({
        id: `shift_${safeTenant}_${member.memberId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        tenantId: safeTenant,
        memberId: member.memberId,
        staffName: member.name,
        role: member.role,
        department: 'management',
        station: defaultStation,
        shiftLabel: 'Shift Supervisor (9h)',
        expectedMinutes: 540,
        actualMinutesLogged: 0,
        breakMinutes: 15,
        status: 'checked_in',
        scheduledStartIso: new Date(startMs).toISOString(),
        scheduledEndIso: new Date(endMs).toISOString(),
        checkedInAt: new Date(startMs).toISOString(),
        updatedAt: nowIso,
        updatedBy: 'System Roster Sync'
      });
    } else if (member.role === 'waiter') {
      // Floor waiter currently on short break with 4h 10m logged out of 8h
      const startMs = nowMs - 265 * 60000;
      const endMs = startMs + 480 * 60000;
      shifts.push({
        id: `shift_${safeTenant}_${member.memberId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        tenantId: safeTenant,
        memberId: member.memberId,
        staffName: member.name,
        role: member.role,
        department: 'floor',
        station: 'Main Dining Tables 01–10',
        shiftLabel: 'Floor Service Shift (8h)',
        expectedMinutes: 480,
        actualMinutesLogged: 250,
        breakMinutes: 15,
        status: 'on_break',
        scheduledStartIso: new Date(startMs).toISOString(),
        scheduledEndIso: new Date(endMs).toISOString(),
        checkedInAt: new Date(startMs).toISOString(),
        breakStartedAt: new Date(nowMs - 15 * 60000).toISOString(),
        updatedAt: nowIso,
        updatedBy: 'System Roster Sync'
      });
    } else if (member.role === 'cashier') {
      // Upcoming/late scheduled cashier for evening counter coverage
      const startMs = nowMs - 20 * 60000;
      const endMs = startMs + 360 * 60000;
      shifts.push({
        id: `shift_${safeTenant}_${member.memberId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        tenantId: safeTenant,
        memberId: member.memberId,
        staffName: member.name,
        role: member.role,
        department: 'cashier',
        station: defaultStation,
        shiftLabel: 'Evening Counter (6h)',
        expectedMinutes: 360,
        actualMinutesLogged: 0,
        breakMinutes: 0,
        status: 'scheduled',
        scheduledStartIso: new Date(startMs).toISOString(),
        scheduledEndIso: new Date(endMs).toISOString(),
        updatedAt: nowIso,
        updatedBy: 'System Roster Sync'
      });
    } else if (member.role !== 'owner' || idx < 6) {
      // Secondary or owner oversight shift completed earlier
      const startMs = nowMs - 510 * 60000;
      const endMs = startMs + 360 * 60000;
      shifts.push({
        id: `shift_${safeTenant}_${member.memberId}`.replace(/[^a-zA-Z0-9_-]/g, '_'),
        tenantId: safeTenant,
        memberId: member.memberId,
        staffName: member.name,
        role: member.role,
        department,
        station: defaultStation,
        shiftLabel: 'Morning Prep Audit (6h)',
        expectedMinutes: 360,
        actualMinutesLogged: 345,
        breakMinutes: 0,
        status: 'checked_out',
        scheduledStartIso: new Date(startMs).toISOString(),
        scheduledEndIso: new Date(endMs).toISOString(),
        checkedInAt: new Date(startMs).toISOString(),
        checkedOutAt: new Date(nowMs - 165 * 60000).toISOString(),
        updatedAt: nowIso,
        updatedBy: 'System Roster Sync'
      });
    }
  });

  // Add an active Tandoor / Sous Chef kitchen prep line shift running slightly overtime (6h 25m vs 6h expected)
  const sousId = `shift_${safeTenant}_KTC_SOUS`.replace(/[^a-zA-Z0-9_-]/g, '_');
  if (!shifts.some((s) => s.id === sousId)) {
    const startMs = nowMs - 385 * 60000;
    const endMs = startMs + 360 * 60000;
    shifts.splice(1, 0, {
      id: sousId,
      tenantId: safeTenant,
      memberId: 'KTC-408',
      staffName: 'Chef Devendra (Tandoor & Rotis)',
      role: 'kitchen',
      department: 'kitchen',
      station: 'Tandoor & Bread Station',
      shiftLabel: 'Lunch Prep Split (6h)',
      expectedMinutes: 360,
      actualMinutesLogged: 0,
      breakMinutes: 0,
      status: 'checked_in',
      scheduledStartIso: new Date(startMs).toISOString(),
      scheduledEndIso: new Date(endMs).toISOString(),
      checkedInAt: new Date(startMs).toISOString(),
      updatedAt: nowIso,
      updatedBy: 'System Roster Sync'
    });
  }

  return shifts;
}
