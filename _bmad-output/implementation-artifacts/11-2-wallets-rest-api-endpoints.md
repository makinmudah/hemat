# Story 11.2: Wallets REST API Endpoints

Status: ready-for-dev

## Story

As a user,
I want CRUD API endpoints for my wallets,
so that the frontend can manage wallets via REST instead of IndexedDB.

**Epic:** 11 — Wallets API & Frontend Migration
**Story ID:** 11-2-wallets-rest-api-endpoints
**Depends on:** Story 11.1 (Wallet model + DB migration), Story 10.3 (JWT auth middleware active)

---

## Acceptance Criteria

1. **GET /api/v1/wallets**: With a valid JWT cookie returns `{ success: true, data: [{ id, name, balance, archived }] }` containing only the authenticated user's wallets. HTTP 200.

2. **POST /api/v1/wallets**: With `{ name, balance }` body creates a wallet scoped to the authenticated user (`userId` from JWT). Returns `{ success: true, data: { id, name, balance, archived } }` with HTTP 201.

3. **PUT /api/v1/wallets/:id**: Updates name, balance, and/or archived for the wallet. Returns updated wallet with HTTP 200. Returns `AppError('Wallet not found', 404)` (→ `{ success: false, error: 'Wallet not found' }` HTTP 404) if the wallet does not exist OR belongs to a different user.

4. **DELETE /api/v1/wallets/:id**: Deletes the wallet. Returns `{ success: true, data: { message: 'Wallet deleted' } }` with HTTP 200. Returns `AppError 404` if wallet not found or belongs to different user.

5. **Validation**: `POST` with missing `name` or non-numeric `balance` returns `{ success: false, error: '<validation message>' }` with HTTP 400.

6. **Route mounted**: `GET /api/v1/wallets` is accessible (not 404) — confirming `walletRouter` is wired into `routes/index.js`.

---

## Tasks / Subtasks

### Task 1 — Create the `validate` shared middleware

This middleware was planned in the architecture but never created in Stories 10.x. It must be created here before `walletRouter.js` can use it.

- [ ] 1.1 — Create `hemat-api/src/shared/middleware/validate.js`:
  ```js
  'use strict';
  const { validationResult } = require('express-validator');
  const AppError = require('../errors/AppError');

  /**
   * Express middleware that reads express-validator results and converts
   * the first error into an AppError(message, 400), which the global
   * errorHandler then formats as { success: false, error: '<message>' }.
   *
   * Usage: place after express-validator chain rules, before the controller.
   *   router.post('/', body('name').notEmpty(), validate, controller.create);
   */
  module.exports = function validate(req, res, next) {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return next(new AppError(errors.array()[0].msg, 400));
    }
    next();
  };
  ```

  > This is the only validation error formatter in the project. All routers use this middleware after their `express-validator` rule chains.

### Task 2 — Create the wallet service

- [ ] 2.1 — Create `hemat-api/src/features/wallets/walletService.js`:
  ```js
  'use strict';
  const { Wallet } = require('../../models');
  const AppError = require('../../shared/errors/AppError');

  /**
   * Returns all wallets for the given user.
   * Note: balance is parsed from DECIMAL string to float (mysql2 quirk).
   */
  exports.findAll = async (userId) => {
    const wallets = await Wallet.findAll({
      where: { userId },
      attributes: ['id', 'name', 'balance', 'archived'],
      order: [['createdAt', 'ASC']],
    });
    return wallets.map(toDTO);
  };

  /**
   * Creates a new wallet for the user.
   */
  exports.create = async (userId, { name, balance }) => {
    const wallet = await Wallet.create({
      userId,
      name: name.trim(),
      balance: parseFloat(balance),
    });
    return toDTO(wallet);
  };

  /**
   * Updates an existing wallet. Only the authenticated user's wallet
   * can be updated — throws AppError 404 if not found or wrong user.
   * Accepts partial updates (any combination of name, balance, archived).
   */
  exports.update = async (userId, walletId, data) => {
    const wallet = await Wallet.findOne({
      where: { id: walletId, userId },
    });
    if (!wallet) throw new AppError('Wallet not found', 404);

    const { name, balance, archived } = data;
    if (name !== undefined) wallet.name = name.trim();
    if (balance !== undefined) wallet.balance = parseFloat(balance);
    if (archived !== undefined) wallet.archived = Boolean(archived);

    await wallet.save();
    return toDTO(wallet);
  };

  /**
   * Deletes a wallet. Throws AppError 404 if not found or wrong user.
   */
  exports.remove = async (userId, walletId) => {
    const wallet = await Wallet.findOne({
      where: { id: walletId, userId },
    });
    if (!wallet) throw new AppError('Wallet not found', 404);
    await wallet.destroy();
  };

  /**
   * DTO mapper — converts Sequelize instance to plain API response object.
   * Parses DECIMAL balance to float (mysql2 returns DECIMAL as a string).
   */
  function toDTO(wallet) {
    return {
      id: wallet.id,
      name: wallet.name,
      balance: parseFloat(wallet.balance),
      archived: wallet.archived,
    };
  }
  ```

  > **Why `toDTO`**: The function centralises the DECIMAL→float conversion and strips internal Sequelize fields (`userId`, `createdAt`, `updatedAt`) from the response. All service methods use it to ensure consistent response shape.

  > **No `initialBalance` in response**: The API response does NOT include `initialBalance`. This is a frontend-only Dexie field (PM2 enforcement). Story 11.3 will handle how the frontend adapts.

### Task 3 — Create the wallet controller

- [ ] 3.1 — Create `hemat-api/src/features/wallets/walletController.js`:
  ```js
  'use strict';
  const walletService = require('./walletService');

  exports.getAll = async (req, res, next) => {
    try {
      const wallets = await walletService.findAll(req.user.id);
      res.json({ success: true, data: wallets });
    } catch (err) {
      next(err);
    }
  };

  exports.create = async (req, res, next) => {
    try {
      const wallet = await walletService.create(req.user.id, req.body);
      res.status(201).json({ success: true, data: wallet });
    } catch (err) {
      next(err);
    }
  };

  exports.update = async (req, res, next) => {
    try {
      const wallet = await walletService.update(
        req.user.id,
        parseInt(req.params.id, 10),
        req.body
      );
      res.json({ success: true, data: wallet });
    } catch (err) {
      next(err);
    }
  };

  exports.remove = async (req, res, next) => {
    try {
      await walletService.remove(req.user.id, parseInt(req.params.id, 10));
      res.json({ success: true, data: { message: 'Wallet deleted' } });
    } catch (err) {
      next(err);
    }
  };
  ```

  > **Controllers have zero business logic.** They parse request inputs, call the service, and format the HTTP response. All domain decisions (ownership check, AppError throws) live in the service.

### Task 4 — Create the wallet router

- [ ] 4.1 — Create `hemat-api/src/features/wallets/walletRouter.js`:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const { body, param } = require('express-validator');
  const validate = require('../../shared/middleware/validate');
  const walletController = require('./walletController');

  // GET /api/v1/wallets — list all wallets for authenticated user
  router.get('/', walletController.getAll);

  // POST /api/v1/wallets — create a new wallet
  router.post(
    '/',
    body('name')
      .notEmpty().withMessage('Name is required')
      .isString().withMessage('Name must be a string'),
    body('balance')
      .notEmpty().withMessage('Balance is required')
      .isNumeric().withMessage('Balance must be a number'),
    validate,
    walletController.create
  );

  // PUT /api/v1/wallets/:id — update a wallet (partial update supported)
  router.put(
    '/:id',
    param('id').isInt({ min: 1 }).withMessage('Invalid wallet ID'),
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('balance').optional().isNumeric().withMessage('Balance must be a number'),
    body('archived').optional().isBoolean().withMessage('Archived must be a boolean'),
    validate,
    walletController.update
  );

  // DELETE /api/v1/wallets/:id — delete a wallet
  router.delete(
    '/:id',
    param('id').isInt({ min: 1 }).withMessage('Invalid wallet ID'),
    validate,
    walletController.remove
  );

  module.exports = router;
  ```

### Task 5 — Mount wallet router in `routes/index.js`

- [ ] 5.1 — **MODIFY** `hemat-api/src/routes/index.js`. Uncomment the wallets router line (added as a commented roadmap in Story 10.3):
  ```js
  // Before (Story 10.3 state):
  // Story 11.2: router.use('/wallets', require('../features/wallets/walletRouter'));

  // After (this story):
  router.use('/wallets', require('../features/wallets/walletRouter'));
  ```

  The full updated `routes/index.js` protected section should look like:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const auth = require('../shared/middleware/auth');
  const authRouter = require('../features/auth/authRouter');

  // ── Public routes (NO JWT guard) ──────────────────────────────────────────────
  router.use('/auth', authRouter);

  // ── JWT guard: all routes below require valid JWT cookie ──────────────────────
  router.use(auth);

  // ── Protected feature routers ─────────────────────────────────────────────────
  router.use('/wallets', require('../features/wallets/walletRouter'));
  // Story 12.2: router.use('/categories', require('../features/categories/categoryRouter'));
  // Story 13.2: router.use('/transactions', require('../features/transactions/transactionRouter'));
  // Story 14.1: router.use('/profile', require('../features/profile/profileRouter'));

  module.exports = router;
  ```

### Task 6 — Manual verification of all ACs

- [ ] 6.1 — Restart server: `npm run dev`

- [ ] 6.2 — **AC1 (GET)**: Obtain a JWT cookie from the OAuth flow, then:
  ```bash
  curl -s --cookie /tmp/cookies.txt http://localhost:3001/api/v1/wallets
  ```
  Expected: `{"success":true,"data":[]}` (empty array for new user) or populated list.

- [ ] 6.3 — **AC2 (POST)**: Create a wallet:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"name":"Cash","balance":500000}' \
    http://localhost:3001/api/v1/wallets
  ```
  Expected: HTTP 201, `{"success":true,"data":{"id":1,"name":"Cash","balance":500000,"archived":false}}`. Note `balance` is a **number** (not a string).

- [ ] 6.4 — **AC3 (PUT)**: Update the wallet:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"name":"Cash Wallet","balance":600000}' \
    http://localhost:3001/api/v1/wallets/1
  ```
  Expected: HTTP 200, updated wallet object.

- [ ] 6.5 — **AC3 (404 on wrong user)**: Try to update a wallet belonging to a different user with a different JWT. Expected: HTTP 404, `{"success":false,"error":"Wallet not found"}`.

- [ ] 6.6 — **AC4 (DELETE)**:
  ```bash
  curl -s -X DELETE --cookie /tmp/cookies.txt http://localhost:3001/api/v1/wallets/1
  ```
  Expected: HTTP 200, `{"success":true,"data":{"message":"Wallet deleted"}}`.

- [ ] 6.7 — **AC5 (Validation)**: Test with missing name:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"balance":100}' \
    http://localhost:3001/api/v1/wallets
  ```
  Expected: HTTP 400, `{"success":false,"error":"Name is required"}`.

- [ ] 6.8 — **No JWT**: Call without cookie. Expected: HTTP 401, `{"success":false,"error":"Unauthenticated"}`.

- [ ] 6.9 — **Regression**: `GET /health` → HTTP 200. `GET /api/v1/auth/me` with valid cookie → HTTP 200.

### Task 7 — Update sprint status

- [ ] 7.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`: set `11-2-wallets-rest-api-endpoints: ready-for-dev`.

---

## Dev Notes

### `validate.js` is a new shared middleware — not from any prior story

This middleware was planned in `architecture.md` (project structure shows `src/shared/middleware/validate.js`) but was never created in Stories 10.x. This is the first story to use `express-validator`. Do not skip creating it — other feature routers (categories, transactions) will also use it.

### DECIMAL returns a string — always use `toDTO()` / `parseFloat()`

MySQL's `DECIMAL` type is returned as a string by the `mysql2` driver. Without `parseFloat()`, the API would return `balance: "500000.00"` (a string). The frontend expects a number. The `toDTO()` function in `walletService.js` handles this conversion centrally. **Never return a raw Sequelize instance directly in an API response.**

### User-scoped queries prevent cross-user data access

Every query MUST include `where: { userId }` alongside any other filter:
```js
// ✅ Correct — user-scoped
Wallet.findOne({ where: { id: walletId, userId } })

// ❌ Wrong — leaks another user's wallet
Wallet.findOne({ where: { id: walletId } })
```

The JWT middleware sets `req.user = { id, email }`. Use `req.user.id` as `userId` in all service calls. This is the primary security boundary for multi-user data isolation.

### `req.params.id` is a string — parse to int

Express route params are always strings. `Wallet.findOne({ where: { id: "1", userId: 5 } })` works in Sequelize (it coerces the string), but `parseInt(req.params.id, 10)` is explicit and safe. The controller does this conversion before calling the service.

### PUT is a partial update (not a full replacement)

The `update` service accepts any combination of `name`, `balance`, `archived`. Fields not present in the request body are left unchanged. This is a PATCH-style update despite using the PUT HTTP method (as specified in the AC).

If the frontend calls `PUT /api/v1/wallets/1` with `{ name: "New Name" }`, only `name` changes; `balance` and `archived` remain as-is.

### `archived` vs hard delete

The `DELETE /api/v1/wallets/:id` endpoint does a **hard delete** (`wallet.destroy()`). The `archived` flag exists for soft-delete if the product evolves. Currently, `DELETE` is a permanent removal. If this changes in the future, a new story is required.

The `archived` field can be set to `true` via `PUT /api/v1/wallets/:id` with `{ archived: true }` — this gives the frontend the option to hide archived wallets without permanently deleting them. The frontend migration in Story 11.3 should handle this.

### Route is under JWT guard — no explicit auth check needed in controller

Because `walletRouter` is mounted AFTER `router.use(auth)` in `routes/index.js`, every request to any wallet endpoint has already been verified by the JWT middleware. `req.user` is guaranteed to be populated. No additional auth check is needed in the controller or service.

### express-validator `optional()` chaining

For `PUT`, fields are optional (partial update). Using `.optional()` before `.isNumeric()` means the validation only runs if the field is present:
```js
body('balance').optional().isNumeric()
```
Without `.optional()`, an update request without a `balance` field would fail validation.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
└── src/
    ├── features/
    │   └── wallets/
    │       ├── Wallet.js           (from Story 11.1 — do not touch)
    │       ├── walletController.js ← NEW
    │       ├── walletRouter.js     ← NEW
    │       └── walletService.js    ← NEW
    └── shared/
        └── middleware/
            ├── auth.js             (from Story 10.3 — do not touch)
            ├── errorHandler.js     (from Story 10.1 — do not touch)
            └── validate.js         ← NEW
```

**Files modified in this story:**

```
hemat-api/
└── src/
    └── routes/
        └── index.js   ← MODIFIED: wallets router uncommented + mounted
```

**Files NOT touched (from previous stories):**
- `src/features/wallets/Wallet.js`
- `src/features/auth/*`
- `src/models/index.js`
- `src/config/passport.js`
- `src/config/database.js`
- `src/app.js`
- `src/server.js`
- `migrations/`

**State after this story — wallets API fully operational:**

```
hemat-api/
└── src/
    ├── features/
    │   ├── auth/         (complete from Epic 10)
    │   └── wallets/
    │       ├── Wallet.js
    │       ├── walletController.js
    │       ├── walletRouter.js
    │       └── walletService.js
    ├── routes/
    │   └── index.js      (wallets route mounted; categories/transactions/profile still commented)
    └── shared/
        └── middleware/
            ├── auth.js
            ├── errorHandler.js
            └── validate.js   ← new shared util for all subsequent feature routers
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 11, Story 11.2 (all 4 endpoint ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Layered Architecture Contracts" (Routes→Controllers→Services→Models)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Controller template" and "Service throws domain errors" code patterns]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Project Structure" showing `validate.js` in `shared/middleware/`]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — PM2 field mapping (no `initialBalance` in MySQL)]
- [Source: `_bmad-output/implementation-artifacts/10-3-google-oauth-2-0-and-jwt.md` — Task 6 (`routes/index.js` commented roadmap)]
- [Source: `_bmad-output/implementation-artifacts/11-1-wallets-database-migration-and-model.md` — Dev Notes (DECIMAL→parseFloat)]
- express-validator docs: https://express-validator.github.io/docs/

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
