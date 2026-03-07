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
  const token = localStorage.getItem('token');

  const headers = isFormData
    ? { ...options.headers }
    : { 'Content-Type': 'application/json', ...options.headers };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });

  if (response.status === 401) {
    localStorage.removeItem('token');
    store.dispatch(setUnauthenticated());
    throw new AuthError();
  }

  let json;
  try {
    json = await response.json();
  } catch {
    throw new Error('Server returned a non-JSON response. Please try again.');
  }

  if (!json.success) {
    const err = new Error(json.error || 'API error');
    err.code = json.code;
    throw err;
  }
  return json.data;
}
