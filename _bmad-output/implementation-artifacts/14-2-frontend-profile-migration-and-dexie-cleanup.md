# Story 14.2 — Frontend Profile Migration & Dexie Cleanup

## Story Information
- **Epic**: 14 — Profile API, Migration & Dexie Cleanup
- **Story ID**: 14-2
- **Status**: ready-for-dev
- **Depends on**: Story 14.1 (Profile REST API), Story 13.4 (Frontend Transactions Migration)

## User Story
As a user, I want my profile data (display name, avatar, currency preference, theme, notification preferences) persisted to the server so that my settings are available across devices and survive app reinstalls.

## Context & Background

This is the final migration story. After this story is complete:
- All data reads come from the REST API (wallets, categories, transactions, profile)
- All data writes go to the REST API
- No component inside `features/` imports `db` from Dexie
- `db.notifications` remains in `useLoadData.js` (no notification API in scope)

### What exists after Story 13.4
- `walletApi.js`, `categoryApi.js`, `transactionApi.js` — all follow the same fetch-wrapper pattern
- `MIGRATED_SLICES` in `useLoadData.js` = `['wallets', 'categories', 'transactions']`
- `Profile.jsx` still calls `db.userProfile.update()` in 3 places
- `seedData.js` still has `db.transactions.bulkPut` and `db.receiptItems.bulkPut`

### Theme persistence note
`themeSlice.js` uses `localStorage` (key `'hemat-theme-mode'`), NOT Dexie. The `theme` field is also persisted on the server via `profileApi`. Both can coexist — `localStorage` provides instant sync-free access on load; the server value is the source of truth across devices.

### `handleRecalculateBalances` removal
This Dexie-era utility in `Profile.jsx` reads `db.wallets.toArray()` and `db.transactions.toArray()` then manually recalculates balances using `initialBalance` — a field that only existed in Dexie. After migration, the server manages balances atomically. This function must be removed entirely.

---

## Tasks

### Task 1 — Create `profileApi.js`

**File**: `hemat/hemat/src/shared/services/profileApi.js` (NEW)

Follow the exact same pattern as `walletApi.js` and `categoryApi.js`:

```js
import { apiFetch } from './apiFetch';

const BASE = '/api/profile';

const profileApi = {
  get: () => apiFetch(BASE),
  update: (data) => apiFetch(BASE, { method: 'PUT', body: JSON.stringify(data) }),
};

export default profileApi;
```

---

### Task 2 — Update `useLoadData.js`

**File**: `hemat/hemat/src/shared/hooks/useLoadData.js`

**Change 1**: Add `'profile'` to `MIGRATED_SLICES`:
```js
const MIGRATED_SLICES = ['wallets', 'categories', 'transactions', 'profile'];
```

**Change 2**: Replace the `db.userProfile.get(1)` block with a `profileApi.getAll()` call.

Before (Dexie pattern):
```js
const profileData = await db.userProfile.get(1);
if (profileData) dispatch(setProfile(profileData));
```

After (API pattern):
```js
import profileApi from '../services/profileApi';
// ...
const profileData = await profileApi.get();
if (profileData) dispatch(setProfile(profileData));
```

**Note**: `db.notifications` block stays — do NOT remove it. The `db` import remains because notifications are still Dexie-only.

**Change 3**: Add `profileApi` import at the top with the other API imports.

---

### Task 3 — Migrate `Profile.jsx`

**File**: `hemat/hemat/src/features/profile/components/Profile.jsx`

**Change 1**: Add `profileApi` import; remove `db` import.

```js
import profileApi from '../../../shared/services/profileApi';
// Remove: import { db } from '../../../shared/services/db';
```

**Change 2**: Migrate `handleThemeToggle`.

Before:
```js
const handleThemeToggle = async () => {
  dispatch(toggleTheme());
  const newTheme = theme === 'light' ? 'dark' : 'light';
  await db.userProfile.update(1, { theme: newTheme });
};
```

After:
```js
const handleThemeToggle = async () => {
  dispatch(toggleTheme());
  const newTheme = theme === 'light' ? 'dark' : 'light';
  await profileApi.update({ theme: newTheme });
};
```

**Change 3**: Migrate `handleNotificationToggle`.

Before:
```js
const handleNotificationToggle = async (key, value) => {
  const newPrefs = { ...notificationPrefs, [key]: value };
  dispatch(updateProfile({ notificationPrefs: newPrefs }));
  await db.userProfile.update(1, { notificationPrefs: JSON.stringify(newPrefs) });
};
```

After:
```js
const handleNotificationToggle = async (key, value) => {
  const newPrefs = { ...notificationPrefs, [key]: value };
  dispatch(updateProfile({ notificationPrefs: newPrefs }));
  await profileApi.update({ notificationPrefs: newPrefs });
};
```

Note: Remove `JSON.stringify()` — the API accepts a plain object; the backend's `DataTypes.JSON` handles serialization.

**Change 4**: Migrate `saveEdit`.

Before:
```js
const saveEdit = async () => {
  const updated = { displayName: editName, avatar: editAvatar, currencyPref: editCurrency };
  dispatch(updateProfile(updated));
  await db.userProfile.update(1, updated);
  setIsEditing(false);
};
```

After:
```js
const saveEdit = async () => {
  const updated = { displayName: editName, avatar: editAvatar, currencyPref: editCurrency };
  dispatch(updateProfile(updated));
  await profileApi.update(updated);
  setIsEditing(false);
};
```

**Change 5**: Remove `handleRecalculateBalances` entirely — the function definition, any `onClick` bindings, and the UI button/element that calls it.

This function uses `db.wallets.toArray()` and `db.transactions.toArray()` plus `initialBalance` (Dexie-era field that does not exist on the server). Post-migration, the server manages balances atomically — there is no valid client-side recalculation.

---

### Task 4 — Clean up `seedData.js`

**File**: `hemat/hemat/src/shared/services/seedData.js`

Remove `db.transactions.bulkPut(sampleTransactions)` and `db.receiptItems.bulkPut(sampleReceiptItems)` and any associated sample data arrays (`sampleTransactions`, `sampleReceiptItems`) that are no longer needed.

If the seed function becomes empty or only seeds wallet/category data that is also migrated, consider adding a comment or guard:
```js
// seedData is for development only. Transactions and profile are now seeded server-side.
// This function may be a no-op if all tables have migrated to the REST API.
```

Do NOT remove `sampleWallets` or `sampleCategories` if they are still referenced elsewhere — check first.

---

## Acceptance Criteria

1. `profileApi.js` exists at `src/shared/services/profileApi.js` with `get` and `update` methods.
2. `useLoadData.js` has `MIGRATED_SLICES = ['wallets', 'categories', 'transactions', 'profile']` and loads profile data from the API.
3. `Profile.jsx` has no `import { db }` statement.
4. All three handlers in `Profile.jsx` (`handleThemeToggle`, `handleNotificationToggle`, `saveEdit`) call `profileApi.update()` instead of `db.userProfile.update()`.
5. `handleRecalculateBalances` is fully removed from `Profile.jsx` (function + UI element).
6. `seedData.js` no longer calls `db.transactions.bulkPut` or `db.receiptItems.bulkPut`.
7. No file inside any `features/` directory imports `{ db }` from Dexie.
8. `db.notifications` block in `useLoadData.js` is unchanged.
9. `themeSlice.js` is unchanged.

---

## Implementation Notes

### API error handling
Each `profileApi.update()` call is fire-and-forget in the handlers (optimistic dispatch happens first). If the API call fails, the Redux state is already updated but the server is not. For this migration story, that is acceptable — add try/catch to log errors but do not revert Redux state (matching the pattern in the other migrated components).

### `if (!result) return` guard
Add this guard after each `profileApi` call, same as other API service calls, to handle 401 redirect (where `apiFetch` returns `null`):
```js
const result = await profileApi.update({ theme: newTheme });
if (!result) return;
```

### Verifying no Dexie in `features/`
After implementation, run a grep to confirm:
```
grep -r "import.*db.*from" src/features/
```
Expected: zero results.

### `useLoadData.js` — `db` import stays
The `db` import in `useLoadData.js` cannot be removed because `db.notifications` is still used. This is expected and correct.

---

## Files Modified

| File | Change |
|------|--------|
| `src/shared/services/profileApi.js` | NEW — profile API service |
| `src/shared/hooks/useLoadData.js` | Add `'profile'` to MIGRATED_SLICES; replace `db.userProfile.get()` with `profileApi.get()` |
| `src/features/profile/components/Profile.jsx` | Replace 3 `db.userProfile.update()` with `profileApi.update()`; remove `handleRecalculateBalances` |
| `src/shared/services/seedData.js` | Remove `db.transactions.bulkPut` and `db.receiptItems.bulkPut` |
