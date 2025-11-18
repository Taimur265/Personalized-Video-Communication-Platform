import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: any) =>
    api.post('/auth/register', data),
  getCurrentUser: () =>
    api.get('/auth/me'),
};

// Campaigns API
export const campaignsApi = {
  list: (params?: any) =>
    api.get('/campaigns', { params }),
  get: (id: string) =>
    api.get(`/campaigns/${id}`),
  create: (data: any) =>
    api.post('/campaigns', data),
  update: (id: string, data: any) =>
    api.put(`/campaigns/${id}`, data),
  delete: (id: string) =>
    api.delete(`/campaigns/${id}`),
  addRecipients: (id: string, recipientIds: string[]) =>
    api.post(`/campaigns/${id}/recipients`, { recipientIds }),
  generate: (id: string) =>
    api.post(`/campaigns/${id}/generate`),
  send: (id: string, scheduledTime?: string) =>
    api.post(`/campaigns/${id}/send`, { scheduledTime }),
  preview: (id: string, recipientId: string) =>
    api.post(`/campaigns/${id}/preview`, { recipientId }),
  getAnalytics: (id: string) =>
    api.get(`/campaigns/${id}/analytics`),
};

// Recipients API
export const recipientsApi = {
  list: (params?: any) =>
    api.get('/recipients', { params }),
  get: (id: string) =>
    api.get(`/recipients/${id}`),
  create: (data: any) =>
    api.post('/recipients', data),
  bulkCreate: (recipients: any[]) =>
    api.post('/recipients/bulk', { recipients }),
  update: (id: string, data: any) =>
    api.put(`/recipients/${id}`, data),
  delete: (id: string) =>
    api.delete(`/recipients/${id}`),
  segment: (criteria: any) =>
    api.post('/recipients/segment', { criteria }),
};

// Templates API
export const templatesApi = {
  list: (params?: any) =>
    api.get('/templates', { params }),
  get: (id: string) =>
    api.get(`/templates/${id}`),
  create: (data: any) =>
    api.post('/templates', data),
  update: (id: string, data: any) =>
    api.put(`/templates/${id}`, data),
  delete: (id: string) =>
    api.delete(`/templates/${id}`),
  duplicate: (id: string) =>
    api.post(`/templates/${id}/duplicate`),
};

// Videos API
export const videosApi = {
  list: (params?: any) =>
    api.get('/videos', { params }),
  get: (id: string) =>
    api.get(`/videos/${id}`),
  getAnalytics: (id: string) =>
    api.get(`/videos/${id}/analytics`),
  retry: (id: string) =>
    api.post(`/videos/${id}/retry`),
};

// Analytics API
export const analyticsApi = {
  getDashboard: () =>
    api.get('/analytics/dashboard'),
  getCampaigns: (params?: any) =>
    api.get('/analytics/campaigns', { params }),
  getEngagement: (params?: any) =>
    api.get('/analytics/engagement', { params }),
  getTopPerforming: () =>
    api.get('/analytics/top-performing'),
};

export default api;
