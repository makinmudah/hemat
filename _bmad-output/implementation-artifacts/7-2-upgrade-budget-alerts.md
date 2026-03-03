# Story 7.2: Upgrade Budget Alerts

Status: done

## Story

As a user,
I want budget threshold alerts to appear in the notification center,
so that I have a persistent record of all budget warnings.

## Acceptance Criteria

1. **AC1** — When a category reaches 75%, 90%, or 100%+ of its budget, a notification record is created.
2. **AC2** — Notification is stored in `notificationsSlice` and IndexedDB `notifications` table.
3. **AC3** — Notification appears in the notification center with type 'budget'.
4. **AC4** — Bell icon shows unread count badge when new budget notifications exist.
5. **AC5** — Transient Ant Design notification is also shown for immediate feedback (existing behavior).
6. **AC6** — Duplicate notifications for the same threshold are prevented (one per category per threshold).
7. **AC7** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Track alert thresholds to prevent duplicates (AC: 6)
  - [x] 1.1 — Uses `existingKeys` Set built from IndexedDB `budget` notifications on each run
  - [x] 1.2 — Key format: `budget-${categoryId}-${threshold}` (e.g., "budget-1-75") — namespaced for clarity

- [x] Task 2: Create notifications on threshold breach (AC: 1, 2, 3, 4)
  - [x] 2.1 — `addNotification` imported from notificationsSlice; `db` from services
  - [x] 2.2 — On breach: persists to `db.notifications.add`, dispatches `addNotification`
  - [x] 2.3 — Transient Ant Design `notification.error/warning/info` shown for immediate feedback

- [x] Task 3: Lint (AC: 7)
  - [x] 3.1 — `npm run lint` passes 0 errors

## Dev Notes

### Threshold Tracking Pattern
```js
// Use a ref to persist across renders
const alertedRef = useRef(new Set());

// Check if already alerted
const alertKey = `${category.id}-${threshold}`;
if (alertedRef.current.has(alertKey)) return;

// Mark as alerted
alertedRef.current.add(alertKey);
```

### Notification Payload
```js
{
  type: 'budget',
  message: `${category.name}: ${percentage.toFixed(0)}% of budget used`,
  read: false,
  createdAt: new Date().toISOString(),
}
```

### Budget Thresholds
- 75%: Info-level notification
- 90%: Warning-level notification
- 100%+: Error-level notification

### Files to Modify
| File | Action |
|------|--------|
| `src/shared/hooks/useBudgetAlerts.js` | MODIFY — create notification records |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 7.2]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- **Threshold tracking**: Uses `existingKeys` Set (built from IndexedDB `budget` notifications) for cross-session deduplication; key format `budget-${categoryId}-${threshold}`
- **Notification creation**: On 75%/90%/100% threshold breach, creates record with `type: 'budget'`, `key` for dedup; saves to IndexedDB, dispatches `addNotification`
- **Spend scope**: Uses `thisMonthTransactions` for accurate monthly budget comparisons (code review fix)
- **Immediate feedback**: Transient Ant Design `notification.info/warning/error` still shown for immediate visibility
- **Duplicate prevention**: `existingKeys` Set prevents re-alerting same category+threshold across sessions
- **lint**: 0 errors

### File List
- `hemat/src/shared/hooks/useBudgetAlerts.js` — MODIFIED (notification persistence); MODIFIED in code review (thisMonth spend scope)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 3 tasks `[ ]` → `[x]` (story file)
- [M1 FIXED] `useBudgetAlerts.js` — added `thisMonthTransactions` filter; budget alerts now compare monthly spend against monthly budget instead of all-time cumulative spend
