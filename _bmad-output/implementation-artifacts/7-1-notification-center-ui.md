# Story 7.1: Notification Center UI

Status: done

## Story

As a user,
I want to see a notification center with a bell icon in the app header,
so that I can review all my past alerts in one place.

## Acceptance Criteria

1. **AC1** — Bell icon visible in app header with unread count badge.
2. **AC2** — Tapping bell opens a Drawer showing list of notifications.
3. **AC3** — Each notification shows message, type (budget/streak), and timestamp.
4. **AC4** — User can mark notifications as read individually or all at once.
5. **AC5** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Add `notifications` table to IndexedDB (AC: 3)
  - [x] 1.1 — `notifications` table added to `db.js` (db at version 5 after all Phase 2 stories)

- [x] Task 2: Create `notificationsSlice.js` (AC: 4)
  - [x] 2.1 — Initial state: `{ items: [], unreadCount: 0 }`
  - [x] 2.2 — Reducers: `setNotifications`, `addNotification`, `markAsRead`, `markAllAsRead`

- [x] Task 3: Wire up store and data loading (AC: 3)
  - [x] 3.1 — `notificationsReducer` added to `store/index.js`
  - [x] 3.2 — `useLoadData` fetches notifications from IndexedDB (orderBy createdAt desc)

- [x] Task 4: Add bell icon to header (AC: 1, 2)
  - [x] 4.1 — `BellOutlined` and `Badge` imported in `App.jsx`
  - [x] 4.2 — Bell button with `Badge` showing `unreadCount` in both Desktop and Mobile layouts
  - [x] 4.3 — Click opens `NotificationCenter` Drawer

- [x] Task 5: Create `NotificationCenter` component (AC: 2, 3, 4)
  - [x] 5.1 — `features/notifications/components/NotificationCenter.jsx` created
  - [x] 5.2 — Drawer with title "Notifications" and "Mark all read" button
  - [x] 5.3 — List: type icon (DollarOutlined/FireOutlined), message, relative timestamp, read/unread styling (bold + left border)
  - [x] 5.4 — Click unread notification marks it as read
  - [x] 5.5 — Empty state via `<Empty>` component

- [x] Task 6: Lint (AC: 5)
  - [x] 6.1 — `npm run lint` passes 0 errors

## Dev Notes

### notifications Table Schema
```js
db.version(3).stores({
  // ... existing tables
  notifications: '++id, type, message, read, createdAt',
});
```
- `type`: 'budget' | 'streak'
- `read`: boolean
- `createdAt`: ISO timestamp

### notificationsSlice Structure
```js
const initialState = {
  items: [],
  unreadCount: 0,
};

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    setNotifications: (state, action) => {
      state.items = action.payload;
      state.unreadCount = action.payload.filter(n => !n.read).length;
    },
    addNotification: (state, action) => {
      state.items.unshift(action.payload);
      if (!action.payload.read) state.unreadCount += 1;
    },
    markAsRead: (state, action) => {
      const notification = state.items.find(n => n.id === action.payload);
      if (notification && !notification.read) {
        notification.read = true;
        state.unreadCount -= 1;
      }
    },
    markAllAsRead: (state) => {
      state.items.forEach(n => n.read = true);
      state.unreadCount = 0;
    },
  },
});
```

### Header Bell Icon Pattern
```jsx
<Badge count={unreadCount} size="small" offset={[-2, 2]}>
  <Button type="text" icon={<BellOutlined />} onClick={() => setNotificationDrawerOpen(true)} />
</Badge>
```

### Notification Item Layout
```
┌─────────────────────────────────────────────────────┐
│ [type icon]  Message text here...          2h ago   │
│                                              [dot]  │
└─────────────────────────────────────────────────────┘
```
- Unread: bold text, colored left border or dot indicator
- Read: normal text, muted

### Files to Create/Modify
| File | Action |
|------|--------|
| `src/shared/services/db.js` | MODIFY — add notifications table |
| `src/store/slices/notificationsSlice.js` | CREATE |
| `src/store/index.js` | MODIFY — add notificationsReducer |
| `src/shared/hooks/useLoadData.js` | MODIFY — load notifications |
| `src/features/notifications/components/NotificationCenter.jsx` | CREATE |
| `src/App.jsx` | MODIFY — bell icon + badge, notification drawer |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 7.1]
- [Source: _bmad-output/planning-artifacts/architecture.md#notifications]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- **db.js**: Added `notifications` table (db at version 5 after all Phase 2 stories)
- **notificationsSlice.js**: Created with `items` array, `unreadCount`, reducers: `setNotifications`, `addNotification`, `markAsRead`, `markAllAsRead`
- **store/index.js**: Added `notifications: notificationsReducer`
- **useLoadData.js**: Loads notifications from IndexedDB on app start (orderBy createdAt desc)
- **NotificationCenter.jsx**: Created Drawer (`width={320}`) with: list of notifications, type icons (DollarOutlined/budget, FireOutlined/streak), relative timestamps, read/unread styling (bold + left border), mark as read on click, "Mark all read" button, empty state via `<Empty>`
- **App.jsx**: `BellOutlined` + `Badge` in both Desktop and Mobile layouts; `NotificationCenter` Drawer in both layouts
- **lint**: 0 errors

### File List
- `hemat/src/shared/services/db.js` — MODIFIED (notifications table, version progressed to 5 by end of Phase 2)
- `hemat/src/store/slices/notificationsSlice.js` — CREATED
- `hemat/src/store/index.js` — MODIFIED (notificationsReducer)
- `hemat/src/shared/hooks/useLoadData.js` — MODIFIED (load notifications)
- `hemat/src/features/notifications/components/NotificationCenter.jsx` — CREATED; MODIFIED in code review (`size={320}` → `width={320}`)
- `hemat/src/App.jsx` — MODIFIED (bell icon + badge, notification drawer)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 6 tasks `[ ]` → `[x]` (story file)
- [H2 FIXED] `NotificationCenter.jsx:89` — `size={320}` → `width={320}`; `size` prop only accepts "default"|"large" string presets; Drawer now renders at the intended 320px width
- [L1 FIXED] Updated completion notes — corrected stale "version 3" to reflect actual db version 5
