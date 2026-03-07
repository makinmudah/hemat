import { apiRequest } from './apiClient';

const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/receipts`;

export const receiptApi = {
  scan: async (imageFile) => {
    const formData = new FormData();
    formData.append('image', imageFile);

    // apiRequest handles Bearer token injection and 401 dispatch automatically.
    // FormData body triggers the isFormData path — Content-Type is not set,
    // letting the browser set multipart/form-data with the correct boundary.
    return apiRequest(`${BASE}/scan`, {
      method: 'POST',
      body: formData,
    });
  },
};
