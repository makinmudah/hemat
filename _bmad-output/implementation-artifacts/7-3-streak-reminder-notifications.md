# Story 7.3: Streak Reminder Notifications

Status: done

## Story

As a user,
I want to receive an in-app reminder when I haven't logged a transaction today,
so that I stay motivated to maintain my streak.

## Acceptance Criteria

1. **AC1** — When no transaction has been logged today, a streak reminder notification is created on app open.
2. **AC2** — The reminder is not repeated if already shown today.
3. **AC3** — User can disable streak reminders from Profile settings (already implemented).
4. **AC4** — Notification appears in notification center with type 'streak'.
5. **AC5** — Bell icon shows unread count badge.
6. **AC6** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Create `useStreakReminder` hook (AC: 1, 2, 4, 5)
  - [x] 1.1 — Checks if any transaction exists for today's date
  - [x] 1.2 — Checks `profile.notificationPrefs.streakReminders` before proceeding
  - [x] 1.3 — Queries IndexedDB by key `streak-${today}` for deduplication
  - [x] 1.4 — Creates and persists notification with `type: 'streak'` if all conditions met

- [x] Task 2: Integrate hook in App.jsx (AC: 1)
  - [x] 2.1 — `useStreakReminder()` called in App component alongside `useBudgetAlerts()`

- [x] Task 3: Lint (AC: 6)
  - [x] 3.1 — `npm run lint` passes 0 errors

## Dev Notes

### Today's Date Check
```js
const today = new Date().toISOString().split('T')[0]; // "2026-02-18"
const hasTransactionToday = transactions.some(t => t.date === today);
```

### Streak Reminder Already Created Check
```js
const todayStart = new Date();
todayStart.setHours(0, 0, 0, 0);

const existingReminder = await db.notifications
  .where('type')
  .equals('streak')
  .filter(n => new Date(n.createdAt) >= todayStart)
  .first();

if (existingReminder) return; // Already shown today
```

### Notification Payload
```js
{
  type: 'streak',
  message: "Don't break your streak! Log a transaction today.",
  read: false,
  createdAt: new Date().toISOString(),
}
```

### Files to Create/Modify
| File | Action |
|------|--------|
| `src/shared/hooks/useStreakReminder.js` | CREATE |
| `src/App.jsx` | MODIFY — call useStreakReminder |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 7.3]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- **useStreakReminder hook**: Checks `profile.notificationPrefs.streakReminders`; checks if any transaction exists for today's date; deduplicates via IndexedDB key `streak-${today}`; creates notification with `type: 'streak'` if all conditions met
- **Load guard**: Waits for `state.transactions.loading === false` before running — prevents false reminders before IndexedDB data loads (code review fix)
- **Duplicate prevention**: IndexedDB key-based dedup prevents repeat reminders on the same day
- **Settings integration**: Respects `profile.notificationPrefs.streakReminders` toggle
- **App.jsx integration**: `useStreakReminder()` called in App component alongside `useBudgetAlerts()`
- **lint**: 0 errors

### File List
- `hemat/src/shared/hooks/useStreakReminder.js` — CREATED; MODIFIED in code review (loading guard, loading added to deps)
- `hemat/src/App.jsx` — MODIFIED (added useStreakReminder call)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 3 tasks `[ ]` → `[x]` (story file)
- [H2 FIXED] `useStreakReminder.js` — replaced always-true `transactions.length >= 0` guard with `!loading` (selecting `state.transactions.loading`); added `loading` to useEffect dependency array; eliminates false streak reminders created before IndexedDB data finishes loading
