/**
 * Clean Domain & Branded URL Resolution Utility
 *
 * Ensures generated customer menu URLs, table QR codes, staff panel share links,
 * and onboarding previews NEVER expose ephemeral AI Studio preview origins
 * (ais-dev-*.run.app / ais-pre-*.run.app) or localhost addresses by default.
 */

export const DEFAULT_PLATFORM_DOMAIN = 'foodiebite.app';
export const DNS_CNAME_TARGET = 'cname.foodiebite.app';
const PLATFORM_DOMAIN_STORAGE_KEY = 'saas_platform_base_domain';

export interface TenantDomainLike {
  id?: string;
  slug?: string;
  customDomain?: string;
  subdomain?: string;
  domainStatus?: 'subdomain_active' | 'pending_dns' | 'verified' | 'error';
}

/**
 * Returns true if the provided host/URL belongs to an ephemeral dev sandbox
 * (AI Studio dev/preview URLs, Cloud Run dev endpoints, localhost, or IP addresses).
 */
export function isEphemeralPreviewHost(urlOrHost: string): boolean {
  if (!urlOrHost) return true;
  const lower = urlOrHost.trim().toLowerCase();
  return (
    lower.includes('ais-dev-') ||
    lower.includes('ais-pre-') ||
    lower.includes('.run.app') ||
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('0.0.0.0') ||
    lower.includes('webcontainer')
  );
}

/**
 * Normalizes a user-supplied domain or URL into a clean lowercase hostname.
 * Strips protocol, ports (unless custom), trailing slashes, and paths.
 */
export function normalizeHostname(rawDomain: string): string {
  if (!rawDomain || !rawDomain.trim()) return '';
  let cleaned = rawDomain.trim().toLowerCase();
  cleaned = cleaned.replace(/^https?:\/\//i, '');
  cleaned = cleaned.split('/')[0] || '';
  cleaned = cleaned.split('?')[0] || '';
  cleaned = cleaned.split('#')[0] || '';
  cleaned = cleaned.split(':')[0] || '';
  cleaned = cleaned.replace(/\.+$/, '');
  return cleaned;
}

/**
 * Validates whether a hostname is a syntactically valid custom domain
 * and NOT an ephemeral AI Studio / localhost host.
 */
export function isValidCustomDomain(rawDomain: string): {
  valid: boolean;
  hostname: string;
  error?: string;
} {
  const hostname = normalizeHostname(rawDomain);
  if (!hostname) {
    return { valid: false, hostname: '', error: 'Please enter a domain name (e.g. menu.yourrestaurant.com).' };
  }
  if (isEphemeralPreviewHost(hostname)) {
    return {
      valid: false,
      hostname,
      error: 'AI Studio preview or localhost URLs cannot be bound as a public custom domain.'
    };
  }
  const domainRegex = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
  if (!domainRegex.test(hostname)) {
    return {
      valid: false,
      hostname,
      error: 'Invalid domain format. Enter a valid hostname such as menu.mykitchen.com or mykitchen.in.'
    };
  }
  return { valid: true, hostname };
}

/**
 * Reads the configured platform root domain (defaults to foodiebite.app).
 */
export function getPlatformBaseDomain(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const stored = window.localStorage.getItem(PLATFORM_DOMAIN_STORAGE_KEY);
      if (stored && stored.trim()) {
        const normalized = normalizeHostname(stored);
        if (normalized && !isEphemeralPreviewHost(normalized)) {
          return normalized;
        }
      }
    }
  } catch {
    // ignore storage restriction
  }
  return DEFAULT_PLATFORM_DOMAIN;
}

/**
 * Persists a custom platform root domain configured by Super Admin.
 */
export function setPlatformBaseDomain(rawDomain: string): string {
  const { valid, hostname } = isValidCustomDomain(rawDomain);
  const next = valid ? hostname : DEFAULT_PLATFORM_DOMAIN;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PLATFORM_DOMAIN_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent('platform_domain_updated', { detail: { domain: next } }));
    }
  } catch {
    // ignore
  }
  return next;
}

/**
 * Builds the default clean platform subdomain for any restaurant slug.
 * Example: sri-harivansh -> sri-harivansh.foodiebite.app
 */
export function buildDefaultTenantSubdomain(slugOrId?: string, platformDomain?: string): string {
  const root = normalizeHostname(platformDomain || '') || getPlatformBaseDomain();
  const cleanSlug = (slugOrId || 'restaurant')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'restaurant';
  return `${cleanSlug}.${root}`;
}

/**
 * Builds DNS verification records (CNAME + TXT) for a tenant's custom domain.
 */
export function buildDnsRecordsForDomain(domain: string, tenantId: string) {
  const hostname = normalizeHostname(domain);
  const parts = hostname.split('.');
  const hostPrefix = parts.length > 2 ? parts.slice(0, parts.length - 2).join('.') : '@';
  const cleanTenant = (tenantId || 'tenant').replace(/[^a-zA-Z0-9_-]/g, '');

  return {
    cnameHost: hostPrefix,
    cnameTarget: DNS_CNAME_TARGET,
    txtHost: hostPrefix === '@' ? '_foodiebite-verify' : `_foodiebite-verify.${hostPrefix}`,
    txtValue: `foodiebite-domain-verify=${cleanTenant}`
  };
}

/**
 * Resolves the canonical public HTTPS origin for a restaurant tenant.
 * Priority:
 *  1. Explicit customBaseUrl (provided it is not an ephemeral AI Studio / localhost host)
 *  2. Verified or configured tenant.customDomain (e.g. https://menu.myrestaurant.com)
 *  3. Tenant.subdomain (e.g. https://sri-harivansh.foodiebite.app)
 *  4. Computed subdomain from tenant.slug / tenant.id
 *  5. Current browser origin ONLY if it is already a real custom production host
 *  6. https://{platformDomain}
 */
export function resolveTenantPublicBaseUrl(
  tenant?: TenantDomainLike | string | null,
  customBaseUrl?: string
): string {
  if (customBaseUrl && customBaseUrl.trim()) {
    const cleaned = normalizeHostname(customBaseUrl);
    if (cleaned && !isEphemeralPreviewHost(cleaned)) {
      return `https://${cleaned}`;
    }
  }

  const tenantObj: TenantDomainLike | undefined =
    typeof tenant === 'string' ? { slug: tenant, id: tenant } : tenant || undefined;

  if (tenantObj?.customDomain) {
    const cleanCustom = normalizeHostname(tenantObj.customDomain);
    if (cleanCustom && !isEphemeralPreviewHost(cleanCustom)) {
      return `https://${cleanCustom}`;
    }
  }

  if (tenantObj?.subdomain) {
    const cleanSub = normalizeHostname(tenantObj.subdomain);
    if (cleanSub && !isEphemeralPreviewHost(cleanSub)) {
      const fullHost = cleanSub.includes('.')
        ? cleanSub
        : buildDefaultTenantSubdomain(cleanSub);
      return `https://${fullHost}`;
    }
  }

  const slug = tenantObj?.slug || tenantObj?.id;
  if (slug && slug.trim()) {
    return `https://${buildDefaultTenantSubdomain(slug)}`;
  }

  // Only fall back to window.location.origin if running on a non-ephemeral production custom host
  if (typeof window !== 'undefined' && window.location?.origin) {
    if (!isEphemeralPreviewHost(window.location.origin)) {
      return window.location.origin.replace(/\/+$/, '');
    }
  }

  return `https://${getPlatformBaseDomain()}`;
}

/**
 * Convenience builder for clean full URLs for restaurant customer pages or staff panels.
 */
export function resolveTenantRouteUrl(
  path: string,
  tenant?: TenantDomainLike | string | null,
  queryParams?: Record<string, string | number | undefined>
): string {
  const baseUrl = resolveTenantPublicBaseUrl(tenant);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const params = new URLSearchParams();

  if (queryParams) {
    Object.entries(queryParams).forEach(([key, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        params.set(key, String(val).trim());
      }
    });
  }

  const qs = params.toString();
  return `${baseUrl}${cleanPath}${qs ? `?${qs}` : ''}`;
}
