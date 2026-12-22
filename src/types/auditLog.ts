export type AuditActionType =
  | 'dish_86_toggle'
  | 'menu_item_create'
  | 'menu_item_update'
  | 'menu_item_delete'
  | 'price_change'
  | 'category_create'
  | 'category_update'
  | 'category_delete'
  | 'category_reorder'
  | 'order_status_update'
  | 'table_booking_update'
  | 'qr_code_regenerate'
  | 'table_count_update'
  | 'table_occupancy_update'
  | 'brand_settings_update'
  | 'theme_palette_change'
  | 'custom_role_create'
  | 'custom_role_update'
  | 'feature_entitlement_update'
  | 'tenant_create'
  | 'tenant_status_change'
  | 'office_box_config_update'
  | 'security_policy_change'
  | 'camera_qr_lock'
  | 'menu_publish'
  | 'menu_pause_toggle'
  | 'subscription_plan_update';

export type AuditSeverity = 'info' | 'warning' | 'critical';

export type AuditActorRole = 'super_admin' | 'owner' | 'kitchen' | 'manager' | 'staff' | 'system';

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  tenantName: string;
  timestamp: string; // ISO 8601 string
  actorName: string;
  actorEmail?: string;
  actorRole: AuditActorRole;
  actionType: AuditActionType;
  actionTitle: string;
  targetEntity: string;
  entityId?: string;
  summary: string;
  severity: AuditSeverity;
  ipAddress?: string;
  previousValue?: string | number | boolean | Record<string, any>;
  newValue?: string | number | boolean | Record<string, any>;
  metadata?: Record<string, any>;
}

export const SEED_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'audit-001',
    tenantId: 'sri-harivansh',
    tenantName: 'Sri Harivansh Kitchens',
    timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
    actorName: 'Acharya Sri Harivansh Das (Owner)',
    actorEmail: 'owner@sriharivansh.com',
    actorRole: 'owner',
    actionType: 'dish_86_toggle',
    actionTitle: 'Toggled 86 Out of Stock',
    targetEntity: 'Kesariya Rabdi Malpua (D-104)',
    entityId: 'D-104',
    summary: 'Turned OFF availability for dinner rush due to fresh rabdi depletion',
    severity: 'warning',
    ipAddress: '157.48.19.102',
    previousValue: true,
    newValue: false
  },
  {
    id: 'audit-002',
    tenantId: 'sri-harivansh',
    tenantName: 'Sri Harivansh Kitchens',
    timestamp: new Date(Date.now() - 48 * 60000).toISOString(),
    actorName: 'Chef Anand Sharma',
    actorEmail: 'kitchen@sriharivansh.com',
    actorRole: 'kitchen',
    actionType: 'order_status_update',
    actionTitle: 'Dispatched Kitchen Order',
    targetEntity: 'Order #SHK-884102',
    entityId: 'SHK-884102',
    summary: 'Moved order status from "preparing" to "dispatched" (Table 4)',
    severity: 'info',
    ipAddress: '192.168.1.45',
    previousValue: 'preparing',
    newValue: 'dispatched'
  },
  {
    id: 'audit-003',
    tenantId: 'sri-harivansh',
    tenantName: 'Sri Harivansh Kitchens',
    timestamp: new Date(Date.now() - 140 * 60000).toISOString(),
    actorName: 'Acharya Sri Harivansh Das (Owner)',
    actorEmail: 'owner@sriharivansh.com',
    actorRole: 'owner',
    actionType: 'price_change',
    actionTitle: 'Price Adjustment',
    targetEntity: 'Royal Marwari Heritage Thali (D-101)',
    entityId: 'D-101',
    summary: 'Adjusted seasonal thali price from ₹320 to ₹350 due to pure desi ghee rates',
    severity: 'warning',
    ipAddress: '157.48.19.102',
    previousValue: 320,
    newValue: 350
  },
  {
    id: 'audit-004',
    tenantId: 'sri-harivansh',
    tenantName: 'Sri Harivansh Kitchens',
    timestamp: new Date(Date.now() - 320 * 60000).toISOString(),
    actorName: 'Acharya Sri Harivansh Das (Owner)',
    actorEmail: 'owner@sriharivansh.com',
    actorRole: 'owner',
    actionType: 'table_count_update',
    actionTitle: 'Table Inventory Updated',
    targetEntity: 'Floor Layout Configuration',
    summary: 'Added 4 new outdoor courtyard dining tables (Capacity expanded to 24 tables)',
    severity: 'info',
    ipAddress: '157.48.19.102',
    previousValue: 20,
    newValue: 24
  },
  {
    id: 'audit-005',
    tenantId: 'vrindavan-rasoi',
    tenantName: 'Vrindavan Pure Rasoi',
    timestamp: new Date(Date.now() - 520 * 60000).toISOString(),
    actorName: 'Raghavan Pillai (Owner)',
    actorEmail: 'raghavan@vrindavanrasoi.in',
    actorRole: 'owner',
    actionType: 'brand_settings_update',
    actionTitle: 'Updated Dietary Tagline',
    targetEntity: 'Brand Identity',
    summary: 'Updated storefront badge tagline to "100% Sattvic Prasadam & Vedic Cuisine"',
    severity: 'info',
    ipAddress: '106.51.72.18'
  },
  {
    id: 'audit-006',
    tenantId: 'sri-harivansh',
    tenantName: 'Sri Harivansh Kitchens',
    timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
    actorName: 'Platform Super Admin (Admin Operations)',
    actorEmail: 'admin@platform-saas.com',
    actorRole: 'super_admin',
    actionType: 'feature_entitlement_update',
    actionTitle: 'Allocated Pro SaaS Features',
    targetEntity: 'Tenant Subscription Entitlements',
    summary: 'Unlocked Custom QR Standees & Kitchen KDS dispatch pipeline for Pro tier',
    severity: 'critical',
    ipAddress: '10.0.4.1'
  }
];
