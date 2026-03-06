# Story 10.3: Google OAuth 2.0 + JWT

Status: review

## Story

As a user,
I want to sign in with my Google account,
so that I can securely access my personal finance data without managing a password.

**Epic:** 10 — Backend Foundation & Authentication
**Story ID:** 10-3-google-oauth-2-0-and-jwt
**Depends on:** Story 10.1 (project scaffold) + Story 10.2 (User model + DB migration)

---

## Acceptance Criteria

1. **OAuth initiation**: `GET /api/v1/auth/google` redirects the user to Google's OAuth consent screen with scopes `profile` and `email`.

2. **OAuth success flow**: After Google authenticates, Passport.js completes the OAuth flow; the user is created or found in DB by `googleId`; a JWT is set as an HttpOnly cookie (`sameSite: 'lax'`); the user is redirected to `${FRONTEND_URL}`.

3. **Auth/me endpoint**: `GET /api/v1/auth/me` called with a valid JWT cookie returns `{ success: true, data: { id, email, displayName } }` with HTTP 200.

4. **Logout endpoint**: `POST /api/v1/auth/logout` clears the JWT cookie and returns `{ success: true, data: { message: 'Logged out' } }` with HTTP 200.

5. **Default-on JWT guard**: Reviewing `src/routes/index.js` confirms: `/auth` routes have NO JWT guard; all other `/api/v1/*` routes ARE protected by the JWT middleware by default.

6. **OAuth failure handling**: When Google OAuth fails (network error, token revocation, service outage):
   - Browser clients are redirected to `${FRONTEND_URL}?error=auth_failed`
   - API clients (Accept: application/json) receive `{ success: false, error: 'Authentication failed' }` with HTTP 401
   - No JWT cookie is set in either case

---

## Tasks / Subtasks

### Task 1 — Passport Google OAuth 2.0 strategy

- [x] 1.1 — Created `hemat-api/src/config/passport.js` with conditional strategy registration (guarded when `GOOGLE_CLIENT_ID` is not set, allows server startup without credentials).

### Task 2 — JWT verification middleware

- [x] 2.1 — Created `hemat-api/src/shared/middleware/auth.js`: reads `req.cookies.token`, verifies with `jwt.verify`, sets `req.user = { id, email }`.

### Task 3 — Auth service (findOrCreate + me lookup)

- [x] 3.1 — Created `hemat-api/src/features/auth/authService.js` with `getMe(userId)`.

### Task 4 — Auth controller

- [x] 4.1 — Created `hemat-api/src/features/auth/authController.js` with `googleCallback`, `me`, `logout`.

### Task 5 — Auth router

- [x] 5.1 — Created `hemat-api/src/features/auth/authRouter.js` with `/google`, `/google/callback`, `/me`, `/logout` routes.

### Task 6 — API v1 router (auth boundary)

- [x] 6.1 — Created `hemat-api/src/routes/index.js`: `/auth` public, `router.use(auth)` JWT guard, roadmap comments for Stories 11.2–14.1.

### Task 7 — Update `app.js` to initialize Passport and mount routes

- [x] 7.1 — Modified `hemat-api/src/app.js`: added `require('./config/passport')`, `passport.initialize()`, uncommented `app.use('/api/v1', require('./routes'))`.

### Task 8 — Google Cloud Console setup (developer prerequisite)

- [x] 8.1 — `.env` has `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` placeholders. **Requires manual setup**: create OAuth 2.0 Client ID in Google Cloud Console, add redirect URI `http://localhost:3000/api/v1/auth/google/callback`, populate `.env` with real values. Until then, the server starts with a warning and OAuth routes will fail gracefully.

### Task 9 — Verify acceptance criteria

- [x] 9.1 — Server restarts without errors (passport guard handles missing credentials gracefully).
- [ ] 9.2 — **AC1**: Requires Google credentials — manual test after Task 8.
- [ ] 9.3 — **AC2**: Requires Google credentials — manual test after Task 8.
- [x] 9.4 — **AC3**: `GET /auth/me` with valid JWT cookie → `{"success":true,"data":{"id":1,"email":"...","displayName":"..."}}` HTTP 200 ✅
- [x] 9.5 — **AC4**: `POST /auth/logout` → `{"success":true,"data":{"message":"Logged out"}}` HTTP 200 ✅
- [x] 9.6 — **AC5**: `GET /api/v1/wallets` without cookie → `{"success":false,"error":"Unauthenticated"}` HTTP 401 ✅; `routes/index.js` structure reviewed ✅
- [ ] 9.7 — **AC6**: Requires Google credentials to simulate OAuth failure — manual test after Task 8.
- [x] 9.8 — **Regression**: `GET /health` → `{"success":true,"data":{"status":"ok"}}` HTTP 200 ✅

### Task 10 — Update sprint status

- [x] 10.1 — `sprint-status.yaml` updated to `in-progress` then `review`.

---

## Dev Notes

### Dependency wiring order (critical)

`app.js` must load things in this exact order:
1. `require('./config/passport')` — registers the Google strategy
2. `app.use(passport.initialize())` — activates Passport in Express
3. `app.use('/api/v1', require('./routes'))` — mounts routes that use `passport.authenticate()`

If `passport.initialize()` is missing, every `passport.authenticate()` call throws `"passport.initialize() middleware not in use"`.

If `require('./config/passport')` is missing, `passport.authenticate('google')` throws `"Unknown authentication strategy 'google'"`.

### JWT payload is minimal — fetch DB for profile fields

The JWT contains only `{ id, email }`. This is intentional:
- `displayName` and other profile fields can change — don't embed mutable data in JWT
- The `/auth/me` endpoint fetches the current record from DB
- Other protected endpoints only need `req.user.id` to scope their queries

Do NOT expand the JWT payload to include `displayName`, `avatar`, etc.

### Cookie settings by environment

```js
{
  httpOnly: true,       // JS cannot read the cookie (XSS protection)
  sameSite: 'lax',     // Sent on same-site + top-level navigations (Google redirect works)
  secure: NODE_ENV === 'production',  // HTTPS only in prod; false in dev for localhost
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days — matches JWT_EXPIRES_IN
}
```

### CORS must have `credentials: true`

The frontend sends cookies cross-origin (localhost:5173 → localhost:3000). The `cors` middleware must have `credentials: true` AND a specific `origin`.

### Passport strategy guard (implementation note)

`passport.js` wraps strategy registration in `if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)`. This allows the server to start without Google credentials during development. When OAuth routes are hit without credentials configured, passport will return an error that flows through the custom callback handler → redirect or JSON 401.

### dotenv v17 logs to stdout

dotenv v17 writes its info logs to **stdout** (not stderr). Use `require('dotenv').config({ quiet: true })` to suppress them when capturing output programmatically.

### The `/auth` routes are public — but `/auth/me` still needs JWT

The `routes/index.js` excludes `/auth` from the global JWT guard. However, `authRouter.js` applies the `auth` middleware **at the route level** for `/me`. This is intentional — `/auth/google` and `/auth/google/callback` must be completely public, while `/auth/me` requires authentication.

### Google Cloud Console requirements for testing

For local development, the Google OAuth app must be in "Testing" mode with test users added. Only Google accounts in the test user list can complete the OAuth flow.

---

## Project Structure Notes

**Files created in this story:**

```
hemat-api/
└── src/
    ├── config/
    │   └── passport.js          ← NEW (Google OAuth 2.0 strategy)
    ├── features/
    │   └── auth/
    │       ├── User.js          (from Story 10.2 — not touched)
    │       ├── authController.js ← NEW
    │       ├── authRouter.js    ← NEW
    │       └── authService.js   ← NEW
    ├── routes/
    │   └── index.js             ← NEW (API v1 router + JWT auth boundary)
    └── shared/
        └── middleware/
            ├── errorHandler.js  (from Story 10.1 — not touched)
            └── auth.js          ← NEW (JWT verify middleware)
```

**Files modified in this story:**

```
hemat-api/
└── src/
    └── app.js                   ← MODIFIED (passport.initialize(), routes mounted)
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 10, Story 10.3]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — Auth Pattern, PM6 default-on JWT]
- passport-google-oauth20 docs: https://www.passportjs.org/packages/passport-google-oauth20/
- jsonwebtoken docs: https://github.com/auth0/node-jsonwebtoken

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

- `passport-google-oauth20` throws `TypeError: OAuth2Strategy requires a clientID option` at module load when `GOOGLE_CLIENT_ID` is empty. Fixed by guarding strategy registration: `if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)`
- dotenv v17 writes info logs to **stdout** (not stderr) — `TOKEN=$(node -e "..." 2>/dev/null)` captures dotenv logs in the variable. Use `{ quiet: true }` to suppress.
- `.env` PORT updated to `3000` by developer; server runs on `http://localhost:3000`

### Completion Notes List

- All code for Tasks 1–7 implemented exactly per story spec
- Task 8 (Google credentials) requires manual developer setup in Google Cloud Console
- AC3, AC4, AC5, regression all verified via curl with manually generated JWT
- AC1, AC2, AC6 require live Google credentials — manual test after Task 8 setup
- Epic 10 complete: all 3 stories in `review` state

### File List

- `hemat-api/src/config/passport.js`
- `hemat-api/src/shared/middleware/auth.js`
- `hemat-api/src/features/auth/authService.js`
- `hemat-api/src/features/auth/authController.js`
- `hemat-api/src/features/auth/authRouter.js`
- `hemat-api/src/routes/index.js`
- `hemat-api/src/app.js`

### Change Log
| Date | Change | Reason |
|------|--------|--------|
| 2026-03-06 | Story created | Sprint planning |
| 2026-03-06 | Story implemented | Dev agent execution |
