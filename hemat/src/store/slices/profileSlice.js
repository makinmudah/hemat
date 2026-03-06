import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  id: 1,
  displayName: 'User',
  avatar: '👤',
  currencyPref: 'IDR',
  notificationPrefs: {
    streakReminders: true,
  },
  geminiKeyConfigured: false,
  geminiKeyUpdatedAt: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfile: (state, action) => {
      return { ...state, ...action.payload };
    },
    updateProfile: (state, action) => {
      return { ...state, ...action.payload };
    },
  },
});

export const { setProfile, updateProfile } = profileSlice.actions;
export default profileSlice.reducer;
