/**
 * Per-Restaurant Concurrency Sizing & Dynamic Infrastructure Costing Engine
 *
 * Grounded in distributed systems principles from:
 * - "Designing Data-Intensive Applications" (Martin Kleppmann):
 *   - Ch. 5/7: Read-Write path separation (Edge SWR caching vs leader writes)
 *   - Ch. 6: Tenant key-range partitioning (/tenants/{tenantId}/orders) + counter write sharding
 *   - Ch. 11/12: Idempotency keys for exactly-once order processing under dining-room Wi-Fi drops
 * - "System Design Interview — An Insider's Guide" (Alex Xu):
 *   - Ch. 4: Distributed Token Bucket Rate Limiter per restaurant capacity quota
 *   - Ch. 1/2: Back-of-the-envelope QPS, CDN offload, and multi-tier failover math (1 -> 1,000+ diners)
 */

import { DEFAULT_PLAN_CONFIGS, normalizePlanId, SaaSPlanId } from '../types/entitlements';

export type CapacityProfileId = 'bistro-50' | 'dining-250' | 'multi-floor-600' | 'flagship-1000';

export interface CapacityProfilePreset {
  id: CapacityProfileId;
  label: string;
  concurrentUsers: number;
  recommendedPlan: SaaSPlanId;
  description: string;
  shardCount: number;
}

export const CAPACITY_PROFILE_PRESETS: CapacityProfilePreset[] = [
  {
    id: 'bistro-50',
    label: 'Boutique Bistro (1–50 Concurrent Diners)',
    concurrentUsers: 50,
    recommendedPlan: 'starter',
    description: 'Single dining room partition with Edge SWR cache & 14-day trial.',
    shardCount: 1,
  },
  {
    id: 'dining-250',
    label: 'Busy Dining Hall (51–250 Concurrent Diners)',
    concurrentUsers: 250,
    recommendedPlan: 'pro',
    description: 'Dedicated tenant KDS stream, 2 write-sharded table counters & 96% CDN offload.',
    shardCount: 2,
  },
  {
    id: 'multi-floor-600',
    label: 'Multi-Floor Banquet (251–600 Concurrent Diners)',
    concurrentUsers: 600,
    recommendedPlan: 'pro',
    description: 'High-burst token bucket, 4 partitioned write shards & isolated read cache.',
    shardCount: 4,
  },
  {
    id: 'flagship-1000',
    label: 'Flagship / Festival Peak (601–1,000+ Diners)',
    concurrentUsers: 1000,
    recommendedPlan: 'enterprise',
    description: 'Enterprise hot-partition protection, 8 write shards & multi-region edge fanout.',
    shardCount: 8,
  },
];

export const CONCURRENCY_BLOCK_SIZE = 100;
export const CONCURRENCY_BLOCK_PRICE_MONTHLY_INR = 299;

export interface RestaurantCapacitySpec {
  concurrentUsers: number;
  planId: SaaSPlanId;
  billingCycle: 'monthly' | 'annual';
  profileId: CapacityProfileId;
  includedConcurrency: number;
  extraConcurrencyUnits: number;
  extraBlocksCount: number;
  // Costing in INR (canonical currency, convertible via currencyStore)
  basePlanInr: number;
  capacityAddonInr: number;
  totalSaaSPriceInr: number;
  estimatedCloudInfraCostInr: number;
  estimatedGrossMarginPercent: number;
  trialDays: number;
  // DDIA & Alex Xu System Design Telemetry
  peakReadQps: number;
  originDbQpsAfterCache: number;
  edgeCacheHitRatioPercent: number;
  peakOrderWriteQps: number;
  tokenBucketRpmLimit: number;
  tokenBucketBurstLimit: number;
  writeShardCount: number;
  estimatedMonthlyReadsMillions: number;
  estimatedMonthlyWritesThousands: number;
  p95LatencyMs: number;
  architectureSummary: {
    partitionKey: string;
    cacheLayer: string;
    rateLimiterAlgo: string;
    idempotencyMode: string;
  };
}

export function resolveCapacityProfileId(concurrentUsers: number): CapacityProfileId {
  if (concurrentUsers <= 50) return 'bistro-50';
  if (concurrentUsers <= 250) return 'dining-250';
  if (concurrentUsers <= 600) return 'multi-floor-600';
  return 'flagship-1000';
}

export function calculateRestaurantCapacitySpec(
  rawConcurrentUsers: number,
  rawPlanId: SaaSPlanId | string = 'pro',
  billingCycle: 'monthly' | 'annual' = 'monthly'
): RestaurantCapacitySpec {
  const concurrentUsers = Math.max(1, Math.min(2000, Math.round(Number(rawConcurrentUsers) || 50)));
  const planId = normalizePlanId(rawPlanId);
  const planConfig = DEFAULT_PLAN_CONFIGS[planId];
  const includedConcurrency = planConfig.concurrentUsersIncluded ?? (planId === 'starter' ? 50 : planId === 'pro' ? 250 : 1000);

  const extraConcurrencyUnits = Math.max(0, concurrentUsers - includedConcurrency);
  const extraBlocksCount = extraConcurrencyUnits > 0 ? Math.ceil(extraConcurrencyUnits / CONCURRENCY_BLOCK_SIZE) : 0;

  const basePlanInr = billingCycle === 'annual' ? planConfig.annualPrice : planConfig.monthlyPrice;
  const capacityAddonMonthlyInr = extraBlocksCount * CONCURRENCY_BLOCK_PRICE_MONTHLY_INR;
  const capacityAddonInr = billingCycle === 'annual'
    ? Math.round(capacityAddonMonthlyInr * 12 * 0.8)
    : capacityAddonMonthlyInr;
  const totalSaaSPriceInr = basePlanInr + capacityAddonInr;

  // Back-of-the-envelope QPS estimation (Alex Xu Ch. 2):
  // Active dining guest issues ~0.45 menu/status read requests/sec during browsing + 0.015 order/bell write req/sec
  const peakReadQps = Math.max(1, Math.round(concurrentUsers * 0.45 * 10) / 10);
  const edgeCacheHitRatioPercent = concurrentUsers >= 500 ? 97.2 : concurrentUsers >= 200 ? 96.4 : 95.0;
  const originDbQpsAfterCache = Math.max(1, Math.round(peakReadQps * ((100 - edgeCacheHitRatioPercent) / 100) * 10) / 10);
  const peakOrderWriteQps = Math.max(0.2, Math.round(concurrentUsers * 0.018 * 10) / 10);

  // Token Bucket sizing per restaurant tenant
  const tokenBucketRpmLimit = Math.max(120, Math.round(concurrentUsers * 18));
  const tokenBucketBurstLimit = Math.max(60, Math.round(concurrentUsers * 1.6));

  // DDIA Ch. 6 hot-partition write sharding for counters / kitchen queues
  const writeShardCount = concurrentUsers >= 601 ? 8 : concurrentUsers >= 251 ? 4 : concurrentUsers >= 51 ? 2 : 1;

  // Monthly cloud infrastructure estimation (Firestore Blaze reads/writes + CDN egress + realtime listener sockets)
  const monthlyEdgeOriginReads = originDbQpsAfterCache * 3600 * 6 * 30; // 6 peak service hours/day
  const monthlyWrites = peakOrderWriteQps * 3600 * 5 * 30;
  const estimatedMonthlyReadsMillions = Math.round((monthlyEdgeOriginReads / 1_000_000) * 100) / 100;
  const estimatedMonthlyWritesThousands = Math.round((monthlyWrites / 1_000) * 10) / 10;

  // Approximate Firestore + Edge compute cost in INR (Blaze ~$0.06/100k reads, $0.18/100k writes, ₹85/USD)
  const readCostInr = (monthlyEdgeOriginReads / 100_000) * 0.06 * 85;
  const writeCostInr = (monthlyWrites / 100_000) * 0.18 * 85;
  const listenerAndEdgeBaseInr = Math.max(25, Math.round(concurrentUsers * 0.22));
  const estimatedCloudInfraCostInr = Math.round(readCostInr + writeCostInr + listenerAndEdgeBaseInr);

  const monthlyEquivalentRevenue = billingCycle === 'annual' ? totalSaaSPriceInr / 12 : totalSaaSPriceInr;
  const estimatedGrossMarginPercent =
    monthlyEquivalentRevenue > 0
      ? Math.max(0, Math.round(((monthlyEquivalentRevenue - estimatedCloudInfraCostInr) / monthlyEquivalentRevenue) * 1000) / 10)
      : 0;

  const p95LatencyMs = Math.round(32 + Math.log10(Math.max(10, concurrentUsers)) * 18);

  return {
    concurrentUsers,
    planId,
    billingCycle,
    profileId: resolveCapacityProfileId(concurrentUsers),
    includedConcurrency,
    extraConcurrencyUnits,
    extraBlocksCount,
    basePlanInr,
    capacityAddonInr,
    totalSaaSPriceInr,
    estimatedCloudInfraCostInr,
    estimatedGrossMarginPercent,
    trialDays: planConfig.trialDays ?? 14,
    peakReadQps,
    originDbQpsAfterCache,
    edgeCacheHitRatioPercent,
    peakOrderWriteQps,
    tokenBucketRpmLimit,
    tokenBucketBurstLimit,
    writeShardCount,
    estimatedMonthlyReadsMillions,
    estimatedMonthlyWritesThousands,
    p95LatencyMs,
    architectureSummary: {
      partitionKey: `/tenants/{tenantId}/orders (Hash-Sharded ×${writeShardCount})`,
      cacheLayer: `Edge SWR CDN (${edgeCacheHitRatioPercent}% cache hit offload)`,
      rateLimiterAlgo: `Per-Tenant Token Bucket (${tokenBucketRpmLimit.toLocaleString()} RPM / Burst ${tokenBucketBurstLimit})`,
      idempotencyMode: 'Client UUID x-idempotency-key + Atomic Order Deduplication',
    },
  };
}
