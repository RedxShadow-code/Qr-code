/**
 * White-label display helpers for resolving active restaurant labels and slugs
 * without hardcoding any single tenant name across shared admin/QR components.
 */

export const NEUTRAL_TENANT_NAME = 'Your Restaurant';
export const NEUTRAL_TENANT_SLUG = 'restaurant';

export interface TenantLike {
  id?: string | null;
  slug?: string | null;
  name?: string | null;
}

export function getTenantDisplayName(
  tenant?: TenantLike | null,
  explicitName?: string | null,
  fallback: string = NEUTRAL_TENANT_NAME
): string {
  const candidate = explicitName?.trim() || tenant?.name?.trim();
  return candidate && candidate.length > 0 ? candidate : fallback;
}

export function getTenantSlug(
  tenant?: TenantLike | null,
  explicitSlug?: string | null,
  fallback: string = NEUTRAL_TENANT_SLUG
): string {
  const raw = explicitSlug?.trim() || tenant?.slug?.trim() || tenant?.id?.trim();
  if (!raw) return fallback;
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function getTenantGuestWifiSsid(
  tenant?: TenantLike | null,
  explicitName?: string | null
): string {
  const displayName = getTenantDisplayName(tenant, explicitName, '');
  return displayName ? `${displayName} Guest` : 'Restaurant Guest WiFi';
}
