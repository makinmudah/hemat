import Dexie from 'dexie';

export const db = new Dexie('hematDB');

db.version(3).stores({
  transactions: '++id, amount, categoryId, walletId, date, rating, createdAt',
  wallets: '++id, name, balance, createdAt',
  categories: '++id, name, budget, type, createdAt',
  userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs',
  notifications: '++id, type, message, read, createdAt',
});

export default db;
