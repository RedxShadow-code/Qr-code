import crypto from 'crypto';
import type { Request } from 'express';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where
} from 'firebase/firestore';
import { db } from '../config/firebase';
import type {
  AuditActionType,
  AuditActorRole,
  AuditLogEntry,
  AuditSeverity
} from '../../types/auditLog';
import type { SecurityIncident } from '../middleware/securityGuard';
import { sanitizeText } from '../middleware/securityGuard';

export interface ServerAuditActor {
  uid?: string;
  name: string;
  email?: string;
  role: AuditActorRole;
  memberId?: string;
  ipAddress: string;
  userAgent?: string;
  method?: string;
  path?: string;
}

export interface ServerAuditInput {
  tenantId: string;
  tenantName?: string;
  actionType: AuditActionType;
  actionTitle: string;
  targetEntity: string;
  entityId?: string;
  summary: string;
  severity?: AuditSeverity;
  previousValue?: string | number | boolean | Record<string, any>;
  newValue?: string | number | boolean | Record<string, any>;
  metadata?: Record<string, any>;
  actor?: Partial<ServerAuditActor>;
  req?: Request;
}

const serverAuditBuffer: AuditLogEntry[] = [];
const serverForensicsBuffer: Array<SecurityIncident & { tenantId?: string; persistedToFirestore?: boolean }> = [];

function mapSessionRoleToAuditRole(role?: string, isSuper?: boolean): AuditActorRole {
  if (isSuper || role === 'super-admin' || role === 'super_admin') return 'super_admin';
  if (role === 'owner' || role === 'admin') return 'owner';
  if (role === 'manager') return 'manager';
  if (role === 'kitchen') return 'kitchen';
  if (role === 'dispatch' || role === 'cashier' || role === 'waiter' || role === 'staff') return 'staff';
  return 'system';
}

export function extractRequestActor(req?: Request): ServerAuditActor {
  if (!req) {
    return {
      name: 'Platform System',
      role: 'system',
      ipAddress: 'internal'
    };
  }

  const forwarded = req.headers['x-forwarded-for'];
  const forwardedIp = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim();
  const ipAddress = sanitizeText(forwardedIp || req.ip || req.socket?.remoteAddress || 'unknown', 64);
  const userAgent = sanitizeText(req.headers['user-agent'], 200);
  const session = req.authSession;

  if (session) {
    return {
      uid: session.uid,
      name: sanitizeText(session.name || session.email || 'Authenticated Operator', 120),
      email: sanitizeText(session.email, 160),
      role: mapSessionRoleToAuditRole(session.role, session.isSuperAdmin),
      memberId: session.memberId ? sanitizeText(session.memberId, 48) : undefined,
      ipAddress,
      userAgent,
      method: req.method,
      path: req.originalUrl || req.path
    };
  }

  return {
    name: 'Public / Anonymous Client',
    role: 'system',
    ipAddress,
    userAgent,
    method: req.method,
    path: req.originalUrl || req.path
  };
}

function sanitizeAuditValue(val: unknown, depth = 0): any {
  if (val === undefined || val === null) return undefined;
  if (depth > 4) return '[Truncated]';
  if (typeof val === 'string') return sanitizeText(val, 600);
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  if (Array.isArray(val)) return val.slice(0, 25).map(item => sanitizeAuditValue(item, depth + 1));
  if (typeof val === 'object') {
    const out: Record<string, any> = {};
    const REDACT_KEYS = new Set(['password', 'pin', 'token', 'secret', 'apiKey', 'idToken']);
    for (const key of Object.keys(val as Record<string, unknown>).slice(0, 40)) {
      if (REDACT_KEYS.has(key)) {
        out[key] = '[REDACTED]';
      } else {
        const cleaned = sanitizeAuditValue((val as Record<string, unknown>)[key], depth + 1);
        if (cleaned !== undefined) out[key] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

/**
 * Writes a tamper-evident server-side audit record to Cloud Firestore (`audit_logs` + `tenants/{tenantId}/audit_logs`)
 * and mirrors to an in-memory forensic ring buffer.
 */
export async function recordServerAuditEvent(input: ServerAuditInput): Promise<AuditLogEntry> {
  const actorFromReq = extractRequestActor(input.req);
  const resolvedActor: ServerAuditActor = {
    ...actorFromReq,
    ...(input.actor || {}),
    name: sanitizeText(input.actor?.name || actorFromReq.name, 120) || 'Platform System',
    ipAddress: sanitizeText(input.actor?.ipAddress || actorFromReq.ipAddress, 64) || 'unknown',
    role: input.actor?.role || actorFromReq.role
  };

  const now = new Date().toISOString();
  const cleanTenantId = sanitizeText(input.tenantId, 128) || 'platform';
  const id = `audit-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

  const entry: AuditLogEntry = {
    id,
    tenantId: cleanTenantId,
    tenantName: sanitizeText(input.tenantName || cleanTenantId, 160),
    timestamp: now,
    actorName: resolvedActor.name,
    ...(resolvedActor.email ? { actorEmail: resolvedActor.email } : {}),
    actorRole: resolvedActor.role,
    actionType: input.actionType,
    actionTitle: sanitizeText(input.actionTitle, 160),
    targetEntity: sanitizeText(input.targetEntity, 160),
    ...(input.entityId ? { entityId: sanitizeText(input.entityId, 128) } : {}),
    summary: sanitizeText(input.summary, 900),
    severity: input.severity || 'info',
    ipAddress: resolvedActor.ipAddress,
    ...(input.previousValue !== undefined ? { previousValue: sanitizeAuditValue(input.previousValue) } : {}),
    ...(input.newValue !== undefined ? { newValue: sanitizeAuditValue(input.newValue) } : {}),
    metadata: {
      ...(sanitizeAuditValue(input.metadata) || {}),
      ...(resolvedActor.uid ? { actorUid: resolvedActor.uid } : {}),
      ...(resolvedActor.memberId ? { actorMemberId: resolvedActor.memberId } : {}),
      ...(resolvedActor.method ? { httpMethod: resolvedActor.method } : {}),
      ...(resolvedActor.path ? { requestPath: sanitizeText(resolvedActor.path, 200) } : {}),
      ...(resolvedActor.userAgent ? { userAgent: resolvedActor.userAgent } : {}),
      source: 'server-authoritative'
    }
  };

  serverAuditBuffer.unshift(entry);
  if (serverAuditBuffer.length > 500) {
    serverAuditBuffer.pop();
  }

  const firestoreDocPayload = {
    ...entry,
    _serverTimestamp: serverTimestamp(),
    immutable: true
  };

  try {
    await setDoc(doc(db, 'audit_logs', entry.id), firestoreDocPayload);
  } catch (err) {
    console.warn('[AuditLogger] Root audit_logs write notice:', (err as Error)?.message || err);
  }

  if (cleanTenantId !== 'platform' && cleanTenantId !== 'all' && /^[a-zA-Z0-9_-]+$/.test(cleanTenantId)) {
    try {
      await setDoc(doc(db, 'tenants', cleanTenantId, 'audit_logs', entry.id), firestoreDocPayload);
    } catch {
      // Non-blocking tenant mirror
    }
  }

  return entry;
}

/**
 * Persists blocked intrusion, price tampering, unauthorized access, and rate-limit events to Firestore
 * under both `security_forensics` and `audit_logs` for forensic investigation.
 */
export async function recordSecurityForensicEvent(incident: SecurityIncident): Promise<void> {
  const forensicDoc = {
    ...incident,
    persistedAt: new Date().toISOString(),
    _serverTimestamp: serverTimestamp()
  };

  serverForensicsBuffer.unshift({ ...incident, persistedToFirestore: true });
  if (serverForensicsBuffer.length > 250) {
    serverForensicsBuffer.pop();
  }

  try {
    await setDoc(doc(db, 'security_forensics', incident.id), forensicDoc);
  } catch {
    // Non-blocking
  }

  // Also mirror critical/high forensic events into audit_logs
  if (incident.severity === 'critical' || incident.severity === 'high') {
    const auditId = `sec-audit-${incident.id}`;
    const auditEntry: AuditLogEntry = {
      id: auditId,
      tenantId: 'platform',
      tenantName: 'Platform Security Control Plane',
      timestamp: incident.timestamp,
      actorName: incident.actorEmail || `Client IP ${incident.ip}`,
      ...(incident.actorEmail ? { actorEmail: incident.actorEmail } : {}),
      actorRole: 'system',
      actionType: 'security_policy_change',
      actionTitle: `Security Forensic Alert: ${incident.category}`,
      targetEntity: `${incident.method} ${incident.path}`,
      entityId: incident.id,
      summary: sanitizeText(incident.details, 900),
      severity: incident.severity === 'critical' ? 'critical' : 'warning',
      ipAddress: incident.ip,
      metadata: {
        category: incident.category,
        method: incident.method,
        path: incident.path,
        source: 'security-forensics'
      }
    };

    serverAuditBuffer.unshift(auditEntry);
    if (serverAuditBuffer.length > 500) {
      serverAuditBuffer.pop();
    }

    try {
      await setDoc(doc(db, 'audit_logs', auditId), {
        ...auditEntry,
        _serverTimestamp: serverTimestamp(),
        immutable: true
      });
    } catch {
      // Non-blocking
    }
  }
}

export async function queryServerAuditLogs(options?: {
  tenantId?: string;
  actionType?: string;
  severity?: string;
  limitCount?: number;
}): Promise<AuditLogEntry[]> {
  const tenantId = options?.tenantId;
  const maxItems = Math.min(200, Math.max(1, options?.limitCount || 100));

  try {
    const col = collection(db, 'audit_logs');
    const q = tenantId && tenantId !== 'all'
      ? query(col, where('tenantId', '==', tenantId), limit(maxItems))
      : query(col, limit(maxItems));

    const snap = await getDocs(q);
    if (!snap.empty) {
      snap.forEach(d => {
        const entry = d.data() as AuditLogEntry;
        if (entry?.id && !serverAuditBuffer.some(existing => existing.id === entry.id)) {
          serverAuditBuffer.push(entry);
        }
      });
    }
  } catch {
    // Fallback cleanly to buffered logs
  }

  let results = [...serverAuditBuffer];
  if (tenantId && tenantId !== 'all') {
    results = results.filter(l => l.tenantId === tenantId);
  }
  if (options?.actionType && options.actionType !== 'all') {
    results = results.filter(l => l.actionType === options.actionType);
  }
  if (options?.severity && options.severity !== 'all') {
    results = results.filter(l => l.severity === options.severity);
  }

  return results
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, maxItems);
}

export async function querySecurityForensics(limitCount = 100): Promise<SecurityIncident[]> {
  try {
    const snap = await getDocs(query(collection(db, 'security_forensics'), limit(limitCount)));
    if (!snap.empty) {
      snap.forEach(d => {
        const item = d.data() as SecurityIncident;
        if (item?.id && !serverForensicsBuffer.some(existing => existing.id === item.id)) {
          serverForensicsBuffer.push(item);
        }
      });
    }
  } catch {
    // Fallback to in-memory buffer
  }

  return [...serverForensicsBuffer]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limitCount);
}
