import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  MapPin,
  Printer,
  Volume2,
} from 'lucide-react';
import type { DispatchOrder } from '../../context/MenuContext';

export type KitchenTicketLane = 'received' | 'preparing' | 'ready';

export interface KitchenTicketCardProps {
  order: DispatchOrder;
  lane: KitchenTicketLane;
  currencySymbol?: string;
  elapsedMinutes: number;
  exceedsPrepThreshold: boolean;
  activeAvgPrepThreshold: number;
  isHighPriority: boolean;
  priorityReasons: string[];
  isUpdating: boolean;
  onSpeakTicket: (order: DispatchOrder) => void;
  onTogglePriority?: (order: DispatchOrder) => void;
  onPrintKot: (order: DispatchOrder) => void;
  onAdvanceStatus: (orderId: string, nextStatus: DispatchOrder['status']) => void;
}

export const KitchenTicketCard: React.FC<KitchenTicketCardProps> = ({
  order,
  lane,
  currencySymbol,
  elapsedMinutes,
  exceedsPrepThreshold,
  activeAvgPrepThreshold,
  isHighPriority,
  priorityReasons,
  isUpdating,
  onSpeakTicket,
  onTogglePriority,
  onPrintKot,
  onAdvanceStatus,
}) => {
  const isOverdue = lane === 'received' && elapsedMinutes > 10;

  const cardClassName = (() => {
    if (lane === 'ready') {
      return 'p-4 rounded-2xl bg-stone-900 border border-emerald-500/40 hover:border-emerald-400 shadow-md space-y-3';
    }
    if (exceedsPrepThreshold) {
      return 'relative p-4 rounded-2xl border transition-all space-y-3 bg-red-950/35 border-red-500 shadow-lg shadow-red-950/40';
    }
    if (isHighPriority) {
      return lane === 'received'
        ? 'relative p-4 rounded-2xl border transition-all space-y-3 bg-rose-950/30 border-rose-500/80 shadow-lg shadow-rose-950/40 ring-1 ring-rose-500/40'
        : 'relative p-4 rounded-2xl border transition-all space-y-3 shadow-md bg-stone-900 border-rose-500/80 ring-1 ring-rose-500/40';
    }
    if (isOverdue) {
      return 'relative p-4 rounded-2xl border transition-all space-y-3 bg-rose-950/40 border-rose-600/60 shadow-lg ring-1 ring-rose-500/40';
    }
    return lane === 'received'
      ? 'relative p-4 rounded-2xl border transition-all space-y-3 bg-stone-900 border-amber-500/30 hover:border-amber-400 shadow-md'
      : 'relative p-4 rounded-2xl border transition-all space-y-3 shadow-md bg-stone-900 border-orange-500/40 hover:border-orange-400';
  })();

  const idColorClass =
    lane === 'received'
      ? 'text-amber-400'
      : lane === 'preparing'
        ? 'text-orange-400'
        : 'text-emerald-400';

  const nextStatus: DispatchOrder['status'] =
    lane === 'received' ? 'preparing' : lane === 'preparing' ? 'dispatched' : 'delivered';

  return (
    <motion.div
      layout
      data-testid={lane !== 'ready' ? `kds-order-card-${order.id}` : undefined}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={cardClassName}
    >
      {lane !== 'ready' && exceedsPrepThreshold && (
        <div
          aria-hidden="true"
          data-testid={`pulsing-red-border-${order.id}`}
          className="pointer-events-none absolute -inset-[1px] rounded-2xl border-2 border-red-500 ring-2 ring-red-500/60 animate-pulse motion-reduce:animate-none"
        />
      )}

      <div className="flex items-start justify-between gap-2 border-b border-stone-800 pb-2.5">
        <div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-xs font-mono font-bold ${idColorClass}`}>#{order.id}</span>
            {lane === 'received' && (
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-stone-800 text-stone-300">
                {order.orderType}
              </span>
            )}
            {lane === 'preparing' && (
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-orange-950/80 text-orange-300 border border-orange-700/50">
                Cooking
              </span>
            )}
            {lane === 'ready' && (
              <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/50">
                Pass Counter
              </span>
            )}

            {lane !== 'ready' && exceedsPrepThreshold && (
              <span
                data-testid={`priority-label-${order.id}`}
                className="px-2 py-0.5 rounded bg-red-600 text-white border border-red-400 text-[11px] font-mono font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                title={`Elapsed ${elapsedMinutes}m exceeds ${activeAvgPrepThreshold}m average preparation threshold`}
              >
                <AlertCircle className="w-3 h-3" aria-hidden="true" />
                <span>Priority</span>
              </span>
            )}

            {lane !== 'ready' && isHighPriority && (
              <span
                className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/50 text-[10px] font-mono font-bold flex items-center gap-1"
                title={priorityReasons.join(', ')}
              >
                <Flame className="w-3 h-3 text-rose-400" />
                RUSH
              </span>
            )}
          </div>
          <h4 className="font-dm font-bold text-sm text-stone-100 mt-0.5">{order.customerName}</h4>
          <p
            className={`text-xs font-mono flex items-center gap-1 mt-0.5 ${
              lane === 'received'
                ? 'text-amber-400/90'
                : lane === 'preparing'
                  ? 'text-stone-400'
                  : 'text-emerald-300 font-bold'
            }`}
          >
            <MapPin className={`w-3 h-3 ${lane === 'preparing' ? 'text-orange-400' : ''}`} />
            {order.address || (lane === 'ready' ? 'Table Service' : 'Dining Table')}
          </p>
        </div>

        <div className="text-right">
          {lane === 'ready' ? (
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-md bg-emerald-900/50 text-emerald-300">
              Ready Now
            </span>
          ) : (
            <>
              <span
                className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md inline-flex items-center gap-1 tabular-nums ${
                  exceedsPrepThreshold
                    ? 'bg-red-600 text-white'
                    : isOverdue
                      ? 'bg-rose-500 text-white'
                      : lane === 'preparing'
                        ? 'bg-stone-800 text-orange-300'
                        : 'bg-stone-800 text-stone-300'
                }`}
              >
                <Clock className="w-3 h-3" />
                {lane === 'received' ? `${elapsedMinutes}m ago` : `${elapsedMinutes}m`}
              </span>
              {exceedsPrepThreshold && (
                <span className="text-[10px] font-mono text-red-300 block mt-0.5 tabular-nums">
                  &gt;{activeAvgPrepThreshold}m avg
                </span>
              )}
            </>
          )}
          <span className="text-xs font-mono text-stone-400 block mt-1 tabular-nums">
            {currencySymbol || '₹'}
            {order.totalAmount}
          </span>
        </div>
      </div>

      {/* Order Items */}
      <div className="bg-stone-950/80 p-3 rounded-xl border border-stone-800/80 space-y-2">
        <p className="text-xs font-dm text-stone-200 whitespace-pre-line leading-relaxed">
          {order.itemsSummary}
        </p>
        {order.notes && order.notes.trim() && (
          <div
            data-testid={`kds-order-notes-${order.id}`}
            className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-[11px] font-dm text-amber-200 leading-snug"
          >
            <strong className="font-mono uppercase text-[10px] text-amber-300 mr-1">
              Order Notes:
            </strong>
            <span>{order.notes}</span>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSpeakTicket(order)}
          className={`p-2.5 rounded-xl bg-stone-800 text-stone-300 border border-stone-700 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-xs ${
            lane === 'ready'
              ? 'hover:bg-emerald-500/20 hover:text-emerald-400'
              : 'hover:bg-amber-500/20 hover:text-amber-400'
          }`}
          title={
            lane === 'ready'
              ? 'Audibly broadcast ready order details over speaker'
              : 'Audibly broadcast this order over kitchen speaker (TTS)'
          }
        >
          <Volume2 className="w-4 h-4" />
        </button>

        {lane === 'received' && onTogglePriority && (
          <button
            type="button"
            onClick={() => onTogglePriority(order)}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-xs ${
              isHighPriority
                ? 'bg-rose-950 text-rose-300 border-rose-600 hover:bg-rose-900'
                : 'bg-stone-800 hover:bg-stone-750 text-stone-400 hover:text-rose-400 border-stone-700'
            }`}
            title={
              isHighPriority
                ? 'Demote to standard priority'
                : 'Mark as High Priority / Rush Ticket'
            }
          >
            <Flame className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onPrintKot(order)}
          className={`p-2.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 border border-stone-700 transition-all cursor-pointer flex items-center justify-center shrink-0 shadow-xs ${
            lane === 'received'
              ? 'hover:text-amber-400'
              : lane === 'preparing'
                ? 'hover:text-orange-400'
                : 'hover:text-emerald-400'
          }`}
          title="Print Kitchen Order Ticket (KOT)"
        >
          <Printer className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={isUpdating}
          onClick={() => onAdvanceStatus(order.id, nextStatus)}
          className={`flex-1 py-2.5 rounded-xl text-xs font-dm font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
            lane === 'received'
              ? 'bg-amber-500 hover:bg-amber-400 text-stone-950'
              : lane === 'preparing'
                ? 'bg-orange-600 hover:bg-orange-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          }`}
        >
          {lane === 'received' && <Flame className="w-4 h-4 text-stone-950" />}
          {lane === 'preparing' && <Check className="w-4 h-4" />}
          {lane === 'ready' && <CheckCircle2 className="w-4 h-4" />}
          <span>
            {isUpdating
              ? 'Updating Firestore...'
              : lane === 'received'
                ? 'Start Cooking'
                : lane === 'preparing'
                  ? 'Mark Ready for Dispatch'
                  : 'Handed Over & Completed ✓'}
          </span>
        </button>
      </div>
    </motion.div>
  );
};
