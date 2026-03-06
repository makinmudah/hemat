---
title: 'Winston Logging for hemat-api'
slug: 'winston-logging-hemat-api'
created: '2026-03-07'
status: 'Completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['Node.js', 'Express 5', 'Winston']
files_to_modify:
  - 'hemat-api/src/server.js'
  - 'hemat-api/src/shared/middleware/errorHandler.js'
  - 'hemat-api/src/config/passport.js'
  - 'hemat-api/src/features/auth/geminiAuthRouter.js'
  - 'hemat-api/src/shared/services/seedService.js'
  - 'hemat-api/.env'
files_to_create:
  - 'hemat-api/src/shared/utils/logger.js'
code_patterns:
  - "'use strict' at top of every backend file"
  - 'Shared utilities in src/shared/utils/ — exported as singleton (see crypto.js)'
  - 'AppError(message, status, code) — expected errors, handled silently in errorHandler'
  - 'Unknown errors (plain Error) in errorHandler are the only ones needing logger.error'
test_patterns: []
---

# Tech-Spec: Winston Logging for hemat-api

**Created:** 2026-03-07

## Overview

### Problem Statement

The app currently uses bare `console.error()` and `console.warn()` calls scattered across multiple files. There is no structured logging, no timestamps, no severity levels, and no way to control verbosity per environment — making it hard to trace errors in development and near-impossible to filter signal from noise in production.

### Solution

Install Winston and create a shared `logger.js` utility. Configure log level via `LOG_LEVEL` environment variable (defaults: `debug` in development, `info` in production). Output structured JSON to stdout for all environments — compatible with systemd, Docker, and nginx log piping. Replace all existing `console.*` calls with logger calls and add a startup log in `server.js`.

### Scope

**In Scope:**
- Install `winston` in `hemat-api/`
- Create `hemat-api/src/shared/utils/logger.js` — singleton Winston logger, `LOG_LEVEL`-driven, JSON stdout
- Replace `console.error(err)` in `errorHandler.js` with structured `logger.error` including stack trace for unknown errors
- Replace `console.error`/`console.warn` in `passport.js`, `geminiAuthRouter.js`, `seedService.js` with logger calls
- Add `logger.info` startup log in `server.js`
- Add `LOG_LEVEL` to `hemat-api/.env`

**Out of Scope:**
- File-based log rotation
- HTTP request logging (handled by nginx)
- Log aggregation service setup (Datadog, ELK, etc.)
- Frontend logging

## Context for Development

### Codebase Patterns

- `'use strict'` at top of every backend file
- Shared utilities live in `hemat-api/src/shared/utils/` (e.g., `crypto.js`)
- `AppError` (in `src/shared/errors/AppError.js`) has `.status`, `.code`, `.message` — known/expected errors; unknown errors are plain `Error` instances
- `errorHandler.js` is the global catch-all Express error middleware — currently does `console.error(err)` for unknown errors only; `AppError` is handled silently (JSON response only)
- `server.js` starts the Express app — good place for `logger.info('Server started on port X')`

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `hemat-api/src/shared/utils/crypto.js` | Reference pattern for shared utility singleton |
| `hemat-api/src/shared/middleware/errorHandler.js` | Primary target — replace `console.error` |
| `hemat-api/src/config/passport.js` | Has `console.warn` for missing credentials |
| `hemat-api/src/features/auth/geminiAuthRouter.js` | Has `console.error` in OAuth callback |
| `hemat-api/src/shared/services/seedService.js` | Has `console.error` in seed failure catch |
| `hemat-api/src/server.js` | Add startup info log |

### Technical Decisions

- **JSON stdout only**: No file transport — stdout is captured by systemd/Docker/nginx. Simple, no disk management.
- **Log level from env**: `LOG_LEVEL` env var controls Winston's minimum level. Defaults to `debug` when `NODE_ENV=development`, `info` otherwise.
- **Single logger instance**: Export a singleton from `logger.js` — all files import the same instance.
- **Error handler behaviour**: Unknown errors (not `AppError`) → `logger.error` with `err.stack`. `AppError` instances → no logger call (they are expected, handled via JSON response). This keeps logs free of noise from intentional 4xx errors.
- **Winston format**: `winston.format.combine(timestamp(), json())` — machine-readable, works with log aggregators.

## Implementation Plan

### Tasks

- [x] Task 1: Install winston
  - Action: `cd hemat-api && npm install winston`

- [x] Task 2: Create `hemat-api/src/shared/utils/logger.js`
  - Action: Create singleton Winston logger:
    ```js
    'use strict';
    const winston = require('winston');
    const { combine, timestamp, json } = winston.format;

    const level = process.env.LOG_LEVEL ||
      (process.env.NODE_ENV === 'production' ? 'info' : 'debug');

    const logger = winston.createLogger({
      level,
      format: combine(timestamp(), json()),
      transports: [new winston.transports.Console()],
    });

    module.exports = logger;
    ```

- [x] Task 3: Update `errorHandler.js` — replace `console.error` with `logger.error`
  - Action: Import logger, replace `console.error(err)` with:
    ```js
    logger.error('Unhandled error', { message: err.message, stack: err.stack });
    ```

- [x] Task 4: Update `passport.js` — replace `console.warn`
  - Action: Import logger, replace:
    ```js
    console.warn('[passport] GOOGLE_CLIENT_ID/SECRET not set...')
    ```
    with:
    ```js
    logger.warn('Google OAuth disabled — GOOGLE_CLIENT_ID/SECRET not set in .env');
    ```

- [x] Task 5: Update `geminiAuthRouter.js` — replace `console.error`
  - Action: Import logger, replace:
    ```js
    console.error('[gemini-oauth] callback error:', err.message)
    ```
    with:
    ```js
    logger.error('Gemini OAuth callback failed', { message: err.message, stack: err.stack });
    ```

- [x] Task 6: Update `seedService.js` — replace `console.error`
  - Action: Import logger, replace:
    ```js
    console.error(`[seedService] Failed to seed...`, err.message)
    ```
    with:
    ```js
    logger.error('Failed to seed default data for new user', { userId, message: err.message });
    ```

- [x] Task 7: Update `server.js` — add startup log
  - Action: Import logger, add after server listen:
    ```js
    logger.info('Server started', { port: PORT, env: process.env.NODE_ENV || 'development' });
    ```

- [x] Task 8: Add `LOG_LEVEL` to `hemat-api/.env`
  - Action: Add `LOG_LEVEL=debug`

### Acceptance Criteria

- [ ] AC 1: Given `LOG_LEVEL=debug` in `.env`, when any log call fires, then all levels (debug, info, warn, error) appear in stdout as JSON with a timestamp field.
- [ ] AC 2: Given an unhandled error reaches `errorHandler.js`, when the error is not an `AppError`, then `logger.error` is called with `message` and `stack` fields in the JSON output.
- [ ] AC 3: Given an `AppError` reaches `errorHandler.js`, when it is handled, then NO logger call is made (4xx expected errors stay silent).
- [ ] AC 4: Given `NODE_ENV=production` and no `LOG_LEVEL` set, when the server starts, then the effective log level is `info` (debug messages suppressed).
- [ ] AC 5: Given `LOG_LEVEL=warn`, when an `info` log fires, then it does NOT appear in stdout.
- [ ] AC 6: Given server starts successfully, then `logger.info('Server started', { port, env })` appears in stdout.

## Additional Context

### Dependencies

- `winston` — NEW, install in `hemat-api/`

### Testing Strategy

No test framework — manual verification:
1. Start server → verify startup JSON log in console
2. Trigger a 404 or validation error → confirm NO logger output (AppError stays silent)
3. Force an unhandled error → confirm `logger.error` JSON with stack in console
4. Set `LOG_LEVEL=warn` → confirm info logs suppressed

### Notes

- `LOG_LEVEL` accepts any Winston level: `error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`.
- `geminiAuthRouter.js` was deleted during adversarial review — it was dead/unmounted code with a broken OAuth scope.

## Review Notes

- Adversarial review completed
- Findings: 12 total, 10 fixed, 2 skipped (F3 noise, F4–F9 resolved by deletion of dead file)
- Resolution approach: auto-fix
