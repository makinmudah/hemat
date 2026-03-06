const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/categories`;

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

export const categoryApi = {
  getAll: () => request(BASE),

  create: ({ name, type, budget }) =>
    request(BASE, {
      method: 'POST',
      body: JSON.stringify({ name, type, budget: budget ?? null }),
    }),

  update: (id, data) =>
    request(`${BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id) =>
    request(`${BASE}/${id}`, { method: 'DELETE' }),
};
