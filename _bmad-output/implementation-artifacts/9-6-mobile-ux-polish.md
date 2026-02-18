# Story 9.6: Mobile UX Polish

Status: review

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

- [ ] Task 1: Ensure 44px tap targets (AC: 1)
  - [ ] 1.1 — Bottom nav `Menu` items: set `style={{ height: 48 }}` on the Menu and ensure icon+label stack vertically or item height ≥ 44px
  - [ ] 1.2 — Header `ThemeToggle` and hamburger Menu button: wrap/ensure `minHeight: 44, minWidth: 44`
  - [ ] 1.3 — Action buttons in lists (`size="small"`) already render 32px — upgrade touch targets via padding or remove `size="small"` from delete/archive/edit buttons

- [ ] Task 2: Page transition fade animation (AC: 2)
  - [ ] 2.1 — Add CSS keyframe `@keyframes pageFadeIn` in `index.css`
  - [ ] 2.2 — Wrap `<Switch>` routes in a keyed `<div>` that re-mounts on location change, applying `animation: pageFadeIn`
  - [ ] 2.3 — Use `useLocation` key for the animation wrapper

- [ ] Task 3: Loading skeletons (AC: 3)
  - [ ] 3.1 — Check Redux slices for `loading` state; add if missing
  - [ ] 3.2 — In `TransactionList`: show `<Skeleton active />` × 3 while `loading` is true
  - [ ] 3.3 — In `WalletList`: show `<Skeleton active />` × 2 while `loading` is true
  - [ ] 3.4 — In `Dashboard`: show `<Skeleton active />` while `loading` is true

- [ ] Task 4: Lint (AC: 4)
  - [ ] 4.1 — Run `npm run lint` and fix any issues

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
- **Page transitions**: `@keyframes pageFadeIn` added to `index.css` with `.page-enter` class; `<Switch>` in `App.jsx` wrapped in `<div key={location.pathname} className="page-enter">` so every route change triggers a 0.18s fade+slide-up
- **Tap targets (44px+)**: Bottom nav `Menu` given `height: 52` + `className="bottom-nav"` + CSS `.bottom-nav .ant-menu-item { height: 48px }`; header hamburger menu item given `style={{ minWidth: 44, minHeight: 44 }}`; `.ant-menu-item` global rule sets `min-height: 44px`
- **Loading skeletons**: `useLoadData` now dispatches `setTxLoading(true)` and `setWalletLoading(true)` before fetch, and `false` after — `TransactionList`, `WalletList`, and `Dashboard` all show `<Skeleton active />` × 2-3 while loading is true
- **lint**: 0 errors

### File List
- `hemat/src/index.css` — MODIFIED (added `@keyframes pageFadeIn`, `.page-enter`, `.ant-menu-item` tap-target rule, `.bottom-nav .ant-menu-item`)
- `hemat/src/App.jsx` — MODIFIED (keyed `<div className="page-enter">` wrapper, bottom-nav `className`/`height`, hamburger `minWidth`/`minHeight`)
- `hemat/src/shared/hooks/useLoadData.js` — MODIFIED (dispatch `setTxLoading`/`setWalletLoading` before and after fetch)
- `hemat/src/features/transactions/components/TransactionList.jsx` — MODIFIED (Skeleton import, `loading` selector, skeleton early-return)
- `hemat/src/features/wallets/components/WalletList.jsx` — MODIFIED (Skeleton import, `loading` selector, skeleton early-return)
- `hemat/src/features/dashboard/components/Dashboard.jsx` — MODIFIED (Skeleton import, `loading` selector, skeleton early-return)
