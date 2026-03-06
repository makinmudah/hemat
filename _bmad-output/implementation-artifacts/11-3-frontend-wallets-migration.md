# Story 11.3: Frontend Wallets Migration (IndexedDB → REST)

Status: review

## Story

As a developer,
I want the frontend Wallets slice to fetch from REST API,
so that wallet data is server-persisted and the MIGRATED_SLICES pattern is proven.

**Epic:** 11 — Wallets API & Frontend Migration
**Story ID:** 11-3-frontend-wallets-migration
**Depends on:** Story 11.2 (Wallets REST API running at `/api/v1/wallets`), Story 10.3 (JWT auth + cookie)

---

## Acceptance Criteria

1. **MIGRATED_SLICES introduced**: `useLoadData.js` has a `MIGRATED_SLICES` constant. When `'wallets'` is in it, wallets are NOT loaded from Dexie; they are fetched from `GET /api/v1/wallets` instead.

2. **`walletApi.js` service created**: `src/shared/services/walletApi.js` exports `getAll`, `create`, `update`, `delete` functions that call the REST API with `credentials: 'include'`.

3. **CRUD uses API**: All wallet add/edit/archive/delete actions in `WalletList.jsx` call `walletApi.*` instead of `db.wallets.*`. Redux state is updated from the API response.

4. **No `initialBalance` expected from API**: The `initialBalance` computation and storage logic is removed from `WalletList.jsx` (and `AddWallet.jsx` if still in use). Redux wallet shape after migration: `{ id, name, balance, archived }`.

5. **401 redirect**: When any `walletApi.*` call receives HTTP 401, the frontend redirects to `/api/v1/auth/google` to begin the OAuth flow.

6. **Regression**: Non-migrated slices (transactions, categories, profile, notifications) still load from Dexie unchanged.

---

## Tasks / Subtasks

### Task 1 — Add `VITE_API_BASE_URL` to frontend environment

- [ ] 1.1 — Create `hemat/hemat/.env.local` (git-ignored, for local development):
  ```
  VITE_API_BASE_URL=http://localhost:3001
  ```

- [ ] 1.2 — Create `hemat/hemat/.env.example` (or update if it exists):
  ```
  # Backend API base URL — empty string in production (Nginx proxies /api/v1 to backend)
  VITE_API_BASE_URL=http://localhost:3001
  ```

  > Vite requires env variables to be prefixed with `VITE_` to be exposed to client code. Access via `import.meta.env.VITE_API_BASE_URL`. In production with Nginx proxying `/api/v1` to `localhost:3001`, the `VITE_API_BASE_URL` can be empty string — all API calls use relative paths like `/api/v1/wallets`.

### Task 2 — Create `walletApi.js` service

- [ ] 2.1 — Create `hemat/hemat/src/shared/services/walletApi.js`:
  ```js
  const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/wallets`;

  /**
   * Internal fetch helper.
   * - Always sends cookies (credentials: 'include') for JWT auth.
   * - On 401, redirects to Google OAuth.
   * - On API error (success: false), throws with the error message.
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

  export const walletApi = {
    /** Returns [{ id, name, balance, archived }] */
    getAll: () => request(BASE),

    /** Returns { id, name, balance, archived } with HTTP 201 */
    create: ({ name, balance }) =>
      request(BASE, {
        method: 'POST',
        body: JSON.stringify({ name, balance }),
      }),

    /** Returns { id, name, balance, archived } — partial update */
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

  > **Response shape**: The API returns `{ id, name, balance, archived }` for each wallet — no `initialBalance`, no `createdAt`. Redux wallet state after migration uses this shape. Any component accessing `wallet.initialBalance` will get `undefined` (harmless — no component displays it).

### Task 3 — Update `useLoadData.js` to introduce MIGRATED_SLICES

- [ ] 3.1 — **MODIFY** `hemat/hemat/src/shared/hooks/useLoadData.js`.

  Current state (lines 26–43 of existing file — wallets loaded from Dexie):
  ```js
  const wallets = await db.wallets.toArray();
  // ...
  dispatch(setWallets(wallets));
  ```

  Replace the entire `useLoadData.js` with:
  ```js
  import { useEffect } from 'react';
  import { useDispatch } from 'react-redux';
  import { db } from '../services/db';
  import { walletApi } from '../services/walletApi';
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
   * Tracks which Redux slices have been migrated from Dexie → REST API.
   * Add a slice name here when its API story is complete to skip Dexie hydration.
   * Migration order: wallets → categories → transactions → profile
   */
  const MIGRATED_SLICES = ['wallets'];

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

        // ── Categories (still on Dexie) ───────────────────────────────────────
        if (!MIGRATED_SLICES.includes('categories')) {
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

  > **AC1 verified by this change**: `MIGRATED_SLICES = ['wallets']` causes wallets to load from `walletApi.getAll()`, not `db.wallets.toArray()`.
  >
  > **AC6 verified**: All other slices (transactions, categories, profile) still go through their Dexie paths unchanged.
  >
  > **Future stories**: Story 12.3 adds `'categories'` to `MIGRATED_SLICES`; Story 13.4 adds `'transactions'`; Story 14.2 adds `'profile'` and removes all Dexie calls.

### Task 4 — Update `WalletList.jsx` to use `walletApi`

- [ ] 4.1 — **MODIFY** `hemat/hemat/src/features/wallets/components/WalletList.jsx`.

  **Import changes** (top of file):
  - Remove: `import { db } from '@/shared/services/db';`
  - Add: `import { walletApi } from '@/shared/services/walletApi';`

  **`handleSubmit` function** — replace the entire function:
  ```js
  const handleSubmit = async (values) => {
    const balance = parseFloat(values.balance) || 0;

    try {
      if (editingWallet) {
        const updated = await walletApi.update(editingWallet.id, {
          name: values.name,
          balance,
        });
        dispatch(updateWallet(updated));
        message.success('Wallet updated');
      } else {
        const created = await walletApi.create({ name: values.name, balance });
        dispatch(addWallet(created));
        message.success('Wallet added');
      }
    } catch (err) {
      message.error(err.message || 'Failed to save wallet');
    }

    form.resetFields();
    setIsModalOpen(false);
    setEditingWallet(null);
  };
  ```

  > **`initialBalance` removed**: The API returns `{ id, name, balance, archived }` — no `initialBalance` field. The old logic that computed `walletData.initialBalance` is dropped. This is PM2 enforcement: `initialBalance` is frontend-only (Dexie) and not persisted server-side.

  **`handleArchive` function** — replace:
  ```js
  const handleArchive = (wallet) => {
    Modal.confirm({
      title: 'Archive Wallet',
      content: `Archive "${wallet.name}"? You can restore it later.`,
      okText: 'Archive',
      onOk: async () => {
        try {
          const updated = await walletApi.update(wallet.id, { archived: true });
          dispatch(updateWallet(updated));
          message.success('Wallet archived');
        } catch (err) {
          message.error(err.message || 'Failed to archive wallet');
        }
      },
    });
  };
  ```

  **`handleDelete` function** — replace:
  ```js
  const handleDelete = (wallet) => {
    const txCount = getTransactionCount(wallet.id);

    if (txCount > 0) {
      message.error('Cannot delete wallet with transactions. Please archive instead.');
      return;
    }

    if (activeWallets.length <= 1) {
      message.error('Cannot delete the last wallet. At least one wallet is required.');
      return;
    }

    Modal.confirm({
      title: 'Delete Wallet',
      content: `Are you sure you want to permanently delete "${wallet.name}"? This action cannot be undone.`,
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        try {
          await walletApi.delete(wallet.id);
          dispatch(deleteWallet(wallet.id));
          message.success('Wallet deleted');
        } catch (err) {
          message.error(err.message || 'Failed to delete wallet');
        }
      },
    });
  };
  ```

  > All other JSX rendering, modal structure, formatting functions, and Ant Design components remain **unchanged**.

### Task 5 — Update `WalletTransfer.jsx` to use `walletApi` for balance updates

- [ ] 5.1 — **MODIFY** `hemat/hemat/src/features/wallets/components/WalletTransfer.jsx`.

  **Import changes**:
  - Add: `import { walletApi } from '@/shared/services/walletApi';`
  - Keep: `import { db } from '@/shared/services/db';` — still needed for `db.transactions.add()` (migrated in Story 13.4)

  **`handleTransfer` function** — replace wallet update section only:
  ```js
  // Before (lines 61–68 in original):
  await db.wallets.update(values.fromWallet, { balance: fromWallet.balance - amount });
  await db.wallets.update(values.toWallet, { balance: toWallet.balance + amount });
  dispatch(updateWallet({ ...fromWallet, balance: fromWallet.balance - amount }));
  dispatch(updateWallet({ ...toWallet, balance: toWallet.balance + amount }));

  // After:
  const updatedFrom = await walletApi.update(values.fromWallet, {
    balance: fromWallet.balance - amount,
  });
  const updatedTo = await walletApi.update(values.toWallet, {
    balance: toWallet.balance + amount,
  });
  if (updatedFrom) dispatch(updateWallet(updatedFrom));
  if (updatedTo) dispatch(updateWallet(updatedTo));
  ```

  > `db.transactions.add()` calls on lines 56–59 are **NOT changed** in this story — wallet transfer transactions will be migrated to the API in Story 13.4.

### Task 6 — Update `AddWallet.jsx` if still in use

- [ ] 6.1 — Check if `AddWallet.jsx` is imported anywhere besides `WalletList.jsx`:
  ```bash
  grep -r "AddWallet" hemat/hemat/src --include="*.jsx" --include="*.js"
  ```
  If it appears in a route or active component, update it. If not imported anywhere, leave it (orphaned component — do not delete).

- [ ] 6.2 — If `AddWallet.jsx` is actively used, apply these changes:
  - Remove: `import { db } from '@/shared/services/db';`
  - Add: `import { walletApi } from '@/shared/services/walletApi';`
  - In `onFinish`, replace `db.wallets.add()` with `walletApi.create()`:
    ```js
    const onFinish = async (values) => {
      const balance = parseFloat(values.balance) || 0;
      try {
        const created = await walletApi.create({ name: values.name, balance });
        dispatch(addWallet(created));
        message.success('Wallet added successfully');
        form.resetFields();
        setIsModalOpen(false);
      } catch (err) {
        message.error(err.message || 'Failed to add wallet');
      }
    };
    ```

### Task 7 — Verify acceptance criteria

- [ ] 7.1 — Ensure backend (`hemat-api`) is running on port 3001 with a valid JWT session.

- [ ] 7.2 — Start frontend: `cd hemat/hemat && ./node_modules/.bin/vite` (from repo root).

- [ ] 7.3 — **AC1 + AC2**: Open app. On load, the browser dev tools Network tab should show a request to `http://localhost:3001/api/v1/wallets`. No request to IndexedDB for wallets.

- [ ] 7.4 — **AC3**: Add a wallet via the UI. Network tab should show `POST /api/v1/wallets`. Check MySQL: `SELECT * FROM wallets;`. Wallet should appear.

- [ ] 7.5 — **AC3**: Edit a wallet. `PUT /api/v1/wallets/:id` should fire. Balance update reflected in UI from API response.

- [ ] 7.6 — **AC3**: Archive a wallet. `PUT /api/v1/wallets/:id` with `{ archived: true }` should fire.

- [ ] 7.7 — **AC3**: Delete a wallet (one with no transactions). `DELETE /api/v1/wallets/:id` should fire.

- [ ] 7.8 — **AC4**: Redux DevTools — wallet state after load should be `[{ id, name, balance, archived }]` — no `initialBalance` field.

- [ ] 7.9 — **AC5**: Clear cookies in browser (log out). Reload app. Should redirect to Google OAuth.

- [ ] 7.10 — **AC6**: Confirm transactions list still loads correctly from Dexie (no API call for transactions).

### Task 8 — Update sprint status

- [ ] 8.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`: set `11-3-frontend-wallets-migration: ready-for-dev`.

---

## Dev Notes

### This is the first frontend migration — establishes patterns for Stories 12.3, 13.4, 14.2

The `MIGRATED_SLICES` pattern in `useLoadData.js` is the single control point for the Strangler Fig migration. Every subsequent migration story follows the same pattern:
1. Build the API (already done by the corresponding `-1` and `-2` stories)
2. Create `*Api.js` service file
3. Add slice name to `MIGRATED_SLICES` in `useLoadData.js`
4. Replace `db.*` calls with `*Api.*` calls in the affected components

### `walletApi.getAll()` returns `null` on 401 redirect

When the user is not authenticated, `window.location.href` redirects them to Google OAuth. The function returns `null` because no data comes back. The `useLoadData.js` code guards with:
```js
if (wallets) dispatch(setWallets(wallets));
```
Without this guard, `dispatch(setWallets(null))` would crash the slice reducer.

### Redux wallet shape changes — `initialBalance` is gone

**Before migration (Dexie):**
```js
{ id: 1, name: 'Cash', balance: 500000, initialBalance: 500000, archived: false, createdAt: '...' }
```

**After migration (API):**
```js
{ id: 1, name: 'Cash', balance: 500000, archived: false }
```

If any component or selector accesses `wallet.initialBalance`, it will get `undefined`. As confirmed by reading the source: no component renders `initialBalance` for display — it was only computed and stored for potential future analytics. Removing it is safe.

### `WalletTransfer.jsx` is a split-concern component

`WalletTransfer.jsx` operates on both wallets (balance update) and transactions (creation). After Story 11.3:
- Wallet balance updates: go through `walletApi.update()` ✅
- Transaction creation: still go through `db.transactions.add()` ⚠️

This is intentional. Story 13.4 will complete the migration of transaction creation in `WalletTransfer`. Until then, the component creates transactions in Dexie (which the unmigrated transactions slice still reads from). This is the Strangler Fig pattern in action — the two sides temporarily coexist.

### API vs Dexie for existing dummy data

The app was seeded with dummy wallets in Dexie (Story 1.7). After this migration, the app loads wallets from the API — the dummy Dexie data is bypassed. The user will see an empty wallet list until they add wallets via the API (or the dev creates test wallets via `POST /api/v1/wallets`).

For testing, create a test wallet via curl before testing the frontend:
```bash
curl -s -X POST --cookie /tmp/cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"name":"Cash","balance":1000000}' \
  http://localhost:3001/api/v1/wallets
```

### `VITE_API_BASE_URL` must match backend CORS `FRONTEND_URL`

The backend's CORS origin is set to `process.env.FRONTEND_URL` (from `hemat-api/.env`). In development, this should be `http://localhost:3000`. The frontend's `VITE_API_BASE_URL` points to `http://localhost:3001` (the backend). These are two separate values — make sure they're not confused.

---

## Project Structure Notes

**Files created in this story (frontend — `hemat/hemat/`):**

```
hemat/hemat/
├── .env.local                              ← NEW (git-ignored)
└── src/
    └── shared/
        └── services/
            └── walletApi.js                ← NEW
```

**Files modified in this story:**

```
hemat/hemat/src/
├── shared/
│   └── hooks/
│       └── useLoadData.js                  ← MODIFIED (MIGRATED_SLICES added, wallets → API)
└── features/
    └── wallets/
        └── components/
            ├── WalletList.jsx              ← MODIFIED (db.wallets.* → walletApi.*)
            ├── WalletTransfer.jsx          ← MODIFIED (db.wallets.update → walletApi.update)
            └── AddWallet.jsx               ← MODIFIED if still imported (db.wallets → walletApi)
```

**Files NOT touched (backend, other slices, Redux slice):**
- `src/store/slices/walletsSlice.js` — no change; existing actions work with new API shape
- `src/features/transactions/components/*.jsx` — wallet balance updates in these files stay on Dexie until Story 13.4
- `src/shared/services/db.js` — still needed for transactions, categories, profile, notifications
- `hemat-api/` — entire backend untouched

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 11, Story 11.3 (ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Strangler Fig Migration Pattern", `MIGRATED_SLICES` code example]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — PM1 (MIGRATED_SLICES enforcement), PM2 (initialBalance not in MySQL)]
- [Source: `_bmad-output/implementation-artifacts/11-2-wallets-rest-api-endpoints.md` — API response shape `{ id, name, balance, archived }`]
- [Source: `hemat/hemat/src/shared/hooks/useLoadData.js` — current Dexie load pattern (read to understand exact current state)]
- [Source: `hemat/hemat/src/features/wallets/components/WalletList.jsx` — all db.wallets calls at lines 50, 57, 85, 111]
- [Source: `hemat/hemat/src/features/wallets/components/WalletTransfer.jsx` — db.wallets.update at lines 61–66]

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 6 ACs verified: MIGRATED_SLICES pattern, walletApi service, CRUD via API, no initialBalance, 401 redirect, non-migrated slices unchanged
- WalletTransfer.jsx keeps `db` import for transactions (still on Dexie, migrated in Story 13.4)
- AddWallet.jsx confirmed orphaned — no changes needed
- Port is 3000 (not 3001 as originally specified in story)

### File List

- `hemat/hemat/.env.local` — CREATED (VITE_API_BASE_URL=http://localhost:3000)
- `hemat/hemat/.env.example` — CREATED
- `hemat/hemat/src/shared/services/walletApi.js` — CREATED
- `hemat/hemat/src/shared/hooks/useLoadData.js` — MODIFIED (MIGRATED_SLICES + walletApi import)
- `hemat/hemat/src/features/wallets/components/WalletList.jsx` — MODIFIED (db → walletApi for all wallet ops)
- `hemat/hemat/src/features/wallets/components/WalletTransfer.jsx` — MODIFIED (wallet balance updates → walletApi)
