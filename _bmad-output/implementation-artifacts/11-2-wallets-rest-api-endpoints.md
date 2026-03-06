# Story 11.2: Wallets REST API Endpoints

Status: review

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

3. **PUT /api/v1/wallets/:id**: Updates name, balance, and/or archived for the wallet. Returns updated wallet with HTTP 200. Returns `AppError('Wallet not found', 404)` if the wallet does not exist OR belongs to a different user.

4. **DELETE /api/v1/wallets/:id**: Deletes the wallet. Returns `{ success: true, data: { message: 'Wallet deleted' } }` with HTTP 200. Returns `AppError 404` if wallet not found or belongs to different user.

5. **Validation**: `POST` with missing `name` or non-numeric `balance` returns `{ success: false, error: '<validation message>' }` with HTTP 400.

6. **Route mounted**: `GET /api/v1/wallets` is accessible (not 404) — confirming `walletRouter` is wired into `routes/index.js`.

---

## Tasks / Subtasks

### Task 1 — Create the `validate` shared middleware

- [x] 1.1 — Created `hemat-api/src/shared/middleware/validate.js`.

### Task 2 — Create the wallet service

- [x] 2.1 — Created `hemat-api/src/features/wallets/walletService.js` with `findAll`, `create`, `update`, `remove`, and `toDTO` helper.

### Task 3 — Create the wallet controller

- [x] 3.1 — Created `hemat-api/src/features/wallets/walletController.js` with `getAll`, `create`, `update`, `remove`.

### Task 4 — Create the wallet router

- [x] 4.1 — Created `hemat-api/src/features/wallets/walletRouter.js` with express-validator chains + `validate` middleware.

### Task 5 — Mount wallet router in `routes/index.js`

- [x] 5.1 — Uncommented wallets router in `routes/index.js`.

### Task 6 — Manual verification of all ACs

- [x] 6.1 — Server restarts without errors.
- [x] 6.2 — **AC1**: GET returns `{"success":true,"data":[]}` for empty; then `[{id,name,balance,archived}]` with data.
- [x] 6.3 — **AC2**: POST returns HTTP 201, `{"success":true,"data":{"id":1,"name":"Cash","balance":500000,"archived":false}}`. Balance is a number.
- [x] 6.4 — **AC3**: PUT returns updated wallet. Wrong user → 404.
- [x] 6.5 — **AC3 (404)**: PUT with fake user JWT → `{"success":false,"error":"Wallet not found"}`.
- [x] 6.6 — **AC4**: DELETE returns `{"success":true,"data":{"message":"Wallet deleted"}}`. Re-delete → 404.
- [x] 6.7 — **AC5**: Missing name → `{"success":false,"error":"Name is required"}` 400. Non-numeric balance → `{"success":false,"error":"Balance must be a number"}` 400.
- [x] 6.8 — **No JWT**: → `{"success":false,"error":"Unauthenticated"}` 401.
- [x] 6.9 — **Regression**: `/health` → 200.

### Task 7 — Update sprint status

- [x] 7.1 — Sprint status updated.

---

## Dev Notes

### `validate.js` is a new shared middleware

First story to use `express-validator`. All subsequent feature routers (categories, transactions, profile) will also use this middleware.

### DECIMAL returns a string — `toDTO()` / `parseFloat()`

The `toDTO()` function in `walletService.js` centralizes the DECIMAL→float conversion. Never return raw Sequelize instances in API responses.

### User-scoped queries prevent cross-user data access

Every query includes `where: { userId }`. The JWT middleware sets `req.user = { id, email }`.

### PUT is a partial update

Accepts any combination of `name`, `balance`, `archived`. Unspecified fields stay unchanged.

---

## Project Structure Notes

**Files created:**
```
hemat-api/src/shared/middleware/validate.js
hemat-api/src/features/wallets/walletService.js
hemat-api/src/features/wallets/walletController.js
hemat-api/src/features/wallets/walletRouter.js
```

**Files modified:**
```
hemat-api/src/routes/index.js
```

---

## Dev Agent Record

### Agent Model Used

claude-opus-4-6

### Debug Log References

- No issues encountered.

### Completion Notes List

- `validate.js` shared middleware created for express-validator error handling
- Wallet CRUD: service (with `toDTO` for DECIMAL→float), controller, router
- Router mounted in `routes/index.js` after JWT guard
- All 6 ACs verified via curl with test user JWT
- `balance` correctly returns as number (not string) via `parseFloat()`

### File List

- `hemat-api/src/shared/middleware/validate.js`
- `hemat-api/src/features/wallets/walletService.js`
- `hemat-api/src/features/wallets/walletController.js`
- `hemat-api/src/features/wallets/walletRouter.js`
- `hemat-api/src/routes/index.js`

### Change Log
| Date | Change | Reason |
|------|--------|--------|
| 2026-03-06 | Story created | Sprint planning |
| 2026-03-06 | Story implemented | Dev agent execution |
