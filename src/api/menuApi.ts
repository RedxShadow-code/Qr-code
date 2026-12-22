import { apiClient } from './client';

export const menuApi = {
  getMenu: (tenantId: string) => {
    return apiClient.get(`/menu/${tenantId}`);
  },

  toggleDishStock: (tenantId: string, dishId: string, inStock: boolean) => {
    return apiClient.patch(`/menu/${tenantId}/dishes/${dishId}/stock`, { inStock });
  },

  addDish: (tenantId: string, dish: any) => {
    return apiClient.post(`/menu/${tenantId}/dishes`, dish);
  },

  updateDish: (tenantId: string, dishId: string, updates: any) => {
    return apiClient.put(`/menu/${tenantId}/dishes/${dishId}`, updates);
  },

  deleteDish: (tenantId: string, dishId: string) => {
    return apiClient.delete(`/menu/${tenantId}/dishes/${dishId}`);
  },

  addCategory: (tenantId: string, category: any) => {
    return apiClient.post(`/menu/${tenantId}/categories`, category);
  }
};
