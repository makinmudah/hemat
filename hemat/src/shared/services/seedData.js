// Balances are derived from initialBalance + sum of all seeded transaction amounts
// Cash  net: -1,425,000  → initialBalance 1,630,000 → balance   205,000
// BCA   net: +33,910,000 → initialBalance   500,000 → balance 34,410,000
// GoPay net:   -608,000  → initialBalance   655,000 → balance    47,000
const sampleWallets = [
  { id: 1, name: 'Cash',     balance: 205000,   initialBalance: 1630000, createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 2, name: 'Bank BCA', balance: 34410000, initialBalance: 500000,  createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 3, name: 'GoPay',    balance: 47000,    initialBalance: 655000,  createdAt: '2025-12-01T00:00:00.000Z' },
];

const sampleCategories = [
  { id: 1, name: 'Food & Drinks',  budget: 600000,  type: 'expense', createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 2, name: 'Transportation', budget: 200000,  type: 'expense', createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 3, name: 'Shopping',       budget: 400000,  type: 'expense', createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 4, name: 'Entertainment',  budget: 200000,  type: 'expense', createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 5, name: 'Utilities',      budget: 350000,  type: 'expense', createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 6, name: 'Health',         budget: 150000,  type: 'expense', createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 7, name: 'Salary',         budget: 0,       type: 'income',  createdAt: '2025-12-01T00:00:00.000Z' },
  { id: 8, name: 'Freelance',      budget: 0,       type: 'income',  createdAt: '2025-12-01T00:00:00.000Z' },
];

// ── Transactions ──────────────────────────────────────────────────────────────
// Grouped-date coverage (for testing date-group headers):
//   Dec 18 — T9 + T43 (2 transactions same date)
//   Jan 5  — T16 + T42 (2 transactions same date)
//   Feb 8  — T29 + T39 + T40 (3 transactions same date)
//   Feb 15 — T33 + T41 (2 transactions same date)
//   Mar 3  — T45 + T46 (2 transactions same date)
//   Mar 5  — T47 + T48 (2 transactions same date)
//
// December 2025 (T1–T13, T43)
// January 2026  (T14–T25, T42)
// February 2026 (T26–T38, T39–T41)
// March 2026    (T44–T48)  ← current month
// ─────────────────────────────────────────────────────────────────────────────

const sampleTransactions = [
  // ── December 2025 ───────────────────────────────────────────────────────────
  { id: 1,  amount: 8000000,  categoryId: 7, walletId: 2, date: '2025-12-01', notes: 'Monthly salary',              rating: 5, createdAt: '2025-12-01T08:00:00.000Z' },
  { id: 2,  amount: -35000,   categoryId: 1, walletId: 1, date: '2025-12-02', notes: 'Kopi pagi di warung',          rating: 4, createdAt: '2025-12-02T07:30:00.000Z' },
  { id: 3,  amount: -185000,  categoryId: 1, walletId: 1, date: '2025-12-03', notes: 'Belanja bulanan Indomaret',    rating: 4, createdAt: '2025-12-03T10:00:00.000Z' },
  { id: 4,  amount: -18000,   categoryId: 2, walletId: 3, date: '2025-12-05', notes: 'Gojek ke kantor',              rating: 3, createdAt: '2025-12-05T08:15:00.000Z' },
  { id: 5,  amount: -55000,   categoryId: 1, walletId: 1, date: '2025-12-07', notes: 'Makan siang warung padang',    rating: 4, createdAt: '2025-12-07T12:30:00.000Z' },
  { id: 6,  amount: -350000,  categoryId: 3, walletId: 2, date: '2025-12-10', notes: 'Beli baju di H&M',             rating: 3, createdAt: '2025-12-10T14:00:00.000Z' },
  { id: 7,  amount: -75000,   categoryId: 4, walletId: 3, date: '2025-12-12', notes: 'Netflix subscription',         rating: 5, createdAt: '2025-12-12T19:00:00.000Z' },
  { id: 8,  amount: -300000,  categoryId: 5, walletId: 2, date: '2025-12-15', notes: 'Tagihan internet IndiHome',    rating: 3, createdAt: '2025-12-15T09:00:00.000Z' },
  // Dec 18 — two transactions on same date (grouping test)
  { id: 9,  amount: -120000,  categoryId: 1, walletId: 1, date: '2025-12-18', notes: 'Makan malam di restoran',      rating: 5, createdAt: '2025-12-18T19:30:00.000Z' },
  { id: 43, amount: -45000,   categoryId: 2, walletId: 3, date: '2025-12-18', notes: 'Grab ke rumah',                rating: 4, createdAt: '2025-12-18T22:00:00.000Z' },
  { id: 10, amount: -35000,   categoryId: 2, walletId: 3, date: '2025-12-20', notes: 'Grab Car pulang kerja',         rating: 4, createdAt: '2025-12-20T18:00:00.000Z' },
  { id: 11, amount: -75000,   categoryId: 4, walletId: 3, date: '2025-12-22', notes: 'Nonton bioskop',               rating: 4, createdAt: '2025-12-22T20:00:00.000Z' },
  { id: 12, amount: -180000,  categoryId: 3, walletId: 2, date: '2025-12-24', notes: 'Kado natal teman',             rating: 4, createdAt: '2025-12-24T13:00:00.000Z' },
  { id: 13, amount: 1500000,  categoryId: 8, walletId: 2, date: '2025-12-31', notes: 'Bonus akhir tahun',            rating: 5, createdAt: '2025-12-31T16:00:00.000Z' },

  // ── January 2026 ────────────────────────────────────────────────────────────
  { id: 14, amount: 8000000,  categoryId: 7, walletId: 2, date: '2026-01-01', notes: 'Monthly salary',              rating: 5, createdAt: '2026-01-01T08:00:00.000Z' },
  { id: 15, amount: -45000,   categoryId: 1, walletId: 1, date: '2026-01-04', notes: 'Sarapan nasi uduk',            rating: 4, createdAt: '2026-01-04T07:00:00.000Z' },
  // Jan 5 — two transactions on same date (grouping test)
  { id: 16, amount: -215000,  categoryId: 1, walletId: 1, date: '2026-01-05', notes: 'Belanja mingguan supermarket', rating: 4, createdAt: '2026-01-05T10:30:00.000Z' },
  { id: 42, amount: -30000,   categoryId: 1, walletId: 1, date: '2026-01-05', notes: 'Kopi sore di kafe',            rating: 3, createdAt: '2026-01-05T16:00:00.000Z' },
  { id: 17, amount: -22000,   categoryId: 2, walletId: 3, date: '2026-01-08', notes: 'Ojek online ke stasiun',        rating: 3, createdAt: '2026-01-08T07:45:00.000Z' },
  { id: 18, amount: -65000,   categoryId: 1, walletId: 1, date: '2026-01-10', notes: 'Makan siang food court',        rating: 4, createdAt: '2026-01-10T12:00:00.000Z' },
  { id: 19, amount: -195000,  categoryId: 3, walletId: 2, date: '2026-01-15', notes: 'Beli barang Shopee',            rating: 3, createdAt: '2026-01-15T11:00:00.000Z' },
  { id: 20, amount: -75000,   categoryId: 4, walletId: 3, date: '2026-01-17', notes: 'Netflix subscription',         rating: 5, createdAt: '2026-01-17T19:00:00.000Z' },
  { id: 21, amount: -85000,   categoryId: 6, walletId: 1, date: '2026-01-20', notes: 'Beli obat di apotek',           rating: 3, createdAt: '2026-01-20T15:00:00.000Z' },
  { id: 22, amount: -28000,   categoryId: 2, walletId: 3, date: '2026-01-22', notes: 'Gojek ke mall',                 rating: 4, createdAt: '2026-01-22T13:30:00.000Z' },
  { id: 23, amount: -135000,  categoryId: 1, walletId: 2, date: '2026-01-23', notes: 'Dinner dengan keluarga',        rating: 5, createdAt: '2026-01-23T19:00:00.000Z' },
  { id: 24, amount: -50000,   categoryId: 2, walletId: 1, date: '2026-01-25', notes: 'Isi bensin motor',              rating: 3, createdAt: '2026-01-25T08:00:00.000Z' },
  { id: 25, amount: 1500000,  categoryId: 8, walletId: 2, date: '2026-01-28', notes: 'Pembayaran proyek freelance',  rating: 5, createdAt: '2026-01-28T14:00:00.000Z' },

  // ── February 2026 ───────────────────────────────────────────────────────────
  { id: 26, amount: 8000000,  categoryId: 7, walletId: 2, date: '2026-02-01', notes: 'Monthly salary',              rating: 5, createdAt: '2026-02-01T08:00:00.000Z' },
  { id: 27, amount: -35000,   categoryId: 1, walletId: 1, date: '2026-02-03', notes: 'Makan siang warteg',           rating: 4, createdAt: '2026-02-03T12:30:00.000Z' },
  { id: 28, amount: -15000,   categoryId: 2, walletId: 3, date: '2026-02-05', notes: 'Gojek ke kantor',              rating: 3, createdAt: '2026-02-05T08:00:00.000Z' },
  // Feb 8 — three transactions on same date (grouping test)
  { id: 29, amount: -195000,  categoryId: 1, walletId: 1, date: '2026-02-08', notes: 'Belanja bulanan Alfamart',     rating: 4, createdAt: '2026-02-08T10:00:00.000Z' },
  { id: 39, amount: -20000,   categoryId: 2, walletId: 3, date: '2026-02-08', notes: 'Gojek pagi ke kantor',         rating: 3, createdAt: '2026-02-08T08:00:00.000Z' },
  { id: 40, amount: -25000,   categoryId: 1, walletId: 1, date: '2026-02-08', notes: 'Kopi dan gorengan',            rating: 4, createdAt: '2026-02-08T09:30:00.000Z' },
  { id: 30, amount: -250000,  categoryId: 3, walletId: 2, date: '2026-02-10', notes: 'Beli headphones baru',         rating: 5, createdAt: '2026-02-10T14:00:00.000Z' },
  { id: 31, amount: -75000,   categoryId: 4, walletId: 3, date: '2026-02-12', notes: 'Netflix subscription',         rating: 5, createdAt: '2026-02-12T19:00:00.000Z' },
  { id: 32, amount: -65000,   categoryId: 1, walletId: 3, date: '2026-02-14', notes: 'Kafe Starbucks',               rating: 4, createdAt: '2026-02-14T16:00:00.000Z' },
  // Feb 15 — two transactions on same date (grouping test)
  { id: 33, amount: -180000,  categoryId: 1, walletId: 2, date: '2026-02-15', notes: 'Dinner bareng teman-teman',    rating: 5, createdAt: '2026-02-15T19:30:00.000Z' },
  { id: 41, amount: -18000,   categoryId: 2, walletId: 3, date: '2026-02-15', notes: 'Ojek pulang',                  rating: 4, createdAt: '2026-02-15T21:00:00.000Z' },
  { id: 34, amount: -22000,   categoryId: 2, walletId: 3, date: '2026-02-17', notes: 'Gojek pulang',                 rating: 4, createdAt: '2026-02-17T21:00:00.000Z' },
  { id: 35, amount: -120000,  categoryId: 3, walletId: 2, date: '2026-02-18', notes: 'Beli kemeja baru',             rating: 3, createdAt: '2026-02-18T13:00:00.000Z' },
  { id: 36, amount: -45000,   categoryId: 1, walletId: 1, date: '2026-02-20', notes: 'Kopi dan snack sore',          rating: 4, createdAt: '2026-02-20T16:30:00.000Z' },
  { id: 37, amount: 800000,   categoryId: 8, walletId: 2, date: '2026-02-25', notes: 'Freelance design logo',        rating: 5, createdAt: '2026-02-25T10:00:00.000Z' },
  { id: 38, amount: -300000,  categoryId: 5, walletId: 2, date: '2026-02-28', notes: 'Tagihan internet IndiHome',    rating: 3, createdAt: '2026-02-28T09:00:00.000Z' },

  // ── March 2026 (current month) ───────────────────────────────────────────────
  { id: 44, amount: 8000000,  categoryId: 7, walletId: 2, date: '2026-03-01', notes: 'Monthly salary',              rating: 5, createdAt: '2026-03-01T08:00:00.000Z' },
  // Mar 3 — two transactions on same date (grouping test)
  { id: 45, amount: -30000,   categoryId: 1, walletId: 1, date: '2026-03-03', notes: 'Kopi pagi di warung',          rating: 4, createdAt: '2026-03-03T07:30:00.000Z' },
  { id: 46, amount: -20000,   categoryId: 2, walletId: 3, date: '2026-03-03', notes: 'Gojek ke kantor',              rating: 3, createdAt: '2026-03-03T08:15:00.000Z' },
  // Mar 5 — two transactions on same date (grouping test)
  { id: 47, amount: -185000,  categoryId: 1, walletId: 1, date: '2026-03-05', notes: 'Belanja Alfamart',             rating: 4, createdAt: '2026-03-05T10:00:00.000Z' },
  { id: 48, amount: -25000,   categoryId: 1, walletId: 1, date: '2026-03-05', notes: 'Kopi dan gorengan sore',       rating: 3, createdAt: '2026-03-05T16:30:00.000Z' },
];

// ── Receipt Items ─────────────────────────────────────────────────────────────
// Itemized receipts for grocery & restaurant transactions.
// transactionId matches the id fields above.
// ─────────────────────────────────────────────────────────────────────────────

const sampleReceiptItems = [
  // T3 — Belanja Indomaret Dec 3 (total: 185000)
  { transactionId: 3,  name: 'Beras 5kg',         qty: 1, unitPrice: 65000 },
  { transactionId: 3,  name: 'Minyak Goreng 2L',  qty: 2, unitPrice: 25000 },
  { transactionId: 3,  name: 'Telur 1kg',          qty: 1, unitPrice: 38000 },
  { transactionId: 3,  name: 'Sabun Mandi',        qty: 2, unitPrice: 16000 },

  // T9 — Makan malam restoran Dec 18 (total: 120000)
  { transactionId: 9,  name: 'Nasi Goreng',        qty: 2, unitPrice: 30000 },
  { transactionId: 9,  name: 'Ayam Goreng',        qty: 1, unitPrice: 45000 },
  { transactionId: 9,  name: 'Es Teh Manis',       qty: 2, unitPrice: 7500  },

  // T16 — Belanja supermarket Jan 5 (total: 215000)
  { transactionId: 16, name: 'Telur 1kg',          qty: 1, unitPrice: 32000 },
  { transactionId: 16, name: 'Beras 5kg',          qty: 1, unitPrice: 75000 },
  { transactionId: 16, name: 'Minyak Goreng 2L',   qty: 1, unitPrice: 35000 },
  { transactionId: 16, name: 'Gula Pasir 1kg',     qty: 1, unitPrice: 18000 },
  { transactionId: 16, name: 'Kopi Bubuk',         qty: 1, unitPrice: 25000 },
  { transactionId: 16, name: 'Sabun Cuci Piring',  qty: 1, unitPrice: 30000 },

  // T18 — Food court Jan 10 (total: 65000)
  { transactionId: 18, name: 'Mie Ayam',           qty: 1, unitPrice: 25000 },
  { transactionId: 18, name: 'Bakso Komplit',       qty: 1, unitPrice: 30000 },
  { transactionId: 18, name: 'Es Jeruk',            qty: 1, unitPrice: 10000 },

  // T23 — Dinner keluarga Jan 23 (total: 135000)
  { transactionId: 23, name: 'Ayam Bakar',         qty: 1, unitPrice: 65000 },
  { transactionId: 23, name: 'Nasi + Lalapan',     qty: 1, unitPrice: 35000 },
  { transactionId: 23, name: 'Es Kelapa Muda',     qty: 2, unitPrice: 17500 },

  // T29 — Belanja Alfamart Feb 8 (total: 195000)
  { transactionId: 29, name: 'Beras 5kg',          qty: 1, unitPrice: 75000 },
  { transactionId: 29, name: 'Telur 1kg',          qty: 1, unitPrice: 32000 },
  { transactionId: 29, name: 'Minyak Goreng 1L',   qty: 1, unitPrice: 22000 },
  { transactionId: 29, name: 'Sayuran Mix',        qty: 1, unitPrice: 25000 },
  { transactionId: 29, name: 'Buah Apel 1kg',      qty: 1, unitPrice: 41000 },

  // T33 — Dinner teman-teman Feb 15 (total: 180000)
  { transactionId: 33, name: 'Pizza Medium',       qty: 1, unitPrice: 75000 },
  { transactionId: 33, name: 'Pasta Carbonara',    qty: 1, unitPrice: 65000 },
  { transactionId: 33, name: 'Soda',               qty: 2, unitPrice: 20000 },

  // T47 — Belanja Alfamart Mar 5 (total: 185000)
  { transactionId: 47, name: 'Beras 5kg',          qty: 1, unitPrice: 75000 },
  { transactionId: 47, name: 'Telur 1kg',          qty: 1, unitPrice: 32000 },
  { transactionId: 47, name: 'Minyak Goreng 1L',   qty: 1, unitPrice: 22000 },
  { transactionId: 47, name: 'Sabun Mandi',        qty: 2, unitPrice: 16000 },
  { transactionId: 47, name: 'Kopi Bubuk',         qty: 1, unitPrice: 24000 },
];

export async function seedDatabase(db) {
  const walletCount = await db.wallets.count();
  if (walletCount === 0) {
    await db.wallets.bulkPut(sampleWallets);
    await db.categories.bulkPut(sampleCategories);
    await db.transactions.bulkPut(sampleTransactions);
    await db.receiptItems.bulkPut(sampleReceiptItems);
    console.log('Database seeded with sample data');
  }
}

export { sampleWallets, sampleCategories, sampleTransactions, sampleReceiptItems };
