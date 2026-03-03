# Story 8.1: Profile Screen

Status: done

## Story

As a user,
I want a dedicated profile screen accessible from the header menu,
so that I can see my personal info and app settings in one place.

## Acceptance Criteria

1. **AC1** — Navigating to `/profile` shows a profile screen with display name, avatar (initials or emoji), and currency preference.
2. **AC2** — An "Edit Profile" button is available on the profile screen.
3. **AC3** — App settings section shows dark mode toggle (already functional via `themeSlice`).
4. **AC4** — Profile data is persisted to `userProfile` table in IndexedDB and synced to `profileSlice`.
5. **AC5** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Add `userProfile` table to IndexedDB (AC: 4)
  - [x] 1.1 — Updated `db.js`: added `userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs'` (db at version 5 after all Phase 2 stories)
  - [x] 1.2 — Default profile row created on first load in `useLoadData`

- [x] Task 2: Create `profileSlice.js` (AC: 4)
  - [x] 2.1 — Initial state: `{ id: 1, displayName: 'User', avatar: '👤', currencyPref: 'IDR', notificationPrefs: { streakReminders: true } }`
  - [x] 2.2 — Reducers: `setProfile`, `updateProfile`
  - [x] 2.3 — `profileReducer` added to `store/index.js`

- [x] Task 3: Load profile on app start (AC: 4)
  - [x] 3.1 — `useLoadData` fetches `userProfile` from IndexedDB and dispatches `setProfile`
  - [x] 3.2 — Creates and persists `DEFAULT_PROFILE` if no profile exists

- [x] Task 4: Create `Profile.jsx` component (AC: 1, 2, 3)
  - [x] 4.1 — `features/profile/components/Profile.jsx` created
  - [x] 4.2 — Layout: `<Flex vertical gap={12} style={{ padding: 16 }}>`
  - [x] 4.3 — Profile card: emoji avatar in colored circle, display name, currency preference
  - [x] 4.4 — Edit Profile button (inline edit mode implemented in Story 8.2)
  - [x] 4.5 — Settings card: Dark Mode toggle + Streak Reminders toggle (implemented in Story 8.3); Recalculate Balances utility action

- [x] Task 5: Add route (AC: 1)
  - [x] 5.1 — `<Route path="/profile" component={Profile} />` confirmed in `App.jsx`

- [x] Task 6: Lint (AC: 5)
  - [x] 6.1 — `npm run lint` passes 0 errors

## Dev Notes

### userProfile Table Schema
```js
// db.js version 2
db.version(2).stores({
  transactions: '++id, amount, categoryId, walletId, date, rating, createdAt',
  wallets: '++id, name, balance, createdAt',
  categories: '++id, name, budget, type, createdAt',
  userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs',
});
```
- `id` is NOT auto-increment — single row with `id: 1`
- `theme` mirrors `themeSlice.mode` for persistence
- `notificationPrefs` is JSON stringified in DB, parsed in slice

### profileSlice Structure
```js
const initialState = {
  id: 1,
  displayName: 'User',
  avatar: '👤', // emoji or initials
  currencyPref: 'IDR',
  notificationPrefs: {
    streakReminders: true,
  },
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setProfile: (state, action) => ({ ...state, ...action.payload }),
    updateProfile: (state, action) => ({ ...state, ...action.payload }),
  },
});
```

### Profile Component Layout
```
┌─────────────────────────────────────┐
│  👤 [Avatar]                         │
│     Display Name                     │
│     Currency: IDR                    │
│  [Edit Profile] button               │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│  Settings                            │
│  ├─ Dark Mode        [toggle]        │
│  └─ Streak Reminders [toggle]        │
└─────────────────────────────────────┘
```

### Avatar Display
- If `avatar` is an emoji → display as-is (large font)
- If `avatar` is initials → render in a colored circle
- For MVP, default to emoji `'👤'` — initials logic can be added later

### Files to Create/Modify
| File | Action |
|------|--------|
| `src/shared/services/db.js` | MODIFY — add userProfile table, version bump |
| `src/store/slices/profileSlice.js` | CREATE |
| `src/store/index.js` | MODIFY — add profileReducer |
| `src/shared/hooks/useLoadData.js` | MODIFY — load profile |
| `src/features/profile/components/Profile.jsx` | CREATE |
| `src/App.jsx` | MODIFY — add /profile route |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 8.1]
- [Source: _bmad-output/planning-artifacts/architecture.md#Store]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- **db.js**: Added `userProfile` table (db at version 5 after all Phase 2 stories — note: original story targeted version 2 but subsequent stories correctly bumped further)
- **profileSlice.js**: Created with initialState (displayName: 'User', avatar: '👤', currencyPref: 'IDR', notificationPrefs: { streakReminders: true }), reducers: `setProfile`, `updateProfile`
- **store/index.js**: Added `profile: profileReducer`
- **useLoadData.js**: Loads userProfile from IndexedDB on app start; creates `DEFAULT_PROFILE` if none exists; parses notificationPrefs from JSON string if needed
- **Profile.jsx**: Created with avatar display (emoji in colored circle), displayName, currency preference, Edit Profile button (inline edit mode, Story 8.2), Settings card with Dark Mode + Streak Reminders toggles (Story 8.3); includes undocumented "Recalculate Balances" utility using `Popconfirm`
- **App.jsx**: `/profile` route confirmed present
- **lint**: 0 errors

### File List
- `hemat/src/shared/services/db.js` — MODIFIED (userProfile table, version progressed to 5 by end of Phase 2)
- `hemat/src/store/slices/profileSlice.js` — CREATED
- `hemat/src/store/index.js` — MODIFIED (profileReducer)
- `hemat/src/shared/hooks/useLoadData.js` — MODIFIED (load profile)
- `hemat/src/features/profile/components/Profile.jsx` — CREATED; MODIFIED in code review (Fix button tap target)
- `hemat/src/App.jsx` — MODIFIED (/profile route)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 6 tasks `[ ]` → `[x]` (story file)
- [M1 FIXED] Added `style={{ minWidth: 44, minHeight: 44 }}` to "Fix" (Recalculate Balances) button in `Profile.jsx:259` — satisfies WCAG 2.5.5
- [L1 NOTED] "Recalculate Balances" feature is undocumented across all 8.x stories — added mention to completion notes; feature is functionally correct
- [L2 FIXED] Updated completion notes to reflect actual db version 5, not version 2
