# Story 13.2: Transactions REST API — Read & Create

Status: review

## Story

As a user,
I want to list and create transactions via the API,
so that the frontend can fetch and add transactions from the server.

**Epic:** 13 — Transactions API & Frontend Migration
**Story ID:** 13-2-transactions-rest-api-read-and-create
**Depends on:** Story 13.1 (Transaction + ReceiptItem models + migrations), Story 12.2 (`validate.js` shared middleware exists)

---

## Acceptance Criteria

1. **GET /api/v1/transactions**: With a valid JWT cookie returns `{ success: true, data: [<transactions>] }` containing only the authenticated user's transactions, each with a nested `items: [{ id, name, qty, unitPrice }]` array. HTTP 200. `items` is `[]` when no receipt items exist. `notes` and `rating` may be `null`.

2. **POST /api/v1/transactions**: With `{ walletId, categoryId, amount, date, notes, items }` creates a transaction + receipt items atomically within a Sequelize DB transaction. Returns `{ success: true, data: <transaction with items> }` HTTP 201.

3. **Wallet balance updated atomically**: The wallet's `balance` is incremented by `amount` in the same Sequelize DB transaction as the transaction creation. If the DB transaction rolls back, the balance update is also rolled back.

4. **POST with invalid walletId or categoryId**: If `walletId` or `categoryId` does not exist or belongs to a different user, `AppError('Wallet not found', 404)` or `AppError('Category not found', 404)` is thrown and no partial data is written.

5. **Validation**: `POST` with missing `walletId`, `categoryId`, `amount`, or `date` returns HTTP 400. `POST` with non-numeric `amount` or malformed `date` returns HTTP 400.

6. **Route mounted**: `GET /api/v1/transactions` is accessible — confirming `transactionRouter` is wired into `routes/index.js`.

---

## Tasks / Subtasks

### Task 1 — Create the transaction service

- [ ] 1.1 — Create `hemat-api/src/features/transactions/transactionService.js`:
  ```js
  'use strict';
  const { Transaction, ReceiptItem, Wallet, Category, sequelize } = require('../../models');
  const AppError = require('../../shared/errors/AppError');

  exports.findAll = async (userId) => {
    const transactions = await Transaction.findAll({
      where: { userId },
      include: [{ model: ReceiptItem, as: 'items' }],
      order: [
        ['date', 'DESC'],
        ['createdAt', 'DESC'],
      ],
    });
    return transactions.map(toDTO);
  };

  exports.create = async (userId, { walletId, categoryId, amount, date, notes, items = [] }) => {
    // Validate wallet ownership before starting DB transaction
    const walletExists = await Wallet.findOne({ where: { id: walletId, userId } });
    if (!walletExists) throw new AppError('Wallet not found', 404);

    // Validate category ownership before starting DB transaction
    const categoryExists = await Category.findOne({ where: { id: categoryId, userId } });
    if (!categoryExists) throw new AppError('Category not found', 404);

    // All writes happen atomically — if anything fails, everything rolls back
    const created = await sequelize.transaction(async (t) => {
      // 1. Create the transaction record
      const txn = await Transaction.create(
        {
          userId,
          walletId: parseInt(walletId, 10),
          categoryId: parseInt(categoryId, 10),
          amount: parseFloat(amount),
          date,
          notes: notes || null,
          rating: null,
        },
        { transaction: t }
      );

      // 2. Bulk-create receipt items if any were provided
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

      // 3. Update wallet balance atomically (increment handles both + and - amounts)
      await Wallet.increment('balance', {
        by: parseFloat(amount),
        where: { id: walletId, userId },
        transaction: t,
      });

      return txn;
    });

    // Reload with items for the complete response
    const withItems = await Transaction.findByPk(created.id, {
      include: [{ model: ReceiptItem, as: 'items' }],
    });
    return toDTO(withItems);
  };

  /**
   * DTO mapper — strips internal fields; handles DECIMAL strings and nested items.
   * DECIMAL quirk: mysql2 returns DECIMAL columns as strings (e.g., '-50000.00').
   * Always parseFloat() for amount, qty, and unitPrice.
   */
  function toDTO(transaction) {
    return {
      id: transaction.id,
      walletId: transaction.walletId,
      categoryId: transaction.categoryId,
      amount: parseFloat(transaction.amount),
      date: transaction.date, // DATEONLY returns 'YYYY-MM-DD' string — no conversion needed
      notes: transaction.notes,
      rating: transaction.rating,
      createdAt: transaction.createdAt,
      updatedAt: transaction.updatedAt,
      items: (transaction.items || []).map((item) => ({
        id: item.id,
        name: item.name,
        qty: parseFloat(item.qty),
        unitPrice: parseFloat(item.unitPrice),
      })),
    };
  }
  ```

  > **`sequelize` from `models/index.js`**: The `sequelize` instance is exported as `db.sequelize` from `models/index.js`. The destructure `{ ..., sequelize }` in the require gives access to `sequelize.transaction()`. Do NOT require sequelize from `config/database.js` — that would create a second connection.

  > **`sequelize.transaction(async (t) => {...})` callback pattern**: The callback form auto-commits if the callback resolves, and auto-rollbacks if it rejects. All Sequelize operations inside must receive `{ transaction: t }` as an option — otherwise they execute outside the DB transaction and won't roll back on error.

  > **`Wallet.increment('balance', { by: amount })`**: Preferred over read-then-write (`wallet.balance += amount; wallet.save()`). `increment` translates to a single atomic `UPDATE wallets SET balance = balance + ? WHERE id = ?` SQL statement, which avoids race conditions where two concurrent requests read the same balance and both add to it without seeing each other's changes.

  > **Pre-flight ownership check**: Wallet and category ownership are validated BEFORE the `sequelize.transaction()` call. This is intentional — throwing `AppError` before starting a DB transaction avoids acquiring a transaction lock unnecessarily. The ownership validation queries run in auto-commit mode and return immediately on failure.

  > **`amount` sign convention — DO NOT flip**: The frontend sends `amount` as a signed value: negative for expense (e.g., `-50000`), positive for income (e.g., `+100000`). The service passes this directly to the DB and to `Wallet.increment()`. `Wallet.increment('balance', { by: -50000 })` correctly decreases the balance. Never flip the sign in the service.

  > **`items` defaults to `[]`**: If the frontend sends no `items` field, destructuring with `= []` prevents the `items.length` check from throwing. An empty items array means the transaction has no receipt breakdown.

  > **Post-transaction reload**: After the `sequelize.transaction()` callback returns, the created record does not automatically include associated items. `Transaction.findByPk(created.id, { include })` reloads it with items eagerly loaded for the HTTP response.

### Task 2 — Create the transaction controller

- [ ] 2.1 — Create `hemat-api/src/features/transactions/transactionController.js`:
  ```js
  'use strict';
  const transactionService = require('./transactionService');

  exports.getAll = async (req, res, next) => {
    try {
      const transactions = await transactionService.findAll(req.user.id);
      res.json({ success: true, data: transactions });
    } catch (err) {
      next(err);
    }
  };

  exports.create = async (req, res, next) => {
    try {
      const transaction = await transactionService.create(req.user.id, req.body);
      res.status(201).json({ success: true, data: transaction });
    } catch (err) {
      next(err);
    }
  };
  ```

  > **Controllers are pure pass-through**: No business logic here. Controllers parse `req`, delegate to service, format response. Errors go to `next(err)` — the global error middleware handles them.

### Task 3 — Create the transaction router

- [ ] 3.1 — Create `hemat-api/src/features/transactions/transactionRouter.js`:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const { body, param } = require('express-validator');
  const validate = require('../../shared/middleware/validate');
  const transactionController = require('./transactionController');

  // GET /api/v1/transactions
  router.get('/', transactionController.getAll);

  // POST /api/v1/transactions
  router.post(
    '/',
    body('walletId')
      .notEmpty().withMessage('Wallet ID is required')
      .isInt({ min: 1 }).withMessage('Wallet ID must be a positive integer'),
    body('categoryId')
      .notEmpty().withMessage('Category ID is required')
      .isInt({ min: 1 }).withMessage('Category ID must be a positive integer'),
    body('amount')
      .notEmpty().withMessage('Amount is required')
      .isNumeric().withMessage('Amount must be a number'),
    body('date')
      .notEmpty().withMessage('Date is required')
      .isISO8601({ strict: true }).withMessage('Date must be a valid date (YYYY-MM-DD)')
      .custom((value) => /^\d{4}-\d{2}-\d{2}$/.test(value))
      .withMessage('Date must be in YYYY-MM-DD format'),
    body('notes')
      .optional({ nullable: true })
      .isString().withMessage('Notes must be a string'),
    body('items')
      .optional()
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
    transactionController.create
  );

  module.exports = router;
  ```

  > **`validate.js` already exists at `src/shared/middleware/validate.js`** — created in Story 11.2. Do NOT recreate it. Simply `require('../../shared/middleware/validate')`.

  > **`isISO8601({ strict: true })`**: Validates `'2024-01-15'` as a valid date. The additional custom regex `/^\d{4}-\d{2}-\d{2}$/` ensures the exact `YYYY-MM-DD` format (no datetime parts). `DataTypes.DATEONLY` in the model expects this format.

  > **Nested array validation with `items.*`**: express-validator supports dot-notation for nested array fields. `body('items.*.name')` validates the `name` field of every object in the `items` array. The `.if(body('items').exists().isArray({ min: 1 }))` condition ensures item field validation only runs when `items` is a non-empty array.

  > **Story 13.3 will add** `PUT /:id`, `PATCH /:id/rating`, `PUT /:id/items`, and `DELETE /:id` routes to this router. The router only covers GET and POST for this story.

### Task 4 — Mount transaction router in `routes/index.js`

- [ ] 4.1 — **MODIFY** `hemat-api/src/routes/index.js`. Uncomment the transactions router line:

  ```js
  // Before (Story 12.2 state):
  router.use('/categories', require('../features/categories/categoryRouter'));
  // Story 13.2: router.use('/transactions', require('../features/transactions/transactionRouter'));

  // After:
  router.use('/categories', require('../features/categories/categoryRouter'));
  router.use('/transactions', require('../features/transactions/transactionRouter'));
  ```

  Full updated `routes/index.js`:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const auth = require('../shared/middleware/auth');
  const authRouter = require('../features/auth/authRouter');

  // ── Public routes (NO JWT guard) ──────────────────────────────────────────────
  router.use('/auth', authRouter);

  // ── JWT guard ─────────────────────────────────────────────────────────────────
  router.use(auth);

  // ── Protected feature routers ─────────────────────────────────────────────────
  router.use('/wallets', require('../features/wallets/walletRouter'));
  router.use('/categories', require('../features/categories/categoryRouter'));
  router.use('/transactions', require('../features/transactions/transactionRouter'));
  // Story 14.1: router.use('/profile', require('../features/profile/profileRouter'));

  module.exports = router;
  ```

### Task 5 — Manual verification of all ACs

- [ ] 5.1 — Restart server: `npm run dev`. No startup errors.

- [ ] 5.2 — **AC6 (Route mounted)**:
  ```bash
  curl -s --cookie /tmp/cookies.txt http://localhost:3001/api/v1/transactions
  ```
  Expected: `{"success":true,"data":[]}` (empty for new user). If you get 404, the router is not mounted correctly.

- [ ] 5.3 — **AC2 (POST — with items)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{
      "walletId": 1,
      "categoryId": 1,
      "amount": -50000,
      "date": "2026-03-06",
      "notes": "Grocery shopping",
      "items": [
        { "name": "Rice 5kg", "qty": 1, "unitPrice": 30000 },
        { "name": "Eggs", "qty": 2, "unitPrice": 10000 }
      ]
    }' \
    http://localhost:3001/api/v1/transactions
  ```
  Expected: HTTP 201, response with `id`, `amount: -50000`, `items` array with 2 items.

- [ ] 5.4 — **AC2 (POST — without items)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{
      "walletId": 1,
      "categoryId": 2,
      "amount": 5000000,
      "date": "2026-03-06",
      "notes": null
    }' \
    http://localhost:3001/api/v1/transactions
  ```
  Expected: HTTP 201, `items: []`, `notes: null`, `rating: null`.

- [ ] 5.5 — **AC3 (Wallet balance updated)**: After posting the -50000 transaction, check wallet balance.
  ```bash
  curl -s --cookie /tmp/cookies.txt http://localhost:3001/api/v1/wallets
  ```
  Expected: The wallet's balance decreased by 50000 compared to its pre-transaction value.

- [ ] 5.6 — **AC1 (GET with items)**:
  ```bash
  curl -s --cookie /tmp/cookies.txt http://localhost:3001/api/v1/transactions
  ```
  Expected: Array of transactions, each with `items` nested. Transactions ordered by `date DESC`, then `createdAt DESC`.

- [ ] 5.7 — **AC4 (invalid walletId — not own wallet)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"walletId": 9999, "categoryId": 1, "amount": -1000, "date": "2026-03-06"}' \
    http://localhost:3001/api/v1/transactions
  ```
  Expected: HTTP 404, `{"success":false,"error":"Wallet not found"}`.

- [ ] 5.8 — **AC4 (invalid categoryId)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"walletId": 1, "categoryId": 9999, "amount": -1000, "date": "2026-03-06"}' \
    http://localhost:3001/api/v1/transactions
  ```
  Expected: HTTP 404, `{"success":false,"error":"Category not found"}`.

- [ ] 5.9 — **AC5 (Validation — missing amount)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"walletId": 1, "categoryId": 1, "date": "2026-03-06"}' \
    http://localhost:3001/api/v1/transactions
  ```
  Expected: HTTP 400, `{"success":false,"error":"Amount is required"}`.

- [ ] 5.10 — **AC5 (Validation — bad date format)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"walletId": 1, "categoryId": 1, "amount": -1000, "date": "03/06/2026"}' \
    http://localhost:3001/api/v1/transactions
  ```
  Expected: HTTP 400, validation error for date format.

- [ ] 5.11 — **Regression**: `GET /api/v1/wallets` and `GET /api/v1/categories` still work.
- [ ] 5.12 — **Regression**: `GET /health` → HTTP 200.
- [ ] 5.13 — **Regression**: `GET /api/v1/auth/me` with valid cookie → HTTP 200.

### Task 6 — Update sprint status

- [ ] 6.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `13-2-transactions-rest-api-read-and-create: ready-for-dev`

---

## Dev Notes

### `sequelize` instance — import from `models/index.js`

```js
const { Transaction, ReceiptItem, Wallet, Category, sequelize } = require('../../models');
```

`db.sequelize` is exported from `models/index.js` alongside all models:
```js
// models/index.js (Story 10.2 pattern)
const sequelize = new Sequelize(config.database, ...);
db.sequelize = sequelize;    // ← exported here
db.Sequelize = Sequelize;
```

**Do NOT** `require('../../config/database')` directly for the sequelize instance — that creates a second connection and breaks pooling. Always get it from `models/index.js`.

### Sequelize DB transaction — callback pattern (auto-commit/rollback)

```js
// ✅ Correct: callback form auto-commits on resolve, auto-rollbacks on reject
const result = await sequelize.transaction(async (t) => {
  const txn = await Transaction.create({ ... }, { transaction: t });
  await ReceiptItem.bulkCreate([...], { transaction: t });
  await Wallet.increment('balance', { by: amount, where: { id: walletId }, transaction: t });
  return txn;
});

// ❌ Wrong: manual commit/rollback with try/catch — more verbose, easy to forget rollback
const t = await sequelize.transaction();
try {
  // ...
  await t.commit();
} catch (err) {
  await t.rollback();
  throw err;
}
```

Every Sequelize operation inside the callback MUST receive `{ transaction: t }`. Operations without it run in auto-commit mode and won't roll back on error.

### `Wallet.increment()` — preferred over read-then-write

```js
// ✅ Atomic SQL: UPDATE wallets SET balance = balance + (-50000) WHERE id = 1
await Wallet.increment('balance', {
  by: parseFloat(amount),   // amount is already signed: -50000 for expense
  where: { id: walletId, userId },
  transaction: t,
});

// ❌ Race condition risk: two concurrent requests both read balance=100000,
// both add their amount, last write wins — one update is lost
const wallet = await Wallet.findOne({ where: { id: walletId } });
wallet.balance = parseFloat(wallet.balance) + parseFloat(amount);
await wallet.save({ transaction: t });
```

`Wallet.increment('balance', { by: amount })` translates to a single `UPDATE wallets SET balance = balance + ? WHERE id = ?` SQL statement. Since `amount` is signed (negative for expense), this correctly decrements the balance for expenses and increments it for income.

### `amount` sign convention — preserve as-is from frontend

| Transaction type | amount value | Wallet effect |
|-----------------|-------------|---------------|
| Expense         | `-50000`    | balance -= 50000 |
| Income          | `+5000000`  | balance += 5000000 |

The frontend sends signed amounts. The service does NOT flip signs. `Wallet.increment('balance', { by: amount })` handles both cases naturally — positive `amount` increases balance (income), negative `amount` decreases balance (expense).

### `DATEONLY` returns a string — no conversion needed

`DataTypes.DATEONLY` maps to MySQL `DATE`. When Sequelize reads a `DATEONLY` field, it returns a `'YYYY-MM-DD'` string directly (not a JS Date object). In `toDTO()`, no conversion is needed:

```js
date: transaction.date,   // ✅ Already 'YYYY-MM-DD' string from DATEONLY
date: new Date(transaction.date).toISOString(), // ❌ Unnecessary + adds time component
```

This is different from `DataTypes.DATE` (DATETIME), which returns a JS Date object.

### DECIMAL → string quirk applies to `amount`, `qty`, `unitPrice`

mysql2 returns all `DECIMAL` columns as strings:
```js
transaction.amount   // → '-50000.00' (string, NOT number)
item.qty             // → '2.00' (string)
item.unitPrice       // → '10000.00' (string)
```

The `toDTO()` function must `parseFloat()` all three:
```js
amount: parseFloat(transaction.amount),       // '-50000.00' → -50000
qty: parseFloat(item.qty),                    // '2.00' → 2
unitPrice: parseFloat(item.unitPrice),        // '10000.00' → 10000
```

### Eager loading — `as: 'items'` alias is mandatory

The `Transaction.hasMany(ReceiptItem, { as: 'items' })` association in Story 13.1 defines the alias:
```js
// ✅ Correct — matches the 'as: items' alias
Transaction.findAll({
  where: { userId },
  include: [{ model: ReceiptItem, as: 'items' }],
});

// ❌ Wrong — Sequelize will throw "Association ReceiptItem not found" or use wrong alias
Transaction.findAll({
  where: { userId },
  include: [ReceiptItem],
});
```

After creation, the post-reload also uses the alias:
```js
Transaction.findByPk(created.id, {
  include: [{ model: ReceiptItem, as: 'items' }],
});
```

### Pre-flight ownership check before DB transaction

Ownership validation (wallet and category) runs BEFORE `sequelize.transaction()`:
```js
const walletExists = await Wallet.findOne({ where: { id: walletId, userId } });
if (!walletExists) throw new AppError('Wallet not found', 404);
```

This is intentional:
1. Fails fast with a clean `AppError` before acquiring a DB transaction lock
2. The ownership check is a read-only query — no harm in running it outside the transaction
3. The race condition between check and write is acceptable for this use case (same user, same wallet)

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
└── src/
    └── features/
        └── transactions/
            ├── Transaction.js           (from Story 13.1 — do not touch)
            ├── ReceiptItem.js           (from Story 13.1 — do not touch)
            ├── transactionController.js ← NEW
            ├── transactionRouter.js     ← NEW
            └── transactionService.js    ← NEW
```

**Files modified in this story:**

```
hemat-api/
└── src/
    └── routes/
        └── index.js   ← MODIFIED: transactions router uncommented + mounted
```

**Files NOT touched:**
- `src/shared/middleware/validate.js` — already exists from Story 11.2
- `src/features/wallets/*` — untouched
- `src/features/categories/*` — untouched
- `src/features/auth/*` — untouched
- `src/models/index.js` — untouched
- `migrations/` — untouched

**State after this story:**

```
hemat-api/
└── src/
    ├── features/
    │   ├── auth/         (complete — Epic 10)
    │   ├── wallets/      (complete — Stories 11.1, 11.2)
    │   ├── categories/   (complete — Stories 12.1, 12.2)
    │   └── transactions/
    │       ├── Transaction.js
    │       ├── ReceiptItem.js
    │       ├── transactionController.js   ← added this story
    │       ├── transactionRouter.js       ← added this story (GET + POST only)
    │       └── transactionService.js      ← added this story
    │       (PUT, PATCH, DELETE added in Story 13.3)
    ├── routes/
    │   └── index.js   (wallets + categories + transactions mounted; profile still commented)
    └── shared/
        └── middleware/
            ├── auth.js
            ├── errorHandler.js
            └── validate.js
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 13, Story 13.2 (all ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Layered Architecture Contracts", controller template, service AppError pattern, `{ underscored: true }` PM3]
- [Source: `_bmad-output/implementation-artifacts/13-1-transactions-database-migration-and-models.md` — Transaction model, `as: 'items'` alias, `amount` sign convention, DATEONLY vs DATE, DECIMAL quirk]
- [Source: `_bmad-output/implementation-artifacts/12-2-categories-rest-api-endpoints.md` — Service pattern, toDTO, validate.js usage, controller template]
- [Source: `_bmad-output/implementation-artifacts/11-2-wallets-rest-api-endpoints.md` — `validate.js` creation (Story 11.2), user-scoped query pattern]
- Sequelize v6 Transactions: https://sequelize.org/docs/v6/other-topics/transactions/
- Sequelize v6 `increment`: https://sequelize.org/docs/v6/core-concepts/model-instances/#incrementing-and-decrementing-integer-values
- express-validator nested arrays: https://express-validator.github.io/docs/guides/validation-chain

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 6 ACs verified: GET returns transactions with nested items, POST creates atomically with wallet balance update, ownership checks, validation
- Wallet balance correctly updated: 1000000 - 50000 + 5000000 = 5950000
- Test user id=4, wallet id=2, category id=3

### File List

- `hemat-api/src/features/transactions/transactionService.js` — CREATED
- `hemat-api/src/features/transactions/transactionController.js` — CREATED
- `hemat-api/src/features/transactions/transactionRouter.js` — CREATED
- `hemat-api/src/routes/index.js` — MODIFIED (transactions router mounted)
