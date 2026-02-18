import Dexie from 'dexie';

export const db = new Dexie('hematDB');

db.version(1).stores({
  transactions: '++id, amount, categoryId, walletId, date, rating, createdAt',
  wallets: '++id, name, balance, createdAt',
  categories: '++id, name, budget, type, createdAt',
});

export default db;
