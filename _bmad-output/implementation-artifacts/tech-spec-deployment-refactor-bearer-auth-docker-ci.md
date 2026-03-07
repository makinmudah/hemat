---
title: 'Deployment Refactor — Bearer Auth, Path Cleanup & Docker CI'
slug: 'deployment-refactor-bearer-auth-docker-ci'
created: '2026-03-07'
status: 'completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['Express.js 5', 'JWT (jsonwebtoken)', 'Passport.js (Google OAuth)', 'React 18', 'Vite', 'Redux Toolkit', 'Docker', 'GitHub Actions']
files_to_modify:
  - hemat-api/src/app.js
  - hemat-api/src/shared/middleware/auth.js
  - hemat-api/src/features/auth/authController.js
  - hemat-api/src/features/auth/authRouter.js
  - hemat-api/Dockerfile
  - hemat-api/.dockerignore
  - hemat-api/.env.example
  - .github/workflows/docker-build.yml
  - hemat/src/shared/services/apiClient.js
  - hemat/src/shared/services/walletApi.js
  - hemat/src/shared/services/categoryApi.js
  - hemat/src/shared/services/transactionApi.js
  - hemat/src/shared/services/receiptApi.js
  - hemat/src/shared/services/profileApi.js
  - hemat/src/features/auth/components/Login.jsx
  - hemat/src/features/profile/components/Profile.jsx
  - hemat/src/App.jsx
  - hemat/.env.example
code_patterns:
  - "'use strict' at top of every backend file"
  - "API response shape: { success: true, data: {} } / { success: false, error: '', code: '' }"
  - "AppError(message, statusCode, code) for structured errors"
  - "Frontend apiClient.js is single entry point for all authenticated API calls"
  - "Frontend service files: const BASE = `${VITE_API_BASE_URL || ''}/<resource>`"
test_patterns:
  - "No test files exist in codebase — no test changes required"
---

# Tech-Spec: Deployment Refactor — Bearer Auth, Path Cleanup & Docker CI

**Created:** 2026-03-07

## Overview

### Problem Statement

The app uses HTTP-only cookies for JWT delivery, which breaks across subdomains (`hemat.makinmudah.com` frontend, `api.makinmudah.com` API) due to `SameSite=lax` restrictions. API routes are mounted at `/api/v1` but in production nginx will strip the `/hemat` prefix before proxying to the container — so the app itself should mount routes at `/`. There is no Dockerfile or CI/CD pipeline for the backend.

### Solution

1. Switch JWT auth from HTTP-only cookies to Bearer tokens (stored in `localStorage`). After Google OAuth callback, backend redirects to `FRONTEND_URL?token=<jwt>`. Frontend extracts token from URL, stores it, removes it from URL history.
2. Remove `/api/v1` route prefix from Express — routes mount at `/`. Nginx handles path stripping in production.
3. Update all 10 frontend URL occurrences across 8 files that append `/api/v1` to the base URL.
4. Add `Dockerfile` using `node:24-alpine` for the `hemat-api` service.
5. Add `.github/workflows/docker-build.yml` to build and push `dhanifudin/hemat-api` to DockerHub on every push to `main`.

### Scope

**In Scope:**
- Backend: cookie → Bearer token auth (middleware, authController)
- Backend: remove `/api/v1` route prefix from `app.js`
- Backend: remove `credentials: true` from CORS; origin stays `FRONTEND_URL` env var
- Backend: remove `cookieParser` middleware; retain `app.set('trust proxy', 1)`
- Backend: simplify `POST /auth/logout` to return `{ success: true }` immediately
- Backend: update `hemat-api/.env.example` with production URL placeholders
- Frontend: `apiClient.js` — inject `Authorization: Bearer <token>` from localStorage; remove `credentials: 'include'`
- Frontend: `App.jsx` AuthGate — extract `?token=` on OAuth redirect, `replaceState` → store → dispatch
- Frontend: 10 URL occurrences across 8 files — remove `/api/v1` path segment
- Frontend: `Profile.jsx` logout — client-side only (remove token, dispatch)
- `hemat-api/Dockerfile` — new file
- `hemat-api/.dockerignore` — new file
- `.github/workflows/docker-build.yml` — new file

**Out of Scope:**
- nginx/VPS configuration
- docker-compose deployment files
- Database migrations in CI
- Frontend deployment pipeline
- Session management / refresh tokens

## Context for Development

### Codebase Patterns

- Backend uses `'use strict'` at top of every file
- API responses follow `{ success: true, data: {...} }` / `{ success: false, error: '...', code: '...' }` shape
- `AppError(message, statusCode, code)` for structured errors; thrown errors propagate to `errorHandler` middleware
- `auth.js` middleware reads `req.cookies.token` — change to `req.headers.authorization` Bearer extraction
- `authController.js` `googleCallback` does `res.cookie(...)` + `res.redirect(FRONTEND_URL)` — change to `res.redirect(`${FRONTEND_URL}?token=${token}`)`
- Frontend `apiClient.js` is the single entry point for all authenticated API calls — only place to add Authorization header
- Frontend service files all use: `` const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/<resource>` `` — remove `/api/v1`
- `App.jsx` AuthGate calls `/api/v1/auth/me` with `credentials: 'include'` — switch to Bearer
- `app.set('trust proxy', 1)` must be retained (needed behind nginx for real client IP)
- No test files exist in the project — no test changes required

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `hemat-api/src/app.js` | Express setup — route mount, CORS, middleware list |
| `hemat-api/src/shared/middleware/auth.js` | JWT verification — reads `req.cookies.token` today |
| `hemat-api/src/features/auth/authController.js` | `googleCallback` (sets cookie + redirects), `logout` (clears cookie), `me` |
| `hemat-api/src/features/auth/authRouter.js` | Auth routes — update stale `/api/v1` comments only |
| `hemat-api/src/routes/index.js` | Route aggregator — applies `auth` middleware globally — no changes needed |
| `hemat-api/.env.example` | Env template — update `GOOGLE_CALLBACK_URL`, `FRONTEND_URL`, add `LOG_LEVEL` |
| `hemat/src/shared/services/apiClient.js` | Central fetch wrapper — add Bearer header, remove `credentials: 'include'` |
| `hemat/src/App.jsx` (line 426-444) | AuthGate — add token extraction from URL + Bearer on fetch |
| `hemat/src/features/profile/components/Profile.jsx` (lines 31-36, 125) | Logout + Google re-auth URL |
| `hemat/src/features/auth/components/Login.jsx` (line 7) | Google OAuth redirect link |
| `hemat/src/shared/services/walletApi.js` (line 3) | Remove `/api/v1` |
| `hemat/src/shared/services/categoryApi.js` (line 3) | Remove `/api/v1` |
| `hemat/src/shared/services/transactionApi.js` (lines 3-4) | Remove `/api/v1` (2 occurrences) |
| `hemat/src/shared/services/receiptApi.js` (line 4) | Remove `/api/v1` |
| `hemat/src/shared/services/profileApi.js` (line 3) | Remove `/api/v1` |

### Technical Decisions

1. **Token storage**: `localStorage` — persists across tabs and browser restarts; consistent with `JWT_EXPIRES_IN=7d`.
2. **OAuth redirect sequence**: Backend appends `?token=<jwt>` to `FRONTEND_URL`. Frontend AuthGate on mount: (a) detect `?token=` param, (b) call `window.history.replaceState({}, '', window.location.pathname)` to strip from URL **before** storing — minimises the window where the token is visible in browser history, (c) `localStorage.setItem('token', urlToken)`, (d) call `GET /auth/me` with Bearer to confirm and get user data, (e) dispatch `setAuthenticated`. **Known trade-off**: The raw JWT briefly appears in nginx/server access logs during the OAuth redirect response. This is acceptable for a self-hosted personal finance app with no CDN or third-party analytics injected into the landing page. If analytics scripts are ever added, they must be deferred so they do not read `window.location.search` before `replaceState` runs.
3. **Persistent auth on reload**: If no `?token=` param, read `localStorage.getItem('token')`. If present, call `GET /auth/me` with `Authorization: Bearer <token>`. On **401** only: clear localStorage token and dispatch `setUnauthenticated`. On **5xx or network error**: dispatch `setUnauthenticated` but **do not remove the token** — the server may be temporarily unavailable and the user should be able to retry after refresh.
4. **Logout**: Client-side only — `localStorage.removeItem('token')`, dispatch `setUnauthenticated()`. No server call. Backend `POST /auth/logout` kept for API surface but simplified to `res.json({ success: true, data: { message: 'Logged out' } })`.
5. **CORS**: Remove `credentials: true`. Keep `origin: process.env.FRONTEND_URL`.
6. **`cookieParser` removal**: Remove `const cookieParser = require('cookie-parser')` and `app.use(cookieParser())`. Keep `app.set('trust proxy', 1)`.
7. **Route prefix**: `app.use('/api/v1', require('./routes'))` → `app.use('/', require('./routes'))`. Health check stays at `/health`.
8. **Docker**: `node:24-alpine`, single-stage, `RUN npm ci --omit=dev`, `RUN mkdir -p logs && chown -R node:node logs` (required — Winston writes to `logs/error.log` and `logs/app.log` at startup; directory must be owned by `node` user), `USER node` (run as non-root for security), `ENV NODE_ENV=production`, `EXPOSE 3000`, `CMD ["node", "src/server.js"]`.
9. **GitHub Actions**: Login to DockerHub first, then build+push. Includes `docker/setup-qemu-action@v3` and `docker/setup-buildx-action@v3` for multi-platform support. Builds `linux/amd64,linux/arm64` to support both x86 and ARM VPS deployments. Tags: `dhanifudin/hemat-api:latest` and `dhanifudin/hemat-api:${{ github.sha }}`. Trigger: `push` to `main`.
10. **Nginx path stripping**: In production, nginx is configured to proxy `https://api.makinmudah.com/hemat/...` requests to the container, stripping the `/hemat` prefix so the container receives the request at `/...`. For example, `https://api.makinmudah.com/hemat/wallets` → container receives `GET /wallets`. Express mounts all routes at `/` to match this. The `GOOGLE_CALLBACK_URL` registered with Google Cloud Console must include the full public path (`https://api.makinmudah.com/hemat/auth/google/callback`) because Google redirects the browser there — nginx then strips `/hemat` before the container sees `/auth/google/callback`.

## Implementation Plan

### Tasks

- [x] Task 1: Remove `cookieParser`, strip CORS `credentials`, update route prefix
  - File: `hemat-api/src/app.js`
  - Action: Remove `const cookieParser = require('cookie-parser')` and `app.use(cookieParser())`. Change `cors({ origin: process.env.FRONTEND_URL, credentials: true })` → `cors({ origin: process.env.FRONTEND_URL })`. Change `app.use('/api/v1', require('./routes'))` → `app.use('/', require('./routes'))`.
  - Notes: Keep `app.set('trust proxy', 1)` unchanged — still needed behind nginx.

- [x] Task 2: Switch auth middleware from cookie to Bearer token
  - File: `hemat-api/src/shared/middleware/auth.js`
  - Action: Replace `req.cookies?.token` with Bearer extraction: `const authHeader = req.headers.authorization; const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;`
  - Notes: Full replacement:
    ```js
    'use strict';
    const jwt = require('jsonwebtoken');
    const AppError = require('../errors/AppError');

    module.exports = function auth(req, res, next) {
      const authHeader = req.headers.authorization;
      const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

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

- [x] Task 3: Remove cookie logic from authController, redirect with token, simplify logout
  - File: `hemat-api/src/features/auth/authController.js`
  - Action: Remove `COOKIE_NAME`, `COOKIE_OPTIONS`, `parseExpiresInMs`. Rewrite `googleCallback` to `res.redirect(\`${process.env.FRONTEND_URL}?token=${token}\`)`. Rewrite `logout` to return `res.json({ success: true, data: { message: 'Logged out' } })` immediately.
  - Notes: Full replacement:
    ```js
    'use strict';
    const jwt = require('jsonwebtoken');
    const authService = require('./authService');

    exports.googleCallback = (req, res) => {
      const token = jwt.sign(
        { id: req.user.id, email: req.user.email },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );
      res.redirect(`${process.env.FRONTEND_URL}?token=${token}`);
    };

    exports.me = async (req, res, next) => {
      try {
        const user = await authService.getMe(req.user.id);
        res.json({
          success: true,
          data: { id: user.id, email: user.email, displayName: user.displayName },
        });
      } catch (err) {
        next(err);
      }
    };

    exports.logout = (req, res) => {
      res.json({ success: true, data: { message: 'Logged out' } });
    };
    ```

- [x] Task 3b: Update stale route comments in `authRouter.js`
  - File: `hemat-api/src/features/auth/authRouter.js`
  - Action: Change comment on the `GET /me` route from `// GET /api/v1/auth/me` → `// GET /auth/me`. Change comment on the `POST /logout` route from `// POST /api/v1/auth/logout` → `// POST /auth/logout`. No logic changes.

- [x] Task 4: Update `hemat-api/.env.example` with corrected URLs and missing vars
  - File: `hemat-api/.env.example`
  - Action: Change `GOOGLE_CALLBACK_URL` to `http://localhost:3001/auth/google/callback` (remove `/api/v1`). Add `LOG_LEVEL=debug` entry. Add production comment block. Do NOT add `GROQ_*` vars — those are outside this spec's scope.
    ```
    LOG_LEVEL=debug

    # Production values:
    # GOOGLE_CALLBACK_URL=https://api.makinmudah.com/hemat/auth/google/callback
    # FRONTEND_URL=https://hemat.makinmudah.com
    ```

- [x] Task 5: Create `Dockerfile` for hemat-api
  - File: `hemat-api/Dockerfile` (new)
  - Action: Create with content:
    ```dockerfile
    FROM node:24-alpine
    WORKDIR /app
    COPY package*.json ./
    RUN npm ci --omit=dev
    COPY . .
    RUN mkdir -p logs && chown -R node:node logs
    USER node
    ENV NODE_ENV=production
    EXPOSE 3000
    CMD ["node", "src/server.js"]
    ```
  - Notes: `RUN mkdir -p logs && chown -R node:node logs` is required — Winston writes to `logs/error.log` and `logs/app.log` at startup and crashes if the directory is missing or not writable by the `node` user. `USER node` runs the process as non-root (security requirement).

- [x] Task 6: Create `.dockerignore` for hemat-api
  - File: `hemat-api/.dockerignore` (new)
  - Action: Create with content:
    ```
    node_modules
    .env
    logs
    *.log
    .git
    .gitignore
    ```

- [x] Task 7: Create GitHub Actions CI workflow
  - File: `.github/workflows/docker-build.yml` (new, at repo root)
  - Action: Create with content:
    ```yaml
    name: Build and Push Docker Image

    on:
      push:
        branches:
          - main

    jobs:
      build:
        runs-on: ubuntu-latest

        steps:
          - name: Checkout repository
            uses: actions/checkout@v4

          - name: Set up QEMU
            uses: docker/setup-qemu-action@v3

          - name: Set up Docker Buildx
            uses: docker/setup-buildx-action@v3

          - name: Log in to DockerHub
            uses: docker/login-action@v3
            with:
              username: ${{ secrets.DOCKERHUB_USERNAME }}
              password: ${{ secrets.DOCKERHUB_TOKEN }}

          - name: Build and push Docker image
            uses: docker/build-push-action@v6
            with:
              context: ./hemat-api
              push: true
              platforms: linux/amd64,linux/arm64
              tags: |
                dhanifudin/hemat-api:latest
                dhanifudin/hemat-api:${{ github.sha }}
    ```

- [x] Task 8: Update `apiClient.js` — inject Bearer token, remove `credentials`
  - File: `hemat/src/shared/services/apiClient.js`
  - Action: Remove `credentials: 'include'` from fetch options. Read `localStorage.getItem('token')` and add `Authorization: Bearer <token>` header to all requests (both FormData and JSON). On 401, also call `localStorage.removeItem('token')` before dispatching `setUnauthenticated`.
  - Notes: Full replacement:
    ```js
    import { store } from '../../store';
    import { setUnauthenticated } from '../../store/slices/authSlice';

    export class AuthError extends Error {
      constructor() {
        super('Unauthenticated');
        this.name = 'AuthError';
      }
    }

    export async function apiRequest(url, options = {}) {
      const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
      const token = localStorage.getItem('token');

      const headers = isFormData
        ? { ...options.headers }
        : { 'Content-Type': 'application/json', ...options.headers };

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, { ...options, headers });

      if (response.status === 401) {
        localStorage.removeItem('token');
        store.dispatch(setUnauthenticated());
        throw new AuthError();
      }

      let json;
      try {
        json = await response.json();
      } catch {
        throw new Error('Server returned a non-JSON response. Please try again.');
      }
      if (!json.success) {
        const err = new Error(json.error || 'API error');
        err.code = json.code;
        throw err;
      }
      return json.data;
    }
    ```

- [x] Task 9: Remove `/api/v1` from all frontend service BASE URLs
  - Files: 8 occurrences across 7 files (exact replacements):

  | File | Old | New |
  |------|-----|-----|
  | `hemat/src/shared/services/walletApi.js:3` | `}/api/v1/wallets` | `}/wallets` |
  | `hemat/src/shared/services/categoryApi.js:3` | `}/api/v1/categories` | `}/categories` |
  | `hemat/src/shared/services/receiptApi.js:4` | `}/api/v1/receipts` | `}/receipts` |
  | `hemat/src/shared/services/transactionApi.js:3` | `}/api/v1/transactions` | `}/transactions` |
  | `hemat/src/shared/services/transactionApi.js:4` | `}/api/v1/receipts` | `}/receipts` |
  | `hemat/src/shared/services/profileApi.js:3` | `}/api/v1/profile` | `}/profile` |
  | `hemat/src/features/auth/components/Login.jsx:7` | `}/api/v1/auth/google` | `}/auth/google` |
  | `hemat/src/features/profile/components/Profile.jsx:125` | `}/api/v1/auth/google` | `}/auth/google` |

- [x] Task 10: Update `App.jsx` AuthGate — token extraction from URL + Bearer on fetch
  - File: `hemat/src/App.jsx`
  - Action: Replace `checkAuth` function inside `AuthGate` `useEffect` (lines ~427-444). New logic: (1) read `?token=` from URL params, (2) if present: `window.history.replaceState({}, document.title, window.location.pathname)` then `localStorage.setItem('token', urlToken)`, (3) if no token at all dispatch `setUnauthenticated` and return, (4) fetch `/auth/me` (remove `/api/v1`) with `{ headers: { Authorization: \`Bearer ${token}\` } }` (remove `credentials: 'include'`), (5) on 401: `localStorage.removeItem('token')` + dispatch `setUnauthenticated`.
  - Notes: Replace the entire `checkAuth` function:
    ```js
    async function checkAuth() {
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken) {
        window.history.replaceState({}, document.title, window.location.pathname);
        localStorage.setItem('token', urlToken);
      }

      const token = urlToken || localStorage.getItem('token');
      if (!token) {
        dispatch(setUnauthenticated());
        return;
      }

      try {
        const response = await fetch(
          `${import.meta.env.VITE_API_BASE_URL || ''}/auth/me`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (response.ok) {
          const json = await response.json();
          dispatch(setAuthenticated(json.data));
        } else if (response.status === 401) {
          // Token is invalid or expired — clear it so the user must re-authenticate
          localStorage.removeItem('token');
          dispatch(setUnauthenticated());
        } else {
          // 5xx or other server error — do NOT remove token; server may be temporarily down
          dispatch(setUnauthenticated());
        }
      } catch {
        // Network error — do NOT remove token
        dispatch(setUnauthenticated());
      }
    }
    ```

- [x] Task 11: Update `Profile.jsx` — client-side logout (remove async fetch)
  - File: `hemat/src/features/profile/components/Profile.jsx`
  - Action: Replace `handleLogout` (lines 31-37) with synchronous version: `const handleLogout = () => { localStorage.removeItem('token'); dispatch(setUnauthenticated()); };`. Remove `async` keyword. No server fetch call.
  - Notes: **IMPORTANT** — Task 9 must be completed before or alongside this task. Task 9 handles the `/api/v1/auth/google` → `/auth/google` update at line 125 of this same file. If Task 11 is done in isolation, line 125 will still reference the old `/api/v1` path.

- [x] Task 12: Update `hemat/.env.example` to document prod URL
  - File: `hemat/.env.example`
  - Action: Update to:
    ```
    # Development
    VITE_API_BASE_URL=http://localhost:3000
    # Production: VITE_API_BASE_URL=https://api.makinmudah.com/hemat
    ```

---

### Acceptance Criteria

- [x] AC1: Given a user completes Google OAuth flow, when backend `googleCallback` executes, then browser is redirected to `${FRONTEND_URL}?token=<valid-jwt>` with no `Set-Cookie` header in the response.

- [x] AC2: Given the frontend app loads with `?token=<jwt>` in the URL, when AuthGate `useEffect` runs, then `window.history.replaceState` is called (token removed from URL bar), token is stored in `localStorage`, `GET /auth/me` is called with `Authorization: Bearer <token>`, and `setAuthenticated` is dispatched on 200.

- [x] AC3: Given `localStorage` contains a valid JWT and no `?token=` in URL, when user reloads the app, then AuthGate calls `GET /auth/me` with `Authorization: Bearer <token>` and dispatches `setAuthenticated` on success.

- [x] AC4a: Given `localStorage` contains an expired or invalid JWT, when AuthGate calls `GET /auth/me` and API returns 401, then `localStorage.removeItem('token')` is called, `setUnauthenticated` is dispatched, and user sees the login screen.

- [x] AC4b: Given the backend returns a 5xx or a network error occurs during `GET /auth/me`, when AuthGate handles the response, then `setUnauthenticated` is dispatched (user sees login screen) but the token is **not** removed from `localStorage` — a page reload will retry authentication.

- [x] AC5: Given a valid token exists in `localStorage`, when any `apiRequest()` call is made (wallet, category, transaction, profile, receipt), then request includes `Authorization: Bearer <token>` header with no `credentials: 'include'` option sent.

- [x] AC6: Given user is authenticated, when user clicks logout, then `localStorage.removeItem('token')` is called, `setUnauthenticated` is dispatched, and user sees login screen — no server request is made.

- [x] AC7: Given any request to `POST /auth/logout`, when handler executes, then response is `{ success: true, data: { message: 'Logged out' } }` with status 200 and no cookie headers.

- [x] AC8: Given Express app is running, when `GET /wallets` is called with a valid Bearer token, then response is 200 with wallet data (route is accessible without `/api/v1` prefix).

- [x] AC9: Given Express app is running, when `GET /wallets` is called with no `Authorization` header, then response is 401 `{ success: false, error: 'Unauthenticated' }`.

- [x] AC10: Given `hemat-api/Dockerfile` and `.dockerignore` exist, when `docker build -t dhanifudin/hemat-api .` runs from `hemat-api/`, then image builds without error and `GET /health` returns `{ success: true, data: { status: 'ok' } }` after `docker run`.

- [x] AC11: Given the Docker image was built, when inspecting image layer contents, then `.env` and `node_modules/` from the host are not present in the image.

- [x] AC12: Given a commit is pushed to `main`, when GitHub Actions workflow completes, then `dhanifudin/hemat-api:latest` and `dhanifudin/hemat-api:<full-sha>` are visible on DockerHub.

## Additional Context

### Dependencies

- No new npm packages required (jsonwebtoken already installed, no cookie-parser needed)
- Docker available on `ubuntu-latest` GitHub Actions runner
- DockerHub secrets `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` already set in repo settings
- GitHub Actions actions used: `actions/checkout@v4`, `docker/setup-qemu-action@v3`, `docker/setup-buildx-action@v3`, `docker/login-action@v3`, `docker/build-push-action@v6`

### Testing Strategy

No automated tests exist in this project. Manual verification steps:

1. **OAuth flow**: After Task 1–3, restart the API server (required — route mount changes only take effect on restart). Complete Google OAuth login. In browser DevTools → Network tab, find the `302` response from `/auth/google/callback` and confirm its `Location` header contains `?token=<jwt>`. Then confirm the app's address bar shows only the base URL with no query string immediately after load.
2. **Token persistence**: Reload the app. Confirm you are still authenticated (token in `localStorage` used for `GET /auth/me`).
3. **Unauthenticated rejection**: Call `GET /wallets` with no `Authorization` header → confirm 401 `{ success: false, error: 'Unauthenticated' }`.
4. **Authenticated request**: Call `GET /wallets` with `Authorization: Bearer <token>` → confirm 200 with wallet data.
5. **Docker startup**: Build image locally (`docker build -t dhanifudin/hemat-api .` from `hemat-api/`). Run with `docker run -p 3000:3000 --env-file .env dhanifudin/hemat-api`. Immediately run `docker logs <container-id>` to confirm Winston starts without errors (no `ENOENT` on logs directory). Then call `GET /health` → confirm `{ success: true, data: { status: 'ok' } }`.
6. **CI push**: Push to `main` → confirm GitHub Actions workflow passes and both `dhanifudin/hemat-api:latest` and `dhanifudin/hemat-api:<sha>` appear on DockerHub.

## Review Notes

- Adversarial review completed
- Findings: 13 total, 7 fixed (F3, F7, F8, F9, F10, F11, F12), 4 pre-accepted trade-offs (F1, F4, F5), 2 noise (F2, F6)
- Resolution approach: auto-fix

### Notes

- **Restart required**: After Task 1, the API server must be restarted for the route mount change (`/api/v1` → `/`) to take effect. A running server will not pick up the change automatically.
- **Migration from cookie auth**: Users with an existing browser cookie from the previous version will arrive with no `localStorage` token. AuthGate calls `/auth/me` with no Bearer token, receives 401, and shows the login screen. This is the correct behavior — users re-authenticate once and receive a Bearer token. No data loss.
- Google OAuth callback URL in **Google Cloud Console** must be updated for production: `https://api.makinmudah.com/hemat/auth/google/callback`
- Backend `.env` production values: `FRONTEND_URL=https://hemat.makinmudah.com`, `GOOGLE_CALLBACK_URL=https://api.makinmudah.com/hemat/auth/google/callback`
- The GitHub Actions workflow file must be at repo root `.github/workflows/docker-build.yml` (not inside `hemat-api/`)
- `cookie-parser` package remains in `package.json` dependencies (harmless) — removing it from npm is optional cleanup outside this spec's scope
