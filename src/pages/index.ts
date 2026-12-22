/**
 * Master Pages Domain Architecture
 * 
 * Cleanly organized into 5 architectural folders:
 * 1. Super Admin Panel (./admin/super-admin)
 * 2. Client Admin Panel (./admin/client-admin)
 * 3. SaaS Platform Website (./saas)
 * 4. Main Product - Diner-facing (./product)
 * 5. Utility, Demo & Legal (./utility-legal)
 */

export * from './admin/super-admin';
export * from './admin/client-admin';
export * from './saas';
export * from './product';
export * from './utility-legal';
