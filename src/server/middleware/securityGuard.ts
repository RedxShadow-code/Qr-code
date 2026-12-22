import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';

export interface AuthSessionPayload {
  uid: string;
  email: string;
  name: string;
  role: string;
  tenantId?: string;
  memberId?: string;
  isSuperAdmin: boolean;
  iat: number;
  exp: number;
}

export interface SecurityIncident {
  id: string;
  timestamp: string;
  category:
    | 'PRICE_TAMPER_ATTEMPT'
    | 'INJECTION_OR_PROTOTYPE_POLLUTION'
    | 'UNAUTHORIZED_ADMIN_ACCESS'
    | 'CROSS_TENANT_BREACH_ATTEMPT'
    | 'INVALID_ID_OR_TRAVERSAL'
    | 'ACCOUNT_TAKEOVER_BLOCKED'
    | 'RATE_LIMIT_EXCEEDED';
  severity: 'critical' | 'high' | 'medium';
  ip: string;
  method: string;
  path: string;
  actorEmail?: string;
  details: string;
}

declare global {
  namespace Express {
    interface Request {
      authSession?: AuthSessionPayload | null;
    }
  }
}

const TOKEN_SECRET =
  process.env.SESSION_SECRET ||
  crypto
    .createHash('sha256')
    .update(`${process.cwd()}:foodiebite-zero-trust-hmac-v1`)
    .digest('hex');

const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24 hours

const securityIncidentsLog: SecurityIncident[] = [];

export const ROOT_SUPER_ADMIN_EMAILS = new Set([
  'officialgungungupta13@gmail.com',
  'admin@sriharivansh.com',
  'admin@foodbite.app'
]);

let securityForensicSink: ((incident: SecurityIncident) => void | Promise<void>) | null = null;

export function registerSecurityForensicSink(sink: (incident: SecurityIncident) => void | Promise<void>) {
  securityForensicSink = sink;
}

export function recordSecurityIncident(incident: Omit<SecurityIncident, 'id' | 'timestamp'>): SecurityIncident {
  const full: SecurityIncident = {
    ...incident,
    id: `sec-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    timestamp: new Date().toISOString()
  };
  securityIncidentsLog.unshift(full);
  if (securityIncidentsLog.length > 250) {
    securityIncidentsLog.pop();
  }
  if (securityForensicSink) {
    Promise.resolve(securityForensicSink(full)).catch(() => {});
  }
  return full;
}

export function getSecurityIncidents(): SecurityIncident[] {
  return [...securityIncidentsLog];
}

export function issueSessionToken(user: {
  uid: string;
  email: string;
  name: string;
  role: string;
  tenantId?: string;
  memberId?: string;
  isSuperAdmin?: boolean;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const emailLower = (user.email || '').trim().toLowerCase();
  const isSuper =
    Boolean(user.isSuperAdmin) ||
    user.role === 'super-admin' ||
    ROOT_SUPER_ADMIN_EMAILS.has(emailLower);

  const payload: AuthSessionPayload = {
    uid: user.uid,
    email: emailLower,
    name: user.name || 'Operator',
    role: isSuper ? 'super-admin' : user.role || 'user',
    tenantId: user.tenantId,
    memberId: user.memberId,
    isSuperAdmin: isSuper,
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS
  };

  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token?: string | null): AuthSessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  try {
    const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
    const a = Buffer.from(providedSig, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AuthSessionPayload;
    if (!decoded || !decoded.uid || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function isValidSafeId(id: string): boolean {
  if (!id || typeof id !== 'string') return false;
  if (id.length > 128) return false;
  if (id.includes('..') || id.includes('/') || id.includes('\\')) return false;
  return /^[a-zA-Z0-9._-]+$/.test(id);
}

/**
 * Strip HTML script/event vectors and excessive lengths from user-supplied text
 */
export function sanitizeText(value: unknown, maxLen = 500): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/on\w+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const NOSQL_OPERATOR_PREFIX = '$';

/**
 * Recursively strips prototype pollution keys & NoSQL operator injections from any parsed JSON object
 */
export function sanitizeObjectDeep(
  input: any,
  depth = 0,
  onBlocked?: (reason: string) => void
): any {
  if (depth > 8 || input === null || input === undefined) {
    return depth > 8 ? undefined : input;
  }
  if (typeof input === 'string') {
    if (/<script[\s>]/i.test(input) || /javascript:/i.test(input)) {
      onBlocked?.('XSS/script payload stripped');
    }
    return sanitizeText(input, 8000);
  }
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : 0;
  }
  if (typeof input === 'boolean') {
    return input;
  }
  if (Array.isArray(input)) {
    return input.slice(0, 250).map(item => sanitizeObjectDeep(item, depth + 1, onBlocked));
  }
  if (typeof input === 'object') {
    const clean: Record<string, any> = {};
    for (const key of Object.keys(input)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith(NOSQL_OPERATOR_PREFIX)) {
        onBlocked?.(`Forbidden key "${key}" rejected`);
        continue;
      }
      clean[key] = sanitizeObjectDeep(input[key], depth + 1, onBlocked);
    }
    return clean;
  }
  return undefined;
}

export function buildContentSecurityPolicy(isProduction: boolean): string {
  const scriptSrc = isProduction
    ? "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com https://*.gstatic.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com https://*.gstatic.com";

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://*.googleapis.com https://*.gstatic.com https://*.firebaseio.com https://*.firebaseapp.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com https://*.sentry.io https://*.ingest.sentry.io ws: wss:",
    "frame-src 'self' https://accounts.google.com https://*.firebaseapp.com",
    "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.run.app",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ');
}

/**
 * Express middleware: attaches strict security headers (CSP, HSTS, X-Content-Type-Options),
 * strips prototype pollution/XSS/NoSQL injection, and parses Bearer auth token into req.authSession.
 */
export function securityGuardMiddleware(req: Request, res: Response, next: NextFunction) {
  const isProduction = process.env.NODE_ENV === 'production';

  res.setHeader('Content-Security-Policy', buildContentSecurityPolicy(isProduction));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-XSS-Protection', '0');

  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  let blockedReason: string | null = null;

  // Inspect raw JSON prototype keys using own keys check
  if (req.body && typeof req.body === 'object') {
    const rawStr = JSON.stringify(req.body);
    if (rawStr.includes('"__proto__"') || rawStr.includes('"constructor"') || rawStr.includes('"prototype"')) {
      blockedReason = 'Prototype pollution key detected in request body';
    }
    req.body = sanitizeObjectDeep(req.body, 0, reason => {
      blockedReason = blockedReason || reason;
    });
  }

  if (req.query && typeof req.query === 'object') {
    for (const qKey of Object.keys(req.query)) {
      if (FORBIDDEN_KEYS.has(qKey) || qKey.startsWith('$')) {
        blockedReason = `Forbidden query parameter "${qKey}"`;
        delete (req.query as any)[qKey];
      }
    }
  }

  if (blockedReason) {
    recordSecurityIncident({
      category: 'INJECTION_OR_PROTOTYPE_POLLUTION',
      severity: 'high',
      ip: clientIp,
      method: req.method,
      path: req.path,
      details: blockedReason
    });
  }

  // Extract signed session token
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const headerToken = (req.headers['x-platform-token'] as string) || bearer;
  req.authSession = verifySessionToken(headerToken);

  next();
}

/**
 * Validates route parameters like :id, :tenantId, :dishId, :categoryId against path traversal / ID poisoning
 */
export function validateIdParams(paramNames: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    for (const name of paramNames) {
      const val = req.params[name];
      if (val !== undefined && !isValidSafeId(val)) {
        recordSecurityIncident({
          category: 'INVALID_ID_OR_TRAVERSAL',
          severity: 'high',
          ip: req.ip || 'unknown',
          method: req.method,
          path: req.path,
          actorEmail: req.authSession?.email,
          details: `Rejected malformed parameter ${name}="${String(val).slice(0, 80)}"`
        });
        return res.status(400).json({
          success: false,
          error: `Invalid identifier format for parameter "${name}".`
        });
      }
    }
    next();
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.authSession) {
    recordSecurityIncident({
      category: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'medium',
      ip: req.ip || 'unknown',
      method: req.method,
      path: req.path,
      details: 'Unauthenticated request attempted protected endpoint'
    });
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in to obtain a valid session token.'
    });
  }
  next();
}

export function requireSuperAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.authSession) {
    recordSecurityIncident({
      category: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'critical',
      ip: req.ip || 'unknown',
      method: req.method,
      path: req.path,
      details: 'Unauthenticated request attempted Super Admin control endpoint'
    });
    return res.status(401).json({
      success: false,
      error: 'Super Admin authentication required.'
    });
  }

  if (!req.authSession.isSuperAdmin && req.authSession.role !== 'super-admin') {
    recordSecurityIncident({
      category: 'UNAUTHORIZED_ADMIN_ACCESS',
      severity: 'critical',
      ip: req.ip || 'unknown',
      method: req.method,
      path: req.path,
      actorEmail: req.authSession.email,
      details: `Privilege escalation blocked: role "${req.authSession.role}" attempted Super Admin route`
    });
    return res.status(403).json({
      success: false,
      error: 'Forbidden: Super Admin clearance is required for this operation.'
    });
  }

  next();
}

export function requireTenantAccess(
  tenantIdResolver?: (req: Request) => string | undefined,
  options?: { allowSuperAdmin?: boolean; allowedRoles?: string[] }
) {
  const ALLOWED_STAFF_ROLES = new Set(
    options?.allowedRoles || ['admin', 'owner', 'manager', 'kitchen', 'dispatch', 'cashier', 'waiter']
  );
  const allowSuperAdmin = options?.allowSuperAdmin === true;

  return (req: Request, res: Response, next: NextFunction) => {
    const session = req.authSession;
    if (!session) {
      recordSecurityIncident({
        category: 'UNAUTHORIZED_ADMIN_ACCESS',
        severity: 'high',
        ip: req.ip || 'unknown',
        method: req.method,
        path: req.path,
        details: 'Unauthenticated attempt on tenant-protected management endpoint'
      });
      return res.status(401).json({
        success: false,
        error: 'Authentication required for restaurant management operations.'
      });
    }

    const isSuper = session.isSuperAdmin || session.role === 'super-admin';
    if (isSuper) {
      if (allowSuperAdmin) {
        return next();
      }
      recordSecurityIncident({
        category: 'UNAUTHORIZED_ADMIN_ACCESS',
        severity: 'high',
        ip: req.ip || 'unknown',
        method: req.method,
        path: req.path,
        actorEmail: session.email,
        details: `Tenant isolation enforced: Super Admin blocked from restaurant website/operational panel endpoint (${req.method} ${req.path})`
      });
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Super Admin does not have access to restaurant website admin panels. Only the restaurant owner and management team members can access their workspace.'
      });
    }

    if (!ALLOWED_STAFF_ROLES.has(session.role)) {
      recordSecurityIncident({
        category: 'UNAUTHORIZED_ADMIN_ACCESS',
        severity: 'high',
        ip: req.ip || 'unknown',
        method: req.method,
        path: req.path,
        actorEmail: session.email,
        details: `Non-staff role "${session.role}" blocked from restaurant workspace route`
      });
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Restaurant Owner or Management Team clearance required.'
      });
    }

    const targetTenantId = tenantIdResolver
      ? tenantIdResolver(req)
      : req.params.tenantId || req.params.id || req.body?.tenantId || (req.query.tenantId as string);

    if (
      targetTenantId &&
      session.tenantId &&
      session.tenantId !== 'all' &&
      targetTenantId !== session.tenantId
    ) {
      recordSecurityIncident({
        category: 'CROSS_TENANT_BREACH_ATTEMPT',
        severity: 'critical',
        ip: req.ip || 'unknown',
        method: req.method,
        path: req.path,
        actorEmail: session.email,
        details: `Tenant "${session.tenantId}" attempted cross-tenant mutation on "${targetTenantId}"`
      });
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Cross-tenant access denied.'
      });
    }

    next();
  };
}
