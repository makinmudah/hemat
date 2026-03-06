const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/profile`;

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

export const profileApi = {
  get: () => request(BASE),

  update: (data) =>
    request(BASE, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};
