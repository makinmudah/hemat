import { store } from '../../store';
import { setUnauthenticated } from '../../store/slices/authSlice';

export class AuthError extends Error {
  constructor() {
    super('Unauthenticated');
    this.name = 'AuthError';
  }
}

export async function apiRequest(url, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: isFormData
      ? { ...options.headers }
      : {
          'Content-Type': 'application/json',
          ...options.headers,
        },
  });

  if (response.status === 401) {
    store.dispatch(setUnauthenticated());
    throw new AuthError();
  }

  const json = await response.json();
  if (!json.success) {
    const err = new Error(json.error || 'API error');
    err.code = json.code;
    throw err;
  }
  return json.data;
}
