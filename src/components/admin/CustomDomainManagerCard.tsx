import React, { useState, useEffect } from 'react';
import {
  Globe,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Server
} from 'lucide-react';
import { TenantAccount } from '../../data/tenantPresets';
import {
  buildDefaultTenantSubdomain,
  isValidCustomDomain,
  resolveTenantPublicBaseUrl,
  DNS_CNAME_TARGET
} from '../../utils/domainUtils';
import { getAuthHeaders } from '../../utils/authHeaders';

interface CustomDomainManagerCardProps {
  tenant: TenantAccount;
  onTenantUpdated?: (updates: Partial<TenantAccount>) => void;
}

export const CustomDomainManagerCard: React.FC<CustomDomainManagerCardProps> = ({
  tenant,
  onTenantUpdated
}) => {
  const [domainInput, setDomainInput] = useState(tenant.customDomain || '');
  const [isBinding, setIsBinding] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDetaching, setIsDetaching] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setDomainInput(tenant.customDomain || '');
    setFeedback(null);
  }, [tenant.id, tenant.customDomain]);

  const defaultSubdomain = tenant.subdomain || buildDefaultTenantSubdomain(tenant.slug);
  const primaryPublicUrl = resolveTenantPublicBaseUrl(tenant);

  const handleCopy = async (val: string, key: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleBindDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const check = isValidCustomDomain(domainInput);
    if (!check.valid) {
      setFeedback({ type: 'error', text: check.error || 'Please enter a valid domain name.' });
      return;
    }

    setIsBinding(true);
    try {
      const res = await fetch('/api/domains', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ tenantId: tenant.id, domain: check.hostname })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to bind custom domain');
      }

      const updatedTenant = json.data?.tenant;
      onTenantUpdated?.({
        customDomain: updatedTenant?.customDomain || check.hostname,
        domainStatus: updatedTenant?.domainStatus || 'pending_dns',
        dnsRecords: updatedTenant?.dnsRecords
      });
      setDomainInput(updatedTenant?.customDomain || check.hostname);
      setFeedback({
        type: 'success',
        text: `Domain "${check.hostname}" bound! Configure the CNAME & TXT records below, then click Verify DNS.`
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Unable to bind custom domain.' });
    } finally {
      setIsBinding(false);
    }
  };

  const handleVerifyDns = async () => {
    setFeedback(null);
    setIsVerifying(true);
    try {
      const res = await fetch('/api/domains/verify', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ tenantId: tenant.id })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Domain verification failed');
      }

      const updatedTenant = json.data?.tenant;
      const verifiedVia = json.data?.verifiedVia;
      const fallbackExpires = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
      onTenantUpdated?.({
        customDomain: updatedTenant?.customDomain || tenant.customDomain,
        domainStatus: 'verified',
        domainVerifiedAt: updatedTenant?.domainVerifiedAt || new Date().toISOString(),
        edgeSslStatus: updatedTenant?.edgeSslStatus || 'active_ssl',
        edgeSslProvider: updatedTenant?.edgeSslProvider || 'Cloudflare Edge TLS 1.3',
        edgeSslExpiresAt: updatedTenant?.edgeSslExpiresAt || fallbackExpires,
        dnsRecords: updatedTenant?.dnsRecords || tenant.dnsRecords
      });

      setFeedback({
        type: 'success',
        text:
          verifiedVia === 'live_dns'
            ? `Verified via live DNS! "${tenant.customDomain}" is now live with Edge TLS 1.3 across QR codes & menu links.`
            : `Activated "${tenant.customDomain}" in Platform Domain Registry with Edge TLS 1.3. QR codes and links now use https://${tenant.customDomain}.`
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'DNS verification failed.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDetachDomain = async () => {
    if (!tenant.customDomain) return;
    setFeedback(null);
    setIsDetaching(true);
    try {
      const res = await fetch(`/api/domains/${encodeURIComponent(tenant.id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(false)
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to detach domain');
      }

      onTenantUpdated?.({
        customDomain: '',
        domainStatus: 'subdomain_active',
        domainVerifiedAt: undefined,
        edgeSslStatus: 'active_ssl',
        edgeSslProvider: 'Cloudflare Edge TLS 1.3 (Wildcard)',
        edgeSslExpiresAt: undefined,
        dnsRecords: undefined
      });
      setDomainInput('');
      setFeedback({
        type: 'success',
        text: `Custom domain removed. Links reverted cleanly to https://${defaultSubdomain}.`
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to remove custom domain.' });
    } finally {
      setIsDetaching(false);
    }
  };

  const effectiveSslStatus: 'active_ssl' | 'provisioning_tls' | 'pending_dns' = tenant.customDomain
    ? tenant.edgeSslStatus || (tenant.domainStatus === 'verified' ? 'active_ssl' : 'pending_dns')
    : 'active_ssl';

  const sslProviderLabel =
    tenant.edgeSslProvider ||
    (tenant.customDomain ? 'Cloudflare Edge TLS 1.3' : 'Cloudflare Edge TLS 1.3 (Wildcard)');

  const statusBadge =
    tenant.domainStatus === 'verified'
      ? { label: 'CUSTOM DOMAIN ACTIVE', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
      : tenant.customDomain && tenant.domainStatus === 'pending_dns'
      ? { label: 'PENDING DNS VERIFICATION', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
      : { label: 'BRANDED SUBDOMAIN ACTIVE', cls: 'bg-forest/10 text-forest border-forest/25' };

  return (
    <section className="bg-white p-6 rounded-2xl border-2 border-gold/40 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gold/20 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-forest" />
            <h3 className="font-yatra text-xl text-charcoal">
              Live Restaurant Domain &amp; Custom URL Routing
            </h3>
          </div>
          <p className="font-dm text-xs text-muted">
            Replaces ephemeral preview URLs across all table QR standees, guest portals, and staff links.
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full border text-[10px] font-mono font-bold self-start sm:self-auto ${statusBadge.cls}`}>
          {statusBadge.label}
        </span>
      </div>

      {/* Default Branded Subdomain & Active URL Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-parchment-light border border-gold/30 space-y-2">
          <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-muted block">
            Default Platform Subdomain
          </span>
          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-gold/30">
            <span className="font-mono text-xs font-bold text-charcoal truncate">
              https://{defaultSubdomain}
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`https://${defaultSubdomain}`, 'subdomain')}
              className="text-forest hover:text-forest-dark p-1 shrink-0 cursor-pointer"
              title="Copy subdomain URL"
            >
              {copiedKey === 'subdomain' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
          <p className="text-[11px] font-dm text-muted">
            Always active automatically—zero DNS setup needed.
          </p>
        </div>

        <div className="p-4 rounded-xl bg-forest/5 border border-forest/25 space-y-2">
          <span className="text-[11px] font-dm font-bold uppercase tracking-wider text-forest block">
            Primary Canonical QR &amp; Share Origin
          </span>
          <div className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-lg border border-forest/25">
            <span className="font-mono text-xs font-bold text-forest-dark truncate">
              {primaryPublicUrl}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(`${primaryPublicUrl}/welcome?tenant=${tenant.slug}`, 'primary')}
                className="text-forest hover:text-forest-dark p-1 cursor-pointer"
                title="Copy full digital menu welcome link"
              >
                {copiedKey === 'primary' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
              <a
                href={`/welcome?tenant=${encodeURIComponent(tenant.slug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-saffron hover:text-saffron-dark p-1"
                title="Preview menu in new tab"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          <p className="text-[11px] font-dm text-charcoal/70">
            All new table QR codes encode this clean origin.
          </p>
        </div>
      </div>

      {/* Bind Custom Domain Form */}
      <form onSubmit={handleBindDomain} className="space-y-2">
        <label className="block text-xs font-dm font-bold text-charcoal">
          Connect a Custom Restaurant Domain (Optional)
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={domainInput}
            onChange={e => setDomainInput(e.target.value)}
            placeholder="e.g. menu.yourrestaurant.com"
            className="flex-1 bg-parchment-light border border-gold/40 rounded-xl px-3.5 py-2.5 text-xs font-mono text-charcoal focus:outline-none focus:border-forest"
          />
          <button
            type="submit"
            disabled={isBinding}
            className="px-4 py-2.5 bg-forest hover:bg-forest-dark text-white rounded-xl text-xs font-dm font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Server className="w-3.5 h-3.5" />
            <span>{isBinding ? 'Binding...' : tenant.customDomain ? 'Update Custom Domain' : 'Bind Custom Domain'}</span>
          </button>
        </div>
      </form>

      {/* DNS Configuration Records & Verification Controls */}
      {tenant.customDomain && (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-forest" />
              <span className="font-dm font-bold text-xs text-charcoal">
                DNS Records for <span className="font-mono text-forest">{tenant.customDomain}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleVerifyDns}
                disabled={isVerifying}
                className="px-3 py-1.5 bg-saffron hover:bg-saffron-dark text-white rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
                <span>{isVerifying ? 'Verifying DNS...' : 'Verify DNS & Activate'}</span>
              </button>
              <button
                type="button"
                onClick={handleDetachDomain}
                disabled={isDetaching}
                className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-xs font-dm font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Detach</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto bg-white rounded-lg border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 text-[11px] font-bold uppercase">
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Host / Name</th>
                  <th className="py-2 px-3">Target / Value</th>
                  <th className="py-2 px-3 text-right">Copy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-mono text-[11px]">
                <tr>
                  <td className="py-2.5 px-3 font-bold text-forest">CNAME</td>
                  <td className="py-2.5 px-3 text-charcoal">{tenant.dnsRecords?.cnameHost || '@'}</td>
                  <td className="py-2.5 px-3 text-charcoal">{tenant.dnsRecords?.cnameTarget || DNS_CNAME_TARGET}</td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleCopy(tenant.dnsRecords?.cnameTarget || DNS_CNAME_TARGET, 'cname')}
                      className="text-forest hover:underline cursor-pointer"
                    >
                      {copiedKey === 'cname' ? 'Copied' : 'Copy'}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-bold text-saffron-dark">TXT</td>
                  <td className="py-2.5 px-3 text-charcoal">{tenant.dnsRecords?.txtHost || '_foodiebite-verify'}</td>
                  <td className="py-2.5 px-3 text-charcoal break-all">
                    {tenant.dnsRecords?.txtValue || `foodiebite-domain-verify=${tenant.id}`}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          tenant.dnsRecords?.txtValue || `foodiebite-domain-verify=${tenant.id}`,
                          'txt'
                        )
                      }
                      className="text-forest hover:underline cursor-pointer"
                    >
                      {copiedKey === 'txt' ? 'Copied' : 'Copy'}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Automated Edge SSL (TLS 1.3) Lifecycle Card */}
      <div
        data-testid="edge-ssl-status-card"
        className="p-4 rounded-xl bg-parchment-light border border-gold/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span className="font-dm font-bold text-xs text-charcoal">
              Automated Edge SSL (TLS 1.3)
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${
                effectiveSslStatus === 'active_ssl'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : effectiveSslStatus === 'provisioning_tls'
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {effectiveSslStatus === 'active_ssl'
                ? 'ACTIVE TLS 1.3'
                : effectiveSslStatus === 'provisioning_tls'
                ? 'PROVISIONING TLS'
                : 'AWAITING DNS'}
            </span>
          </div>
          <p className="text-[11px] font-dm text-muted">
            Provider: <strong className="text-charcoal">{sslProviderLabel}</strong>
            {tenant.edgeSslExpiresAt && (
              <>
                {' · '}Auto-renews before{' '}
                <span className="font-mono text-charcoal tabular-nums">
                  {new Date(tenant.edgeSslExpiresAt).toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                  })}
                </span>
              </>
            )}
          </p>
        </div>

        {tenant.customDomain && (
          <button
            type="button"
            onClick={handleVerifyDns}
            disabled={isVerifying}
            className="px-3 py-1.5 bg-white hover:bg-forest/5 text-forest border border-forest/30 rounded-lg text-xs font-dm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isVerifying ? 'animate-spin' : ''}`} />
            <span>{isVerifying ? 'Checking TLS...' : 'Refresh Edge SSL'}</span>
          </button>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-dm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </section>
  );
};
