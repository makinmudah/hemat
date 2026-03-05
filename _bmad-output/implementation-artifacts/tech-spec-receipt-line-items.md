---
title: 'Receipt Line Items'
slug: 'receipt-line-items'
created: '2026-03-05'
status: 'ready-for-dev'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['React CRA', 'Ant Design', 'Redux Toolkit', 'Dexie v5→v6', 'React Router v5']
files_to_modify:
  - 'hemat/src/shared/services/db.js'
  - 'hemat/src/shared/hooks/useLoadData.js'
  - 'hemat/src/store/slices/transactionsSlice.js'
  - 'hemat/src/features/transactions/components/AddTransaction.jsx'
  - 'hemat/src/features/transactions/components/TransactionDetail.jsx'
code_patterns:
  - 'direct db.table.add/update/delete + dispatch pattern (no thunks)'
  - 'Ant Design Form with Form.Item, Form.List for dynamic rows'
  - 'useSelector/useDispatch hooks'
  - 'IDR currency: Intl.NumberFormat id-ID'
  - 'useHistory from react-router-dom v5'
test_patterns: ['no test files found in project']
---

# Tech-Spec: Receipt Line Items

**Created:** 2026-03-05

## Overview

### Problem Statement

Transactions in hemat record only a single total amount. When a user makes a purchase with multiple items (e.g., grocery shopping with 8–10 items), there is no way to record individual items within a single transaction. Users lose itemized purchase detail.

### Solution

Add a `receiptItems` Dexie table (v6) linked by `transactionId`. In `AddTransaction`, replace the manual amount field with a `Form.List` itemized entry (name, qty, unitPrice); the total auto-calculates. In `TransactionDetail`, add an editable Items section. Co-locate `items[]` on each transaction object in Redux — no separate slice.

### Scope

**In Scope:**
- `db.js` — version 6 with `receiptItems` table (`++id, transactionId`)
- `useLoadData.js` — load receiptItems, group by transactionId, attach to transactions before dispatch
- `transactionsSlice.js` — add `receiptItems` action for post-save item updates on existing transactions
- `AddTransaction.jsx` — `Form.List` item rows (name, qty, unitPrice); total auto-calculates; amount field hidden when items non-empty; bulkAdd receiptItems after transaction saved
- `TransactionDetail.jsx` — Items section with editable rows (local `useState`), batch save with recalculated total; cascade delete on transaction delete
- Items are optional — transaction can still be saved with plain total and no items

**Out of Scope:**
- Backend API (deferred)
- Per-item category
- OCR/camera receipt capture
- Multi-wallet splits

## Context for Development

### Codebase Patterns

- **DB writes**: Direct `db.table.add/update/delete()` then `dispatch()` — no thunks anywhere
- **Data loading**: `useLoadData.js` — single `loadData()` async fn loads all tables, dispatches to Redux
- **Redux slices**: `createSlice` with `setX`, `addX`, `updateX`, `deleteX` — handle arbitrary object shapes; `items[]` passes through without reducer changes
- **Forms**: Ant Design `Form` + `Form.Item`; `form.useForm()`; `onFinish(values)` callback; `Form.List` for dynamic field arrays
- **Styling**: `theme.useToken()` for tokens; `Flex` for layout; `Card` for containers; `styles={{ body: { padding: '...' } }}` pattern
- **Currency**: `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 })`
- **Navigation**: `useHistory()` from react-router-dom v5
- **No test files** exist in project

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `hemat/src/shared/services/db.js` | Dexie DB — add v6 block with `receiptItems` table |
| `hemat/src/shared/hooks/useLoadData.js` | App data loader — join receiptItems onto transactions |
| `hemat/src/store/slices/transactionsSlice.js` | Redux slice — add `setReceiptItems` action |
| `hemat/src/features/transactions/components/AddTransaction.jsx` | Form — add Form.List items, auto-total, bulkAdd |
| `hemat/src/features/transactions/components/TransactionDetail.jsx` | Detail — editable items section + cascade delete |

### Technical Decisions

- **Dexie v6**: Additive migration — `db.version(6).stores({ receiptItems: '++id, transactionId' })`. All v5 tables carried forward. Index on `transactionId` enables efficient `where({ transactionId })` queries.
- **Redux co-location**: `items[]` attached to each transaction object in `useLoadData` before dispatch. `setTransactions`, `addTransaction`, `updateTransaction` all pass through `items[]` with no reducer changes since they handle arbitrary shapes.
- **AddTransaction amount logic**: `Form.List` named `items`. Computed total = `form.getFieldValue('items')?.reduce((sum, i) => sum + (i.qty || 0) * (i.unitPrice || 0), 0) || 0`. Amount `Form.Item` conditionally rendered: hidden when `items` array has ≥ 1 row. On `onFinish`: if items exist, `amount = computedTotal`; save transaction; then `db.receiptItems.bulkAdd(items.map(i => ({ ...i, transactionId: id })))`.
- **TransactionDetail items edit**: `const [editItems, setEditItems] = useState(transaction.items || [])`. "Edit Items" button toggles `isItemEditMode`. "Save Items": `await db.receiptItems.where({ transactionId: transaction.id }).delete()` → `await db.receiptItems.bulkAdd(editItems.map(i => ({ ...i, transactionId: transaction.id })))` → recompute total → `await db.transactions.update(id, { amount: newTotal })` → `dispatch(updateTransaction({ ...transaction, amount: newTotal, items: editItems }))`.
- **Cascade delete**: Inside `handleDelete` confirm callback, before `db.transactions.delete(transaction.id)`, add `await db.receiptItems.where({ transactionId: transaction.id }).delete()`.

## Implementation Plan

### Tasks

- [ ] **Task 1**: Add `receiptItems` table to Dexie (DB migration v6)
  - File: `hemat/src/shared/services/db.js`
  - Action: Add new version block **after** existing `db.version(5).stores({...})`:
    ```js
    db.version(6).stores({
      transactions: '++id, amount, categoryId, walletId, date, rating, createdAt',
      wallets: '++id, name, balance, initialBalance, createdAt',
      categories: '++id, name, budget, type, createdAt',
      userProfile: 'id, displayName, avatar, currencyPref, theme, notificationPrefs',
      notifications: '++id, type, key, message, read, createdAt',
      receiptItems: '++id, transactionId',
    });
    ```
  - Notes: Must include all existing v5 tables in the v6 block. The `transactionId` index enables `.where({ transactionId })` queries.

- [ ] **Task 2**: Load and join receiptItems onto transactions at app init
  - File: `hemat/src/shared/hooks/useLoadData.js`
  - Action: Inside `loadData()`, after `const transactions = await db.transactions.toArray()`, add:
    ```js
    const allReceiptItems = await db.receiptItems.toArray();
    const itemsByTxId = allReceiptItems.reduce((acc, item) => {
      if (!acc[item.transactionId]) acc[item.transactionId] = [];
      acc[item.transactionId].push(item);
      return acc;
    }, {});
    const transactionsWithItems = transactions.map(tx => ({
      ...tx,
      items: itemsByTxId[tx.id] || [],
    }));
    ```
  - Action: Change `dispatch(setTransactions(transactions))` → `dispatch(setTransactions(transactionsWithItems))`
  - Notes: No new imports needed. `items: []` default ensures TransactionList and other consumers never encounter undefined.

- [ ] **Task 3**: Add `setReceiptItems` action to transactionsSlice for post-save item updates
  - File: `hemat/src/store/slices/transactionsSlice.js`
  - Action: Add one new reducer inside `createSlice`:
    ```js
    setReceiptItems: (state, action) => {
      // action.payload = { transactionId, items }
      const index = state.items.findIndex(t => t.id === action.payload.transactionId);
      if (index !== -1) {
        state.items[index] = { ...state.items[index], items: action.payload.items };
      }
    },
    ```
  - Action: Export `setReceiptItems` in the exports list.
  - Notes: `addTransaction` and `updateTransaction` already handle arbitrary shapes — `items[]` passes through without changes.

- [ ] **Task 4**: Update `AddTransaction` — add Form.List item rows with auto-calculated total
  - File: `hemat/src/features/transactions/components/AddTransaction.jsx`
  - Action: Add `MinusCircleOutlined, PlusOutlined` to antd icons import (from `@ant-design/icons`).
  - Action: Add `Form.List` import — already available from `antd` via existing `Form` import.
  - Action: Add `InputNumber` to antd import (replace `Input type="number"` for item fields).
  - Action: Add computed total state — `const [itemsTotal, setItemsTotal] = useState(0)` and a handler:
    ```js
    const handleItemsChange = () => {
      const items = form.getFieldValue('items') || [];
      const total = items.reduce((sum, i) => sum + (Number(i?.qty) || 0) * (Number(i?.unitPrice) || 0), 0);
      setItemsTotal(total);
    };
    ```
  - Action: Replace the Amount `Form.Item` with conditional rendering:
    ```jsx
    {/* Amount — hidden when items exist */}
    <Form.Item noStyle shouldUpdate>
      {() => {
        const items = form.getFieldValue('items') || [];
        return items.length === 0 ? (
          <Form.Item label="Amount" name="amount" rules={[{ required: true, message: 'Please enter amount' }]}>
            <Input type="number" placeholder="0" prefix="Rp" />
          </Form.Item>
        ) : (
          <Form.Item label="Total Amount">
            <Input
              value={new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(itemsTotal)}
              disabled
              prefix="Auto"
            />
          </Form.Item>
        );
      }}
    </Form.Item>
    ```
  - Action: Add `Form.List` section for items **above** the Amount field:
    ```jsx
    <Form.Item label="Items (optional)">
      <Form.List name="items">
        {(fields, { add, remove }) => (
          <>
            {fields.map(({ key, name, ...restField }) => (
              <Flex key={key} gap={8} align="baseline" style={{ marginBottom: 8 }}>
                <Form.Item {...restField} name={[name, 'name']} rules={[{ required: true, message: 'Name' }]} style={{ flex: 2, marginBottom: 0 }}>
                  <Input placeholder="Item name" />
                </Form.Item>
                <Form.Item {...restField} name={[name, 'qty']} rules={[{ required: true, message: 'Qty' }]} style={{ flex: 1, marginBottom: 0 }}>
                  <InputNumber placeholder="Qty" min={1} style={{ width: '100%' }} onChange={handleItemsChange} />
                </Form.Item>
                <Form.Item {...restField} name={[name, 'unitPrice']} rules={[{ required: true, message: 'Price' }]} style={{ flex: 2, marginBottom: 0 }}>
                  <InputNumber placeholder="Unit price" min={0} style={{ width: '100%' }} onChange={handleItemsChange} />
                </Form.Item>
                <MinusCircleOutlined onClick={() => { remove(name); handleItemsChange(); }} style={{ color: 'red' }} />
              </Flex>
            ))}
            <Button type="dashed" onClick={() => { add(); handleItemsChange(); }} block icon={<PlusOutlined />}>
              Add Item
            </Button>
          </>
        )}
      </Form.List>
    </Form.Item>
    ```
  - Action: Update `onFinish` to handle items:
    ```js
    const onFinish = async (values) => {
      const formItems = values.items || [];
      const computedAmount = formItems.length > 0
        ? formItems.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0)
        : Math.abs(values.amount);

      const amount = transactionType === 'expense' ? -computedAmount : computedAmount;

      const newTransaction = {
        ...values,
        amount,
        date: values.date || new Date().toISOString().split('T')[0],
        createdAt: new Date().toISOString(),
      };
      delete newTransaction.items; // remove Form.List field before DB save

      const id = await db.transactions.add(newTransaction);

      // Save receipt items if any
      let savedItems = [];
      if (formItems.length > 0) {
        const itemsToSave = formItems.map(i => ({
          transactionId: id,
          name: i.name,
          qty: Number(i.qty),
          unitPrice: Number(i.unitPrice),
        }));
        await db.receiptItems.bulkAdd(itemsToSave);
        savedItems = itemsToSave;
      }

      dispatch(addTransaction({ ...newTransaction, id, items: savedItems }));

      // Update wallet balance
      const wallet = allWallets.find(w => w.id === values.walletId);
      if (wallet) {
        const newBalance = wallet.balance + amount;
        await db.wallets.update(values.walletId, { balance: newBalance });
        dispatch(updateWallet({ ...wallet, balance: newBalance }));
      }

      message.success('Transaction added successfully');
      history.push('/transactions');
    };
    ```

- [ ] **Task 5**: Update `TransactionDetail` — add Items section with edit/add/remove + cascade delete
  - File: `hemat/src/features/transactions/components/TransactionDetail.jsx`
  - Action: Add `setReceiptItems` to imports from transactionsSlice.
  - Action: Add `Table, InputNumber, Space` to antd imports (or use simpler `Flex`+`Input` pattern consistent with existing code — prefer `Flex` + `Input`/`InputNumber`).
  - Action: Add `PlusOutlined, MinusCircleOutlined` to `@ant-design/icons` imports.
  - Action: Add `InputNumber` to antd imports.
  - Action: Add local state after existing `useState` declarations:
    ```js
    const [isItemEditMode, setIsItemEditMode] = useState(false);
    const [editItems, setEditItems] = useState([]);
    ```
  - Action: Add `startItemEdit` handler:
    ```js
    const startItemEdit = () => {
      setEditItems(transaction.items?.map(i => ({ ...i })) || []);
      setIsItemEditMode(true);
    };
    ```
  - Action: Add `handleSaveItems` handler:
    ```js
    const handleSaveItems = async () => {
      const newTotal = editItems.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.unitPrice) || 0), 0);
      const newAmount = isIncome ? Math.abs(newTotal) : -Math.abs(newTotal);

      await db.receiptItems.where({ transactionId: transaction.id }).delete();

      const itemsToSave = editItems.map(({ id: _id, ...i }) => ({ ...i, transactionId: transaction.id }));
      const ids = await db.receiptItems.bulkAdd(itemsToSave, { allKeys: true });
      const savedItems = itemsToSave.map((item, idx) => ({ ...item, id: ids[idx] }));

      await db.transactions.update(transaction.id, { amount: newAmount });
      dispatch(updateTransaction({ ...transaction, amount: newAmount, items: savedItems }));
      dispatch(setReceiptItems({ transactionId: transaction.id, items: savedItems }));
      setIsItemEditMode(false);
      message.success('Items updated');
    };
    ```
  - Action: Add `addEditItem` and `removeEditItem` and `updateEditItem` handlers:
    ```js
    const addEditItem = () => setEditItems(prev => [...prev, { name: '', qty: 1, unitPrice: 0 }]);
    const removeEditItem = (idx) => setEditItems(prev => prev.filter((_, i) => i !== idx));
    const updateEditItem = (idx, field, value) =>
      setEditItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
    ```
  - Action: Update `handleDelete` to cascade delete receiptItems:
    ```js
    // Inside Modal.confirm onOk, BEFORE db.transactions.delete:
    await db.receiptItems.where({ transactionId: transaction.id }).delete();
    ```
  - Action: Add Items section Card after the existing detail rows Card:
    ```jsx
    {/* ── Receipt Items ─────────────────────────────────────────────────── */}
    {(transaction.items?.length > 0 || isItemEditMode) && (
      <Card
        title="Items"
        styles={{ body: { padding: '12px 20px' } }}
        extra={
          !isItemEditMode
            ? <Button size="small" icon={<EditOutlined />} onClick={startItemEdit}>Edit Items</Button>
            : null
        }
      >
        {isItemEditMode ? (
          <Flex vertical gap={8}>
            {editItems.map((item, idx) => (
              <Flex key={idx} gap={8} align="center">
                <Input
                  value={item.name}
                  placeholder="Item name"
                  style={{ flex: 2 }}
                  onChange={e => updateEditItem(idx, 'name', e.target.value)}
                />
                <InputNumber
                  value={item.qty}
                  min={1}
                  placeholder="Qty"
                  style={{ flex: 1 }}
                  onChange={v => updateEditItem(idx, 'qty', v)}
                />
                <InputNumber
                  value={item.unitPrice}
                  min={0}
                  placeholder="Unit price"
                  style={{ flex: 2 }}
                  onChange={v => updateEditItem(idx, 'unitPrice', v)}
                />
                <MinusCircleOutlined
                  onClick={() => removeEditItem(idx)}
                  style={{ color: 'red', flexShrink: 0 }}
                />
              </Flex>
            ))}
            <Button type="dashed" block icon={<PlusOutlined />} onClick={addEditItem}>
              Add Item
            </Button>
            <Flex gap={8} style={{ marginTop: 8 }}>
              <Button type="primary" onClick={handleSaveItems}>Save Items</Button>
              <Button onClick={() => setIsItemEditMode(false)}>Cancel</Button>
            </Flex>
          </Flex>
        ) : (
          <Flex vertical gap={8}>
            {transaction.items.map((item, idx) => (
              <Flex key={idx} justify="space-between">
                <Text>{item.name} × {item.qty}</Text>
                <Text>{fmt(item.qty * item.unitPrice)}</Text>
              </Flex>
            ))}
          </Flex>
        )}
      </Card>
    )}

    {/* Show "Add Items" button when no items exist and not in edit mode */}
    {(!transaction.items?.length && !isItemEditMode) && (
      <Button type="dashed" block onClick={startItemEdit} icon={<PlusOutlined />}>
        Add Items to this Transaction
      </Button>
    )}
    ```

### Acceptance Criteria

- [ ] **AC 1**: Given the Add Transaction form is open, when the user clicks "Add Item", then a new item row appears with Name, Qty, and Unit Price fields.

- [ ] **AC 2**: Given one or more item rows exist in Add Transaction, when the user fills in all item fields, then the Amount field is replaced by a read-only auto-calculated total (`Σ qty × unitPrice`) displayed in IDR format.

- [ ] **AC 3**: Given the amount is auto-calculated from items, when the user submits the form, then the transaction is saved to Dexie with `amount = -Σ(qty × unitPrice)` (for expense) and all items are saved to `receiptItems` table with correct `transactionId`.

- [ ] **AC 4**: Given a transaction was saved with no items, when the form is submitted, then it saves normally with the manually entered amount and no records in `receiptItems`.

- [ ] **AC 5**: Given the app is reloaded, when `useLoadData` runs, then each transaction in Redux state has an `items[]` array — empty array for transactions with no items, populated array for transactions with items.

- [ ] **AC 6**: Given a transaction with items is viewed in TransactionDetail, when the page loads, then the Items card shows each item as `[name] × [qty]` on the left and `[qty × unitPrice]` in IDR on the right.

- [ ] **AC 7**: Given a transaction with items is viewed in TransactionDetail, when the user clicks "Edit Items", then all item rows become editable (name, qty, unit price inputs) with Add and Remove controls.

- [ ] **AC 8**: Given the user is in item edit mode, when they modify items and click "Save Items", then `receiptItems` in Dexie is replaced (delete all + bulkAdd), the transaction's amount is updated to the new total, and Redux state reflects both changes.

- [ ] **AC 9**: Given a transaction has no items, when the user views TransactionDetail, then an "Add Items to this Transaction" dashed button is shown; clicking it opens the item edit mode.

- [ ] **AC 10**: Given the user deletes a transaction with items, when they confirm deletion, then both the transaction record and all its `receiptItems` records are deleted from Dexie.

- [ ] **AC 11**: Given the user removes all items in edit mode and saves, when "Save Items" is clicked, then the items card is hidden and the "Add Items" button reappears; the transaction amount is set to 0 (or prompts user to set manually).

## Additional Context

### Dependencies

- No new npm packages — `Dexie`, `Ant Design`, `Redux Toolkit` all already installed
- `db.receiptItems.bulkAdd()` — Dexie built-in, available after v6 migration
- `InputNumber` — already in Ant Design, just needs to be added to existing import

### Testing Strategy

No test files exist in the project — no automated tests to write. Manual testing steps:
1. Add a transaction with 3 items → verify total auto-calculates → verify items saved in Dexie
2. Reload app → verify items reappear on transaction
3. Open TransactionDetail → verify items list shown → edit item qty → save → verify amount updates
4. Add items to an existing no-item transaction via detail view
5. Delete a transaction with items → verify receiptItems table is empty for that transactionId

### Notes

- **High risk**: Dexie version migration — if user has app open in another tab during migration, Dexie will throw `VersionError`. This is standard Dexie behaviour and acceptable for this app.
- **AC 11 edge case**: When all items removed in edit mode, saving sets amount to 0. Consider future enhancement: prompt user to enter manual amount when items list is cleared entirely.
- **Future**: When backend is added (Epic 11), `receiptItems` Sequelize model is already planned to mirror this Dexie schema — migration will be straightforward.
- **TransactionList**: No changes needed — displays `item.amount` only, unaffected by items array.
