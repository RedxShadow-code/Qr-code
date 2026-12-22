/**
 * DynamicSeoHead Configuration Service
 * Programmatically manages document head metadata, robots indexing directives,
 * canonical URLs, Schema.org JSON-LD (@graph), OpenGraph, Twitter Cards,
 * and regional Sattvic / SaaS SEO keywords.
 */

export type KitchenTierId =
  | 'temple-sattvic'
  | 'royal-regional'
  | 'vedic-ayurvedic'
  | 'pure-veg-express';

export type SeoSchemaMode =
  | 'saas-landing'
  | 'restaurant-landing'
  | 'menu'
  | 'reserve'
  | 'info';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface KitchenTierMetadata {
  tierId: KitchenTierId;
  tierName: string;
  tierRank: number;
  pranaWindow: string;
  purityStandards: string[];
  regionalSpecialties: string[];
  dietarySuitability: string[];
  certifications: string[];
  seoKeywords: string[];
}

export interface SeoHeadConfig {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: 'website' | 'restaurant';
  restaurantName?: string;
  kitchenTier?: KitchenTierId | KitchenTierMetadata;
  cuisineTags?: string[];
  priceRange?: string;
  isSoftwarePlatform?: boolean;
  schemaMode?: SeoSchemaMode;
  noIndex?: boolean;
  keywords?: string[];
  faqs?: SeoFaqItem[];
}

export const DEFAULT_LOCAL_OG_IMAGE = '/images/sattvic_thali_hero_1782735771765.jpg';

export function normalizeCanonicalUrl(rawUrl?: string): string {
  const fallbackOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://foodbite.app';

  if (!rawUrl) {
    const pathname =
      typeof window !== 'undefined' && window.location?.pathname
        ? window.location.pathname
        : '/';
    const cleaned = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    return `${fallbackOrigin}${cleaned}`;
  }

  try {
    const parsed = new URL(rawUrl, fallbackOrigin);
    const cleanedPath =
      parsed.pathname.length > 1 ? parsed.pathname.replace(/\/+$/, '') : '/';
    return `${parsed.origin}${cleanedPath}`;
  } catch {
    return `${fallbackOrigin}/`;
  }
}

export function resolveAbsoluteAssetUrl(assetPath?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://foodbite.app';
  const candidate = assetPath && assetPath.trim() ? assetPath.trim() : DEFAULT_LOCAL_OG_IMAGE;

  if (/^https?:\/\//i.test(candidate)) {
    return candidate;
  }
  const normalizedPath = candidate.startsWith('/') ? candidate : `/${candidate}`;
  return `${origin}${normalizedPath}`;
}

export const KITCHEN_TIER_PRESETS: Record<KitchenTierId, KitchenTierMetadata> = {
  'temple-sattvic': {
    tierId: 'temple-sattvic',
    tierName: 'Consecrated Temple Sattvic Kitchen',
    tierRank: 1,
    pranaWindow: 'Strict 3-Hour Vedic Prana Lifecycle',
    purityStandards: [
      '100% Pure Vegetarian',
      'Zero Onion & Zero Garlic',
      'Pure Bilona A2 Gir Cow Ghee',
      'Himalayan Rock Salt (Sendha Namak)',
      'Consecrated Prasadam Preparation'
    ],
    regionalSpecialties: [
      'Braj Vrindavan Khichdi',
      'Mathura Peda',
      'Nathdwara Annakut Prasad',
      'Govardhan Shringar Thali'
    ],
    dietarySuitability: [
      'https://schema.org/VegetarianDiet',
      'https://schema.org/HinduDiet',
      'https://schema.org/JainDiet'
    ],
    certifications: [
      'Vedic Sattva Grade A+',
      '100% Zero Onion Garlic Certified',
      'Pure Bilona A2 Ghee Certified'
    ],
    seoKeywords: [
      'sattvic food',
      'sattvic restaurant near me',
      'pure veg thali',
      'no onion no garlic restaurant',
      'jain bhojanalaya',
      'vedic temple food',
      'bilona a2 cow ghee food',
      'vrindavan prasadam',
      'prana window dining',
      'ayurvedic sattvic diet'
    ]
  },
  'royal-regional': {
    tierId: 'royal-regional',
    tierName: 'Royal Regional Heritage Thali Kitchen',
    tierRank: 2,
    pranaWindow: 'Freshly Prepared Daily Service',
    purityStandards: [
      'Pure Vegetarian Heritage',
      'Traditional Brass & Clay Cookware',
      'Stone-Ground Whole Spices',
      'Zero Palm Oil & Zero Preservatives'
    ],
    regionalSpecialties: [
      'Royal Rajasthani Baati Thali',
      'Kathiyawadi Undhiyu & Bajra Rotla',
      'Surti Papdi Nu Shaak',
      'Kesar Pista Basundi',
      'Rajasthani Gatte Ki Sabzi',
      'Gujarati Dal Kadhi'
    ],
    dietarySuitability: [
      'https://schema.org/VegetarianDiet',
      'https://schema.org/JainDiet'
    ],
    certifications: [
      'Royal Regional Heritage Certified',
      'Authentic State Recipe Authentic'
    ],
    seoKeywords: [
      'rajasthani thali near me',
      'kathiyawadi food',
      'undhiyu rotla pure veg',
      'gujarati thali restaurant',
      'authentic dal baati churma',
      'regional indian sattvic',
      'kesar pista basundi',
      'marwari bhojanalaya'
    ]
  },
  'vedic-ayurvedic': {
    tierId: 'vedic-ayurvedic',
    tierName: 'Vedic Ayurvedic Tridosha Balancing Kitchen',
    tierRank: 3,
    pranaWindow: 'Freshly Prepared Post-Sunrise Service',
    purityStandards: [
      'Tridosha Balance (Vata, Pitta, Kapha)',
      'Cold-Pressed Sesame & Mustard Oils',
      'Organic Millets & Unpolished Grains',
      'Seasonal Digestive Herbs'
    ],
    regionalSpecialties: [
      'Panchamrit Khichdi',
      'Turmeric Ashwagandha Kheer',
      'Millet Roti with White Butter',
      'Amla Ginger Pachadi'
    ],
    dietarySuitability: [
      'https://schema.org/VegetarianDiet',
      'https://schema.org/GlutenFreeDiet'
    ],
    certifications: [
      'Ayurvedic Culinary Balance Certified'
    ],
    seoKeywords: [
      'ayurvedic restaurant',
      'tridosha balanced diet',
      'satvik food delivery',
      'organic millet thali',
      'gut healthy indian food',
      'digestion friendly vegetarian'
    ]
  },
  'pure-veg-express': {
    tierId: 'pure-veg-express',
    tierName: 'Pure Vegetarian Express Kitchen',
    tierRank: 4,
    pranaWindow: 'Continuous Fresh Line Cooking',
    purityStandards: [
      '100% Pure Vegetarian Kitchen',
      'Hygienic QR Digital Dining',
      'Fast Turnaround Table Service'
    ],
    regionalSpecialties: [
      'Executive Sattvic Office Box',
      'Daily Special Mini Thali',
      'Fresh Curd & Chaas'
    ],
    dietarySuitability: [
      'https://schema.org/VegetarianDiet'
    ],
    certifications: [
      'FSSAI Pure Vegetarian Standard'
    ],
    seoKeywords: [
      'pure veg restaurant',
      'office lunch box pure veg',
      'quick vegetarian thali',
      'digital qr menu restaurant'
    ]
  }
};

class DynamicSeoHeadService {
  private activeTier: KitchenTierMetadata = KITCHEN_TIER_PRESETS['temple-sattvic'];

  private setMetaTag(nameOrProperty: 'name' | 'property', key: string, content: string): void {
    if (typeof document === 'undefined') return;
    let meta = document.querySelector(`meta[${nameOrProperty}="${key}"]`);
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(nameOrProperty, key);
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', content);
  }

  private setCanonicalUrl(url: string): void {
    if (typeof document === 'undefined') return;
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private setJsonLd(id: string, data: object): void {
    if (typeof document === 'undefined') return;
    let script = document.getElementById(id) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data, null, 2);
  }

  public injectKitchenSeoTags(config: SeoHeadConfig): void {
    if (typeof document === 'undefined') return;

    const tierMeta: KitchenTierMetadata = typeof config.kitchenTier === 'string'
      ? KITCHEN_TIER_PRESETS[config.kitchenTier] || this.activeTier
      : (config.kitchenTier || this.activeTier);

    this.activeTier = tierMeta;

    const brandName = config.restaurantName || 'Food Bite';
    const isPlatform = !!config.isSoftwarePlatform;
    const schemaMode: SeoSchemaMode =
      config.schemaMode || (isPlatform ? 'saas-landing' : 'restaurant-landing');
    const currentUrl = normalizeCanonicalUrl(config.canonicalUrl);
    const origin = new URL(currentUrl).origin;
    const ogImage = resolveAbsoluteAssetUrl(config.ogImage);

    const defaultTitle = isPlatform
      ? 'Food Bite — QR Digital Menu SaaS & Kitchen Sync'
      : `${brandName} — ${tierMeta.tierName}`;

    const defaultDesc = isPlatform
      ? 'Create branded contactless QR digital menus with real-time 86 stock sync, waiter call bells, and KDS thermal printing in 5 minutes.'
      : `${brandName}: Authentic regional Sattvic vegetarian thalis cooked fresh within the ${tierMeta.pranaWindow}. Zero onion, zero garlic.`;

    const title = config.title || defaultTitle;
    const description = config.description || defaultDesc;

    // 1. Page Title & Indexing Directives
    document.title = title;
    this.setMetaTag('name', 'robots', config.noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');

    // 2. Standard Meta Tags
    this.setMetaTag('name', 'description', description);

    const combinedKeywords = Array.from(new Set([
      ...(config.keywords || []),
      ...(isPlatform
        ? ['QR digital menu SaaS', 'contactless restaurant menu', 'multi-tenant KDS', '86 stock sync', 'table QR code generator']
        : [...tierMeta.seoKeywords, ...tierMeta.regionalSpecialties]),
      ...(config.cuisineTags || []),
      'Food Bite',
      'QR digital menu'
    ])).join(', ');

    this.setMetaTag('name', 'keywords', combinedKeywords);
    this.setCanonicalUrl(currentUrl);

    // 3. Kitchen-Tier Programmatic Tags (for regional Sattvic indexing)
    this.setMetaTag('name', 'kitchen:tier-id', tierMeta.tierId);
    this.setMetaTag('name', 'kitchen:tier-name', tierMeta.tierName);
    this.setMetaTag('name', 'kitchen:tier-rank', String(tierMeta.tierRank));
    this.setMetaTag('name', 'kitchen:prana-window', tierMeta.pranaWindow);
    this.setMetaTag('name', 'kitchen:purity-standards', tierMeta.purityStandards.join('; '));
    this.setMetaTag('name', 'kitchen:regional-specialties', tierMeta.regionalSpecialties.join('; '));
    this.setMetaTag('name', 'cuisine:sattvic-grade', 'Grade A+ Vedic Temple Standard');
    this.setMetaTag('name', 'cuisine:onion-garlic', 'Zero (100% Prohibited)');
    this.setMetaTag('name', 'cuisine:ghee-standard', 'Pure Bilona A2 Cow Ghee');
    this.setMetaTag('name', 'cuisine:certifications', tierMeta.certifications.join(', '));

    // 4. OpenGraph Tags
    this.setMetaTag('property', 'og:title', title);
    this.setMetaTag('property', 'og:description', description);
    this.setMetaTag('property', 'og:image', ogImage);
    this.setMetaTag('property', 'og:url', currentUrl);
    this.setMetaTag('property', 'og:locale', 'en_IN');
    this.setMetaTag('property', 'og:site_name', isPlatform ? 'Food Bite Platform' : brandName);
    this.setMetaTag('property', 'og:type', config.ogType || (isPlatform ? 'website' : 'restaurant'));

    // 5. Twitter / X Card Tags
    this.setMetaTag('name', 'twitter:card', 'summary_large_image');
    this.setMetaTag('name', 'twitter:title', title);
    this.setMetaTag('name', 'twitter:description', description);
    this.setMetaTag('name', 'twitter:image', ogImage);

    // 6. Schema.org Structured Data (JSON-LD @graph)
    if (schemaMode === 'saas-landing') {
      const graphNodes: Record<string, unknown>[] = [
        {
          '@type': 'Organization',
          name: 'Food Bite Platform',
          url: `${origin}/`,
          logo: `${origin}/icons/pwa-512x512.png`,
          sameAs: [`${origin}/platform`, `${origin}/product`]
        },
        {
          '@type': 'WebSite',
          name: 'Food Bite QR Digital Menu Platform',
          url: `${origin}/`
        },
        {
          '@type': 'SoftwareApplication',
          name: 'Food Bite',
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Web, iOS, Android',
          description,
          url: currentUrl,
          image: ogImage,
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'INR',
            description: 'Free Starter Tier with Zero Ordering Commissions'
          }
        }
      ];

      if (config.faqs && config.faqs.length > 0) {
        graphNodes.push({
          '@type': 'FAQPage',
          mainEntity: config.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer
            }
          }))
        });
      }

      this.setJsonLd('dynamic-seo-schema', {
        '@context': 'https://schema.org',
        '@graph': graphNodes
      });
    } else if (schemaMode === 'info') {
      this.setJsonLd('dynamic-seo-schema', {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            name: title,
            description,
            url: currentUrl,
            primaryImageOfPage: ogImage
          },
          {
            '@type': 'Organization',
            name: brandName,
            url: `${origin}/`
          }
        ]
      });
    } else {
      const restaurantNode: Record<string, unknown> = {
        '@type': 'Restaurant',
        name: brandName,
        description,
        image: ogImage,
        url: currentUrl,
        servesCuisine: [
          'Sattvic Indian',
          'Rajasthani Thali',
          'Kathiyawadi Heritage',
          'Vedic Ayurvedic',
          'Jain Pure Vegetarian'
        ],
        suitableForDiet: tierMeta.dietarySuitability,
        priceRange: config.priceRange || '₹₹',
        currenciesAccepted: 'INR',
        paymentAccepted: 'Cash, UPI, QR Code, Card',
        hasMenu: {
          '@type': 'Menu',
          name: `${brandName} Digital QR Menu`,
          url: `${origin}/menu`,
          description: `${tierMeta.tierName} with regional Sattvic, Vegan, Jain & Gluten-Free dishes`
        },
        potentialAction: {
          '@type': 'ReserveAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/reserve`
          },
          result: {
            '@type': 'FoodEstablishmentReservation',
            name: `Table Reservation at ${brandName}`
          }
        },
        award: tierMeta.certifications,
        keywords: combinedKeywords
      };

      this.setJsonLd('dynamic-seo-schema', {
        '@context': 'https://schema.org',
        '@graph': [
          restaurantNode,
          {
            '@type': 'WebPage',
            name: title,
            description,
            url: currentUrl,
            isPartOf: {
              '@type': 'WebSite',
              name: brandName,
              url: `${origin}/home`
            }
          }
        ]
      });
    }
  }

  public getKitchenTierPresets(): Record<KitchenTierId, KitchenTierMetadata> {
    return KITCHEN_TIER_PRESETS;
  }

  public getActiveKitchenTier(): KitchenTierMetadata {
    return this.activeTier;
  }
}

export const dynamicSeoHeadService = new DynamicSeoHeadService();
