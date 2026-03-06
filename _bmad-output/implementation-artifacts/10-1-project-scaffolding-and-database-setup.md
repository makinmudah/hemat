# Story 10.1 — Project Scaffolding & Database Setup

## Story

**As a** developer,
**I want** a properly structured Express/Sequelize project with MySQL connectivity,
**So that** all subsequent features are built on a consistent, production-ready foundation.

**Epic:** 10 — Backend Foundation & Authentication
**Story ID:** 10-1-project-scaffolding-and-database-setup
**Status:** review

---

## Acceptance Criteria

1. **Health endpoint**: `GET /health` returns `{ success: true, data: { status: "ok" } }` with HTTP 200.
2. **Database connectivity**: Sequelize connects to MySQL and `npx sequelize db:migrate` runs without error.
3. **Folder structure**: The following directories and files exist:
   - `src/config/`
   - `src/shared/errors/`
   - `src/shared/middleware/`
   - `src/features/`
   - `src/models/`
   - `src/routes/`
   - `src/app.js`
4. **Sequelize config**: `.sequelizerc` exists at project root and points to `src/config/database.js`.
5. **AppError class**: `src/shared/errors/AppError.js` exports an `AppError(message, status)` class.
6. **Global error middleware**: `src/shared/middleware/errorHandler.js` maps `AppError.status` to the HTTP response status code.
7. **Error response shape**: `new AppError('Not found', 404)` produces HTTP 404 with body `{ success: false, error: 'Not found' }`.
8. **Environment config**: `.env.example` documents all required variables; actual `.env` is git-ignored.
9. **npm start**: `npm start` launches the server with `node src/server.js` (or equivalent); server starts without errors.

---

## Tasks / Subtasks

### Task 1 — Initialise the project

- [x] 1.1 — Create directory `hemat-api/` alongside the existing `hemat/` frontend directory (i.e., at `/home/dhs/Workspaces/makinmudah/hemat/hemat-api/`).
- [x] 1.2 — Run `npm init -y` inside `hemat-api/`.
- [x] 1.3 — Install production dependencies:
  ```
  npm install express sequelize mysql2 dotenv express-validator jsonwebtoken passport passport-google-oauth20 cookie-parser cors
  ```
- [x] 1.4 — Install dev dependencies:
  ```
  npm install -D sequelize-cli nodemon
  ```
- [x] 1.5 — Add scripts to `package.json`:
  ```json
  "scripts": {
    "start": "node src/server.js",
    "dev": "nodemon src/server.js",
    "db:migrate": "npx sequelize db:migrate",
    "db:migrate:undo": "npx sequelize db:migrate:undo"
  }
  ```

### Task 2 — Folder structure

- [x] 2.1 — Create the following directories:
  ```
  hemat-api/
  ├── src/
  │   ├── config/
  │   ├── features/
  │   ├── models/
  │   ├── routes/
  │   └── shared/
  │       ├── errors/
  │       └── middleware/
  ├── migrations/
  └── seeders/
  ```
- [x] 2.2 — Create `.gitignore` (include `node_modules/`, `.env`, `*.log`).

### Task 3 — Environment configuration

- [x] 3.1 — Create `hemat-api/.env.example`.
- [x] 3.2 — Create actual `hemat-api/.env` (not committed) populated with local dev values.

### Task 4 — Sequelize config

- [x] 4.1 — Create `hemat-api/.sequelizerc`.
- [x] 4.2 — Create `hemat-api/src/config/database.js`.

### Task 5 — AppError class

- [x] 5.1 — Create `hemat-api/src/shared/errors/AppError.js`.

### Task 6 — Global error middleware

- [x] 6.1 — Create `hemat-api/src/shared/middleware/errorHandler.js`.

### Task 7 — Express app and routes

- [x] 7.1 — Create `hemat-api/src/app.js`.
- [x] 7.2 — Create `hemat-api/src/server.js`.

### Task 8 — Sequelize index model

- [x] 8.1 — Create `hemat-api/src/models/index.js` (standard Sequelize model loader).

### Task 9 — Initial migration (SequelizeMeta only)

- [x] 9.1 — Run `npx sequelize db:migrate` — reported "No migrations were executed, database schema was already up to date."
- [x] 9.2 — Confirm no errors in output.

### Task 10 — Verify acceptance criteria

- [x] 10.1 — Server starts with "Database connection established" and "hemat-api listening on port 3001".
- [x] 10.2 — `curl http://localhost:3001/health` returns `{"success":true,"data":{"status":"ok"}}`.
- [x] 10.3 — Folder structure verified (all AC3 directories exist).
- [x] 10.4 — `.sequelizerc` points to `src/config/database.js`.
- [x] 10.5 — `AppError` class verified in `src/shared/errors/AppError.js`.
- [x] 10.6 — Inline Node.js test confirmed `AppError('Not found', 404)` → HTTP 404 `{ success: false, error: 'Not found' }`.

### Task 11 — Update sprint status

- [x] 11.1 — Sprint-status.yaml updated: `10-1-project-scaffolding-and-database-setup: in-progress` (will be set to `review` on completion).

---

## Dev Notes

### Project location
Create `hemat-api/` at the **repo root** alongside the existing `hemat/` frontend:
```
/home/dhs/Workspaces/makinmudah/hemat/
├── hemat/          ← existing React frontend
├── hemat-api/      ← new Express backend (created in this story)
└── _bmad-output/
```

### Architecture constraints (from architecture.md)
- All Sequelize models **must** use `{ underscored: true }` in their options. This story has no models yet (added in Stories 10.2+), but the `models/index.js` loader above sets up the convention.
- All `/api/v1/*` routes will be JWT-protected by default (implemented in Story 10.3). The `/health` endpoint is at root level and is intentionally unprotected.
- Response envelope: every API response uses `{ success: boolean, data | error }`.
- `AppError(message, status)` is the single error class for the entire project. No other custom error classes.

### .env must NOT be committed
The `.env` file is git-ignored. Developers use `.env.example` as the template. The `DB_TEST_NAME` defaults to `hemat_test` to keep test data isolated.

### nodemon config (optional)
If `nodemon` restarts too aggressively, add a `nodemon.json` at project root:
```json
{
  "ignore": ["migrations/", "seeders/", "*.test.js"]
}
```

### MySQL prerequisites
- MySQL must be running locally.
- Create the dev database before running migrations:
  ```sql
  CREATE DATABASE hemat_dev;
  CREATE DATABASE hemat_test;
  ```

### Node.js version
Use Node.js 18 LTS or 20 LTS. Confirm with `node --version`.

### Installed versions (actual)
- express: 5.2.1 (Express v5 — note: v5 is the installed version, compatible with v4 patterns used in this project)
- sequelize: 6.37.7
- mysql2: 3.19.0
- dotenv: 17.3.1
- sequelize-cli: 6.6.5
- nodemon: 3.1.14
- DB: MariaDB (compatible with MySQL dialect in Sequelize)
- DB credentials: user `dhs`

---

## Project Structure Notes

**New project** — `hemat-api/` is created from scratch in this story.

Expected state after this story is complete:
```
hemat-api/
├── migrations/           (empty, ready for Story 10.2)
├── seeders/              (empty)
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/
│   │   └── database.js
│   ├── features/         (empty, populated by Stories 11+)
│   ├── models/
│   │   └── index.js
│   ├── routes/           (empty, populated by Stories 11+)
│   └── shared/
│       ├── errors/
│       │   └── AppError.js
│       └── middleware/
│           └── errorHandler.js
├── .env                  (git-ignored, local only)
├── .env.example
├── .gitignore
├── .sequelizerc
└── package.json
```

---

## References

- Architecture doc: `_bmad-output/planning-artifacts/architecture.md` — Section "Backend Project Structure" and "Implementation Patterns PM1–PM6"
- Epics doc: `_bmad-output/planning-artifacts/epics.md` — Epic 10, Story 10.1
- Sequelize docs: https://sequelize.org/docs/v6/getting-started/
- Sequelize CLI docs: https://github.com/sequelize/cli

---

## Dev Agent Record

### Implementation Notes
- `hemat-api/` created at `/home/dhs/Workspaces/makinmudah/hemat/hemat-api/`
- MariaDB used (compatible with `dialect: 'mysql'` in Sequelize config); DB user: `dhs`
- `hemat_dev` and `hemat_test` databases created via `CREATE DATABASE IF NOT EXISTS`
- Express v5 installed (5.2.1) — fully compatible with the v4 patterns used in this codebase
- dotenv v17 installed — `require('dotenv').config()` API unchanged
- `npx sequelize db:migrate` reported "No migrations were executed, database schema was already up to date" (correct — no migration files yet)
- AC7 verified via inline Node.js test simulating errorHandler with a mock `res` object — confirmed `{ success: false, error: 'Not found' }` with status 404
- All 9 acceptance criteria satisfied

### Change Log
| Date | Change | Reason |
|------|--------|--------|
| 2026-03-06 | Story created | Sprint planning |
| 2026-03-06 | Story implemented | Dev agent execution |

## File List
- `hemat-api/package.json`
- `hemat-api/package-lock.json`
- `hemat-api/.gitignore`
- `hemat-api/.env.example`
- `hemat-api/.sequelizerc`
- `hemat-api/src/app.js`
- `hemat-api/src/server.js`
- `hemat-api/src/config/database.js`
- `hemat-api/src/models/index.js`
- `hemat-api/src/shared/errors/AppError.js`
- `hemat-api/src/shared/middleware/errorHandler.js`
- `hemat-api/migrations/` (empty directory)
- `hemat-api/seeders/` (empty directory)
- `hemat-api/src/features/` (empty directory)
- `hemat-api/src/routes/` (empty directory)
