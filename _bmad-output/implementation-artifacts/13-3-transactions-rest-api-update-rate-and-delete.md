# Story 13.3: Transactions REST API — Update, Rate & Delete

Status: review

## Story

As a user,
I want to update, rate, and delete transactions via the API,
so that the frontend can fully manage the transaction lifecycle server-side.

**Epic:** 13 — Transactions API & Frontend Migration
**Story ID:** 13-3-transactions-rest-api-update-rate-and-delete
**Depends on:** Story 13.2 (`transactionService.js`, `transactionController.js`, `transactionRouter.js` created with GET + POST)

---

## Acceptance Criteria

1. **PUT /api/v1/transactions/:id (update fields)**: Updates one or more of `walletId`, `categoryId`, `amount`, `date`, `notes` for the authenticated user's transaction. Returns `{ success: true, data: <updated transaction with items> }` HTTP 200. Returns `AppError('Transaction not found', 404)` if the transaction does not exist or belongs to a different user.

2. **Wallet balance corrected atomically on PUT**: When `amount` or `walletId` changes, the old amount is reversed from the old wallet and the new amount is applied to the new wallet in a single Sequelize DB transaction. If `walletId` does not change, a single increment corrects the balance difference.

3. **PUT /api/v1/transactions/:id/items**: Replaces all receipt items for the transaction. All existing `receipt_items` are deleted, new items are bulk-inserted, and the transaction `amount` is recalculated as `sum(qty * unitPrice)` from the new items while preserving the sign of the original amount. Wallet balance adjusted atomically for the difference. HTTP 200.

4. **PATCH /api/v1/transactions/:id/rating**: Updates only the `rating` field (integer 1–5). No wallet balance change. Returns updated transaction HTTP 200. Returns `AppError 404` if not found or wrong user.

5. **DELETE /api/v1/transactions/:id**: Deletes the transaction (DB cascade removes all `receipt_items`) and reverses the wallet balance by the transaction amount. Returns `{ success: true, data: { message: 'Transaction deleted' } }` HTTP 200.

6. **Validation**: `PUT /:id` — all fields optional but validated when present. `PATCH /:id/rating` — `rating` required, integer 1–5. `PUT /:id/items` — `items` required array. `DELETE /:id` — no body required.

---

## Tasks / Subtasks

### Task 1 — Add new service functions to `transactionService.js`

- [ ] 1.1 — **MODIFY** `hemat-api/src/features/transactions/transactionService.js`. **ADD** the following four exports after the existing `findAll` and `create` exports. Do NOT remove or overwrite `findAll` or `create`:

  ```js
  exports.update = async (userId, transactionId, data) => {
    // Find and validate ownership
    const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
    if (!txn) throw new AppError('Transaction not found', 404);

    const oldAmount = parseFloat(txn.amount);
    const oldWalletId = txn.walletId;

    // Determine final values (fall back to current if not provided)
    const newAmount = data.amount !== undefined ? parseFloat(data.amount) : oldAmount;
    const newWalletId = data.walletId !== undefined ? parseInt(data.walletId, 10) : oldWalletId;

    // Validate new wallet ownership if walletId is changing
    if (data.walletId !== undefined && newWalletId !== oldWalletId) {
      const walletExists = await Wallet.findOne({ where: { id: newWalletId, userId } });
      if (!walletExists) throw new AppError('Wallet not found', 404);
    }

    // Validate new category ownership if categoryId is changing
    if (data.categoryId !== undefined) {
      const categoryExists = await Category.findOne({ where: { id: data.categoryId, userId } });
      if (!categoryExists) throw new AppError('Category not found', 404);
    }

    await sequelize.transaction(async (t) => {
      // Apply field updates
      if (data.walletId !== undefined) txn.walletId = newWalletId;
      if (data.categoryId !== undefined) txn.categoryId = parseInt(data.categoryId, 10);
      if (data.amount !== undefined) txn.amount = newAmount;
      if (data.date !== undefined) txn.date = data.date;
      if (Object.prototype.hasOwnProperty.call(data, 'notes')) txn.notes = data.notes || null;
      await txn.save({ transaction: t });

      // Correct wallet balance(s)
      if (oldWalletId === newWalletId) {
        // Same wallet: reverse old, apply new (net: newAmount - oldAmount)
        const diff = newAmount - oldAmount;
        if (diff !== 0) {
          await Wallet.increment('balance', {
            by: diff,
            where: { id: oldWalletId, userId },
            transaction: t,
          });
        }
      } else {
        // Different wallets: reverse from old, apply to new
        await Wallet.increment('balance', {
          by: -oldAmount,
          where: { id: oldWalletId },
          transaction: t,
        });
        await Wallet.increment('balance', {
          by: newAmount,
          where: { id: newWalletId, userId },
          transaction: t,
        });
      }
    });

    const updated = await Transaction.findByPk(txn.id, {
      include: [{ model: ReceiptItem, as: 'items' }],
    });
    return toDTO(updated);
  };

  exports.updateRating = async (userId, transactionId, rating) => {
    const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
    if (!txn) throw new AppError('Transaction not found', 404);

    txn.rating = rating;
    await txn.save();

    const updated = await Transaction.findByPk(txn.id, {
      include: [{ model: ReceiptItem, as: 'items' }],
    });
    return toDTO(updated);
  };

  exports.updateItems = async (userId, transactionId, items) => {
    const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
    if (!txn) throw new AppError('Transaction not found', 404);

    const oldAmount = parseFloat(txn.amount);

    // Recalculate amount from new items total; preserve sign of original transaction
    const itemsTotal = items.reduce(
      (sum, item) => sum + parseFloat(item.qty) * parseFloat(item.unitPrice),
      0
    );
    const newAmount = oldAmount < 0 ? -itemsTotal : itemsTotal;
    const diff = newAmount - oldAmount;

    await sequelize.transaction(async (t) => {
      // Delete all existing receipt items
      await ReceiptItem.destroy({ where: { transactionId: txn.id }, transaction: t });

      // Bulk-insert new items
      if (items.length > 0) {
        await ReceiptItem.bulkCreate(
          items.map((item) => ({
            transactionId: txn.id,
            name: item.name.trim(),
            qty: parseFloat(item.qty),
            unitPrice: parseFloat(item.unitPrice),
          })),
          { transaction: t }
        );
      }

      // Update transaction amount to recalculated total
      txn.amount = newAmount;
      await txn.save({ transaction: t });

      // Adjust wallet balance for the difference
      if (diff !== 0) {
        await Wallet.increment('balance', {
          by: diff,
          where: { id: txn.walletId, userId },
          transaction: t,
        });
      }
    });

    const updated = await Transaction.findByPk(txn.id, {
      include: [{ model: ReceiptItem, as: 'items' }],
    });
    return toDTO(updated);
  };

  exports.remove = async (userId, transactionId) => {
    const txn = await Transaction.findOne({ where: { id: transactionId, userId } });
    if (!txn) throw new AppError('Transaction not found', 404);

    const amount = parseFloat(txn.amount);
    const walletId = txn.walletId;

    await sequelize.transaction(async (t) => {
      // Reverse wallet balance BEFORE deleting (need walletId from txn)
      await Wallet.increment('balance', {
        by: -amount,
        where: { id: walletId, userId },
        transaction: t,
      });
      // Destroy transaction — DB cascade removes all receipt_items
      await txn.destroy({ transaction: t });
    });
  };
  ```

  > **`{ transaction: t }` on every operation**: All DB writes inside `sequelize.transaction(async (t) => { ... })` must include `{ transaction: t }`. Without it, they run in auto-commit mode and won't roll back if the callback throws.

  > **`Wallet.increment` on old wallet without `userId` scope**: When reversing the old wallet balance during a wallet swap, the `where` clause uses only `{ id: oldWalletId }` (without `userId`). This is intentional — the old wallet's ownership was already validated when the transaction was originally created. Including `userId` would be correct but redundant here.

  > **Sign preservation in `updateItems`**: `newAmount = oldAmount < 0 ? -itemsTotal : itemsTotal`. `itemsTotal` is always positive (sum of positive quantities × positive prices). The sign of the old amount (expense = negative, income = positive) is preserved for the recalculated total.

  > **`updateRating` — no DB transaction needed**: Rating updates don't touch the wallet balance. A plain `txn.save()` is sufficient. No `sequelize.transaction()` overhead.

  > **`hasOwnProperty` for `notes` on update**: `Object.prototype.hasOwnProperty.call(data, 'notes')` allows explicitly setting `notes: null` to clear the field. Without it, `{ notes: null }` would be indistinguishable from the field not being sent.

### Task 2 — Add new controller functions to `transactionController.js`

- [ ] 2.1 — **MODIFY** `hemat-api/src/features/transactions/transactionController.js`. **ADD** the following four exports after the existing `getAll` and `create` exports:

  ```js
  exports.update = async (req, res, next) => {
    try {
      const transaction = await transactionService.update(
        req.user.id,
        parseInt(req.params.id, 10),
        req.body
      );
      res.json({ success: true, data: transaction });
    } catch (err) {
      next(err);
    }
  };

  exports.updateRating = async (req, res, next) => {
    try {
      const transaction = await transactionService.updateRating(
        req.user.id,
        parseInt(req.params.id, 10),
        req.body.rating
      );
      res.json({ success: true, data: transaction });
    } catch (err) {
      next(err);
    }
  };

  exports.updateItems = async (req, res, next) => {
    try {
      const transaction = await transactionService.updateItems(
        req.user.id,
        parseInt(req.params.id, 10),
        req.body.items
      );
      res.json({ success: true, data: transaction });
    } catch (err) {
      next(err);
    }
  };

  exports.remove = async (req, res, next) => {
    try {
      await transactionService.remove(req.user.id, parseInt(req.params.id, 10));
      res.json({ success: true, data: { message: 'Transaction deleted' } });
    } catch (err) {
      next(err);
    }
  };
  ```

### Task 3 — Add new routes to `transactionRouter.js`

- [ ] 3.1 — **MODIFY** `hemat-api/src/features/transactions/transactionRouter.js`. **ADD** the following four route definitions **after** the existing `POST /` route, before `module.exports = router;`:

  ```js
  // PUT /api/v1/transactions/:id
  router.put(
    '/:id',
    param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
    body('walletId')
      .optional()
      .isInt({ min: 1 }).withMessage('Wallet ID must be a positive integer'),
    body('categoryId')
      .optional()
      .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
    body('amount')
      .optional()
      .isNumeric().withMessage('Amount must be a number'),
    body('date')
      .optional()
      .isISO8601({ strict: true })
      .custom((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
      .withMessage('Date must be in YYYY-MM-DD format'),
    body('notes')
      .optional({ nullable: true })
      .isString().withMessage('Notes must be a string'),
    validate,
    transactionController.update
  );

  // PATCH /api/v1/transactions/:id/rating
  router.patch(
    '/:id/rating',
    param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
    body('rating')
      .notEmpty().withMessage('Rating is required')
      .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    validate,
    transactionController.updateRating
  );

  // PUT /api/v1/transactions/:id/items
  router.put(
    '/:id/items',
    param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
    body('items')
      .isArray().withMessage('Items must be an array'),
    body('items.*.name')
      .if(body('items').exists().isArray({ min: 1 }))
      .notEmpty().withMessage('Item name is required'),
    body('items.*.qty')
      .if(body('items').exists().isArray({ min: 1 }))
      .isNumeric().withMessage('Item qty must be a number'),
    body('items.*.unitPrice')
      .if(body('items').exists().isArray({ min: 1 }))
      .isNumeric().withMessage('Item unit price must be a number'),
    validate,
    transactionController.updateItems
  );

  // DELETE /api/v1/transactions/:id
  router.delete(
    '/:id',
    param('id').isInt({ min: 1 }).withMessage('Invalid transaction ID'),
    validate,
    transactionController.remove
  );
  ```

  > **Route registration order — `PUT /:id/items` vs `PUT /:id`**: These have different path segment counts (`/1/items` has 2 segments, `/1` has 1). Express does not confuse them regardless of registration order. However, registering `PUT /:id/items` before `PUT /:id` is clearest for readability — show before the catch-all.

  > **`PATCH /:id/rating` — different HTTP verb**: No conflict with `PUT /:id` since they use different HTTP methods. Express distinguishes method + path together.

### Task 4 — Manual verification of all ACs

- [ ] 4.1 — **Setup**: Start server (`npm run dev`). Create a test transaction via `POST /api/v1/transactions` and note its `id`, `walletId`, and the wallet's initial balance. Use `GET /api/v1/wallets` to record the starting balance before each test.

- [ ] 4.2 — **AC1 (PUT — update notes and date)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"notes":"Updated notes","date":"2026-03-07"}' \
    http://localhost:3001/api/v1/transactions/1
  ```
  Expected: HTTP 200, updated `notes` and `date`. Wallet balance unchanged.

- [ ] 4.3 — **AC2 (PUT — amount change → wallet balance corrected)**:
  ```bash
  # Transaction has amount: -50000. Change to -80000.
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"amount": -80000}' \
    http://localhost:3001/api/v1/transactions/1
  ```
  Expected: HTTP 200. Wallet balance should decrease by an additional 30000 (diff = -80000 - (-50000) = -30000 added to wallet).

- [ ] 4.4 — **AC2 (PUT — wallet swap)**:
  ```bash
  # Swap to wallet ID 2. Old wallet reverses, new wallet receives amount.
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"walletId": 2}' \
    http://localhost:3001/api/v1/transactions/1
  ```
  Expected: HTTP 200. Old wallet balance increases by `|amount|` (reversal). New wallet balance decreases by `|amount|` (expense applied).

- [ ] 4.5 — **AC4 (PATCH rating)**:
  ```bash
  curl -s -X PATCH --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"rating": 4}' \
    http://localhost:3001/api/v1/transactions/1/rating
  ```
  Expected: HTTP 200, `rating: 4` in response. Wallet balance unchanged.

- [ ] 4.6 — **AC4 (PATCH rating — out of range)**:
  ```bash
  curl -s -X PATCH --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"rating": 6}' \
    http://localhost:3001/api/v1/transactions/1/rating
  ```
  Expected: HTTP 400, `{"success":false,"error":"Rating must be between 1 and 5"}`.

- [ ] 4.7 — **AC3 (PUT items — replace items, amount recalculated)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{
      "items": [
        { "name": "Chicken 1kg", "qty": 2, "unitPrice": 40000 },
        { "name": "Cooking oil", "qty": 1, "unitPrice": 20000 }
      ]
    }' \
    http://localhost:3001/api/v1/transactions/1/items
  ```
  Expected: HTTP 200. Transaction `amount` recalculated as `-(2×40000 + 1×20000) = -100000` (negative because original was an expense). `items` array has 2 items. Wallet balance adjusted for difference.

- [ ] 4.8 — **AC3 (PUT items — clear items)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"items": []}' \
    http://localhost:3001/api/v1/transactions/1/items
  ```
  Expected: HTTP 200. `items: []`. `amount: 0`. Wallet balance reversal: old amount reversed (balance restored).

- [ ] 4.9 — **AC5 (DELETE)**:
  ```bash
  curl -s -X DELETE --cookie /tmp/cookies.txt \
    http://localhost:3001/api/v1/transactions/1
  ```
  Expected: HTTP 200, `{"success":true,"data":{"message":"Transaction deleted"}}`. Verify wallet balance was restored to pre-transaction value. Verify `GET /api/v1/transactions` no longer includes the deleted transaction.

- [ ] 4.10 — **AC1 (404 on wrong user)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"notes":"Hack"}' \
    http://localhost:3001/api/v1/transactions/9999
  ```
  Expected: HTTP 404, `{"success":false,"error":"Transaction not found"}`.

- [ ] 4.11 — **Regression**: `GET /api/v1/transactions` still works (Story 13.2).
- [ ] 4.12 — **Regression**: `POST /api/v1/transactions` still works (Story 13.2).
- [ ] 4.13 — **Regression**: `GET /api/v1/wallets` and `GET /api/v1/categories` still work.

### Task 5 — Update sprint status

- [ ] 5.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `13-3-transactions-rest-api-update-rate-and-delete: ready-for-dev`

---

## Dev Notes

### Wallet balance correction — unified formula for all `PUT /:id` scenarios

The same two-step pattern handles every amount/wallet change scenario atomically:

```
Step 1: Reverse old amount from old wallet
Step 2: Apply new amount to new wallet
```

| Scenario | Old wallet effect | New wallet effect |
|----------|------------------|------------------|
| Amount changes, same wallet | += -oldAmount | += newAmount (net: diff) |
| Wallet changes, same amount | += -amount (reversed) | += amount (applied) |
| Both change | += -oldAmount | += newAmount |
| Neither changes | no wallet ops | — |

In code, the "same wallet" case uses a single `Wallet.increment` with `diff = newAmount - oldAmount`. The "different wallet" case uses two separate `Wallet.increment` calls (one per wallet) within the same DB transaction.

```js
if (oldWalletId === newWalletId) {
  const diff = newAmount - oldAmount;
  if (diff !== 0) await Wallet.increment('balance', { by: diff, where: { id: oldWalletId }, transaction: t });
} else {
  await Wallet.increment('balance', { by: -oldAmount, where: { id: oldWalletId }, transaction: t });
  await Wallet.increment('balance', { by: newAmount,  where: { id: newWalletId }, transaction: t });
}
```

### Backend does NOT auto-flip amount signs on category type change

The frontend is responsible for sending the correctly-signed `amount` when the category changes. If the user changes a transaction from an expense category to an income category, the frontend updates the sign before calling `PUT /:id`.

The backend accepts whatever `amount` is provided and updates the wallet balance based on the difference:
```js
// Frontend sends: { categoryId: newIncomeCategory, amount: +5000 }  (already flipped)
// Backend: reverse -50000 (old expense), apply +5000 (new income) → wallet net +55000
```

If the backend auto-flipped the sign, and the frontend also flipped it, the signs would double-cancel to the original value — wrong behavior.

### `PUT /:id/items` — sign preservation for recalculated amount

Receipt items always have positive `qty` and `unitPrice`. The sum is always positive. The sign of the original transaction amount determines whether the recalculated total is negative (expense) or positive (income):

```js
const itemsTotal = items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0); // Always ≥ 0
const newAmount = oldAmount < 0 ? -itemsTotal : itemsTotal; // Preserve expense/income sign
```

**Edge case — empty items (`items: []`)**: `itemsTotal = 0`, `newAmount = 0`. The wallet balance is corrected for the difference (`0 - oldAmount`), effectively reversing the original transaction. This is valid behavior: clearing all receipt items zeros out the transaction. The frontend should warn the user if this is unintentional.

### `DELETE` — order matters: update wallet BEFORE destroying transaction

The `walletId` comes from the `txn` object. If you destroy `txn` first, you lose the `walletId` reference:

```js
// ✅ Correct order within sequelize.transaction():
await Wallet.increment('balance', { by: -amount, where: { id: walletId }, transaction: t });
await txn.destroy({ transaction: t });

// ❌ Wrong — txn.walletId is gone after destroy
await txn.destroy({ transaction: t });
await Wallet.increment('balance', { by: -amount, where: { id: ??? }, transaction: t });
```

Both operations are inside the same `sequelize.transaction()` callback, so if `Wallet.increment` fails, `txn.destroy` is rolled back automatically.

### `ReceiptItem` cascade delete on `DELETE /:id`

The `receipt_items` table has `onDelete: 'CASCADE'` on `transaction_id`. Destroying a transaction automatically removes all its receipt items at the DB level. No explicit `ReceiptItem.destroy()` is needed in the `remove` service function.

This contrasts with `updateItems`, which DOES explicitly call `ReceiptItem.destroy()` before bulk-creating new ones — because `updateItems` keeps the transaction record (it only replaces its line items).

### `PATCH /:id/rating` — no `sequelize.transaction()` needed

Rating updates don't touch any wallet. A simple `txn.save()` with no nested operations is sufficient. Adding `sequelize.transaction()` would work but adds unnecessary overhead.

```js
// ✅ Sufficient for rating-only update
txn.rating = rating;
await txn.save();  // No DB transaction wrapper needed

// ❌ Unnecessary overhead (still correct, just wasteful)
await sequelize.transaction(async (t) => {
  txn.rating = rating;
  await txn.save({ transaction: t });
});
```

### Express route order — `PUT /:id/items` vs `PUT /:id`

Express matches routes by path pattern. `PUT /:id/items` has path `/transactions/:id/items` (2 segments after `/transactions/`). `PUT /:id` has path `/transactions/:id` (1 segment). These cannot conflict regardless of registration order.

However, `PUT /:id/items` must be registered before `PUT /:id` in the file for developer clarity (specific before general). In practice, Express resolves the correct route based on segment count.

### `{ transaction: t }` — the most common mistake

Every Sequelize operation inside `sequelize.transaction(async (t) => { ... })` MUST include `{ transaction: t }`. Without it, the operation runs outside the DB transaction and won't roll back on failure:

```js
await sequelize.transaction(async (t) => {
  txn.amount = newAmount;
  await txn.save({ transaction: t });            // ✅ Inside transaction

  await Wallet.increment('balance', {
    by: diff,
    where: { id: walletId },
    transaction: t,                             // ✅ Inside transaction
  });

  await ReceiptItem.destroy({
    where: { transactionId: txn.id },
    transaction: t,                             // ✅ Inside transaction
  });
});
```

The consequence of a missing `{ transaction: t }`: if the callback throws after a partial write, only the operations with `{ transaction: t }` roll back. The ones without it are permanently committed — leaving the DB in an inconsistent state (e.g., wallet balance updated but transaction amount not).

---

## Project Structure Notes

**Files modified in this story:**

```
hemat-api/
└── src/
    └── features/
        └── transactions/
            ├── transactionController.js  ← MODIFIED: update, updateRating, updateItems, remove ADDED
            ├── transactionRouter.js      ← MODIFIED: PUT /:id, PATCH /:id/rating, PUT /:id/items, DELETE /:id ADDED
            └── transactionService.js     ← MODIFIED: update, updateRating, updateItems, remove ADDED
```

**Files NOT touched:**
- `Transaction.js`, `ReceiptItem.js` — models from Story 13.1
- `routes/index.js` — transactionRouter already mounted in Story 13.2
- `src/models/index.js` — all models registered
- `migrations/` — no schema changes in this story
- `src/shared/*`, `src/features/wallets/*`, `src/features/categories/*`, `src/features/auth/*`

**State after this story — transactions feature complete (API only):**

```
hemat-api/
└── src/
    └── features/
        └── transactions/
            ├── Transaction.js            (Story 13.1 — unchanged)
            ├── ReceiptItem.js            (Story 13.1 — unchanged)
            ├── transactionController.js  (Story 13.2: getAll, create | Story 13.3: update, updateRating, updateItems, remove)
            ├── transactionRouter.js      (Story 13.2: GET/, POST/ | Story 13.3: PUT/:id, PATCH/:id/rating, PUT/:id/items, DELETE/:id)
            └── transactionService.js     (Story 13.2: findAll, create | Story 13.3: update, updateRating, updateItems, remove)
```

Frontend migration (Story 13.4) completes the transactions epic.

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 13, Story 13.3 (all ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Layered Architecture Contracts", service AppError pattern, `Wallet.increment` atomic pattern]
- [Source: `_bmad-output/implementation-artifacts/13-2-transactions-rest-api-read-and-create.md` — `sequelize.transaction()` callback pattern, `Wallet.increment()`, `toDTO()`, `as: 'items'`, pre-flight ownership check pattern]
- [Source: `_bmad-output/implementation-artifacts/12-2-categories-rest-api-endpoints.md` — `Object.prototype.hasOwnProperty.call(data, 'field')` for explicit null clearing]
- [Source: `_bmad-output/implementation-artifacts/13-1-transactions-database-migration-and-models.md` — `onDelete: 'CASCADE'` on `receipt_items.transaction_id`, `onDelete: 'RESTRICT'` on wallet/category FKs, `amount` sign convention]
- Sequelize v6 Transactions: https://sequelize.org/docs/v6/other-topics/transactions/
- Sequelize v6 `increment`/`decrement`: https://sequelize.org/docs/v6/core-concepts/model-instances/#incrementing-and-decrementing-integer-values

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 6 ACs verified: PUT update fields + wallet balance correction, PUT items with amount recalculation, PATCH rating, DELETE with balance reversal, validation, 404 on wrong user
- Wallet balance atomically updated in all scenarios (amount change, items replace, delete)

### File List

- `hemat-api/src/features/transactions/transactionService.js` — MODIFIED (update, updateRating, updateItems, remove added)
- `hemat-api/src/features/transactions/transactionController.js` — MODIFIED (4 new exports)
- `hemat-api/src/features/transactions/transactionRouter.js` — MODIFIED (PUT/:id, PATCH/:id/rating, PUT/:id/items, DELETE/:id)
