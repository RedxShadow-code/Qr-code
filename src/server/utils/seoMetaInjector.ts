export interface TenantSeoMetadataSource {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  address?: string;
  phone?: string;
  websiteConfig?: {
    restaurantName?: string;
    restaurantTagline?: string;
    heroTitle?: string;
    heroSubtitle?: string;
    heroImages?: string[];
    restaurantLogo?: string;
    restaurantAddress?: string;
    cuisineTypes?: string[];
  };
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeJsonForScriptTag(obj: unknown): string {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
}

function replaceMetaContent(html: string, attrKey: 'name' | 'property', attrVal: string, nextContent: string): string {
  const safeContent = escapeHtmlAttr(nextContent);
  const regex = new RegExp(
    `(<meta\\s+[^>]*${attrKey}=["']${attrVal}["'][^>]*content=["'])([^"']*)(["'][^>]*>)`,
    'i'
  );
  if (regex.test(html)) {
    return html.replace(regex, `$1${safeContent}$3`);
  }
  const reverseRegex = new RegExp(
    `(<meta\\s+[^>]*content=["'])([^"']*)(["'][^>]*${attrKey}=["']${attrVal}["'][^>]*>)`,
    'i'
  );
  if (reverseRegex.test(html)) {
    return html.replace(reverseRegex, `$1${safeContent}$3`);
  }
  return html;
}

export function injectTenantMetaTags(
  html: string,
  tenant: TenantSeoMetadataSource | null,
  canonicalUrl?: string
): string {
  if (!tenant) return html;

  const displayName = tenant.websiteConfig?.restaurantName?.trim() || tenant.name;
  const tagline =
    tenant.websiteConfig?.restaurantTagline?.trim() ||
    tenant.tagline?.trim() ||
    'Digital QR Menu & Real-Time Kitchen Dining';
  const title = `${displayName} — Digital QR Menu | ${tagline}`;
  const description =
    tenant.websiteConfig?.heroSubtitle?.trim() ||
    `${displayName}: ${tagline}. Browse our live digital menu with dietary filters, instant table ordering, and real-time kitchen availability.`;

  const heroImage =
    tenant.websiteConfig?.heroImages?.[0]?.trim() ||
    tenant.websiteConfig?.restaurantLogo?.trim() ||
    '/images/sattvic_thali_hero_1782735771765.jpg';

  let output = html;

  output = output.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtmlText(title)}</title>`
  );

  output = replaceMetaContent(output, 'name', 'description', description);
  output = replaceMetaContent(output, 'property', 'og:site_name', displayName);
  output = replaceMetaContent(output, 'property', 'og:title', title);
  output = replaceMetaContent(output, 'property', 'og:description', description);
  output = replaceMetaContent(output, 'property', 'og:image', heroImage);
  output = replaceMetaContent(output, 'name', 'twitter:title', title);
  output = replaceMetaContent(output, 'name', 'twitter:description', description);
  output = replaceMetaContent(output, 'name', 'twitter:image', heroImage);

  if (canonicalUrl) {
    output = output.replace(
      /<link\s+rel=["']canonical["'][^>]*href=["'][^"']*["'][^>]*>/i,
      `<link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`
    );
  }

  const schemaJson = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: displayName,
    description,
    url: canonicalUrl || `/?tenant=${encodeURIComponent(tenant.slug)}`,
    image: heroImage,
    telephone: tenant.phone || undefined,
    address: tenant.websiteConfig?.restaurantAddress || tenant.address || undefined,
    servesCuisine: tenant.websiteConfig?.cuisineTypes?.length
      ? tenant.websiteConfig.cuisineTypes
      : ['Sattvic', 'Vegetarian'],
    hasMenu: `/?tenant=${encodeURIComponent(tenant.slug)}#/menu`
  };

  output = output.replace(
    /<script\s+id=["']dynamic-seo-schema["']\s+type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i,
    `<script id="dynamic-seo-schema" type="application/ld+json">\n${escapeJsonForScriptTag(schemaJson)}\n    </script>`
  );

  return output;
}
