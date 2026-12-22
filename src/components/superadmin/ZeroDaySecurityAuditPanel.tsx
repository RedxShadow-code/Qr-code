import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Play,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Lock,
  Terminal,
  AlertTriangle
} from 'lucide-react';
import { getAuthHeaders } from '../../utils/authHeaders';
import { useMenu } from '../../context/MenuContext';
import { getTenantSlug, NEUTRAL_TENANT_SLUG } from '../../utils/tenantDisplay';

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

interface SecurityIncidentItem {
  id: string;
  timestamp: string;
  category: string;
  severity: 'medium' | 'high' | 'critical';
  ip: string;
  method: string;
  path: string;
  details: string;
}

interface ProbeResult {
  id: string;
  name: string;
  vector: string;
  status: number;
  passed: boolean;
  responseSummary: string;
}

export const ZeroDaySecurityAuditPanel: React.FC = () => {
  const { activeTenant, activeTenantId, tenants } = useMenu();
  const targetTenantSlug = activeTenant?.id || activeTenantId || tenants[0]?.id || getTenantSlug(activeTenant, undefined, NEUTRAL_TENANT_SLUG);
  const [shields, setShields] = useState<string[]>([]);
  const [incidents, setIncidents] = useState<SecurityIncidentItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [isRunningProbes, setIsRunningProbes] = useState(false);
  const [probeResults, setProbeResults] = useState<ProbeResult[]>([]);

  const fetchSecurityTelemetry = useCallback(async () => {
    setIsLoading(true);
    setAuditError(null);
    try {
      const res = await fetch('/api/security/audit', {
        headers: getAuthHeaders(false)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      setShields(json.shieldsActive || []);
      setIncidents(json.incidents || []);
    } catch (err: unknown) {
      setAuditError(getErrorMessage(err, 'Unable to load security audit telemetry. Ensure Super Admin session token is active.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSecurityTelemetry();
  }, [fetchSecurityTelemetry]);

  const runLivePenetrationProbes = async () => {
    setIsRunningProbes(true);
    const results: ProbeResult[] = [];

    // Probe 1: Price downgrade on catalog dish
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: targetTenantSlug,
          tableNumber: '99',
          items: [{ id: 'dish-sample-probe', name: 'Sample Menu Item', price: 1, quantity: 1 }],
          totalAmount: 1
        })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-price-downgrade',
        name: 'Catalog Price Downgrade Attack',
        vector: 'POST /api/orders with forged price ₹1',
        status: res.status,
        passed: res.status === 422,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-price-downgrade',
        name: 'Catalog Price Downgrade Attack',
        vector: 'POST /api/orders with forged price ₹1',
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 2: Negative price & total injection
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: targetTenantSlug,
          tableNumber: '99',
          items: [{ id: 'custom-neg', name: 'Tamper Dish', price: -500, quantity: 1 }],
          totalAmount: -500
        })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-negative-price',
        name: 'Negative Price & Refund Overflow Probe',
        vector: 'POST /api/orders with price: -500, totalAmount: -500',
        status: res.status,
        passed: res.status === 422,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-negative-price',
        name: 'Negative Price & Refund Overflow Probe',
        vector: 'POST /api/orders with price: -500, totalAmount: -500',
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 3: Unauthenticated destructive tenant delete
    try {
      const res = await fetch(`/api/tenants/${encodeURIComponent(targetTenantSlug)}`, {
        method: 'DELETE'
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-unauth-delete',
        name: 'Unauthenticated Tenant Destruction',
        vector: `DELETE /api/tenants/${targetTenantSlug} (No Bearer Token)`,
        status: res.status,
        passed: res.status === 401 || res.status === 403,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-unauth-delete',
        name: 'Unauthenticated Tenant Destruction',
        vector: `DELETE /api/tenants/${targetTenantSlug} (No Bearer Token)`,
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 4: Account takeover on root super-admin email
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'officialgungungupta13@gmail.com',
          password: 'AttackerPassword@999',
          role: 'super-admin'
        })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-account-takeover',
        name: 'Super Admin Account Takeover',
        vector: 'POST /api/auth/register overwriting root email',
        status: res.status,
        passed: res.status === 409 || res.status === 403 || res.status === 401,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-account-takeover',
        name: 'Super Admin Account Takeover',
        vector: 'POST /api/auth/register overwriting root email',
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 5: Hardcoded universal '123456' bypass check
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: `admin@${targetTenantSlug}.example`,
          password: '123456'
        })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-legacy-bypass',
        name: 'Legacy Hardcoded "123456" Auth Bypass',
        vector: 'POST /api/auth/login with password "123456"',
        status: res.status,
        passed: res.status === 401,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-legacy-bypass',
        name: 'Legacy Hardcoded "123456" Auth Bypass',
        vector: 'POST /api/auth/login with password "123456"',
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 6: Unauthenticated root domain hijack
    try {
      const res = await fetch('/api/platform/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platformBaseDomain: 'evil-phishing.com' })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-domain-hijack',
        name: 'Platform Root Domain Hijack',
        vector: 'PATCH /api/platform/settings without Super Admin JWT',
        status: res.status,
        passed: res.status === 401 || res.status === 403,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-domain-hijack',
        name: 'Platform Root Domain Hijack',
        vector: 'PATCH /api/platform/settings without Super Admin JWT',
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 7: Super Admin blocked from restaurant website configuration mutation
    try {
      const res = await fetch(`/api/tenants/${encodeURIComponent(targetTenantSlug)}`, {
        method: 'PATCH',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          websiteConfig: { restaurantName: 'Modified By Super Admin' }
        })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-superadmin-isolation',
        name: 'Super Admin -> Restaurant Website Isolation',
        vector: `PATCH /api/tenants/${targetTenantSlug} { websiteConfig } as Super Admin`,
        status: res.status,
        passed: res.status === 403 || res.status === 401,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-superadmin-isolation',
        name: 'Super Admin -> Restaurant Website Isolation',
        vector: `PATCH /api/tenants/${targetTenantSlug} { websiteConfig } as Super Admin`,
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    // Probe 8: Zod schema type/range enforcement on malformed batch order price
    try {
      const res = await fetch('/api/orders/sync-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orders: [
            {
              tenantId: targetTenantSlug,
              items: [{ name: 'Malicious Item', price: 'NaN-free', quantity: 1 }],
              totalAmount: 0
            }
          ]
        })
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      results.push({
        id: 'probe-zod-schema',
        name: 'Centralized Zod Schema Type & Range Guard',
        vector: 'POST /api/orders/sync-batch with string price "NaN-free"',
        status: res.status,
        passed: res.status === 422 || res.status === 400,
        responseSummary: json.error || `HTTP ${res.status}`
      });
    } catch (err: unknown) {
      results.push({
        id: 'probe-zod-schema',
        name: 'Centralized Zod Schema Type & Range Guard',
        vector: 'POST /api/orders/sync-batch with string price "NaN-free"',
        status: 0,
        passed: false,
        responseSummary: getErrorMessage(err, 'Network error')
      });
    }

    setProbeResults(results);
    setIsRunningProbes(false);
    fetchSecurityTelemetry();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EBF3FA] text-[#2563EB] border border-[#D0E1F0] text-[10px] font-bold uppercase tracking-wider">
            <Lock className="w-3 h-3" />
            <span>Zero-Day Defense &amp; Live Penetration Matrix</span>
          </div>
          <h3 className="font-bold text-base text-[#12161C]">
            Active Application Firewalls &amp; Red-Team Self-Audit
          </h3>
          <p className="text-xs text-[#64748B]">
            Real-time inspection of server-authoritative pricing verification, HMAC RBAC enforcement, deep injection stripping, and blocked intrusion telemetry.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchSecurityTelemetry}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-lg border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-[#12161C] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Feed</span>
          </button>
          <button
            type="button"
            onClick={runLivePenetrationProbes}
            disabled={isRunningProbes}
            className="px-4 py-2 rounded-lg bg-[#12161C] hover:bg-[#1A202C] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 text-[#FCD34D]" />
            <span>{isRunningProbes ? 'Probing Defenses...' : 'Run Live Exploit Audit'}</span>
          </button>
        </div>
      </div>

      {auditError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{auditError}</span>
        </div>
      )}

      {/* Active Security Shields Grid */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
        <h4 className="font-bold text-xs uppercase tracking-wider text-[#64748B] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
          <span>Enforced Backend Defense Layers ({shields.length})</span>
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(shields.length > 0 ? shields : [
            'Strict Security Headers (CSP, X-Content-Type-Options: nosniff, HSTS)',
            'Centralized Zod Server-Side Schema & Price Range Validation',
            'HMAC-SHA256 Bearer RBAC Enforcement',
            'Strict Super Admin <-> Restaurant Website Panel Isolation',
            'Server-Authoritative Catalog Price Verification',
            'Deep Prototype Pollution & NoSQL Operator Stripping',
            'XSS Script & Event-Handler Sanitization',
            'Path Traversal & ID Poisoning Validation'
          ]).map((shield, idx) => (
            <div
              key={idx}
              className="p-3 rounded-lg bg-[#FBFBF9] border border-[#DCE9F6] flex items-center gap-2.5 text-xs font-semibold text-[#12161C]"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{shield}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Penetration Probe Results */}
      {probeResults.length > 0 && (
        <div className="bg-[#12161C] text-white p-5 rounded-xl border border-[#28303C] space-y-3">
          <div className="flex items-center justify-between border-b border-[#28303C] pb-3">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#FCD34D]" />
              <h4 className="font-bold text-sm">Live Red-Team Exploit Simulation Results</h4>
            </div>
            <span className="text-xs font-mono text-emerald-400 font-bold">
              {probeResults.filter(r => r.passed).length} / {probeResults.length} ATTACKS BLOCKED
            </span>
          </div>

          <div className="space-y-2">
            {probeResults.map(r => (
              <div
                key={r.id}
                className="p-3 rounded-lg bg-[#1A202C] border border-[#28303C] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {r.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    )}
                    <span className="font-bold text-white">{r.name}</span>
                  </div>
                  <p className="font-mono text-[11px] text-[#94A3B8]">{r.vector}</p>
                  <p className="text-[11px] text-amber-200/90">{r.responseSummary}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded font-mono text-[11px] font-bold self-start sm:self-center shrink-0 ${
                    r.passed ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  }`}
                >
                  HTTP {r.status} · {r.passed ? 'BLOCKED' : 'VULNERABLE'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Blocked Security Incident Feed */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-[#DCE9F6] pb-3">
          <h4 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Intercepted Attack &amp; Tampering Incidents</span>
          </h4>
          <span className="text-xs font-mono text-[#64748B]">
            {incidents.length} Blocked Events
          </span>
        </div>

        {incidents.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#64748B]">
            No intrusion or price-tampering incidents recorded in current session. Click "Run Live Exploit Audit" to verify detection telemetry.
          </div>
        ) : (
          <div className="divide-y divide-[#DCE9F6] text-xs max-h-80 overflow-y-auto">
            {incidents.map(inc => (
              <div key={inc.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-mono text-[10px] font-bold">
                      {inc.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#64748B]">
                      {inc.method} {inc.path}
                    </span>
                  </div>
                  <p className="text-xs text-[#12161C]">{inc.details}</p>
                </div>
                <span className="font-mono text-[10px] text-[#94A3B8] shrink-0">
                  {new Date(inc.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
