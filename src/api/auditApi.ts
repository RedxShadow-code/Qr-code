import { apiClient } from './client';

export const auditApi = {
  getLogs: (tenantId?: string) => {
    const query = tenantId ? `?tenantId=${tenantId}` : '';
    return apiClient.get(`/audit${query}`);
  },

  getHealth: () => {
    return apiClient.get('/audit/health');
  },

  getScalabilityReport: () => {
    return apiClient.get('/analytics/scalability');
  }
};
