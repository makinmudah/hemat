const sampleWallets = [
  { id: 1, name: 'Cash', balance: 500000, createdAt: new Date().toISOString() },
  { id: 2, name: 'Bank BCA', balance: 2500000, createdAt: new Date().toISOString() },
  { id: 3, name: 'E-Wallet', balance: 150000, createdAt: new Date().toISOString() },
];

const sampleCategories = [
  { id: 1, name: 'Food & Drinks', budget: 500000, type: 'expense', createdAt: new Date().toISOString() },
  { id: 2, name: 'Transportation', budget: 200000, type: 'expense', createdAt: new Date().toISOString() },
  { id: 3, name: 'Shopping', budget: 300000, type: 'expense', createdAt: new Date().toISOString() },
  { id: 4, name: 'Entertainment', budget: 150000, type: 'expense', createdAt: new Date().toISOString() },
  { id: 5, name: 'Salary', budget: 0, type: 'income', createdAt: new Date().toISOString() },
];

const sampleTransactions = [
  { id: 1, amount: -35000, categoryId: 1, walletId: 1, date: '2026-02-18', notes: 'Lunch at warteg', rating: 4, createdAt: new Date().toISOString() },
  { id: 2, amount: -15000, categoryId: 2, walletId: 1, date: '2026-02-17', notes: 'Gojek to office', rating: 3, createdAt: new Date().toISOString() },
  { id: 3, amount: -250000, categoryId: 3, walletId: 2, date: '2026-02-16', notes: 'New headphones', rating: 5, createdAt: new Date().toISOString() },
  { id: 4, amount: -75000, categoryId: 4, walletId: 3, date: '2026-02-15', notes: 'Netflix subscription', rating: 4, createdAt: new Date().toISOString() },
  { id: 5, amount: 5000000, categoryId: 5, walletId: 2, date: '2026-02-01', notes: 'Monthly salary', rating: 5, createdAt: new Date().toISOString() },
  { id: 6, amount: -45000, categoryId: 1, walletId: 1, date: '2026-02-14', notes: 'Dinner with friends', rating: 4, createdAt: new Date().toISOString() },
  { id: 7, amount: -120000, categoryId: 3, walletId: 2, date: '2026-02-12', notes: 'Clothes shopping', rating: 3, createdAt: new Date().toISOString() },
];

export async function seedDatabase(db) {
  const walletCount = await db.wallets.count();
  if (walletCount === 0) {
    await db.wallets.bulkAdd(sampleWallets);
    await db.categories.bulkAdd(sampleCategories);
    await db.transactions.bulkAdd(sampleTransactions);
    console.log('Database seeded with sample data');
  }
}

export { sampleWallets, sampleCategories, sampleTransactions };
