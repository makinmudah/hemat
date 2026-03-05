import Dexie from 'dexie';

export const db = new Dexie('hematDB');

db.version(5).stores({
  transactions: '++id, amount, categoryId, walletId, date, rating, createdAt',
  wallets: '++id, name, balance, initialBalance, createdAt',
  categories: '++id, name, budget, type, createdAt',
  userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs',
  notifications: '++id, type, key, message, read, createdAt',
});

db.version(6).stores({
  transactions: '++id, amount, categoryId, walletId, date, rating, createdAt',
  wallets: '++id, name, balance, initialBalance, createdAt',
  categories: '++id, name, budget, type, createdAt',
  userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs',
  notifications: '++id, type, key, message, read, createdAt',
  receiptItems: '++id, transactionId',
});

export default db;
