# Story 14.1: Profile REST API

Status: ready-for-dev

## Story

As a user,
I want to read and update my profile via the API,
so that display name, avatar, theme, and notification preferences are persisted server-side.

**Epic:** 14 — Profile API, Migration & Dexie Cleanup
**Story ID:** 14-1-profile-rest-api
**Depends on:** Story 10.2 (`User` model with `displayName`, `avatar`, `currencyPref`, `theme`, `notificationPrefs`), Story 12.2 (`validate.js` shared middleware exists), Story 10.3 (JWT auth pattern — `req.user.id`)

---

## Acceptance Criteria

1. **GET /api/v1/profile**: With a valid JWT cookie returns `{ success: true, data: { displayName, avatar, currencyPref, theme, notificationPrefs } }` for the authenticated user. HTTP 200.

2. **PUT /api/v1/profile**: With a partial or full body, updates the authenticated user's profile fields in the `users` table. Returns `{ success: true, data: <updated profile> }` HTTP 200.

3. **Theme validation**: `PUT` with `theme` value other than `'light'` or `'dark'` returns HTTP 400. Error message: `'Invalid theme value'`.

4. **Route mounted**: `GET /api/v1/profile` is accessible — confirming `profileRouter` is wired into `routes/index.js`.

5. **No new migration or model**: The `users` table and `User` Sequelize model from Story 10.2 already contain all required profile fields. No migration is generated in this story.

---

## Tasks / Subtasks

### Task 1 — Create `src/features/profile/` directory and service

- [ ] 1.1 — Create `hemat-api/src/features/profile/profileService.js`:
  ```js
  'use strict';
  const { User } = require('../../models');
  const AppError = require('../../shared/errors/AppError');

  exports.getProfile = async (userId) => {
    const user = await User.findByPk(userId);
    if (!user) throw new AppError('User not found', 404);
    return toDTO(user);
  };

  exports.updateProfile = async (userId, data) => {
    const user = await User.findByPk(userId);
    if (!user) throw new AppError('User not found', 404);

    if (data.displayName !== undefined) user.displayName = data.displayName.trim();
    if (data.avatar !== undefined) user.avatar = data.avatar;
    if (data.currencyPref !== undefined) user.currencyPref = data.currencyPref;
    if (data.theme !== undefined) user.theme = data.theme;
    if (data.notificationPrefs !== undefined) user.notificationPrefs = data.notificationPrefs;

    await user.save();
    return toDTO(user);
  };

  /**
   * Profile DTO — returns only user-facing profile fields.
   * Excludes: googleId, email (handled by /auth/me), createdAt, updatedAt.
   */
  function toDTO(user) {
    return {
      displayName: user.displayName,
      avatar: user.avatar,
      currencyPref: user.currencyPref,
      theme: user.theme,
      notificationPrefs: user.notificationPrefs,
    };
  }
  ```

  > **Uses `User` directly from `models/index.js`**: No new model needed. `User` is already registered with `db.User = User` from Story 10.2. `const { User } = require('../../models')` is the standard pattern.

  > **`User.findByPk(userId)`**: `req.user.id` from JWT middleware is always a valid, authenticated user ID. `findByPk` returns `null` only if the user was deleted between authentication and the request — the `AppError 404` handles this edge case cleanly.

  > **`notificationPrefs` is stored as JSON**: Sequelize's `DataTypes.JSON` serializes/deserializes automatically. The service receives a JS object and saves it as-is. No `JSON.stringify()` / `JSON.parse()` needed — Sequelize handles it.

  > **`notificationPrefs` is a full replacement**: The PUT endpoint replaces the entire `notificationPrefs` object, not a partial merge. The frontend sends the complete updated object. If only `streakReminders` changed, the frontend sends `{ streakReminders: false, ...otherPrefs }`. The backend does not merge — it overwrites.

### Task 2 — Create the profile controller

- [ ] 2.1 — Create `hemat-api/src/features/profile/profileController.js`:
  ```js
  'use strict';
  const profileService = require('./profileService');

  exports.getProfile = async (req, res, next) => {
    try {
      const profile = await profileService.getProfile(req.user.id);
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  };

  exports.updateProfile = async (req, res, next) => {
    try {
      const profile = await profileService.updateProfile(req.user.id, req.body);
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  };
  ```

### Task 3 — Create the profile router

- [ ] 3.1 — Create `hemat-api/src/features/profile/profileRouter.js`:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const { body } = require('express-validator');
  const validate = require('../../shared/middleware/validate');
  const profileController = require('./profileController');

  // GET /api/v1/profile
  router.get('/', profileController.getProfile);

  // PUT /api/v1/profile
  router.put(
    '/',
    body('displayName')
      .optional()
      .notEmpty().withMessage('Display name cannot be empty')
      .isString().withMessage('Display name must be a string'),
    body('avatar')
      .optional()
      .isString().withMessage('Avatar must be a string'),
    body('currencyPref')
      .optional()
      .isString().withMessage('Currency preference must be a string'),
    body('theme')
      .optional()
      .isIn(['light', 'dark']).withMessage('Invalid theme value'),
    body('notificationPrefs')
      .optional()
      .isObject().withMessage('Notification preferences must be an object'),
    validate,
    profileController.updateProfile
  );

  module.exports = router;
  ```

  > **All PUT fields are optional**: Profile update is always partial — the frontend may send only `{ theme: 'dark' }` or only `{ displayName: 'Mas Dian' }`. Every field uses `.optional()` with no `.notEmpty()` at the field level (except `displayName` which uses `.optional().notEmpty()` — you can omit it, but if you send it, it must not be empty).

  > **`validate.js` already exists** at `src/shared/middleware/validate.js` from Story 11.2. Do NOT recreate it.

  > **`theme` ENUM validation**: `isIn(['light', 'dark'])` catches invalid values before the DB query. Without this, Sequelize would throw an unhandled error for invalid ENUM values. The error message `'Invalid theme value'` matches the epics.md AC exactly.

  > **`notificationPrefs.isObject()`**: Validates that the field is a JS object (not a string, array, or primitive). The frontend sends `{ streakReminders: true }` — `isObject()` accepts this. If the frontend sends a string, validation fails with HTTP 400.

### Task 4 — Mount profile router in `routes/index.js`

- [ ] 4.1 — **MODIFY** `hemat-api/src/routes/index.js`. Uncomment the profile router line (added as roadmap in Story 12.2):

  ```js
  // Before (Story 13.2 state):
  router.use('/transactions', require('../features/transactions/transactionRouter'));
  // Story 14.1: router.use('/profile', require('../features/profile/profileRouter'));

  // After:
  router.use('/transactions', require('../features/transactions/transactionRouter'));
  router.use('/profile', require('../features/profile/profileRouter'));
  ```

  Full final state of `routes/index.js` after this story (all roadmap comments resolved):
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
  router.use('/profile', require('../features/profile/profileRouter'));

  module.exports = router;
  ```

  > **All roadmap comments are now resolved**: This is the final state of `routes/index.js`. No more commented roadmap lines remain. The backend API surface is complete.

### Task 5 — Manual verification of all ACs

- [ ] 5.1 — Restart server: `npm run dev`. No startup errors.

- [ ] 5.2 — **AC1 (GET profile)**:
  ```bash
  curl -s --cookie /tmp/cookies.txt http://localhost:3001/api/v1/profile
  ```
  Expected: HTTP 200, `{"success":true,"data":{"displayName":"...","avatar":"...","currencyPref":"IDR","theme":"light","notificationPrefs":{...}}}`.

- [ ] 5.3 — **AC2 (PUT — update displayName)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"displayName":"Mas Dian"}' \
    http://localhost:3001/api/v1/profile
  ```
  Expected: HTTP 200, updated profile with `"displayName":"Mas Dian"`.

- [ ] 5.4 — **AC2 (PUT — update theme)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"theme":"dark"}' \
    http://localhost:3001/api/v1/profile
  ```
  Expected: HTTP 200, `"theme":"dark"` in response.

- [ ] 5.5 — **AC2 (PUT — update notificationPrefs)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"notificationPrefs":{"streakReminders":false}}' \
    http://localhost:3001/api/v1/profile
  ```
  Expected: HTTP 200, `"notificationPrefs":{"streakReminders":false}`.

- [ ] 5.6 — **AC3 (PUT — invalid theme)**:
  ```bash
  curl -s -X PUT --cookie /tmp/cookies.txt \
    -H "Content-Type: application/json" \
    -d '{"theme":"blue"}' \
    http://localhost:3001/api/v1/profile
  ```
  Expected: HTTP 400, `{"success":false,"error":"Invalid theme value"}`.

- [ ] 5.7 — **AC2 (PUT — partial update preserves other fields)**: After setting `theme: 'dark'`, send only `{ displayName: 'New Name' }`. Verify `theme` is still `'dark'` in response (server retains unchanged fields).

- [ ] 5.8 — **AC4 (Route mounted)**: Verify `GET /api/v1/profile` returns 200, not 404.

- [ ] 5.9 — **Regression**: `GET /api/v1/wallets` still works.
- [ ] 5.10 — **Regression**: `GET /api/v1/categories` still works.
- [ ] 5.11 — **Regression**: `GET /api/v1/transactions` still works.
- [ ] 5.12 — **Regression**: `GET /health` → HTTP 200.

### Task 6 — Update sprint status

- [ ] 6.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`:
  - Set `epic-14: in-progress`
  - Set `14-1-profile-rest-api: ready-for-dev`

---

## Dev Notes

### No new migration — `users` table already has all profile fields

The `users` table was created in Story 10.2 with:
```
id, google_id, email, display_name, avatar, currency_pref, theme, notification_prefs (JSON), created_at, updated_at
```

Sequelize model fields (`{ underscored: true }`):
| Model field | DB column | Type |
|-------------|-----------|------|
| `displayName` | `display_name` | STRING |
| `avatar` | `avatar` | STRING |
| `currencyPref` | `currency_pref` | STRING |
| `theme` | `theme` | ENUM('light', 'dark') |
| `notificationPrefs` | `notification_prefs` | JSON |

This story requires **no `npx sequelize migration:generate`** — the schema is complete.

### `notificationPrefs` JSON — Sequelize handles serialization automatically

`DataTypes.JSON` in Sequelize maps to MySQL `JSON` type (or `TEXT` on older MySQL). Sequelize automatically:
- **Reads**: Parses the stored JSON string into a JS object on retrieval
- **Writes**: Serializes the JS object to a JSON string before INSERT/UPDATE

The service receives `data.notificationPrefs` as a plain JS object (e.g., `{ streakReminders: false }`) and saves it without any manual JSON conversion:
```js
user.notificationPrefs = data.notificationPrefs;  // ✅ Sequelize serializes automatically
user.notificationPrefs = JSON.stringify(data.notificationPrefs); // ❌ Double-serialization
```

### `theme` ENUM stored in MySQL ENUM type

The `theme` column uses MySQL `ENUM('light', 'dark')`. Attempting to save any other value raises a DB error. The express-validator `isIn(['light', 'dark'])` in the router catches invalid values BEFORE the DB query, returning a clean HTTP 400 with `'Invalid theme value'`.

### Profile endpoint uses `req.user.id` — no `userId` from request body

Unlike feature endpoints (wallets, categories, transactions) which take resource IDs from URL params (`req.params.id`), the profile endpoint operates on the current user's own profile:
- `GET /api/v1/profile` — no params, returns the authenticated user's profile
- `PUT /api/v1/profile` — no params, updates the authenticated user's profile

`req.user.id` is set by the JWT auth middleware (Story 10.3). The service passes it directly to `User.findByPk(userId)`.

### `toDTO()` excludes sensitive and internal fields

The profile DTO explicitly omits:
- `googleId` — OAuth credential, never expose in API responses
- `email` — available via `GET /api/v1/auth/me` (Story 10.3); not needed in profile updates
- `createdAt`, `updatedAt` — internal metadata, not used by frontend profile page
- `id` — not needed for profile display or editing

Frontend profile data shape (what Redux `profileSlice` stores):
```js
{ displayName, avatar, currencyPref, theme, notificationPrefs }
```
The DTO matches this shape exactly — Story 14.2 can dispatch `setProfile(apiData)` directly with no field remapping.

### `features/profile/` is a new directory — no confusion with frontend

The backend has `src/features/profile/` (new). The frontend has `src/features/profile/` (existing since Story 8.1). They are in separate repos (`hemat-api/` vs `hemat/hemat/`). No conflict.

### `routes/index.js` — all roadmap comments now resolved

After mounting the profile router, `routes/index.js` has no more commented roadmap lines. The complete backend API surface:
- `GET|POST /api/v1/auth/google` + `/auth/me` + `/auth/logout`
- `GET|POST|PUT|DELETE /api/v1/wallets`
- `GET|POST|PUT|DELETE /api/v1/categories`
- `GET|POST|PUT|PATCH|DELETE /api/v1/transactions` + `/transactions/:id/rating` + `/transactions/:id/items`
- `GET|PUT /api/v1/profile`

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
└── src/
    └── features/
        └── profile/            ← NEW directory
            ├── profileController.js  ← NEW
            ├── profileRouter.js      ← NEW
            └── profileService.js     ← NEW
```

**Files modified in this story:**

```
hemat-api/
└── src/
    └── routes/
        └── index.js   ← MODIFIED: profile router uncommented + mounted (final state — no more roadmap comments)
```

**Files NOT touched:**
- `src/features/auth/User.js` — model unchanged; no new associations needed
- `src/models/index.js` — all models already registered; no changes
- `migrations/` — no new migration in this story
- All wallet, category, transaction files

**Complete backend feature directory state after this story:**

```
hemat-api/src/features/
├── auth/
│   ├── authController.js   (Epic 10)
│   ├── authRouter.js       (Epic 10)
│   ├── authService.js      (Epic 10)
│   └── User.js             (Epic 10)
├── wallets/
│   ├── walletController.js (Epic 11)
│   ├── walletRouter.js     (Epic 11)
│   ├── walletService.js    (Epic 11)
│   └── Wallet.js           (Epic 11)
├── categories/
│   ├── categoryController.js (Epic 12)
│   ├── categoryRouter.js     (Epic 12)
│   ├── categoryService.js    (Epic 12)
│   └── Category.js           (Epic 12)
├── transactions/
│   ├── transactionController.js (Epic 13)
│   ├── transactionRouter.js     (Epic 13)
│   ├── transactionService.js    (Epic 13)
│   ├── Transaction.js           (Epic 13)
│   └── ReceiptItem.js           (Epic 13)
└── profile/
    ├── profileController.js ← NEW (Epic 14)
    ├── profileRouter.js     ← NEW (Epic 14)
    └── profileService.js    ← NEW (Epic 14)
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 14, Story 14.1 (all ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Layered Architecture Contracts", controller template, service AppError pattern]
- [Source: `_bmad-output/implementation-artifacts/10-2-user-model-and-database-migration.md` — `User` model field definitions: `displayName`, `avatar`, `currencyPref`, `theme` ENUM, `notificationPrefs` JSON]
- [Source: `_bmad-output/implementation-artifacts/12-2-categories-rest-api-endpoints.md` — Service/controller/router pattern, `validate.js` usage]
- [Source: `_bmad-output/implementation-artifacts/13-2-transactions-rest-api-read-and-create.md` — `routes/index.js` roadmap comment for Story 14.1]
- Sequelize v6 DataTypes.JSON: https://sequelize.org/docs/v6/core-concepts/model-basics/#data-types

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
