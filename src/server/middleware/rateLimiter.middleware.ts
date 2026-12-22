import type { Request, Response, NextFunction } from 'express';
import { globalRateLimitStore, tenantRateLimiter } from '../rateLimiter';
import { recordSecurityIncident } from './securityGuard';
import { recordServerAuditEvent } from '../services/auditLogger.service';
import { firestoreDatabaseService } from '../services/firestoreDatabase.service';

// Register forensic sink once so any 429 breach records a security incident and audit event
let listenerRegistered = false;
function ensureBreachListenerRegistered() {
  if (listenerRegistered) return;
  listenerRegistered = true;

  globalRateLimitStore.setBreachListener(({ req, tenantId, ip, keyPrefix, limit, currentHits, retryAfterSeconds }) => {
    const details = `Rate limit exceeded on bucket "${keyPrefix}" (${currentHits}/${limit} requests) for tenant "${tenantId}". Retry after ${retryAfterSeconds}s.`;

    recordSecurityIncident({
      category: 'RATE_LIMIT_EXCEEDED',
      severity: currentHits > limit + 5 ? 'critical' : 'high',
      ip,
      method: req.method,
      path: req.originalUrl || req.path,
      actorEmail: req.authSession?.email,
      details
    });

    // Record to Firestore audit_logs on initial threshold trip or repeated sustained flooding
    if (currentHits === limit + 1 || currentHits % 10 === 0) {
      recordServerAuditEvent({
        tenantId: tenantId === 'default-tenant' ? 'platform' : tenantId,
        actionType: 'security_policy_change',
        actionTitle: `API Rate Limit Enforced (${keyPrefix})`,
        targetEntity: `${req.method} ${req.path}`,
        severity: 'warning',
        summary: details,
        metadata: {
          keyPrefix,
          limit,
          currentHits,
          retryAfterSeconds
        },
        req
      }).catch(() => {});
    }
  });
}

ensureBreachListenerRegistered();

/**
 * Strict brute-force rate limiter for login, registration, and session-exchange endpoints.
 * 20 attempts per 5 minutes per IP + bucket.
 */
export const authBruteForceLimiter = tenantRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxRequests: 20,
  keyPrefix: 'auth_bruteforce',
  message: 'Too many authentication attempts detected. Access temporarily throttled to prevent brute-force attacks.'
});

/**
 * Restaurant management mutation limiter (menu price/stock updates, settings, staff, domains, order status).
 * 45 requests per minute per tenant + IP.
 */
export const restaurantWriteLimiter = tenantRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 45,
  keyPrefix: 'restaurant_write',
  message: 'Restaurant management write rate limit exceeded. Please wait before submitting additional updates.'
});

/**
 * Restaurant management & catalog read limiter (prevents catalog scraping / resource exhaustion).
 * Baseline 120 RPM, dynamically scaled up per tenant's provisioned concurrentUsersLimit / allocatedRpmQuota.
 */
export const restaurantReadLimiter = tenantRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
  keyPrefix: 'restaurant_read',
  resolveTenantMaxRequests: (tenantId) => firestoreDatabaseService.getCachedTenantQuota(tenantId)?.allocatedRpmQuota,
  message: 'Menu or restaurant data read limit reached. Please retry shortly.'
});

/**
 * Order placement & offline queue synchronization limiter.
 * Baseline 30 RPM, scaled with each tenant's concurrent dining capacity quota.
 */
export const orderSubmissionLimiter = tenantRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  keyPrefix: 'order_submit',
  resolveTenantMaxRequests: (tenantId) => {
    const quota = firestoreDatabaseService.getCachedTenantQuota(tenantId);
    if (!quota) return undefined;
    return Math.max(30, Math.round(quota.concurrentUsersLimit * 0.45));
  },
  message: 'Order submission rate limit reached. Please wait a moment.'
});

/**
 * Super Admin / forensic telemetry control-plane limiter.
 * 60 requests per minute per verified operator.
 */
export const adminControlLimiter = tenantRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 60,
  keyPrefix: 'admin_control',
  message: 'Administrative control endpoint rate limit reached.'
});

/**
 * Baseline global /api/* DDoS / resource-exhaustion guard mounted ahead of API routers.
 * Skips /api/health so telemetry polling and burst tests work on dedicated route limits.
 */
const baselineGlobalMiddleware = tenantRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 240,
  keyPrefix: 'api_global',
  message: 'Global API request budget exceeded for this client. Please retry shortly.'
});

export function globalApiLimiter(req: Request, res: Response, next: NextFunction) {
  if (req.path === '/health' || req.path === '/api/health') {
    return next();
  }
  return baselineGlobalMiddleware(req, res, next);
}

export const healthCheckLimiter = tenantRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 120,
  keyPrefix: 'health_telemetry',
  message: 'Health check telemetry rate limit reached.'
});
