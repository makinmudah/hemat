# Story 8.1: Profile Screen

Status: review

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

- [ ] Task 1: Add `userProfile` table to IndexedDB (AC: 4)
  - [ ] 1.1 — Update `db.js`: bump version to 2, add `userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs'`
  - [ ] 1.2 — Add default profile row on first load if not exists

- [ ] Task 2: Create `profileSlice.js` (AC: 4)
  - [ ] 2.1 — Initial state: `{ id: 1, displayName: 'User', avatar: '👤', currencyPref: 'IDR', notificationPrefs: { streakReminders: true } }`
  - [ ] 2.2 — Reducers: `setProfile`, `updateProfile`
  - [ ] 2.3 — Add `profileReducer` to `store/index.js`

- [ ] Task 3: Load profile on app start (AC: 4)
  - [ ] 3.1 — Update `useLoadData` to fetch `userProfile` from IndexedDB and dispatch `setProfile`
  - [ ] 3.2 — If no profile exists, create default and persist

- [ ] Task 4: Create `Profile.jsx` component (AC: 1, 2, 3)
  - [ ] 4.1 — Create `features/profile/components/Profile.jsx`
  - [ ] 4.2 — Layout: `<Flex vertical gap={12} style={{ padding: 16 }}>`
  - [ ] 4.3 — Profile card: avatar (large emoji or initials circle), display name, currency preference
  - [ ] 4.4 — Edit Profile button (navigate to `/profile/edit` or open modal — placeholder for Story 8.2)
  - [ ] 4.5 — Settings card: Dark Mode toggle (read/write `themeSlice`), Notification preferences (placeholder for Story 8.3)

- [ ] Task 5: Add route (AC: 1)
  - [ ] 5.1 — Add `<Route path="/profile" component={Profile} />` in `App.jsx`

- [ ] Task 6: Lint (AC: 5)
  - [ ] 6.1 — Run `npm run lint` and fix any issues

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
- **db.js**: Bumped version to 2, added `userProfile` table with id, displayName, avatar, currencyPref, theme, notificationPrefs
- **profileSlice.js**: Created with initialState (displayName: 'User', avatar: '👤', currencyPref: 'IDR', notificationPrefs: { streakReminders: true }), reducers: `setProfile`, `updateProfile`
- **store/index.js**: Added `profile: profileReducer`
- **useLoadData.js**: Loads userProfile from IndexedDB on app start; creates default profile if none exists; parses notificationPrefs from JSON string if needed
- **Profile.jsx**: Created with avatar display (emoji in colored circle), displayName, currency preference, Edit Profile button (placeholder for Story 8.2), Settings card with Dark Mode toggle (syncs with themeSlice) and Streak Reminders toggle (syncs with profileSlice)
- **App.jsx**: Added `/profile` route
- **lint**: 0 errors

### File List
- `hemat/src/shared/services/db.js` — MODIFIED (version 2, userProfile table)
- `hemat/src/store/slices/profileSlice.js` — CREATED
- `hemat/src/store/index.js` — MODIFIED (profileReducer)
- `hemat/src/shared/hooks/useLoadData.js` — MODIFIED (load profile)
- `hemat/src/features/profile/components/Profile.jsx` — CREATED
- `hemat/src/App.jsx` — MODIFIED (/profile route)
