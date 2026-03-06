import { apiRequest } from './apiClient';

const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/transactions`;
const RECEIPTS_BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/receipts`;

export const transactionApi = {
  getAll: () => apiRequest(BASE),

  create: ({ walletId, categoryId, amount, date, notes, items }) =>
    apiRequest(BASE, {
      method: 'POST',
      body: JSON.stringify({ walletId, categoryId, amount, date, notes, items }),
    }),

  update: (id, data) =>
    apiRequest(`${BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateRating: (id, rating) =>
    apiRequest(`${BASE}/${id}/rating`, {
      method: 'PATCH',
      body: JSON.stringify({ rating }),
    }),

  updateItems: (id, items) =>
    apiRequest(`${BASE}/${id}/items`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),

  delete: (id) =>
    apiRequest(`${BASE}/${id}`, { method: 'DELETE' }),

  scanReceipt: (formData) =>
    apiRequest(`${RECEIPTS_BASE}/scan`, {
      method: 'POST',
      body: formData,
    }),
};
