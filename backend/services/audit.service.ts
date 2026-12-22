import { dbStore } from '../models/database';
import { BackendAuditLog, BackendTestCredential } from '../models/types';

export class AuditService {
  public getAuditLogs(tenantId?: string): BackendAuditLog[] {
    return dbStore.getAuditLogs(tenantId);
  }

  public getSystemStats() {
    const tenants = dbStore.getTenants();
    const orders = dbStore.getOrders();
    const users = dbStore.getUsers();
    const credentials = dbStore.getCredentials();

    return {
      status: 'healthy',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      counts: {
        activeTenants: tenants.filter(t => t.status === 'active').length,
        totalTenants: tenants.length,
        totalUsers: users.length,
        activeCredentials: credentials.filter(c => c.status === 'active').length,
        totalOrders: orders.length
      }
    };
  }

  public getCredentials(filter?: { status?: string; role?: string }): BackendTestCredential[] {
    let creds = dbStore.getCredentials();
    if (filter?.status) {
      creds = creds.filter(c => c.status === filter.status);
    }
    if (filter?.role) {
      creds = creds.filter(c => c.role === filter.role);
    }
    return creds;
  }

  public updateCredentialStatus(id: string, status: 'active' | 'deactivated'): BackendTestCredential | null {
    return dbStore.updateCredentialStatus(id, status);
  }

  public deleteCredential(id: string): boolean {
    return dbStore.deleteCredential(id);
  }

  public addCredential(cred: BackendTestCredential): BackendTestCredential {
    return dbStore.addCredential(cred);
  }
}

export const auditService = new AuditService();
