# Story 12.2: Categories REST API Endpoints

Status: review

## Story

As a user,
I want CRUD API endpoints for my categories,
so that the frontend can manage categories via REST.

**Epic:** 12 — Categories API & Frontend Migration
**Story ID:** 12-2-categories-rest-api-endpoints
**Depends on:** Story 12.1 (Category model + migration), Story 11.2 (`validate.js` shared middleware exists)

---

## Acceptance Criteria

1. **GET /api/v1/categories**: With a valid JWT cookie returns `{ success: true, data: [{ id, name, type, budget }] }` containing only the authenticated user's categories. HTTP 200. `budget` may be `null` for categories without a budget limit.

2. **POST /api/v1/categories**: With `{ name, type, budget }` creates a category scoped to the authenticated user. Returns `{ success: true, data: { id, name, type, budget } }` with HTTP 201. `budget` is optional (defaults to `null`).

3. **PUT /api/v1/categories/:id**: Updates `name`, `type`, and/or `budget` for the authenticated user's category. Returns updated category HTTP 200. Returns `AppError('Category not found', 404)` if the category does not exist or belongs to a different user. Supports setting `budget: null` to remove a budget limit.

4. **DELETE /api/v1/categories/:id**: Deletes the category. Returns `{ success: true, data: { message: 'Category deleted' } }` HTTP 200. Returns `AppError 404` if not found or wrong user.

5. **Validation**: `POST` with invalid `type` (not `'income'` or `'expense'`) returns HTTP 400. `POST` with missing `name` returns HTTP 400.

6. **Route mounted**: `GET /api/v1/categories` is accessible — confirming `categoryRouter` is wired into `routes/index.js`.

---

## Tasks / Subtasks

### Task 1 — Create the category service

- [ ] 1.1 — Create `hemat-api/src/features/categories/categoryService.js`:
  ```js
  'use strict';
  const { Category } = require('../../models');
  const AppError = require('../../shared/errors/AppError');

  exports.findAll = async (userId) => {
    const categories = await Category.findAll({
      where: { userId },
      attributes: ['id', 'name', 'type', 'budget'],
      order: [['createdAt', 'ASC']],
    });
    return categories.map(toDTO);
  };

  exports.create = async (userId, { name, type, budget }) => {
    const category = await Category.create({
      userId,
      name: name.trim(),
      type,
      budget: budget !== undefined && budget !== null ? parseFloat(budget) : null,
    });
    return toDTO(category);
  };

  exports.update = async (userId, categoryId, data) => {
    const category = await Category.findOne({
      where: { id: categoryId, userId },
    });
    if (!category) throw new AppError('Category not found', 404);

    const { name, type, budget } = data;
    if (name !== undefined) category.name = name.trim();
    if (type !== undefined) category.type = type;
    // budget can be explicitly set to null (remove limit) or a number
    if (Object.prototype.hasOwnProperty.call(data, 'budget')) {
      category.budget = budget !== null ? parseFloat(budget) : null;
    }

    await category.save();
    return toDTO(category);
  };

  exports.remove = async (userId, categoryId) => {
    const category = await Category.findOne({
      where: { id: categoryId, userId },
    });
    if (!category) throw new AppError('Category not found', 404);
    await category.destroy();
  };

  /**
   * DTO mapper — strips internal fields, handles nullable budget.
   * budget: DECIMAL string from mysql2 → float, or null if no limit.
   */
  function toDTO(category) {
    return {
      id: category.id,
      name: category.name,
      type: category.type,
      budget: category.budget !== null ? parseFloat(category.budget) : null,
    };
  }
  ```

  > **`budget` null-safety**: `parseFloat(null)` returns `NaN`. Always check `!== null` before converting. A `null` budget is a valid, meaningful value — it means "no limit" and must be preserved as `null` in the response, never coerced to `0`.

  > **`Object.prototype.hasOwnProperty.call(data, 'budget')`**: Using this instead of `budget !== undefined` allows explicitly passing `{ budget: null }` to clear a budget limit. Without it, `undefined` and `null` would be indistinguishable, and the frontend couldn't remove a budget limit via PUT.

### Task 2 — Create the category controller

- [ ] 2.1 — Create `hemat-api/src/features/categories/categoryController.js`:
  ```js
  'use strict';
  const categoryService = require('./categoryService');

  exports.getAll = async (req, res, next) => {
    try {
      const categories = await categoryService.findAll(req.user.id);
      res.json({ success: true, data: categories });
    } catch (err) {
      next(err);
    }
  };

  exports.create = async (req, res, next) => {
    try {
      const category = await categoryService.create(req.user.id, req.body);
      res.status(201).json({ success: true, data: category });
    } catch (err) {
      next(err);
    }
  };

  exports.update = async (req, res, next) => {
    try {
      const category = await categoryService.update(
        req.user.id,
        parseInt(req.params.id, 10),
        req.body
      );
      res.json({ success: true, data: category });
    } catch (err) {
      next(err);
    }
  };

  exports.remove = async (req, res, next) => {
    try {
      await categoryService.remove(req.user.id, parseInt(req.params.id, 10));
      res.json({ success: true, data: { message: 'Category deleted' } });
    } catch (err) {
      next(err);
    }
  };
  ```

### Task 3 — Create the category router

- [ ] 3.1 — Create `hemat-api/src/features/categories/categoryRouter.js`:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const { body, param } = require('express-validator');
  const validate = require('../../shared/middleware/validate');
  const categoryController = require('./categoryController');

  // GET /api/v1/categories
  router.get('/', categoryController.getAll);

  // POST /api/v1/categories
  router.post(
    '/',
    body('name')
      .notEmpty().withMessage('Name is required')
      .isString().withMessage('Name must be a string'),
    body('type')
      .notEmpty().withMessage('Type is required')
      .isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('budget')
      .optional({ nullable: true })
      .isNumeric().withMessage('Budget must be a number'),
    validate,
    categoryController.create
  );

  // PUT /api/v1/categories/:id
  router.put(
    '/:id',
    param('id').isInt({ min: 1 }).withMessage('Invalid category ID'),
    body('name').optional().notEmpty().withMessage('Name cannot be empty'),
    body('type')
      .optional()
      .isIn(['income', 'expense']).withMessage('Type must be income or expense'),
    body('budget')
      .optional({ nullable: true })
      .custom((value) => value === null || !isNaN(parseFloat(value)))
      .withMessage('Budget must be a number or null'),
    validate,
    categoryController.update
  );

  // DELETE /api/v1/categories/:id
  router.delete(
    '/:id',
    param('id').isInt({ min: 1 }).withMessage('Invalid category ID'),
    validate,
    categoryController.remove
  );

  module.exports = router;
  ```

  > **`optional({ nullable: true })`**: This express-validator option allows `null` to pass validation. Without it, `{ budget: null }` would fail the `.isNumeric()` check. We want `null` to be a valid value for budget (means "remove limit").

  > **Custom validator for PUT budget**: The PUT route's `budget` field needs to accept either `null` (remove limit) or a valid number. The custom validator `value === null || !isNaN(parseFloat(value))` handles both cases cleanly.

  > **`validate.js` was created in Story 11.2** — it already exists at `src/shared/middleware/validate.js`. Do NOT recreate it.

### Task 4 — Mount category router in `routes/index.js`

- [ ] 4.1 — **MODIFY** `hemat-api/src/routes/index.js`. Uncomment the categories router line (added as roadmap in Story 10.3, updated in Story 11.2):

  ```js
  // Before (Story 11.2 state):
  router.use('/wallets', require('../features/wallets/walletRouter'));
  // Story 12.2: router.use('/categories', require('../features/categories/categoryRouter'));

  // After:
  router.use('/wallets', require('../features/wallets/walletRouter'));
  router.use('/categories', require('../features/categories/categoryRouter'));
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
  // Story 13.2: router.use('/transactions', require('../features/transactions/transactionRouter'));
  // Story 14.1: router.use('/profile', require('../features/profile/profileRouter'));

  module.exports = router;
  ```

### Task 5 — Manual verification of all ACs

- [ ] 5.1 — Restart server: `npm run dev`

- [ ] 5.2 — **AC1 (GET)**:
  ```bash
  curl -s --cookie /tmp/cookies.txt http://localhost:3001/api/v1/categories
  ```
  Expected: `{"success":true,"data":[]}` (empty for new user).

- [ ] 5.3 — **AC2 (POST — with budget)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"name":"Food","type":"expense","budget":500000}' \
    http://localhost:3001/api/v1/categories
  ```
  Expected: HTTP 201, `{"success":true,"data":{"id":1,"name":"Food","type":"expense","budget":500000}}`.

- [ ] 5.4 — **AC2 (POST — without budget)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"name":"Salary","type":"income"}' \
    http://localhost:3001/api/v1/categories
  ```
  Expected: HTTP 201, `budget: null` in response.

- [ ] 5.5 — **AC3 (PUT — update name and budget)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"name":"Groceries","budget":600000}' \
    http://localhost:3001/api/v1/categories/1
  ```
  Expected: HTTP 200, updated category.

- [ ] 5.6 — **AC3 (PUT — clear budget with null)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"budget":null}' \
    http://localhost:3001/api/v1/categories/1
  ```
  Expected: HTTP 200, `budget: null` in response — budget limit removed.

- [ ] 5.7 — **AC3 (404 on wrong user)**: Try to update a category belonging to a different user with another JWT. Expected: HTTP 404.

- [ ] 5.8 — **AC4 (DELETE)**:
  ```bash
  curl -s -X DELETE --cookie /tmp/cookies.txt http://localhost:3001/api/v1/categories/1
  ```
  Expected: HTTP 200, `{"success":true,"data":{"message":"Category deleted"}}`.

- [ ] 5.9 — **AC5 (Validation — invalid type)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"name":"Test","type":"savings"}' \
    http://localhost:3001/api/v1/categories
  ```
  Expected: HTTP 400, `{"success":false,"error":"Type must be income or expense"}`.

- [ ] 5.10 — **AC5 (Validation — missing name)**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"type":"expense"}' \
    http://localhost:3001/api/v1/categories
  ```
  Expected: HTTP 400, `{"success":false,"error":"Name is required"}`.

- [ ] 5.11 — **Regression**: Wallets endpoints (`GET /api/v1/wallets`) still work correctly.

### Task 6 — Update sprint status

- [ ] 6.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`: set `12-2-categories-rest-api-endpoints: ready-for-dev`.

---

## Dev Notes

### `validate.js` already exists — do NOT recreate it

`src/shared/middleware/validate.js` was created in Story 11.2. Simply `require` it from `categoryRouter.js`:
```js
const validate = require('../../shared/middleware/validate');
```
This is the shared validation formatter for all feature routers.

### `budget: null` must round-trip correctly

A category with no budget limit has `budget: null` in the DB. This `null` must:
1. Be accepted by `POST /api/v1/categories` (budget field omitted or explicitly `null`)
2. Be returned as `null` (not `0`, not `"0.00"`) in GET/POST/PUT responses
3. Be settable via `PUT /api/v1/categories/:id` with `{ "budget": null }` to remove a limit

The `toDTO()` function handles case 2. The `create` service handles case 1. The `update` service uses `hasOwnProperty` to handle case 3.

### Updating `budget` to `null` requires `hasOwnProperty` check

```js
// ❌ Wrong — cannot distinguish "field not sent" from "field sent as null"
if (budget !== undefined) category.budget = budget;

// ✅ Correct — explicit null pass-through
if (Object.prototype.hasOwnProperty.call(data, 'budget')) {
  category.budget = budget !== null ? parseFloat(budget) : null;
}
```

When `req.body = { budget: null }`, `budget` is `null` (not `undefined`). `hasOwnProperty` detects that the key was intentionally included in the request, enabling the "clear budget" feature.

### ENUM validation must happen before DB insert

MySQL will throw an error for invalid ENUM values, but the error message is not user-friendly and arrives as a 500 (unhandled error). The `isIn(['income', 'expense'])` express-validator rule in the router catches this before the DB is touched, returning a clean 400 response with "Type must be income or expense".

### User-scoped queries are required for security

Every service query includes `where: { userId }`:
```js
Category.findOne({ where: { id: categoryId, userId } })
```
A category that exists but belongs to a different user returns `null` from `findOne`, triggering `AppError('Category not found', 404)`. This prevents category enumeration by authenticated but unauthorized users.

### `toDTO()` response does not include `userId`, `createdAt`, `updatedAt`

These are internal fields. The API consumer (frontend) does not need them for category management. The response shape `{ id, name, type, budget }` is intentionally minimal.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
└── src/
    └── features/
        └── categories/
            ├── Category.js           (from Story 12.1 — do not touch)
            ├── categoryController.js ← NEW
            ├── categoryRouter.js     ← NEW
            └── categoryService.js    ← NEW
```

**Files modified in this story:**

```
hemat-api/
└── src/
    └── routes/
        └── index.js   ← MODIFIED: categories router uncommented + mounted
```

**Files NOT touched:**
- `src/shared/middleware/validate.js` — already exists from Story 11.2
- `src/features/wallets/*` — untouched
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
    │   └── categories/
    │       ├── Category.js
    │       ├── categoryController.js
    │       ├── categoryRouter.js
    │       └── categoryService.js
    ├── routes/
    │   └── index.js      (wallets + categories mounted; transactions/profile still commented)
    └── shared/
        └── middleware/
            ├── auth.js
            ├── errorHandler.js
            └── validate.js
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 12, Story 12.2 (all ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Layered Architecture Contracts", controller template, service AppError pattern]
- [Source: `_bmad-output/implementation-artifacts/11-2-wallets-rest-api-endpoints.md` — `validate.js` creation, `toDTO()` pattern, user-scoped query pattern]
- [Source: `_bmad-output/implementation-artifacts/12-1-categories-database-migration-and-model.md` — Dev Notes: `budget` nullable, DECIMAL→string, ENUM rollback]
- express-validator `optional({ nullable: true })`: https://express-validator.github.io/docs/api/validation-chain/optional

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- All 6 ACs verified: GET returns user-scoped categories, POST with/without budget, PUT update/clear budget, PUT 404 wrong user, DELETE, validation (invalid type, missing name), wallets regression
- Test user id=4 needed for FK constraint (no user id=1 existed)
- `budget: null` round-trips correctly through POST, GET, and PUT

### File List

- `hemat-api/src/features/categories/categoryService.js` — CREATED
- `hemat-api/src/features/categories/categoryController.js` — CREATED
- `hemat-api/src/features/categories/categoryRouter.js` — CREATED
- `hemat-api/src/routes/index.js` — MODIFIED (categories router mounted)
