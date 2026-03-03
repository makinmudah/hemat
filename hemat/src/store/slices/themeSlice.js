import { createSlice } from '@reduxjs/toolkit';

const getSavedMode = () => {
  try {
    return localStorage.getItem('hemat-theme-mode') || 'light';
  } catch {
    return 'light';
  }
};

const initialState = {
  mode: getSavedMode(),
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem('hemat-theme-mode', state.mode);
      } catch {
        // localStorage unavailable (private browsing, restricted env) — in-memory only
      }
    },
  },
});

export const { toggleTheme } = themeSlice.actions;
export default themeSlice.reducer;
