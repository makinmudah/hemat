# Story 7.3: Streak Reminder Notifications

Status: review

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

- [ ] Task 1: Create `useStreakReminder` hook (AC: 1, 2, 4, 5)
  - [ ] 1.1 — Check if any transaction exists for today's date
  - [ ] 1.2 — Check if streak reminders are enabled (`profile.notificationPrefs.streakReminders`)
  - [ ] 1.3 — Check if a streak reminder already exists for today (query IndexedDB)
  - [ ] 1.4 — If all conditions met, create notification and persist

- [ ] Task 2: Integrate hook in App.jsx (AC: 1)
  - [ ] 2.1 — Import and call `useStreakReminder()` in App component

- [ ] Task 3: Lint (AC: 6)
  - [ ] 3.1 — Run `npm run lint` and fix any issues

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
- **useStreakReminder hook**: Checks if any transaction exists for today's date; if not, checks if streak reminders are enabled in profile; checks if a streak reminder already exists for today; if all conditions met, creates notification with `type: 'streak'`
- **Duplicate prevention**: Queries IndexedDB for existing streak notifications created today before creating new one
- **Settings integration**: Respects `profile.notificationPrefs.streakReminders` toggle (already implemented in Story 8.1)
- **App.jsx integration**: Added `useStreakReminder()` call in App component alongside `useBudgetAlerts()`
- **lint**: 0 errors

### File List
- `hemat/src/shared/hooks/useStreakReminder.js` — CREATED
- `hemat/src/App.jsx` — MODIFIED (added useStreakReminder call)
