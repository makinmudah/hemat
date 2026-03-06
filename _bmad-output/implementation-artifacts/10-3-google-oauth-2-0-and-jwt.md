# Story 10.3: Google OAuth 2.0 + JWT

Status: ready-for-dev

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

- [ ] 1.1 — Create `hemat-api/src/config/passport.js`:
  ```js
  'use strict';
  const passport = require('passport');
  const GoogleStrategy = require('passport-google-oauth20').Strategy;
  const { User } = require('../models');

  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const [user] = await User.findOrCreate({
            where: { googleId: profile.id },
            defaults: {
              email: profile.emails[0].value,
              displayName: profile.displayName,
              avatar: profile.photos?.[0]?.value || null,
            },
          });
          return done(null, user);
        } catch (err) {
          return done(err);
        }
      }
    )
  );

  // No serializeUser/deserializeUser needed — we use stateless JWT, not sessions
  module.exports = passport;
  ```

  > **Why no serialize/deserialize**: Passport sessions are disabled (`session: false` in all authenticate calls). Serialization is only needed for session-based auth. Without it, Passport does not attempt to call `serializeUser` and no `passport.session()` middleware is needed.

### Task 2 — JWT verification middleware

- [ ] 2.1 — Create `hemat-api/src/shared/middleware/auth.js`:
  ```js
  'use strict';
  const jwt = require('jsonwebtoken');
  const AppError = require('../errors/AppError');

  module.exports = function auth(req, res, next) {
    const token = req.cookies?.token;

    if (!token) {
      return next(new AppError('Unauthenticated', 401));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { id: decoded.id, email: decoded.email };
      next();
    } catch (err) {
      return next(new AppError('Invalid or expired token', 401));
    }
  };
  ```

  > **Cookie name**: Uses `'token'` consistently. Set in `authController.googleCallback` and cleared in `authController.logout`.
  > **req.user shape**: `{ id, email }` — downstream handlers that need `displayName` must fetch from DB (see `/auth/me` in Task 4).

### Task 3 — Auth service (findOrCreate + me lookup)

- [ ] 3.1 — Create `hemat-api/src/features/auth/authService.js`:
  ```js
  'use strict';
  const { User } = require('../../models');
  const AppError = require('../../shared/errors/AppError');

  /**
   * Fetches the full user record for the /auth/me endpoint.
   * The JWT only contains { id, email } — displayName is fetched fresh from DB.
   */
  exports.getMe = async (userId) => {
    const user = await User.findByPk(userId, {
      attributes: ['id', 'email', 'displayName'],
    });
    if (!user) throw new AppError('User not found', 404);
    return user;
  };
  ```

  > `User.findOrCreate` is called directly inside the Passport strategy (`config/passport.js`), not through this service, because Passport has direct access to the DB. This service handles the authenticated-route use cases.

### Task 4 — Auth controller

- [ ] 4.1 — Create `hemat-api/src/features/auth/authController.js`:
  ```js
  'use strict';
  const jwt = require('jsonwebtoken');
  const authService = require('./authService');

  const COOKIE_NAME = 'token';
  const COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  };

  /**
   * Called after successful Passport Google callback.
   * req.user is the User model instance set by the Passport strategy.
   */
  exports.googleCallback = (req, res) => {
    const token = jwt.sign(
      { id: req.user.id, email: req.user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.cookie(COOKIE_NAME, token, COOKIE_OPTIONS);
    res.redirect(process.env.FRONTEND_URL);
  };

  /**
   * GET /api/v1/auth/me
   * Requires JWT middleware applied at route level.
   * Returns the authenticated user's profile data.
   */
  exports.me = async (req, res, next) => {
    try {
      const user = await authService.getMe(req.user.id);
      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  /**
   * POST /api/v1/auth/logout
   * Clears the JWT cookie. Works even if cookie is missing/expired.
   */
  exports.logout = (req, res) => {
    res.clearCookie(COOKIE_NAME);
    res.json({ success: true, data: { message: 'Logged out' } });
  };
  ```

### Task 5 — Auth router

- [ ] 5.1 — Create `hemat-api/src/features/auth/authRouter.js`:
  ```js
  'use strict';
  const express = require('express');
  const router = express.Router();
  const passport = require('passport');
  const auth = require('../../shared/middleware/auth');
  const authController = require('./authController');

  // Step 1: Redirect user to Google for authentication
  router.get(
    '/google',
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      session: false,
    })
  );

  // Step 2: Google redirects back here after user authenticates
  router.get('/google/callback', (req, res, next) => {
    passport.authenticate('google', { session: false }, (err, user) => {
      if (err || !user) {
        // API clients: return JSON error
        if (req.accepts('json') && !req.accepts('html')) {
          return res.status(401).json({
            success: false,
            error: 'Authentication failed',
          });
        }
        // Browser clients: redirect with error param
        return res.redirect(`${process.env.FRONTEND_URL}?error=auth_failed`);
      }

      req.user = user;
      next();
    })(req, res, next);
  }, authController.googleCallback);

  // GET /api/v1/auth/me — requires valid JWT (applied at route level, not global)
  router.get('/me', auth, authController.me);

  // POST /api/v1/auth/logout — public (clears cookie regardless of JWT validity)
  router.post('/logout', authController.logout);

  module.exports = router;
  ```

  > **Why custom passport callback on `/google/callback`**: The default `passport.authenticate(strategy, { failureRedirect })` only supports browser redirects on failure. The custom callback `(err, user) => {}` pattern allows dual behavior: JSON for API clients, redirect for browsers. This satisfies AC6.

  > **`session: false`**: MUST be on every `passport.authenticate()` call. Omitting it causes Passport to try session management, which fails without `passport.session()` and `serializeUser`.

### Task 6 — API v1 router (auth boundary)

- [ ] 6.1 — Create `hemat-api/src/routes/index.js`:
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

  // ── Protected feature routers (uncomment as each story is implemented) ────────
  // Story 11.2: router.use('/wallets', require('../features/wallets/walletRouter'));
  // Story 12.2: router.use('/categories', require('../features/categories/categoryRouter'));
  // Story 13.2: router.use('/transactions', require('../features/transactions/transactionRouter'));
  // Story 14.1: router.use('/profile', require('../features/profile/profileRouter'));

  module.exports = router;
  ```

  > **This is the single JWT auth boundary for the entire API.** The pattern: public routes are registered BEFORE `router.use(auth)`. Any route registered AFTER is automatically protected. This is the PM6 architecture enforcement.

  > The `/health` route lives in `app.js` at the root level (outside `/api/v1`), so it never reaches this router and is inherently unprotected.

### Task 7 — Update `app.js` to initialize Passport and mount routes

- [ ] 7.1 — **MODIFY** `hemat-api/src/app.js`. Replace the existing content with:
  ```js
  'use strict';
  require('./config/passport'); // Initialize passport strategy (must be before routes)
  const express = require('express');
  const cors = require('cors');
  const cookieParser = require('cookie-parser');
  const passport = require('passport');
  const errorHandler = require('./shared/middleware/errorHandler');

  const app = express();

  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
  app.use(express.json());
  app.use(cookieParser());
  app.use(passport.initialize()); // Required: initializes passport (no sessions)

  // Health check — unauthenticated, outside /api/v1
  app.get('/health', (req, res) => {
    res.json({ success: true, data: { status: 'ok' } });
  });

  // API v1 — all routes; JWT guard is enforced inside routes/index.js
  app.use('/api/v1', require('./routes'));

  // Global error handler — must be last middleware
  app.use(errorHandler);

  module.exports = app;
  ```

  > **Changes from Story 10.1**:
  > 1. Added `require('./config/passport')` at the very top — must run before any route that uses `passport.authenticate()`
  > 2. Added `app.use(passport.initialize())`
  > 3. **Uncommented** `app.use('/api/v1', require('./routes'))` — the routes mount was deferred in Story 10.1

### Task 8 — Google Cloud Console setup (developer prerequisite)

- [ ] 8.1 — Create/configure a Google Cloud project with OAuth 2.0 credentials:
  1. Go to [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials
  2. Create an **OAuth 2.0 Client ID** (Web application type)
  3. Add Authorized redirect URI: `http://localhost:3001/api/v1/auth/google/callback`
  4. Copy Client ID and Client Secret into `.env`:
     ```
     GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
     GOOGLE_CLIENT_SECRET=your-client-secret
     ```
  5. Ensure `GOOGLE_CALLBACK_URL=http://localhost:3001/api/v1/auth/google/callback` is in `.env`

  > Without valid Google credentials, the strategy will fail to redirect. The `.env.example` has the correct variable names (set up in Story 10.1). Only local `.env` needs the real values.

### Task 9 — Verify acceptance criteria

- [ ] 9.1 — Restart server: `npm run dev`

- [ ] 9.2 — **AC1**: Open browser → `http://localhost:3001/api/v1/auth/google`. Should redirect to Google sign-in page.

- [ ] 9.3 — **AC2**: Complete Google sign-in. Should redirect to `http://localhost:3000` (FRONTEND_URL). Check DB: `SELECT * FROM users;` — new row should exist.

- [ ] 9.4 — **AC3**: After auth, run:
  ```bash
  curl -s --cookie-jar /tmp/cookies.txt -c /tmp/cookies.txt \
    http://localhost:3001/api/v1/auth/google/callback
  # Then use the saved cookie:
  curl -s --cookie /tmp/cookies.txt \
    http://localhost:3001/api/v1/auth/me
  ```
  Expected: `{"success":true,"data":{"id":1,"email":"...","displayName":"..."}}`

- [ ] 9.5 — **AC4**:
  ```bash
  curl -s -X POST --cookie /tmp/cookies.txt \
    http://localhost:3001/api/v1/auth/logout
  ```
  Expected: `{"success":true,"data":{"message":"Logged out"}}`

- [ ] 9.6 — **AC5 (JWT guard)**: Without a cookie, call any protected route placeholder. Confirm the route returns 401. Note: protected feature routes are commented out — test by temporarily adding a protected test route to `routes/index.js` that calls `next()` and returns `req.user`.

- [ ] 9.7 — **AC6 (failure)**: To simulate OAuth failure, temporarily change `GOOGLE_CLIENT_SECRET` to an invalid value. Attempt OAuth. Browser should redirect to `${FRONTEND_URL}?error=auth_failed`.

- [ ] 9.8 — **Regression**: `GET /health` still returns `{"success":true,"data":{"status":"ok"}}` (Story 10.1 regression).

### Task 10 — Update sprint status

- [ ] 10.1 — Update `_bmad-output/implementation-artifacts/sprint-status.yaml`: set `10-3-google-oauth-2-0-and-jwt: ready-for-dev`.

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

Do NOT expand the JWT payload to include `displayName`, `avatar`, etc. Keep the token small and authoritative at the DB level.

### Cookie settings by environment

```js
{
  httpOnly: true,       // JS cannot read the cookie (XSS protection)
  sameSite: 'lax',     // Sent on same-site + top-level navigations (Google redirect works)
  secure: NODE_ENV === 'production',  // HTTPS only in prod; false in dev for localhost
  maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days — matches JWT_EXPIRES_IN
}
```

`sameSite: 'lax'` (not `'strict'`) is required for the OAuth callback redirect to carry the cookie. With `'strict'`, the cookie would not be sent on the redirect from Google's domain back to the API.

### CORS must have `credentials: true`

The frontend sends cookies cross-origin (localhost:3000 → localhost:3001). The `cors` middleware must have `credentials: true` AND a specific `origin` (not `*`). This was set up in Story 10.1:
```js
app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
```
Do NOT change `origin` to `'*'` — browsers block credentials with wildcard origins.

### Passport `findOrCreate` pattern

`User.findOrCreate({ where: { googleId }, defaults: { ... } })` returns `[instance, created]`. The second element (`created`) is a boolean indicating if a new row was inserted. For this story, we don't use it — the user object is the same either way.

If Google returns no email (edge case with some account types), `profile.emails[0].value` will throw. Add a guard if needed:
```js
email: profile.emails?.[0]?.value || `${profile.id}@google-noemail`,
```

### The `/auth` routes are public — but `/auth/me` still needs JWT

The `routes/index.js` excludes `/auth` from the global JWT guard. However, `authRouter.js` applies the `auth` middleware **at the route level** for `/me`. This is intentional — `/auth/google` and `/auth/google/callback` must be completely public (they're the OAuth flow itself), while `/auth/me` requires authentication.

This is not a contradiction — it's a deliberate layered design.

### Google Cloud Console requirements for testing

For local development, the Google OAuth app must be in "Testing" mode with test users added. Only Google accounts in the test user list can complete the OAuth flow. Add your test accounts in Google Cloud Console → OAuth consent screen → Test users.

### Model registry reminder

`User` was registered in `models/index.js` in Story 10.2. `config/passport.js` uses `require('../models')` to access `User`. This path works from `src/config/` → `src/models/index.js`. Verify the relative path is correct.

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
    │       ├── User.js          (from Story 10.2 — do not touch)
    │       ├── authController.js ← NEW
    │       ├── authRouter.js    ← NEW
    │       └── authService.js   ← NEW
    ├── routes/
    │   └── index.js             ← NEW (API v1 router + JWT auth boundary)
    └── shared/
        └── middleware/
            ├── errorHandler.js  (from Story 10.1 — do not touch)
            └── auth.js          ← NEW (JWT verify middleware)
```

**Files modified in this story:**

```
hemat-api/
└── src/
    └── app.js                   ← MODIFIED (add passport.initialize(), uncomment routes)
```

**Files NOT touched (from Stories 10.1–10.2):**
- `src/config/database.js`
- `src/shared/errors/AppError.js`
- `src/models/index.js`
- `src/features/auth/User.js`
- `src/server.js`
- `.sequelizerc`
- `migrations/`

**State after this story — Epic 10 complete:**

```
hemat-api/
├── migrations/
│   └── YYYYMMDDHHMMSS-create-users.js
├── src/
│   ├── app.js                   ← passport init + routes mounted
│   ├── server.js
│   ├── config/
│   │   ├── database.js
│   │   └── passport.js          ← Google OAuth strategy
│   ├── features/
│   │   └── auth/
│   │       ├── User.js
│   │       ├── authController.js
│   │       ├── authRouter.js
│   │       └── authService.js
│   ├── models/
│   │   └── index.js
│   ├── routes/
│   │   └── index.js             ← JWT auth boundary
│   └── shared/
│       ├── errors/AppError.js
│       └── middleware/
│           ├── auth.js          ← JWT middleware
│           └── errorHandler.js
├── .env, .env.example, .gitignore, .sequelizerc, package.json
```

---

## References

- [Source: `_bmad-output/planning-artifacts/epics.md` — Epic 10, Story 10.3 (all 5 ACs)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "Auth Pattern" section (PM6 default-on JWT, Passport strategy, JWT HttpOnly cookie)]
- [Source: `_bmad-output/planning-artifacts/architecture.md` — "routes/index.js" pattern showing public vs protected route boundary]
- [Source: `_bmad-output/implementation-artifacts/10-1-project-scaffolding-and-database-setup.md` — Task 7 (`app.js` initial state with commented routes mount)]
- [Source: `_bmad-output/implementation-artifacts/10-2-user-model-and-database-migration.md` — User model location + models/index.js explicit imports]
- passport-google-oauth20 docs: https://www.passportjs.org/packages/passport-google-oauth20/
- jsonwebtoken docs: https://github.com/auth0/node-jsonwebtoken

---

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

### File List
