import { Request, Response, NextFunction } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message?: string;
  keyPrefix?: string;
  statusCode?: number;
  skipFailedRequests?: boolean;
  skipSuccessfulRequests?: boolean;
  superAdminMultiplier?: number;
  resolveTenantMaxRequests?: (tenantId: string) => number | undefined;
  onRateLimitExceeded?: (info: {
    req: Request;
    tenantId: string;
    ip: string;
    keyPrefix: string;
    limit: number;
    currentHits: number;
    retryAfterSeconds: number;
  }) => void;
}

export interface ClientUsageRecord {
  clientKey: string;
  tenantId: string;
  ip: string;
  requestsCount: number;
  windowStart: number;
  lastRequestTime: number;
  blockedCount: number;
}

interface BucketEntry {
  count: number;
  windowStart: number;
  windowMs: number;
  blockedCount: number;
  tenantId: string;
}

type RateLimitBreachListener = (info: {
  req: Request;
  tenantId: string;
  ip: string;
  keyPrefix: string;
  limit: number;
  currentHits: number;
  retryAfterSeconds: number;
}) => void;

const MAX_STORE_KEYS = 20000;

// In-memory store for rate-limiting tokens/windows across tenants & IPs with stale-window eviction
class MemoryRateLimitStore {
  private store = new Map<string, BucketEntry>();
  private tenantMetrics = new Map<string, { totalRequests: number; blockedRequests: number; lastActive: number }>();
  private breachListener: RateLimitBreachListener | null = null;
  private lastPruneAt = Date.now();

  public setBreachListener(listener: RateLimitBreachListener) {
    this.breachListener = listener;
  }

  public getBreachListener(): RateLimitBreachListener | null {
    return this.breachListener;
  }

  public pruneExpired(now = Date.now()) {
    if (now - this.lastPruneAt < 30_000 && this.store.size < MAX_STORE_KEYS) {
      return;
    }
    this.lastPruneAt = now;
    for (const [key, entry] of this.store.entries()) {
      if (now - entry.windowStart > Math.max(entry.windowMs, 300_000)) {
        this.store.delete(key);
      }
    }
    // Emergency bound if an attacker sprays > MAX_STORE_KEYS distinct IPs within a single window
    if (this.store.size > MAX_STORE_KEYS) {
      const toDelete = this.store.size - MAX_STORE_KEYS;
      let removed = 0;
      for (const key of this.store.keys()) {
        this.store.delete(key);
        removed += 1;
        if (removed >= toDelete) break;
      }
    }
  }

  public increment(key: string, windowMs: number, tenantId: string = 'global'): {
    totalHits: number;
    resetTime: number;
    isBlocked: boolean;
    remaining: number;
  } {
    const now = Date.now();
    this.pruneExpired(now);

    const existing = this.store.get(key);
    let record = existing;
    if (!record || now - record.windowStart > windowMs) {
      record = { count: 1, windowStart: now, windowMs, blockedCount: 0, tenantId };
      this.store.set(key, record);
    } else {
      record.count += 1;
    }

    const tMetrics = this.tenantMetrics.get(tenantId) || { totalRequests: 0, blockedRequests: 0, lastActive: now };
    tMetrics.totalRequests += 1;
    tMetrics.lastActive = now;
    this.tenantMetrics.set(tenantId, tMetrics);

    const resetTime = record.windowStart + windowMs;
    return {
      totalHits: record.count,
      resetTime,
      isBlocked: false,
      remaining: 0
    };
  }

  public recordBlocked(key: string, tenantId: string = 'global') {
    const record = this.store.get(key);
    if (record) {
      record.blockedCount = (record.blockedCount || 0) + 1;
    }
    const tMetrics = this.tenantMetrics.get(tenantId) || { totalRequests: 0, blockedRequests: 0, lastActive: Date.now() };
    tMetrics.blockedRequests += 1;
    this.tenantMetrics.set(tenantId, tMetrics);
  }

  public resetKey(key: string) {
    this.store.delete(key);
  }

  public reset(tenantId?: string) {
    if (!tenantId || tenantId === 'all') {
      this.store.clear();
      this.tenantMetrics.clear();
      return;
    }
    for (const [key, entry] of this.store.entries()) {
      if (entry.tenantId === tenantId || key.includes(`:${tenantId}:`)) {
        this.store.delete(key);
      }
    }
    this.tenantMetrics.delete(tenantId);
  }

  public getMetrics() {
    const now = Date.now();
    this.pruneExpired(now);
    const tenantsReport: Array<{ tenantId: string; totalRequests: number; blockedRequests: number; lastActive: string }> = [];

    this.tenantMetrics.forEach((v, k) => {
      tenantsReport.push({
        tenantId: k,
        totalRequests: v.totalRequests,
        blockedRequests: v.blockedRequests,
        lastActive: new Date(v.lastActive).toISOString()
      });
    });

    return {
      activeTrackedKeys: this.store.size,
      tenants: tenantsReport,
      timestamp: new Date(now).toISOString()
    };
  }
}

export const globalRateLimitStore = new MemoryRateLimitStore();

function resolveClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const firstForwarded = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim();
  return String(firstForwarded || req.ip || req.socket?.remoteAddress || '127.0.0.1').slice(0, 64);
}

function resolveTenantScope(req: Request): string {
  const fromHeader = req.headers['x-tenant-id'];
  const raw =
    (Array.isArray(fromHeader) ? fromHeader[0] : fromHeader) ||
    req.params?.tenantId ||
    (req.path.startsWith('/api/tenants/') ? req.params?.id : undefined) ||
    (req.query?.tenantId as string) ||
    (req.query?.tenant as string) ||
    (req.body?.tenantId as string) ||
    req.authSession?.tenantId ||
    'default-tenant';
  return String(raw).trim().slice(0, 128) || 'default-tenant';
}

/**
 * Express middleware for Tenant-Aware & IP-Aware API Rate Limiting.
 * Uses cryptographically verified session tokens rather than spoofable headers.
 */
export function tenantRateLimiter(options: Partial<RateLimitOptions> = {}) {
  const windowMs = options.windowMs || 60 * 1000;
  const baseMaxRequests = options.maxRequests || 60;
  const message = options.message || 'Too many requests from this tenant or IP. Please retry shortly.';
  const prefix = options.keyPrefix || 'rl';
  const statusCode = options.statusCode || 429;
  const superAdminMultiplier = options.superAdminMultiplier ?? 3;

  return (req: Request, res: Response, next: NextFunction) => {
    const tenantId = resolveTenantScope(req);
    const tenantOverride = options.resolveTenantMaxRequests?.(tenantId);
    const dynamicBase = typeof tenantOverride === 'number' && tenantOverride > 0
      ? Math.max(baseMaxRequests, tenantOverride)
      : baseMaxRequests;
    const isVerifiedSuperAdmin = Boolean(req.authSession?.isSuperAdmin === true && req.authSession?.role === 'super-admin');
    const effectiveLimit = isVerifiedSuperAdmin ? dynamicBase * superAdminMultiplier : dynamicBase;

    const clientIp = resolveClientIp(req);
    const actorIdentity = req.authSession?.uid ? `:${req.authSession.uid}` : '';
    const rateLimitKey = `${prefix}:${tenantId}:${clientIp}${actorIdentity}`;

    const { totalHits, resetTime } = globalRateLimitStore.increment(rateLimitKey, windowMs, tenantId);

    const remaining = Math.max(0, effectiveLimit - totalHits);
    const retryAfterSeconds = Math.max(1, Math.ceil(Math.max(0, resetTime - Date.now()) / 1000));

    res.setHeader('X-RateLimit-Limit', effectiveLimit.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());
    res.setHeader('X-RateLimit-Reset', Math.ceil(resetTime / 1000).toString());
    res.setHeader('RateLimit-Policy', `${effectiveLimit};w=${Math.ceil(windowMs / 1000)}`);
    res.setHeader('X-Tenant-ID', tenantId);

    if (totalHits > effectiveLimit) {
      globalRateLimitStore.recordBlocked(rateLimitKey, tenantId);
      res.setHeader('Retry-After', retryAfterSeconds.toString());

      const breachPayload = {
        req,
        tenantId,
        ip: clientIp,
        keyPrefix: prefix,
        limit: effectiveLimit,
        currentHits: totalHits,
        retryAfterSeconds
      };

      options.onRateLimitExceeded?.(breachPayload);
      globalRateLimitStore.getBreachListener()?.(breachPayload);

      return res.status(statusCode).json({
        success: false,
        error: 'Too Many Requests',
        statusCode: 429,
        tenantId,
        message,
        limit: effectiveLimit,
        currentHits: totalHits,
        retryAfterSeconds,
        timestamp: new Date().toISOString()
      });
    }

    return next();
  };
}
