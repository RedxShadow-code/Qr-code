import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  UtensilsCrossed,
  ListChecks,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { TableBooking, useMenu } from '../../context/MenuContext';

const STATUS_BADGE_MAP: Record<TableBooking['status'], { label: string; className: string }> = {
  confirmed: { label: 'Confirmed', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  waitlisted: { label: 'Waitlisted', className: 'bg-amber-50 text-amber-800 border-amber-200' },
  seated: { label: 'Seated', className: 'bg-sky-50 text-sky-800 border-sky-200' },
  completed: { label: 'Completed', className: 'bg-slate-100 text-slate-700 border-slate-200' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export const ReservationsTab: React.FC = () => {
  const {
    tableBookings,
    updateBookingStatus,
    assignBookingTable,
    deleteBooking,
    floors,
    activeTenant,
  } = useMenu();

  const [statusFilter, setStatusFilter] = useState<'all' | TableBooking['status']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [tableSelectionByBooking, setTableSelectionByBooking] = useState<Record<string, string>>({});

  const availableTables = useMemo(() => {
    const list = floors.flatMap((floor) =>
      floor.tables.map((t) => ({
        table: t,
        floorName: floor.name,
      }))
    );
    return list;
  }, [floors]);

  const counts = useMemo(() => {
    const summary = {
      all: tableBookings.length,
      confirmed: 0,
      waitlisted: 0,
      seated: 0,
      completed: 0,
      cancelled: 0,
    };
    tableBookings.forEach((b) => {
      if (b.status in summary) {
        summary[b.status] += 1;
      }
    });
    return summary;
  }, [tableBookings]);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tableBookings.filter((booking) => {
      if (statusFilter !== 'all' && booking.status !== statusFilter) return false;
      if (!q) return true;
      return (
        booking.name.toLowerCase().includes(q) ||
        booking.phone.toLowerCase().includes(q) ||
        booking.id.toLowerCase().includes(q) ||
        (booking.seatingArea || '').toLowerCase().includes(q) ||
        (booking.assignedTable || '').toLowerCase().includes(q)
      );
    });
  }, [tableBookings, statusFilter, searchQuery]);

  const handleAssignAndSeat = (booking: TableBooking) => {
    const fallbackTable = availableTables[0]?.table || '01';
    const selectedTable =
      tableSelectionByBooking[booking.id] || booking.assignedTable || fallbackTable;
    assignBookingTable(booking.id, selectedTable, true);
  };

  return (
    <div className="space-y-6" data-testid="reservations-desk-tab">
      {/* KPI Header */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-slate-500">
            Total Bookings
          </span>
          <div className="text-2xl font-yatra text-slate-900 tabular-nums">{counts.all}</div>
          <p className="text-[11px] font-dm text-slate-500">{activeTenant?.name}</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-emerald-700">
            Confirmed Upcoming
          </span>
          <div className="text-2xl font-yatra text-emerald-700 tabular-nums">{counts.confirmed}</div>
          <p className="text-[11px] font-dm text-slate-500">Ready for table assignment</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-amber-700">
            Waitlist Queue
          </span>
          <div className="text-2xl font-yatra text-amber-700 tabular-nums">{counts.waitlisted}</div>
          <p className="text-[11px] font-dm text-slate-500">Promote when tables free up</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
          <span className="text-[11px] font-dm font-semibold uppercase tracking-wider text-sky-700">
            Currently Seated
          </span>
          <div className="text-2xl font-yatra text-sky-700 tabular-nums">{counts.seated}</div>
          <p className="text-[11px] font-dm text-slate-500">Synced with table occupancy</p>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'confirmed', 'waitlisted', 'seated', 'completed', 'cancelled'] as const).map((statusKey) => (
              <button
                key={statusKey}
                type="button"
                onClick={() => setStatusFilter(statusKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-dm font-semibold capitalize transition-colors cursor-pointer tabular-nums ${
                  statusFilter === statusKey
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {statusKey} ({counts[statusKey]})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search guest, phone, ID or table..."
              className="w-full pl-9 pr-3 py-2 text-xs font-dm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-400"
            />
          </div>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl space-y-2">
            <CalendarCheck className="w-7 h-7 text-slate-400 mx-auto" />
            <h3 className="font-dm text-sm font-bold text-slate-800">No Matching Reservations</h3>
            <p className="font-dm text-xs text-slate-500 max-w-md mx-auto">
              Guest table reservations and waitlist requests from your public /reserve portal will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredBookings.map((booking) => {
              const badge = STATUS_BADGE_MAP[booking.status] || STATUS_BADGE_MAP.confirmed;
              const selectedTbl =
                tableSelectionByBooking[booking.id] ??
                booking.assignedTable ??
                (availableTables[0]?.table || '01');

              return (
                <div
                  key={booking.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500 tabular-nums">
                        {booking.id}
                      </span>
                      <span
                        className={`text-[11px] font-dm font-semibold px-2 py-0.5 rounded-md border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      {booking.assignedTable && (
                        <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white">
                          Table {booking.assignedTable}
                        </span>
                      )}
                      {booking.specialOccasion && booking.specialOccasion !== 'Regular meal' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-dm font-medium text-amber-800">
                          <Sparkles className="w-3 h-3 text-amber-600" />
                          <span>{booking.specialOccasion}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-dm font-bold text-slate-900">
                      <span>{booking.name}</span>
                      <span className="text-xs font-mono font-medium text-slate-600">{booking.phone}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-dm text-slate-600 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <CalendarCheck className="w-3.5 h-3.5 text-slate-400" />
                        {booking.date || 'Today'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {booking.time || 'Walk-in'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {booking.guests} guests
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <UtensilsCrossed className="w-3.5 h-3.5 text-slate-400" />
                        {booking.seatingArea || 'Main Hall'}
                      </span>
                    </div>

                    {booking.dietaryPreferences && (
                      <p className="text-[11px] font-dm text-slate-500">
                        Notes: {booking.dietaryPreferences}
                      </p>
                    )}
                  </div>

                  {/* Operational Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(booking.status === 'waitlisted' || booking.status === 'confirmed') && (
                      <>
                        {booking.status === 'waitlisted' && (
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(booking.id, 'confirmed')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-dm font-semibold transition-colors cursor-pointer flex items-center gap-1"
                          >
                            <ListChecks className="w-3.5 h-3.5" />
                            <span>Promote to Confirmed</span>
                          </button>
                        )}

                        <select
                          aria-label={`Assign table for ${booking.name}`}
                          value={selectedTbl}
                          onChange={(e) =>
                            setTableSelectionByBooking((prev) => ({
                              ...prev,
                              [booking.id]: e.target.value,
                            }))
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-dm text-slate-800 cursor-pointer"
                        >
                          {availableTables.length > 0 ? (
                            availableTables.map(({ table, floorName }) => (
                              <option key={`${floorName}-${table}`} value={table}>
                                Table {table} ({floorName})
                              </option>
                            ))
                          ) : (
                            <option value="01">Table 01</option>
                          )}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleAssignAndSeat(booking)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-dm font-semibold transition-colors cursor-pointer"
                        >
                          Assign &amp; Seat
                        </button>
                      </>
                    )}

                    {booking.status === 'seated' && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(booking.id, 'completed')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-dm font-semibold transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Completed</span>
                      </button>
                    )}

                    {booking.status !== 'cancelled' && booking.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                        className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 text-rose-700 text-xs font-dm font-semibold transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Cancel</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteBooking(booking.id)}
                      className="p-1.5 rounded-lg bg-white hover:bg-rose-50 border border-slate-200 text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                      title="Delete booking"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
