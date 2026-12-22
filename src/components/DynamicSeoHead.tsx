import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useMenu } from '../context/MenuContext';
import {
  DEFAULT_LOCAL_OG_IMAGE,
  dynamicSeoHeadService,
  KitchenTierId,
  SeoFaqItem,
  SeoSchemaMode,
  normalizeCanonicalUrl,
} from '../services/dynamicSeoHead';

const SAAS_LANDING_FAQS: SeoFaqItem[] = [
  {
    question: 'How fast can our dining room launch live with Food Bite?',
    answer: 'Under 5 minutes with zero technical knowledge. Register your restaurant, add categories and dietary tags, and print 300 DPI table QR codes immediately.'
  },
  {
    question: 'Do diners need to download an app to view the QR menu?',
    answer: 'Never. Food Bite runs directly in iOS Safari and Android Chrome camera browsers with sub-second loading and offline menu resilience.'
  },
  {
    question: 'Does Food Bite charge commissions or per-scan fees?',
    answer: '0% commission always. Restaurants pay a transparent flat SaaS plan with zero per-order or per-scan cuts.'
  }
];

function fitTitle(title: string, max = 60): string {
  if (title.length <= max) return title;
  return `${title.slice(0, max - 1).trimEnd()}…`;
}

/**
 * DynamicSeoHead Component
 * Programmatically manages SEO meta tags, normalized canonical links, OpenGraph,
 * Twitter cards, robots indexing directives, and Schema.org JSON-LD across all routes:
 * - SaaS Product Showcase (`/`, `/product`, `/platform`)
 * - Post-SaaS Restaurant Landing Experience (`/home`, `/welcome`, `/menu`, `/office-box`, `/heritage`, `/reserve`, `/contact`)
 * - Staff Operational Consoles (`noindex, nofollow`)
 */
export const DynamicSeoHead: React.FC = () => {
  const location = useLocation();
  const { activeTenant, websiteConfig } = useMenu();

  useEffect(() => {
    const restaurantName = activeTenant?.name || 'Sri Harivansh Kitchens';
    const isSattvicOutlet =
      !activeTenant ||
      activeTenant.id === 'sri-harivansh' ||
      activeTenant.slug === 'sri-harivansh' ||
      websiteConfig?.dietaryModel === 'pure-sattvic';
    const rawLogo = websiteConfig?.restaurantLogo || activeTenant?.websiteConfig?.restaurantLogo;
    const brandImage = rawLogo && !rawLogo.includes('images.unsplash.com')
      ? rawLogo
      : DEFAULT_LOCAL_OG_IMAGE;

    const path = location.pathname.length > 1
      ? location.pathname.replace(/\/+$/, '')
      : '/';
    const searchParams = new URLSearchParams(location.search || '');
    const hasDinerQrParams = Boolean(
      searchParams.get('tenant') ||
      searchParams.get('r') ||
      searchParams.get('table') ||
      searchParams.get('t')
    );

    let pageTitle = `Food Bite — QR Digital Menu SaaS & Kitchen Sync`;
    let pageDesc = `Create branded contactless QR digital menus with real-time 86 stock sync, waiter call bells, and KDS thermal printing in 5 minutes.`;
    let isSoftwarePlatform = false;
    let schemaMode: SeoSchemaMode = 'restaurant-landing';
    let kitchenTier: KitchenTierId = isSattvicOutlet ? 'temple-sattvic' : 'pure-veg-express';
    let ogType: 'website' | 'restaurant' = 'restaurant';
    let noIndex = false;
    let keywords: string[] = [];
    let faqs: SeoFaqItem[] | undefined;

    if ((path === '/' && !hasDinerQrParams) || path === '/product' || path === '/platform') {
      pageTitle = 'Food Bite — QR Digital Menu SaaS & Kitchen Sync';
      pageDesc = 'Create branded contactless QR digital menus with real-time 86 stock sync, waiter call bells, and KDS thermal printing in 5 minutes.';
      isSoftwarePlatform = true;
      schemaMode = 'saas-landing';
      ogType = 'website';
      faqs = SAAS_LANDING_FAQS;
      keywords = ['QR menu SaaS', 'restaurant digital menu', 'contactless dining platform', 'table QR ordering', '86 stock sync'];
    } else if (path === '/home') {
      pageTitle = fitTitle(
        isSattvicOutlet
          ? `${restaurantName} — Pure Sattvic Vegetarian Dining`
          : `${restaurantName} — Digital Menu & Dining`
      );
      pageDesc = isSattvicOutlet
        ? 'Experience authentic 15-state regional Sattvic cuisine, zero onion & garlic thalis, Bilona A2 cow ghee, and instant table reservations.'
        : (websiteConfig?.heroDescription || `Explore ${restaurantName}'s live QR digital menu, dietary labels, daily specials, and instant online table booking.`);
      schemaMode = 'restaurant-landing';
      kitchenTier = isSattvicOutlet ? 'temple-sattvic' : 'royal-regional';
      ogType = 'restaurant';
      keywords = isSattvicOutlet
        ? ['Sattvic dining', 'pure vegetarian thali', 'no onion no garlic restaurant', 'regional Indian cuisine']
        : [restaurantName, 'QR menu', 'table booking', ...(websiteConfig?.cuisineTypes || ['digital menu'])];
    } else if (
      (path === '/' && hasDinerQrParams) ||
      path === '/welcome' ||
      path === '/qr' ||
      path.startsWith('/qr/') ||
      path === '/portal'
    ) {
      pageTitle = fitTitle(`Welcome to ${restaurantName} — Table QR Portal`);
      pageDesc = isSattvicOutlet
        ? 'Browse our live digital QR menu, filter Sattvic, Vegan, Jain, and Gluten-Free dishes, call table service, or order directly from your seat.'
        : `Scan and explore ${restaurantName}'s live digital menu, dietary & allergen labels, service call bells, and table ordering.`;
      schemaMode = 'restaurant-landing';
      kitchenTier = isSattvicOutlet ? 'temple-sattvic' : 'pure-veg-express';
      ogType = 'restaurant';
      keywords = ['table QR menu', 'welcome dining portal', restaurantName, 'call waiter service'];
    } else if (path === '/menu' || path.startsWith('/menu/') || path.startsWith('/m/') || path === '/demo') {
      pageTitle = fitTitle(`Digital QR Menu — ${restaurantName}`);
      pageDesc = isSattvicOutlet
        ? 'Filter Sattvic, Vegan, Jain, and Gluten-Free regional Indian dishes with live kitchen availability, spice levels, and table ordering.'
        : `Browse ${restaurantName}'s categorized digital menu with dietary filters, live dish availability, spice levels, and table QR service.`;
      schemaMode = 'menu';
      kitchenTier = isSattvicOutlet ? 'royal-regional' : 'pure-veg-express';
      ogType = 'restaurant';
      keywords = [restaurantName, 'live digital QR menu', 'dietary filter menu', ...(websiteConfig?.cuisineTypes || [])];
    } else if (path === '/office-box') {
      pageTitle = fitTitle(`Office Box Catering — ${restaurantName}`);
      pageDesc = isSattvicOutlet
        ? 'Daily hot pure-veg executive meal boxes cooked in A2 cow ghee with zero onion or garlic, delivered reliably to offices and teams.'
        : `Customizable corporate meal boxes and recurring weekly lunch subscriptions prepared fresh by ${restaurantName}.`;
      schemaMode = 'restaurant-landing';
      kitchenTier = 'pure-veg-express';
      ogType = 'restaurant';
      keywords = ['corporate office lunch box', 'team meal subscription', restaurantName];
    } else if (path === '/reserve') {
      pageTitle = fitTitle(`Reserve a Table — ${restaurantName}`);
      pageDesc = isSattvicOutlet
        ? 'Book your serene Sattvic family dinner or executive lunch table online with instant confirmation and custom dietary preferences.'
        : `Book your dining table at ${restaurantName} online with instant confirmation, party size options, and dietary requests.`;
      schemaMode = 'reserve';
      kitchenTier = isSattvicOutlet ? 'temple-sattvic' : 'pure-veg-express';
      ogType = 'restaurant';
      keywords = ['reserve restaurant table', restaurantName, 'online table reservation'];
    } else if (path === '/heritage' || path === '/about' || path === '/gallery' || path === '/journal') {
      pageTitle = fitTitle(
        isSattvicOutlet
          ? `Vedic Culinary Heritage — ${restaurantName}`
          : `Culinary Story — ${restaurantName}`
      );
      pageDesc = isSattvicOutlet
        ? 'Discover our 3-hour prana cooking discipline, consecrated Sattvic kitchen standards, brass cookware, and recipes across 15 states.'
        : `Discover the culinary craft, seasonal sourcing, and hospitality story behind ${restaurantName}.`;
      schemaMode = 'restaurant-landing';
      kitchenTier = isSattvicOutlet ? 'temple-sattvic' : 'royal-regional';
      ogType = 'website';
      keywords = isSattvicOutlet
        ? ['Vedic prana cooking', 'Sattvic culinary heritage', '3-hour prana window', 'A2 Bilona ghee kitchen']
        : [restaurantName, 'culinary story', 'kitchen gallery'];
    } else if (path === '/contact') {
      pageTitle = fitTitle(`Location & Contact — ${restaurantName}`);
      pageDesc = `Visit ${restaurantName}, check opening hours, get map directions, or message our hospitality desk directly on WhatsApp and phone.`;
      schemaMode = 'restaurant-landing';
      kitchenTier = isSattvicOutlet ? 'temple-sattvic' : 'pure-veg-express';
      ogType = 'restaurant';
      keywords = ['restaurant hours and address', restaurantName, 'WhatsApp table inquiry'];
    } else if (
      path === '/register' ||
      path === '/register-restaurant' ||
      path === '/onboard' ||
      path === '/signup-restaurant'
    ) {
      pageTitle = 'Register Restaurant — Food Bite QR Menu SaaS';
      pageDesc = 'Launch your restaurant branded QR digital menu, dietary filters, table standees, and real-time kitchen availability in under 5 minutes.';
      isSoftwarePlatform = true;
      schemaMode = 'saas-landing';
      ogType = 'website';
    } else if (path === '/feature-list' || path === '/features' || path === '/spec') {
      pageTitle = 'SaaS Feature Matrix — Food Bite QR Menu Platform';
      pageDesc = 'Explore multi-tenant QR menus, real-time 86 inventory sync, dietary label filtering, offline support, and table QR management.';
      isSoftwarePlatform = true;
      schemaMode = 'info';
      ogType = 'website';
    } else if (path === '/manual' || path === '/docs') {
      pageTitle = 'Operator User Manual — Food Bite QR Dining OS';
      pageDesc = 'Step-by-step setup guide for restaurant owners, managers, and kitchen teams using QR menus, KDS screens, and table QR standees.';
      isSoftwarePlatform = true;
      schemaMode = 'info';
      ogType = 'website';
    } else if (path === '/legal' || path === '/terms' || path === '/privacy') {
      pageTitle = 'Privacy Policy & Terms — Food Bite Platform';
      pageDesc = 'Read Food Bite platform terms of service, multi-tenant data isolation policies, offline data storage, and privacy commitments.';
      isSoftwarePlatform = true;
      schemaMode = 'info';
      ogType = 'website';
    } else if (
      path.startsWith('/orders') ||
      path.startsWith('/order-') ||
      path.startsWith('/my-orders') ||
      path.startsWith('/status') ||
      path.startsWith('/track')
    ) {
      pageTitle = fitTitle(`Order Status & History — ${restaurantName}`);
      pageDesc = 'Track live kitchen preparation status, estimated completion times, itemized dishes, and one-tap repeat ordering from your table.';
      schemaMode = 'info';
      noIndex = true;
      ogType = 'website';
    } else {
      // Operational consoles, dashboards, testing & verification panels
      pageTitle = fitTitle(`Operations Console — ${restaurantName}`);
      pageDesc = 'Internal restaurant operations, live kitchen display (KDS), cashier billing, and administrative tenant controls.';
      schemaMode = 'info';
      noIndex = true;
      ogType = 'website';
    }

    dynamicSeoHeadService.injectKitchenSeoTags({
      title: pageTitle,
      description: pageDesc,
      restaurantName: isSoftwarePlatform ? 'Food Bite' : restaurantName,
      isSoftwarePlatform,
      schemaMode,
      ogType,
      kitchenTier,
      ogImage: brandImage,
      canonicalUrl: normalizeCanonicalUrl(window.location.origin + path),
      noIndex,
      keywords,
      faqs,
      cuisineTags: websiteConfig?.cuisineTypes || (isSattvicOutlet
        ? [
            'Sattvic Indian',
            'Rajasthani Baati Thali',
            'Kathiyawadi Undhiyu',
            'Vedic Ayurvedic',
            'Gujarati Heritage',
            'No Onion No Garlic'
          ]
        : ['Fresh Seasonal Cuisine', 'Table QR Menu', 'Dietary Friendly'])
    });
  }, [location.pathname, location.search, activeTenant, websiteConfig]);

  return null;
};
