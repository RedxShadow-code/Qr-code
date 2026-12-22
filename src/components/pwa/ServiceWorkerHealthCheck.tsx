import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import {
  inspectPwaHealth,
  PwaHealthReport,
  repairPwaAndReload,
} from '../../services/pwaHealthService';
import { offlineOrderSync } from '../../services/offlineOrderSync';
import { registerBackgroundSync } from '../../services/serviceWorkerRegistration';

export interface ServiceWorkerHealthCheckProps {
  variant?: 'light' | 'dark' | 'banner';
  onlyWhenDegraded?: boolean;
  className?: string;
  onReload?: () => void;
}

export const ServiceWorkerHealthCheck: React.FC<ServiceWorkerHealthCheckProps> = ({
  variant = 'light',
  onlyWhenDegraded = false,
  className = '',
  onReload,
}) => {
  const [report, setReport] = useState<PwaHealthReport | null>(null);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const [isRepairing, setIsRepairing] = useState<boolean>(false);
  const [isRetryingSync, setIsRetryingSync] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const runHealthCheck = useCallback(async (checkForWorkerUpdate = false) => {
    setIsChecking(true);
    try {
      if (checkForWorkerUpdate && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
        await reg?.update().catch(() => {});
      }
      const next = await inspectPwaHealth();
      setReport(next);
    } finally {
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    runHealthCheck(false);

    const handleNetworkOrQueueChange = () => {
      runHealthCheck(false);
    };

    window.addEventListener('online', handleNetworkOrQueueChange);
    window.addEventListener('offline', handleNetworkOrQueueChange);
    window.addEventListener('offline-order-queued', handleNetworkOrQueueChange);
    window.addEventListener('offline-orders-synced', handleNetworkOrQueueChange);

    let regCleanup: (() => void) | undefined;
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', handleNetworkOrQueueChange);
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (!reg) return;
          reg.addEventListener('updatefound', handleNetworkOrQueueChange);
          regCleanup = () => reg.removeEventListener('updatefound', handleNetworkOrQueueChange);
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener('online', handleNetworkOrQueueChange);
      window.removeEventListener('offline', handleNetworkOrQueueChange);
      window.removeEventListener('offline-order-queued', handleNetworkOrQueueChange);
      window.removeEventListener('offline-orders-synced', handleNetworkOrQueueChange);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('controllerchange', handleNetworkOrQueueChange);
      }
      regCleanup?.();
    };
  }, [runHealthCheck]);

  const handleRefreshAndReload = async () => {
    setIsRepairing(true);
    setActionMessage('Clearing stale caches and refreshing Service Worker...');
    try {
      await repairPwaAndReload({
        hardClearCaches: true,
        reloadFn: onReload,
      });
    } finally {
      setIsRepairing(false);
    }
  };

  const handleRetrySync = async () => {
    setIsRetryingSync(true);
    setActionMessage(null);
    try {
      const result = await offlineOrderSync.processPendingOrders();
      await registerBackgroundSync('sync-pending-orders');
      await runHealthCheck(false);
      if (result.succeeded > 0) {
        setActionMessage(`Synchronized ${result.succeeded} queued order${result.succeeded > 1 ? 's' : ''}.`);
      } else if (result.failed > 0) {
        setActionMessage(`${result.failed} order${result.failed > 1 ? 's' : ''} still failing sync. Try Refresh & Reload.`);
      } else {
        setActionMessage('Background sync queue verified.');
      }
    } finally {
      setIsRetryingSync(false);
    }
  };

  if (!report) {
    if (onlyWhenDegraded) return null;
    return (
      <section
        aria-label="Service Worker Health Check"
        className={`rounded-xl border border-stone-200 bg-white p-5 font-dm ${className}`}
      >
        <div className="flex items-center justify-between text-xs text-stone-600">
          <span>Inspecting Service Worker and cache status...</span>
          <RefreshCw className="w-4 h-4 animate-spin text-stone-500" />
        </div>
      </section>
    );
  }

  const needsAttention = report.staleCacheDetected || report.syncBroken || report.hasWaitingUpdate;
  if (onlyWhenDegraded && !needsAttention) {
    return null;
  }

  const isDark = variant === 'dark';

  const statusMeta = (() => {
    switch (report.overallStatus) {
      case 'sync-degraded':
        return {
          label: 'Background Sync Degraded',
          summary: report.syncIssueReason || 'Offline order synchronization needs attention.',
          icon: AlertTriangle,
          toneClass: isDark ? 'text-rose-300' : 'text-rose-700',
          borderClass: isDark ? 'border-rose-500/40' : 'border-rose-300',
          surfaceClass: isDark ? 'bg-rose-950/30' : 'bg-rose-50/70',
        };
      case 'stale-cache':
        return {
          label: 'Stale Cache Detected',
          summary: report.staleCacheReason || 'Cached assets are out of date.',
          icon: AlertTriangle,
          toneClass: isDark ? 'text-amber-300' : 'text-amber-800',
          borderClass: isDark ? 'border-amber-500/40' : 'border-amber-300',
          surfaceClass: isDark ? 'bg-amber-950/30' : 'bg-amber-50/70',
        };
      case 'offline-standby':
        return {
          label: 'Offline Standby Ready',
          summary: 'Operating from cached assets; queued orders will sync automatically when online.',
          icon: WifiOff,
          toneClass: isDark ? 'text-amber-300' : 'text-amber-800',
          borderClass: isDark ? 'border-amber-500/30' : 'border-amber-200',
          surfaceClass: isDark ? 'bg-slate-900' : 'bg-white',
        };
      case 'unsupported':
        return {
          label: 'Service Worker Unavailable',
          summary: 'This browser context does not expose Service Worker APIs.',
          icon: AlertTriangle,
          toneClass: isDark ? 'text-slate-300' : 'text-stone-700',
          borderClass: isDark ? 'border-slate-700' : 'border-stone-200',
          surfaceClass: isDark ? 'bg-slate-900' : 'bg-white',
        };
      default:
        return {
          label: 'PWA Healthy & Synchronized',
          summary: 'Service Worker controller, asset caches, and background sync queue are healthy.',
          icon: CheckCircle2,
          toneClass: isDark ? 'text-emerald-300' : 'text-emerald-700',
          borderClass: isDark ? 'border-slate-700' : 'border-stone-200',
          surfaceClass: isDark ? 'bg-slate-900' : 'bg-white',
        };
    }
  })();

  const StatusIcon = statusMeta.icon;
  const totalQueuedOrders =
    report.pendingOrdersCount + report.failedOrdersCount + report.workboxSyncQueueCount;

  if (variant === 'banner') {
    return (
      <aside
        aria-label="Service Worker Recovery Notice"
        role="status"
        aria-live="polite"
        className={`w-full border-b px-4 py-3 font-dm text-xs ${statusMeta.surfaceClass} ${statusMeta.borderClass} ${className}`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <StatusIcon className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${statusMeta.toneClass}`} />
            <div className="min-w-0">
              <p className={`font-semibold ${isDark ? 'text-white' : 'text-stone-900'}`}>
                {statusMeta.label}: <span className="font-normal">{statusMeta.summary}</span>
              </p>
              <p className={`text-[11px] font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
                Worker: {report.registrationState} · Caches: {report.cacheNames.length} ({report.cacheEntryCount} entries) · Sync Queue: {totalQueuedOrders}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(report.failedOrdersCount > 0 || report.pendingOrdersCount > 0) && report.isOnline && (
              <button
                type="button"
                onClick={handleRetrySync}
                disabled={isRetryingSync}
                className="min-h-[40px] px-4 py-2 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-stone-900 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isRetryingSync ? 'animate-spin' : ''}`} />
                <span>{isRetryingSync ? 'Syncing...' : 'Retry Sync'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRefreshAndReload}
              disabled={isRepairing}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-dark text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRepairing ? 'animate-spin' : ''}`} />
              <span>{isRepairing ? 'Reloading...' : 'Refresh & Reload'}</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <section
      aria-label="Service Worker Health Check"
      aria-live="polite"
      className={`rounded-xl border p-5 sm:p-6 font-dm shadow-xs space-y-5 ${statusMeta.surfaceClass} ${statusMeta.borderClass} ${className}`}
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <StatusIcon className={`w-5 h-5 shrink-0 ${statusMeta.toneClass}`} />
            <h3 className={`text-base font-bold ${isDark ? 'text-white' : 'text-stone-900'}`}>
              Service Worker &amp; PWA Health
            </h3>
          </div>
          <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-stone-600'}`}>
            <span className={`font-semibold ${statusMeta.toneClass}`}>{statusMeta.label}</span>
            <span aria-hidden="true"> · </span>
            <span>{statusMeta.summary}</span>
          </p>
          <p className={`text-[11px] font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
            Mode: {report.displayMode === 'standalone' ? 'Installed Standalone' : 'Browser'}
            <span aria-hidden="true"> · </span>
            Network: {report.isOnline ? 'Online' : 'Offline'}
            <span aria-hidden="true"> · </span>
            Checked: {new Date(report.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
        </div>

        {/* Recovery & Inspection Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => runHealthCheck(true)}
            disabled={isChecking || isRepairing}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-100'
                : 'bg-white hover:bg-stone-50 border-stone-300 text-stone-800'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            <span>{isChecking ? 'Checking...' : 'Run Check'}</span>
          </button>

          {(report.failedOrdersCount > 0 || report.pendingOrdersCount > 0) && report.isOnline && (
            <button
              type="button"
              onClick={handleRetrySync}
              disabled={isRetryingSync || isRepairing}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                isDark
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-500/40 text-amber-200'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
              }`}
            >
              <RotateCw className={`w-3.5 h-3.5 ${isRetryingSync ? 'animate-spin' : ''}`} />
              <span>{isRetryingSync ? 'Retrying Sync...' : 'Retry Sync Queue'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRefreshAndReload}
            disabled={isRepairing}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${
              needsAttention
                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                : 'bg-forest hover:bg-forest-dark text-white shadow-xs'
            }`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${isRepairing ? 'animate-spin' : ''}`} />
            <span>{isRepairing ? 'Refreshing & Reloading...' : 'Refresh & Reload'}</span>
          </button>
        </div>
      </div>

      {/* 3-Column Telemetry Strip (Clean hairline borders, tabular numerals) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Column 1: Service Worker Lifecycle */}
        <div
          className={`p-4 rounded-lg border space-y-2 ${
            isDark ? 'border-slate-800 bg-slate-950/60' : 'border-stone-200 bg-stone-50/70'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className={`flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
              <ShieldCheck className="w-4 h-4 text-forest" />
              Service Worker
            </span>
            <span className={`font-mono text-[11px] uppercase ${statusMeta.toneClass}`}>
              {report.registrationState}
            </span>
          </div>
          <div className={`space-y-1 text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            <div className="flex justify-between">
              <span>Controller</span>
              <span className={isDark ? 'text-slate-200' : 'text-stone-900'}>
                {report.hasController ? 'Bound' : 'Unbound'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Waiting Update</span>
              <span className={report.hasWaitingUpdate ? 'text-amber-600 font-semibold' : ''}>
                {report.hasWaitingUpdate ? 'Yes' : 'None'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Scope</span>
              <span className="truncate max-w-[140px]" title={report.scope || 'None'}>
                {report.scope || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Column 2: Cache Storage Health */}
        <div
          className={`p-4 rounded-lg border space-y-2 ${
            isDark ? 'border-slate-800 bg-slate-950/60' : 'border-stone-200 bg-stone-50/70'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className={`flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
              <Database className="w-4 h-4 text-blue-600" />
              Cache Storage
            </span>
            <span
              className={`font-mono text-[11px] uppercase ${
                report.staleCacheDetected
                  ? isDark
                    ? 'text-amber-300'
                    : 'text-amber-700'
                  : isDark
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
              }`}
            >
              {report.staleCacheDetected ? 'Stale' : 'Clean'}
            </span>
          </div>
          <div className={`space-y-1 text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            <div className="flex justify-between">
              <span>Cache Buckets</span>
              <span className={isDark ? 'text-slate-200' : 'text-stone-900'}>
                {report.cacheNames.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Cached Assets</span>
              <span className={isDark ? 'text-slate-200' : 'text-stone-900'}>
                {report.cacheEntryCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Active Buckets</span>
              <span className="truncate max-w-[140px]" title={report.cacheNames.join(', ') || 'None'}>
                {report.cacheNames[0] || 'Empty'}
              </span>
            </div>
          </div>
        </div>

        {/* Column 3: Background Sync Queue */}
        <div
          className={`p-4 rounded-lg border space-y-2 ${
            isDark ? 'border-slate-800 bg-slate-950/60' : 'border-stone-200 bg-stone-50/70'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className={`flex items-center gap-1.5 ${isDark ? 'text-slate-200' : 'text-stone-800'}`}>
              <RotateCw className="w-4 h-4 text-saffron" />
              Background Sync
            </span>
            <span
              className={`font-mono text-[11px] uppercase ${
                report.syncBroken
                  ? isDark
                    ? 'text-rose-300'
                    : 'text-rose-700'
                  : isDark
                    ? 'text-emerald-300'
                    : 'text-emerald-700'
              }`}
            >
              {report.syncBroken ? 'Degraded' : report.syncApiSupported ? 'Ready' : 'Fallback'}
            </span>
          </div>
          <div className={`space-y-1 text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-stone-600'}`}>
            <div className="flex justify-between">
              <span>Pending Orders</span>
              <span className={isDark ? 'text-slate-200' : 'text-stone-900'}>
                {report.pendingOrdersCount + report.workboxSyncQueueCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Failed Retries</span>
              <span className={report.failedOrdersCount > 0 ? 'text-rose-600 font-semibold' : ''}>
                {report.failedOrdersCount}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Synced Orders</span>
              <span className={isDark ? 'text-slate-200' : 'text-stone-900'}>
                {report.syncedOrdersCount}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Diagnostic / Recovery Feedback */}
      {(needsAttention || actionMessage) && (
        <div
          className={`pt-3 border-t text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            isDark ? 'border-slate-800 text-slate-300' : 'border-stone-200 text-stone-700'
          }`}
        >
          <span>
            {actionMessage ||
              (report.staleCacheDetected && report.staleCacheReason) ||
              (report.syncBroken && report.syncIssueReason)}
          </span>
          {needsAttention && (
            <span className="text-[11px] font-mono text-stone-500 shrink-0">
              Use Refresh &amp; Reload to clear stale caches and rebind worker
            </span>
          )}
        </div>
      )}
    </section>
  );
};
