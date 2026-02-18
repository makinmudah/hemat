import { configureStore } from '@reduxjs/toolkit';
import transactionsReducer from './slices/transactionsSlice';
import walletsReducer from './slices/walletsSlice';
import categoriesReducer from './slices/categoriesSlice';
import themeReducer from './slices/themeSlice';
import profileReducer from './slices/profileSlice';
import notificationsReducer from './slices/notificationsSlice';

export const store = configureStore({
  reducer: {
    transactions: transactionsReducer,
    wallets: walletsReducer,
    categories: categoriesReducer,
    theme: themeReducer,
    profile: profileReducer,
    notifications: notificationsReducer,
  },
});

export default store;
