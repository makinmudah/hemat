---
title: 'Nginx Reverse Proxy & VPS Deployment'
slug: 'nginx-vps-deployment'
created: '2026-03-06'
status: 'completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: [nginx, certbot, systemd, node-22, express-v5, vite, mariadb]
files_to_modify: [
  'deploy/nginx/hemat.makinmudah.com.conf',
  'deploy/systemd/hemat-api.service',
  'deploy/env.production.template',
  'deploy/deploy.sh'
]
code_patterns: [
  'CORS origin from FRONTEND_URL env var',
  'JWT cookie secure flag from NODE_ENV=production',
  'Google OAuth callback URL from GOOGLE_CALLBACK_URL env var',
  'Frontend API base from VITE_API_BASE_URL (empty = same origin)',
  'Express listens on PORT env var (default 3001)',
  'Vite builds to hemat/dist/',
  'PWA service worker at dist/sw.js'
]
test_patterns: [manual-curl, manual-browser]
---

# Tech-Spec: Nginx Reverse Proxy & VPS Deployment

**Created:** 2026-03-06

## Overview

### Problem Statement

The hemat app (React SPA frontend + Express v5 API backend) has no production deployment infrastructure. It only runs in local dev mode. The project needs production-ready nginx configuration, systemd service management, and SSL termination to deploy on a single VPS at `https://hemat.makinmudah.com`.

### Solution

Create a complete VPS deployment setup:
1. Nginx site config that serves the Vite-built SPA (`dist/`) as static files with HTML5 history fallback, and reverse-proxies `/api/` requests to the Express backend on port 3000.
2. SSL via certbot/Let's Encrypt for `hemat.makinmudah.com`.
3. Systemd service file for running the Express API as a managed background process.
4. Production environment template and deployment instructions.

### Scope

**In Scope:**
- Nginx site config: serve SPA static files, proxy `/api/` to Express on port 3000
- SSL via certbot/Let's Encrypt for `hemat.makinmudah.com`
- Systemd service file for `hemat-api`
- Production `.env` template with updated Google OAuth callback URL
- Deployment script/instructions

**Out of Scope:**
- Docker/containerization
- CI/CD pipeline
- MariaDB installation/setup (assumed already on VPS)
- DNS configuration (assumed user manages this)
- CDN or image proxy

## Context for Development

### Codebase Patterns

**Backend (hemat-api):**
- Express v5 + Sequelize v6 + MariaDB
- Entry point: `hemat-api/src/server.js` — loads dotenv, connects DB, listens on `PORT` (env, default 3001, dev .env sets 3000)
- `app.js` sets CORS from `process.env.FRONTEND_URL` with `credentials: true`
- JWT cookie: `httpOnly: true, sameSite: 'lax', secure: NODE_ENV === 'production'`
- Google OAuth callback URL from `GOOGLE_CALLBACK_URL` env var
- After OAuth success, redirects to `process.env.FRONTEND_URL`
- Health check: `GET /health` returns `{ success: true, data: { status: 'ok' } }`
- All API routes under `/api/v1/`

**Frontend (hemat):**
- Vite + React + Ant Design + Redux Toolkit
- Build output: `hemat/dist/` (SPA with `index.html` entry)
- PWA: service worker `sw.js` + `workbox-*.js` in dist
- API calls use `VITE_API_BASE_URL || ''` prefix — empty string = same-origin relative paths
- 401 responses redirect to Google OAuth via `window.location.href`
- React Router v5 with HTML5 history (needs `try_files $uri /index.html`)

**Key deployment insight — same-origin simplification:**
When both SPA and API are behind nginx on the same domain, `VITE_API_BASE_URL` can be empty (already defaults to `''`). CORS is still needed because the cookie `sameSite: 'lax'` requires the `origin` header to match. Set `FRONTEND_URL=https://hemat.makinmudah.com`.

### Files to Reference

| File | Purpose | Action |
| ---- | ------- | ------ |
| `deploy/nginx/hemat.makinmudah.com.conf` | Nginx site config | **CREATE** |
| `deploy/systemd/hemat-api.service` | Systemd service unit | **CREATE** |
| `deploy/env.production.template` | Production env template | **CREATE** |
| `deploy/deploy.sh` | Deployment script | **CREATE** |
| `hemat-api/src/app.js` | CORS config — verify origin matches | Reference |
| `hemat-api/src/server.js` | Express entry point — PORT env | Reference |
| `hemat-api/src/features/auth/authController.js` | Cookie secure flag, OAuth redirect | Reference |
| `hemat-api/.env` | Current dev env vars | Reference |
| `hemat/vite.config.js` | Vite build + PWA config | Reference |

### Technical Decisions

1. **Same-origin deployment**: SPA and API both served from `hemat.makinmudah.com`. Nginx serves static files at `/` and proxies `/api/` and `/health` to Express. This avoids cross-origin issues.

2. **`VITE_API_BASE_URL` stays empty**: Frontend already defaults to `''` (same-origin relative paths). No frontend env file needed in production — just build and serve.

3. **Express on port 3000 (loopback only)**: Express binds to `127.0.0.1:3000`. Nginx proxies to it. No external access to Express directly.

4. **Certbot with nginx plugin**: `certbot --nginx` auto-configures SSL directives. Initial config is HTTP-only; certbot adds the HTTPS server block.

5. **Systemd service**: Runs as a dedicated user (or the deploy user). Uses `EnvironmentFile=` pointing to the production `.env`. Restarts on failure with backoff.

6. **PWA cache headers**: `sw.js` must not be cached (`Cache-Control: no-cache`). Other static assets use long-term caching (Vite adds content hashes to filenames).

7. **Deploy directory convention**: All deployment config lives in `deploy/` at the repo root. This keeps infra separate from app code.

## Implementation Plan

### Tasks

- [x] **Task 1: Create production environment template**
  - File: `deploy/env.production.template` (NEW)
  - Action: Create a template `.env` file with all production values. This is the reference for what env vars need to be set on the VPS.
  - Content:
    ```env
    PORT=3000
    NODE_ENV=production

    DB_HOST=localhost
    DB_PORT=3306
    DB_NAME=hemat_prod
    DB_USER=hemat
    DB_PASSWORD=CHANGE_ME

    JWT_SECRET=CHANGE_ME_GENERATE_RANDOM_64_CHARS
    JWT_EXPIRES_IN=7d

    GOOGLE_CLIENT_ID=PASTE_FROM_GOOGLE_CONSOLE
    GOOGLE_CLIENT_SECRET=PASTE_FROM_GOOGLE_CONSOLE
    GOOGLE_CALLBACK_URL=https://hemat.makinmudah.com/api/v1/auth/google/callback

    FRONTEND_URL=https://hemat.makinmudah.com
    ```
  - Notes: User must update Google Cloud Console to add `https://hemat.makinmudah.com/api/v1/auth/google/callback` as an authorized redirect URI.

- [x] **Task 2: Create nginx site configuration**
  - File: `deploy/nginx/hemat.makinmudah.com.conf` (NEW)
  - Action: Create nginx server block config. Start with HTTP-only (certbot will add HTTPS).
  - Config must handle:
    1. `server_name hemat.makinmudah.com;`
    2. `root` pointing to the SPA build directory (e.g., `/var/www/hemat/hemat/dist`)
    3. `location /` — serve static files with `try_files $uri $uri/ /index.html` for SPA routing
    4. `location /api/` — `proxy_pass http://127.0.0.1:3000;` with standard proxy headers (`X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`, `Host`)
    5. `location /health` — same proxy_pass to Express
    6. `location = /sw.js` — `add_header Cache-Control "no-cache";` to prevent stale service worker
    7. `location /assets/` — `expires 1y; add_header Cache-Control "public, immutable";` for Vite hashed assets
    8. Gzip: enable `gzip on;` with `gzip_types text/plain text/css application/json application/javascript text/xml;`
    9. Security headers: `X-Frame-Options DENY`, `X-Content-Type-Options nosniff`, `Referrer-Policy strict-origin-when-cross-origin`
  - Notes: After placing this file in `/etc/nginx/sites-available/` and symlinking to `sites-enabled/`, run `certbot --nginx -d hemat.makinmudah.com` to add SSL.

- [x] **Task 3: Create systemd service file**
  - File: `deploy/systemd/hemat-api.service` (NEW)
  - Action: Create a systemd unit file for the Express API.
  - Config must include:
    1. `[Unit]` — Description, `After=network.target mariadb.service`
    2. `[Service]` — `Type=simple`, `User=` (deploy user), `WorkingDirectory=/var/www/hemat/hemat-api`, `EnvironmentFile=/var/www/hemat/hemat-api/.env`, `ExecStart=/usr/bin/node src/server.js`, `Restart=on-failure`, `RestartSec=5`
    3. `[Install]` — `WantedBy=multi-user.target`
  - Notes: Install with `sudo cp deploy/systemd/hemat-api.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable hemat-api`

- [x] **Task 4: Create deployment script**
  - File: `deploy/deploy.sh` (NEW)
  - Action: Create a bash script that automates deployment steps on the VPS. The script should:
    1. Accept a `--setup` flag for first-time setup vs regular deploy
    2. **Regular deploy** (default):
       - `cd /var/www/hemat && git pull`
       - Build frontend: `cd hemat && npm ci && npx vite build`
       - Update API deps: `cd ../hemat-api && npm ci --omit=dev`
       - Run DB migrations: `npx sequelize db:migrate`
       - Restart API: `sudo systemctl restart hemat-api`
       - Verify: `curl -s http://127.0.0.1:3000/health`
    3. **First-time setup** (`--setup`):
       - Install prerequisites check: `nginx`, `certbot`, `node` (v22+)
       - Create deploy directory: `/var/www/hemat`
       - Clone repo
       - Copy env template, prompt to edit
       - Install nginx config (symlink)
       - Run certbot
       - Install systemd service
       - Run regular deploy steps
    4. Print status summary at the end
  - Notes: Script should be idempotent for regular deploys. Use `set -euo pipefail` for safety.

### Acceptance Criteria

- [ ] **AC 1:** Given nginx is configured and running, when a browser requests `https://hemat.makinmudah.com`, then the Vite-built SPA loads correctly with all static assets.

- [ ] **AC 2:** Given nginx is configured, when a browser navigates to a deep route like `https://hemat.makinmudah.com/wallets` and refreshes, then the SPA loads (not 404) due to `try_files` fallback to `index.html`.

- [ ] **AC 3:** Given nginx is proxying, when the SPA makes a fetch to `/api/v1/wallets`, then the request is proxied to Express on port 3000 and returns JSON data.

- [ ] **AC 4:** Given certbot has been run, when a browser requests `http://hemat.makinmudah.com`, then it is redirected to `https://hemat.makinmudah.com`.

- [ ] **AC 5:** Given the systemd service is installed, when `sudo systemctl status hemat-api` is run, then the service is `active (running)`.

- [ ] **AC 6:** Given the systemd service is running, when the Express process crashes, then systemd restarts it automatically within 5 seconds.

- [ ] **AC 7:** Given production env is configured, when a user clicks "Login with Google", then the OAuth flow completes and redirects back to `https://hemat.makinmudah.com` with a valid JWT cookie (secure, httpOnly).

- [ ] **AC 8:** Given the PWA service worker, when `sw.js` is requested, then it is served with `Cache-Control: no-cache` to ensure updates propagate.

- [ ] **AC 9:** Given the deploy script, when `bash deploy/deploy.sh` is run on the VPS, then the frontend is rebuilt, API deps updated, migrations run, and service restarted.

## Additional Context

### Dependencies

- **VPS prerequisites** (must be installed before deployment):
  - nginx (any recent version)
  - certbot + python3-certbot-nginx
  - Node.js v22+ (via NodeSource or nvm)
  - MariaDB server (already running with `hemat_prod` database created)
  - git
- **DNS**: `hemat.makinmudah.com` A record must point to the VPS IP before running certbot
- **Google Cloud Console**: Add `https://hemat.makinmudah.com/api/v1/auth/google/callback` to authorized redirect URIs and `https://hemat.makinmudah.com` to authorized JavaScript origins

### Testing Strategy

**After deployment (manual):**
1. `curl -s https://hemat.makinmudah.com/health` — should return `{"success":true,"data":{"status":"ok"}}`
2. `curl -sI https://hemat.makinmudah.com` — should return `200 OK` with `Content-Type: text/html`
3. `curl -sI https://hemat.makinmudah.com/sw.js` — should return `Cache-Control: no-cache`
4. `curl -sI https://hemat.makinmudah.com/assets/` — should return long cache headers
5. `curl -sI http://hemat.makinmudah.com` — should return `301` redirect to HTTPS
6. Open browser → navigate to `https://hemat.makinmudah.com` → SPA loads
7. Click "Login with Google" → OAuth flow completes → lands back on app with session
8. Navigate to `/wallets` → reload page → SPA loads (not 404)
9. `sudo systemctl status hemat-api` — shows `active (running)`
10. `sudo kill $(pgrep -f 'node src/server.js')` → wait 5s → `systemctl status hemat-api` shows active again (auto-restart)

### Notes

- **Google Cloud Console update required**: Before first deploy, add `https://hemat.makinmudah.com/api/v1/auth/google/callback` as an authorized redirect URI and `https://hemat.makinmudah.com` as an authorized origin. Without this, Google OAuth will reject the production callback.
- **Express binds to 0.0.0.0 by default**: Node's `app.listen(PORT)` binds to all interfaces. Since the VPS likely has a firewall (ufw), port 3000 should NOT be open externally — only nginx on ports 80/443. Alternatively, bind Express to `127.0.0.1` explicitly, but this requires a code change to `server.js` (`app.listen(PORT, '127.0.0.1')`). For this spec, we rely on firewall rules rather than code changes.
- **Certbot auto-renewal**: Certbot installs a systemd timer for auto-renewal. Verify with `sudo certbot renew --dry-run` after initial setup.
- **Deploy user**: The script assumes deployment as a user with sudo access and ownership of `/var/www/hemat`. Adjust paths if deploying under a different directory.
- **No `VITE_API_BASE_URL` needed**: The frontend already defaults to `''` (same-origin). Building with `npx vite build` on the VPS works without any `.env` file in the frontend directory.

## Review Notes
- Adversarial review completed
- Findings: 15 total, 8 fixed, 7 skipped
- Resolution approach: auto-fix
- F1 (High): Added `app.set('trust proxy', 1)` to app.js
- F3 (High): Repeated security headers in nginx location blocks with add_header
- F4 (High): Fixed clearCookie to pass matching httpOnly/sameSite/secure options
- F7 (Medium): Added Strict-Transport-Security header
- F8 (Medium): Install all deps, run migrations, then prune dev deps
- F10 (Medium): Added chmod 600 for .env file
- F12 (Low): Added retry loop (5 attempts) for health check
- F14 (Low): Changed git pull to --ff-only
- F15 (Low): Added client_max_body_size 5m
- Skipped: F2 (noise — certbot design), F5 (rate limiting — future), F6 (CSP — future), F9 (rollback — future), F11 (noise — CORS), F13 (WebSockets — not used)
