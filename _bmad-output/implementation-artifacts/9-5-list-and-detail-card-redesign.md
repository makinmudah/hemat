# Story 9.5: List & Detail Card Redesign

Status: done

## Story

As a user,
I want transaction list items, wallet cards, and category cards to have a cleaner, more readable design,
so that I can scan information quickly on any screen.

## Acceptance Criteria

1. **AC1** — `TransactionList`: filter/sort controls moved into a collapsible `<Flex vertical gap={8}>` section above the list (no wrapping Card). Each transaction row is a styled Card with: colored left-border accent (success/error), notes bold, category·wallet+date subtitle, star rating, amount right-aligned.
2. **AC2** — `TransactionDetail`: redesigned with a hero amount block at top (large colored amount, type badge), then detail rows using a consistent label/value pattern, edit mode uses `Input.TextArea` from antd (not raw `<textarea>`).
3. **AC3** — `WalletList`: each wallet row shows name, balance (right, large, colored primary), transaction count tag, and action buttons — row has no bottom border on the last item.
4. **AC4** — `CategoryList`: expense category rows show name, budget progress bar, spent/budget amounts — income rows show name and tx count — last row in each section has no bottom border.
5. **AC5** — All spacing uses `padding: 16` on page wrappers and `Flex vertical gap={12}` between cards.
6. **AC6** — All colors via `token.*` from `theme.useToken()` — no hardcoded hex values.
7. **AC7** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Redesign `TransactionList` (AC: 1, 5, 6)
  - [x] 1.1 — Replace page wrapper `<div style={{ padding: '0 16px' }}>` with `<Flex vertical gap={12} style={{ padding: 16 }}>`
  - [x] 1.2 — Move filter/sort controls out of the wrapping Card into a plain `<Card styles={{ body: { padding: '12px 16px' } }}>`
  - [x] 1.3 — Each transaction: `<Card styles={{ body: { padding: '12px 16px' } }} style={{ borderLeft: \`4px solid ${token.colorSuccess|colorError}\`, cursor: 'pointer' }}`
  - [x] 1.4 — Layout inside row: left = notes (strong) + category·wallet (secondary, 12px) + date (secondary, 11px) + Rate; right = signed amount (colorSuccess/colorError, 15px bold)
  - [x] 1.5 — Remove `size="small"` from transaction Cards — use `styles.body` padding instead

- [x] Task 2: Redesign `TransactionDetail` (AC: 2, 6)
  - [x] 2.1 — Hero amount block: full-width `<Card style={{ borderLeft: \`4px solid ${color}\`, background: token.colorFillQuaternary }}>` with large amount (28px bold) and a `<Tag color="success|error">Income|Expense</Tag>`
  - [x] 2.2 — Detail rows: use `<Flex vertical gap={16}>` with each row as `<div><Text type="secondary" style={{ fontSize: 12 }}>Label</Text><Text style={{ fontSize: 15 }}>Value</Text></div>`
  - [x] 2.3 — Replace raw `<textarea>` with `<Input.TextArea rows={3} />` from antd
  - [x] 2.4 — Action buttons: `<Flex gap={8}>` at bottom, keep existing Edit/Save/Cancel/Delete logic

- [x] Task 3: Redesign `WalletList` rows (AC: 3, 5, 6)
  - [x] 3.1 — Wrap page in `<Flex vertical gap={12} style={{ padding: 16 }}>`
  - [x] 3.2 — Each wallet row: name (strong) left, balance (strong, colorPrimary, 16px) right; tx count Tag below name; action buttons in a `Flex gap={4}`
  - [x] 3.3 — No border on last wallet row (use `index` check)
  - [x] 3.4 — Add/Transfer buttons in a `<Flex gap={8} style={{ marginBottom: 12 }}>`

- [x] Task 4: Redesign `CategoryList` rows (AC: 4, 5, 6)
  - [x] 4.1 — Wrap page in `<Flex vertical gap={12} style={{ padding: 16 }}>`
  - [x] 4.2 — Expense rows: name + tx tag left, action buttons right; budget progress bar + spent text below (full width)
  - [x] 4.3 — Income rows: name + tx tag left, action buttons right
  - [x] 4.4 — No border on last row of each section (use `index` check)
  - [x] 4.5 — Move "Add Category" button into a top `<Card>` header area or as card `extra`

- [x] Task 5: Lint (AC: 7)
  - [x] 5.1 — Run `npm run lint` and fix any issues

## Dev Notes

### Key Patterns from Story 9.4
- `<Flex vertical gap={12} style={{ padding: 16 }}>` — page wrapper pattern
- `styles={{ body: { padding: '12px 16px' } }}` — antd v6 Card body padding (NOT `bodyStyle`)
- `token.colorBorderSecondary` — divider borders
- `isLast` pattern for no-border on last row
- `token.colorPrimary`, `token.colorSuccess`, `token.colorError` — all available via `theme.useToken()`

### TransactionList — Left Border Color Logic
```jsx
const isIncome = getCategoryType(item.categoryId) === 'income';
// Card style:
style={{ borderLeft: `4px solid ${isIncome ? token.colorSuccess : token.colorError}`, cursor: 'pointer' }}
```

### TransactionDetail — antd Input.TextArea
```jsx
import { Card, Button, Rate, message, Modal, Typography, Row, Col, theme, Input, Tag } from 'antd';
// In edit mode:
<Input.TextArea rows={3} value={editedNotes} onChange={(e) => setEditedNotes(e.target.value)} />
```
- `Input` is already available in antd — just add to import
- `Tag` for income/expense type badge

### WalletList — Balance Color
Use `token.colorPrimary` for the balance amount — it's a neutral financial value (not income/expense).

### CategoryList — Last Row Pattern
```jsx
activeExpenseCategories.map((item, index) => {
  const isLast = index === activeExpenseCategories.length - 1;
  // ...
  style={{ borderBottom: isLast ? 'none' : `1px solid ${token.colorBorderSecondary}` }}
})
```

### No New Dependencies
All antd components used (`Input.TextArea`, `Tag`, `Flex`, `Card`, `Rate`, etc.) are already installed.

### Files to Modify
| File | Action |
|------|--------|
| `src/features/transactions/components/TransactionList.jsx` | MODIFY |
| `src/features/transactions/components/TransactionDetail.jsx` | MODIFY |
| `src/features/wallets/components/WalletList.jsx` | MODIFY |
| `src/features/categories/components/CategoryList.jsx` | MODIFY |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 9.5]
- [Source: _bmad-output/implementation-artifacts/9-4-dashboard-card-redesign.md] — patterns to follow
- [Source: hemat/src/features/transactions/components/TransactionList.jsx]
- [Source: hemat/src/features/transactions/components/TransactionDetail.jsx]
- [Source: hemat/src/features/wallets/components/WalletList.jsx]
- [Source: hemat/src/features/categories/components/CategoryList.jsx]

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References

### Completion Notes List
- All 4 components fully redesigned with `Flex vertical gap={12} style={{ padding: 16 }}` page wrapper pattern
- `TransactionList`: filter/sort card, left-border accent transaction cards (colorSuccess/colorError), amount right-aligned, star rating inline
- `TransactionDetail`: hero amount card with `colorFillQuaternary` bg + `borderLeft` accent, `DetailRow` helper moved **outside** component function (fixes `react-hooks/static-components` lint error), `Input.TextArea` for edit mode, duplicate `borderLeft` key removed
- `WalletList`: `styles={{ body: { padding: 0 } }}` on wrapper card, each wallet row with `colorPrimary` balance, `size="small"` action buttons, `isLast` no-border pattern
- `CategoryList`: `styles={{ body: { padding: 0 } }}` on both section cards, expense rows with budget `Progress` bar + overBudget `colorError` text, income rows with tx tag, `isLast` no-border pattern on both sections
- `npm run lint` passes 0 errors

### File List
- `hemat/src/features/transactions/components/TransactionList.jsx` — MODIFIED; MODIFIED in code review (keyboard access on cards)
- `hemat/src/features/transactions/components/TransactionDetail.jsx` — MODIFIED (DetailRow moved outside, duplicate borderLeft removed)
- `hemat/src/features/wallets/components/WalletList.jsx` — MODIFIED; MODIFIED in code review (edit button aria-label)
- `hemat/src/features/categories/components/CategoryList.jsx` — MODIFIED; MODIFIED in code review (broken /categories/:id nav removed, useHistory removed, button aria-labels, thisMonth spending scope)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Checked all 5 tasks `[ ]` → `[x]` (story file)
- [H2 FIXED] Removed `onClick={() => history.push('/categories/:id')}` and `cursor: 'pointer'` from expense and income category rows — route does not exist; removed now-unused `useHistory` import and `history` variable (`CategoryList.jsx`)
- [M1 FIXED] Added `role="button"`, `tabIndex={0}`, `aria-label`, `onKeyDown` to each `<Card>` in TransactionList (`TransactionList.jsx`)
- [M2 FIXED] Added `title` and `aria-label` to all icon-only edit/archive/delete buttons in WalletList and CategoryList
- [L1 FIXED] `getSpentAmount` now uses `thisMonthTransactions` — budget progress bars reflect current-month spend (`CategoryList.jsx`)
