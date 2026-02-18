# Story 7.2: Upgrade Budget Alerts

Status: review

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

- [ ] Task 1: Track alert thresholds to prevent duplicates (AC: 6)
  - [ ] 1.1 — Add `alertedThresholds` Map or Set to track which alerts have fired
  - [ ] 1.2 — Key format: `${categoryId}-${threshold}` (e.g., "1-75", "1-90", "1-100")

- [ ] Task 2: Create notifications on threshold breach (AC: 1, 2, 3, 4)
  - [ ] 2.1 — Import `addNotification` from notificationsSlice and `db` from services
  - [ ] 2.2 — On threshold breach: dispatch `addNotification`, persist to `db.notifications.add`
  - [ ] 2.3 — Keep existing Ant Design `notification.error/warning/info` for immediate feedback

- [ ] Task 3: Lint (AC: 7)
  - [ ] 3.1 — Run `npm run lint` and fix any issues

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
- **Threshold tracking**: Added `alertedRef` (useRef with Set) to track which category+threshold combinations have been alerted; key format `budget-${categoryId}-${threshold}`
- **Notification creation**: On 75%/90%/100% threshold breach, creates notification record with `type: 'budget'`, saves to IndexedDB via `db.notifications.add()`, dispatches `addNotification` to Redux
- **Immediate feedback**: Still shows transient Ant Design `notification.info/warning/error` for immediate visibility
- **Duplicate prevention**: Alerts only fire once per category per threshold per app session
- **lint**: 0 errors

### File List
- `hemat/src/shared/hooks/useBudgetAlerts.js` — MODIFIED (added notification persistence)
