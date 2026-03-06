import { createSlice } from '@reduxjs/toolkit';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    isAuthenticated: null, // null = checking, true/false = resolved
    user: null,
  },
  reducers: {
    setAuthenticated(state, action) {
      state.isAuthenticated = true;
      state.user = action.payload;
    },
    setUnauthenticated(state) {
      state.isAuthenticated = false;
      state.user = null;
    },
  },
});

export const { setAuthenticated, setUnauthenticated } = authSlice.actions;
export default authSlice.reducer;
