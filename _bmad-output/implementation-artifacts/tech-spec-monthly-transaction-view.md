---
title: 'Monthly Transaction View'
slug: 'monthly-transaction-view'
created: '2026-03-05'
status: 'Completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['React 19', 'Ant Design v6', 'Redux Toolkit', 'Dexie/IndexedDB', 'React Router v5', 'Vite']
files_to_modify:
  - 'hemat/hemat/src/features/wallets/components/AddWallet.jsx'
  - 'hemat/hemat/src/features/transactions/components/TransactionList.jsx'
code_patterns: ['useSelector from Redux', 'useHistory/useLocation from react-router-dom v5', 'theme.useToken() for colors', 'Flex vertical gap={12} layout', 'Card with styles.body padding']
test_patterns: ['manual only — no test files exist']
---

# Tech-Spec: Monthly Transaction View

**Created:** 2026-03-05

## Overview

### Problem Statement

The existing TransactionList shows all transactions in a flat list with search/filter controls, giving no sense of monthly context. The Dashboard shows current-month income/expense but is hardcoded to today with no navigation. Users cannot review past months or understand their cumulative financial position at any given month-end.

### Solution

Enhance the `/transactions` page to replace the filter-based list with a month-navigator view. Users see a selected month's transactions grouped by date, a monthly income/expense/net summary, and the cumulative wallet balance at end of that month. Month navigation uses URL query params (`?month=YYYY-MM`) so Back navigation from TransactionDetail restores the selected month.

### Scope

**In Scope:**
- Fix `AddWallet.jsx` to persist `initialBalance` (prerequisite for balance calculation)
- Replace filter controls with a month navigator header (prev `<` / month label / next `>`)
- Monthly summary card: hero row (Net + End-of-Month Balance), secondary row (Income + Expense)
- Transactions grouped by date within the selected month, sorted date-descending
- Date group headers in Indonesian locale short format (e.g. "Rab, 15 Feb 2026")
- Default to current month on page open; `>` disabled when on current month
- Empty state includes month name (e.g. "No transactions in Maret 2026")
- Tapping a transaction row navigates to `/transactions/:id`; Back restores month via URL param

**Out of Scope:**
- Search / category / wallet / sort filters (removed)
- Star rating editing in the list
- New routes or pages
- Per-wallet monthly breakdown

---

## Context for Development

### Codebase Patterns

- Transactions: Redux `state.transactions.items[]`, each with `date: 'YYYY-MM-DD'` string
- Wallets: Redux `state.wallets.items[]`, each with `balance` (running) and `initialBalance` (opening balance). `initialBalance` is `undefined` for wallets created via UI (Task 1 fixes this)
- `getCategoryType()` / `getCategoryName()` / `getWalletName()` — local helper functions, keep same pattern
- Currency: `new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount)` — keep `fmt()` helper
- Layout: outer `<Flex vertical gap={12} style={{ padding: 16 }}>`, compact cards with `styles={{ body: { padding: '12px 16px' } }}`
- Colors: `theme.useToken()` → `token.colorSuccess`, `token.colorError`, `token.colorPrimary`, `token.colorBorderSecondary`, `token.colorText`
- Navigation: `useHistory()` + `useLocation()` from `react-router-dom` v5
- No automated tests — manual verification only

### Cumulative Balance Calculation

```js
// Balance at end of selected month
const lastDay = new Date(selectedDate.year, selectedDate.month + 1, 0);
const totalInitial = allWallets.reduce((sum, w) => sum + (w.initialBalance ?? null), 0);
const hasInitialBalance = allWallets.every(w => w.initialBalance !== undefined);
const cumulative = allTransactions
  .filter(t => new Date(t.date) <= lastDay)
  .reduce((sum, t) => sum + t.amount, 0);
const balanceAtEndOfMonth = hasInitialBalance ? totalInitial + cumulative : null;
// Render: balanceAtEndOfMonth !== null ? fmt(balanceAtEndOfMonth) : '—'
```

### Month Navigation (URL-persisted)

```js
const location = useLocation();
const history = useHistory();
const now = new Date();

const parseMonthParam = () => {
  const params = new URLSearchParams(location.search);
  const m = params.get('month');
  if (m && /^\d{4}-\d{2}$/.test(m)) {
    const [y, mo] = m.split('-').map(Number);
    return { year: y, month: mo - 1 }; // 0-indexed month
  }
  return { month: now.getMonth(), year: now.getFullYear() };
};
const selectedDate = parseMonthParam();

const setMonth = (year, month) => {
  const pad = String(month + 1).padStart(2, '0');
  history.replace(`/transactions?month=${year}-${pad}`);
};
const prevMonth = () => {
  const { year, month } = selectedDate;
  month === 0 ? setMonth(year - 1, 11) : setMonth(year, month - 1);
};
const nextMonth = () => {
  const { year, month } = selectedDate;
  month === 11 ? setMonth(year + 1, 0) : setMonth(year, month + 1);
};
const isCurrentMonth =
  selectedDate.month === now.getMonth() && selectedDate.year === now.getFullYear();
```

### Date Grouping & Formatting

```js
const monthTransactions = allTransactions
  .filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === selectedDate.month && d.getFullYear() === selectedDate.year;
  })
  .sort((a, b) => new Date(b.date) - new Date(a.date));

const grouped = monthTransactions.reduce((acc, t) => {
  if (!acc[t.date]) acc[t.date] = [];
  acc[t.date].push(t);
  return acc;
}, {});
const sortedDateKeys = Object.keys(grouped).sort((a, b) => new Date(b) - new Date(a));

// Date header: "Rab, 15 Feb 2026"
const formatDateHeader = (dateStr) =>
  new Date(dateStr).toLocaleDateString('id-ID', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });

// Month label: "Maret 2026"
const monthLabel = new Date(selectedDate.year, selectedDate.month)
  .toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

// Balance label: "Balance (28 Feb)"
const lastDayNum = new Date(selectedDate.year, selectedDate.month + 1, 0).getDate();
const lastDayLabel = new Date(selectedDate.year, selectedDate.month + 1, 0)
  .toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const balanceLabel = `Balance (${lastDayLabel})`;
```

### Summary Calculations

```js
const totalIncome = monthTransactions
  .filter(t => getCategoryType(t.categoryId) === 'income')
  .reduce((sum, t) => sum + Math.abs(t.amount), 0);
const totalExpense = monthTransactions
  .filter(t => getCategoryType(t.categoryId) === 'expense')
  .reduce((sum, t) => sum + Math.abs(t.amount), 0);
const net = totalIncome - totalExpense;
```

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `src/features/wallets/components/AddWallet.jsx` | Fix: add `initialBalance` on wallet creation |
| `src/features/transactions/components/TransactionList.jsx` | File to rewrite |
| `src/features/transactions/components/TransactionDetail.jsx` | Navigation target pattern |
| `src/features/dashboard/components/Dashboard.jsx` | Reference for income/expense card pattern |
| `src/store/slices/walletsSlice.js` | Wallet Redux shape reference |
| `src/shared/services/db.js` | Dexie schema reference |

### Technical Decisions

- URL param `?month=YYYY-MM` for month state — enables Back navigation to restore month; use `history.replace` (not `push`) to avoid polluting history stack on each arrow click
- `hasInitialBalance` guard: if ANY wallet lacks `initialBalance`, show "—" for balance to avoid showing misleading data
- `Select` with `<Option>` children is deprecated in AntD v6 — the rewrite should use `options` prop if any Select remains (none will)
- Month param is 1-indexed in URL (`?month=2026-03`) but 0-indexed internally (JS `Date` convention)

---

## Implementation Plan

### Tasks

- [x] **Task 1** — Fix `src/features/wallets/components/AddWallet.jsx`

  **File:** `src/features/wallets/components/AddWallet.jsx`

  **Action:** In `onFinish`, add `initialBalance` field set to the same value as `balance`:

  ```js
  const newWallet = {
    ...values,
    balance: parseFloat(values.balance) || 0,
    initialBalance: parseFloat(values.balance) || 0,  // ADD THIS
    createdAt: new Date().toISOString(),
  };
  ```

  **Notes:** No UI changes. This is a prerequisite for Task 2's balance calculation to work for user-created wallets.

---

- [x] **Task 2** — Rewrite `src/features/transactions/components/TransactionList.jsx`

  **File:** `src/features/transactions/components/TransactionList.jsx`

  **Action:** Full rewrite. Keep file name and default export. Follow all patterns from Context section above.

  **Imports to add:** `useLocation` from `react-router-dom`; `LeftOutlined`, `RightOutlined` from `@ant-design/icons`; `Row`, `Col` from `antd`

  **Imports to remove:** `Input`, `Select` (no longer needed); `updateTransaction`, `db` (no rating editing)

  **State:** Remove `searchText`, `categoryFilter`, `walletFilter`, `sortBy`. No `useState` needed — month state lives in URL param.

  **Selectors:** Keep `transactions`, `loading`, `categories`. Add `allWallets = useSelector(state => state.wallets.items)`. Remove `dispatch` (no writes).

  **Computed values** (derived, in render body):
  1. `selectedDate` from URL param (see Month Navigation pattern)
  2. `monthLabel`, `balanceLabel`, `lastDayLabel` (see Date Formatting pattern)
  3. `monthTransactions`, `grouped`, `sortedDateKeys` (see Date Grouping pattern)
  4. `totalIncome`, `totalExpense`, `net` (see Summary Calculations pattern)
  5. `balanceAtEndOfMonth` + `hasInitialBalance` guard (see Cumulative Balance pattern)
  6. `isCurrentMonth` (see Month Navigation pattern)

  **Layout (top to bottom):**

  1. **Month Navigator Card**
     ```jsx
     <Card styles={{ body: { padding: '8px 16px' } }}>
       <Flex justify="space-between" align="center">
         <Button type="text" icon={<LeftOutlined />} onClick={prevMonth} />
         <Text strong style={{ fontSize: 16 }}>{monthLabel}</Text>
         <Button type="text" icon={<RightOutlined />} onClick={nextMonth} disabled={isCurrentMonth} />
       </Flex>
     </Card>
     ```

  2. **Summary Card**
     ```jsx
     <Card styles={{ body: { padding: '12px 16px' } }}>
       {/* Hero row: Net + Balance */}
       <Row gutter={12} style={{ marginBottom: 8 }}>
         <Col span={12}>
           <Text type="secondary" style={{ fontSize: 11 }}>Net</Text>
           <Text strong style={{ display: 'block', fontSize: 18, color: net >= 0 ? token.colorSuccess : token.colorError }}>
             {net >= 0 ? '+' : '−'}{fmt(Math.abs(net))}
           </Text>
         </Col>
         <Col span={12}>
           <Text type="secondary" style={{ fontSize: 11 }}>{balanceLabel}</Text>
           <Text strong style={{ display: 'block', fontSize: 18 }}>
             {balanceAtEndOfMonth !== null ? fmt(balanceAtEndOfMonth) : '—'}
           </Text>
         </Col>
       </Row>
       {/* Secondary row: Income + Expense */}
       <Row gutter={12}>
         <Col span={12}>
           <Text type="secondary" style={{ fontSize: 11 }}>Income</Text>
           <Text style={{ display: 'block', fontSize: 13, color: token.colorSuccess }}>{fmt(totalIncome)}</Text>
         </Col>
         <Col span={12}>
           <Text type="secondary" style={{ fontSize: 11 }}>Expense</Text>
           <Text style={{ display: 'block', fontSize: 13, color: token.colorError }}>{fmt(totalExpense)}</Text>
         </Col>
       </Row>
     </Card>
     ```

  3. **Empty state** (when `monthTransactions.length === 0`):
     ```jsx
     <Flex justify="center" style={{ padding: '24px 0' }}>
       <Text type="secondary">No transactions in {monthLabel}</Text>
     </Flex>
     ```

  4. **Date groups** (for each `dateKey` in `sortedDateKeys`):
     ```jsx
     <div key={dateKey}>
       <Text type="secondary" style={{ fontSize: 12, padding: '4px 4px 4px 0', display: 'block' }}>
         {formatDateHeader(dateKey)}
       </Text>
       {grouped[dateKey].map(item => (
         <Card key={item.id} /* same style as current — colored left border */ onClick={() => history.push(`/transactions/${item.id}`)}>
           {/* Left: notes, category·wallet, amount — same as current */}
         </Card>
       ))}
     </div>
     ```

  **Notes:**
  - Remove `handleRate` and the inline `<Rate>` edit component from rows — display only or omit entirely
  - Transaction row card: keep `borderLeft: 4px solid (income/expense color)`, notes, category·wallet text, amount — same visual style as current
  - `dispatch` import can be removed if no writes remain

### Acceptance Criteria

- [ ] **AC1** — Given the `/transactions` page loads with no `?month` param, when rendered, then the current month is displayed (e.g. "Maret 2026") in the navigator header
- [ ] **AC2** — Given any month is shown, when the summary card renders, then it displays Net (colored by sign), End-of-Month Balance labeled "Balance (DD Mon)", Income, and Expense
- [ ] **AC3** — Given all wallets have `initialBalance` defined, when viewing any past month, then `balanceAtEndOfMonth` shows the correct cumulative value (sum of all wallet `initialBalance` + sum of all transaction amounts up to last day of month)
- [ ] **AC4** — Given any wallet lacks `initialBalance`, when viewing any month, then the Balance field shows "—"
- [ ] **AC5** — Given the user taps `<` (prev), when a new month loads, then the URL updates to `?month=YYYY-MM` and the previous month's transactions and summary are shown
- [ ] **AC6** — Given the user is on the current month, when rendered, then the `>` (next) button is disabled and non-interactive
- [ ] **AC7** — Given a month has transactions on multiple dates, when rendered, then transactions are grouped under date headers sorted newest-date-first, with the header formatted as "Rab, 15 Feb 2026"
- [ ] **AC8** — Given the user taps a transaction row and then presses Back, when TransactionList re-renders, then the previously selected month is restored from the URL param
- [ ] **AC9** — Given a month with no transactions, when rendered, then an empty state shows "No transactions in {monthLabel}" (e.g. "No transactions in Januari 2026")
- [ ] **AC10** — Given a new wallet is added via the Add Wallet form, when the wallet is saved, then `initialBalance` equals the entered balance amount

---

## Additional Context

### Dependencies

- No new npm packages required
- No Dexie schema changes
- No new Redux slices or selectors
- Task 1 (AddWallet fix) must complete before Task 2 to ensure new wallets work in balance calc

### Testing Strategy

- No automated test files exist — manual verification only
- **Task 1:** Add a new wallet via UI, navigate to any past month, confirm balance updates correctly
- **Task 2 — Balance:** Verify Dec 2025 end-of-month balance = (1,630,000 + 500,000 + 655,000) + sum of all Dec 2025 tx amounts
- **Task 2 — Navigation:** Step through Dec 2025 → Jan 2026 → Feb 2026 → Mar 2026; confirm `>` disables on current month
- **Task 2 — Back nav:** Open Feb 2026, tap a transaction, press Back — confirm Feb 2026 is still selected
- **Task 2 — Grouping:** Confirm Feb 8 transactions appear under "Sab, 8 Feb 2026" header (seeded data)
- **Task 2 — Empty month:** Navigate to a month with no data (e.g. Nov 2025); confirm empty state with month name

### Notes

- `history.replace` (not `history.push`) is used for month navigation to keep the history stack clean — each arrow tap replaces the URL rather than adding a new entry
- The `initialBalance` issue only affects wallets created before this fix. Seeded wallets already have `initialBalance`. For production users, a one-time migration (reading current `balance` as `initialBalance`) could be added to `useLoadData` — out of scope for this spec but worth noting.
- Indonesian locale `id-ID` is used consistently across all date/currency formatting to match existing codebase convention

## Review Notes
- Adversarial review completed
- Findings: 11 total, 1 fixed, 10 skipped
- Resolution approach: auto-fix
- F11 fixed: extracted shared `initialBalance` variable in AddWallet to avoid duplicate parseFloat expression
- F2/F5: archived wallet inclusion in balance is intentional (historical accuracy)
- F6/F7: timezone date parsing matches existing codebase pattern
- F1/F4/F8/F9: minor render-time concerns, not impactful at current scale
