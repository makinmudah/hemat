# Story 11.1: Wallets Database Migration & Model

Status: review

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

- [x] 1.1 — Created `hemat-api/src/features/wallets/` directory.

### Task 2 — Create the Sequelize migration

- [x] 2.1 — Generated migration file: `migrations/20260306032704-create-wallets.js`.
- [x] 2.2 — Migration body written with full `wallets` table definition (user_id FK, DECIMAL balance, BOOLEAN archived). No `initial_balance`.

### Task 3 — Create the `Wallet` Sequelize model

- [x] 3.1 — Created `hemat-api/src/features/wallets/Wallet.js` with `underscored: true`, `Wallet.belongsTo(models.User)` in `associate()`.

### Task 4 — Register `Wallet` in `models/index.js`

- [x] 4.1 — Added Wallet import and registration in `models/index.js`.

### Task 5 — Activate `User.hasMany(Wallet)` in `User.associate()`

- [x] 5.1 — Uncommented `User.hasMany(models.Wallet, { foreignKey: 'userId', onDelete: 'CASCADE' })` in `User.js`.

### Task 6 — Run and verify migration

- [x] 6.1 — `npx sequelize db:migrate` succeeded: `20260306032704-create-wallets: migrated (0.119s)`.
- [x] 6.2 — `DESCRIBE wallets` shows all 7 expected columns; no `initial_balance`.
- [x] 6.3 — FK constraint verified: `wallets_ibfk_1` on `user_id` → `users.id`.
- [x] 6.4 — Rollback (`db:migrate:undo`) dropped `wallets` table; re-migration succeeded.

### Task 7 — Verify app starts and regression check

- [x] 7.1 — Server starts without errors; Wallet model loads from `features/wallets/Wallet.js`.
- [x] 7.2 — `GET /health` returns `{"success":true,"data":{"status":"ok"}}`.
- [x] 7.3 — `/auth/me` JWT middleware works correctly; `User.hasMany(Wallet)` association did not break auth flow.

### Task 8 — Update sprint status

- [x] 8.1 — Sprint status updated to `in-progress` then `review`.

---

## Dev Notes

### `initialBalance` MUST NOT be in this table (PM2 enforcement)

The frontend Dexie `wallets` table stores `initialBalance` (the balance when the wallet was first created). This field exists purely as a local frontend artifact. It is **not persisted in MySQL**.

### `balance` stored as `DECIMAL(15, 2)` even though IDR has no cents

MySQL's `DECIMAL` type is returned as a string by the `mysql2` driver (e.g., `"1000000.00"`). When building the API response in Story 11.2, ensure: `balance: parseFloat(wallet.balance)`.

### Association both directions — required for Sequelize eager loading

Both `Wallet.belongsTo(User)` and `User.hasMany(Wallet)` are active after this story. Required for correct JOINs and eager loading via `include`.

### Do NOT import `User` directly in `Wallet.js`

Use `models.User` in `associate()`, not `require('../models')` — avoids circular dependency.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
├── migrations/
│   └── 20260306032704-create-wallets.js    ← NEW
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
    │   └── index.js    ← MODIFIED: Wallet import + registered
    └── features/
        └── auth/
            └── User.js ← MODIFIED: User.hasMany(Wallet) uncommented
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 11, Story 11.1]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — PM2, PM3]
- Sequelize v6 Associations: https://sequelize.org/docs/v6/core-concepts/assocs/

---

## Dev Agent Record

### Agent Model Used

claude-opus-4-6

### Debug Log References

- Auto-increment ID does not reuse deleted IDs — test user may get a new ID on reinsert

### Completion Notes List

- `features/wallets/` directory created
- Migration `20260306032704-create-wallets.js` with FK, DECIMAL balance, BOOLEAN archived
- `Wallet.js` model with `underscored: true` and `belongsTo(User)`
- `models/index.js` updated: Wallet registered after User
- `User.js` updated: `hasMany(Wallet)` uncommented
- All 5 ACs satisfied

### File List

- `hemat-api/migrations/20260306032704-create-wallets.js`
- `hemat-api/src/features/wallets/Wallet.js`
- `hemat-api/src/models/index.js`
- `hemat-api/src/features/auth/User.js`

### Change Log
| Date | Change | Reason |
|------|--------|--------|
| 2026-03-06 | Story created | Sprint planning |
| 2026-03-06 | Story implemented | Dev agent execution |
