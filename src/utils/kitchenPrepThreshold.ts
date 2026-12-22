import { DispatchOrder } from '../context/MenuContext';

export const DEFAULT_KITCHEN_PREP_THRESHOLD_MINUTES = 15;

export interface PrepThresholdResult {
  thresholdMinutes: number;
  sampleCount: number;
  source: 'completed-orders' | 'default-sla';
}

/**
 * Computes elapsed preparation / wait time in whole minutes for a kitchen order.
 */
export function getOrderElapsedMinutes(order: Pick<DispatchOrder, 'createdAt'>, nowMs: number = Date.now()): number {
  if (!order.createdAt) return 0;
  const createdMs = new Date(order.createdAt).getTime();
  if (!Number.isFinite(createdMs)) return 0;
  return Math.max(0, Math.floor((nowMs - createdMs) / 60000));
}

/**
 * Calculates the dynamic average preparation time threshold (in minutes)
 * from completed / dispatched orders in the current KDS session, falling back
 * to the 15-minute SLA baseline when no completed historical samples exist yet.
 */
export function computeAveragePrepThresholdMinutes(
  orders: DispatchOrder[],
  defaultThresholdMinutes: number = DEFAULT_KITCHEN_PREP_THRESHOLD_MINUTES
): PrepThresholdResult {
  const durations: number[] = [];

  for (const order of orders) {
    if (order.status !== 'dispatched' && order.status !== 'delivered') continue;

    const startRaw = order.prepStartedAt || order.createdAt;
    const endRaw = order.readyAt || order.completedAt || order.updatedAt;
    if (!startRaw || !endRaw) continue;

    const startMs = new Date(startRaw).getTime();
    const endMs = new Date(endRaw).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) continue;

    const mins = Math.max(1, Math.min(90, (endMs - startMs) / 60000));
    durations.push(mins);
  }

  if (durations.length === 0) {
    return {
      thresholdMinutes: defaultThresholdMinutes,
      sampleCount: 0,
      source: 'default-sla',
    };
  }

  const avg = durations.reduce((sum, val) => sum + val, 0) / durations.length;
  return {
    thresholdMinutes: Math.max(5, Math.round(avg)),
    sampleCount: durations.length,
    source: 'completed-orders',
  };
}

/**
 * Returns true if an active ticket (received or preparing) has exceeded the
 * average preparation time threshold.
 */
export function isOrderExceedingPrepThreshold(
  order: Pick<DispatchOrder, 'createdAt' | 'status'>,
  thresholdMinutes: number,
  nowMs: number = Date.now()
): boolean {
  if (order.status !== 'received' && order.status !== 'preparing') {
    return false;
  }
  const elapsed = getOrderElapsedMinutes(order, nowMs);
  return elapsed > thresholdMinutes;
}
