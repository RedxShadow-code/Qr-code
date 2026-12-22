import { apiClient } from './client';

export interface TenantPayload {
  id?: string;
  slug: string;
  name: string;
  tagline?: string;
  plan?: string;
  ownerName?: string;
  ownerEmail?: string;
  phone?: string;
  tableCount?: number;
  categories?: any[];
  dishes?: any[];
}

export const tenantApi = {
  getAll: () => {
    return apiClient.get('/tenants');
  },

  getByIdOrSlug: (idOrSlug: string) => {
    return apiClient.get(`/tenants/${idOrSlug}`);
  },

  create: (payload: TenantPayload) => {
    return apiClient.post('/tenants', payload);
  },

  updateStatus: (id: string, status: 'active' | 'suspended' | 'provisioning') => {
    return apiClient.patch(`/tenants/${id}/status`, { status });
  }
};
