import express from 'express';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { globalRateLimitStore } from './src/server/rateLimiter';
import { firestoreDatabaseService } from './src/server/services/firestoreDatabase.service';
import analyticsRoutes from './src/server/routes/analytics.routes';

import { firebaseConfig } from './src/server/config/firebase';
import { injectTenantMetaTags } from './src/server/utils/seoMetaInjector';
import {
  securityGuardMiddleware,
  issueSessionToken,
  validateIdParams,
  requireSuperAdmin,
  requireTenantAccess,
  getSecurityIncidents,
  recordSecurityIncident,
  registerSecurityForensicSink
} from './src/server/middleware/securityGuard';
import {
  globalApiLimiter,
  authBruteForceLimiter,
  restaurantReadLimiter,
  restaurantWriteLimiter,
  orderSubmissionLimiter,
  adminControlLimiter,
  healthCheckLimiter
} from './src/server/middleware/rateLimiter.middleware';
import {
  recordServerAuditEvent,
  recordSecurityForensicEvent,
  queryServerAuditLogs,
  querySecurityForensics
} from './src/server/services/auditLogger.service';
import {
  ZodValidationHttpError,
  validateWithSchema,
  authRegisterSchema,
  authLoginSchema,
  credentialCreateSchema,
  credentialStatusSchema,
  tenantCreateSchema,
  tenantOwnerUpdateSchema,
  tenantGovernanceUpdateSchema,
  TENANT_OWNER_FORBIDDEN_FIELDS,
  TENANT_WEBSITE_CONTENT_FIELDS,
  platformDomainUpdateSchema,
  customDomainBindSchema,
  customDomainVerifySchema,
  categoryUpsertSchema,
  dishUpsertSchema,
  dishStockPatchSchema,
  orderCreateSchema,
  orderStatusPatchSchema,
  orderBatchSyncSchema,
  auditLogCreateSchema,
  reservationCreateSchema,
  reservationStatusSchema,
  staffMemberUpsertSchema,
  planConfigUpdateSchema,
  addonUpsertSchema,
  tenantEntitlementsAssignSchema,
  tableOccupancyUpdateSchema,
  v2PaymentCaptureSchema,
  loyaltyMemberUpsertSchema,
  supportTicketCreateSchema,
  supportTicketPatchSchema
} from './src/server/validation/schemas';

function handleValidationOrServiceError(
  res: express.Response,
  req: express.Request,
  err: any,
  fallbackStatus = 400
) {
  if (err instanceof ZodValidationHttpError) {
    if (err.isPriceTamper) {
      recordSecurityIncident({
        category: 'PRICE_TAMPER_ATTEMPT',
        severity: 'critical',
        ip: req.ip || 'unknown',
        method: req.method,
        path: req.path,
        actorEmail: req.authSession?.email,
        details: err.message
      });
    }
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      issues: err.issues
    });
  }
  const msg = String(err?.message || 'Server error');
  const isPriceErr = msg.includes('Price tampering') || msg.includes('Invalid item') || msg.includes('exceeds');
  const isConflict = msg.includes('already registered') || msg.includes('not accepting new orders');
  const status = isPriceErr ? 422 : isConflict ? 409 : fallbackStatus;
  return res.status(status).json({ success: false, error: msg });
}

function getCliFlag(name: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === `--${name}` && args[i + 1]) {
      return args[i + 1];
    }
    if (arg.startsWith(`--${name}=`)) {
      return arg.slice(name.length + 3);
    }
  }
  return undefined;
}

async function startServer() {
  const app = express();
  const cliPort = Number(getCliFlag('port'));
  const PORT = (Number.isInteger(cliPort) && cliPort > 0 ? cliPort : undefined) || Number(process.env.PORT) || 3000;
  const HOST = getCliFlag('host') || process.env.HOST || '0.0.0.0';

  try {
    // Initialize persistent Firestore database connection and seed defaults
    await firestoreDatabaseService.initialize();

    // Register Firestore persistence sink for security forensic events
    registerSecurityForensicSink(recordSecurityForensicEvent);

    app.disable('x-powered-by');
    app.set('trust proxy', 1);
    app.use(express.json({ limit: '5mb' }));
    app.use(securityGuardMiddleware);
    app.use('/api', globalApiLimiter);

    // -------------------------------------------------------------
    // BACKEND AUTH & TEST CREDENTIALS API ROUTES (Persistent in Firestore)
    // -------------------------------------------------------------

    // 1. Account Registration (Guaranteed Firestore user creation, anti-takeover guarded)
    app.post(
      '/api/auth/register',
      authBruteForceLimiter,
      async (req, res) => {
        try {
          const validated = validateWithSchema(authRegisterSchema, req.body || {});
          const { email, password, name, role = 'owner', phone, tenantId, pin } = validated;

          const sanitizedUser = await firestoreDatabaseService.registerUser({
            email,
            password,
            name,
            role,
            phone,
            tenantId,
            pin,
            actorIsSuperAdmin: Boolean(req.authSession?.isSuperAdmin)
          });

          const token = issueSessionToken({
            uid: sanitizedUser.uid,
            email: sanitizedUser.email,
            name: sanitizedUser.name,
            role: sanitizedUser.role,
            tenantId: sanitizedUser.tenantId,
            memberId: sanitizedUser.memberId,
            isSuperAdmin: sanitizedUser.isSuperAdmin
          });

          await recordServerAuditEvent({
            tenantId: sanitizedUser.tenantId || 'platform',
            actionType: 'security_policy_change',
            actionTitle: `Account Registered: ${sanitizedUser.email}`,
            targetEntity: sanitizedUser.email,
            entityId: sanitizedUser.uid,
            severity: 'info',
            summary: `Registered ${sanitizedUser.role} operator "${sanitizedUser.name}" (${sanitizedUser.email}).`,
            newValue: { role: sanitizedUser.role, tenantId: sanitizedUser.tenantId },
            req
          });

          return res.status(201).json({ success: true, user: sanitizedUser, token });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    // 2. Authentication Login (Brute-force rate limited, returns signed HMAC session token)
    app.post(
      '/api/auth/login',
      authBruteForceLimiter,
      async (req, res) => {
        try {
          const { identifier, password } = validateWithSchema(authLoginSchema, req.body || {});

          const authResult = await firestoreDatabaseService.authenticateUser(identifier, password);
          if (!authResult) {
            recordSecurityIncident({
              category: 'UNAUTHORIZED_ADMIN_ACCESS',
              severity: 'medium',
              ip: req.ip || 'unknown',
              method: req.method,
              path: req.path,
              actorEmail: identifier,
              details: `Failed authentication attempt for identifier "${identifier}"`
            });
            return res.status(401).json({
              success: false,
              error: 'Invalid credentials. Please verify your email/Member ID and password.'
            });
          }

          const token = issueSessionToken({
            uid: authResult.user.uid,
            email: authResult.user.email,
            name: authResult.user.name,
            role: authResult.user.role,
            tenantId: authResult.user.tenantId,
            memberId: authResult.user.memberId,
            isSuperAdmin: authResult.user.isSuperAdmin
          });

          if (authResult.user.isSuperAdmin || ['owner', 'admin', 'manager'].includes(authResult.user.role)) {
            await recordServerAuditEvent({
              tenantId: authResult.user.isSuperAdmin ? 'platform' : (authResult.user.tenantId || 'platform'),
              actionType: 'security_policy_change',
              actionTitle: `Privileged Sign-In (${authResult.user.role})`,
              targetEntity: authResult.user.email,
              entityId: authResult.user.uid,
              severity: 'info',
              summary: `Authenticated ${authResult.user.role} operator ${authResult.user.name} (${authResult.user.email}).`,
              actor: {
                uid: authResult.user.uid,
                name: authResult.user.name,
                email: authResult.user.email,
                role: authResult.user.isSuperAdmin ? 'super_admin' : authResult.user.role === 'owner' ? 'owner' : 'manager'
              },
              req
            });
          }

          return res.json({
            success: true,
            user: authResult.user,
            token,
            targetUrl: authResult.targetUrl
          });
        } catch (err: any) {
          if (err instanceof ZodValidationHttpError) {
            return handleValidationOrServiceError(res, req, err, 400);
          }
          const isDeactivated = err?.message?.includes('DEACTIVATED') || err?.message?.includes('suspended');
          return res.status(isDeactivated ? 403 : 500).json({
            success: false,
            error: err?.message || 'Server error during authentication'
          });
        }
      }
    );

    // 2b. Verify Real Firebase ID Token & Exchange for Signed Platform RBAC Token
    app.post(
      '/api/auth/session',
      authBruteForceLimiter,
      async (req, res) => {
        try {
          const { idToken, tenantId } = req.body || {};
          if (!idToken || typeof idToken !== 'string') {
            return res.status(400).json({ success: false, error: 'Firebase idToken is required' });
          }

          const apiKey = firebaseConfig.apiKey;
          if (!apiKey) {
            return res.status(500).json({ success: false, error: 'Firebase identity configuration unavailable' });
          }

          const verifyRes = await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken })
            }
          );

          if (!verifyRes.ok) {
            recordSecurityIncident({
              category: 'UNAUTHORIZED_ADMIN_ACCESS',
              severity: 'high',
              ip: req.ip || 'unknown',
              method: 'POST',
              path: '/api/auth/session',
              details: 'Rejected forged or expired Firebase idToken during session exchange'
            });
            return res.status(401).json({ success: false, error: 'Invalid or expired Firebase ID token.' });
          }

          const verifyJson = (await verifyRes.json()) as {
            users?: Array<{ localId: string; email?: string; displayName?: string; emailVerified?: boolean }>;
          };
          const fbUser = verifyJson.users?.[0];
          if (!fbUser || !fbUser.email) {
            return res.status(401).json({ success: false, error: 'Unable to verify Firebase user identity.' });
          }

          const resolvedUser = await firestoreDatabaseService.resolveVerifiedFirebaseSession({
            uid: fbUser.localId,
            email: fbUser.email,
            name: fbUser.displayName,
            tenantId
          });

          const token = issueSessionToken({
            uid: resolvedUser.uid,
            email: resolvedUser.email,
            name: resolvedUser.name,
            role: resolvedUser.role,
            tenantId: resolvedUser.tenantId,
            memberId: resolvedUser.memberId,
            isSuperAdmin: resolvedUser.isSuperAdmin
          });

          return res.json({ success: true, user: resolvedUser, token });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message || 'Failed to verify session' });
        }
      }
    );

    // 2c. Explicit Auth Logout Endpoint (Logs session termination audit event & clears active server context)
    app.post('/api/auth/logout', async (req, res) => {
      try {
        if (req.authSession) {
          await recordServerAuditEvent({
            tenantId: req.authSession.isSuperAdmin ? 'platform' : (req.authSession.tenantId || 'platform'),
            actionType: 'security_policy_change',
            actionTitle: `Operator Signed Out (${req.authSession.role})`,
            targetEntity: req.authSession.email,
            entityId: req.authSession.uid,
            severity: 'info',
            summary: `Terminated authenticated ${req.authSession.role} session for ${req.authSession.email}.`,
            req
          }).catch(() => {});
        }
        return res.json({ success: true, message: 'Session terminated cleanly' });
      } catch (err: any) {
        return res.status(200).json({ success: true, message: 'Session cleared locally' });
      }
    });

    // 3. Super Admin Test Credentials List Endpoint (Masks secrets unless Super Admin)
    app.get('/api/auth/credentials', restaurantReadLimiter, async (req, res) => {
      try {
        const { status, role } = req.query;
        const list = await firestoreDatabaseService.getCredentials(status as string, role as string);
        const isSuper = Boolean(req.authSession?.isSuperAdmin);
        const safeList = isSuper
          ? list
          : list.map(c => ({
              ...c,
              password: '••••••••',
              pin: '••••'
            }));
        res.json({ success: true, count: safeList.length, data: safeList, redacted: !isSuper });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err?.message });
      }
    });

    // 4. Create New Test Credential (Strictly Super Admin)
    app.post('/api/auth/credentials', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const validated = validateWithSchema(credentialCreateSchema, req.body || {});
        const created = await firestoreDatabaseService.createCredential(validated);
        await recordServerAuditEvent({
          tenantId: created.tenantId || 'platform',
          actionType: 'security_policy_change',
          actionTitle: `Credential Provisioned: ${created.memberId}`,
          targetEntity: created.memberId,
          entityId: created.id,
          severity: 'info',
          summary: `Created test credential ${created.memberId} (${created.role}) for ${created.email}.`,
          newValue: { memberId: created.memberId, role: created.role, status: created.status },
          req
        });
        return res.status(201).json({ success: true, credential: created });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 500);
      }
    });

    // 5. Toggle Test Credential Status (Strictly Super Admin)
    app.patch('/api/auth/credentials/:id/status', adminControlLimiter, validateIdParams(['id']), requireSuperAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const { status } = validateWithSchema(credentialStatusSchema, req.body || {});

        const updated = await firestoreDatabaseService.updateCredentialStatus(id, status);
        if (!updated) {
          return res.status(404).json({ success: false, error: 'Credential not found' });
        }

        await recordServerAuditEvent({
          tenantId: updated.tenantId || 'platform',
          actionType: 'security_policy_change',
          actionTitle: `Credential Status Changed: ${updated.memberId}`,
          targetEntity: updated.memberId,
          entityId: updated.id,
          severity: status === 'deactivated' ? 'warning' : 'info',
          summary: `Credential ${updated.memberId} (${updated.email}) set to ${status.toUpperCase()}.`,
          newValue: { status },
          req
        });

        return res.json({ success: true, id: updated.id, memberId: updated.memberId, status: updated.status });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 500);
      }
    });

    // 6. Delete Custom Test Credential (Strictly Super Admin)
    app.delete('/api/auth/credentials/:id', adminControlLimiter, validateIdParams(['id']), requireSuperAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const deleted = await firestoreDatabaseService.deleteCredential(id);
        if (!deleted) {
          return res.status(400).json({
            success: false,
            error: 'Credential not found or is a built-in credential that cannot be deleted (use Deactivate instead).'
          });
        }
        await recordServerAuditEvent({
          tenantId: 'platform',
          actionType: 'security_policy_change',
          actionTitle: `Custom Credential Deleted: ${id}`,
          targetEntity: id,
          entityId: id,
          severity: 'warning',
          summary: `Permanently removed custom credential "${id}".`,
          req
        });
        return res.json({ success: true, message: `Credential removed.` });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message || 'Failed to delete credential' });
      }
    });

    // -------------------------------------------------------------
    // PLATFORM HEALTH & SYSTEM METRICS
    // -------------------------------------------------------------

    // 1. Health check & Platform telemetry (Rate-limited with standard headers)
    app.get('/api/health', healthCheckLimiter, async (req, res) => {
      const tenants = await firestoreDatabaseService.getTenants();
      const credentials = await firestoreDatabaseService.getCredentials();

      res.json({
        status: 'healthy',
        platform: 'Multi-Tenant QR Digital Menu Platform SaaS v1',
        databaseEngine: 'Google Cloud Firestore',
        activeTenantsCount: tenants.length,
        credentialsCount: credentials.length,
        serverTime: new Date().toISOString(),
        version: '1.0.0'
      });
    });

    // 2. Rate Limit Metrics & Live Inspector
    app.get('/api/rate-limit-metrics', adminControlLimiter, (req, res) => {
      const metrics = globalRateLimitStore.getMetrics();
      res.json({
        success: true,
        data: metrics
      });
    });

    // -------------------------------------------------------------
    // TENANTS MANAGEMENT (Super Admin & Public Read)
    // -------------------------------------------------------------

    // 3. Tenants list endpoint
    app.get('/api/tenants', restaurantReadLimiter, async (req, res) => {
      try {
        const tenants = await firestoreDatabaseService.getTenants();
        res.json({ success: true, count: tenants.length, data: tenants });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Get single tenant
    app.get('/api/tenants/:id', restaurantReadLimiter, validateIdParams(['id']), async (req, res) => {
      try {
        const { id } = req.params;
        const tenant = await firestoreDatabaseService.getTenantById(id);
        if (!tenant) {
          return res.status(404).json({ success: false, error: 'Tenant not found' });
        }
        return res.json({ success: true, data: tenant });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Create new restaurant tenant (Onboarding wizard or Super Admin)
    app.post(
      '/api/tenants',
      restaurantWriteLimiter,
      async (req, res) => {
        try {
          const isSuper = Boolean(req.authSession?.isSuperAdmin);
          const validated = validateWithSchema(tenantCreateSchema, req.body || {}, { isPriceEndpoint: true });
          const created = await firestoreDatabaseService.createTenant(validated, {
            allowPrivilegeFields: isSuper
          });
          await recordServerAuditEvent({
            tenantId: created.id,
            tenantName: created.name,
            actionType: 'tenant_create',
            actionTitle: `Restaurant Tenant Provisioned: ${created.name}`,
            targetEntity: created.name,
            entityId: created.id,
            severity: 'info',
            summary: `Provisioned restaurant "${created.name}" (slug: ${created.slug}, plan: ${created.plan}).`,
            newValue: { plan: created.plan, status: created.status, tableCount: created.tableCount },
            req
          });
          return res.status(201).json({ success: true, data: created });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    // Update restaurant tenant:
    // - Restaurant Owner / Management Team -> websiteConfig, contact details, menu, floors (validated via tenantOwnerUpdateSchema)
    // - Super Admin -> SaaS governance, billing, verification, entitlements ONLY (validated via tenantGovernanceUpdateSchema; CANNOT modify restaurant websiteConfig/menus)
    app.patch(
      '/api/tenants/:id',
      restaurantWriteLimiter,
      validateIdParams(['id']),
      requireTenantAccess(req => req.params.id, { allowSuperAdmin: true }),
      async (req, res) => {
        try {
          const { id } = req.params;
          const isSuper = Boolean(req.authSession?.isSuperAdmin || req.authSession?.role === 'super-admin');
          const rawBody = req.body && typeof req.body === 'object' ? req.body : {};
          const keys = Object.keys(rawBody);
          const beforeTenant = await firestoreDatabaseService.getTenantById(id);

          if (isSuper) {
            const attemptedWebsiteKeys = keys.filter(k => TENANT_WEBSITE_CONTENT_FIELDS.has(k));
            if (attemptedWebsiteKeys.length > 0) {
              recordSecurityIncident({
                category: 'UNAUTHORIZED_ADMIN_ACCESS',
                severity: 'high',
                ip: req.ip || 'unknown',
                method: req.method,
                path: req.path,
                actorEmail: req.authSession?.email,
                details: `Super Admin blocked from modifying restaurant website fields: ${attemptedWebsiteKeys.join(', ')}`
              });
              return res.status(403).json({
                success: false,
                error: 'Forbidden: Super Admin does not have access to modify restaurant website configurations or menus. Only the restaurant owner and management team can edit website settings.'
              });
            }

            const validatedGov = validateWithSchema(tenantGovernanceUpdateSchema, rawBody, { isPriceEndpoint: true });
            const updated = await firestoreDatabaseService.updateTenant(id, validatedGov as any, { isSuperAdmin: true });
            if (!updated) {
              return res.status(404).json({ success: false, error: 'Tenant not found' });
            }

            const isBillingChange = 'plan' in validatedGov || 'planAmount' in validatedGov || 'paymentStatus' in validatedGov;
            await recordServerAuditEvent({
              tenantId: updated.id,
              tenantName: updated.name,
              actionType: isBillingChange ? 'subscription_plan_update' : 'tenant_status_change',
              actionTitle: isBillingChange
                ? `SaaS Subscription / Billing Updated: ${updated.name}`
                : `Tenant Governance Updated: ${updated.name}`,
              targetEntity: updated.name,
              entityId: updated.id,
              severity: isBillingChange || validatedGov.status === 'suspended' ? 'warning' : 'info',
              summary: `Super Admin updated governance fields [${keys.join(', ')}] on "${updated.name}".`,
              previousValue: beforeTenant
                ? {
                    plan: beforeTenant.plan,
                    planAmount: beforeTenant.planAmount,
                    paymentStatus: beforeTenant.paymentStatus,
                    status: beforeTenant.status,
                    isVerified: beforeTenant.isVerified
                  }
                : undefined,
              newValue: {
                plan: updated.plan,
                planAmount: updated.planAmount,
                paymentStatus: updated.paymentStatus,
                status: updated.status,
                isVerified: updated.isVerified
              },
              metadata: { changedFields: keys },
              req
            });

            return res.json({ success: true, data: updated });
          }

          // Owner / Management Team path
          const attemptedPrivilegeKeys = keys.filter(k => TENANT_OWNER_FORBIDDEN_FIELDS.has(k));
          if (attemptedPrivilegeKeys.length > 0) {
            recordSecurityIncident({
              category: 'UNAUTHORIZED_ADMIN_ACCESS',
              severity: 'high',
              ip: req.ip || 'unknown',
              method: req.method,
              path: req.path,
              actorEmail: req.authSession?.email,
              details: `Privilege escalation blocked: tenant role attempted modifying SaaS governance fields (${attemptedPrivilegeKeys.join(', ')})`
            });
            return res.status(403).json({
              success: false,
              error: 'Forbidden: Subscription billing and verification fields can only be updated by Super Admin.'
            });
          }

          const validatedOwner = validateWithSchema(tenantOwnerUpdateSchema, rawBody, { isPriceEndpoint: true });
          const updated = await firestoreDatabaseService.updateTenant(id, validatedOwner as any, { isSuperAdmin: false });
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }

          const isTableUpdate = validatedOwner.tableCount !== undefined && keys.length === 1;
          await recordServerAuditEvent({
            tenantId: updated.id,
            tenantName: updated.name,
            actionType: isTableUpdate ? 'table_count_update' : 'brand_settings_update',
            actionTitle: isTableUpdate
              ? `Floor Table Capacity Updated: ${updated.name}`
              : `Restaurant Configuration Updated: ${updated.name}`,
            targetEntity: updated.name,
            entityId: updated.id,
            severity: 'info',
            summary: `Updated restaurant workspace fields [${keys.join(', ')}] for "${updated.name}".`,
            previousValue: beforeTenant
              ? {
                  tableCount: beforeTenant.tableCount,
                  orderWorkflow: beforeTenant.orderWorkflow,
                  websiteConfigKeys: Object.keys(beforeTenant.websiteConfig || {})
                }
              : undefined,
            newValue: {
              tableCount: updated.tableCount,
              orderWorkflow: updated.orderWorkflow,
              changedFields: keys
            },
            metadata: { changedFields: keys },
            req
          });

          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    // Permanently delete restaurant tenant (Strictly Super Admin)
    app.delete('/api/tenants/:id', adminControlLimiter, validateIdParams(['id']), requireSuperAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const deleted = await firestoreDatabaseService.deleteTenant(id);
        if (!deleted) {
          return res.status(404).json({ success: false, error: 'Tenant not found' });
        }
        await recordServerAuditEvent({
          tenantId: id,
          actionType: 'tenant_status_change',
          actionTitle: `Restaurant Permanently Deleted: ${id}`,
          targetEntity: id,
          entityId: id,
          severity: 'critical',
          summary: `Super Admin permanently deleted restaurant tenant "${id}".`,
          req
        });
        return res.json({ success: true, message: 'Tenant deleted successfully' });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Super Admin: Verify Restaurant Tenant
    app.patch('/api/tenants/:id/verify', adminControlLimiter, validateIdParams(['id']), requireSuperAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const verified = await firestoreDatabaseService.verifyTenant(id);
        if (!verified) {
          return res.status(404).json({ success: false, error: 'Tenant not found' });
        }
        await recordServerAuditEvent({
          tenantId: verified.id,
          tenantName: verified.name,
          actionType: 'tenant_status_change',
          actionTitle: `Restaurant Verified & Approved: ${verified.name}`,
          targetEntity: verified.name,
          entityId: verified.id,
          severity: 'info',
          summary: `Verified tenant account "${verified.name}" (${verified.id}).`,
          newValue: { status: verified.status, isVerified: true, approvalStatus: 'approved' },
          req
        });
        return res.json({ success: true, message: 'Tenant verified successfully', data: verified });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Super Admin: Suspend Restaurant Tenant
    app.patch('/api/tenants/:id/suspend', adminControlLimiter, validateIdParams(['id']), requireSuperAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const { reason } = req.body;
        const suspended = await firestoreDatabaseService.suspendTenant(id, reason);
        if (!suspended) {
          return res.status(404).json({ success: false, error: 'Tenant not found' });
        }
        await recordServerAuditEvent({
          tenantId: suspended.id,
          tenantName: suspended.name,
          actionType: 'tenant_status_change',
          actionTitle: `Restaurant Suspended: ${suspended.name}`,
          targetEntity: suspended.name,
          entityId: suspended.id,
          severity: 'critical',
          summary: `Suspended tenant "${suspended.name}". Reason: ${suspended.suspendedReason}`,
          previousValue: { status: 'active' },
          newValue: { status: 'suspended', reason: suspended.suspendedReason },
          req
        });
        return res.json({ success: true, message: 'Tenant suspended successfully', data: suspended });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Super Admin: Activate / Reinstate Restaurant Tenant
    app.patch('/api/tenants/:id/activate', adminControlLimiter, validateIdParams(['id']), requireSuperAdmin, async (req, res) => {
      try {
        const { id } = req.params;
        const activated = await firestoreDatabaseService.activateTenant(id);
        if (!activated) {
          return res.status(404).json({ success: false, error: 'Tenant not found' });
        }
        await recordServerAuditEvent({
          tenantId: activated.id,
          tenantName: activated.name,
          actionType: 'tenant_status_change',
          actionTitle: `Restaurant Reactivated: ${activated.name}`,
          targetEntity: activated.name,
          entityId: activated.id,
          severity: 'info',
          summary: `Reinstated active operational status for "${activated.name}".`,
          previousValue: { status: 'suspended' },
          newValue: { status: 'active' },
          req
        });
        return res.json({ success: true, message: 'Tenant activated successfully', data: activated });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // -------------------------------------------------------------
    // PLATFORM ROOT DOMAIN & CUSTOM DOMAIN MANAGEMENT
    // -------------------------------------------------------------

    app.get('/api/platform/settings', restaurantReadLimiter, async (_req, res) => {
      try {
        const settings = await firestoreDatabaseService.getPlatformSettings();
        return res.json({ success: true, data: settings });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message || 'Failed to load platform settings' });
      }
    });

    app.patch('/api/platform/settings', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const prev = await firestoreDatabaseService.getPlatformSettings();
        const { platformBaseDomain } = validateWithSchema(platformDomainUpdateSchema, req.body || {});
        const updated = await firestoreDatabaseService.updatePlatformSettings(platformBaseDomain);
        await recordServerAuditEvent({
          tenantId: 'platform',
          actionType: 'security_policy_change',
          actionTitle: 'Platform Base Domain Updated',
          targetEntity: updated.platformBaseDomain,
          severity: 'warning',
          summary: `Platform base domain changed from "${prev.platformBaseDomain}" to "${updated.platformBaseDomain}".`,
          previousValue: { platformBaseDomain: prev.platformBaseDomain },
          newValue: { platformBaseDomain: updated.platformBaseDomain },
          req
        });
        return res.json({ success: true, data: updated });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 400);
      }
    });

    app.get('/api/domains', restaurantReadLimiter, async (req, res) => {
      try {
        const tenantId = req.query.tenantId as string | undefined;
        const list = await firestoreDatabaseService.getDomains(tenantId);
        return res.json({ success: true, count: list.length, data: list });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.get('/api/domains/resolve', restaurantReadLimiter, async (req, res) => {
      try {
        const rawHost =
          (req.query.host as string) ||
          (req.query.domain as string) ||
          (req.query.slug as string) ||
          (req.headers['x-forwarded-host'] as string) ||
          req.headers.host ||
          '';
        const tenant = await firestoreDatabaseService.resolveTenantByHostOrSlug(rawHost);
        if (!tenant) {
          return res.status(404).json({ success: false, error: 'No tenant mapped to this domain or host', host: rawHost });
        }
        return res.json({ success: true, data: tenant });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.get('/api/domains/check-dns', restaurantReadLimiter, async (req, res) => {
      try {
        const rawDomain = (req.query.domain as string) || '';
        const expectedTenantId = (req.query.tenantId as string) || undefined;
        if (!rawDomain.trim()) {
          return res.status(400).json({ success: false, error: 'domain query parameter is required' });
        }
        const status = await firestoreDatabaseService.checkDomainDnsStatus(rawDomain, expectedTenantId);
        return res.json({ success: true, data: status });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message || 'Failed to check DNS status' });
      }
    });

    app.post('/api/domains', restaurantWriteLimiter, requireTenantAccess(req => req.body?.tenantId, { allowSuperAdmin: true }), async (req, res) => {
      try {
        const { tenantId, domain } = validateWithSchema(customDomainBindSchema, req.body || {});
        const result = await firestoreDatabaseService.bindCustomDomain(tenantId, domain);
        await recordServerAuditEvent({
          tenantId,
          tenantName: result.tenant.name,
          actionType: 'security_policy_change',
          actionTitle: `Custom Domain Bound: ${domain}`,
          targetEntity: domain,
          severity: 'info',
          summary: `Bound custom domain "${domain}" to "${result.tenant.name}".`,
          newValue: { domain, status: result.mapping.status },
          req
        });
        return res.status(201).json({ success: true, data: result });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 400);
      }
    });

    app.post('/api/domains/verify', restaurantWriteLimiter, requireTenantAccess(req => req.body?.tenantId, { allowSuperAdmin: true }), async (req, res) => {
      try {
        const { tenantId } = validateWithSchema(customDomainVerifySchema, req.body || {});
        const result = await firestoreDatabaseService.verifyCustomDomain(tenantId);
        await recordServerAuditEvent({
          tenantId,
          tenantName: result.tenant.name,
          actionType: 'security_policy_change',
          actionTitle: `Custom Domain Verified: ${result.mapping.domain}`,
          targetEntity: result.mapping.domain,
          severity: 'info',
          summary: `Verified custom domain "${result.mapping.domain}" via ${result.verifiedVia}.`,
          newValue: { verified: result.verified, verifiedVia: result.verifiedVia },
          req
        });
        return res.json({ success: true, data: result });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 400);
      }
    });

    app.delete(
      '/api/domains/:tenantId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId, { allowSuperAdmin: true }),
      async (req, res) => {
        try {
          const { tenantId } = req.params;
          const updated = await firestoreDatabaseService.removeCustomDomain(tenantId);
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }
          await recordServerAuditEvent({
            tenantId,
            tenantName: updated.name,
            actionType: 'security_policy_change',
            actionTitle: `Custom Domain Detached`,
            targetEntity: updated.name,
            severity: 'warning',
            summary: `Detached custom domain from "${updated.name}"; reverted to ${updated.subdomain}.`,
            req
          });
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    // -------------------------------------------------------------
    // MENU & CATALOG READ/WRITE PER TENANT
    // -------------------------------------------------------------

    // 4. Rate-limited Menu Read API per Tenant
    app.get('/api/menu/:tenantId', restaurantReadLimiter, async (req, res) => {
      try {
        const { tenantId } = req.params;
        const tenant = await firestoreDatabaseService.getTenantById(tenantId);
        if (!tenant) {
          return res.status(404).json({ success: false, error: 'Tenant not found', tenantId });
        }
        if (tenant.status === 'suspended') {
          return res.status(403).json({
            success: false,
            error: 'Tenant Suspended',
            message: 'This restaurant instance is currently suspended. Please contact platform administration.'
          });
        }

        res.json({
          success: true,
          tenantId: tenant.id,
          restaurantName: tenant.name,
          categories: tenant.categories,
          dishesCount: tenant.dishes?.length || 0,
          dishes: tenant.dishes
        });
      } catch (err: any) {
        res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.post(
      '/api/menu/:tenantId/categories',
      restaurantWriteLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId } = req.params;
          const validatedCat = validateWithSchema(categoryUpsertSchema, req.body || {});
          const category = await firestoreDatabaseService.upsertCategory(tenantId, validatedCat);
          if (!category) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }
          await recordServerAuditEvent({
            tenantId,
            actionType: 'category_create',
            actionTitle: `Category Saved: ${category.name}`,
            targetEntity: category.name,
            entityId: category.id,
            severity: 'info',
            summary: `Created/saved menu category "${category.name}" (${category.id}).`,
            newValue: { id: category.id, name: category.name, isAvailable: category.isAvailable },
            req
          });
          return res.status(201).json({ success: true, data: category });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.patch(
      '/api/menu/:tenantId/categories/:categoryId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'categoryId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, categoryId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const prevCat = tenantBefore?.categories?.find((c: any) => c.id === categoryId);
          const validatedCat = validateWithSchema(categoryUpsertSchema, { ...(req.body || {}), id: categoryId });
          const category = await firestoreDatabaseService.upsertCategory(tenantId, validatedCat);
          if (!category) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }
          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: 'category_update',
            actionTitle: `Category Updated: ${category.name}`,
            targetEntity: category.name,
            entityId: category.id,
            severity: 'info',
            summary: `Updated menu category "${category.name}" (${category.id}).`,
            previousValue: prevCat ? { name: prevCat.name, isAvailable: prevCat.isAvailable } : undefined,
            newValue: { name: category.name, isAvailable: category.isAvailable },
            req
          });
          return res.json({ success: true, data: category });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.delete(
      '/api/menu/:tenantId/categories/:categoryId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'categoryId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, categoryId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const prevCat = tenantBefore?.categories?.find((c: any) => c.id === categoryId);
          const deleted = await firestoreDatabaseService.deleteCategory(tenantId, categoryId);
          if (!deleted) {
            return res.status(404).json({ success: false, error: 'Category or tenant not found' });
          }
          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: 'category_delete',
            actionTitle: `Category Removed: ${prevCat?.name || categoryId}`,
            targetEntity: prevCat?.name || categoryId,
            entityId: categoryId,
            severity: 'warning',
            summary: `Deleted menu category "${prevCat?.name || categoryId}" (${categoryId}).`,
            previousValue: prevCat ? { id: prevCat.id, name: prevCat.name } : undefined,
            req
          });
          return res.json({ success: true, message: 'Category removed' });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post(
      '/api/menu/:tenantId/dishes',
      restaurantWriteLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const validatedDish = validateWithSchema(dishUpsertSchema, req.body || {}, { isPriceEndpoint: true });
          const existingDish = validatedDish.id
            ? tenantBefore?.dishes?.find((d: any) => d.id === validatedDish.id)
            : undefined;

          const dish = await firestoreDatabaseService.upsertDish(tenantId, validatedDish);
          if (!dish) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }

          const priceChanged = existingDish && typeof existingDish.price === 'number' && existingDish.price !== dish.price;
          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: priceChanged ? 'price_change' : existingDish ? 'menu_item_update' : 'menu_item_create',
            actionTitle: priceChanged
              ? `Dish Price Updated: ${dish.name}`
              : existingDish
                ? `Dish Updated: ${dish.name}`
                : `New Dish Added: ${dish.name}`,
            targetEntity: dish.name,
            entityId: dish.id,
            severity: priceChanged ? 'warning' : 'info',
            summary: priceChanged
              ? `Changed price of "${dish.name}" from ₹${existingDish.price} to ₹${dish.price}.`
              : existingDish
                ? `Updated menu dish "${dish.name}" (Price: ₹${dish.price}).`
                : `Created menu dish "${dish.name}" at ₹${dish.price}.`,
            previousValue: existingDish ? { price: existingDish.price, name: existingDish.name, isAvailable: existingDish.isAvailable } : undefined,
            newValue: { price: dish.price, name: dish.name, isAvailable: dish.isAvailable },
            req
          });

          return res.status(201).json({ success: true, data: dish });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.put(
      '/api/menu/:tenantId/dishes/:dishId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'dishId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, dishId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const existingDish = tenantBefore?.dishes?.find((d: any) => d.id === dishId);
          const validatedDish = validateWithSchema(dishUpsertSchema, { ...(req.body || {}), id: dishId }, { isPriceEndpoint: true });
          const dish = await firestoreDatabaseService.upsertDish(tenantId, validatedDish);
          if (!dish) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }

          const priceChanged = existingDish && typeof existingDish.price === 'number' && existingDish.price !== dish.price;
          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: priceChanged ? 'price_change' : 'menu_item_update',
            actionTitle: priceChanged ? `Dish Price Updated: ${dish.name}` : `Dish Replaced: ${dish.name}`,
            targetEntity: dish.name,
            entityId: dish.id,
            severity: priceChanged ? 'warning' : 'info',
            summary: priceChanged
              ? `Updated price of "${dish.name}" from ₹${existingDish.price} to ₹${dish.price}.`
              : `Updated dish "${dish.name}" (₹${dish.price}).`,
            previousValue: existingDish ? { price: existingDish.price, name: existingDish.name } : undefined,
            newValue: { price: dish.price, name: dish.name },
            req
          });

          return res.json({ success: true, data: dish });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.patch(
      '/api/menu/:tenantId/dishes/:dishId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'dishId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, dishId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const existingDish = tenantBefore?.dishes?.find((d: any) => d.id === dishId);
          const validatedDish = validateWithSchema(dishUpsertSchema, { ...(req.body || {}), id: dishId }, { isPriceEndpoint: true });
          const dish = await firestoreDatabaseService.upsertDish(tenantId, validatedDish);
          if (!dish) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }

          const priceChanged = existingDish && typeof existingDish.price === 'number' && existingDish.price !== dish.price;
          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: priceChanged ? 'price_change' : 'menu_item_update',
            actionTitle: priceChanged ? `Dish Price Updated: ${dish.name}` : `Dish Updated: ${dish.name}`,
            targetEntity: dish.name,
            entityId: dish.id,
            severity: priceChanged ? 'warning' : 'info',
            summary: priceChanged
              ? `Changed price of "${dish.name}" from ₹${existingDish.price} to ₹${dish.price}.`
              : `Updated menu dish "${dish.name}" (₹${dish.price}).`,
            previousValue: existingDish ? { price: existingDish.price, name: existingDish.name, isAvailable: existingDish.isAvailable } : undefined,
            newValue: { price: dish.price, name: dish.name, isAvailable: dish.isAvailable },
            req
          });

          return res.json({ success: true, data: dish });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.patch(
      '/api/menu/:tenantId/dishes/:dishId/stock',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'dishId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, dishId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const existingDish = tenantBefore?.dishes?.find((d: any) => d.id === dishId);
          const prevAvailable = existingDish?.isAvailable ?? existingDish?.inStock ?? true;

          const { isAvailable, inStock, stockCount } = validateWithSchema(dishStockPatchSchema, req.body || {});
          const availableFlag = isAvailable !== undefined ? Boolean(isAvailable) : Boolean(inStock);
          const dish = await firestoreDatabaseService.upsertDish(tenantId, {
            id: dishId,
            isAvailable: availableFlag,
            inStock: availableFlag,
            ...(stockCount !== undefined ? { stockCount } : {})
          });
          if (!dish) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }

          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: 'dish_86_toggle',
            actionTitle: `86 Stock Status Changed: ${dish.name || dishId}`,
            targetEntity: dish.name || dishId,
            entityId: dishId,
            severity: availableFlag ? 'info' : 'warning',
            summary: `Set "${dish.name || dishId}" availability from ${prevAvailable ? 'IN STOCK' : '86 SOLD OUT'} to ${availableFlag ? 'IN STOCK' : '86 SOLD OUT'}.`,
            previousValue: prevAvailable,
            newValue: availableFlag,
            req
          });

          return res.json({ success: true, data: dish });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.delete(
      '/api/menu/:tenantId/dishes/:dishId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'dishId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, dishId } = req.params;
          const tenantBefore = await firestoreDatabaseService.getTenantById(tenantId);
          const existingDish = tenantBefore?.dishes?.find((d: any) => d.id === dishId);
          const deleted = await firestoreDatabaseService.deleteDish(tenantId, dishId);
          if (!deleted) {
            return res.status(404).json({ success: false, error: 'Dish or tenant not found' });
          }

          await recordServerAuditEvent({
            tenantId,
            tenantName: tenantBefore?.name,
            actionType: 'menu_item_delete',
            actionTitle: `Dish Removed: ${existingDish?.name || dishId}`,
            targetEntity: existingDish?.name || dishId,
            entityId: dishId,
            severity: 'warning',
            summary: `Removed dish "${existingDish?.name || dishId}" (last price: ₹${existingDish?.price ?? 0}) from menu.`,
            previousValue: existingDish ? { id: existingDish.id, name: existingDish.name, price: existingDish.price } : undefined,
            req
          });

          return res.json({ success: true, message: 'Dish deleted successfully' });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    // -------------------------------------------------------------
    // ORDERS & DISPATCH PIPELINE (Atomic Firestore Persistence + Server Price Verification)
    // -------------------------------------------------------------

    // Query orders by tenant (Requires staff/tenant access — Super Admin excluded)
    app.get('/api/orders', restaurantReadLimiter, requireTenantAccess(req => req.query.tenantId as string), async (req, res) => {
      try {
        const { tenantId } = req.query;
        const orders = await firestoreDatabaseService.getOrders(tenantId as string);
        return res.json({ success: true, count: orders.length, data: orders });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Query single order status in real-time
    app.get('/api/orders/:orderId', restaurantReadLimiter, validateIdParams(['orderId']), async (req, res) => {
      try {
        const { orderId } = req.params;
        const order = await firestoreDatabaseService.getOrderById(orderId);
        if (!order) {
          return res.status(200).json({
            success: true,
            found: false,
            orderId,
            status: 'received',
            message: 'Order active in kitchen display pipeline'
          });
        }
        return res.json({ success: true, found: true, order });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // Rate-limited Order / Booking Dispatch with Zod + Server-Side Price Verification
    app.post('/api/orders', orderSubmissionLimiter, async (req, res) => {
      try {
        const validatedOrder = validateWithSchema(orderCreateSchema, req.body || {}, { isPriceEndpoint: true });
        const order = await firestoreDatabaseService.createOrder(validatedOrder as any, req.ip || 'unknown');
        res.status(201).json({
          success: true,
          message: 'Order received and logged to kitchen KDS dispatch pipeline',
          orderId: order.id,
          ticketNumber: order.ticketNumber,
          receivedAt: order.createdAt,
          orderData: order
        });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 500);
      }
    });

    // Update order status (Strictly restaurant owner/management team/staff + Server Audit Trail)
    app.patch(
      '/api/orders/:orderId/status',
      restaurantWriteLimiter,
      validateIdParams(['orderId']),
      requireTenantAccess(),
      async (req, res) => {
        try {
          const { orderId } = req.params;
          const beforeOrder = await firestoreDatabaseService.getOrderById(orderId);
          const { status } = validateWithSchema(orderStatusPatchSchema, req.body || {});
          const updated = await firestoreDatabaseService.updateOrderStatus(orderId, status as any);
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Order not found' });
          }

          await recordServerAuditEvent({
            tenantId: updated.tenantId,
            actionType: 'order_status_update',
            actionTitle: `Order Status Updated: #${updated.id}`,
            targetEntity: `Order #${updated.id}`,
            entityId: updated.id,
            severity: status === 'cancelled' ? 'warning' : 'info',
            summary: `Changed order #${updated.id} status from "${beforeOrder?.status || 'unknown'}" to "${updated.status}".`,
            previousValue: beforeOrder?.status || 'unknown',
            newValue: updated.status,
            req
          });

          return res.json({ success: true, orderId: updated.id, status: updated.status, order: updated });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    // 5. Offline Queue Batch Synchronization Endpoint
    app.post('/api/orders/sync-batch', orderSubmissionLimiter, async (req, res) => {
      try {
        const { orders } = validateWithSchema(orderBatchSyncSchema, req.body || {}, { isPriceEndpoint: true });
        const syncResult = await firestoreDatabaseService.syncBatchOrders(orders as any);
        return res.status(200).json({
          success: true,
          message: `Successfully synchronized ${syncResult.syncedCount} offline orders (${syncResult.duplicatesSkipped} duplicates skipped)`,
          ...syncResult
        });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 500);
      }
    });

    // -------------------------------------------------------------
    // AUDIT LOGS (Tamper-evident server-side Firestore accountability logs)
    // -------------------------------------------------------------

    app.get(
      '/api/audit-logs',
      restaurantReadLimiter,
      requireTenantAccess(
        req => {
          const qTenant = req.query.tenantId as string | undefined;
          if (req.authSession?.isSuperAdmin || req.authSession?.role === 'super-admin') {
            return qTenant;
          }
          if (!qTenant || qTenant === 'all') {
            return req.authSession?.tenantId || 'unassigned';
          }
          return qTenant;
        },
        { allowSuperAdmin: true }
      ),
      async (req, res) => {
        try {
          const isSuper = Boolean(req.authSession?.isSuperAdmin || req.authSession?.role === 'super-admin');
          const requestedTenant = req.query.tenantId as string | undefined;
          const effectiveTenantId = isSuper
            ? requestedTenant
            : (requestedTenant && requestedTenant !== 'all' ? requestedTenant : req.authSession?.tenantId);
          const actionType = req.query.actionType as string | undefined;
          const severity = req.query.severity as string | undefined;
          const limitCount = Math.min(200, Math.max(1, Number(req.query.limit) || 100));

          const [legacyLogs, serverLogs] = await Promise.all([
            firestoreDatabaseService.getAuditLogs(effectiveTenantId),
            queryServerAuditLogs({ tenantId: effectiveTenantId, actionType, severity, limitCount })
          ]);

          const mergedMap = new Map<string, any>();
          for (const log of [...serverLogs, ...legacyLogs]) {
            if (!log?.id) continue;
            if (actionType && actionType !== 'all' && log.actionType !== actionType) continue;
            if (severity && severity !== 'all' && log.severity !== severity) continue;
            if (!mergedMap.has(log.id)) mergedMap.set(log.id, log);
          }

          const logs = Array.from(mergedMap.values())
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, limitCount);

          res.json({ success: true, count: logs.length, data: logs });
        } catch (err: any) {
          res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post('/api/audit-logs', restaurantWriteLimiter, async (req, res) => {
      try {
        const entry = validateWithSchema(auditLogCreateSchema, req.body || {});
        const saved = await recordServerAuditEvent({
          tenantId: entry.tenantId,
          tenantName: entry.tenantName,
          actionType: entry.actionType as any,
          actionTitle: entry.actionTitle || entry.actionType,
          targetEntity: entry.targetEntity || entry.tenantId,
          entityId: entry.entityId,
          summary: entry.summary || entry.actionTitle || `${entry.actionType} recorded`,
          severity: entry.severity as any,
          previousValue: entry.previousValue,
          newValue: entry.newValue,
          metadata: entry.metadata,
          actor: {
            name: entry.actorName,
            email: entry.actorEmail,
            role: entry.actorRole as any
          },
          req
        });
        await firestoreDatabaseService.addAuditLog(saved);
        res.status(201).json({ success: true, id: saved.id });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 500);
      }
    });

    // -------------------------------------------------------------
    // RESERVATIONS & TABLE BOOKINGS
    // -------------------------------------------------------------

    app.get('/api/reservations', restaurantReadLimiter, requireTenantAccess(req => req.query.tenantId as string), async (req, res) => {
      try {
        const tenantId = req.query.tenantId as string | undefined;
        const list = await firestoreDatabaseService.getReservations(tenantId);
        return res.json({ success: true, count: list.length, data: list });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.post(
      '/api/reservations',
      restaurantWriteLimiter,
      async (req, res) => {
        try {
          const validatedRes = validateWithSchema(reservationCreateSchema, req.body || {});
          const created = await firestoreDatabaseService.createReservation(validatedRes as any);
          await recordServerAuditEvent({
            tenantId: created.tenantId,
            actionType: 'table_booking_update',
            actionTitle: `Reservation Created: ${created.name}`,
            targetEntity: `Reservation ${created.id}`,
            entityId: created.id,
            severity: 'info',
            summary: `Booked table for ${created.guests} guests on ${created.date} at ${created.time}.`,
            newValue: { status: created.status, guests: created.guests, date: created.date },
            req
          });
          return res.status(201).json({ success: true, data: created });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.patch(
      '/api/reservations/:id',
      restaurantWriteLimiter,
      validateIdParams(['id']),
      requireTenantAccess(req => req.body?.tenantId),
      async (req, res) => {
        try {
          const { id } = req.params;
          const { status, assignedTable, tenantId } = validateWithSchema(reservationStatusSchema, req.body || {});
          const updated = await firestoreDatabaseService.updateReservationStatus(
            id,
            status,
            tenantId,
            assignedTable
          );
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Reservation not found' });
          }
          await recordServerAuditEvent({
            tenantId: updated.tenantId,
            actionType: 'table_booking_update',
            actionTitle: `Reservation Updated: #${updated.id}`,
            targetEntity: updated.name,
            entityId: updated.id,
            severity: updated.status === 'cancelled' ? 'warning' : 'info',
            summary: `Reservation #${updated.id} (${updated.name}) updated to status "${updated.status}"${updated.assignedTable ? ` (Table ${updated.assignedTable})` : ''}.`,
            newValue: { status: updated.status, assignedTable: updated.assignedTable },
            req
          });
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.delete(
      '/api/reservations/:id',
      restaurantWriteLimiter,
      validateIdParams(['id']),
      requireTenantAccess(req => req.query.tenantId as string),
      async (req, res) => {
        try {
          const { id } = req.params;
          const tenantId = req.query.tenantId as string | undefined;
          const deleted = await firestoreDatabaseService.deleteReservation(id, tenantId);
          if (!deleted) {
            return res.status(404).json({ success: false, error: 'Reservation not found' });
          }
          await recordServerAuditEvent({
            tenantId: tenantId || 'platform',
            actionType: 'table_booking_update',
            actionTitle: `Reservation Deleted: #${id}`,
            targetEntity: id,
            entityId: id,
            severity: 'warning',
            summary: `Deleted reservation #${id}.`,
            req
          });
          return res.json({ success: true, message: 'Reservation deleted successfully' });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    // -------------------------------------------------------------
    // TENANT STAFF ROSTER MANAGEMENT (Protected RBAC — Restaurant Owner & Team ONLY)
    // -------------------------------------------------------------

    app.get(
      '/api/staff/:tenantId',
      restaurantReadLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId } = req.params;
          const roster = await firestoreDatabaseService.getStaffRoster(tenantId);
          const sanitized = roster.map(m => ({ ...m, password: '••••••••' }));
          return res.json({ success: true, count: sanitized.length, data: sanitized });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post(
      '/api/staff/:tenantId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId } = req.params;
          const rosterBefore = await firestoreDatabaseService.getStaffRoster(tenantId);
          const validatedStaff = validateWithSchema(staffMemberUpsertSchema, req.body || {});
          const prevMember = rosterBefore.find(m => m.memberId.toUpperCase() === String(validatedStaff.memberId).toUpperCase());
          const saved = await firestoreDatabaseService.upsertStaffMember(tenantId, validatedStaff as any);
          await recordServerAuditEvent({
            tenantId,
            actionType: prevMember ? 'custom_role_update' : 'custom_role_create',
            actionTitle: prevMember ? `Staff Member Updated: ${saved.memberId}` : `Staff Member Added: ${saved.memberId}`,
            targetEntity: `${saved.name} (${saved.memberId})`,
            entityId: saved.memberId,
            severity: 'info',
            summary: `${prevMember ? 'Updated' : 'Added'} staff member "${saved.name}" (${saved.memberId}) with role "${saved.role}" and status "${saved.status}".`,
            previousValue: prevMember ? { role: prevMember.role, status: prevMember.status } : undefined,
            newValue: { role: saved.role, status: saved.status },
            req
          });
          return res.status(201).json({ success: true, data: { ...saved, password: '••••••••' } });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.patch(
      '/api/staff/:tenantId/:memberId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'memberId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, memberId } = req.params;
          const rosterBefore = await firestoreDatabaseService.getStaffRoster(tenantId);
          const prevMember = rosterBefore.find(m => m.memberId.toUpperCase() === memberId.toUpperCase());
          const validatedStaff = validateWithSchema(staffMemberUpsertSchema, { ...(req.body || {}), memberId });
          const saved = await firestoreDatabaseService.upsertStaffMember(tenantId, validatedStaff as any);
          await recordServerAuditEvent({
            tenantId,
            actionType: 'custom_role_update',
            actionTitle: `Staff Role/Status Updated: ${saved.memberId}`,
            targetEntity: `${saved.name} (${saved.memberId})`,
            entityId: saved.memberId,
            severity: saved.status === 'suspended' ? 'warning' : 'info',
            summary: `Updated staff member "${saved.name}" (${saved.memberId}): role "${saved.role}", status "${saved.status}".`,
            previousValue: prevMember ? { role: prevMember.role, status: prevMember.status } : undefined,
            newValue: { role: saved.role, status: saved.status },
            req
          });
          return res.json({ success: true, data: { ...saved, password: '••••••••' } });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.delete(
      '/api/staff/:tenantId/:memberId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'memberId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const { tenantId, memberId } = req.params;
          const deleted = await firestoreDatabaseService.deleteStaffMember(tenantId, memberId);
          if (!deleted) {
            return res.status(404).json({ success: false, error: 'Staff member not found' });
          }
          await recordServerAuditEvent({
            tenantId,
            actionType: 'security_policy_change',
            actionTitle: `Staff Member Removed: ${memberId}`,
            targetEntity: memberId,
            entityId: memberId,
            severity: 'warning',
            summary: `Removed staff member "${memberId}" from tenant "${tenantId}" roster.`,
            req
          });
          return res.json({ success: true, message: 'Staff member deleted' });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    // -------------------------------------------------------------
    // ZERO-DAY SECURITY TELEMETRY (Strictly Super Admin)
    // -------------------------------------------------------------
    app.get('/api/security/audit', adminControlLimiter, requireSuperAdmin, async (_req, res) => {
      const liveIncidents = getSecurityIncidents();
      const persistedIncidents = await querySecurityForensics(100);
      const mergedMap = new Map<string, any>();
      for (const inc of [...liveIncidents, ...persistedIncidents]) {
        if (inc?.id && !mergedMap.has(inc.id)) mergedMap.set(inc.id, inc);
      }
      const incidents = Array.from(mergedMap.values())
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, 150);

      res.json({
        success: true,
        shieldsActive: [
          'Strict CSP, HSTS & X-Content-Type-Options Security Headers',
          'Centralized Zod Server-Side Schema & Range Validation',
          'Server-Side Firestore Audit Logging & Security Forensics',
          'Tiered Brute-Force & Anti-Exhaustion Rate Limiting',
          'Super Admin <-> Restaurant Website Panel Isolation',
          'HMAC-SHA256 Bearer RBAC Enforcement',
          'Server-Authoritative Catalog Price Verification',
          'Deep Prototype Pollution & NoSQL Operator Stripping',
          'XSS Script & Event-Handler Sanitization',
          'Path Traversal & ID Poisoning Validation'
        ],
        blockedIncidentsCount: incidents.length,
        incidents
      });
    });

    // -------------------------------------------------------------
    // ANALYTICS & SCALABILITY TELEMETRY
    // -------------------------------------------------------------
    app.post('/api/rate-limits/reset', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      const tenantId = typeof req.body?.tenantId === 'string' ? req.body.tenantId : undefined;
      globalRateLimitStore.reset(tenantId);
      await recordServerAuditEvent({
        tenantId: tenantId || 'platform',
        actionType: 'security_policy_change',
        actionTitle: 'Rate Limiter Bucket Reset',
        targetEntity: tenantId || 'all-tenants',
        severity: 'warning',
        summary: `Super Admin manually reset rate-limiter windows for "${tenantId || 'ALL TENANTS'}".`,
        req
      });
      return res.json({ success: true, message: 'Rate limiter bucket reset' });
    });

    app.use('/api/analytics', restaurantReadLimiter, analyticsRoutes);

    // -------------------------------------------------------------
    // SUPER ADMIN COMPLETE BACKEND & DATABASE COMMAND API (/api/admin/*)
    // -------------------------------------------------------------

    app.get('/api/admin/users', adminControlLimiter, requireSuperAdmin, async (_req, res) => {
      try {
        const users = await firestoreDatabaseService.getUsers();
        return res.json({ success: true, count: users.length, data: users });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.patch(
      '/api/admin/users/:uid',
      adminControlLimiter,
      validateIdParams(['uid']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const { uid } = req.params;
          const updated = await firestoreDatabaseService.updateUser(uid, req.body || {});
          if (!updated) {
            return res.status(404).json({ success: false, error: 'User record not found' });
          }
          await recordServerAuditEvent({
            tenantId: updated.tenantId || 'platform',
            actionType: 'security_policy_change',
            actionTitle: `User Profile Updated: ${updated.email}`,
            targetEntity: updated.email,
            entityId: updated.uid,
            severity: updated.status === 'suspended' ? 'warning' : 'info',
            summary: `Super Admin updated user ${updated.email} (role=${updated.role}, status=${updated.status}, verified=${updated.isVerified}).`,
            req
          });
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get('/api/admin/admins', adminControlLimiter, requireSuperAdmin, async (_req, res) => {
      try {
        const admins = await firestoreDatabaseService.getAdmins();
        return res.json({ success: true, count: admins.length, data: admins });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.post('/api/admin/admins', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const { uid, email, name } = req.body || {};
        if (!uid || !email) {
          return res.status(400).json({ success: false, error: 'uid and email are required.' });
        }
        const record = await firestoreDatabaseService.grantAdmin(String(uid), String(email), name);
        await recordServerAuditEvent({
          tenantId: 'platform',
          actionType: 'security_policy_change',
          actionTitle: `Super Admin Privilege Granted: ${record.email}`,
          targetEntity: record.email,
          entityId: record.uid,
          severity: 'critical',
          summary: `Granted super-admin registry entry to UID "${record.uid}" (${record.email}).`,
          req
        });
        return res.status(201).json({ success: true, data: record });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.delete(
      '/api/admin/admins/:uid',
      adminControlLimiter,
      validateIdParams(['uid']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const { uid } = req.params;
          await firestoreDatabaseService.revokeAdmin(uid);
          await recordServerAuditEvent({
            tenantId: 'platform',
            actionType: 'security_policy_change',
            actionTitle: `Super Admin Privilege Revoked: ${uid}`,
            targetEntity: uid,
            entityId: uid,
            severity: 'warning',
            summary: `Revoked super-admin registry entry for UID "${uid}".`,
            req
          });
          return res.json({ success: true, message: 'Admin privilege revoked' });
        } catch (err: any) {
          return res.status(400).json({ success: false, error: err?.message });
        }
      }
    );

    app.get('/api/admin/orders', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const tenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : undefined;
        const orders = await firestoreDatabaseService.getOrders(tenantId);
        return res.json({ success: true, count: orders.length, data: orders });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.patch(
      '/api/admin/orders/:orderId',
      adminControlLimiter,
      validateIdParams(['orderId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const { orderId } = req.params;
          const { status } = validateWithSchema(orderStatusPatchSchema, req.body || {});
          const updated = await firestoreDatabaseService.updateOrderStatus(orderId, status as any);
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Order not found' });
          }
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.get('/api/admin/reservations', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const tenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : undefined;
        const list = await firestoreDatabaseService.getReservations(tenantId);
        return res.json({ success: true, count: list.length, data: list });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.post('/api/admin/reservations', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const validated = validateWithSchema(reservationCreateSchema, req.body || {});
        const created = await firestoreDatabaseService.createReservation(validated as any);
        return res.status(201).json({ success: true, data: created });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 500);
      }
    });

    app.patch(
      '/api/admin/reservations/:id',
      adminControlLimiter,
      validateIdParams(['id']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const { id } = req.params;
          const { status, tenantId } = validateWithSchema(reservationStatusSchema, req.body || {});
          const updated = await firestoreDatabaseService.updateReservationStatus(id, status, tenantId);
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Reservation not found' });
          }
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.delete(
      '/api/admin/reservations/:id',
      adminControlLimiter,
      validateIdParams(['id']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const { id } = req.params;
          const tenantId = typeof req.query.tenantId === 'string' ? req.query.tenantId : undefined;
          const deleted = await firestoreDatabaseService.deleteReservation(id, tenantId);
          return res.json({ success: true, deleted });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get(
      '/api/admin/staff/:tenantId',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const roster = await firestoreDatabaseService.getStaffRoster(req.params.tenantId);
          const sanitized = roster.map(m => ({ ...m, password: '••••••••' }));
          return res.json({ success: true, count: sanitized.length, data: sanitized });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post(
      '/api/admin/staff/:tenantId',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const validatedStaff = validateWithSchema(staffMemberUpsertSchema, req.body || {});
          const saved = await firestoreDatabaseService.upsertStaffMember(req.params.tenantId, validatedStaff as any);
          return res.status(201).json({ success: true, data: { ...saved, password: '••••••••' } });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 500);
        }
      }
    );

    app.delete(
      '/api/admin/staff/:tenantId/:memberId',
      adminControlLimiter,
      validateIdParams(['tenantId', 'memberId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const deleted = await firestoreDatabaseService.deleteStaffMember(req.params.tenantId, req.params.memberId);
          return res.json({ success: true, deleted });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get(
      '/api/admin/menu/:tenantId',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const tenant = await firestoreDatabaseService.getTenantById(req.params.tenantId);
          if (!tenant) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }
          return res.json({
            success: true,
            data: {
              tenantId: tenant.id,
              tenantName: tenant.name,
              categories: tenant.categories || [],
              dishes: tenant.dishes || []
            }
          });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.patch(
      '/api/admin/menu/:tenantId/dishes/:dishId/stock',
      adminControlLimiter,
      validateIdParams(['tenantId', 'dishId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const { tenantId, dishId } = req.params;
          const isAvailable = Boolean(req.body?.isAvailable);
          const updated = await firestoreDatabaseService.upsertDish(tenantId, {
            id: dishId,
            isAvailable,
            inStock: isAvailable
          });
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Dish not found for tenant' });
          }
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get(
      '/api/admin/content/:tenantId',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const items = await firestoreDatabaseService.getContentItems(req.params.tenantId);
          return res.json({ success: true, count: items.length, data: items });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post(
      '/api/admin/content/:tenantId',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const saved = await firestoreDatabaseService.upsertContentItem(req.params.tenantId, req.body || {});
          return res.status(201).json({ success: true, data: saved });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.delete(
      '/api/admin/content/:tenantId/:itemId',
      adminControlLimiter,
      validateIdParams(['tenantId', 'itemId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const deleted = await firestoreDatabaseService.deleteContentItem(req.params.tenantId, req.params.itemId);
          return res.json({ success: true, deleted });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get(
      '/api/tenants/:tenantId/table-occupancy',
      validateIdParams(['tenantId']),
      async (req, res) => {
        try {
          const list = await firestoreDatabaseService.getTableOccupancy(req.params.tenantId);
          return res.json({ success: true, count: list.length, data: list });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.patch(
      '/api/tenants/:tenantId/table-occupancy/:tableId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId', 'tableId']),
      requireTenantAccess(),
      async (req, res) => {
        try {
          const validated = validateWithSchema(tableOccupancyUpdateSchema, req.body || {});
          const saved = await firestoreDatabaseService.upsertTableOccupancy(req.params.tenantId, {
            ...validated,
            id: req.params.tableId
          });
          await recordServerAuditEvent({
            tenantId: req.params.tenantId,
            actionType: 'table_occupancy_update',
            actionTitle: `Table ${saved.tableNumber} Occupancy Updated`,
            targetEntity: `Table ${saved.tableNumber}`,
            entityId: saved.id,
            severity: saved.status === 'inactive' || saved.status === 'closed' ? 'warning' : 'info',
            summary: `Table ${saved.tableNumber} set to status "${saved.status}" (isActive=${saved.isActive !== false}).`,
            newValue: saved,
            req
          });
          return res.json({ success: true, data: saved });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    app.get(
      '/api/admin/table-occupancy/:tenantId',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const list = await firestoreDatabaseService.getTableOccupancy(req.params.tenantId);
          return res.json({ success: true, count: list.length, data: list });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.patch(
      '/api/admin/table-occupancy/:tenantId/:tableId',
      adminControlLimiter,
      validateIdParams(['tenantId', 'tableId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const saved = await firestoreDatabaseService.upsertTableOccupancy(req.params.tenantId, {
            ...(req.body || {}),
            id: req.params.tableId
          });
          return res.json({ success: true, data: saved });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get('/api/admin/sitemap-config', adminControlLimiter, requireSuperAdmin, async (_req, res) => {
      try {
        const cfg = await firestoreDatabaseService.getSitemapConfig();
        return res.json({ success: true, data: cfg });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.put('/api/admin/sitemap-config', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const saved = await firestoreDatabaseService.updateSitemapConfig(req.body || {});
        await recordServerAuditEvent({
          tenantId: 'platform',
          actionType: 'security_policy_change',
          actionTitle: 'Platform Sitemap & SEO Config Updated',
          targetEntity: '/sitemap.xml',
          severity: 'info',
          summary: `Updated sitemap configuration (includeTenants=${saved.includeTenants}, customPaths=${saved.customPaths.length}).`,
          req
        });
        return res.json({ success: true, data: saved });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    // -------------------------------------------------------------
    // EXTERNAL DOWNLOADS & STATICS
    // -------------------------------------------------------------


    // -------------------------------------------------------------
    // SAAS PLANS, PAID ADD-ONS & PER-TENANT ENTITLEMENT GOVERNANCE
    // -------------------------------------------------------------
    app.get('/api/entitlements-config', restaurantReadLimiter, async (_req, res) => {
      try {
        const catalog = await firestoreDatabaseService.getEntitlementsCatalog();
        return res.json({ success: true, data: catalog });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.get(
      '/api/tenants/:tenantId/effective-features',
      restaurantReadLimiter,
      validateIdParams(['tenantId']),
      async (req, res) => {
        try {
          const data = await firestoreDatabaseService.getTenantEffectiveEntitlements(req.params.tenantId);
          if (!data) {
            return res.status(404).json({ success: false, error: 'Tenant not found' });
          }
          return res.json({ success: true, data });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.get('/api/sa/entitlements-config', adminControlLimiter, requireSuperAdmin, async (_req, res) => {
      try {
        const [catalog, tenants] = await Promise.all([
          firestoreDatabaseService.getEntitlementsCatalog(),
          firestoreDatabaseService.getTenants()
        ]);
        const planCounts: Record<string, number> = { starter: 0, pro: 0, enterprise: 0 };
        for (const t of tenants) {
          const p = t.plan === 'starter' || t.plan === 'enterprise' ? t.plan : 'pro';
          planCounts[p] = (planCounts[p] || 0) + 1;
        }
        return res.json({ success: true, data: catalog, planCounts });
      } catch (err: any) {
        return res.status(500).json({ success: false, error: err?.message });
      }
    });

    app.put('/api/sa/plans/:planId', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const planId = String(req.params.planId || '').trim().toLowerCase();
        if (!['starter', 'pro', 'enterprise'].includes(planId)) {
          return res.status(400).json({ success: false, error: 'Invalid planId. Must be starter, pro, or enterprise.' });
        }
        const validated = validateWithSchema(planConfigUpdateSchema, req.body || {}, { isPriceEndpoint: true });
        const result = await firestoreDatabaseService.updatePlanConfig(planId, validated);
        await recordServerAuditEvent({
          tenantId: 'platform',
          actionType: 'subscription_plan_update',
          actionTitle: `SaaS Plan Matrix Updated: ${planId.toUpperCase()}`,
          targetEntity: `plans/${planId}`,
          severity: 'warning',
          summary: `Updated ${planId} plan pricing/features and synced ${result.syncedTenants} restaurants.`,
          newValue: result.catalog.plans[planId as 'starter' | 'pro' | 'enterprise'],
          req
        });
        return res.json({ success: true, data: result.catalog, syncedTenants: result.syncedTenants });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 400);
      }
    });

    app.post('/api/sa/addons', adminControlLimiter, requireSuperAdmin, async (req, res) => {
      try {
        const validated = validateWithSchema(addonUpsertSchema, req.body || {}, { isPriceEndpoint: true });
        const result = await firestoreDatabaseService.upsertAddonConfig(validated);
        await recordServerAuditEvent({
          tenantId: 'platform',
          actionType: 'feature_entitlement_update',
          actionTitle: `Paid Add-On Created: ${result.addon.name}`,
          targetEntity: result.addon.id,
          severity: 'info',
          summary: `Created paid add-on "${result.addon.name}" (₹${result.addon.amount} / ${result.addon.billingType}) unlocking "${result.addon.featureKey}".`,
          newValue: result.addon,
          req
        });
        return res.status(201).json({ success: true, addon: result.addon, data: result.catalog });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 400);
      }
    });

    app.put(
      '/api/sa/addons/:addonId',
      adminControlLimiter,
      validateIdParams(['addonId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const validated = validateWithSchema(addonUpsertSchema, req.body || {}, { isPriceEndpoint: true });
          const result = await firestoreDatabaseService.upsertAddonConfig({
            ...validated,
            id: req.params.addonId
          });
          await recordServerAuditEvent({
            tenantId: 'platform',
            actionType: 'feature_entitlement_update',
            actionTitle: `Paid Add-On Updated: ${result.addon.name}`,
            targetEntity: result.addon.id,
            severity: 'warning',
            summary: `Updated paid add-on "${result.addon.name}" amount to ₹${result.addon.amount} (${result.addon.billingType}).`,
            newValue: result.addon,
            req
          });
          return res.json({ success: true, addon: result.addon, data: result.catalog });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    app.delete(
      '/api/sa/addons/:addonId',
      adminControlLimiter,
      validateIdParams(['addonId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const result = await firestoreDatabaseService.deleteAddonConfig(req.params.addonId);
          await recordServerAuditEvent({
            tenantId: 'platform',
            actionType: 'feature_entitlement_update',
            actionTitle: `Paid Add-On Removed: ${req.params.addonId}`,
            targetEntity: req.params.addonId,
            severity: 'warning',
            summary: `Deleted paid add-on "${req.params.addonId}" and resynced affected tenants.`,
            req
          });
          return res.json({ success: true, deleted: result.deleted, data: result.catalog });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.put(
      '/api/sa/tenants/:tenantId/entitlements',
      adminControlLimiter,
      validateIdParams(['tenantId']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const validated = validateWithSchema(tenantEntitlementsAssignSchema, req.body || {}, { isPriceEndpoint: true });
          const result = await firestoreDatabaseService.assignTenantEntitlements(req.params.tenantId, validated);
          if (!result) {
            return res.status(404).json({ success: false, error: 'Restaurant tenant not found' });
          }
          await recordServerAuditEvent({
            tenantId: result.tenant.id,
            tenantName: result.tenant.name,
            actionType: 'subscription_plan_update',
            actionTitle: `Tenant Plan, Add-Ons & Features Assigned: ${result.tenant.name}`,
            targetEntity: result.tenant.name,
            entityId: result.tenant.id,
            severity: 'warning',
            summary: `Updated plan=${result.tenant.plan}, addons=${(result.tenant.purchasedAddonIds || []).length}, total=₹${result.billingSummary.totalAmount}/${result.billingSummary.billingCycle}.`,
            newValue: {
              plan: result.tenant.plan,
              purchasedAddonIds: result.tenant.purchasedAddonIds,
              addonPriceOverrides: result.tenant.addonPriceOverrides,
              featureOverrides: result.tenant.featureOverrides,
              totalAmount: result.billingSummary.totalAmount
            },
            req
          });
          return res.json({
            success: true,
            data: {
              tenant: result.tenant,
              resolvedFeatures: result.resolvedFeatures,
              billingSummary: result.billingSummary
            }
          });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    // -------------------------------------------------------------
    // SAAS V2: PAYMENT CAPTURE, LOYALTY LEDGER & PARTNER SUPPORT QUEUE
    // -------------------------------------------------------------
    app.post('/api/v2/payments/capture', orderSubmissionLimiter, async (req, res) => {
      try {
        const validated = validateWithSchema(v2PaymentCaptureSchema, req.body || {}, { isPriceEndpoint: true });
        const capture = await firestoreDatabaseService.captureV2Payment(validated);
        await recordServerAuditEvent({
          tenantId: capture.tenantId,
          actionType: 'order_status_update',
          actionTitle: `v2 Payment Captured (${capture.gateway.toUpperCase()})`,
          targetEntity: capture.orderId,
          entityId: capture.transactionId,
          severity: 'info',
          summary: `Captured ${capture.currency} ${capture.amount} for order ${capture.orderId} via ${capture.gateway}.`,
          newValue: { transactionId: capture.transactionId, amount: capture.amount, currency: capture.currency },
          req
        });
        return res.status(201).json({ success: true, data: capture });
      } catch (err: any) {
        return handleValidationOrServiceError(res, req, err, 400);
      }
    });

    app.get(
      '/api/v2/loyalty/:tenantId',
      restaurantReadLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const members = await firestoreDatabaseService.getLoyaltyMembers(req.params.tenantId);
          return res.json({ success: true, count: members.length, data: members });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post(
      '/api/v2/loyalty/:tenantId',
      restaurantWriteLimiter,
      validateIdParams(['tenantId']),
      requireTenantAccess(req => req.params.tenantId),
      async (req, res) => {
        try {
          const validated = validateWithSchema(loyaltyMemberUpsertSchema, req.body || {});
          const saved = await firestoreDatabaseService.upsertLoyaltyMember(req.params.tenantId, {
            ...validated,
            phone: validated.phone || '',
          });
          return res.status(201).json({ success: true, data: saved });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    app.get(
      '/api/support-tickets',
      restaurantReadLimiter,
      requireTenantAccess(
        req => {
          if (req.authSession?.isSuperAdmin || req.authSession?.role === 'super-admin') {
            return (req.query.tenantId as string | undefined) || 'platform';
          }
          return (req.query.tenantId as string | undefined) || req.authSession?.tenantId || 'unassigned';
        },
        { allowSuperAdmin: true }
      ),
      async (req, res) => {
        try {
          const isSuper = Boolean(req.authSession?.isSuperAdmin || req.authSession?.role === 'super-admin');
          const requestedTenant = req.query.tenantId as string | undefined;
          const filterTenant = isSuper
            ? (requestedTenant && requestedTenant !== 'all' ? requestedTenant : undefined)
            : (requestedTenant && requestedTenant !== 'all' ? requestedTenant : req.authSession?.tenantId);
          const tickets = await firestoreDatabaseService.getSupportTickets(filterTenant);
          return res.json({ success: true, count: tickets.length, data: tickets });
        } catch (err: any) {
          return res.status(500).json({ success: false, error: err?.message });
        }
      }
    );

    app.post(
      '/api/support-tickets',
      restaurantWriteLimiter,
      requireTenantAccess(req => req.body?.tenantId, { allowSuperAdmin: true }),
      async (req, res) => {
        try {
          const validated = validateWithSchema(supportTicketCreateSchema, req.body || {});
          const ticket = await firestoreDatabaseService.createSupportTicket({
            tenantId: validated.tenantId,
            tenantName: validated.tenantName || 'Restaurant Partner',
            ownerEmail: validated.ownerEmail,
            subject: validated.subject || 'Partner Support Request',
            category: validated.category,
            priority: validated.priority,
            message: validated.message || '',
          });
          await recordServerAuditEvent({
            tenantId: ticket.tenantId,
            tenantName: ticket.tenantName,
            actionType: 'security_policy_change',
            actionTitle: `Support Ticket Submitted: ${ticket.subject}`,
            targetEntity: ticket.id,
            entityId: ticket.id,
            severity: ticket.priority === 'urgent' ? 'warning' : 'info',
            summary: `${ticket.tenantName} opened ${ticket.category} ticket (${ticket.priority}): "${ticket.subject}".`,
            req
          });
          return res.status(201).json({ success: true, data: ticket });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    app.patch(
      '/api/support-tickets/:id',
      adminControlLimiter,
      validateIdParams(['id']),
      requireSuperAdmin,
      async (req, res) => {
        try {
          const validated = validateWithSchema(supportTicketPatchSchema, req.body || {});
          const updated = await firestoreDatabaseService.updateSupportTicket(req.params.id, validated);
          if (!updated) {
            return res.status(404).json({ success: false, error: 'Support ticket not found' });
          }
          await recordServerAuditEvent({
            tenantId: updated.tenantId,
            tenantName: updated.tenantName,
            actionType: 'security_policy_change',
            actionTitle: `Support Ticket Updated: #${updated.id}`,
            targetEntity: updated.id,
            entityId: updated.id,
            severity: 'info',
            summary: `Super Admin updated ticket #${updated.id} status to "${updated.status}".`,
            newValue: { status: updated.status, priority: updated.priority },
            req
          });
          return res.json({ success: true, data: updated });
        } catch (err: any) {
          return handleValidationOrServiceError(res, req, err, 400);
        }
      }
    );

    // Cloudflare Pages Distribution Zip (Safe external download, not bundled into dist)
    app.get('/api/download-dist', (req, res) => {
      const zipPath = path.join(process.cwd(), 'downloads', 'dist-cloudflare-clean.zip');
      res.download(zipPath, 'dist-cloudflare-clean.zip');
    });

    // Explicit 404 Handler for Unmatched API Routes (Prevents falling through to HTML index)
    app.all('/api/*', (req, res) => {
      res.status(404).json({
        success: false,
        error: `Endpoint not found: ${req.method} ${req.path}`,
        timestamp: new Date().toISOString()
      });
    });

    // Bulletproof Global Error Handler (Guarantees zero process crash on unexpected errors)
    app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
      console.error('[Backend Fault Guard Caught Error]:', err);
      const statusCode = err.status || err.statusCode || 500;
      res.status(statusCode).json({
        success: false,
        error: err.message || 'Internal Server Error',
        timestamp: new Date().toISOString()
      });
    });

    // -------------------------------------------------------------
    // DYNAMIC SEO CRAWLER ENDPOINTS (/sitemap.xml & /robots.txt)
    // -------------------------------------------------------------
    const DEFAULT_SITEMAP_ORIGIN = 'https://ais-dev-3aprc7khkgvzoyf5sh5h2b-805593203905.asia-southeast1.run.app';
    const resolveRequestOrigin = (req: express.Request): string => {
      const forwardedProto = typeof req.headers['x-forwarded-proto'] === 'string'
        ? req.headers['x-forwarded-proto'].split(',')[0].trim()
        : '';
      const proto = forwardedProto === 'http' || forwardedProto === 'https'
        ? forwardedProto
        : (req.protocol || 'https');
      const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
      const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : 'localhost:3000';
      return `${proto}://${safeHost}`;
    };

    app.get('/sitemap.xml', async (req, res, next) => {
      try {
        const fs = await import('fs/promises');
        const publicSitemapPath = path.join(process.cwd(), 'public', 'sitemap.xml');
        const xml = await fs.readFile(publicSitemapPath, 'utf-8');
        const origin = resolveRequestOrigin(req);
        let localizedXml = xml.split(DEFAULT_SITEMAP_ORIGIN).join(origin);

        // Append active tenant storefronts & Super Admin custom sitemap entries
        try {
          const [cfg, tenants] = await Promise.all([
            firestoreDatabaseService.getSitemapConfig(),
            firestoreDatabaseService.getTenants()
          ]);
          const today = new Date().toISOString().slice(0, 10);
          const extraEntries: string[] = [];

          if (cfg.includeTenants) {
            for (const tenant of tenants) {
              if (tenant.status === 'active' && tenant.slug) {
                const safeSlug = tenant.slug.replace(/[^a-zA-Z0-9_-]/g, '');
                if (safeSlug) {
                  extraEntries.push(
                    `  <url>\n    <loc>${origin}/menu?tenant=${safeSlug}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>`
                  );
                }
              }
            }
          }

          for (const cp of cfg.customPaths || []) {
            if (cp.path) {
              const safePath = cp.path.replace(/[<>&"']/g, '');
              extraEntries.push(
                `  <url>\n    <loc>${origin}${safePath.startsWith('/') ? safePath : `/${safePath}`}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${cp.changefreq || 'weekly'}</changefreq>\n    <priority>${cp.priority || '0.8'}</priority>\n  </url>`
              );
            }
          }

          if (extraEntries.length > 0 && localizedXml.includes('</urlset>')) {
            localizedXml = localizedXml.replace('</urlset>', `${extraEntries.join('\n')}\n</urlset>`);
          }
        } catch {
          // Serve base static localized sitemap cleanly on fallback
        }

        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(200).send(localizedXml);
      } catch {
        return next();
      }
    });

    app.get('/robots.txt', async (req, res, next) => {
      try {
        const fs = await import('fs/promises');
        const publicRobotsPath = path.join(process.cwd(), 'public', 'robots.txt');
        const txt = await fs.readFile(publicRobotsPath, 'utf-8');
        const origin = resolveRequestOrigin(req);
        const localizedTxt = txt.split(DEFAULT_SITEMAP_ORIGIN).join(origin);
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        return res.status(200).send(localizedTxt);
      } catch {
        return next();
      }
    });

    // -------------------------------------------------------------
    // VITE MIDDLEWARE / STATIC ASSETS WITH TENANT META INJECTION
    // -------------------------------------------------------------
    const resolveRequestTenantForSeo = async (req: express.Request) => {
      const explicitSlug = typeof req.query.tenant === 'string' ? req.query.tenant.trim() : '';
      if (explicitSlug) {
        return firestoreDatabaseService.resolveTenantByHostOrSlug(explicitSlug);
      }
      const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
        .split(',')[0]
        .split(':')[0]
        .trim()
        .toLowerCase();
      if (
        !rawHost ||
        rawHost === 'localhost' ||
        rawHost === '127.0.0.1' ||
        rawHost.endsWith('.run.app') ||
        rawHost.endsWith('.web.app') ||
        rawHost.endsWith('.firebaseapp.com')
      ) {
        return null;
      }
      return firestoreDatabaseService.resolveTenantByHostOrSlug(rawHost);
    };

    const httpServer = http.createServer(app);

    if (process.env.NODE_ENV !== 'production') {
      const isHmrDisabled = process.env.DISABLE_HMR === 'true';
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: isHmrDisabled ? false : { server: httpServer },
          watch: isHmrDisabled ? null : undefined,
        },
        appType: 'spa',
      });

      app.use(async (req, res, next) => {
        if (
          req.method !== 'GET' ||
          req.path.startsWith('/api') ||
          req.path.startsWith('/@') ||
          req.path.startsWith('/src/') ||
          req.path.startsWith('/node_modules/') ||
          /\.[a-zA-Z0-9]{2,8}$/.test(req.path) ||
          !String(req.headers.accept || '').includes('text/html')
        ) {
          return next();
        }
        try {
          const tenant = await resolveRequestTenantForSeo(req);
          if (!tenant) {
            return next();
          }
          const fs = await import('fs/promises');
          const templatePath = path.join(process.cwd(), 'index.html');
          const rawHtml = await fs.readFile(templatePath, 'utf-8');
          const viteHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
          const origin = resolveRequestOrigin(req);
          const injectedHtml = injectTenantMetaTags(viteHtml, tenant, `${origin}${req.originalUrl}`);
          return res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(injectedHtml);
        } catch {
          return next();
        }
      });

      app.use(vite.middlewares);
    } else {
      const distPath = path.join(process.cwd(), 'dist');
      app.use(express.static(distPath, { index: false }));
      app.get('*', async (req, res) => {
        try {
          const fs = await import('fs/promises');
          const rawHtml = await fs.readFile(path.join(distPath, 'index.html'), 'utf-8');
          const tenant = await resolveRequestTenantForSeo(req);
          if (!tenant) {
            return res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(rawHtml);
          }
          const origin = resolveRequestOrigin(req);
          const injectedHtml = injectTenantMetaTags(rawHtml, tenant, `${origin}${req.originalUrl}`);
          return res.status(200).setHeader('Content-Type', 'text/html; charset=utf-8').send(injectedHtml);
        } catch {
          return res.sendFile(path.join(distPath, 'index.html'));
        }
      });
    }

    // Process-level uncaught exception safeguards
    process.on('uncaughtException', (err) => {
      console.error('🛡️ [Process Guard] Uncaught Exception intercepted:', err);
    });

    process.on('unhandledRejection', (reason) => {
      console.error('🛡️ [Process Guard] Unhandled Rejection intercepted:', reason);
    });

    httpServer.on('error', (err) => {
      console.error(`❌ Server listen error on ${HOST}:${PORT}:`, err);
      process.exit(1);
    });

    httpServer.listen(PORT, HOST, () => {
      console.log(`🚀 Multi-Tenant QR Platform Server running on http://${HOST}:${PORT}`);
    });
  } catch (startupErr) {
    console.error('❌ Failed to start server:', startupErr);
    process.exit(1);
  }
}

startServer();
