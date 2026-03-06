# Story 13.1: Transactions Database Migration & Models

Status: review

## Story

As a developer,
I want `transactions` and `receipt_items` MySQL tables with Sequelize models,
so that transaction data is persisted server-side with proper associations.

**Epic:** 13 — Transactions API & Frontend Migration
**Story ID:** 13-1-transactions-database-migration-and-models
**Depends on:** Story 11.1 (Wallet model), Story 12.1 (Category model), Story 10.2 (User model + `models/index.js` pattern)

---

## Acceptance Criteria

1. **`transactions` table created**: `npx sequelize db:migrate` creates the `transactions` table with: `id`, `user_id` (FK → users), `wallet_id` (FK → wallets), `category_id` (FK → categories), `amount` (DECIMAL), `date` (DATE), `notes` (TEXT, nullable), `rating` (TINYINT, nullable, 1–5), `created_at`, `updated_at`.

2. **`receipt_items` table created**: Same migration run creates the `receipt_items` table with: `id`, `transaction_id` (FK → transactions, CASCADE DELETE), `name` (STRING), `qty` (DECIMAL), `unit_price` (DECIMAL), `created_at`, `updated_at`.

3. **Both models use `underscored: true`**: `Transaction.js` and `ReceiptItem.js` both use `{ underscored: true }` in `Model.init()` options.

4. **ReceiptItem cascade association**: `Transaction.hasMany(ReceiptItem)` and `ReceiptItem.belongsTo(Transaction)` are defined with `onDelete: 'CASCADE'` — deleting a transaction deletes all its receipt items.

5. **Transaction FK associations**: `Transaction.belongsTo(Wallet)` and `Transaction.belongsTo(Category)` are defined in `Transaction.associate()`.

6. **Inverse associations activated**: `User.hasMany(Transaction)` in `User.js`; `Wallet.hasMany(Transaction)` in `Wallet.js`; `Category.hasMany(Transaction)` in `Category.js`.

7. **Migration reversible**: `npx sequelize db:migrate:undo:all` (or two sequential undos) removes both tables cleanly.

---

## Tasks / Subtasks

### Task 1 — Create `src/features/transactions/` directory

- [ ] 1.1 — Create `hemat-api/src/features/transactions/` directory. This story adds `Transaction.js` and `ReceiptItem.js`; the router/controller/service are added in Stories 13.2 and 13.3.

### Task 2 — Create the `transactions` migration

- [ ] 2.1 — Generate migration file:
  ```bash
  cd hemat-api
  npx sequelize migration:generate --name create-transactions
  ```

- [ ] 2.2 — Replace the generated body:
  ```js
  'use strict';

  /** @type {import('sequelize-cli').Migration} */
  module.exports = {
    async up(queryInterface, Sequelize) {
      await queryInterface.createTable('transactions', {
        id: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        user_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: { model: 'users', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        wallet_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: { model: 'wallets', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT', // Prevent deleting wallets that have transactions
        },
        category_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: { model: 'categories', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'RESTRICT', // Prevent deleting categories that have transactions
        },
        amount: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          // Negative = expense, positive = income (matches frontend convention)
        },
        date: {
          type: Sequelize.DATEONLY, // MySQL DATE — stores YYYY-MM-DD, no time component
          allowNull: false,
        },
        notes: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        rating: {
          type: Sequelize.TINYINT,
          allowNull: true,
          // Valid range: 1–5 (enforced in service layer, not DB constraint)
        },
        created_at: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updated_at: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
        },
      });
    },

    async down(queryInterface, Sequelize) {
      await queryInterface.dropTable('transactions');
    },
  };
  ```

  > **`wallet_id` and `category_id` use `onDelete: 'RESTRICT'`**: This prevents deleting a wallet or category that has associated transactions. The frontend already enforces this ("Cannot delete wallet with transactions"), and the DB provides a safety net. Contrast with `user_id` which uses `CASCADE` — deleting a user removes all their data.

  > **`amount` sign convention**: Negative values = expense, positive = income. This matches the existing frontend Dexie data shape. The service layer preserves this convention.

  > **`date` uses `Sequelize.DATEONLY`**: Maps to MySQL `DATE` type (YYYY-MM-DD). NOT `Sequelize.DATE` (which would be `DATETIME`). The frontend stores dates as `'2024-01-15'` strings — `DATEONLY` preserves this exactly.

  > **`rating` range (1–5) not enforced at DB level**: `TINYINT` accepts 0–127. The service validates the range before insert. A DB CHECK constraint could enforce this but adds migration complexity.

### Task 3 — Create the `receipt_items` migration

- [ ] 3.1 — Generate migration file:
  ```bash
  npx sequelize migration:generate --name create-receipt-items
  ```

- [ ] 3.2 — Replace the generated body:
  ```js
  'use strict';

  /** @type {import('sequelize-cli').Migration} */
  module.exports = {
    async up(queryInterface, Sequelize) {
      await queryInterface.createTable('receipt_items', {
        id: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        transaction_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: { model: 'transactions', key: 'id' },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE', // Deleting a transaction cascades to its receipt items
        },
        name: {
          type: Sequelize.STRING,
          allowNull: false,
        },
        qty: {
          type: Sequelize.DECIMAL(10, 2),
          allowNull: false,
          defaultValue: 1,
        },
        unit_price: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          defaultValue: 0,
        },
        created_at: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updated_at: {
          allowNull: false,
          type: Sequelize.DATE,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
        },
      });
    },

    async down(queryInterface, Sequelize) {
      await queryInterface.dropTable('receipt_items');
    },
  };
  ```

  > **Migration order matters**: `receipt_items` migration MUST run AFTER `transactions` because it references `transactions.id`. Sequelize CLI runs migrations in timestamp order — the `create-transactions` file must have an earlier timestamp than `create-receipt-items`. Since you generate them sequentially, this is automatic.

  > **`onDelete: 'CASCADE'` on `transaction_id`**: Deleting a transaction automatically deletes all its receipt items at the DB level. The service layer also does this explicitly (`ReceiptItem.destroy({ where: { transactionId } })`) as a belt-and-suspenders approach.

### Task 4 — Create the `Transaction` Sequelize model

- [ ] 4.1 — Create `hemat-api/src/features/transactions/Transaction.js`:
  ```js
  'use strict';
  const { Model, DataTypes } = require('sequelize');

  module.exports = (sequelize) => {
    class Transaction extends Model {
      static associate(models) {
        Transaction.belongsTo(models.User, {
          foreignKey: 'userId',
          onDelete: 'CASCADE',
        });
        Transaction.belongsTo(models.Wallet, {
          foreignKey: 'walletId',
          onDelete: 'RESTRICT',
        });
        Transaction.belongsTo(models.Category, {
          foreignKey: 'categoryId',
          onDelete: 'RESTRICT',
        });
        Transaction.hasMany(models.ReceiptItem, {
          foreignKey: 'transactionId',
          onDelete: 'CASCADE',
          as: 'items', // Use 'items' alias for eager loading: include: [{ model: ReceiptItem, as: 'items' }]
        });
      }
    }

    Transaction.init(
      {
        userId: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        walletId: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        categoryId: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        amount: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
          // Negative = expense, positive = income
        },
        date: {
          type: DataTypes.DATEONLY, // Maps to MySQL DATE — returns 'YYYY-MM-DD' string
          allowNull: false,
        },
        notes: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        rating: {
          type: DataTypes.TINYINT,
          allowNull: true,
          // Valid range enforced in service: 1–5
        },
      },
      {
        sequelize,
        modelName: 'Transaction',
        underscored: true, // REQUIRED: userId → user_id, walletId → wallet_id, etc. (PM3)
      }
    );

    return Transaction;
  };
  ```

  **Field mapping** (confirmed by `underscored: true`):

  | Model field   | DB column       |
  |--------------|-----------------|
  | `userId`     | `user_id`        |
  | `walletId`   | `wallet_id`      |
  | `categoryId` | `category_id`    |
  | `createdAt`  | `created_at`     |
  | `updatedAt`  | `updated_at`     |

  > **`as: 'items'` alias**: The `hasMany(ReceiptItem, { as: 'items' })` alias allows eager loading with `include: [{ model: ReceiptItem, as: 'items' }]` in the service. Story 13.2 uses this to return transactions with their receipt items nested.

### Task 5 — Create the `ReceiptItem` Sequelize model

- [ ] 5.1 — Create `hemat-api/src/features/transactions/ReceiptItem.js`:
  ```js
  'use strict';
  const { Model, DataTypes } = require('sequelize');

  module.exports = (sequelize) => {
    class ReceiptItem extends Model {
      static associate(models) {
        ReceiptItem.belongsTo(models.Transaction, {
          foreignKey: 'transactionId',
          onDelete: 'CASCADE',
        });
      }
    }

    ReceiptItem.init(
      {
        transactionId: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        qty: {
          type: DataTypes.DECIMAL(10, 2),
          allowNull: false,
          defaultValue: 1,
        },
        unitPrice: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
          defaultValue: 0,
        },
      },
      {
        sequelize,
        modelName: 'ReceiptItem',
        underscored: true, // REQUIRED: transactionId → transaction_id, unitPrice → unit_price (PM3)
      }
    );

    return ReceiptItem;
  };
  ```

  **Field mapping** (confirmed by `underscored: true`):

  | Model field      | DB column          |
  |-----------------|--------------------|
  | `transactionId` | `transaction_id`   |
  | `unitPrice`     | `unit_price`        |
  | `createdAt`     | `created_at`        |
  | `updatedAt`     | `updated_at`        |

### Task 6 — Register both models in `models/index.js`

- [ ] 6.1 — **MODIFY** `hemat-api/src/models/index.js`. Uncomment both Transaction and ReceiptItem lines (added as roadmap in Story 10.2):

  ```js
  // Before:
  // Story 13.1: const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
  // Story 13.1: const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);

  // After:
  const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
  db[Transaction.name] = Transaction;  // key: 'Transaction'

  const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);
  db[ReceiptItem.name] = ReceiptItem;  // key: 'ReceiptItem'
  ```

  > **Registration order**: `Transaction` must be registered before `ReceiptItem` because `ReceiptItem.associate()` references `models.Transaction`. Since associations run after all registrations, the order doesn't technically matter — but keeping it logical (parent before child) aids readability.

  Final full registration block after this story:
  ```js
  const User = require('../features/auth/User')(sequelize, Sequelize.DataTypes);
  db[User.name] = User;

  const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
  db[Wallet.name] = Wallet;

  const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);
  db[Category.name] = Category;

  const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
  db[Transaction.name] = Transaction;

  const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);
  db[ReceiptItem.name] = ReceiptItem;

  // All stories registered — no more commented roadmap lines
  ```

### Task 7 — Activate inverse associations in existing models

Three existing model files need new `hasMany(Transaction)` associations added.

- [ ] 7.1 — **MODIFY** `hemat-api/src/features/auth/User.js` — uncomment the Transaction line:
  ```js
  static associate(models) {
    User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
    User.hasMany(models.Category, { foreignKey: 'userId', onDelete: 'CASCADE' });
    User.hasMany(models.Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' }); // ← uncomment
  }
  ```

- [ ] 7.2 — **MODIFY** `hemat-api/src/features/wallets/Wallet.js` — add `hasMany(Transaction)` to `associate()`:
  ```js
  static associate(models) {
    Wallet.belongsTo(models.User, { foreignKey: 'userId', onDelete: 'CASCADE' });
    Wallet.hasMany(models.Transaction, { foreignKey: 'walletId' }); // ← ADD
  }
  ```
  > This enables `wallet.getTransactions()` for future use. `onDelete` is omitted — the DB-level `RESTRICT` on the FK prevents deleting wallets with transactions; there is no cascade.

- [ ] 7.3 — **MODIFY** `hemat-api/src/features/categories/Category.js` — add `hasMany(Transaction)` to `associate()`:
  ```js
  static associate(models) {
    Category.belongsTo(models.User, { foreignKey: 'userId', onDelete: 'CASCADE' });
    Category.hasMany(models.Transaction, { foreignKey: 'categoryId' }); // ← ADD
  }
  ```

### Task 8 — Run and verify migrations

- [ ] 8.1 — Run all pending migrations:
  ```bash
  cd hemat-api
  npx sequelize db:migrate
  ```
  Expected: both `create-transactions` and `create-receipt-items` run sequentially.

- [ ] 8.2 — Verify `transactions` table:
  ```sql
  USE hemat_dev;
  DESCRIBE transactions;
  ```
  Expected columns: `id`, `user_id`, `wallet_id`, `category_id`, `amount`, `date`, `notes`, `rating`, `created_at`, `updated_at`.

- [ ] 8.3 — Verify `receipt_items` table:
  ```sql
  DESCRIBE receipt_items;
  ```
  Expected columns: `id`, `transaction_id`, `name`, `qty`, `unit_price`, `created_at`, `updated_at`.

- [ ] 8.4 — Verify FK constraints:
  ```sql
  SELECT TABLE_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_NAME IN ('transactions', 'receipt_items')
    AND REFERENCED_TABLE_NAME IS NOT NULL;
  ```
  Expected: `transactions.user_id → users.id`, `transactions.wallet_id → wallets.id`, `transactions.category_id → categories.id`, `receipt_items.transaction_id → transactions.id`.

- [ ] 8.5 — Test rollback (both tables):
  ```bash
  npx sequelize db:migrate:undo   # undoes receipt_items
  npx sequelize db:migrate:undo   # undoes transactions
  ```
  Re-run `npx sequelize db:migrate` after confirming.

### Task 9 — Verify app starts and regression check

- [ ] 9.1 — `npm run dev` — server starts without errors.
- [ ] 9.2 — `GET /health` → HTTP 200 (regression).
- [ ] 9.3 — `GET /api/v1/auth/me` with valid cookie → HTTP 200 (regression).
- [ ] 9.4 — `GET /api/v1/wallets` → HTTP 200 (Story 11.2 regression).
- [ ] 9.5 — `GET /api/v1/categories` → HTTP 200 (Story 12.2 regression).

### Task 10 — Update sprint status

- [ ] 10.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `epic-13: in-progress`
  - Set `13-1-transactions-database-migration-and-models: ready-for-dev`

---

## Dev Notes

### Two models, two migrations — generate them in order

Generate `create-transactions` first, then `create-receipt-items`. Sequelize CLI names migrations with a timestamp prefix (e.g., `20260306120000-create-transactions.js`). The `receipt_items` migration references the `transactions` table — if `receipt_items` ran first, it would fail with "table 'transactions' doesn't exist".

Since CLI generates timestamps sequentially, running the two `migration:generate` commands one after the other guarantees correct order.

### `DataTypes.DATEONLY` vs `DataTypes.DATE`

| Sequelize type   | MySQL type | Returns in JS | Example value |
|-----------------|------------|---------------|---------------|
| `DATEONLY`      | `DATE`     | string        | `'2024-01-15'` |
| `DATE`          | `DATETIME` | Date object   | `2024-01-15T00:00:00.000Z` |

The frontend stores and sends dates as `'YYYY-MM-DD'` strings. Use `DataTypes.DATEONLY` to preserve this format exactly. Using `DataTypes.DATE` would add timezone conversion complexity.

### `amount` sign convention — preserve from frontend

The existing frontend (Dexie) stores:
- Expense transactions: `amount = -1000000` (negative)
- Income transactions: `amount = +500000` (positive)

The MySQL `amount DECIMAL(15, 2)` stores signed values. The API must preserve this convention:
- `POST /api/v1/transactions` accepts the signed amount directly from the frontend
- `GET /api/v1/transactions` returns the signed amount as-is
- The service does NOT flip signs — the frontend is responsible for sign convention

### `rating` is validated in the service layer (Story 13.2), not at DB level

`TINYINT` accepts 0–127. The valid range (1–5) is enforced by express-validator in the PATCH rating endpoint. A DB CHECK constraint `CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5)` would be more robust but adds migration complexity. For now, trust the service validation.

### `as: 'items'` alias is required for eager loading

In `Transaction.hasMany(ReceiptItem, { as: 'items' })`, the `as: 'items'` alias must be used consistently:

```js
// In transactionService.js (Story 13.2) — CORRECT:
Transaction.findAll({
  where: { userId },
  include: [{ model: ReceiptItem, as: 'items' }],
})

// Without 'as' — WRONG (Sequelize will complain about ambiguous association):
Transaction.findAll({ include: [ReceiptItem] })
```

The alias `'items'` matches the field name used in the frontend Redux state (`transaction.items`), making the mapping natural.

### Wallet and Category `hasMany(Transaction)` are new additions

Stories 11.1 and 12.1 did not add `hasMany(Transaction)` to `Wallet.js` and `Category.js` because Transaction didn't exist yet. These associations are added now (Task 7.2 and 7.3). They enable:
- `wallet.getTransactions()` — useful for balance validation in Story 13.2
- `category.getTransactions()` — useful for budget alert logic

Without these, the `include: [{ model: Wallet }]` in Transaction queries would work, but the reverse direction (from Wallet to its Transactions) would not.

### `onDelete: 'RESTRICT'` on wallet/category FKs

Unlike `user_id` (CASCADE — delete user, delete everything), `wallet_id` and `category_id` use `RESTRICT`. This means MySQL prevents deleting a wallet or category that has transactions. The frontend already enforces this ("Cannot delete wallet with transactions"), but the DB constraint is a safety net.

If the frontend calls `DELETE /api/v1/wallets/:id` on a wallet with transactions, MySQL will throw a foreign key constraint error. The service should catch this and return an appropriate `AppError`.

### `receipt_items` CASCADE vs Transaction-level delete

The `transaction_id` FK has `onDelete: 'CASCADE'`. When a transaction row is deleted:
1. MySQL automatically deletes all `receipt_items` rows with `transaction_id = <deleted_id>`
2. Story 13.3's service also does `ReceiptItem.destroy({ where: { transactionId } })` before deleting the transaction

The explicit service-level delete in Story 13.3 is belt-and-suspenders — it ensures the ORM is aware of the deletion (for any hooks or events). The DB CASCADE handles the case where deletion bypasses Sequelize.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
├── migrations/
│   ├── YYYYMMDDHHMMSS-create-transactions.js     ← NEW
│   └── YYYYMMDDHHMMSS-create-receipt-items.js    ← NEW
└── src/
    └── features/
        └── transactions/
            ├── Transaction.js     ← NEW (directory also new)
            └── ReceiptItem.js     ← NEW
```

**Files modified in this story:**

```
hemat-api/
└── src/
    ├── models/
    │   └── index.js              ← MODIFIED: Transaction + ReceiptItem registered (final state — no more roadmap comments)
    └── features/
        ├── auth/
        │   └── User.js           ← MODIFIED: User.hasMany(Transaction) uncommented
        ├── wallets/
        │   └── Wallet.js         ← MODIFIED: Wallet.hasMany(Transaction) ADDED (new, not from roadmap)
        └── categories/
            └── Category.js       ← MODIFIED: Category.hasMany(Transaction) ADDED (new, not from roadmap)
```

**State after this story — all models registered, transactions directory scaffolded:**

```
hemat-api/
├── migrations/
│   ├── YYYYMMDDHHMMSS-create-users.js
│   ├── YYYYMMDDHHMMSS-create-wallets.js
│   ├── YYYYMMDDHHMMSS-create-categories.js
│   ├── YYYYMMDDHHMMSS-create-transactions.js
│   └── YYYYMMDDHHMMSS-create-receipt-items.js
└── src/
    ├── features/
    │   ├── auth/      (User.js: all 3 hasMany active)
    │   ├── wallets/   (Wallet.js: belongsTo User + hasMany Transaction)
    │   ├── categories/ (Category.js: belongsTo User + hasMany Transaction)
    │   └── transactions/
    │       ├── Transaction.js    ← belongs to User/Wallet/Category; hasMany ReceiptItem
    │       └── ReceiptItem.js    ← belongs to Transaction
    │       (transactionRouter/Controller/Service in Stories 13.2 + 13.3)
    └── models/
        └── index.js   (all 5 models registered — complete)
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 13, Story 13.1 (ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — PM3 (underscored: true), layered architecture]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Project Structure" — `Transaction.js` and `ReceiptItem.js` in `features/transactions/`]
- [Source: `_bmad-output/implementation-artifacts/11-1-wallets-database-migration-and-model.md` — model function-export pattern]
- [Source: `_bmad-output/implementation-artifacts/10-2-user-model-and-database-migration.md` — `models/index.js` explicit import pattern]
- Sequelize v6 DATEONLY: https://sequelize.org/docs/v6/core-concepts/model-basics/#dates
- Sequelize v6 Associations: https://sequelize.org/docs/v6/core-concepts/assocs/

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 7 ACs verified: both tables created, underscored:true on both models, CASCADE on receipt_items, RESTRICT on wallet/category FKs, all inverse associations activated, rollback works
- Server starts cleanly, health/wallets/categories endpoints pass regression

### File List

- `hemat-api/migrations/20260306035153-create-transactions.js` — CREATED
- `hemat-api/migrations/20260306035154-create-receipt-items.js` — CREATED
- `hemat-api/src/features/transactions/Transaction.js` — CREATED
- `hemat-api/src/features/transactions/ReceiptItem.js` — CREATED
- `hemat-api/src/models/index.js` — MODIFIED (Transaction + ReceiptItem registered)
- `hemat-api/src/features/auth/User.js` — MODIFIED (hasMany Transaction uncommented)
- `hemat-api/src/features/wallets/Wallet.js` — MODIFIED (hasMany Transaction added)
- `hemat-api/src/features/categories/Category.js` — MODIFIED (hasMany Transaction added)
