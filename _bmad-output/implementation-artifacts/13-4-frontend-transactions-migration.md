# Story 13.4: Frontend Transactions Migration (IndexedDB → REST)

Status: ready-for-dev

## Story

As a developer,
I want the frontend Transactions slice to use REST API,
so that transaction data is server-persisted and all transaction components use API calls.

**Epic:** 13 — Transactions API & Frontend Migration
**Story ID:** 13-4-frontend-transactions-migration
**Depends on:** Story 13.3 (Transactions REST API complete), Story 12.3 (`MIGRATED_SLICES = ['wallets', 'categories']` in `useLoadData.js`, `walletApi.js` + `categoryApi.js` exist)

---

## Acceptance Criteria

1. **`'transactions'` added to `MIGRATED_SLICES`**: In `useLoadData.js`, transactions are NOT hydrated from Dexie when `'transactions'` is in `MIGRATED_SLICES`. They are fetched from `GET /api/v1/transactions` instead. API response is already nested with `items: []` — no manual receipt-item merge required.

2. **`transactionApi.js` service created**: `src/shared/services/transactionApi.js` exports `getAll`, `create`, `update`, `updateRating`, `updateItems`, `delete` functions calling the REST API with `credentials: 'include'`.

3. **`AddTransaction.jsx` uses API**: `onFinish` calls `transactionApi.create()`. No `db.*` calls remain. Redux `addTransaction` dispatched from API response. Wallet Redux state updated optimistically.

4. **`TransactionDetail.jsx` uses API**: All four handlers migrated — `handleSaveDetails` → `transactionApi.update()`, `handleSaveItems` → `transactionApi.updateItems()`, `handleRatingSave` → `transactionApi.updateRating()`, `handleDelete` → `transactionApi.delete()`. No `db.*` calls remain. Wallet Redux state updated optimistically after each call.

5. **`WalletTransfer.jsx` uses API**: Both `db.transactions.add()` calls replaced with `transactionApi.create()`. Wallet balance updates delegated to the API — no separate `walletApi.update()` call for balance. Redux `addTransaction` and `updateWallet` dispatched from results.

6. **`ReceiptCapture.jsx` uses API**: `handleSave` calls `transactionApi.create()` instead of `db.transactions.add()`. No `db.*` calls remain.

7. **No `db.*` in transaction components**: After this story, no `import { db }` exists in: `AddTransaction.jsx`, `TransactionDetail.jsx`, `WalletTransfer.jsx`, `ReceiptCapture.jsx`.

8. **401 redirect**: When any `transactionApi.*` call receives HTTP 401, the frontend redirects to `/api/v1/auth/google`.

---

## Pre-Implementation Context

This story is implemented after Stories 11.3 and 12.3. By implementation time, the codebase state is:

- `MIGRATED_SLICES = ['wallets', 'categories']` in `useLoadData.js`
- `walletApi.js` exists at `src/shared/services/walletApi.js`
- `categoryApi.js` exists at `src/shared/services/categoryApi.js`
- `useLoadData.js` fetches wallets from `walletApi.getAll()` and categories from `categoryApi.getAll()`
- **Transactions still load from Dexie** in `useLoadData.js`
- `AddTransaction.jsx`: still has `db.transactions.add()` and `db.receiptItems.bulkAdd()` and `db.wallets.update()` — all three need to be replaced/removed
- `TransactionDetail.jsx`: still has 7 `db.*` calls — all need to be replaced/removed
- `WalletTransfer.jsx`: `db.wallets.update()` calls were replaced with `walletApi.update()` in Story 11.3; `db.transactions.add()` remains — needs replacing
- `ReceiptCapture.jsx`: still has `db.transactions.add()` — needs replacing

---

## Tasks / Subtasks

### Task 1 — Create `transactionApi.js` service

- [ ] 1.1 — Create `hemat/hemat/src/shared/services/transactionApi.js`:
  ```js
  const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/transactions`;

  /**
   * Internal fetch helper — same pattern as walletApi and categoryApi.
   * - credentials: 'include' for JWT cookie
   * - 401 → redirect to Google OAuth
   * - success: false → throw Error
   */
  async function request(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (response.status === 401) {
      window.location.href = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/auth/google`;
      return null;
    }

    const json = await response.json();
    if (!json.success) {
      throw new Error(json.error || 'API error');
    }
    return json.data;
  }

  export const transactionApi = {
    /**
     * Returns [{ id, walletId, categoryId, amount, date, notes, rating, createdAt, updatedAt,
     *           items: [{ id, name, qty, unitPrice }] }]
     * Ordered by date DESC, createdAt DESC.
     */
    getAll: () => request(BASE),

    /**
     * POST /api/v1/transactions
     * data: { walletId, categoryId, amount, date, notes?, items?: [{ name, qty, unitPrice }] }
     * Returns full transaction with nested items (HTTP 201).
     * Also updates wallet balance server-side — do NOT separately call walletApi.update().
     */
    create: (data) =>
      request(BASE, {
        method: 'POST',
        body: JSON.stringify(data),
      }),

    /**
     * PUT /api/v1/transactions/:id
     * data: partial { walletId?, categoryId?, amount?, date?, notes? }
     * Returns updated transaction with nested items.
     * Also corrects wallet balance(s) server-side.
     */
    update: (id, data) =>
      request(`${BASE}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    /**
     * PATCH /api/v1/transactions/:id/rating
     * Returns updated transaction. No wallet balance change.
     */
    updateRating: (id, rating) =>
      request(`${BASE}/${id}/rating`, {
        method: 'PATCH',
        body: JSON.stringify({ rating }),
      }),

    /**
     * PUT /api/v1/transactions/:id/items
     * items: [{ name, qty, unitPrice }] — replaces ALL existing items
     * Returns updated transaction with recalculated amount and new items.
     * Also adjusts wallet balance server-side for the amount difference.
     */
    updateItems: (id, items) =>
      request(`${BASE}/${id}/items`, {
        method: 'PUT',
        body: JSON.stringify({ items }),
      }),

    /**
     * DELETE /api/v1/transactions/:id
     * Returns null on success.
     * Also reverses wallet balance and cascades-deletes receipt items server-side.
     */
    delete: (id) =>
      request(`${BASE}/${id}`, { method: 'DELETE' }),
  };
  ```

  > **Response shape**: `transactionApi.getAll()` and `transactionApi.create()` return transactions with `items` already nested — no manual receipt-item merging needed. `amount`, `qty`, `unitPrice` are returned as JS numbers (the service already calls `parseFloat()` in `toDTO()`).

  > **Wallet balance is handled server-side**: Every API call that modifies a transaction also updates the wallet balance atomically in the DB. The frontend only needs to optimistically dispatch `updateWallet` to Redux — do NOT make a separate `walletApi.update()` call for the balance.

### Task 2 — Update `useLoadData.js`

- [ ] 2.1 — **MODIFY** `hemat/hemat/src/shared/hooks/useLoadData.js`.

  Add import (at top, alongside existing `walletApi` and `categoryApi` imports):
  ```js
  import { transactionApi } from '../services/transactionApi';
  ```

  Update `MIGRATED_SLICES` (was `['wallets', 'categories']` after Story 12.3):
  ```js
  const MIGRATED_SLICES = ['wallets', 'categories', 'transactions'];
  ```

  Replace the Dexie transaction loading block. **Before** (current state after Story 12.3):
  ```js
  // Transactions — still from Dexie (until Story 13.4)
  const transactions = await db.transactions.toArray();
  const allReceiptItems = await db.receiptItems.toArray();
  const itemsByTxId = allReceiptItems.reduce((acc, item) => {
    if (!acc[item.transactionId]) acc[item.transactionId] = [];
    acc[item.transactionId].push(item);
    return acc;
  }, {});
  const transactionsWithItems = transactions.map(tx => ({ ...tx, items: itemsByTxId[tx.id] || [] }));
  dispatch(setTransactions(transactionsWithItems));
  ```

  **After** (add MIGRATED_SLICES guard matching the wallets/categories pattern):
  ```js
  // Transactions
  if (MIGRATED_SLICES.includes('transactions')) {
    const transactions = await transactionApi.getAll();
    if (transactions) dispatch(setTransactions(transactions));
  } else {
    const transactions = await db.transactions.toArray();
    const allReceiptItems = await db.receiptItems.toArray();
    const itemsByTxId = allReceiptItems.reduce((acc, item) => {
      if (!acc[item.transactionId]) acc[item.transactionId] = [];
      acc[item.transactionId].push(item);
      return acc;
    }, {});
    const transactionsWithItems = transactions.map(tx => ({ ...tx, items: itemsByTxId[tx.id] || [] }));
    dispatch(setTransactions(transactionsWithItems));
  }
  ```

  > **API response is already nested**: `transactionApi.getAll()` returns `[{ ..., items: [{ id, name, qty, unitPrice }] }]`. No manual receipt-item merge is needed — the 5-line Dexie reduce-and-map is replaced by a single API call.

  > **`if (transactions)` guard**: `transactionApi.getAll()` returns `null` on 401 (the redirect is in progress). Guard prevents `dispatch(setTransactions(null))` which would replace the Redux array with null.

### Task 3 — Modify `AddTransaction.jsx`

- [ ] 3.1 — **MODIFY** `hemat/hemat/src/features/transactions/components/AddTransaction.jsx`.

  Add import:
  ```js
  import { transactionApi } from '@/shared/services/transactionApi';
  ```

  Remove import:
  ```js
  import { db } from '@/shared/services/db';
  ```

  Replace the entire `onFinish` function:

  **Before:**
  ```js
  const onFinish = async (values) => {
    const rawAmount = itemsTotal != null ? itemsTotal : parseFloat(values.amount);
    const amount = transactionType === 'expense'
      ? -Math.abs(rawAmount)
      : Math.abs(rawAmount);

    const newTransaction = {
      categoryId: values.categoryId,
      walletId: values.walletId,
      date: values.date,
      notes: values.notes,
      amount,
      createdAt: new Date().toISOString(),
    };

    const id = await db.transactions.add(newTransaction);

    let savedItems = [];
    if (values.items && values.items.length > 0) {
      const itemsToAdd = values.items.map(item => ({
        transactionId: id,
        name: item.name,
        qty: parseFloat(item.qty) || 1,
        unitPrice: parseFloat(item.unitPrice) || 0,
      }));
      const ids = await db.receiptItems.bulkAdd(itemsToAdd, { allKeys: true });
      savedItems = itemsToAdd.map((item, i) => ({ ...item, id: ids[i] }));
    }

    dispatch(addTransaction({ ...newTransaction, id, items: savedItems }));

    // Update wallet balance
    const wallet = allWallets.find(w => w.id === values.walletId);
    if (wallet) {
      const newBalance = wallet.balance + amount;
      await db.wallets.update(values.walletId, { balance: newBalance });
      dispatch(updateWallet({ ...wallet, balance: newBalance }));
    }

    message.success('Transaction added successfully');
    history.push('/transactions');
  };
  ```

  **After:**
  ```js
  const onFinish = async (values) => {
    const rawAmount = itemsTotal != null ? itemsTotal : parseFloat(values.amount);
    const amount = transactionType === 'expense'
      ? -Math.abs(rawAmount)
      : Math.abs(rawAmount);

    const created = await transactionApi.create({
      walletId: values.walletId,
      categoryId: values.categoryId,
      amount,
      date: values.date,
      notes: values.notes || null,
      items: (values.items || []).map(item => ({
        name: item.name,
        qty: parseFloat(item.qty) || 1,
        unitPrice: parseFloat(item.unitPrice) || 0,
      })),
    });

    if (!created) return; // 401 redirect occurred

    dispatch(addTransaction(created));

    // Optimistically update wallet Redux state (server already updated DB balance)
    const wallet = allWallets.find(w => w.id === values.walletId);
    if (wallet) {
      dispatch(updateWallet({ ...wallet, balance: wallet.balance + amount }));
    }

    message.success('Transaction added successfully');
    history.push('/transactions');
  };
  ```

  > **`created` from API includes `id` and `items`**: No need to build `{ ...newTransaction, id, items: savedItems }` manually. `dispatch(addTransaction(created))` dispatches the full API response object.

  > **`db.wallets.update()` removed**: Wallet balance is updated server-side by `transactionApi.create()`. The `dispatch(updateWallet(...))` remains for optimistic Redux state sync — the UI reflects the balance change immediately without waiting for the next `walletApi.getAll()` poll.

### Task 4 — Modify `TransactionDetail.jsx`

This is the most involved task — four handlers to migrate.

- [ ] 4.1 — Add import and remove `db` import:
  ```js
  // ADD:
  import { transactionApi } from '@/shared/services/transactionApi';

  // REMOVE:
  import { db } from '@/shared/services/db';

  // REMOVE from transactionsSlice import (setReceiptItems no longer needed):
  import { deleteTransaction, updateTransaction } from '@/store/slices/transactionsSlice';
  // (was: import { deleteTransaction, updateTransaction, setReceiptItems } from ...)
  ```

- [ ] 4.2 — Replace `handleSaveDetails`:

  **Before:**
  ```js
  const handleSaveDetails = async () => {
    // ... category type comparison, amount flip, walletChanged logic ...
    await db.wallets.update(oldWallet.id, { balance: oldWalletBalance });
    dispatch(updateWallet({ ...oldWallet, balance: oldWalletBalance }));
    // ... (several db.wallets.update lines)
    await db.transactions.update(transaction.id, updates);
    dispatch(updateTransaction({ ...transaction, ...updates }));
    setIsDetailsEditMode(false);
    message.success('Transaction updated');
  };
  ```

  **After:**
  ```js
  const handleSaveDetails = async () => {
    const oldCategory = categories.find(c => c.id === transaction.categoryId);
    const newCategory = categories.find(c => c.id === editedFields.categoryId);
    const oldIsIncome = oldCategory?.type === 'income';
    const newIsIncome = newCategory?.type === 'income';

    // Frontend flips the amount sign when category type changes (expense ↔ income)
    let newAmount = transaction.amount;
    if (oldIsIncome !== newIsIncome) {
      newAmount = newIsIncome ? Math.abs(transaction.amount) : -Math.abs(transaction.amount);
    }

    const walletChanged = editedFields.walletId !== transaction.walletId;

    const updated = await transactionApi.update(transaction.id, {
      categoryId: editedFields.categoryId,
      walletId: editedFields.walletId,
      date: editedFields.date,
      notes: editedFields.notes || null,
      amount: newAmount,
    });
    if (!updated) return; // 401 redirect

    dispatch(updateTransaction(updated));

    // Optimistically update wallet Redux state (server already corrected DB balance)
    if (walletChanged) {
      const oldWallet = wallets.find(w => w.id === transaction.walletId);
      if (oldWallet) {
        dispatch(updateWallet({ ...oldWallet, balance: oldWallet.balance - transaction.amount }));
      }
      const newWallet = wallets.find(w => w.id === editedFields.walletId);
      if (newWallet) {
        dispatch(updateWallet({ ...newWallet, balance: newWallet.balance + newAmount }));
      }
    } else if (newAmount !== transaction.amount) {
      const wallet = wallets.find(w => w.id === transaction.walletId);
      if (wallet) {
        dispatch(updateWallet({ ...wallet, balance: wallet.balance + (newAmount - transaction.amount) }));
      }
    }

    setIsDetailsEditMode(false);
    message.success('Transaction updated');
  };
  ```

- [ ] 4.3 — Replace `handleSaveItems`:

  **Before:**
  ```js
  const handleSaveItems = async () => {
    await db.receiptItems.where({ transactionId: transaction.id }).delete();
    let savedItems = [];
    if (editItems.length > 0) {
      // ... db.receiptItems.bulkAdd, recalculate total, db.transactions.update, db.wallets.update ...
    }
    dispatch(setReceiptItems({ transactionId: transaction.id, items: savedItems }));
    setIsItemEditMode(false);
    message.success('Items updated');
  };
  ```

  **After:**
  ```js
  const handleSaveItems = async () => {
    const items = editItems.map(item => ({
      name: item.name,
      qty: parseFloat(item.qty) || 1,
      unitPrice: parseFloat(item.unitPrice) || 0,
    }));

    const updated = await transactionApi.updateItems(transaction.id, items);
    if (!updated) return; // 401 redirect

    // Optimistically update wallet Redux state for balance diff (server already applied diff)
    const wallet = wallets.find(w => w.id === transaction.walletId);
    if (wallet) {
      const diff = updated.amount - transaction.amount;
      dispatch(updateWallet({ ...wallet, balance: wallet.balance + diff }));
    }

    dispatch(updateTransaction(updated)); // updated includes new amount + items
    setIsItemEditMode(false);
    message.success('Items updated');
  };
  ```

  > **`dispatch(updateTransaction(updated))` replaces both `setReceiptItems` and `updateTransaction`**: The API response includes the full transaction with recalculated `amount` and the new `items` array. One dispatch updates both the transaction fields and the nested items in Redux. `setReceiptItems` is no longer needed.

- [ ] 4.4 — Replace `handleRatingSave`:

  **Before:**
  ```js
  const handleRatingSave = async (value) => {
    await db.transactions.update(transaction.id, { rating: value });
    dispatch(updateTransaction({ ...transaction, rating: value }));
  };
  ```

  **After:**
  ```js
  const handleRatingSave = async (value) => {
    const updated = await transactionApi.updateRating(transaction.id, value);
    if (!updated) return; // 401 redirect
    dispatch(updateTransaction(updated));
  };
  ```

- [ ] 4.5 — Replace `handleDelete`:

  **Before:**
  ```js
  const handleDelete = () => {
    Modal.confirm({
      // ...
      onOk: async () => {
        await db.receiptItems.where({ transactionId: transaction.id }).delete();
        const wallet = wallets.find(w => w.id === transaction.walletId);
        if (wallet) {
          const newBalance = wallet.balance - transaction.amount;
          await db.wallets.update(wallet.id, { balance: newBalance });
          dispatch(updateWallet({ ...wallet, balance: newBalance }));
        }
        await db.transactions.delete(transaction.id);
        dispatch(deleteTransaction(transaction.id));
        message.success('Transaction deleted');
        history.push('/transactions');
      },
    });
  };
  ```

  **After:**
  ```js
  const handleDelete = () => {
    Modal.confirm({
      title: 'Delete Transaction',
      content: 'This action cannot be undone.',
      okText: 'Delete',
      okType: 'danger',
      cancelText: 'Cancel',
      onOk: async () => {
        await transactionApi.delete(transaction.id);

        // Optimistically update wallet Redux state (server already reversed balance)
        const wallet = wallets.find(w => w.id === transaction.walletId);
        if (wallet) {
          dispatch(updateWallet({ ...wallet, balance: wallet.balance - transaction.amount }));
        }

        dispatch(deleteTransaction(transaction.id));
        message.success('Transaction deleted');
        history.push('/transactions');
      },
    });
  };
  ```

  > **`balance - transaction.amount`**: Reversing an expense (negative amount): `balance - (-50000) = balance + 50000` — wallet balance increases back. Reversing income (positive amount): `balance - 50000` — wallet balance decreases back. The sign arithmetic is identical to the original Dexie logic.

### Task 5 — Modify `WalletTransfer.jsx`

By Story 13.4's implementation time, `WalletTransfer.jsx` has (from Story 11.3):
- `db.wallets.update()` replaced with `walletApi.update()` for balance updates
- `db.transactions.add()` still present (migrated NOW in this task)

**IMPORTANT**: After this migration, `transactionApi.create()` handles wallet balance server-side. Remove the `walletApi.update()` balance calls — they would double-update the balance.

- [ ] 5.1 — Add import and remove `db` import:
  ```js
  // ADD:
  import { transactionApi } from '@/shared/services/transactionApi';

  // REMOVE:
  import { db } from '@/shared/services/db';
  // (walletApi import stays if it's still used for other wallet operations — review)
  ```

- [ ] 5.2 — Add `categories` selector (needed to find valid category IDs for transfer transactions):
  ```js
  const categories = useSelector(state => state.categories.items);
  ```

- [ ] 5.3 — Replace `handleTransfer`:

  **Before** (state after Story 11.3 — wallet updates use walletApi, transaction creation still Dexie):
  ```js
  // db.transactions.add(expenseTx)
  // db.transactions.add(incomeTx)
  // walletApi.update(fromWallet.id, { balance: fromWallet.balance - amount })
  // walletApi.update(toWallet.id, { balance: toWallet.balance + amount })
  ```

  **After:**
  ```js
  const handleTransfer = async (values) => {
    if (values.fromWallet === values.toWallet) {
      message.error('Cannot transfer to the same wallet');
      return;
    }

    setLoading(true);

    try {
      const amount = Math.abs(values.amount);
      const fromWallet = wallets.find(w => w.id === values.fromWallet);
      const toWallet = wallets.find(w => w.id === values.toWallet);

      if (fromWallet.balance < amount) {
        message.error('Insufficient balance');
        setLoading(false);
        return;
      }

      const today = new Date().toISOString().split('T')[0];
      // Use first available expense/income categories for transfer records
      const expenseCategory = categories.find(c => c.type === 'expense');
      const incomeCategory = categories.find(c => c.type === 'income');

      // Create expense transaction (debit from source wallet)
      // transactionApi.create() also updates fromWallet balance server-side
      const expenseCreated = await transactionApi.create({
        walletId: values.fromWallet,
        categoryId: expenseCategory?.id,
        amount: -amount,
        date: today,
        notes: `Transfer to ${toWallet.name}`,
        items: [],
      });
      if (expenseCreated) dispatch(addTransaction(expenseCreated));

      // Create income transaction (credit to destination wallet)
      // transactionApi.create() also updates toWallet balance server-side
      const incomeCreated = await transactionApi.create({
        walletId: values.toWallet,
        categoryId: incomeCategory?.id,
        amount: amount,
        date: today,
        notes: `Transfer from ${fromWallet.name}`,
        items: [],
      });
      if (incomeCreated) dispatch(addTransaction(incomeCreated));

      // Optimistically update wallet Redux state (server already updated DB)
      dispatch(updateWallet({ ...fromWallet, balance: fromWallet.balance - amount }));
      dispatch(updateWallet({ ...toWallet, balance: toWallet.balance + amount }));

      message.success(`Transferred Rp ${amount.toLocaleString('id-ID')} to ${toWallet.name}`);
      setIsModalOpen(false);
      form.resetFields();
    } catch {
      message.error('Transfer failed');
    } finally {
      setLoading(false);
    }
  };
  ```

### Task 6 — Modify `ReceiptCapture.jsx`

- [ ] 6.1 — Add import and remove `db` import:
  ```js
  // ADD:
  import { transactionApi } from '@/shared/services/transactionApi';

  // REMOVE:
  import { db } from '@/shared/services/db';
  ```

- [ ] 6.2 — Replace `handleSave`:

  **Before:**
  ```js
  const handleSave = async (values) => {
    if (!extractedData) return;
    const amount = values.type === 'expense'
      ? -Math.abs(extractedData.amount)
      : Math.abs(extractedData.amount);
    const newTransaction = { amount, categoryId: values.categoryId, walletId: values.walletId,
      date: extractedData.date, notes: `${extractedData.merchant} - ${values.notes || ''}`.trim(),
      createdAt: new Date().toISOString() };
    const id = await db.transactions.add(newTransaction);
    dispatch(addTransaction({ ...newTransaction, id }));
    message.success('Transaction added from receipt');
    handleClose();
  };
  ```

  **After:**
  ```js
  const handleSave = async (values) => {
    if (!extractedData) return;

    const amount = values.type === 'expense'
      ? -Math.abs(extractedData.amount)
      : Math.abs(extractedData.amount);

    const created = await transactionApi.create({
      amount,
      categoryId: values.categoryId,
      walletId: values.walletId,
      date: extractedData.date,
      notes: `${extractedData.merchant} - ${values.notes || ''}`.trim() || null,
      items: [],
    });

    if (!created) return; // 401 redirect
    dispatch(addTransaction(created));
    message.success('Transaction added from receipt');
    handleClose();
  };
  ```

### Task 7 — Verify no remaining `db.transactions` or `db.receiptItems` calls

- [ ] 7.1 — Search for remaining db calls in transaction feature components:
  ```bash
  grep -r "db\.\(transactions\|receiptItems\)" hemat/hemat/src/features/
  ```
  Expected: **no matches** in `features/transactions/` or `features/wallets/`.

  Note: `src/shared/services/seedData.js` and `src/features/profile/components/Profile.jsx` will still have `db.transactions` references — these are deferred to Story 14.2 (Dexie cleanup).

- [ ] 7.2 — Run the dev server: `cd hemat/hemat && ./node_modules/.bin/vite`

- [ ] 7.3 — **AC1 (Initial load)**: Open app. `GET /api/v1/transactions` fires on startup. Transaction list populates from API (not Dexie). Check Network tab — `db.transactions.toArray()` no longer called.

- [ ] 7.4 — **AC3 (Add transaction)**:
  - Fill in Add Transaction form with wallet, category, amount, date
  - Optionally add receipt items
  - Submit → `POST /api/v1/transactions` fires
  - Transaction appears in Redux state immediately (`addTransaction` dispatched)
  - Wallet balance in UI updates optimistically

- [ ] 7.5 — **AC4 (Edit details in TransactionDetail)**:
  - Open a transaction → click Edit → change category/wallet/date/notes → Save Changes
  - `PUT /api/v1/transactions/:id` fires
  - Transaction in Redux updates from API response
  - Wallet balance in UI updates optimistically

- [ ] 7.6 — **AC4 (Edit items in TransactionDetail)**:
  - Open a transaction → click Edit on Items section → modify items → Save Items
  - `PUT /api/v1/transactions/:id/items` fires
  - Transaction `amount` and `items` update from API response
  - Wallet balance diff applied to Redux

- [ ] 7.7 — **AC4 (Rate in TransactionDetail)**:
  - Tap a star rating in TransactionDetail
  - `PATCH /api/v1/transactions/:id/rating` fires
  - Rating updates in UI (no wallet change)

- [ ] 7.8 — **AC4 (Delete in TransactionDetail)**:
  - Click Delete → confirm
  - `DELETE /api/v1/transactions/:id` fires
  - Transaction removed from list
  - Wallet balance reversed in Redux

- [ ] 7.9 — **AC5 (WalletTransfer)**:
  - Open Wallets → Transfer → select wallets, enter amount → Transfer
  - Two `POST /api/v1/transactions` calls fire
  - Two transactions appear in Redux state
  - Both wallet balances update in UI

- [ ] 7.10 — **Regression**: Wallet CRUD (add/edit/archive/delete) still works (Stories 11.x)
- [ ] 7.11 — **Regression**: Category CRUD still works (Stories 12.x)
- [ ] 7.12 — **Regression**: Dashboard still shows correct totals

### Task 8 — Update sprint status

- [ ] 8.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `13-4-frontend-transactions-migration: ready-for-dev`
  - Set `epic-13: in-progress` (remains in-progress; retrospective optional)

---

## Dev Notes

### Transaction API response shape — no manual receipt-item merge

The old Dexie loading required a manual join:
```js
// OLD: 5-step Dexie manual join
const transactions = await db.transactions.toArray();
const allReceiptItems = await db.receiptItems.toArray();
const itemsByTxId = allReceiptItems.reduce(...);
const transactionsWithItems = transactions.map(tx => ({ ...tx, items: itemsByTxId[tx.id] || [] }));
```

The API returns transactions with items already nested:
```js
// NEW: single API call, items already nested
const transactions = await transactionApi.getAll();
// transactions = [{ id, ..., items: [{ id, name, qty, unitPrice }] }]
```

The Redux `transactionsSlice` stores items inline on each transaction (`state.items[n].items`). The API response shape matches this structure directly.

### Wallet balance: server handles DB, Redux handles UI

Every `transactionApi.*` call that changes a transaction also updates the wallet balance in the MySQL DB atomically. The frontend's job is:
1. ✅ Call `transactionApi.*`
2. ✅ Dispatch `updateWallet({ ...wallet, balance: computedNewBalance })` for immediate UI feedback
3. ❌ Do NOT call `walletApi.update()` separately for balance — that would double-update

The optimistic Redux update is eventually consistent — if the user reloads the app, `walletApi.getAll()` fetches the correct server balance.

### Sign arithmetic for wallet optimistic updates

```js
// After creating a transaction:
balance += amount             // amount is signed (-50000 expense, +100000 income)

// After updating a transaction (same wallet, amount changed):
balance += (newAmount - oldAmount)    // diff: positive = net income, negative = net expense

// After wallet swap (different wallets):
oldWalletBalance -= oldAmount         // reverse old contribution
newWalletBalance += newAmount         // apply new contribution

// After deleting a transaction:
balance -= amount             // reverse: balance += -amount (removes expense deduction)
```

### WalletTransfer — category IDs from server differ from Dexie

The original `WalletTransfer.jsx` hardcodes `categoryId: 1`, assuming Dexie category ID 1 is "Transfer". On the server, category IDs are auto-incremented from 1 and specific to each user — they won't match Dexie IDs after migration.

The migrated code uses `categories.find(c => c.type === 'expense')?.id` to pick the first expense category for the debit transaction and `categories.find(c => c.type === 'income')?.id` for the credit. This is pragmatic — users should have at least one expense and one income category.

**Edge case**: If the user has no categories yet, `expenseCategory?.id` is `undefined`, and `transactionApi.create()` will receive `categoryId: undefined`, which will fail validation (`categoryId` is required). The component shows the Transfer button only when wallets exist; adding a similar guard for categories is appropriate:

```js
if (!expenseCategory || !incomeCategory) {
  message.error('Please create at least one expense and one income category first');
  return;
}
```

### `setReceiptItems` no longer needed in TransactionDetail

The original `handleSaveItems` used `dispatch(setReceiptItems({ transactionId, items }))` to update only the items array in Redux. After migration:

- `transactionApi.updateItems()` returns the full updated transaction (with new `amount` and `items`)
- `dispatch(updateTransaction(updated))` replaces the entire transaction object in Redux
- This updates both `amount` AND `items` in one dispatch — `setReceiptItems` is redundant

Remove `setReceiptItems` from the `transactionsSlice` import in `TransactionDetail.jsx`. The `setReceiptItems` action itself can remain in `transactionsSlice.js` — it may be useful for future features.

### `db` import removal checklist per file

After this story, verify these files have NO `import { db }`:
- ✅ `AddTransaction.jsx` — only had `db.transactions.add`, `db.receiptItems.bulkAdd`, `db.wallets.update`
- ✅ `TransactionDetail.jsx` — had 7 `db.*` calls
- ✅ `WalletTransfer.jsx` — had `db.transactions.add` (wallet db calls already removed in Story 11.3)
- ✅ `ReceiptCapture.jsx` — had `db.transactions.add`

Files still importing `db` (deferred to Story 14.2):
- `useLoadData.js` — still needs `db` for profile/notifications loading
- `seedData.js` — seed utility
- `Profile.jsx` — reads `db.transactions.toArray()` for stats

### `if (!created) return` — 401 guard pattern

All API calls that return data must guard against `null` (returned when a 401 redirect occurs):

```js
const created = await transactionApi.create(data);
if (!created) return; // redirect in progress, don't update Redux

const updated = await transactionApi.update(id, data);
if (!updated) return;
```

`transactionApi.delete()` returns `null` on success (not a 401). Since success and 401 both return `null`, don't guard delete with `if (!result) return` — just call it and proceed. The 401 redirect from delete will navigate away regardless.

---

## Project Structure Notes

**Files created in this story:**

```
hemat/hemat/src/
└── shared/
    └── services/
        └── transactionApi.js   ← NEW
```

**Files modified in this story:**

```
hemat/hemat/src/
├── shared/
│   └── hooks/
│       └── useLoadData.js       ← MODIFIED: 'transactions' added to MIGRATED_SLICES; Dexie tx block replaced
└── features/
    ├── transactions/
    │   └── components/
    │       ├── AddTransaction.jsx    ← MODIFIED: onFinish uses transactionApi.create()
    │       ├── TransactionDetail.jsx ← MODIFIED: all 4 handlers use transactionApi.*
    │       └── ReceiptCapture.jsx    ← MODIFIED: handleSave uses transactionApi.create()
    └── wallets/
        └── components/
            └── WalletTransfer.jsx   ← MODIFIED: transaction creation uses transactionApi; wallet balance calls removed
```

**Files NOT touched:**
- `transactionsSlice.js` — no changes needed; existing actions cover all API flows
- `src/shared/services/db.js` — Dexie DB definition unchanged
- `seedData.js`, `Profile.jsx` — db.transactions reads deferred to Story 14.2
- All `features/wallets/*` and `features/categories/*` component files
- `hemat-api/` — backend complete after Story 13.3

**State after Epic 13 is fully implemented:**

```
Frontend:
├── MIGRATED_SLICES = ['wallets', 'categories', 'transactions']
├── src/shared/services/
│   ├── walletApi.js       ✅ Story 11.3
│   ├── categoryApi.js     ✅ Story 12.3
│   └── transactionApi.js  ✅ Story 13.4 (this story)
└── Dexie still used for: profile, notifications (Story 14.2 removes these)

Backend (hemat-api):
└── Features complete: auth, wallets, categories, transactions (all 5 models, all endpoints)
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 13, Story 13.4 (all ACs)]
- [Source: `_bmad-output/implementation-artifacts/13-2-transactions-rest-api-read-and-create.md` — API response shape, `amount` sign convention, items nested in response]
- [Source: `_bmad-output/implementation-artifacts/13-3-transactions-rest-api-update-rate-and-delete.md` — PUT/:id, PATCH/:id/rating, PUT/:id/items, DELETE/:id endpoint contracts]
- [Source: `_bmad-output/implementation-artifacts/12-3-frontend-categories-migration.md` — MIGRATED_SLICES pattern, categoryApi.js reference implementation]
- [Source: `_bmad-output/implementation-artifacts/11-3-frontend-wallets-migration.md` — walletApi.js reference implementation, VITE_API_BASE_URL env var]
- [Source: `hemat/hemat/src/features/transactions/components/AddTransaction.jsx` — read before modification]
- [Source: `hemat/hemat/src/features/transactions/components/TransactionDetail.jsx` — read before modification]
- [Source: `hemat/hemat/src/features/wallets/components/WalletTransfer.jsx` — read before modification]
- [Source: `hemat/hemat/src/features/transactions/components/ReceiptCapture.jsx` — read before modification]
- [Source: `hemat/hemat/src/shared/hooks/useLoadData.js` — read before modification]

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
