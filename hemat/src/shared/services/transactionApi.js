const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/transactions`;

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (response.status === 401) {
    window.location.href = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/auth/google`;
    return null;
  }

  const json = await response.json();
  if (!json.success) {
    throw new Error(json.error || 'API error');
  }
  return json.data;
}

export const transactionApi = {
  getAll: () => request(BASE),

  create: ({ walletId, categoryId, amount, date, notes, items }) =>
    request(BASE, {
      method: 'POST',
      body: JSON.stringify({ walletId, categoryId, amount, date, notes, items }),
    }),

  update: (id, data) =>
    request(`${BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateRating: (id, rating) =>
    request(`${BASE}/${id}/rating`, {
      method: 'PATCH',
      body: JSON.stringify({ rating }),
    }),

  updateItems: (id, items) =>
    request(`${BASE}/${id}/items`, {
      method: 'PUT',
      body: JSON.stringify({ items }),
    }),

  delete: (id) =>
    request(`${BASE}/${id}`, { method: 'DELETE' }),
};
