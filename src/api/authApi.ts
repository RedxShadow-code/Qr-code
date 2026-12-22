import { apiClient, ApiResponse } from './client';
import { TestCredential } from '../data/testCredentials';

export interface RegisterPayload {
  email: string;
  password: string;
  name: string;
  role?: string;
  phone?: string;
  tenantId?: string;
  pin?: string;
}

export interface LoginPayload {
  identifier?: string;
  email?: string;
  password?: string;
}

export const authApi = {
  register: (payload: RegisterPayload) => {
    return apiClient.post('/auth/register', payload);
  },

  login: (payload: LoginPayload) => {
    return apiClient.post('/auth/login', payload);
  },

  getCredentials: (status?: string, role?: string) => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (role) params.set('role', role);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiClient.get<TestCredential[]>(`/auth/credentials${query}`);
  },

  addCredential: (credential: any) => {
    return apiClient.post('/auth/credentials', credential);
  },

  updateCredentialStatus: (id: string, status: 'active' | 'deactivated') => {
    return apiClient.patch(`/auth/credentials/${id}/status`, { status });
  },

  deleteCredential: (id: string) => {
    return apiClient.delete(`/auth/credentials/${id}`);
  }
};
