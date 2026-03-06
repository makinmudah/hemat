# Story 12.1: Categories Database Migration & Model

Status: review

## Story

As a developer,
I want a `categories` MySQL table with Sequelize model,
so that category data is persisted server-side per user.

**Epic:** 12 — Categories API & Frontend Migration
**Story ID:** 12-1-categories-database-migration-and-model
**Depends on:** Story 10.2 (User model + `models/index.js` explicit import pattern established), Story 11.1 (Wallet model — establishes the feature-co-location pattern to follow)

---

## Acceptance Criteria

1. **Migration creates `categories` table**: `npx sequelize db:migrate` runs without error and creates the `categories` table with columns: `id`, `user_id` (FK → `users.id`), `name`, `type` (ENUM: `'income'`, `'expense'`), `budget` (DECIMAL, nullable), `created_at`, `updated_at`.

2. **`underscored: true` enforced**: The `Category` Sequelize model uses `{ underscored: true }` in its `Model.init()` options (PM3 enforcement).

3. **`Category.belongsTo(User)` association**: Defined inside `Category.associate(db)` in `Category.js`; the inverse `User.hasMany(Category)` is activated in `User.js`.

4. **`budget` is nullable**: The `budget` column allows `NULL` — categories without a spending limit are valid.

5. **Migration is reversible**: `npx sequelize db:migrate:undo` drops the `categories` table without error.

---

## Tasks / Subtasks

### Task 1 — Create `src/features/categories/` directory

- [ ] 1.1 — Create `hemat-api/src/features/categories/` directory. This story adds only `Category.js`; the router/controller/service are added in Story 12.2.

### Task 2 — Create the Sequelize migration

- [ ] 2.1 — Generate a migration file:
  ```bash
  cd hemat-api
  npx sequelize migration:generate --name create-categories
  ```

- [ ] 2.2 — Replace the generated migration body:
  ```js
  'use strict';

  /** @type {import('sequelize-cli').Migration} */
  module.exports = {
    async up(queryInterface, Sequelize) {
      await queryInterface.createTable('categories', {
        id: {
          allowNull: false,
          autoIncrement: true,
          primaryKey: true,
          type: Sequelize.INTEGER,
        },
        user_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          references: {
            model: 'users',
            key: 'id',
          },
          onUpdate: 'CASCADE',
          onDelete: 'CASCADE',
        },
        name: {
          type: Sequelize.STRING,
          allowNull: false,
        },
        type: {
          type: Sequelize.ENUM('income', 'expense'),
          allowNull: false,
        },
        budget: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: true,   // NULL = no budget limit for this category
          defaultValue: null,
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
      // Must drop ENUM type explicitly on some MySQL versions after table drop
      await queryInterface.dropTable('categories');
    },
  };
  ```

  > **`budget` nullable**: `allowNull: true` means a category row can exist with no budget limit. The API will accept `null` or omission of the `budget` field. Downstream budget-alert logic should treat `null` as "no limit".

  > **`type` ENUM**: MySQL `ENUM` enforces valid values at the DB level. Attempting to insert any value other than `'income'` or `'expense'` will raise a DB error. The Sequelize model also validates this via `DataTypes.ENUM`.

  > **Migration column names are `snake_case`**: Same rule as all previous migrations — Sequelize's `{ underscored: true }` model option does NOT apply to DDL. Always write `snake_case` in `createTable()`.

### Task 3 — Create the `Category` Sequelize model

- [ ] 3.1 — Create `hemat-api/src/features/categories/Category.js`:
  ```js
  'use strict';
  const { Model, DataTypes } = require('sequelize');

  module.exports = (sequelize) => {
    class Category extends Model {
      static associate(models) {
        Category.belongsTo(models.User, {
          foreignKey: 'userId',
          onDelete: 'CASCADE',
        });
      }
    }

    Category.init(
      {
        userId: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        type: {
          type: DataTypes.ENUM('income', 'expense'),
          allowNull: false,
        },
        budget: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: true,
          defaultValue: null,
        },
      },
      {
        sequelize,
        modelName: 'Category',
        underscored: true, // REQUIRED: userId → user_id, createdAt → created_at (PM3 enforcement)
      }
    );

    return Category;
  };
  ```

  **Field mapping** (confirmed by `underscored: true`):

  | Model field (camelCase) | DB column (snake_case) |
  |------------------------|------------------------|
  | `userId`               | `user_id`               |
  | `createdAt`            | `created_at`            |
  | `updatedAt`            | `updated_at`            |

  > `name`, `type`, `budget` are single-word fields — `underscored: true` has no effect on them.

### Task 4 — Register `Category` in `models/index.js`

- [ ] 4.1 — **MODIFY** `hemat-api/src/models/index.js`. Uncomment the Category line (added as commented roadmap in Story 10.2):

  ```js
  // Before:
  // Story 12.1: const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);

  // After:
  const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);
  db[Category.name] = Category;  // key: 'Category'
  ```

  The full updated registration block:
  ```js
  // ── Register all models ───────────────────────────────────────────────────────
  const User = require('../features/auth/User')(sequelize, Sequelize.DataTypes);
  db[User.name] = User;

  const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
  db[Wallet.name] = Wallet;

  const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);
  db[Category.name] = Category;

  // Story 13.1: const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
  // Story 13.1: const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);
  ```

### Task 5 — Activate `User.hasMany(Category)` in `User.associate()`

- [ ] 5.1 — **MODIFY** `hemat-api/src/features/auth/User.js`. Uncomment the Category line in `associate()`:

  ```js
  // Before (current state after Story 11.1):
  static associate(models) {
    User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Category, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' });
  }

  // After:
  static associate(models) {
    User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
    User.hasMany(models.Category, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' });
  }
  ```

### Task 6 — Run and verify migration

- [ ] 6.1 — Run the migration:
  ```bash
  cd hemat-api
  npx sequelize db:migrate
  ```
  Expected: `== XXXXXXXXXXXXXX-create-categories: migrating =======` → `migrated`.

- [ ] 6.2 — Verify table in MySQL:
  ```sql
  USE hemat_dev;
  DESCRIBE categories;
  ```
  Expected columns: `id`, `user_id`, `name`, `type`, `budget`, `created_at`, `updated_at`.

- [ ] 6.3 — Verify ENUM values and FK:
  ```sql
  -- Check ENUM definition
  SHOW COLUMNS FROM categories WHERE Field = 'type';
  -- Expected Type: enum('income','expense')

  -- Check FK to users
  SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_NAME = 'categories' AND REFERENCED_TABLE_NAME = 'users';
  ```

- [ ] 6.4 — Test rollback:
  ```bash
  npx sequelize db:migrate:undo
  ```
  Expected: `categories` table dropped. Re-run `npx sequelize db:migrate` after confirming.

### Task 7 — Verify app starts and regression check

- [ ] 7.1 — Run `npm run dev`. Server should start without errors.

- [ ] 7.2 — `GET /health` → HTTP 200 `{"success":true,"data":{"status":"ok"}}` (Story 10.1 regression).

- [ ] 7.3 — `GET /api/v1/auth/me` with valid cookie → HTTP 200 (Story 10.3 regression).

- [ ] 7.4 — `GET /api/v1/wallets` with valid cookie → HTTP 200, returns wallet list (Story 11.2 regression).

### Task 8 — Update sprint status

- [ ] 8.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `epic-12: in-progress`
  - Set `12-1-categories-database-migration-and-model: ready-for-dev`

---

## Dev Notes

### `budget` is nullable — treat `NULL` as "no limit"

The `budget` column is intentionally nullable. A category without a budget limit is valid (e.g., an "Income" category typically has no cap). When the budget-alert logic checks spending vs budget, it should treat `null` budget as "unlimited" — no alert should fire.

In the API response (Story 12.2), `budget: null` is a valid value and should be returned as-is (not coerced to `0`).

```js
// ✅ Correct in service toDTO:
budget: category.budget !== null ? parseFloat(category.budget) : null,

// ❌ Wrong — masks "no limit" status:
budget: parseFloat(category.budget) || 0,
```

### `type` ENUM — DB enforces valid values

MySQL will reject any insert/update with a `type` value outside `('income', 'expense')`. The API route (Story 12.2) must validate `type` with express-validator before hitting the DB. A validation error from the DB layer is less user-friendly than an express-validator 400 response.

### ENUM column and rollback

MySQL ENUM columns are part of the table definition. When running `db:migrate:undo`, `dropTable('categories')` removes the table and its ENUM definition cleanly. No separate ENUM cleanup is needed.

However, if you're altering an ENUM in a future migration (adding a new type value), be aware that MySQL requires `CHANGE COLUMN` to modify ENUM definitions — not `modifyColumn`. This is a Sequelize quirk to be aware of for future migrations.

### Same model co-location pattern as `Wallet.js`

`Category.js` follows the exact same pattern as `Wallet.js` (Story 11.1):
- Exported as a function `(sequelize) => { class...; init...; return Model; }`
- `static associate(models)` uses `models.User` (not a direct require)
- `{ underscored: true }` in `Model.init()` options

This consistency is important for the `models/index.js` pattern to work correctly.

### `DECIMAL` → string quirk applies to `budget` too

Like `balance` in wallets, the `budget` DECIMAL column is returned as a string by mysql2 (e.g., `"5000.00"`). Story 12.2's `toDTO()` must handle:
```js
budget: category.budget !== null ? parseFloat(category.budget) : null,
```
This is flagged now so the Story 12.2 developer is forewarned.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
├── migrations/
│   └── YYYYMMDDHHMMSS-create-categories.js    ← NEW
└── src/
    └── features/
        └── categories/
            └── Category.js                    ← NEW (directory also new)
```

**Files modified in this story:**

```
hemat-api/
└── src/
    ├── models/
    │   └── index.js    ← MODIFIED: Category import uncommented + registered
    └── features/
        └── auth/
            └── User.js ← MODIFIED: User.hasMany(Category) uncommented in associate()
```

**Files NOT touched:**
- All of Stories 10.x and 11.x files
- `src/features/categories/` will have router/controller/service added in Story 12.2

**State after this story:**

```
hemat-api/
├── migrations/
│   ├── YYYYMMDDHHMMSS-create-users.js
│   ├── YYYYMMDDHHMMSS-create-wallets.js
│   └── YYYYMMDDHHMMSS-create-categories.js
└── src/
    ├── features/
    │   ├── auth/
    │   │   └── User.js     (hasMany Wallet + hasMany Category now active)
    │   ├── wallets/        (complete — Wallet.js + walletRouter/Controller/Service)
    │   └── categories/
    │       └── Category.js  ← added this story
    │       (categoryRouter/Controller/Service added in Story 12.2)
    └── models/
        └── index.js        (User + Wallet + Category registered)
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 12, Story 12.1]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — PM3 (underscored: true), PM2 (field mapping)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Project Structure", model co-location in `features/`]
- [Source: `_bmad-output/implementation-artifacts/10-2-user-model-and-database-migration.md` — `models/index.js` explicit import pattern + roadmap comments]
- [Source: `_bmad-output/implementation-artifacts/11-1-wallets-database-migration-and-model.md` — Task 3 (`Wallet.js` pattern to replicate), Task 5 (`User.associate()` roadmap)]
- Sequelize v6 Data Types: https://sequelize.org/docs/v6/core-concepts/model-basics/#data-types

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 5 ACs verified: migration creates table, underscored:true, belongsTo/hasMany associations, budget nullable, rollback works
- Server starts cleanly, health and wallets endpoints still work (regression)
- models/index.js uses simplified `db.Category = Category` pattern (matching user's style)

### File List

- `hemat-api/migrations/20260306034348-create-categories.js` — CREATED
- `hemat-api/src/features/categories/Category.js` — CREATED
- `hemat-api/src/models/index.js` — MODIFIED (Category registered)
- `hemat-api/src/features/auth/User.js` — MODIFIED (hasMany Category uncommented)
