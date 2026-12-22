/**
 * Super Admin Components Domain Exports
 * 
 * Central platform governance and monitoring components:
 * - SuperAdminTab (Platform control plane, tenants table, quick actions)
 * - SuperAdminDesignStudio (16-blueprint SVG & PNG Figma design studio)
 * - SuperAdminAnalytics (System-wide health & onboarding metrics)
 * - SystemScalabilityReport & LatencyVsCapacityChart (Capacity gauges)
 * - RateLimiterTelemetryModal (Token bucket & DDoS inspector)
 * - AuditLogViewerModal (Tamper-evident activity logs)
 * - TenantModuleAllotmentModal (Plan & feature entitlement switches)
 */

export { SuperAdminTab } from '../SuperAdminTab';
export { SuperAdminDesignStudio } from '../SuperAdminDesignStudio';
export { SuperAdminAnalytics } from '../SuperAdminAnalytics';
export { SystemScalabilityReport } from '../SystemScalabilityReport';
export { LatencyVsCapacityChart } from '../LatencyVsCapacityChart';
export { RateLimiterTelemetryModal } from '../RateLimiterTelemetryModal';
export { AuditLogViewerModal } from '../AuditLogViewerModal';
export { RolePermissionsManagerModal } from '../RolePermissionsManagerModal';
export { TenantModuleAllotmentModal } from '../TenantModuleAllotmentModal';
export { SuperAdminDesignDocsView } from './SuperAdminDesignDocsView';
export { DesignTokensExporterUtility } from './DesignTokensExporterUtility';
export {
  DesignPreviewDrawer,
  DEFAULT_LIVE_PREVIEW_CONFIG,
  resolvePreviewTheme,
  type LivePreviewConfig,
} from './DesignPreviewDrawer';
export * from './designSvgLibrary';
