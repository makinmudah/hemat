# Story 11.1: Wallets Database Migration & Model

Status: ready-for-dev

## Story

As a developer,
I want a `wallets` MySQL table with Sequelize model,
so that wallet data is persisted server-side per user.

**Epic:** 11 — Wallets API & Frontend Migration
**Story ID:** 11-1-wallets-database-migration-and-model
**Depends on:** Story 10.2 (User model + `models/index.js` explicit imports established)

---

## Acceptance Criteria

1. **Migration creates `wallets` table**: `npx sequelize db:migrate` runs without error and creates the `wallets` table with columns: `id`, `user_id` (FK → `users.id`), `name`, `balance` (DECIMAL), `archived` (BOOLEAN, default `false`), `created_at`, `updated_at`.

2. **`underscored: true` enforced**: The `Wallet` Sequelize model uses `{ underscored: true }` in its `Model.init()` options (PM3 enforcement).

3. **`Wallet.belongsTo(User)` association**: The association is defined in `models/index.js` via `Wallet.associate(db)`, and the inverse `User.hasMany(Wallet)` is also active.

4. **Migration is reversible**: `npx sequelize db:migrate:undo` drops the `wallets` table without error.

5. **`initialBalance` is NOT in the table**: The `wallets` table has no `initial_balance` column — this is a frontend-only Dexie field that is not persisted in MySQL.

---

## Tasks / Subtasks

### Task 1 — Create `src/features/wallets/` directory

- [ ] 1.1 — Create `hemat-api/src/features/wallets/` directory. This story adds only `Wallet.js`; the router/controller/service are added in Story 11.2.

### Task 2 — Create the Sequelize migration

- [ ] 2.1 — Generate a migration file:
  ```bash
  cd hemat-api
  npx sequelize migration:generate --name create-wallets
  ```
  This creates `migrations/YYYYMMDDHHMMSS-create-wallets.js`.

- [ ] 2.2 — Replace the generated migration body with the full `wallets` table definition:
  ```js
  'use strict';

  /** @type {import('sequelize-cli').Migration} */
  module.exports = {
    async up(queryInterface, Sequelize) {
      await queryInterface.createTable('wallets', {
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
        balance: {
          type: Sequelize.DECIMAL(15, 2),
          allowNull: false,
          defaultValue: 0,
        },
        archived: {
          type: Sequelize.BOOLEAN,
          allowNull: false,
          defaultValue: false,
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
      await queryInterface.dropTable('wallets');
    },
  };
  ```

  > **`initialBalance` is intentionally absent**: Do NOT add `initial_balance` to this migration. The frontend (Dexie) stores it locally, but it is not persisted server-side. See architecture.md PM2 field mapping table. The API will never send or receive `initialBalance`.

  > **`user_id` FK with `onDelete: CASCADE`**: Deleting a `users` row cascades to delete all their wallets. This is correct for a single-user data ownership model where user deletion means account deletion.

### Task 3 — Create the `Wallet` Sequelize model

- [ ] 3.1 — Create `hemat-api/src/features/wallets/Wallet.js`:
  ```js
  'use strict';
  const { Model, DataTypes } = require('sequelize');

  module.exports = (sequelize) => {
    class Wallet extends Model {
      static associate(models) {
        Wallet.belongsTo(models.User, {
          foreignKey: 'userId',
          onDelete: 'CASCADE',
        });
      }
    }

    Wallet.init(
      {
        userId: {
          type: DataTypes.INTEGER,
          allowNull: false,
        },
        name: {
          type: DataTypes.STRING,
          allowNull: false,
        },
        balance: {
          type: DataTypes.DECIMAL(15, 2),
          allowNull: false,
          defaultValue: 0,
        },
        archived: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: false,
        },
      },
      {
        sequelize,
        modelName: 'Wallet',
        underscored: true, // REQUIRED: userId → user_id, createdAt → created_at (PM3 enforcement)
      }
    );

    return Wallet;
  };
  ```

  **Field mapping** (confirmed by `underscored: true`):

  | Model field (camelCase) | DB column (snake_case) |
  |------------------------|------------------------|
  | `userId`               | `user_id`               |
  | `createdAt`            | `created_at`            |
  | `updatedAt`            | `updated_at`            |

  > `balance` and `archived` are already snake_case-compatible (single word), so `underscored: true` has no effect on them.

### Task 4 — Register `Wallet` in `models/index.js`

- [ ] 4.1 — **MODIFY** `hemat-api/src/models/index.js`. Uncomment the Wallet line (added as a commented roadmap in Story 10.2):
  ```js
  // Before (Story 10.2 state):
  // Story 11.1: const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);

  // After (this story):
  const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
  db[Wallet.name] = Wallet;  // key: 'Wallet'
  ```

  The full updated `models/index.js` registration block should look like:
  ```js
  // ── Register all models ───────────────────────────────────────────────────────
  const User = require('../features/auth/User')(sequelize, Sequelize.DataTypes);
  db[User.name] = User;

  const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
  db[Wallet.name] = Wallet;

  // Story 12.1: const Category = require('../features/categories/Category')(sequelize, Sequelize.DataTypes);
  // Story 13.1: const Transaction = require('../features/transactions/Transaction')(sequelize, Sequelize.DataTypes);
  // Story 13.1: const ReceiptItem = require('../features/transactions/ReceiptItem')(sequelize, Sequelize.DataTypes);
  ```

### Task 5 — Activate `User.hasMany(Wallet)` in `User.associate()`

- [ ] 5.1 — **MODIFY** `hemat-api/src/features/auth/User.js`. Uncomment the `User.hasMany(models.Wallet)` line in the `associate` method (was left as a commented roadmap in Story 10.2):
  ```js
  // Before (Story 10.2 state):
  static associate(models) {
    // User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Category, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' });
  }

  // After (this story):
  static associate(models) {
    User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Category, { foreignKey: 'userId', onDelete: 'CASCADE' });
    // User.hasMany(models.Transaction, { foreignKey: 'userId', onDelete: 'CASCADE' });
  }
  ```

  > Both sides of the association must be defined: `Wallet.belongsTo(User)` (in `Wallet.js`) AND `User.hasMany(Wallet)` (in `User.js`). Sequelize needs both directions to generate correct JOINs and to enable eager loading via `include`.

### Task 6 — Run and verify migration

- [ ] 6.1 — Run the migration:
  ```bash
  cd hemat-api
  npx sequelize db:migrate
  ```
  Expected output: `== XXXXXXXXXXXXXX-create-wallets: migrating =======` → `migrated (X.XXXs)`.

- [ ] 6.2 — Verify table in MySQL:
  ```sql
  USE hemat_dev;
  DESCRIBE wallets;
  ```
  Expected columns: `id`, `user_id`, `name`, `balance`, `archived`, `created_at`, `updated_at`.
  Expected: NO `initial_balance` column.

- [ ] 6.3 — Verify FK constraint:
  ```sql
  SELECT CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
  FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_NAME = 'wallets' AND REFERENCED_TABLE_NAME = 'users';
  ```
  Expected: one FK on `user_id` referencing `users.id`.

- [ ] 6.4 — Test rollback:
  ```bash
  npx sequelize db:migrate:undo
  ```
  Expected: `wallets` table dropped. Re-run `npx sequelize db:migrate` after confirming.

### Task 7 — Verify app starts and regression check

- [ ] 7.1 — Run `npm run dev`. Server should start without errors. The new `require('../features/wallets/Wallet')` in `models/index.js` must not throw.

- [ ] 7.2 — `GET /health` still returns `{"success":true,"data":{"status":"ok"}}` (Story 10.1 regression).

- [ ] 7.3 — `GET /api/v1/auth/me` with valid JWT cookie still returns `{ success: true, data: { id, email, displayName } }` (Story 10.3 regression). The association change in `User.js` must not break the auth flow.

### Task 8 — Update sprint status

- [ ] 8.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `epic-11: in-progress`
  - Set `11-1-wallets-database-migration-and-model: ready-for-dev`

---

## Dev Notes

### `initialBalance` MUST NOT be in this table (PM2 enforcement)

The frontend Dexie `wallets` table stores `initialBalance` (the balance when the wallet was first created). This field exists purely as a local frontend artifact for tracking net change. It is **not persisted in MySQL**.

When Story 11.3 migrates the frontend wallet slice to REST:
- `POST /api/v1/wallets` accepts `{ name, balance }` — the `balance` at creation time IS the initial balance (no separate field needed)
- The frontend must stop relying on `initialBalance` from Dexie and compute it differently if needed

> **Never add `initial_balance` to the `wallets` table.** If you see `initialBalance` in frontend code, it's a frontend-only computed field.

### `balance` stored as `DECIMAL(15, 2)` even though IDR has no cents

IDR (Indonesian Rupiah) has no subunit (no cents). However, `DECIMAL(15, 2)` is used because:
1. The Sequelize/MySQL convention for monetary values is DECIMAL
2. Future currency support may need decimal places
3. The API and frontend truncate/display as whole numbers for IDR

When the frontend sends `balance: 1000000`, the DB stores `1000000.00`. Queries return a string (`"1000000.00"`) from MySQL's DECIMAL type. The API service layer should parse it with `parseFloat()` before sending in the response, or the frontend must handle the string format.

**Recommendation for controller/service (Story 11.2):** Return `balance: parseFloat(wallet.balance)` in API responses to send a number, not a string.

### Association both directions — required for Sequelize eager loading

Defining only `Wallet.belongsTo(User)` in `Wallet.js` is not enough. `User.hasMany(Wallet)` in `User.js` must also be active. Without the inverse:
- `User.findAll({ include: [Wallet] })` would fail with "Association does not exist"
- `wallet.getUser()` would work (from `belongsTo`), but `user.getWallets()` would not

Both lines must be active after this story.

### `models/index.js` runs associations after all models are registered

The flow in `models/index.js`:
1. All models are required and registered in `db`
2. Then `Object.values(db).forEach(model => model.associate?.(db))` is called

This means `Wallet.associate(db)` is called when `db.User` is already in the registry. So `models.User` inside `Wallet.associate()` will resolve correctly. The order of model registration matters only if one `associate()` references a model that isn't registered yet — always register models before calling their associations.

### Do NOT import `User` directly in `Wallet.js`

```js
// ❌ Wrong — circular dependency risk
const { User } = require('../models');

// ✅ Correct — use the models registry injected by associate(models)
static associate(models) {
  Wallet.belongsTo(models.User, { ... });
}
```

`Wallet.js` receives the full `db` registry as `models` parameter in `associate()`. Use `models.User`, not a direct require. Direct requires between feature files create circular dependency issues in Node.js module loading.

### `DECIMAL` returns a string from MySQL

MySQL's `DECIMAL` type is returned as a string by the `mysql2` driver (e.g., `"1000000.00"`). This is a known quirk. When building the API response in Story 11.2, ensure the wallet service does:

```js
// In walletService.js (Story 11.2):
const wallets = await Wallet.findAll({ where: { userId } });
return wallets.map(w => ({
  id: w.id,
  name: w.name,
  balance: parseFloat(w.balance),  // convert DECIMAL string to number
  archived: w.archived,
}));
```

Document this in Story 11.2's dev notes — flagged here so the developer is forewarned.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
├── migrations/
│   └── YYYYMMDDHHMMSS-create-wallets.js    ← NEW
└── src/
    └── features/
        └── wallets/
            └── Wallet.js                   ← NEW (directory also new)
```

**Files modified in this story:**

```
hemat-api/
└── src/
    ├── models/
    │   └── index.js    ← MODIFIED: Wallet import uncommented + registered
    └── features/
        └── auth/
            └── User.js ← MODIFIED: User.hasMany(Wallet) uncommented in associate()
```

**Files NOT touched (from Stories 10.x):**
- `src/app.js`
- `src/server.js`
- `src/config/database.js`
- `src/config/passport.js`
- `src/shared/errors/AppError.js`
- `src/shared/middleware/auth.js`
- `src/shared/middleware/errorHandler.js`
- `src/routes/index.js`
- `src/features/auth/authRouter.js`
- `src/features/auth/authController.js`
- `src/features/auth/authService.js`
- `migrations/YYYYMMDDHHMMSS-create-users.js`

**State after this story — Story 11.1 complete, wallets directory scaffolded:**

```
hemat-api/
├── migrations/
│   ├── YYYYMMDDHHMMSS-create-users.js
│   └── YYYYMMDDHHMMSS-create-wallets.js
└── src/
    ├── features/
    │   ├── auth/
    │   │   ├── User.js           (hasMany Wallet now active)
    │   │   ├── authController.js
    │   │   ├── authRouter.js
    │   │   └── authService.js
    │   └── wallets/
    │       └── Wallet.js         ← added this story
    │       (walletRouter/Controller/Service added in Story 11.2)
    └── models/
        └── index.js              (User + Wallet registered)
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 11, Story 11.1]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Implementation Patterns", PM2 (initialBalance not in MySQL), PM3 (underscored: true)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Project Structure", Structural Decisions table (model co-location in features/)]
- [Source: `_bmad-output/implementation-artifacts/10-2-user-model-and-database-migration.md` — Task 4 (models/index.js explicit import pattern + commented roadmap)]
- [Source: `_bmad-output/implementation-artifacts/10-2-user-model-and-database-migration.md` — Task 3 (User.associate() commented roadmap)]
- Sequelize v6 Associations: https://sequelize.org/docs/v6/core-concepts/assocs/
- Sequelize v6 Migrations: https://sequelize.org/docs/v6/other-topics/migrations/

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
