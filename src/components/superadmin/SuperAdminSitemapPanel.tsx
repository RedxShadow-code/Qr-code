import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Globe,
  Copy,
  Check,
  Download,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  FileCode2,
  ShieldCheck,
  Search
} from 'lucide-react';
import { useMenu } from '../../context/MenuContext';
import {
  CORE_PLATFORM_ROUTES,
  PlatformSitemapConfig,
  SitemapCustomPath,
  buildDynamicSitemapXml,
  buildRobotsTxtPreview,
  superAdminDatabaseService
} from '../../services/superAdminDatabaseService';
import { resolveTenantPublicBaseUrl } from '../../utils/domainUtils';

interface SuperAdminSitemapPanelProps {
  onNavigateSuperTab?: (tab: 'tenants' | 'plans-addons' | 'domains' | 'security-audit' | 'health-metrics' | 'audit-log' | 'figma-studio' | 'table-qr' | 'test-credentials' | 'flowcharts' | 'design-system' | 'database-console' | 'sitemap' | 'completion-report') => void;
}

export const SuperAdminSitemapPanel: React.FC<SuperAdminSitemapPanelProps> = ({
  onNavigateSuperTab
}) => {
  const { tenants } = useMenu();
  const [config, setConfig] = useState<PlatformSitemapConfig>({
    includeTenants: true,
    customPaths: [],
    updatedAt: new Date().toISOString()
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activePreview, setActivePreview] = useState<'sitemap' | 'robots'>('sitemap');
  const [newPath, setNewPath] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newFreq, setNewFreq] = useState<SitemapCustomPath['changefreq']>('weekly');
  const [newPriority, setNewPriority] = useState('0.8');
  const [routeSearch, setRouteSearch] = useState('');
  const [liveEndpointCheck, setLiveEndpointCheck] = useState<{ status: number; latencyMs: number } | null>(null);

  const origin = useMemo(() => {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return 'https://foodiebite.app';
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cfg = await superAdminDatabaseService.getSitemapConfig();
        if (active && cfg) {
          setConfig(cfg);
        }
      } catch {
        // Use defaults
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const generatedXml = useMemo(
    () => buildDynamicSitemapXml(origin, tenants, config),
    [origin, tenants, config]
  );

  const generatedRobots = useMemo(() => buildRobotsTxtPreview(origin), [origin]);

  const totalIndexedUrls = useMemo(() => {
    const matches = generatedXml.match(/<url>/g);
    return matches ? matches.length : 0;
  }, [generatedXml]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failures in headless environments
    }
  };

  const handleDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const persistConfig = async (nextConfig: Omit<PlatformSitemapConfig, 'updatedAt'>) => {
    setSaving(true);
    setStatusMessage(null);
    try {
      const saved = await superAdminDatabaseService.saveSitemapConfig(nextConfig);
      setConfig(saved);
      setStatusMessage('Sitemap & SEO configuration synced to backend and Firestore.');
    } catch (err: any) {
      setStatusMessage(err?.message || 'Failed to save sitemap configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomPath = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPath.trim();
    if (!cleaned) return;
    const normalized = cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
    if (config.customPaths.some(p => p.path === normalized)) {
      setStatusMessage(`Path "${normalized}" is already included in custom routes.`);
      return;
    }
    const nextPaths: SitemapCustomPath[] = [
      ...config.customPaths,
      {
        path: normalized,
        label: newLabel.trim() || normalized,
        changefreq: newFreq,
        priority: newPriority
      }
    ];
    await persistConfig({ includeTenants: config.includeTenants, customPaths: nextPaths });
    setNewPath('');
    setNewLabel('');
  };

  const handleRemoveCustomPath = async (pathToRemove: string) => {
    const nextPaths = config.customPaths.filter(p => p.path !== pathToRemove);
    await persistConfig({ includeTenants: config.includeTenants, customPaths: nextPaths });
  };

  const handleTestLiveSitemapEndpoint = async () => {
    const start = performance.now();
    try {
      const res = await fetch('/sitemap.xml');
      const latencyMs = Math.round(performance.now() - start);
      setLiveEndpointCheck({ status: res.status, latencyMs });
      setStatusMessage(`Live /sitemap.xml responded HTTP ${res.status} in ${latencyMs}ms.`);
    } catch {
      setStatusMessage('Could not reach live /sitemap.xml endpoint.');
    }
  };

  const filteredRoutes = useMemo(() => {
    const q = routeSearch.toLowerCase().trim();
    if (!q) return CORE_PLATFORM_ROUTES;
    return CORE_PLATFORM_ROUTES.filter(
      r =>
        r.path.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
    );
  }, [routeSearch]);

  const tierGroups: Array<{
    key: 'public' | 'super_admin' | 'tenant_ops' | 'diner';
    title: string;
    subtitle: string;
    access: string;
  }> = [
    {
      key: 'public',
      title: 'Tier 1 · SaaS Landing & Public Storefront Pages',
      subtitle: 'Search-indexed marketing, onboarding wizard, documentation, and legal compliance routes',
      access: 'PUBLIC / SEO CRAWLED'
    },
    {
      key: 'diner',
      title: 'Tier 2 · Diner QR Menu & Self-Service Routes',
      subtitle: 'Customer mobile menu, table reservations, order history, and corporate box catering',
      access: 'DINER PWA'
    },
    {
      key: 'tenant_ops',
      title: 'Tier 3 · Restaurant Owner, Manager, KDS & Staff Consoles',
      subtitle: 'Tenant-isolated operational workspaces (excluded from search indexing via robots.txt)',
      access: 'TENANT RBAC'
    },
    {
      key: 'super_admin',
      title: 'Tier 4 · Super Admin Governance & Backend Control',
      subtitle: 'Platform-wide multi-tenant oversight, sitemap management, and database command console',
      access: 'SUPER ADMIN ONLY'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Summary Bar */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#12161C] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#2563EB]" />
            <span>Platform Sitemap &amp; Search Engine Architecture</span>
          </h3>
          <p className="text-xs text-[#64748B]">
            Inspect, customize, and export live <code className="font-mono text-[#12161C]">/sitemap.xml</code>,{' '}
            <code className="font-mono text-[#12161C]">/robots.txt</code>, tenant menu URLs, and 4-tier platform navigation from Super Admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTestLiveSitemapEndpoint}
            className="px-3 py-2 rounded-lg border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-xs font-semibold text-[#12161C] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Verify Live /sitemap.xml</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy(activePreview === 'sitemap' ? generatedXml : generatedRobots, activePreview)}
            className="px-3 py-2 rounded-lg border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-xs font-semibold text-[#12161C] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            {copiedKey === activePreview ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#2563EB]" />
            )}
            <span>{copiedKey === activePreview ? 'Copied!' : activePreview === 'sitemap' ? 'Copy XML' : 'Copy robots.txt'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              handleDownload(
                activePreview === 'sitemap' ? generatedXml : generatedRobots,
                activePreview === 'sitemap' ? 'sitemap.xml' : 'robots.txt',
                activePreview === 'sitemap' ? 'application/xml' : 'text/plain'
              )
            }
            className="px-3.5 py-2 rounded-lg bg-[#12161C] hover:bg-[#1E293B] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export {activePreview === 'sitemap' ? 'sitemap.xml' : 'robots.txt'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#DCE9F6] shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Indexed URLs</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#12161C] mt-1">
            {totalIndexedUrls} URLs
          </div>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#DCE9F6] shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Active Tenants Included</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">
            {config.includeTenants ? tenants.filter(t => t.status === 'active').length : 0} / {tenants.length}
          </div>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#DCE9F6] shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Custom Sitemap Routes</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#12161C] mt-1">
            {config.customPaths.length}
          </div>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#DCE9F6] shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Endpoint Probe</div>
          <div className="text-sm font-bold font-mono tabular-nums text-[#12161C] mt-1.5">
            {liveEndpointCheck ? `HTTP ${liveEndpointCheck.status} (${liveEndpointCheck.latencyMs}ms)` : loading ? 'Loading...' : 'Ready'}
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="px-4 py-2.5 rounded-lg bg-[#EBF3FA] border border-[#D0E1F0] text-xs font-medium text-[#12161C] flex items-center justify-between gap-2">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Split Panel: Custom Routes Config + Live XML/Robots Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Sitemap Policy & Custom URL Builder */}
        <div className="xl:col-span-5 bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#DCE9F6] pb-3">
            <h4 className="font-bold text-sm text-[#12161C]">Dynamic Sitemap Builder</h4>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#12161C] cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeTenants}
                disabled={saving}
                onChange={e =>
                  persistConfig({
                    includeTenants: e.target.checked,
                    customPaths: config.customPaths
                  })
                }
                className="rounded border-[#DCE9F6] text-[#2563EB]"
              />
              <span>Auto-include Active Tenants</span>
            </label>
          </div>

          <form onSubmit={handleAddCustomPath} className="space-y-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-[#12161C] mb-1">Custom URL Path</label>
              <input
                type="text"
                value={newPath}
                onChange={e => setNewPath(e.target.value)}
                placeholder="/menu?tenant=royal-biryani"
                className="w-full px-3 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-[#12161C] mb-1">Label</label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  placeholder="Promo Page"
                  className="w-full px-2.5 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#12161C] mb-1">Freq</label>
                <select
                  value={newFreq}
                  onChange={e => setNewFreq(e.target.value as SitemapCustomPath['changefreq'])}
                  className="w-full px-2 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C]"
                >
                  <option value="daily">daily</option>
                  <option value="weekly">weekly</option>
                  <option value="monthly">monthly</option>
                  <option value="yearly">yearly</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#12161C] mb-1">Priority</label>
                <select
                  value={newPriority}
                  onChange={e => setNewPriority(e.target.value)}
                  className="w-full px-2 py-2 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg font-mono text-xs text-[#12161C]"
                >
                  <option value="1.0">1.0</option>
                  <option value="0.9">0.9</option>
                  <option value="0.8">0.8</option>
                  <option value="0.7">0.7</option>
                  <option value="0.5">0.5</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving || !newPath.trim()}
              className="w-full py-2 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Add Custom URL to /sitemap.xml'}</span>
            </button>
          </form>

          {/* Saved Custom Paths List */}
          <div className="space-y-2 pt-2 border-t border-[#DCE9F6]">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
              Saved Custom Routes ({config.customPaths.length})
            </div>
            {config.customPaths.length === 0 ? (
              <p className="text-xs text-[#64748B] py-2">
                No custom overrides saved. Core SaaS + active tenant URLs are auto-published.
              </p>
            ) : (
              <div className="divide-y divide-[#DCE9F6] max-h-44 overflow-y-auto">
                {config.customPaths.map(cp => (
                  <div key={cp.path} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-[#12161C] truncate">{cp.path}</div>
                      <div className="text-[11px] text-[#64748B]">
                        {cp.label || 'Custom'} · {cp.changefreq} · p={cp.priority}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomPath(cp.path)}
                      disabled={saving}
                      aria-label={`Remove ${cp.path}`}
                      className="p-1.5 rounded-md text-[#64748B] hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Live XML / Robots Preview */}
        <div className="xl:col-span-7 bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#DCE9F6] pb-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setActivePreview('sitemap')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                  activePreview === 'sitemap'
                    ? 'bg-[#12161C] text-white'
                    : 'bg-[#FBFBF9] text-[#64748B] hover:text-[#12161C] border border-[#DCE9F6]'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>Live sitemap.xml</span>
              </button>
              <button
                type="button"
                onClick={() => setActivePreview('robots')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                  activePreview === 'robots'
                    ? 'bg-[#12161C] text-white'
                    : 'bg-[#FBFBF9] text-[#64748B] hover:text-[#12161C] border border-[#DCE9F6]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Live robots.txt</span>
              </button>
            </div>
            <a
              href={activePreview === 'sitemap' ? '/sitemap.xml' : '/robots.txt'}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
            >
              <span>Open Raw</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <pre
            data-testid="sitemap-code-preview"
            className="p-4 rounded-xl bg-[#0F172A] text-[#E2E8F0] font-mono text-[11px] leading-relaxed overflow-auto max-h-80 border border-[#1E293B]"
          >
            {activePreview === 'sitemap' ? generatedXml : generatedRobots}
          </pre>
        </div>
      </div>

      {/* Multi-Tenant Storefront URL Directory */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-[#12161C] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#2563EB]" />
              <span>Multi-Tenant Indexed Public Storefront Map</span>
            </h4>
            <p className="text-xs text-[#64748B]">
              Every active tenant’s crawlable digital menu route, branded subdomain, and verified custom domain.
            </p>
          </div>
          {onNavigateSuperTab && (
            <button
              type="button"
              onClick={() => onNavigateSuperTab('domains')}
              className="px-3 py-1.5 rounded-lg border border-[#DCE9F6] bg-[#FBFBF9] hover:bg-[#EBF3FA] text-xs font-semibold text-[#12161C] cursor-pointer whitespace-nowrap shrink-0"
            >
              Manage Domains
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FBFBF9] border-b border-[#DCE9F6] text-[11px] font-bold uppercase text-[#64748B]">
                <th className="py-2.5 px-3">Restaurant</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Indexed Path</th>
                <th className="py-2.5 px-3">Public Base URL</th>
                <th className="py-2.5 px-3 text-right">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE9F6]">
              {tenants.map(t => {
                const publicBase = resolveTenantPublicBaseUrl(t);
                const menuPath = `/menu?tenant=${encodeURIComponent(t.slug)}`;
                return (
                  <tr key={t.id} className="hover:bg-[#EBF3FA]/40">
                    <td className="py-2.5 px-3 font-bold text-[#12161C]">{t.name}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#64748B] uppercase">{t.status}</td>
                    <td className="py-2.5 px-3 font-mono text-[#2563EB]">{menuPath}</td>
                    <td className="py-2.5 px-3 font-mono text-[#12161C]">{publicBase}</td>
                    <td className="py-2.5 px-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleCopy(`${origin}${menuPath}`, `tenant-${t.id}`)}
                        className="px-2 py-1 rounded border border-[#DCE9F6] text-[11px] font-semibold text-[#12161C] hover:bg-[#FBFBF9] cursor-pointer"
                      >
                        {copiedKey === `tenant-${t.id}` ? 'Copied' : 'Copy URL'}
                      </button>
                      <Link
                        to={menuPath}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#12161C] text-white text-[11px] font-semibold"
                      >
                        <span>Visit</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive 4-Tier Platform Sitemap Directory */}
      <div className="bg-[#FFFFFF] p-5 rounded-xl border border-[#DCE9F6] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-bold text-sm text-[#12161C]">Interactive 4-Tier Platform Route Map</h4>
            <p className="text-xs text-[#64748B]">
              Click any route below to inspect the live frontend page or jump directly to the console.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              value={routeSearch}
              onChange={e => setRouteSearch(e.target.value)}
              placeholder="Filter routes..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#FBFBF9] border border-[#DCE9F6] rounded-lg text-xs text-[#12161C] focus:outline-hidden focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="space-y-4">
          {tierGroups.map(tier => {
            const nodes = filteredRoutes.filter(r => r.tier === tier.key);
            if (nodes.length === 0) return null;
            return (
              <div key={tier.key} className="p-4 rounded-xl bg-[#FBFBF9] border border-[#DCE9F6] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h5 className="text-xs font-bold text-[#12161C]">{tier.title}</h5>
                    <p className="text-[11px] text-[#64748B]">{tier.subtitle}</p>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#2563EB] shrink-0">
                    {tier.access}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {nodes.map(node => (
                    <Link
                      key={node.path}
                      to={node.path}
                      className="p-3 rounded-lg bg-[#FFFFFF] border border-[#DCE9F6] hover:border-[#2563EB] transition-colors space-y-1 block"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#12161C]">
                        <span className="truncate">{node.title}</span>
                        <span className="font-mono text-[10px] text-[#2563EB] shrink-0">{node.path}</span>
                      </div>
                      <p className="text-[11px] text-[#64748B] leading-relaxed">{node.description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
