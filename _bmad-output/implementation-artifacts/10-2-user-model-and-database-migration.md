# Story 10.2: User Model & Database Migration

Status: review

## Story

As a developer,
I want a `users` MySQL table managed via Sequelize migration,
so that Google OAuth user data is persisted correctly with proper column mapping.

**Epic:** 10 — Backend Foundation & Authentication
**Story ID:** 10-2-user-model-and-database-migration
**Depends on:** Story 10.1 (hemat-api project scaffolding must be complete)

---

## Acceptance Criteria

1. **Migration creates `users` table**: `npx sequelize db:migrate` runs without error and creates the `users` table with columns: `id`, `google_id` (unique), `email`, `display_name`, `avatar`, `currency_pref`, `theme`, `notification_prefs` (JSON), `created_at`, `updated_at`.

2. **`underscored: true` enforced**: The `User` Sequelize model uses `{ underscored: true }` in its `Model.init()` options.

3. **camelCase-to-snake_case mapping**: The model's camelCase field `googleId` maps to DB column `google_id` (via `underscored: true`); same for `displayName` → `display_name`, `currencyPref` → `currency_pref`, `notificationPrefs` → `notification_prefs`.

4. **`notificationPrefs` is JSON**: The `notificationPrefs` field uses `DataTypes.JSON`.

5. **`models/index.js` updated**: Auto-scanner approach replaced with explicit model imports from feature directories; `User` is registered in the model registry.

6. **Migration is reversible**: `npx sequelize db:migrate:undo` drops the `users` table without error.

---

## Tasks / Subtasks

### Task 1 — Create the `features/auth/` directory

- [x] 1.1 — Create `hemat-api/src/features/auth/` directory.

### Task 2 — Create the Sequelize migration

- [x] 2.1 — Generated migration file: `migrations/20260306000022-create-users.js`.

- [x] 2.2 — Migration body written with full `users` table definition (all snake_case columns, ENUM theme, JSON notification_prefs).

### Task 3 — Create the `User` Sequelize model

- [x] 3.1 — Created `hemat-api/src/features/auth/User.js` with camelCase fields, `underscored: true`, and commented association stubs.

### Task 4 — Update `models/index.js` to use explicit imports

- [x] 4.1 — Replaced `fs.readdirSync` auto-loader with explicit import registry; `User` registered; roadmap comments for Stories 11.1, 12.1, 13.1.

### Task 5 — Run and verify migration

- [x] 5.1 — `npx sequelize db:migrate` succeeded: `20260306000022-create-users: migrated (0.162s)`.
- [x] 5.2 — `DESCRIBE users;` shows all 10 expected columns with correct types.
- [x] 5.3 — `SHOW INDEX FROM users` confirms unique index on `google_id` (Non_unique: 0).
- [x] 5.4 — Rollback (`db:migrate:undo`) dropped `users` table; re-migration succeeded.

### Task 6 — Verify the app still starts cleanly

- [x] 6.1 — Server starts with no `Cannot find module` errors after `models/index.js` rewrite.
- [x] 6.2 — `GET /health` returns `{"success":true,"data":{"status":"ok"}}` (regression ✅).

### Task 7 — Update sprint status

- [x] 7.1 — `sprint-status.yaml` updated to `in-progress` then `review`.

---

## Dev Notes

### Critical: Models live in feature directories, NOT in `src/models/`

The architecture decision (from `architecture.md` — Structural Decisions table):

> **Model location** → Co-located with feature | `Wallet.js` lives in `features/wallets/`

`src/models/index.js` is **only a registry** — it imports models from features and runs associations. It does NOT contain model definitions itself.

Correct file paths:
- `src/features/auth/User.js` — User model ✅
- `src/models/User.js` — WRONG, do not put here ❌

### Critical: Migration columns are always `snake_case`

Sequelize's `{ underscored: true }` option applies **only to ORM query generation**, not to migration DDL. In `queryInterface.createTable()`, always write `snake_case` column names explicitly (`google_id`, not `googleId`). Failing to do this creates column name mismatches that are hard to debug.

### `underscored: true` is MANDATORY on every model (PM3)

Every single Sequelize model in `hemat-api` MUST include `underscored: true` in its `Model.init()` options. Without it, Sequelize silently fails to map camelCase field names to snake_case DB columns, causing queries to reference non-existent columns.

```js
// ✅ Correct
User.init({ googleId: { ... } }, { sequelize, modelName: 'User', underscored: true });

// ❌ Wrong — will fail silently at runtime
User.init({ googleId: { ... } }, { sequelize, modelName: 'User' });
```

### `notification_prefs` column type: JSON

MySQL 5.7.8+ supports native `JSON` type. Sequelize's `DataTypes.JSON` maps to MySQL `JSON`. MariaDB stores JSON as `longtext` internally — this is expected and functionally equivalent.

Default value suggestion for new users:
```js
{ budgetAlerts: true, streakReminders: true }
```
(This default is not enforced at DB level — the auth service will set it when creating a new user in Story 10.3.)

### `theme` column: ENUM type

`theme` is a MySQL `ENUM('light', 'dark')`. To add new theme values in the future, a new migration is required (altering an ENUM column). Keep this in mind if theme options expand.

### `models/index.js` — how to add the next model (Story 11.1)

When Story 11.1 creates `src/features/wallets/Wallet.js`, uncomment the corresponding line in `models/index.js`:
```js
const Wallet = require('../features/wallets/Wallet')(sequelize, Sequelize.DataTypes);
db[Wallet.name] = Wallet;
```
Also uncomment the association in `User.associate()`:
```js
User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' });
```

### `.env` must be loaded before `models/index.js` executes

`models/index.js` calls `require('dotenv').config()` at the top so that `process.env.DB_*` variables are available when the Sequelize instance is created. `server.js` also calls `require('dotenv').config()` — this is safe (dotenv is idempotent).

### Sequelize CLI context: `.sequelizerc` must be in place

`npx sequelize migration:generate` and `npx sequelize db:migrate` rely on `.sequelizerc` (created in Story 10.1) to resolve the correct paths. Confirm the file exists before running CLI commands.

---

## Project Structure Notes

**Files touched in this story:**

```
hemat-api/
├── migrations/
│   └── 20260306000022-create-users.js    ← NEW
├── src/
│   ├── features/
│   │   └── auth/
│   │       └── User.js                   ← NEW (directory also new)
│   └── models/
│       └── index.js                      ← MODIFIED (explicit imports, User registered)
```

**Files NOT touched (from Story 10.1 — do not modify):**
- `src/app.js`
- `src/server.js`
- `src/config/database.js`
- `src/shared/errors/AppError.js`
- `src/shared/middleware/errorHandler.js`
- `.sequelizerc`

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 10, Story 10.2]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Implementation Patterns", PM3 (underscored: true), PM4 (AppError)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Project Structure (Backend)", Structural Decisions table]
- [Source: `_bmad-output/implementation-artifacts/10-1-project-scaffolding-and-database-setup.md` — Task 8 (models/index.js template)]
- Sequelize v6 Model Basics: https://sequelize.org/docs/v6/core-concepts/model-basics/
- Sequelize v6 Migrations: https://sequelize.org/docs/v6/other-topics/migrations/

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- MariaDB stores `DataTypes.JSON` as `longtext` internally — expected, functionally equivalent to MySQL JSON type

### Completion Notes List

- `features/auth/` directory created
- Migration `20260306000022-create-users.js` generated and populated with full schema
- `User.js` model created in `features/auth/` with `underscored: true` and commented association stubs
- `models/index.js` replaced: `fs.readdirSync` auto-loader → explicit import registry with roadmap comments
- All 6 ACs satisfied: migration runs, table has correct columns, unique index on `google_id`, rollback works, server regression clean

### File List

- `hemat-api/migrations/20260306000022-create-users.js`
- `hemat-api/src/features/auth/User.js`
- `hemat-api/src/models/index.js`

### Change Log
| Date | Change | Reason |
|------|--------|--------|
| 2026-03-06 | Story created | Sprint planning |
| 2026-03-06 | Story implemented | Dev agent execution |
