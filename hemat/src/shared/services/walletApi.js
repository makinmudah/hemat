import { apiRequest } from './apiClient';

const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/wallets`;

export const walletApi = {
  /** Returns [{ id, name, balance, archived }] */
  getAll: () => apiRequest(BASE),

  /** Returns { id, name, balance, archived } with HTTP 201 */
  create: ({ name, balance }) =>
    apiRequest(BASE, {
      method: 'POST',
      body: JSON.stringify({ name, balance }),
    }),

  /** Returns { id, name, balance, archived } — partial update */
  update: (id, data) =>
    apiRequest(`${BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  /** Returns null on success */
  delete: (id) =>
    apiRequest(`${BASE}/${id}`, { method: 'DELETE' }),
};
