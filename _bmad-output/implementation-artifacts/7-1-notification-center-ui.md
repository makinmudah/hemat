# Story 7.1: Notification Center UI

Status: review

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

- [ ] Task 1: Add `notifications` table to IndexedDB (AC: 3)
  - [ ] 1.1 — Update `db.js`: version 3, add `notifications: '++id, type, message, read, createdAt'`

- [ ] Task 2: Create `notificationsSlice.js` (AC: 4)
  - [ ] 2.1 — Initial state: `{ items: [], unreadCount: 0 }`
  - [ ] 2.2 — Reducers: `setNotifications`, `addNotification`, `markAsRead`, `markAllAsRead`

- [ ] Task 3: Wire up store and data loading (AC: 3)
  - [ ] 3.1 — Add `notificationsReducer` to `store/index.js`
  - [ ] 3.2 — Update `useLoadData` to fetch notifications from IndexedDB

- [ ] Task 4: Add bell icon to header (AC: 1, 2)
  - [ ] 4.1 — Import `BellOutlined`, `Badge` from antd
  - [ ] 4.2 — Add bell button to header (left of menu icon) with `Badge` showing `unreadCount`
  - [ ] 4.3 — Click opens `NotificationCenter` Drawer

- [ ] Task 5: Create `NotificationCenter` component (AC: 2, 3, 4)
  - [ ] 5.1 — Create `features/notifications/components/NotificationCenter.jsx`
  - [ ] 5.2 — Drawer with title "Notifications" and "Mark all as read" button
  - [ ] 5.3 — List of notifications: type icon, message, relative timestamp, read/unread styling
  - [ ] 5.4 — Click notification to mark as read
  - [ ] 5.5 — Empty state when no notifications

- [ ] Task 6: Lint (AC: 5)
  - [ ] 6.1 — Run `npm run lint` and fix any issues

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
- **db.js**: Bumped version to 3, added `notifications` table (id, type, message, read, createdAt)
- **notificationsSlice.js**: Created with `items` array, `unreadCount`, reducers: `setNotifications`, `addNotification`, `markAsRead`, `markAllAsRead`
- **store/index.js**: Added `notifications: notificationsReducer`
- **useLoadData.js**: Loads notifications from IndexedDB on app start (orderBy createdAt desc)
- **NotificationCenter.jsx**: Created Drawer component with: list of notifications, type icons (DollarOutlined for budget, FireOutlined for streak), relative timestamps, read/unread styling (bold + left border for unread), mark as read on click, "Mark all read" button, empty state
- **App.jsx**: Added `BellOutlined` icon with `Badge` showing unread count, `NotificationCenter` Drawer
- **lint**: 0 errors

### File List
- `hemat/src/shared/services/db.js` — MODIFIED (version 3, notifications table)
- `hemat/src/store/slices/notificationsSlice.js` — CREATED
- `hemat/src/store/index.js` — MODIFIED (notificationsReducer)
- `hemat/src/shared/hooks/useLoadData.js` — MODIFIED (load notifications)
- `hemat/src/features/notifications/components/NotificationCenter.jsx` — CREATED
- `hemat/src/App.jsx` — MODIFIED (bell icon + badge, notification drawer)
