import { configureStore } from '@reduxjs/toolkit';
import transactionsReducer from './slices/transactionsSlice';
import walletsReducer from './slices/walletsSlice';
import categoriesReducer from './slices/categoriesSlice';
import themeReducer from './slices/themeSlice';

export const store = configureStore({
  reducer: {
    transactions: transactionsReducer,
    wallets: walletsReducer,
    categories: categoriesReducer,
    theme: themeReducer,
  },
});

export default store;
