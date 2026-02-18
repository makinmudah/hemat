import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
  loading: false,
  error: null,
  selectedId: null,
};

const walletsSlice = createSlice({
  name: 'wallets',
  initialState,
  reducers: {
    setWallets: (state, action) => {
      state.items = action.payload;
    },
    addWallet: (state, action) => {
      state.items.push(action.payload);
    },
    updateWallet: (state, action) => {
      const index = state.items.findIndex(w => w.id === action.payload.id);
      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
    deleteWallet: (state, action) => {
      state.items = state.items.filter(w => w.id !== action.payload);
    },
    setSelectedWallet: (state, action) => {
      state.selectedId = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const {
  setWallets,
  addWallet,
  updateWallet,
  deleteWallet,
  setSelectedWallet,
  setLoading,
  setError,
} = walletsSlice.actions;

export default walletsSlice.reducer;
