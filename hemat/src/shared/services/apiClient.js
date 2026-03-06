import { store } from '../../store';
import { setUnauthenticated } from '../../store/slices/authSlice';

export class AuthError extends Error {
  constructor() {
    super('Unauthenticated');
    this.name = 'AuthError';
  }
}

export async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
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
    throw new Error(json.error || 'API error');
  }
  return json.data;
}
