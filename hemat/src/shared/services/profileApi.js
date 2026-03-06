import { apiRequest } from './apiClient';

const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/profile`;

export const profileApi = {
  get: () => apiRequest(BASE),

  update: (data) =>
    apiRequest(BASE, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateGeminiKey: (geminiApiKey) =>
    apiRequest(BASE, {
      method: 'PUT',
      body: JSON.stringify({ geminiApiKey, clearGeminiApiKey: false }),
    }),

  clearGeminiKey: () =>
    apiRequest(BASE, {
      method: 'PUT',
      body: JSON.stringify({ clearGeminiApiKey: true }),
    }),
};
