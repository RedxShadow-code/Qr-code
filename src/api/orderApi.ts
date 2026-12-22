import { apiClient } from './client';

export const orderApi = {
  getAll: (tenantId?: string) => {
    const query = tenantId ? `?tenantId=${tenantId}` : '';
    return apiClient.get(`/orders${query}`);
  },

  create: (order: any) => {
    return apiClient.post('/orders', order);
  },

  updateStatus: (orderId: string, status: string) => {
    return apiClient.patch(`/orders/${orderId}/status`, { status });
  }
};
