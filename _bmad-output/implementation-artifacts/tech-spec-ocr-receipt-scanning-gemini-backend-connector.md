---
title: 'OCR Receipt Scanning via Gemini Backend Connector'
slug: 'ocr-receipt-scanning-gemini-backend-connector'
created: '2026-03-06'
status: 'Implementation Complete'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['React 18 + Vite + Ant Design (frontend)', 'Redux Toolkit state management', 'Express 5 + Sequelize + MySQL/MariaDB (backend)', 'express-validator request validation', 'JWT cookie auth middleware', 'Gemini API integration via backend service']
files_to_modify: ['hemat/src/features/transactions/components/AddTransaction.jsx', 'hemat/src/features/transactions/components/ReceiptCapture.jsx', 'hemat/src/shared/services/apiClient.js', 'hemat/src/shared/services/profileApi.js', 'hemat/src/features/profile/components/Profile.jsx', 'hemat/src/store/slices/profileSlice.js', 'hemat-api/src/routes/index.js', 'hemat-api/src/features/profile/profileRouter.js', 'hemat-api/src/features/profile/profileService.js', 'hemat-api/src/features/auth/User.js', 'hemat-api/src/features/receipts/receiptRouter.js', 'hemat-api/src/features/receipts/receiptController.js', 'hemat-api/src/features/receipts/receiptService.js', 'hemat-api/src/shared/errors/AppError.js']
code_patterns: ['Feature-based module structure in frontend and backend', 'Backend route -> controller -> service layering', 'Global API response envelope: { success, data|error }', 'JWT-protected routes under /api/v1 after auth middleware', 'Frontend API wrappers per feature service', 'Ant Design forms and modal-driven flows for transaction entry']
test_patterns: ['No established automated test suite found in current repo (no test/spec files detected)', 'Validation and behavior currently verified via manual API/UI checks and story-based acceptance runs', 'Backend input validation pattern uses express-validator + shared validate middleware']
---

# Tech-Spec: OCR Receipt Scanning via Gemini Backend Connector

**Created:** 2026-03-06

## Overview

### Problem Statement

The current receipt capture flow in the transaction feature uses mock OCR behavior in the frontend and can directly create a transaction from the modal. This does not meet the requirement for secure, backend-processed OCR using Gemini with per-user credentials, and it does not support confidence-aware prefill in the Add Transaction form.

### Solution

Implement a backend OCR scan endpoint (`POST /api/v1/receipts/scan`) in `hemat-api` that accepts captured/uploaded images, resolves the authenticated user's Gemini connector key server-side, calls Gemini for extraction, and returns structured parsed data plus field-level uncertainty metadata. Update the frontend receipt flow to send images to this endpoint and prefill `AddTransaction` form fields (amount, merchant/date context, line items) while requiring manual category selection and highlighting uncertain fields with yellow indicators.

### Scope

**In Scope:**
- Backend receipt scan API under authenticated `/api/v1` routes.
- Server-side Gemini invocation using per-user key stored in user profile settings.
- Extend profile data model/API to support Gemini connector key storage and retrieval policy (write-only from UI).
- Frontend receipt scan flow for both camera capture and file upload.
- AddTransaction prefill integration from OCR response.
- Field-level confidence/uncertainty metadata and yellow warning indicators in form UI.
- Extracted fields: total amount, merchant name, date, line items (name + price each).

**Out of Scope:**
- Automatic category prediction or prefill (user selects manually).
- Direct Gemini key usage in frontend client code.
- Receipt image archival/storage pipeline (this spec is parse-and-return only unless already required elsewhere).
- Non-receipt OCR use cases.

## Context for Development

### Codebase Patterns

- Frontend transaction entry is form-centric (`AddTransaction`) with `ReceiptCapture` embedded as an optional collapse panel, and submit happens from `AddTransaction`.
- Current `ReceiptCapture` contains local file preview + mock OCR simulation + direct transaction creation path; this must be refactored into a scan-and-return helper only.
- Frontend API calls are encapsulated in `shared/services/*Api.js` wrappers using shared `apiRequest` (`credentials: include`, JSON envelope assumption).
- Backend follows route -> controller -> service layering per feature (transactions, profile, wallets, categories), with centralized error mapping via `AppError` + `errorHandler`.
- Protected backend routes are registered in `src/routes/index.js` after JWT middleware; new receipts route should follow the same placement.
- Request validation convention uses `express-validator` chains + `shared/middleware/validate` that emits first error as `AppError(400)`.
- User profile persistence already supports JSON preferences (`notificationPrefs`) and is the natural anchor for per-user Gemini connector key metadata.

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `hemat/src/features/transactions/components/AddTransaction.jsx` | Main transaction form to prefill with OCR output |
| `hemat/src/features/transactions/components/ReceiptCapture.jsx` | Current scan UI and mock OCR behavior to replace |
| `hemat-api/src/routes/index.js` | Protected route registration point for new receipts router |
| `hemat-api/src/features/profile/profileRouter.js` | Profile validation surface for new settings field(s) |
| `hemat-api/src/features/profile/profileService.js` | User profile persistence logic |
| `hemat-api/src/features/auth/User.js` | User model fields (potential extension for connector key storage) |
| `hemat/src/shared/services/apiClient.js` | Shared request helper currently defaulting to JSON headers |
| `hemat/src/shared/services/profileApi.js` | Profile API wrapper; likely extension point for connector key update calls |
| `hemat/src/features/profile/components/Profile.jsx` | Settings UI surface where connector key input can be added |
| `hemat-api/src/features/transactions/transactionRouter.js` | Validation style baseline for new receipts route |
| `hemat-api/src/features/transactions/transactionController.js` | Controller response envelope baseline |
| `hemat-api/src/features/transactions/transactionService.js` | Service-layer conventions and DTO shaping patterns |
| `hemat-api/src/shared/middleware/validate.js` | Validation-to-AppError adapter pattern |
| `_bmad-output/implementation-artifacts/9-6-mobile-ux-polish.md` | Legacy story context reference provided by user |

### Technical Decisions

- Gemini key handling: use server-side key resolution only; frontend never sends key to Gemini directly.
- Per-user connector key storage: follow profile/settings ownership, store encrypted-at-rest using server secret, and never expose full key in standard profile reads.
- Confidence format: return explicit per-field confidence metadata and boolean uncertainty flags to enable precise yellow highlights.
- ReceiptCapture behavior: convert to picker + scan + callback/pre-fill helper; remove direct save-to-transaction path from OCR component.
- Line-item normalization: default missing quantity to `1` and missing unit price to `0`, with uncertainty flagged.
- API contract baseline: `POST /api/v1/receipts/scan` uses `multipart/form-data` (`image`) and returns extracted fields with per-field confidence metadata.
- Error contract: return deterministic backend error codes for validation/provider failures (e.g., `UNSUPPORTED_IMAGE`, `OCR_FAILED`, `GEMINI_TIMEOUT`, `GEMINI_KEY_NOT_CONFIGURED`).
- Frontend upload request handling: add multipart support path in API layer (do not force `Content-Type: application/json` for scan endpoint).
- OCR scan endpoint contract (draft anchor):
  - Request: `multipart/form-data` with `image`
  - Response: `{ success: true, data: { extracted: { amount, merchant, date, lineItems[] }, confidence: { ...per-field metadata... }, warnings: [] } }`
- Uncertainty UX contract: yellow indicator shown only for fields where `isUncertain` is true; category field is always manual and never prefilled by OCR.

## Implementation Plan

### Tasks

- [x] Task 1: Add backend configuration and secure key utilities for Gemini connector
  - File: `hemat-api/.env.example`
  - Action: Add environment variables for Gemini integration and key encryption (e.g., `GEMINI_API_BASE_URL`, `GEMINI_KEY_ENCRYPTION_SECRET`, `OCR_MAX_IMAGE_SIZE_MB`, `OCR_REQUEST_TIMEOUT_MS`).
  - Notes: Keep values as placeholders only; do not commit secrets.

- [x] Task 2: Extend user profile storage for per-user Gemini connector key metadata
  - File: `hemat-api/src/features/auth/User.js`
  - Action: Add model fields for encrypted Gemini key storage and key status metadata (e.g., encrypted value, key configured flag, optional last-updated timestamp).
  - Notes: Preserve `underscored: true` mapping conventions; do not expose encrypted field in DTO.

- [x] Task 3: Add profile API support to update connector key without exposing it
  - File: `hemat-api/src/features/profile/profileRouter.js`
  - Action: Add validation for connector key update payload and key-clear action.
  - Notes: Validate minimum key length and string type; avoid returning raw key in responses.
  - File: `hemat-api/src/features/profile/profileService.js`
  - Action: Implement encryption-at-rest save/update/clear behavior and return masked status fields only.
  - Notes: Keep existing profile update behavior for `theme`, `currencyPref`, and `notificationPrefs` unchanged.

- [x] Task 4: Add receipts feature module in backend
  - File: `hemat-api/src/features/receipts/receiptRouter.js`
  - Action: Create protected `POST /scan` route using multipart file upload middleware and request validation.
  - Notes: Reject unsupported mime types and oversize uploads with deterministic error codes.
  - File: `hemat-api/src/features/receipts/receiptController.js`
  - Action: Add controller method to call service and return `{ success: true, data }` response envelope.
  - Notes: Forward errors via `next(err)` for global handling.
  - File: `hemat-api/src/features/receipts/receiptService.js`
  - Action: Implement Gemini request orchestration, prompt/response normalization, uncertainty mapping, and normalized output.
  - Notes: Normalize line items to `{ name, qty, unitPrice }`; default missing `qty=1` and missing `unitPrice=0` with `isUncertain=true`.

- [x] Task 5: Register backend receipts route under protected API
  - File: `hemat-api/src/routes/index.js`
  - Action: Mount receipts router after JWT guard (`router.use('/receipts', require(...))`).
  - Notes: Keep route pattern consistent with transactions/categories/wallets/profile modules.

- [x] Task 6: Add frontend API wrapper for receipt scan multipart request
  - File: `hemat/src/shared/services/apiClient.js`
  - Action: Add request helper branch for `FormData` payloads so `Content-Type` is not forced to `application/json`.
  - Notes: Preserve existing auth and response error handling behavior.
  - File: `hemat/src/shared/services/transactionApi.js`
  - Action: Add `scanReceipt(formData)` method targeting `POST /api/v1/receipts/scan`.
  - Notes: Return typed parsed payload for AddTransaction prefill flow.

- [x] Task 7: Refactor ReceiptCapture to scan-and-return only
  - File: `hemat/src/features/transactions/components/ReceiptCapture.jsx`
  - Action: Remove mock timeout extraction and direct transaction creation flow; implement camera/file capture + backend scan + callback to parent.
  - Notes: Keep both camera capture and file upload input support; show processing/error states from real API response.

- [x] Task 8: Integrate OCR prefill into AddTransaction with uncertainty indicators
  - File: `hemat/src/features/transactions/components/AddTransaction.jsx`
  - Action: Accept parsed OCR payload from ReceiptCapture and prefill amount/date/items/notes (merchant context) into form.
  - Notes: Do not prefill category; category remains required manual selection.
  - File: `hemat/src/features/transactions/components/AddTransaction.jsx`
  - Action: Add yellow warning indicators beside uncertain fields and uncertain line-item values based on backend confidence metadata.
  - Notes: Preserve existing amount sign logic (expense negative, income positive) and item-total auto-calc behavior.

- [x] Task 9: Add profile UI controls for Gemini connector key management
  - File: `hemat/src/features/profile/components/Profile.jsx`
  - Action: Add secure input/update UI for Gemini key with masked status display and clear/reset action.
  - Notes: Never display full saved key; show "Configured/Not configured" and last updated metadata if available.
  - File: `hemat/src/shared/services/profileApi.js`
  - Action: Add helper for connector-key update/clear payloads via existing profile update endpoint.
  - Notes: Reuse existing profile update transport.
  - File: `hemat/src/store/slices/profileSlice.js`
  - Action: Add connector key status fields in state (not raw secret).
  - Notes: Keep backward compatibility with existing profile defaults.

- [x] Task 10: Verify end-to-end behavior and regression safety
  - File: `hemat-api/src/features/receipts/receiptService.js`
  - Action: Ensure deterministic error code mapping for provider/validation failures.
  - Notes: Required codes: `UNSUPPORTED_IMAGE`, `OCR_FAILED`, `GEMINI_TIMEOUT`, `GEMINI_KEY_NOT_CONFIGURED`.
  - File: `hemat/src/features/transactions/components/AddTransaction.jsx`
  - Action: Verify form submission still works for non-OCR manual entry.
  - Notes: OCR integration must not break existing add transaction flow.

### Acceptance Criteria

- [ ] AC 1: Given an authenticated user with Gemini key configured, when the user uploads or captures a receipt image and calls `POST /api/v1/receipts/scan`, then backend returns HTTP 200 with `{ success: true, data }` containing extracted `amount`, `merchant`, `date`, and `lineItems`.
- [ ] AC 2: Given OCR returns uncertain values, when backend responds, then each uncertain field is marked with confidence metadata (`confidence`, `isUncertain`) and frontend shows yellow warning indicators only for those fields.
- [ ] AC 3: Given OCR data is applied to AddTransaction, when prefill occurs, then amount/date/line-items/merchant context are prefilled and category is not prefilled and remains required.
- [ ] AC 4: Given user profile update includes Gemini key, when profile is saved, then key is stored encrypted-at-rest and standard profile reads do not return raw key.
- [ ] AC 5: Given user has no configured Gemini key, when receipt scan is requested, then backend returns a handled error with code `GEMINI_KEY_NOT_CONFIGURED` and frontend shows actionable user messaging.
- [ ] AC 6: Given an invalid or unsupported file type/size, when scan endpoint is called, then backend rejects request with deterministic validation error (`UNSUPPORTED_IMAGE`) and does not call Gemini.
- [ ] AC 7: Given Gemini provider timeout or malformed provider response, when scan is attempted, then backend returns deterministic error (`GEMINI_TIMEOUT` or `OCR_FAILED`) and frontend keeps form editable without data loss.
- [ ] AC 8: Given a line item missing qty or price in OCR output, when normalization runs, then backend defaults qty to `1` and unitPrice to `0` and flags the affected values as uncertain.
- [ ] AC 9: Given manual AddTransaction flow without scanning, when user submits transaction, then existing create transaction behavior remains unchanged.
- [ ] AC 10: Given receipt scanning route is introduced, when user is unauthenticated, then request is blocked by existing JWT guard and returns auth error behavior consistent with other `/api/v1` routes.

## Additional Context

### Dependencies

- Backend dependencies:
  - Gemini API access from server-side integration.
  - Secure server environment secret for key encryption/decryption.
  - Multipart upload middleware for Express (if not already included in backend stack).
- Data dependencies:
  - User profile record must exist and support connector-key metadata fields.
  - Existing profile update endpoint and JWT user context (`req.user.id`).
- Frontend dependencies:
  - Existing transaction form + receipt capture components.
  - Shared API client that supports credentials and response envelope.
- Story dependencies:
  - Prior backend auth/profile/transactions stories (10.3, 13.x, 14.1/14.2) remain functional.

### Testing Strategy

- Backend manual/API verification:
  - Test authenticated `POST /api/v1/receipts/scan` with valid image returns expected extracted payload shape.
  - Test unauthenticated request returns auth failure.
  - Test invalid file type/oversize returns `UNSUPPORTED_IMAGE`.
  - Test missing key returns `GEMINI_KEY_NOT_CONFIGURED`.
  - Test simulated provider timeout/failure returns `GEMINI_TIMEOUT`/`OCR_FAILED`.
  - Test profile key update/read behavior confirms encrypted storage and masked read output.
- Frontend manual verification:
  - Verify camera capture and file upload both trigger scan.
  - Verify AddTransaction prefill for amount/date/items/merchant notes context.
  - Verify category remains unselected and required.
  - Verify yellow indicators for uncertain fields only.
  - Verify manual non-scan transaction creation still works.
- Regression checks:
  - Verify profile theme/notification updates still work after connector-key profile changes.
  - Verify transactions list/detail behavior unaffected by OCR prefill additions.

### Notes

- UX copy guidance: explicitly communicate "Category is selected manually" and "Yellow fields need review".
- Rollout guardrails: track scan success rate, median scan latency, correction rate on uncertain fields, and save conversion after scan.
- High-risk item: exposing connector key in profile DTO/logging; enforce strict masking and avoid logging secrets.
- High-risk item: frontend `apiClient` JSON default header can break multipart unless scan path bypasses/overrides header.
- Known limitation: confidence quality depends on Gemini output consistency; UI must always allow full manual correction.
- Future consideration: optional receipt image archival and scan history can be added later but is intentionally out of scope for this spec.
