import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  calculateShiftDurationMetrics,
  formatDurationMinutes,
  summarizeShiftRoster,
  type StaffShiftRecord
} from '../utils/employeeShiftAnalytics';
import {
  transitionShiftBreak,
  transitionShiftCheckIn,
  transitionShiftCheckOut,
  transitionShiftExpectedDuration
} from '../services/staffShiftService';
import { EmployeeShiftTrackerWidget } from '../components/manager/EmployeeShiftTrackerWidget';

vi.mock('recharts', async () => {
  const actual = await vi.importActual<typeof import('recharts')>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 240 }}>{children}</div>
    )
  };
});

const REF_NOW = new Date('2026-11-25T16:00:00.000Z');

const SAMPLE_SHIFTS: StaffShiftRecord[] = [
  {
    id: 'shift_chef_govind',
    tenantId: 'sri-harivansh',
    memberId: 'KTC-402',
    staffName: 'Chef Govind Maharaj',
    role: 'kitchen',
    department: 'kitchen',
    station: 'Hot Line & Thali Pass',
    shiftLabel: 'All-Day Kitchen Lead (8h)',
    expectedMinutes: 480,
    actualMinutesLogged: 0,
    breakMinutes: 20,
    status: 'checked_in',
    scheduledStartIso: '2026-11-25T09:00:00.000Z',
    scheduledEndIso: '2026-11-25T17:00:00.000Z',
    checkedInAt: '2026-11-25T09:00:00.000Z', // 7h (420m) active by 16:00Z
    updatedAt: '2026-11-25T16:00:00.000Z'
  },
  {
    id: 'shift_sous_bikram',
    tenantId: 'sri-harivansh',
    memberId: 'KTC-408',
    staffName: 'Chef Bikram Negi',
    role: 'kitchen',
    department: 'kitchen',
    station: 'Tandoor & Breads',
    shiftLabel: 'Morning Prep & Lunch (6h)',
    expectedMinutes: 360,
    actualMinutesLogged: 0,
    breakMinutes: 15,
    status: 'checked_in',
    scheduledStartIso: '2026-11-25T09:20:00.000Z',
    scheduledEndIso: '2026-11-25T15:20:00.000Z',
    checkedInAt: '2026-11-25T09:20:00.000Z', // 400m active -> +40m OT
    updatedAt: '2026-11-25T16:00:00.000Z'
  },
  {
    id: 'shift_waiter_arjun',
    tenantId: 'sri-harivansh',
    memberId: 'SRV-505',
    staffName: 'Arjun Kumar',
    role: 'waiter',
    department: 'floor',
    station: 'Main Dining Floor',
    shiftLabel: 'Evening Dining Service (8h)',
    expectedMinutes: 480,
    actualMinutesLogged: 0,
    breakMinutes: 0,
    status: 'scheduled',
    scheduledStartIso: '2026-11-25T15:30:00.000Z', // 30m past start -> Late check-in
    scheduledEndIso: '2026-11-25T23:30:00.000Z',
    updatedAt: '2026-11-25T16:00:00.000Z'
  },
  {
    id: 'shift_cashier_pooja',
    tenantId: 'sri-harivansh',
    memberId: 'CSH-201',
    staffName: 'Pooja Patel',
    role: 'cashier',
    department: 'cashier',
    station: 'Billing & Settlement Desk',
    shiftLabel: 'Split Shift Desk (6h)',
    expectedMinutes: 360,
    actualMinutesLogged: 210,
    breakMinutes: 15,
    status: 'on_break',
    scheduledStartIso: '2026-11-25T12:00:00.000Z',
    scheduledEndIso: '2026-11-25T18:00:00.000Z',
    breakStartedAt: '2026-11-25T15:45:00.000Z',
    updatedAt: '2026-11-25T16:00:00.000Z'
  }
];

describe('Employee Shift Tracker Analytics & Service Transitions', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('computes expected vs actual shift durations, overtime variance, and late check-ins accurately', () => {
    const { enrichedShifts, summary } = summarizeShiftRoster(SAMPLE_SHIFTS, REF_NOW);

    const govind = enrichedShifts.find((s) => s.memberId === 'KTC-402')!;
    expect(govind.metrics.actualMinutes).toBe(420);
    expect(govind.metrics.expectedMinutes).toBe(480);
    expect(govind.metrics.remainingMinutes).toBe(60);
    expect(govind.metrics.isOvertime).toBe(false);
    expect(govind.metrics.scheduleState).toBe('on_track');

    const bikram = enrichedShifts.find((s) => s.memberId === 'KTC-408')!;
    expect(bikram.metrics.actualMinutes).toBe(400);
    expect(bikram.metrics.expectedMinutes).toBe(360);
    expect(bikram.metrics.varianceMinutes).toBe(40);
    expect(bikram.metrics.isOvertime).toBe(true);
    expect(bikram.metrics.scheduleState).toBe('overtime');

    const arjun = enrichedShifts.find((s) => s.memberId === 'SRV-505')!;
    expect(arjun.metrics.isLateCheckIn).toBe(true);
    expect(arjun.metrics.scheduleState).toBe('late_checkin');

    const pooja = enrichedShifts.find((s) => s.memberId === 'CSH-201')!;
    expect(pooja.metrics.actualMinutes).toBe(210);
    expect(pooja.metrics.scheduleState).toBe('on_break');

    expect(summary.activeCheckedInCount).toBe(2);
    expect(summary.onBreakCount).toBe(1);
    expect(summary.kitchenActiveCount).toBe(2);
    expect(summary.kitchenPlannedCount).toBe(2);
    expect(summary.overtimeCount).toBe(1);
    expect(summary.lateCheckInCount).toBe(1);
    expect(summary.optimizationSeverity).toBe('alert');
    expect(formatDurationMinutes(400)).toBe('6h 40m');
  });

  it('handles Check-In -> Break -> Resume -> Check-Out transitions without losing worked minutes', () => {
    const startShift: StaffShiftRecord = {
      ...SAMPLE_SHIFTS[2], // scheduled Arjun
      scheduledStartIso: '2026-11-25T16:00:00.000Z',
      scheduledEndIso: '2026-11-26T00:00:00.000Z'
    };

    const checkedIn = transitionShiftCheckIn(startShift, 'Manager', '2026-11-25T16:00:00.000Z');
    expect(checkedIn.status).toBe('checked_in');
    expect(checkedIn.checkedInAt).toBe('2026-11-25T16:00:00.000Z');

    // Break after 2 hours (120m worked)
    const onBreak = transitionShiftBreak(checkedIn, 'Manager', '2026-11-25T18:00:00.000Z');
    expect(onBreak.status).toBe('on_break');
    expect(onBreak.actualMinutesLogged).toBe(120);

    // Resume after 20m break
    const resumed = transitionShiftCheckIn(onBreak, 'Manager', '2026-11-25T18:20:00.000Z');
    expect(resumed.status).toBe('checked_in');
    expect(resumed.breakMinutes).toBe(20);
    expect(resumed.actualMinutesLogged).toBe(120);

    // Check out 90m later -> total actual worked = 210m
    const checkedOut = transitionShiftCheckOut(resumed, 'Manager', '2026-11-25T19:50:00.000Z');
    expect(checkedOut.status).toBe('checked_out');
    expect(checkedOut.actualMinutesLogged).toBe(210);

    const metrics = calculateShiftDurationMetrics(checkedOut, '2026-11-25T20:00:00.000Z');
    expect(metrics.actualMinutes).toBe(210);

    const updatedDuration = transitionShiftExpectedDuration(checkedIn, 540, 'Manager', REF_NOW);
    expect(updatedDuration.expectedMinutes).toBe(540);
  });

  it('renders the Employee Shift Tracker widget and supports interactive check-ins, filters, duration updates, and adding shifts', () => {
    render(
      <EmployeeShiftTrackerWidget
        tenantId="sri-harivansh"
        shifts={SAMPLE_SHIFTS}
        referenceNow={REF_NOW}
      />
    );

    expect(screen.getByTestId('employee-shift-tracker-widget')).toBeInTheDocument();
    expect(screen.getByText('Employee Shift Tracker')).toBeInTheDocument();
    expect(screen.getByTestId('shift-duration-comparison-chart')).toBeInTheDocument();

    // KPI Active Check-Ins = 2
    expect(screen.getByTestId('shift-kpi-active')).toHaveTextContent('2');
    expect(screen.getByTestId('shift-kpi-kitchen')).toHaveTextContent('2/2');

    // Overtime badge shown on KTC-408
    expect(screen.getByTestId('shift-status-KTC-408')).toHaveTextContent('Overtime');
    expect(screen.getByTestId('shift-variance-KTC-408')).toHaveTextContent('+40m OT');

    // Late Check-In badge shown on SRV-505
    expect(screen.getByTestId('shift-status-SRV-505')).toHaveTextContent('Late Check-In');

    // Filter to Kitchen Line only -> hides SRV-505 & CSH-201
    fireEvent.click(screen.getByTestId('shift-filter-kitchen'));
    expect(screen.getByTestId('shift-row-KTC-402')).toBeInTheDocument();
    expect(screen.queryByTestId('shift-row-SRV-505')).not.toBeInTheDocument();

    // Switch back to All Staff
    fireEvent.click(screen.getByTestId('shift-filter-all'));
    expect(screen.getByTestId('shift-row-SRV-505')).toBeInTheDocument();
  });

  it('updates stateful shifts when clicking Check In, Expected Duration, and Schedule Shift controls', () => {
    const ControlledWrapper: React.FC = () => {
      const [shifts, setShifts] = React.useState<StaffShiftRecord[]>(SAMPLE_SHIFTS);
      return (
        <EmployeeShiftTrackerWidget
          tenantId="sri-harivansh"
          shifts={shifts}
          onShiftsChange={setShifts}
          referenceNow={REF_NOW}
        />
      );
    };

    render(<ControlledWrapper />);

    // Check in Arjun (SRV-505) -> moves Active Check-Ins from 2 to 3 & resolves late check-in
    fireEvent.click(screen.getByTestId('shift-checkin-btn-SRV-505'));
    expect(screen.getByTestId('shift-status-SRV-505')).toHaveTextContent('Checked In');
    expect(screen.getByTestId('shift-kpi-active')).toHaveTextContent('3');

    // Extend Bikram (KTC-408) expected shift duration from 6h to 8h (480m) -> resolves OT
    fireEvent.change(screen.getByTestId('shift-duration-select-KTC-408'), {
      target: { value: '480' }
    });
    expect(screen.getByTestId('shift-status-KTC-408')).toHaveTextContent('Checked In');
    expect(screen.getByTestId('shift-variance-KTC-408')).toHaveTextContent('1h 20m left');

    // Open Add Shift form and schedule a new Tandoor Chef checked in immediately
    fireEvent.click(screen.getByTestId('shift-add-toggle-btn'));
    fireEvent.change(screen.getByTestId('shift-input-name'), {
      target: { value: 'Chef Meera Nair' }
    });
    fireEvent.change(screen.getByTestId('shift-input-member-id'), {
      target: { value: 'KTC-499' }
    });
    fireEvent.click(screen.getByTestId('shift-submit-btn'));

    expect(screen.getByTestId('shift-row-KTC-499')).toBeInTheDocument();
    expect(screen.getByTestId('shift-kpi-kitchen')).toHaveTextContent('3/3');
  });
});
