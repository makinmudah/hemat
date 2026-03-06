import { store } from '../../store';
import { setUnauthenticated } from '../../store/slices/authSlice';

const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/receipts`;

export const receiptApi = {
  scan: async (imageFile) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    const response = await fetch(`${BASE}/scan`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
      // NO Content-Type header — browser sets multipart/form-data with boundary automatically
    });

    if (response.status === 401) {
      store.dispatch(setUnauthenticated());
      throw new Error('Unauthenticated');
    }

    const json = await response.json();
    if (!json.success) {
      const err = new Error(json.error || 'Failed to scan receipt');
      err.code = json.code;
      throw err;
    }
    return json.data;
  },
};
