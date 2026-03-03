# Story 9.6: Mobile UX Polish

Status: done

## Story

As a user,
I want the app to feel smooth and responsive on mobile,
so that using it is a pleasant experience.

## Acceptance Criteria

1. **AC1** — All tap targets (bottom nav items, header buttons, action buttons) are at minimum 44px in height/width.
2. **AC2** — Page transitions have a smooth fade animation when navigating between routes.
3. **AC3** — Lists show a `Skeleton` loading state while data is being fetched (Redux `loading` flag).
4. **AC4** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Ensure 44px tap targets (AC: 1)
  - [x] 1.1 — Bottom nav uses `<Button>` elements (not Menu) each with `minWidth: 44, minHeight: 44`
  - [x] 1.2 — Header `ThemeToggle` and hamburger button have `minWidth: 44, minHeight: 44`
  - [x] 1.3 — Action buttons in WalletList and CategoryList given `style={{ minWidth: 44, minHeight: 44 }}`

- [x] Task 2: Page transition fade animation (AC: 2)
  - [x] 2.1 — `@keyframes pageFadeIn` added to `index.css`
  - [x] 2.2 — `<Switch>` wrapped in `<div key={location.pathname} className="page-enter">` in both layouts
  - [x] 2.3 — `useLocation` key used for animation wrapper

- [x] Task 3: Loading skeletons (AC: 3)
  - [x] 3.1 — Redux slices confirmed to have `loading: false` initial state and `setLoading` action
  - [x] 3.2 — `TransactionList`: shows `<Skeleton active />` × 3 while loading
  - [x] 3.3 — `WalletList`: shows `<Skeleton active />` × 2 while loading
  - [x] 3.4 — `Dashboard`: shows `<Skeleton active />` × 3 while loading

- [x] Task 4: Lint (AC: 4)
  - [x] 4.1 — `npm run lint` passes 0 errors

## Dev Notes

### Tap Target 44px Pattern
Per Apple HIG and WCAG 2.5.5: minimum 44×44px for all interactive elements.
- antd `Button` default height = 32px. Use `style={{ minHeight: 44, minWidth: 44 }}` or switch to default (non-small) size.
- Bottom nav `Menu` in horizontal mode: items are already ~48px tall with antd defaults when label is shown.
- Header controls: wrap in `<div style={{ display: 'flex', alignItems: 'center' }}>` with min size.

### Page Transition Pattern (no extra deps)
```css
/* index.css */
@keyframes pageFadeIn {
  from { opacity: 0; transform: translateY(6px); }
  to   { opacity: 1; transform: translateY(0); }
}
.page-enter {
  animation: pageFadeIn 0.2s ease-out;
}
```
```jsx
// In AppLayout — wrap Content children with a keyed div
const location = useLocation();
// ...
<div key={location.pathname} className="page-enter">
  <Switch>...</Switch>
</div>
```

### Loading State Check
Check `state.transactions.loading`, `state.wallets.loading`, `state.categories.loading` — if not present in slice, add `loading: false` initial state and set in pending/fulfilled reducers (or use `useLoadData` hook status).

### Files to Modify
| File | Action |
|------|--------|
| `src/index.css` | ADD `@keyframes pageFadeIn` and `.page-enter` |
| `src/App.jsx` | ADD keyed wrapper div for transitions; adjust header control tap targets |
| `src/features/transactions/components/TransactionList.jsx` | ADD Skeleton loading state |
| `src/features/wallets/components/WalletList.jsx` | ADD Skeleton loading state |
| `src/features/dashboard/components/Dashboard.jsx` | ADD Skeleton loading state |
| Redux slices (if needed) | ADD `loading` state |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 9.6]
- [Source: hemat/src/App.jsx]
- [Source: hemat/src/index.css]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- **Page transitions**: `@keyframes pageFadeIn` added to `index.css` with `.page-enter` class (0.18s); `<Switch>` in `App.jsx` wrapped in `<div key={location.pathname} className="page-enter">` in both Desktop and Mobile layouts
- **Tap targets (44px+)**: Bottom nav uses `<Button>` elements each with `minWidth: 44, minHeight: 44`; header ThemeToggle and hamburger button have `minWidth: 44, minHeight: 44`; action buttons in WalletList and CategoryList given `style={{ minWidth: 44, minHeight: 44 }}` (code review fix)
- **Loading skeletons**: `useLoadData` dispatches `setTxLoading(true)` and `setWalletLoading(true)` before fetch; `TransactionList`, `WalletList`, and `Dashboard` all show `<Skeleton active />` × 2-3 while loading is true
- **lint**: 0 errors

### File List
- `hemat/src/index.css` — MODIFIED (added `@keyframes pageFadeIn`, `.page-enter`, `.ant-menu-item` tap-target rule)
- `hemat/src/App.jsx` — MODIFIED (keyed `<div className="page-enter">` wrapper in both layouts, bottom-nav `<Button>` elements with `minWidth`/`minHeight`, hamburger `minWidth`/`minHeight`)
- `hemat/src/shared/hooks/useLoadData.js` — MODIFIED (dispatch `setTxLoading`/`setWalletLoading` before and after fetch)
- `hemat/src/features/transactions/components/TransactionList.jsx` — MODIFIED (Skeleton import, `loading` selector, skeleton early-return)
- `hemat/src/features/wallets/components/WalletList.jsx` — MODIFIED (Skeleton import, `loading` selector, skeleton early-return); MODIFIED in code review (`minWidth`/`minHeight` on action buttons, `aria-label` on archive/delete)
- `hemat/src/features/dashboard/components/Dashboard.jsx` — MODIFIED (Skeleton import, `loading` selector, skeleton early-return)
- `hemat/src/features/categories/components/CategoryList.jsx` — MODIFIED in code review (`minWidth`/`minHeight` on all action buttons in both expense and income sections)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 4 tasks `[ ]` → `[x]` (story file)
- [H2 FIXED] Added `style={{ minWidth: 44, minHeight: 44 }}` to all `size="small"` action buttons in `WalletList.jsx` (edit/archive/delete) and `CategoryList.jsx` (edit/archive/delete × 2 sections) — AC1 now fully satisfied
- [L1 FIXED] Updated completion notes — corrected stale "Bottom nav Menu" description to reflect actual `<Button>`-in-`<nav>` implementation
- [L2 NOTED] `.page-enter` animation uses 0.18s (not 0.2s from Dev Notes) — functionally fine, 0.18s retained
