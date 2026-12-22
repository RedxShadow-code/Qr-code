import { dbStore } from '../models/database';
import { BackendTenant, BackendCategory, BackendDish } from '../models/types';

export interface CreateTenantDTO {
  id?: string;
  slug: string;
  name: string;
  tagline: string;
  plan?: 'starter' | 'pro' | 'enterprise';
  ownerName?: string;
  ownerEmail?: string;
  phone?: string;
  tableCount?: number;
  categories?: BackendCategory[];
  dishes?: BackendDish[];
}

export class TenantService {
  public getAllTenants(): BackendTenant[] {
    return dbStore.getTenants();
  }

  public getTenant(idOrSlug: string): BackendTenant | undefined {
    return dbStore.findTenant(idOrSlug);
  }

  public createTenant(dto: CreateTenantDTO): BackendTenant {
    const cleanSlug = dto.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    const tenantId = dto.id || cleanSlug;

    const existing = dbStore.findTenant(tenantId);
    if (existing) {
      return existing;
    }

    const newTenant: BackendTenant = {
      id: tenantId,
      slug: cleanSlug,
      name: dto.name.trim(),
      tagline: dto.tagline?.trim() || 'Authentic Food & Digital Menu',
      status: 'active',
      plan: dto.plan || 'starter',
      ownerName: dto.ownerName?.trim(),
      ownerEmail: dto.ownerEmail?.trim().toLowerCase(),
      phone: dto.phone,
      tableCount: dto.tableCount || 10,
      categories: dto.categories || [
        { id: 'all-day', name: 'Chef Specialties', description: 'Freshly prepared signature dishes.' }
      ],
      dishes: dto.dishes || [],
      createdAt: new Date().toISOString()
    };

    dbStore.createTenant(newTenant);

    dbStore.addAuditLog({
      id: `audit-tenant-${Date.now()}`,
      timestamp: new Date().toISOString(),
      tenantId: newTenant.id,
      tenantName: newTenant.name,
      actorName: newTenant.ownerName || 'Self Registration',
      actorEmail: newTenant.ownerEmail || 'system@foodbite.app',
      actorRole: 'owner',
      actionType: 'tenant_provisioning',
      actionTitle: 'Tenant Created',
      targetEntity: newTenant.name,
      severity: 'info',
      summary: `New tenant registered: ${newTenant.name} (${newTenant.slug}) on ${newTenant.plan} tier.`
    });

    return newTenant;
  }

  public updateStatus(id: string, status: 'active' | 'suspended' | 'provisioning'): BackendTenant | null {
    const updated = dbStore.updateTenantStatus(id, status);
    if (updated) {
      dbStore.addAuditLog({
        id: `audit-status-${Date.now()}`,
        timestamp: new Date().toISOString(),
        tenantId: updated.id,
        tenantName: updated.name,
        actorName: 'Super Admin Supervisor',
        actorRole: 'super_admin',
        actionType: status === 'suspended' ? 'tenant_suspended' : 'tenant_reactivated',
        actionTitle: `Tenant Status Changed to ${status.toUpperCase()}`,
        targetEntity: updated.id,
        severity: status === 'suspended' ? 'critical' : 'info',
        summary: `Tenant ${updated.name} status updated to ${status}.`
      });
    }
    return updated;
  }
}

export const tenantService = new TenantService();
