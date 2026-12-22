import * as Sentry from '@sentry/react';
import { devLog } from '../utils/safeExternalLink';

// Sentry DSN configuration: Can be provided via VITE_SENTRY_DSN environment variable
const env: Record<string, string | boolean | undefined> = import.meta.env;
const SENTRY_DSN = typeof env.VITE_SENTRY_DSN === 'string' ? env.VITE_SENTRY_DSN : '';
const IS_DEV = typeof env.DEV === 'boolean' ? env.DEV : true;

let isSentryInitialized = false;

/**
 * Initializes Sentry for client-side crash telemetry and performance monitoring
 */
export function initSentry(): void {
  if (isSentryInitialized) return;

  try {
    Sentry.init({
      dsn: SENTRY_DSN || undefined, // If undefined, Sentry SDK operates in local mock mode without network errors
      enabled: Boolean(SENTRY_DSN) || IS_DEV,
      environment: typeof env.MODE === 'string' ? env.MODE : (IS_DEV ? 'development' : 'production'),
      release: 'foodie-bite-qr-platform@1.0.0',
      integrations: [
        Sentry.browserTracingIntegration(),
      ],
      tracesSampleRate: IS_DEV ? 1.0 : 0.2, // 20% in production, 100% in dev
      tracePropagationTargets: ['localhost', /^\/api/],
      beforeSend(event, hint) {
        // Filter out noisy, harmless browser extension or network abort errors
        const error = hint.originalException;
        if (error && typeof error === 'object' && 'name' in error) {
          if (error.name === 'AbortError' || error.name === 'ResizeObserver loop limit exceeded') {
            return null;
          }
        }
        return event;
      },
    });

    isSentryInitialized = true;
    devLog('[Sentry] Telemetry initialized successfully. DSN configured:', Boolean(SENTRY_DSN));
  } catch (err) {
    console.warn('[Sentry] Initialization bypassed or encountered issue:', err);
  }
}

/**
 * Captures an exception and reports it to Sentry with contextual metadata
 */
export function captureException(error: unknown, context?: { extra?: Record<string, any>; tags?: Record<string, string> }): string {
  try {
    if (context?.tags) {
      Sentry.setTags(context.tags);
    }
    const eventId = Sentry.captureException(error, {
      extra: context?.extra,
    });
    
    // Also record error in backend audit log if in browser environment
    if (typeof window !== 'undefined') {
      try {
        fetch('/api/audit-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: 'platform',
            tenantName: 'Platform Central',
            actorName: 'Sentry Crash Reporter',
            actorRole: 'system',
            actionType: 'system_error',
            actionTitle: 'Unhandled UI / Runtime Crash',
            targetEntity: error instanceof Error ? error.name : 'UnknownError',
            summary: error instanceof Error ? error.message : String(error),
            severity: 'critical'
          })
        }).catch(() => {/* non-blocking fallback */});
      } catch {
        // non-blocking
      }
    }

    return eventId || `local-err-${Date.now()}`;
  } catch (err) {
    console.error('[Sentry] Failed to capture exception:', err);
    return `fallback-${Date.now()}`;
  }
}

/**
 * Records a message or event in Sentry
 */
export function captureMessage(message: string, level: Sentry.SeverityLevel = 'info'): string {
  try {
    return Sentry.captureMessage(message, level);
  } catch {
    return '';
  }
}

/**
 * Adds an operational breadcrumb for debugging prior actions
 */
export function addBreadcrumb(category: string, message: string, data?: Record<string, any>): void {
  try {
    Sentry.addBreadcrumb({
      category,
      message,
      data,
      level: 'info',
      timestamp: Date.now() / 1000,
    });
  } catch {
    // ignore
  }
}

/**
 * Associates active user context with Sentry telemetry
 */
export function setSentryUser(user: { id?: string; email?: string; role?: string; tenantId?: string } | null): void {
  try {
    if (!user) {
      Sentry.setUser(null);
    } else {
      Sentry.setUser({
        id: user.id || 'anonymous',
        email: user.email,
        username: user.role,
        role: user.role,
        tenantId: user.tenantId,
      } as any);
    }
  } catch {
    // ignore
  }
}

/**
 * Check if Sentry is currently active
 */
export function isSentryActive(): boolean {
  return isSentryInitialized;
}
