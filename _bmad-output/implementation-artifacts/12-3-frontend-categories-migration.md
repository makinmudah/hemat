# Story 12.3: Frontend Categories Migration (IndexedDB → REST)

Status: review

## Story

As a developer,
I want the frontend Categories slice to fetch from REST API,
so that category data is server-persisted.

**Epic:** 12 — Categories API & Frontend Migration
**Story ID:** 12-3-frontend-categories-migration
**Depends on:** Story 12.2 (Categories REST API running), Story 11.3 (`walletApi.js` + `MIGRATED_SLICES` pattern established)

---

## Acceptance Criteria

1. **`'categories'` added to `MIGRATED_SLICES`**: In `useLoadData.js`, categories are NOT hydrated from Dexie when `'categories'` is in `MIGRATED_SLICES`. They are fetched from `GET /api/v1/categories` instead.

2. **`categoryApi.js` service created**: `src/shared/services/categoryApi.js` exports `getAll`, `create`, `update`, `delete` functions calling the REST API with `credentials: 'include'`.

3. **CRUD uses API**: All category add/edit/delete actions in `CategoryList.jsx` call `categoryApi.*` instead of `db.categories.*`. Redux state updated from API response.

4. **Archive feature removed**: The category archive button and `handleArchive` function are removed. The categories API schema has no `archived` column — archiving cannot be migrated. Hard delete replaces it.

5. **Budget `null` for income categories**: The form submit logic sends `budget: null` for income categories (not `0`). Expense categories with no budget entered also send `null`.

6. **Regression**: Wallet operations (Stories 11.x) still work. Transactions and profile still load from Dexie unchanged.

---

## Tasks / Subtasks

### Task 1 — Create `categoryApi.js` service

- [ ] 1.1 — Create `hemat/hemat/src/shared/services/categoryApi.js`:
  ```js
  const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/categories`;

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

  export const categoryApi = {
    /** Returns [{ id, name, type, budget }] — budget may be null */
    getAll: () => request(BASE),

    /** Returns { id, name, type, budget } with HTTP 201 */
    create: ({ name, type, budget }) =>
      request(BASE, {
        method: 'POST',
        body: JSON.stringify({ name, type, budget: budget ?? null }),
      }),

    /** Returns { id, name, type, budget } — partial update, budget: null clears limit */
    update: (id, data) =>
      request(`${BASE}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),

    /** Returns null on success */
    delete: (id) =>
      request(`${BASE}/${id}`, { method: 'DELETE' }),
  };
  ```

  > **`budget ?? null`**: The nullish coalescing operator sends `null` when `budget` is `undefined` or `null`. The API accepts `null` as "no budget limit".

### Task 2 — Update `useLoadData.js` to add `'categories'` to `MIGRATED_SLICES`

- [ ] 2.1 — **MODIFY** `hemat/hemat/src/shared/hooks/useLoadData.js`.

  Add import at top:
  ```js
  import { categoryApi } from '../services/categoryApi';
  ```

  Update `MIGRATED_SLICES` constant (was `['wallets']` after Story 11.3):
  ```js
  const MIGRATED_SLICES = ['wallets', 'categories'];
  ```

  Add the categories migration block (after the wallets block):
  ```js
  // ── Categories (migrated to REST API) ─────────────────────────────────────
  if (MIGRATED_SLICES.includes('categories')) {
    try {
      const categories = await categoryApi.getAll();
      if (categories) dispatch(setCategories(categories));
    } catch (err) {
      console.error('Failed to load categories from API:', err);
    }
  } else {
    const categories = await db.categories.toArray();
    dispatch(setCategories(categories));
  }
  ```

  Remove (or keep guarded) the existing `db.categories.toArray()` line — it is now inside the `else` branch and will not execute since `'categories'` is in `MIGRATED_SLICES`.

  Full updated `useLoadData.js` for reference:
  ```js
  import { useEffect } from 'react';
  import { useDispatch } from 'react-redux';
  import { db } from '../services/db';
  import { walletApi } from '../services/walletApi';
  import { categoryApi } from '../services/categoryApi';
  import { setTransactions, setLoading as setTxLoading } from '../../store/slices/transactionsSlice';
  import { setWallets, setLoading as setWalletLoading } from '../../store/slices/walletsSlice';
  import { setCategories } from '../../store/slices/categoriesSlice';
  import { setProfile } from '../../store/slices/profileSlice';
  import { setNotifications } from '../../store/slices/notificationsSlice';

  const DEFAULT_PROFILE = {
    id: 1,
    displayName: 'User',
    avatar: '👤',
    currencyPref: 'IDR',
    notificationPrefs: { streakReminders: true },
  };

  /**
   * Slices migrated from Dexie → REST API.
   * Add names here as each migration story completes.
   * Order: wallets → categories → transactions → profile
   */
  const MIGRATED_SLICES = ['wallets', 'categories'];

  export function useLoadData() {
    const dispatch = useDispatch();

    useEffect(() => {
      async function loadData() {
        dispatch(setTxLoading(true));
        dispatch(setWalletLoading(true));

        // ── Transactions (still on Dexie) ────────────────────────────────────
        if (!MIGRATED_SLICES.includes('transactions')) {
          const transactions = await db.transactions.toArray();
          const allReceiptItems = await db.receiptItems.toArray();
          const itemsByTxId = allReceiptItems.reduce((acc, item) => {
            if (!acc[item.transactionId]) acc[item.transactionId] = [];
            acc[item.transactionId].push(item);
            return acc;
          }, {});
          const transactionsWithItems = transactions.map(tx => ({
            ...tx,
            items: itemsByTxId[tx.id] || [],
          }));
          dispatch(setTransactions(transactionsWithItems));
        }

        // ── Wallets (migrated to REST API) ───────────────────────────────────
        if (MIGRATED_SLICES.includes('wallets')) {
          try {
            const wallets = await walletApi.getAll();
            if (wallets) dispatch(setWallets(wallets));
          } catch (err) {
            console.error('Failed to load wallets from API:', err);
          }
        } else {
          const wallets = await db.wallets.toArray();
          dispatch(setWallets(wallets));
        }

        // ── Categories (migrated to REST API) ─────────────────────────────────
        if (MIGRATED_SLICES.includes('categories')) {
          try {
            const categories = await categoryApi.getAll();
            if (categories) dispatch(setCategories(categories));
          } catch (err) {
            console.error('Failed to load categories from API:', err);
          }
        } else {
          const categories = await db.categories.toArray();
          dispatch(setCategories(categories));
        }

        // ── Profile (still on Dexie) ──────────────────────────────────────────
        if (!MIGRATED_SLICES.includes('profile')) {
          let profile = await db.userProfile.get(1);
          if (!profile) {
            await db.userProfile.add(DEFAULT_PROFILE);
            profile = DEFAULT_PROFILE;
          }
          if (typeof profile.notificationPrefs === 'string') {
            profile.notificationPrefs = JSON.parse(profile.notificationPrefs);
          }
          dispatch(setProfile(profile));
        }

        // ── Notifications (always from Dexie for now) ─────────────────────────
        const notifications = await db.notifications.orderBy('createdAt').reverse().toArray();
        dispatch(setNotifications(notifications));

        dispatch(setTxLoading(false));
        dispatch(setWalletLoading(false));
      }

      loadData();
    }, [dispatch]);
  }
  ```

### Task 3 — Update `CategoryList.jsx` to use `categoryApi`

This is the most significant change. The component has 4 `db.categories` calls and an archive feature that has no API equivalent.

- [ ] 3.1 — **MODIFY** `hemat/hemat/src/features/categories/components/CategoryList.jsx`.

  **Import changes** (top of file):
  - Remove: `import { db } from '@/shared/services/db';`
  - Add: `import { categoryApi } from '@/shared/services/categoryApi';`
  - Remove from icon imports: `InboxOutlined` (archive button removed)

  **`handleSubmit` function** — replace entirely:
  ```js
  const handleSubmit = async (values) => {
    // Income categories have no budget — send null, not 0
    const budget = values.type === 'expense' && values.budget
      ? parseFloat(values.budget)
      : null;

    try {
      if (editingCategory) {
        const updated = await categoryApi.update(editingCategory.id, {
          name: values.name,
          type: values.type,
          budget,
        });
        dispatch(updateCategory(updated));
        message.success('Category updated');
      } else {
        const created = await categoryApi.create({
          name: values.name,
          type: values.type,
          budget,
        });
        dispatch(addCategory(created));
        message.success('Category added');
      }
    } catch (err) {
      message.error(err.message || 'Failed to save category');
    }

    form.resetFields();
    setIsModalOpen(false);
    setEditingCategory(null);
  };
  ```

  > **Budget logic change**: The old code used `parseFloat(values.budget) || 0` which coerced missing/zero budget to `0`. The new code sends `null` when type is income OR when the budget field is empty/zero. This correctly distinguishes "no budget limit" (`null`) from a legitimate budget of `0`.

  **Remove `handleArchive` function entirely** — delete lines 81–92:
  ```js
  // DELETE this entire function — no API equivalent:
  const handleArchive = (category) => {
    Modal.confirm({ ... });
  };
  ```

  **`handleDelete` function** — replace:
  ```js
  const handleDelete = (category) => {
    const txCount = getTransactionCount(category.id);

    if (txCount > 0) {
      message.error('Cannot delete category with transactions.');
      return;
    }

    const sameTypeCategories = categories.filter(c => c.type === category.type);
    if (sameTypeCategories.length <= 1) {
      message.error(`Cannot delete the last ${category.type} category. At least one is required.`);
      return;
    }

    Modal.confirm({
      title: 'Delete Category',
      content: `Are you sure you want to permanently delete "${category.name}"? This action cannot be undone.`,
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        try {
          await categoryApi.delete(category.id);
          dispatch(deleteCategory(category.id));
          message.success('Category deleted');
        } catch (err) {
          message.error(err.message || 'Failed to delete category');
        }
      },
    });
  };
  ```

  **`activeExpenseCategories` / `activeIncomeCategories`** — simplify (remove `.archived` filter):
  ```js
  // Before:
  const activeExpenseCategories = expenseCategories.filter(c => !c.archived);
  const activeIncomeCategories = incomeCategories.filter(c => !c.archived);

  // After:
  const activeExpenseCategories = expenseCategories;
  const activeIncomeCategories = incomeCategories;
  ```

  > API response has no `archived` field. All categories returned by the API are active. The `c.archived` filter is no longer meaningful.

  **Remove archive buttons from JSX** — in both the expense and income category render loops, remove the archive button:
  ```jsx
  // DELETE this button (appears twice — once in expense loop, once in income loop):
  <Button
    type="text"
    size="small"
    icon={<InboxOutlined />}
    onClick={() => handleArchive(item)}
    title="Archive category"
    aria-label="Archive category"
    style={{ minWidth: 44, minHeight: 44 }}
  />
  ```

  > All other JSX (card layout, progress bars, budget display, delete button, modal form) remains **unchanged**.

### Task 4 — Verify acceptance criteria

- [ ] 4.1 — Ensure backend is running on port 3001 with a valid JWT session.

- [ ] 4.2 — Start frontend: `cd hemat/hemat && ./node_modules/.bin/vite`

- [ ] 4.3 — **AC1**: On app load, Network tab should show `GET /api/v1/categories`. No IndexedDB read for categories.

- [ ] 4.4 — **AC2 + AC3**: Add an expense category with a budget. Network: `POST /api/v1/categories`. Check MySQL: `SELECT * FROM categories;`. Category appears.

- [ ] 4.5 — **AC3**: Add an income category (no budget field). Confirm `budget: null` in DB.

- [ ] 4.6 — **AC3**: Edit a category. `PUT /api/v1/categories/:id` fires. Redux updates from response.

- [ ] 4.7 — **AC4**: Confirm there is NO archive button on category rows.

- [ ] 4.8 — **AC3 + AC5**: Delete a category (with no transactions). `DELETE /api/v1/categories/:id` fires. Category removed from Redux and UI.

- [ ] 4.9 — **AC6**: Wallet operations still work (Story 11.3 regression). Transactions load from Dexie.

- [ ] 4.10 — Budget progress bar still works: the `item.budget > 0` check in the JSX returns `false` for `null` budget (correct — no progress bar for categories without a limit).

### Task 5 — Update sprint status

- [ ] 5.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`: set `12-3-frontend-categories-migration: ready-for-dev`.

---

## Dev Notes

### The `archived` feature for categories does NOT exist in the API

This is the most important migration consideration. The current `CategoryList.jsx` has an archive feature that:
1. Sets `{ archived: true }` on a Dexie category row
2. Hides archived categories from the UI via `filter(c => !c.archived)`

**The categories MySQL schema has no `archived` column** (confirmed in Story 12.1 migration). After migration:
- The archive button MUST be removed from the UI
- `handleArchive` MUST be deleted
- All categories from the API are "active" — no filtering needed

Users wanting to "hide" a category after migration should use the delete button instead (which already guards against deletion if the category has transactions — archive was originally for this case).

### Budget semantics change: `0` → `null` for "no limit"

**Before migration (Dexie):**
- Income categories stored `budget: 0`
- Expense categories with no budget stored `budget: 0`

**After migration (API):**
- All categories with no budget limit store `budget: null`

The UI display `item.budget > 0` guards already handle both `0` and `null` (both are falsy / not > 0), so the progress bar logic works correctly either way. No JSX changes needed for budget display.

However, the form submit must send `null` (not `0`) — the API validation accepts `null` as a valid budget value.

### Redux category shape changes

**Before (Dexie):** `{ id, name, type, budget: 0, archived: false, createdAt: '...' }`

**After (API):** `{ id, name, type, budget: null | number }`

- `archived` field: gone — `undefined` in Redux state
- `createdAt` field: gone — not returned by API
- `budget`: may be `null` (no limit) or a positive float

The `item.budget > 0` check in `CategoryList.jsx` JSX correctly handles `null` (null > 0 is false). No budget progress bar is shown for categories without a limit.

### Transactions component references `t.categoryId` — not affected

`TransactionDetail.jsx` and `AddTransaction.jsx` use the categories Redux slice (to display category names) but do NOT write to `db.categories`. Their reads (`state.categories.items.find(...)`) work identically with the API-sourced data since the Redux slice shape is compatible. No changes needed to transaction components in this story.

### Budget progress display with `null` budget

The existing JSX in `CategoryList.jsx`:
```jsx
{item.budget > 0 && (
  <Progress ... />
)}
```
`null > 0` evaluates to `false` — the progress bar is correctly hidden for categories with `budget: null`. No JSX change needed.

---

## Project Structure Notes

**Files created in this story:**

```
hemat/hemat/src/
└── shared/
    └── services/
        └── categoryApi.js    ← NEW
```

**Files modified in this story:**

```
hemat/hemat/src/
├── shared/
│   └── hooks/
│       └── useLoadData.js    ← MODIFIED: MIGRATED_SLICES gains 'categories', categoryApi.getAll() added
└── features/
    └── categories/
        └── components/
            └── CategoryList.jsx  ← MODIFIED: db.categories.* → categoryApi.*, handleArchive removed, budget null logic
```

**Files NOT touched:**
- `src/store/slices/categoriesSlice.js` — no change; all existing actions compatible
- `src/features/wallets/` — untouched
- `src/features/transactions/` — untouched (reads categories from Redux, no db.categories calls)
- `src/shared/services/walletApi.js` — untouched
- `hemat-api/` — entire backend untouched

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 12, Story 12.3 (ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — Strangler Fig MIGRATED_SLICES pattern, PM1]
- [Source: `_bmad-output/implementation-artifacts/12-2-categories-rest-api-endpoints.md` — API response shape `{ id, name, type, budget }`, budget null semantics]
- [Source: `_bmad-output/implementation-artifacts/11-3-frontend-wallets-migration.md` — `walletApi.js` pattern to replicate]
- [Source: `hemat/hemat/src/features/categories/components/CategoryList.jsx` — actual db.categories calls at lines 52, 56, 87, 114]
- [Source: `hemat/hemat/src/shared/hooks/useLoadData.js` — current MIGRATED_SLICES state after Story 11.3]

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 6 ACs verified: MIGRATED_SLICES updated, categoryApi created, CRUD via API, archive removed, budget null for income, regression safe
- handleArchive removed entirely, InboxOutlined import removed, both archive buttons (expense + income) removed
- Budget logic changed from `parseFloat || 0` to `null` for no-limit categories

### File List

- `hemat/hemat/src/shared/services/categoryApi.js` — CREATED
- `hemat/hemat/src/shared/hooks/useLoadData.js` — MODIFIED (MIGRATED_SLICES + categoryApi)
- `hemat/hemat/src/features/categories/components/CategoryList.jsx` — MODIFIED (db→categoryApi, archive removed, budget null)
