import { apiRequest } from './apiClient';

const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/categories`;

export const categoryApi = {
  getAll: () => apiRequest(BASE),

  create: ({ name, type, budget }) =>
    apiRequest(BASE, {
      method: 'POST',
      body: JSON.stringify({ name, type, budget: budget ?? null }),
    }),

  update: (id, data) =>
    apiRequest(`${BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    apiRequest(`${BASE}/${id}`, { method: 'DELETE' }),
};
