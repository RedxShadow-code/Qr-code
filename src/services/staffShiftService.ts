import { getStaffRoster } from './staffRosterService';
import {
  subscribeToStaffShifts,
  upsertStaffShiftInFirestore
} from './firebaseSyncService';
import {
  createDefaultShiftRosterFromStaff,
  type StaffDepartment,
  type StaffShiftRecord
} from '../utils/employeeShiftAnalytics';

const SHIFT_CACHE_KEY_PREFIX = 'shk_staff_shifts_v1_';

function getCacheKey(tenantId: string): string {
  return `${SHIFT_CACHE_KEY_PREFIX}${tenantId || 'sri-harivansh'}`;
}

export function getCachedStaffShifts(tenantId: string): StaffShiftRecord[] | null {
  try {
    const raw = localStorage.getItem(getCacheKey(tenantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCachedStaffShifts(tenantId: string, shifts: StaffShiftRecord[]): void {
  try {
    localStorage.setItem(getCacheKey(tenantId), JSON.stringify(shifts));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getOrSeedStaffShifts(
  tenantId: string,
  referenceNow?: Date | number | string
): StaffShiftRecord[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const cached = getCachedStaffShifts(safeTenant);
  if (cached && cached.length > 0) {
    return cached;
  }
  const staffRoster = getStaffRoster(safeTenant);
  const seeded = createDefaultShiftRosterFromStaff(safeTenant, staffRoster, referenceNow);
  saveCachedStaffShifts(safeTenant, seeded);
  return seeded;
}

function persistShiftNonBlocking(tenantId: string, shift: StaffShiftRecord): void {
  void upsertStaffShiftInFirestore(tenantId, shift).catch((err) => {
    console.warn('[StaffShiftService] Firestore sync skipped/deferred:', err);
  });
}

function safeMinutesBetween(startIso?: string, endMs: number = Date.now()): number {
  if (!startIso) return 0;
  const startMs = new Date(startIso).getTime();
  if (Number.isNaN(startMs) || endMs <= startMs) return 0;
  return Math.max(0, Math.round((endMs - startMs) / 60000));
}

function upsertIntoList(list: StaffShiftRecord[], updated: StaffShiftRecord): StaffShiftRecord[] {
  const idx = list.findIndex((item) => item.id === updated.id || item.memberId === updated.memberId);
  if (idx === -1) {
    return [...list, updated];
  }
  const next = [...list];
  next[idx] = updated;
  return next;
}

export function transitionShiftCheckIn(
  shift: StaffShiftRecord,
  actorName: string = 'Operations Manager',
  now: Date | number | string = new Date()
): StaffShiftRecord {
  const nowDate = new Date(now);
  const safeNowMs = Number.isNaN(nowDate.getTime()) ? Date.now() : nowDate.getTime();
  const nowIso = new Date(safeNowMs).toISOString();

  let nextBreakMinutes = Math.max(0, Math.round(Number(shift.breakMinutes) || 0));
  if (shift.status === 'on_break' && shift.breakStartedAt) {
    nextBreakMinutes += safeMinutesBetween(shift.breakStartedAt, safeNowMs);
  }

  const next: StaffShiftRecord = {
    ...shift,
    status: 'checked_in',
    actualMinutesLogged: Math.max(0, Math.round(Number(shift.actualMinutesLogged) || 0)),
    breakMinutes: Math.min(480, nextBreakMinutes),
    checkedInAt: nowIso,
    updatedAt: nowIso,
    updatedBy: actorName
  };
  delete next.checkedOutAt;
  delete next.breakStartedAt;
  return next;
}

export function transitionShiftBreak(
  shift: StaffShiftRecord,
  actorName: string = 'Operations Manager',
  now: Date | number | string = new Date()
): StaffShiftRecord {
  const nowDate = new Date(now);
  const safeNowMs = Number.isNaN(nowDate.getTime()) ? Date.now() : nowDate.getTime();
  const nowIso = new Date(safeNowMs).toISOString();

  let nextActualLogged = Math.max(0, Math.round(Number(shift.actualMinutesLogged) || 0));
  if (shift.status === 'checked_in' && shift.checkedInAt) {
    nextActualLogged += safeMinutesBetween(shift.checkedInAt, safeNowMs);
  }

  const next: StaffShiftRecord = {
    ...shift,
    status: 'on_break',
    actualMinutesLogged: Math.min(2880, nextActualLogged),
    breakStartedAt: nowIso,
    updatedAt: nowIso,
    updatedBy: actorName
  };
  delete next.checkedOutAt;
  return next;
}

export function transitionShiftCheckOut(
  shift: StaffShiftRecord,
  actorName: string = 'Operations Manager',
  now: Date | number | string = new Date()
): StaffShiftRecord {
  const nowDate = new Date(now);
  const safeNowMs = Number.isNaN(nowDate.getTime()) ? Date.now() : nowDate.getTime();
  const nowIso = new Date(safeNowMs).toISOString();

  let nextActualLogged = Math.max(0, Math.round(Number(shift.actualMinutesLogged) || 0));
  if (shift.status === 'checked_in' && shift.checkedInAt) {
    nextActualLogged += safeMinutesBetween(shift.checkedInAt, safeNowMs);
  }

  let nextBreakMinutes = Math.max(0, Math.round(Number(shift.breakMinutes) || 0));
  if (shift.status === 'on_break' && shift.breakStartedAt) {
    nextBreakMinutes += safeMinutesBetween(shift.breakStartedAt, safeNowMs);
  }

  const next: StaffShiftRecord = {
    ...shift,
    status: 'checked_out',
    actualMinutesLogged: Math.min(2880, nextActualLogged),
    breakMinutes: Math.min(480, nextBreakMinutes),
    checkedOutAt: nowIso,
    updatedAt: nowIso,
    updatedBy: actorName
  };
  delete next.breakStartedAt;
  return next;
}

export function transitionShiftExpectedDuration(
  shift: StaffShiftRecord,
  expectedMinutes: number,
  actorName: string = 'Operations Manager',
  now: Date | number | string = new Date()
): StaffShiftRecord {
  const clampedExpected = Math.max(60, Math.min(720, Math.round(Number(expectedMinutes) || 480)));
  const nowDate = new Date(now);
  const nowIso = (Number.isNaN(nowDate.getTime()) ? new Date() : nowDate).toISOString();

  const startMs = new Date(shift.scheduledStartIso).getTime();
  const safeStartMs = Number.isNaN(startMs) ? Date.now() : startMs;
  const scheduledEndIso = new Date(safeStartMs + clampedExpected * 60000).toISOString();

  return {
    ...shift,
    expectedMinutes: clampedExpected,
    scheduledEndIso,
    updatedAt: nowIso,
    updatedBy: actorName
  };
}

export function checkInStaffShift(
  tenantId: string,
  currentShifts: StaffShiftRecord[],
  shift: StaffShiftRecord,
  actorName?: string,
  now?: Date | number | string
): StaffShiftRecord[] {
  const updated = transitionShiftCheckIn(shift, actorName, now);
  const nextList = upsertIntoList(currentShifts, updated);
  saveCachedStaffShifts(tenantId, nextList);
  persistShiftNonBlocking(tenantId, updated);
  return nextList;
}

export function startStaffBreak(
  tenantId: string,
  currentShifts: StaffShiftRecord[],
  shift: StaffShiftRecord,
  actorName?: string,
  now?: Date | number | string
): StaffShiftRecord[] {
  const updated = transitionShiftBreak(shift, actorName, now);
  const nextList = upsertIntoList(currentShifts, updated);
  saveCachedStaffShifts(tenantId, nextList);
  persistShiftNonBlocking(tenantId, updated);
  return nextList;
}

export function checkOutStaffShift(
  tenantId: string,
  currentShifts: StaffShiftRecord[],
  shift: StaffShiftRecord,
  actorName?: string,
  now?: Date | number | string
): StaffShiftRecord[] {
  const updated = transitionShiftCheckOut(shift, actorName, now);
  const nextList = upsertIntoList(currentShifts, updated);
  saveCachedStaffShifts(tenantId, nextList);
  persistShiftNonBlocking(tenantId, updated);
  return nextList;
}

export function updateExpectedShiftDuration(
  tenantId: string,
  currentShifts: StaffShiftRecord[],
  shift: StaffShiftRecord,
  expectedMinutes: number,
  actorName?: string,
  now?: Date | number | string
): StaffShiftRecord[] {
  const updated = transitionShiftExpectedDuration(shift, expectedMinutes, actorName, now);
  const nextList = upsertIntoList(currentShifts, updated);
  saveCachedStaffShifts(tenantId, nextList);
  persistShiftNonBlocking(tenantId, updated);
  return nextList;
}

export interface CreateManualShiftInput {
  staffName: string;
  memberId: string;
  department: StaffDepartment;
  station?: string;
  expectedMinutes: number;
  startImmediately?: boolean;
}

export function createManualStaffShift(
  tenantId: string,
  currentShifts: StaffShiftRecord[],
  input: CreateManualShiftInput,
  actorName: string = 'Operations Manager',
  now: Date | number | string = new Date()
): StaffShiftRecord[] {
  const safeTenant = tenantId || 'sri-harivansh';
  const nowDate = new Date(now);
  const safeNowMs = Number.isNaN(nowDate.getTime()) ? Date.now() : nowDate.getTime();
  const nowIso = new Date(safeNowMs).toISOString();
  const safeMemberId = input.memberId.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || `STF-${Math.floor(100 + Math.random() * 900)}`;
  const clampedExpected = Math.max(60, Math.min(720, Math.round(Number(input.expectedMinutes) || 480)));
  const shiftId = `shift_${safeTenant}_${safeMemberId}_${safeNowMs}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);

  const newShift: StaffShiftRecord = {
    id: shiftId,
    tenantId: safeTenant,
    memberId: safeMemberId,
    staffName: input.staffName.trim(),
    department: input.department,
    station: (input.station || 'Kitchen Support Station').trim(),
    shiftLabel: `Custom Shift (${Math.round(clampedExpected / 60)}h)`,
    expectedMinutes: clampedExpected,
    actualMinutesLogged: 0,
    breakMinutes: 0,
    status: input.startImmediately ? 'checked_in' : 'scheduled',
    scheduledStartIso: nowIso,
    scheduledEndIso: new Date(safeNowMs + clampedExpected * 60000).toISOString(),
    updatedAt: nowIso,
    updatedBy: actorName
  };

  if (input.startImmediately) {
    newShift.checkedInAt = nowIso;
  }

  const nextList = [...currentShifts, newShift];
  saveCachedStaffShifts(safeTenant, nextList);
  persistShiftNonBlocking(safeTenant, newShift);
  return nextList;
}

export { subscribeToStaffShifts };
