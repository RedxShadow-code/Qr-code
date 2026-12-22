import type { TenantAccount, TenantFeatureEntitlements } from '../data/tenantPresets';
import { DEFAULT_LOYALTY_CONFIG } from './loyaltyEngine';

/**
 * Builds the tenant state update payload needed to promote a Version 1 (view_only)
 * restaurant workspace to the full Version 2 SaaS commerce & automation suite.
 */
export function buildV2ActivationUpdates(tenant?: Partial<TenantAccount> | null): Partial<TenantAccount> {
  const existingEntitlements: Partial<TenantFeatureEntitlements> = tenant?.featureEntitlements || {};
  const existingOverrides = tenant?.featureOverrides || {};
  const existingWebsiteConfig = tenant?.websiteConfig;
  const nowIso = new Date().toISOString();
  const oneYearLaterIso = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

  return {
    orderWorkflow: 'live_kds',
    featureOverrides: {
      ...existingOverrides,
      cartOrdering: true,
      liveOrderTracker: true,
      onlinePayments: true,
      tableReservations: true,
      loyaltyRewards: true,
      automatedEdgeSsl: true,
    },
    featureEntitlements: {
      qrScanner: existingEntitlements.qrScanner ?? true,
      ayurvedicRecommender: existingEntitlements.ayurvedicRecommender ?? false,
      ayurvedaWisdomBanner: existingEntitlements.ayurvedaWisdomBanner ?? false,
      officeBoxService: existingEntitlements.officeBoxService ?? false,
      liveOrderTracker: true,
      languageToggle: existingEntitlements.languageToggle ?? true,
      cartOrdering: true,
      customBrandingTheme: existingEntitlements.customBrandingTheme ?? true,
      printDailyThaliSheet: existingEntitlements.printDailyThaliSheet ?? false,
      dietaryFilters: existingEntitlements.dietaryFilters ?? true,
      regionalMap: existingEntitlements.regionalMap ?? false,
      customizeThali: existingEntitlements.customizeThali ?? true,
      tableOccupancy: existingEntitlements.tableOccupancy ?? true,
      revenueAnalytics: existingEntitlements.revenueAnalytics ?? true,
      menuScheduling: existingEntitlements.menuScheduling ?? true,
      serviceBell: existingEntitlements.serviceBell ?? true,
      onlinePayments: true,
      tableReservations: true,
      loyaltyRewards: true,
      automatedEdgeSsl: true,
    },
    loyaltyConfig: {
      ...DEFAULT_LOYALTY_CONFIG,
      ...(tenant?.loyaltyConfig || {}),
      enabled: true,
    },
    edgeSslStatus: tenant?.customDomain ? (tenant.edgeSslStatus || 'active_ssl') : 'active_ssl',
    edgeSslProvider: tenant?.edgeSslProvider || 'Cloudflare Edge TLS 1.3',
    edgeSslExpiresAt: tenant?.edgeSslExpiresAt || oneYearLaterIso,
    lastActive: nowIso,
    websiteConfig: existingWebsiteConfig
      ? {
          ...existingWebsiteConfig,
          showCartButton: true,
          showOrderTracker: true,
          enableUpiPayment: true,
        }
      : undefined,
  };
}
