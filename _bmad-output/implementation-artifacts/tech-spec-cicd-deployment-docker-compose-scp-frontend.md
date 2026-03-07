---
title: 'CI/CD Deployment Integration — Docker Compose API + SCP Frontend'
slug: 'cicd-deployment-docker-compose-scp-frontend'
created: '2026-03-07'
status: 'completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['Docker Compose v2', 'GitHub Actions', 'Vite 7', 'nginx', 'appleboy/scp-action', 'appleboy/ssh-action', 'Node.js 24 Alpine']
files_to_modify:
  - '.github/workflows/docker-build.yml'
  - 'deploy/nginx/hemat.makinmudah.com.conf'
  - 'deploy/env.production.template'
files_to_create:
  - 'deploy/docker-compose.yml'
  - '.github/workflows/deploy-frontend.yml'
files_to_delete:
  - 'deploy/deploy.sh'
code_patterns:
  - 'GitHub Actions jobs with needs: [build] for sequential dependency'
  - 'appleboy/scp-action@v0.1.7 for SCP file transfer'
  - 'appleboy/ssh-action@v1.0.3 for remote SSH commands'
  - 'docker-compose.yml: network_mode: host + env_file: .env + restart: always'
  - 'Versioned frontend deploys: SCP to <sha>/ then ln -sfn <sha> live'
test_patterns: ['manual-curl', 'manual-browser']
---

# Tech-Spec: CI/CD Deployment Integration — Docker Compose API + SCP Frontend

**Created:** 2026-03-07

## Overview

### Problem Statement

The hemat app has a manually-operated VPS deployment (`deploy/deploy.sh`) that requires SSHing into the server, git pulling, npm building, and systemd managing the API process. The hemat-api Dockerfile and Docker Hub push workflow already exist, but the VPS never actually pulls the new image — deployment is still manual. The frontend is also built and deployed manually. There is no automated CI/CD pipeline for either service.

### Solution

1. Add `deploy/docker-compose.yml` to run `hemat-api` as a Docker container on the VPS, pulling `dhanifudin/hemat-api:latest` from Docker Hub, `network_mode: host` so the container reaches MariaDB on `127.0.0.1`, with `restart: always`.
2. Extend `.github/workflows/docker-build.yml` with a `deploy-api` job (`needs: build`) that SSHes into the VPS and runs `docker compose pull && docker compose up -d` — fully automated on every push to main.
3. Add `.github/workflows/deploy-frontend.yml` that builds the Vite SPA with `VITE_API_BASE_URL` injected, SCPs `dist/` to a versioned directory (`/var/www/hemat.makinmudah.com/<sha>/`), then SSHes to atomically swap the `live` symlink.
4. Update `deploy/nginx/hemat.makinmudah.com.conf` root to `/var/www/hemat.makinmudah.com/live` and remove the stale `/api/` and `/health` proxy blocks.
5. Update `deploy/env.production.template` with correct `GOOGLE_CALLBACK_URL` and Docker notes.
6. Delete `deploy/deploy.sh` (fully replaced by CI/CD).

### Scope

**In Scope:**
- `deploy/docker-compose.yml` — single `hemat-api` service, `network_mode: host`, `env_file: .env`, `restart: always`, no `ports:` (host network binds directly)
- `.github/workflows/docker-build.yml` — add `deploy-api` job after existing `build` job
- `.github/workflows/deploy-frontend.yml` — new workflow: build Vite → SCP versioned dir → SSH symlink swap
- `deploy/nginx/hemat.makinmudah.com.conf` — update `root` to `/var/www/hemat.makinmudah.com/live`, remove `/api/` and `/health` location blocks
- `deploy/env.production.template` — fix `GOOGLE_CALLBACK_URL`, add Docker-specific notes
- Delete `deploy/deploy.sh`

**Out of Scope:**
- nginx config for `api.makinmudah.com` (lives on VPS only, not in repo)
- MariaDB containerisation
- SSL / certbot management
- Automated rollback (symlink approach enables manual rollback: `ln -sfn <older-sha> live`)
- Cleanup of old versioned frontend directories (manual or future work)

## Context for Development

### Codebase Patterns

- **`server.js:7`**: `const PORT = process.env.PORT || 3001` — Dockerfile sets `ENV PORT=3000` so container uses 3000. VPS nginx proxies `127.0.0.1:3000`.
- **`src/config/config.js`**: DB config reads `DB_HOST` from env — `network_mode: host` + `DB_HOST=127.0.0.1` in `.env` on VPS is the correct pattern.
- **`app.js:9`**: `app.set('trust proxy', 1)` — already correct for nginx → container passthrough.
- **`hemat/package.json`**: `"build": "vite build"` — outputs to `hemat/dist/` (default Vite outDir, not customised in `vite.config.js`).
- **`VITE_API_BASE_URL`**: Public URL, safe to hardcode in workflow env: `https://api.makinmudah.com/hemat`. No secrets needed for this variable.
- **Existing GH Actions secrets**: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` already configured. New secrets needed: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`.
- **docker-compose on VPS**: Operator places compose file at `/var/www/api.makinmudah.com/hemat/docker-compose.yml` and creates `/var/www/api.makinmudah.com/hemat/.env`. The `deploy-api` job SCPs the compose file from the repo then SSHes to `cd /var/www/api.makinmudah.com/hemat && docker compose pull && docker compose up -d`.
- **No tests** exist in the codebase — no test step needed.

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `.github/workflows/docker-build.yml` | Existing build+push workflow — add `deploy-api` job here |
| `hemat-api/Dockerfile` | `FROM node:24-alpine`, `ENV PORT=3000`, `EXPOSE 3000`, `CMD ["node", "src/server.js"]` |
| `hemat-api/src/server.js` | Port: `process.env.PORT \|\| 3001` — overridden by Dockerfile ENV |
| `hemat-api/src/config/config.js` | DB uses `process.env.DB_HOST` — set to `127.0.0.1` in VPS `.env` |
| `deploy/nginx/hemat.makinmudah.com.conf` | Existing nginx — root and proxy blocks need updating |
| `deploy/env.production.template` | Env template — GOOGLE_CALLBACK_URL stale, needs Docker notes |
| `hemat/vite.config.js` | No custom outDir — Vite output is `hemat/dist/` |

### Technical Decisions

- **`network_mode: host`**: Lets the API container reach MariaDB at `127.0.0.1` with no extra Docker networking config. No `ports:` mapping needed — port 3000 binds directly on the host network. nginx proxies `127.0.0.1:3000`.
- **Versioned frontend directories**: SCP uploads `dist/` contents to `/var/www/hemat.makinmudah.com/${{ github.sha }}/`. SSH then runs `ln -sfn /var/www/hemat.makinmudah.com/${{ github.sha }} /var/www/hemat.makinmudah.com/live`. nginx follows the symlink transparently.
- **`deploy-api` in same workflow file**: Added as a second job in `docker-build.yml` with `needs: build` to guarantee image is pushed before VPS pull. Avoids separate `workflow_run` trigger complexity.
- **`appleboy/scp-action@v0.1.7`** + **`appleboy/ssh-action@v1.0.3`**: Industry-standard GitHub Actions for SCP and SSH. Accepts `key:` (private key PEM), `host:`, `username:`.
- **nginx `root` symlink**: nginx follows symlinks by default — no special config needed. `root /var/www/hemat.makinmudah.com/live;` resolves through the symlink to the versioned dir.
- **Remove stale nginx proxy blocks**: The `/api/` and `/health` location blocks in `hemat.makinmudah.com.conf` were for the old same-server setup. The API is now at `api.makinmudah.com`, fronted by its own nginx vhost. These blocks must be removed.

## Implementation Plan

### Tasks

**Task 1 — Create `deploy/docker-compose.yml`**

Create new file `deploy/docker-compose.yml`:

```yaml
services:
  hemat-api:
    image: dhanifudin/hemat-api:latest
    network_mode: host
    restart: always
    env_file: .env
```

Notes:
- `network_mode: host` — no `ports:` needed; container binds port 3000 on host network
- `env_file: .env` — resolves relative to the directory where `docker compose` is run (VPS: `/opt/hemat-api/.env`)
- No `volumes:` needed — logs write to container stdout (captured by Docker)

---

**Task 2 — Extend `.github/workflows/docker-build.yml` with `deploy-api` job**

Add a second job after the existing `build` job. Two steps: first SCP the compose file from the repo to VPS (keeps VPS in sync with version control, prevents config drift), then SSH to pull and restart:

```yaml
  deploy-api:
    runs-on: ubuntu-latest
    needs: build

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Sync docker-compose.yml to VPS
        uses: appleboy/scp-action@v0.1.7
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          source: deploy/docker-compose.yml
          target: /var/www/api.makinmudah.com/hemat/
          strip_components: 1

      - name: Deploy API to VPS
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            cd /var/www/api.makinmudah.com/hemat
            docker compose pull
            docker compose up -d
```

Notes: `strip_components: 1` strips the `deploy/` prefix so the file lands at `/var/www/api.makinmudah.com/hemat/docker-compose.yml`. Verify `strip_components` is the correct parameter name for `appleboy/scp-action` before merging (may differ from rsync flag naming).

---

**Task 3 — Create `.github/workflows/deploy-frontend.yml`**

Create new file `.github/workflows/deploy-frontend.yml`:

```yaml
name: Deploy Frontend

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '24'
          cache: 'npm'
          cache-dependency-path: hemat/package-lock.json

      - name: Install dependencies
        working-directory: hemat
        run: npm ci

      - name: Build frontend
        working-directory: hemat
        env:
          VITE_API_BASE_URL: https://api.makinmudah.com/hemat
        run: npm run build

      - name: SCP dist to VPS
        uses: appleboy/scp-action@v0.1.7
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          source: hemat/dist/
          target: /var/www/hemat.makinmudah.com/${{ github.sha }}/
          strip_components: 2

      - name: Activate new release
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.VPS_HOST }}
          username: ${{ secrets.VPS_USER }}
          key: ${{ secrets.VPS_SSH_KEY }}
          script: |
            ln -sfn /var/www/hemat.makinmudah.com/${{ github.sha }} /var/www/hemat.makinmudah.com/live

```

Notes:
- `strip_components: 2` strips `hemat/dist/` path prefix so files land directly in `<sha>/` — verify this parameter name is correct for `appleboy/scp-action` before merging
- `ln -sfn` is atomic on Linux — nginx sees the new release immediately with no downtime
- `hemat/package-lock.json` confirmed to exist — `cache-dependency-path` will work correctly

---

**Task 4 — Update `deploy/nginx/hemat.makinmudah.com.conf`**

Replace the `root` directive and remove the `/api/` and `/health` location blocks. New file:

```nginx
server {
    listen 80;
    server_name hemat.makinmudah.com;

    root /var/www/hemat.makinmudah.com/live;
    index index.html;

    client_max_body_size 5m;

    # ── Security headers ──────────────────────────────────────────────────
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # ── Gzip ──────────────────────────────────────────────────────────────
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_min_length 256;
    gzip_types
        text/plain
        text/css
        application/json
        application/javascript
        text/xml
        application/xml
        image/svg+xml;

    # ── Service worker (never cache) ─────────────────────────────────────
    location = /sw.js {
        add_header Cache-Control "no-cache" always;
        add_header X-Frame-Options "DENY" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        try_files $uri =404;
    }

    # ── Vite hashed assets (long-term cache) ──────────────────────────────
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable" always;
        add_header X-Frame-Options "DENY" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    }

    # ── SPA fallback ──────────────────────────────────────────────────────
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

---

**Task 5 — Update `deploy/env.production.template`**

Replace full file contents:

```env
PORT=3000
NODE_ENV=production

DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=hemat_prod
DB_USER=hemat
DB_PASSWORD=CHANGE_ME

JWT_SECRET=CHANGE_ME_GENERATE_RANDOM_64_CHARS
JWT_EXPIRES_IN=7d

GOOGLE_CLIENT_ID=PASTE_FROM_GOOGLE_CONSOLE
GOOGLE_CLIENT_SECRET=PASTE_FROM_GOOGLE_CONSOLE
# Must match EXACTLY what is registered in Google Cloud Console OAuth redirect URIs:
GOOGLE_CALLBACK_URL=https://api.makinmudah.com/hemat/auth/google/callback

FRONTEND_URL=https://hemat.makinmudah.com
```

---

**Task 6 — Delete `deploy/deploy.sh`**

Run `git rm deploy/deploy.sh`. The GitHub Actions workflows in Tasks 2 and 3 fully replace it.

---

### Acceptance Criteria

**AC1 — API deploys automatically on push to main**
- Given: a push to `main` branch
- When: the `docker-build.yml` workflow runs
- Then: the `build` job builds and pushes `dhanifudin/hemat-api:latest`; the `deploy-api` job SSHes to VPS and runs `docker compose pull && docker compose up -d`; the API responds `200 OK` at `https://api.makinmudah.com/hemat/health`

**AC2 — Frontend deploys automatically on push to main**
- Given: a push to `main` branch
- When: the `deploy-frontend.yml` workflow runs
- Then: Vite builds with `VITE_API_BASE_URL=https://api.makinmudah.com/hemat`; `dist/` is SCP'd to `/var/www/hemat.makinmudah.com/<sha>/`; the `live` symlink points to the new SHA directory; `https://hemat.makinmudah.com` serves the new build

**AC3 — Zero-downtime frontend swap**
- Given: an in-flight page load
- When: the `ln -sfn` symlink swap executes
- Then: the in-flight request completes serving the old release; new requests immediately serve the new release; nginx requires no reload

**AC4 — API container reaches MariaDB**
- Given: `docker-compose.yml` uses `network_mode: host` and `.env` has `DB_HOST=127.0.0.1`
- When: the container starts
- Then: Sequelize connects successfully; server logs show `"Database connection established"`; `GET /health` returns `{ success: true, data: { status: 'ok' } }`

**AC5 — nginx serves SPA from symlink**
- Given: `root /var/www/hemat.makinmudah.com/live` in nginx conf
- When: browser navigates to `https://hemat.makinmudah.com/transactions`
- Then: nginx serves `index.html` via the SPA fallback; React Router handles the route client-side

## Additional Context

### Dependencies

- **GitHub Secrets to add**: `VPS_HOST` (VPS IP or hostname), `VPS_USER` (SSH user, e.g. `deploy`), `VPS_SSH_KEY` (Ed25519 private key PEM — public key must be in VPS `~/.ssh/authorized_keys`)
- **VPS prerequisites (one-time manual setup)**:
  1. Install Docker + Docker Compose plugin: `apt install docker.io docker-compose-plugin`
  2. Create `/var/www/api.makinmudah.com/hemat/` directory with ownership matching `VPS_USER`
  3. Copy `deploy/docker-compose.yml` to `/var/www/api.makinmudah.com/hemat/docker-compose.yml`
  4. Create `/var/www/api.makinmudah.com/hemat/.env` from `deploy/env.production.template` with real production values
  5. **Update Google Cloud Console OAuth redirect URIs** to include `https://api.makinmudah.com/hemat/auth/google/callback` — must match `GOOGLE_CALLBACK_URL` exactly or auth will break
  6. Create `/var/www/hemat.makinmudah.com/` with ownership matching `VPS_USER`
  7. Run first deploy manually: `cd /var/www/api.makinmudah.com/hemat && docker compose pull && docker compose up -d`
  8. Update `api.makinmudah.com` nginx vhost to proxy to `http://127.0.0.1:3000` (out of scope — VPS only)

### Testing Strategy

Manual verification after each task:
- **Task 2**: Push to main → watch GH Actions → SSH to VPS → `docker ps` shows `hemat-api` running → `curl http://127.0.0.1:3000/health` → `curl https://api.makinmudah.com/hemat/health`
- **Task 3**: Push to main → watch GH Actions → `ls /var/www/hemat.makinmudah.com/` shows SHA dir → `readlink /var/www/hemat.makinmudah.com/live` shows new SHA → browser loads app
- **Task 4**: After nginx conf update on VPS, run `sudo nginx -t && sudo nginx -s reload` → navigate to `https://hemat.makinmudah.com`

### Notes

- Manual rollback: `ssh vps "ln -sfn /var/www/hemat.makinmudah.com/<previous-sha> /var/www/hemat.makinmudah.com/live"`
- Old versioned dirs accumulate over time — can be cleaned with a cron: `find /var/www/hemat.makinmudah.com -maxdepth 1 -type d -mtime +30 -exec rm -rf {} \;`
- `network_mode: host` is Linux-only — fine for VPS (Linux); does not work on Docker Desktop (Mac/Windows) for local testing
- The nginx conf change (Task 4) must be applied on VPS manually after PR merge — it's in-repo for reference but the file on disk at `/etc/nginx/sites-available/hemat.makinmudah.com.conf` must be updated and nginx reloaded
