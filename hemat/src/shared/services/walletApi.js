const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/wallets`;

/**
 * Internal fetch helper.
 * - Always sends cookies (credentials: 'include') for JWT auth.
 * - On 401, redirects to Google OAuth.
 * - On API error (success: false), throws with the error message.
 */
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

export const walletApi = {
  /** Returns [{ id, name, balance, archived }] */
  getAll: () => request(BASE),

  /** Returns { id, name, balance, archived } with HTTP 201 */
  create: ({ name, balance }) =>
    request(BASE, {
      method: 'POST',
      body: JSON.stringify({ name, balance }),
    }),

  /** Returns { id, name, balance, archived } — partial update */
  update: (id, data) =>
    request(`${BASE}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  /** Returns null on success */
  delete: (id) =>
    request(`${BASE}/${id}`, { method: 'DELETE' }),
};
