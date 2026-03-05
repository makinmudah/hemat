---
title: 'Transaction Add UX Revamp'
slug: 'transaction-add-ux-revamp'
created: '2026-03-05'
status: 'Completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['React 19', 'Ant Design v6', 'Redux Toolkit', 'Dexie/IndexedDB', 'React Router v5', 'Vite']
files_to_modify:
  - 'hemat/hemat/src/features/transactions/components/AddTransaction.jsx'
code_patterns:
  - 'useResponsive() from @/shared/hooks/useResponsive for isMobile/isDesktop'
  - 'Form layout=vertical with Form.Item initialValue for defaults'
  - 'validateTrigger=onBlur on Form component'
  - 'Collapse from antd for collapsible sections'
  - 'useSelector(state => state.wallets.items) + filter(!w.archived)'
  - 'history.push from react-router-dom v5'
  - 'Select with options prop (not Option children — AntD v6)'
test_patterns: ['manual only — no test files exist']
---

# Tech-Spec: Transaction Add UX Revamp

**Created:** 2026-03-05

## Overview

### Problem Statement

The AddTransaction page uses a desktop-style stacked-card layout (ReceiptCapture card first, then Manual Entry card) that is not optimized for mobile. The wallet field is buried after amount and category, requiring users to scroll or hunt before selecting the most contextual field. There is no thumb-zone-friendly submit placement, and field ordering does not match natural mobile-first mental models (who am I paying from → how much → what category).

### Solution

Redesign the `/add` route as a single mobile-optimized page: consolidate ReceiptCapture and manual entry into one unified form, reorder fields so Wallet comes first, pin the submit button to the bottom of the viewport on mobile (thumb-zone), and constrain the layout to a readable max-width on desktop. No route changes, no new screens.

### Scope

**In Scope:**
- Reorder form fields: Wallet → Type (expense/income toggle) → Amount → Category → Date → Notes → Line Items
- Type toggle drives a subtle background color tint on the form container (red tint = expense, green tint = income) using AntD theme tokens — no extra dependencies
- Amount field: add `inputMode="decimal"` for native numeric keyboard on mobile; increase font size to ~28px for comfortable entry
- Date field: default to today (`new Date().toISOString().split('T')[0]`) so same-day transactions require zero interaction
- Form validation trigger changed to `onBlur` (not `onChange`) to avoid jarring layout shifts while typing
- ReceiptCapture wrapped in AntD `Collapse` ("Scan Receipt — optional"), collapsed by default — clean 6-field form for new users, power-user accessible
- Submit button pinned to bottom viewport on mobile (`position: fixed` + `env(safe-area-inset-bottom)`); 80px `paddingBottom` on scroll container so Notes field is never clipped
- Single card layout (remove the two-card split between ReceiptCapture and Manual Entry)
- Desktop: same fields, centred with max-width constraint, submit at normal flow bottom (not fixed)
- After successful submit: navigate to `/transactions` (existing behaviour, no change)

**Out of Scope:**
- Editing all fields on TransactionDetail (only notes/rating remain editable)
- Changing delete confirmation from Modal to bottom sheet
- ReceiptCapture functionality changes (camera/AI logic untouched)
- New routes or pages
- Wallet archiving logic changes

## Context for Development

### Codebase Patterns

- **Responsive hook**: `useResponsive()` from `@/shared/hooks/useResponsive` returns `{ isMobile, isDesktop }` via AntD `Grid.useBreakpoint()` at `md` (768px) breakpoint. Use this for all mobile/desktop branching.
- **Form patterns**: AntD `Form` with `layout="vertical"`. Use `Form.Item initialValue` for default values (not `form.setFieldsValue` on mount). `validateTrigger="onBlur"` on the `<Form>` component to suppress typing-time error jumps.
- **Select**: Always use `options` prop (not `<Select.Option>` children) — `Select.Option` is deprecated in AntD v6.
- **Wallet selector**: `allWallets.filter(w => !w.archived)` for the displayed list; keep `allWallets` unfiltered for balance update lookup.
- **onFinish shape**: `values.walletId`, `values.categoryId`, `values.date`, `values.amount`, `values.notes`, `values.items[]`. These field names must not change — `onFinish` logic is unchanged.
- **transactionType state**: local `useState('expense')` drives category filtering AND the new form tint. The Radio.Group must keep `value={transactionType}` + `onChange` pattern (it is NOT a controlled Form field — `name="type"` can be omitted or kept for UX only).
- **Line items total**: `handleItemsChange` recalculates on every `onValuesChange`. When `itemsTotal != null`, Amount is disabled and pre-filled. This logic is unchanged.
- **ReceiptCapture**: Renders a single "Scan Receipt" button + a Modal. No mount-time camera access — safe inside `Collapse`. Its internal `Select` uses deprecated `Option` children (out of scope to fix here).
- **Fixed submit button on mobile**: Pattern from existing bottom nav — `position: fixed; bottom: 0; left: 0; right: 0; padding: 12px 16px; paddingBottom: calc(12px + env(safe-area-inset-bottom, 0px))`. Wrap in a container with `background: token.colorBgContainer; borderTop: 1px solid token.colorBorderSecondary; zIndex: 100`.
- **Scroll padding**: When submit is fixed on mobile, the form container needs `paddingBottom: 80px` to prevent last field being hidden behind the button.
- **Form tint**: Toggle a background color on the outer form wrapper using inline style: `backgroundColor: transactionType === 'expense' ? token.colorErrorBg : token.colorSuccessBg`. Use `transition: 'background-color 0.2s'` for smoothness.
- **Desktop layout**: Wrap content in `maxWidth: 480px; margin: '0 auto'` — centred, readable, submit at normal document flow.

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `src/features/transactions/components/AddTransaction.jsx` | Full rewrite — main target |
| `src/features/transactions/components/ReceiptCapture.jsx` | Keep unchanged; wrap in Collapse |
| `src/shared/hooks/useResponsive.js` | `isMobile`/`isDesktop` hook |
| `src/App.jsx` | Bottom nav height reference (`calc(80px + env(safe-area-inset-bottom))`) |
| `src/index.css` | `.app-content-mobile` padding-bottom reference |

### Technical Decisions

- **Field order change**: Wallet first so users anchor to "which account" before thinking about amount. Matches natural mobile mental model.
- **`Collapse` for ReceiptCapture**: AntD `Collapse` with `defaultActiveKey=[]` (closed). Header: "Scan Receipt (optional)". Safe — ReceiptCapture has no mount-time side effects.
- **`inputMode="decimal"` on Amount**: Triggers numeric keyboard on iOS/Android. Combined with `style={{ fontSize: 28, fontWeight: 600 }}` for thumb-friendly large input. Keep `type="number"` for desktop compatibility.
- **`initialValue` for Date**: Set `initialValue={new Date().toISOString().split('T')[0]}` directly on the Date `Form.Item`. Remove the `|| today` fallback in `onFinish` (redundant after this).
- **Fixed vs flow submit**: `isMobile` → `position: fixed` submit button + `paddingBottom: 80px` on form. `isDesktop` → normal `<Form.Item>` submit at bottom.
- **Color tint on form container**: `token.colorErrorBg` (expense) / `token.colorSuccessBg` (income). Subtle — these are the palest tint tokens in AntD, not the full error/success colors.

## Implementation Plan

### Tasks

- [x] **Task 1** — Rewrite `src/features/transactions/components/AddTransaction.jsx`

  **File:** `src/features/transactions/components/AddTransaction.jsx`

  **Action:** Full rewrite. Keep filename and default export. `onFinish` logic (DB write, Redux dispatch, wallet balance update) is unchanged — only the JSX layout and form structure change.

  **Imports to add:** `Collapse`, `theme` from `antd`; `useResponsive` from `@/shared/hooks/useResponsive`
  **Imports to remove:** none (keep all existing)

  **State:** Keep `transactionType`, `itemsTotal`, `form`. No new state needed.

  **JSX structure:**

  ```jsx
  const { token } = theme.useToken();
  const { isMobile } = useResponsive();
  const today = new Date().toISOString().split('T')[0];

  // Outer wrapper — tinted background (no minHeight to avoid overscroll conflict with app shell)
  <div style={{
    backgroundColor: transactionType === 'expense' ? token.colorErrorBg : token.colorSuccessBg,
    transition: 'background-color 0.2s',
    padding: '16px 16px 0',
  }}>
    {/* Desktop centering constraint */}
    <div style={{ maxWidth: 480, margin: '0 auto' }}>

      {/* Single Card — unified form */}
      <Card title="Add Transaction" styles={{ body: { padding: '16px' } }}
        style={{ marginBottom: isMobile ? 80 : 16 }}>

        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          validateTrigger="onBlur"
          onValuesChange={(_, all) => handleItemsChange(null, all.items)}
        >

          {/* 1. Wallet — FIRST FIELD */}
          <Form.Item label="Wallet" name="walletId"
            rules={[{ required: true, message: 'Please select wallet' }]}>
            <Select placeholder="Select wallet"
              options={wallets.map(w => ({ value: w.id, label: w.name }))} />
          </Form.Item>

          {/* 2. Type toggle — also clears category to avoid stale categoryId mismatch */}
          <Form.Item label="Type">
            <Radio.Group
              value={transactionType}
              onChange={(e) => {
                setTransactionType(e.target.value);
                form.setFieldValue('categoryId', undefined);
              }}
              buttonStyle="solid"
              style={{ width: '100%' }}
            >
              <Radio.Button value="expense" style={{ width: '50%', textAlign: 'center' }}>
                Expense
              </Radio.Button>
              <Radio.Button value="income" style={{ width: '50%', textAlign: 'center' }}>
                Income
              </Radio.Button>
            </Radio.Group>
          </Form.Item>

          {/* 3. Amount */}
          <Form.Item label="Amount" name="amount"
            rules={itemsTotal == null ? [{ required: true, message: 'Please enter amount' }] : []}>
            <Input
              type="number"
              inputMode="decimal"
              placeholder="0"
              prefix="Rp"
              disabled={itemsTotal != null}
              style={{ fontSize: 28, fontWeight: 600 }}
            />
          </Form.Item>

          {/* 4. Category — filtered by transactionType */}
          <Form.Item label="Category" name="categoryId"
            rules={[{ required: true, message: 'Please select category' }]}>
            <Select
              placeholder="Select category"
              options={categories
                .filter(cat => cat.type === transactionType)
                .map(cat => ({ value: cat.id, label: cat.name }))}
            />
          </Form.Item>

          {/* 5. Date — defaults to today */}
          <Form.Item label="Date" name="date" initialValue={today}>
            <Input type="date" />
          </Form.Item>

          {/* 6. Notes */}
          <Form.Item label="Notes" name="notes">
            <Input.TextArea rows={3} placeholder="Optional notes" />
          </Form.Item>

          {/* 7. Line Items (Form.List) — unchanged logic */}
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Space key={key} style={{ display: 'flex', marginBottom: 4 }} align="baseline">
                    <Form.Item {...restField} name={[name, 'name']}
                      rules={[{ required: true, message: 'Item name required' }]}>
                      <Input placeholder="Item name" style={{ width: 140 }} />
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'qty']}
                      rules={[{ required: true, message: 'Qty' }]}>
                      <InputNumber placeholder="Qty" min={1} style={{ width: 60 }} />
                    </Form.Item>
                    <Form.Item {...restField} name={[name, 'unitPrice']}
                      rules={[{ required: true, message: 'Price' }]}>
                      <InputNumber placeholder="Unit price" min={0} style={{ width: 100 }} />
                    </Form.Item>
                    <MinusCircleOutlined onClick={() => remove(name)} />
                  </Space>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                    Add Item
                  </Button>
                </Form.Item>
                {itemsTotal != null && (
                  <Form.Item>
                    <strong>Items Total: Rp {itemsTotal.toLocaleString('id-ID')}</strong>
                  </Form.Item>
                )}
              </>
            )}
          </Form.List>

          {/* 8. Scan Receipt — collapsed, secondary */}
          <Collapse ghost defaultActiveKey={[]}
            items={[{
              key: 'receipt',
              label: 'Scan Receipt (optional)',
              children: <ReceiptCapture />,
            }]}
            style={{ marginBottom: 8 }}
          />

          {/* 9. Submit — fixed on mobile, flow on desktop */}
          {!isMobile && (
            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" block size="large">
                Save Transaction
              </Button>
            </Form.Item>
          )}

        </Form>
      </Card>
    </div>

    {/* Fixed submit — mobile only */}
    {isMobile && (
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        padding: '12px 16px',
        paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
        background: token.colorBgContainer,
        borderTop: `1px solid ${token.colorBorderSecondary}`,
        zIndex: 100,
      }}>
        <Button type="primary" block size="large" onClick={() => form.submit()}>
          Save Transaction
        </Button>
      </div>
    )}
  </div>
  ```

  **`onFinish` change:** Remove the `|| new Date().toISOString().split('T')[0]` fallback on `values.date` — `initialValue` on the Form.Item now guarantees a value.

  **Notes:**
  - The form card uses `marginBottom: isMobile ? 80 : 16` so content scrolls above the fixed button
  - `form.submit()` on the fixed button triggers the same `onFinish` as `htmlType="submit"` — no duplication of logic
  - `Collapse` with `ghost` prop removes the default Collapse border/background for a clean inline look
  - Category filter: `cat.type === transactionType` (was `transactionType === 'expense' ? cat.type === 'expense' : cat.type === 'income'` — simplified)

### Acceptance Criteria

- [ ] **AC1** — Given the `/add` page loads, when rendered on mobile, then the first visible form field is "Wallet" and it is immediately tappable without scrolling
- [ ] **AC2** — Given the `/add` page loads, when rendered, then the Date field is pre-filled with today's date so a same-day transaction requires no date interaction
- [ ] **AC3** — Given the form is displayed, when the user selects "Expense" type, then the form background shows a subtle red tint (`token.colorErrorBg`); when "Income" is selected, a subtle green tint (`token.colorSuccessBg`); the tint transitions smoothly (0.2s)
- [ ] **AC4** — Given the user taps the Amount field on a mobile device, when the keyboard opens, then a numeric keypad (not a full QWERTY keyboard) is shown; the amount text is displayed at ~28px font size
- [ ] **AC5** — Given the form is displayed on mobile, when the user scrolls to the bottom, then the "Save Transaction" button is visible in a fixed bar at the bottom of the viewport without overlapping form content
- [ ] **AC6** — Given the form is displayed on desktop (≥768px), when rendered, then the form is centred with max-width 480px and the "Save Transaction" button is at the bottom of the form in normal document flow (not fixed)
- [ ] **AC7** — Given the user has not entered any items in the Line Items list, when the form loads, then the "Scan Receipt (optional)" section is collapsed; tapping it expands and shows the ReceiptCapture button
- [ ] **AC8** — Given the user types an invalid value in a required field, when the user is still typing, then no validation error appears; the error appears only after the user leaves (blurs) the field
- [ ] **AC9** — Given the user fills out Wallet, Type, Amount, Category and submits, when `onFinish` fires, then the transaction is saved to IndexedDB, wallet balance updated, Redux state updated, and the user is navigated to `/transactions`
- [ ] **AC10** — Given the user changes transaction type from Expense to Income, when the type toggle is pressed, then the Category dropdown options update to show only income categories

## Additional Context

### Dependencies

- No new npm packages required
- No Dexie schema changes
- No Redux slice changes
- `Collapse` already available in AntD v6 — no new import package

### Testing Strategy

- **AC1/AC2**: Open `/add` on mobile viewport (375px) — Wallet is first, Date shows today
- **AC3**: Toggle type — verify background tint changes; check `token.colorErrorBg` / `token.colorSuccessBg` are visibly different but subtle
- **AC4**: Tap Amount on physical mobile or DevTools mobile mode — numeric keyboard appears; text is large and readable
- **AC5**: On mobile, scroll to Notes — fixed Save button stays visible at bottom; scroll area is not clipped behind it
- **AC6**: Resize to ≥768px — form centres, Save button is inline at bottom of card
- **AC7**: Load page — Scan Receipt section is collapsed; tap to expand — ReceiptCapture button visible
- **AC8**: Tap Wallet, tap away without selecting — required error appears after blur, not during hover
- **AC9**: Full submit flow — check IndexedDB (DevTools), check Redux state, check navigation
- **AC10**: Toggle to Income — Category shows only Salary/Freelance; toggle back to Expense — shows expense categories

### Notes

- `ReceiptCapture` internally still uses deprecated `Select.Option` pattern — acceptable for now, out of scope for this spec
- The fixed submit button uses `form.submit()` (programmatic) which is equivalent to clicking `htmlType="submit"` — AntD Form handles validation identically
- If the user has safe-area-inset-bottom > 0 (iPhone notch), the fixed button correctly pads above the home indicator via `env(safe-area-inset-bottom, 0px)`
- `Collapse ghost` removes the visual container — if the design needs a divider above the Scan Receipt section, add `<Divider style={{ margin: '8px 0' }} />` before the Collapse

## Review Notes (Spec Review)
- Adversarial review of spec completed
- Findings: 5 total, 3 fixed, 1 non-issue, 1 info note
- F1 fixed: Type toggle onChange now calls `form.setFieldValue('categoryId', undefined)` to clear stale category on type switch — prevents silent data corruption
- F2 fixed: Line item field widths reduced (name: 160→140, qty: 70→60, unitPrice: 120→100) to fit 343px mobile viewport with padding
- F3 fixed: Removed `minHeight: '100vh'` from outer wrapper to avoid overscroll conflict with app shell nav bar
- F4: Non-issue — `form.submit()` triggers full `validateFields` regardless of `validateTrigger`; no action needed
- F5: Info note — Line Items section before Scan Receipt Collapse adds minor visual noise for new users; low priority, not fixed

## Review Notes (Code Review)
- Adversarial code review completed
- Findings: 10 total, 3 fixed, 7 skipped (4 LOW, 3 INFO)
- Resolution approach: auto-fix
- F1 fixed: `today` now uses local date (`new Date()` fields) instead of `toISOString()` UTC — correct date for WIB users midnight–7 AM
- F2 fixed: Date `Form.Item` now has `rules={[{ required: true }]}` — prevents empty date reaching IndexedDB
- F3 fixed: Fixed submit button repositioned to `bottom: calc(80px + env(safe-area-inset-bottom, 0px))` with `zIndex: 1001` to sit above the bottom nav (`zIndex: 1000`); removed safe-area from padding
- F4/F5/F6/F7 (LOW): Style wrapper on AntD Input, stale midnight edge case, setFieldValue consistency, inputMode cross-platform — noted, not impactful at current scale
- F8/F9/F10 (INFO): ReceiptCapture category mismatch, 320px line item overflow, missing Collapse divider — pre-existing or minor cosmetic concerns
