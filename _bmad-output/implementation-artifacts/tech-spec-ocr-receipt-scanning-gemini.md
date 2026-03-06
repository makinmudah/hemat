---
title: 'OCR Receipt Scanning via Gemini'
slug: 'ocr-receipt-scanning-gemini'
created: '2026-03-06'
status: 'implementation-complete'
stepsCompleted: [1, 2, 3, 4, 5]
tech_stack: ['React 18', 'Ant Design 5', 'Redux Toolkit', 'Express 5', 'Sequelize 6', 'MySQL', 'multer', '@google/generative-ai', 'Node crypto']
files_to_modify:
  - 'hemat-api/src/features/auth/User.js'
  - 'hemat-api/src/features/profile/profileService.js'
  - 'hemat-api/src/features/profile/profileRouter.js'
  - 'hemat-api/src/routes/index.js'
  - 'hemat/src/store/slices/profileSlice.js'
  - 'hemat/src/features/profile/components/Profile.jsx'
  - 'hemat/src/features/transactions/components/ReceiptCapture.jsx'
  - 'hemat/src/features/transactions/components/AddTransaction.jsx'
files_to_create:
  - 'hemat-api/src/shared/utils/crypto.js'
  - 'hemat-api/src/features/receipts/receiptRouter.js'
  - 'hemat-api/src/features/receipts/receiptController.js'
  - 'hemat-api/src/features/receipts/receiptService.js'
  - 'hemat/src/shared/services/receiptApi.js'
code_patterns:
  - 'Ant Design theme tokens via antdTheme.useToken() — never hardcode bg/text colors'
  - 'React Router v5: useHistory'
  - 'Redux: useDispatch + useSelector'
  - 'Feature-based folder structure under src/features/ (backend and frontend)'
  - 'Express: router → controller → service pattern'
  - 'Sequelize models with underscored: true (camelCase JS <-> snake_case DB)'
  - 'All backend routes below /api/v1/ are JWT-guarded via auth middleware in routes/index.js'
  - 'apiRequest() in frontend sets Content-Type: application/json — DO NOT use for multipart uploads'
  - 'Gemini key encrypted at rest using AES-256-GCM (Node crypto), stored as iv:authTag:ciphertext in shared/utils/crypto.js'
test_patterns: []
---

# Tech-Spec: OCR Receipt Scanning via Gemini

**Created:** 2026-03-06

## Overview

### Problem Statement

The `ReceiptCapture` component is a non-functional stub using random mock data and a `setTimeout`. Users have no way to scan real receipts. Additionally, there is no mechanism for users to connect their Gemini API key, and no backend receipt processing capability exists.

### Solution

Replace the mock with a real end-to-end OCR flow: users connect their personal Gemini API key via a seamless **Integrations** connector card in Profile settings (stored encrypted at rest). When scanning, the frontend sends the receipt image to `hemat-api` → backend decrypts the user's key → calls Gemini Vision API → returns parsed JSON with per-field confidence scores → `AddTransaction` form pre-fills extracted fields; uncertain fields (confidence < 0.8) render with a yellow Ant Design warning indicator. User reviews, picks a category, and saves normally.

### Scope

**In Scope:**
- Backend: `POST /api/v1/receipts/scan` — new `receipts` feature folder (router, controller, service)
- Backend: Shared `hemat-api/src/shared/utils/crypto.js` with `encryptKey`/`decryptKey` (AES-256-GCM) — used by both `profileService` and `receiptService`
- Backend: Add `geminiApiKeyEncrypted`, `geminiKeyConfigured`, `geminiKeyUpdatedAt` fields to `User.js` model (migration already exists: `20260306101500-add-gemini-key-to-users.js`)
- Backend: `profileService.js` — encrypt/store key on update, add `geminiKeyConfigured` boolean to DTO (never expose raw key)
- Backend: `profileRouter.js` — add `geminiApiKey` body validator
- Backend: Mount `/receipts` router in `routes/index.js`
- Frontend: New **Integrations** card in `Profile.jsx` with Gemini connector (connected/not connected status, Connect modal with link to Gemini key page, Disconnect)
- Frontend: `profileSlice.js` — add `geminiKeyConfigured: false` to initial state
- Frontend: `receiptApi.js` — dedicated service using raw `fetch` (not `apiRequest`) for multipart upload
- Frontend: Replace mock in `ReceiptCapture.jsx` — check `geminiKeyConfigured` from Redux, call real API, accept `onExtracted(data)` prop (no self-save)
- Frontend: `AddTransaction.jsx` — pass `onExtracted` callback, pre-fill form fields + line items, store confidence, show yellow `validateStatus="warning"` + `extra` hint on uncertain fields

**Out of Scope:**
- Receipt storage or history (scanned receipts are not persisted as images)
- Automatic category detection
- Multiple receipts in one scan
- Re-scanning after pre-fill
- Client-side image compression/resize

## Context for Development

### Codebase Patterns

- **Theme tokens**: `const { token } = antdTheme.useToken()` for all colors. Never hardcode.
- **Redux profile**: `profileSlice` uses `setProfile` (full replace) and `updateProfile` (partial merge). `useLoadData` fetches `/api/v1/profile` on app mount and dispatches `setProfile`.
- **apiRequest limitation**: `apiClient.js` hardcodes `Content-Type: application/json` — it cannot be used for multipart `FormData` uploads. Create a dedicated `receiptApi.js` that uses raw `fetch` with `credentials: 'include'` and NO Content-Type header (browser sets it with boundary automatically).
- **Backend router pattern**: router → controller → service. See `walletRouter/Controller/Service` for reference.
- **JWT guard**: Applied once in `routes/index.js` via `router.use(auth)`. All routes mounted after that line are automatically protected.
- **Sequelize `underscored: true`**: All models use this. `geminiApiKeyEncrypted` in JS maps to `gemini_api_key_encrypted` in DB. `geminiKeyConfigured` → `gemini_key_configured`. `geminiKeyUpdatedAt` → `gemini_key_updated_at`.
- **Migration**: `hemat-api/migrations/20260306101500-add-gemini-key-to-users.js` already adds all three columns. Run `npm run db:migrate` after updating `User.js`.
- **Encryption utility**: Lives in `hemat-api/src/shared/utils/crypto.js` — imported by both `profileService` and `receiptService` to avoid cross-feature dependency. Uses Node built-in `crypto`, AES-256-GCM. Key from `process.env.GEMINI_ENCRYPTION_KEY` (32-byte hex, 64 chars). Stored format: `iv:authTag:ciphertext` (all hex, colon-separated). Module-level env var check — throws at startup if missing.
- **Gemini SDK**: `@google/generative-ai` not yet in `hemat-api/package.json` — must `npm install @google/generative-ai` in `hemat-api/`.
- **Confidence threshold**: `< 0.8` = uncertain → yellow warning on that field in frontend.
- **ReceiptCapture → AddTransaction**: Currently `<ReceiptCapture />` is rendered with no props inside a `<Collapse>` panel's `children`. After this change, it becomes `<ReceiptCapture onExtracted={handleExtracted} />`. The `onExtracted` callback pre-fills the parent form.
- **Image size limit for Gemini**: `gemini-1.5-flash` supports max ~4MB inline base64 image. Backend must check `imageBuffer.length > 3.5 * 1024 * 1024` and throw `AppError` before calling Gemini.
- **Gemini error classification**: The SDK throws errors with `.message` containing strings like `API_KEY_INVALID`, `RESOURCE_EXHAUSTED` (quota), `INVALID_ARGUMENT`. Catch these in `receiptService` and re-throw with user-friendly messages.

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `hemat-api/src/features/wallets/walletRouter.js` | Reference pattern for router |
| `hemat-api/src/features/wallets/walletController.js` | Reference pattern for controller |
| `hemat-api/src/features/wallets/walletService.js` | Reference pattern for service |
| `hemat-api/src/features/auth/User.js` | Add 3 new Gemini fields |
| `hemat-api/src/features/profile/profileService.js` | Add encrypt/decrypt via crypto.js, update DTO |
| `hemat-api/src/features/profile/profileRouter.js` | Add geminiApiKey validator |
| `hemat-api/src/routes/index.js` | Mount receipts router |
| `hemat-api/migrations/20260306101500-add-gemini-key-to-users.js` | Already-created migration — read for exact column names |
| `hemat/src/store/slices/profileSlice.js` | Add geminiKeyConfigured field |
| `hemat/src/features/profile/components/Profile.jsx` | Add Integrations card |
| `hemat/src/features/transactions/components/ReceiptCapture.jsx` | Replace mock, add onExtracted prop |
| `hemat/src/features/transactions/components/AddTransaction.jsx` | Pass callback, pre-fill, yellow warnings |
| `hemat/src/shared/services/apiClient.js` | Read before writing receiptApi — understand why we can't reuse it |

### Technical Decisions

- **Shared crypto utility (F1)**: `encryptKey`/`decryptKey` extracted to `hemat-api/src/shared/utils/crypto.js` — both `profileService` and `receiptService` import from there. Avoids cross-feature coupling.
- **Image size gate (F2)**: `receiptService.scanReceipt` checks `imageBuffer.length > 3.5 * 1024 * 1024` and throws `AppError('Image too large. Please use a photo under 3.5MB.', 400)` before calling Gemini. Mobile photos can easily exceed 4MB.
- **Fail-fast env var check (F3)**: `crypto.js` checks `process.env.GEMINI_ENCRYPTION_KEY` at module load time and throws if missing — ensures server fails at startup in misconfigured environments rather than at first user request.
- **User-friendly Gemini errors (F4)**: `receiptService.scanReceipt` wraps the Gemini call in try/catch and maps known error strings to clear messages:
  - `API_KEY_INVALID` → `'Invalid Gemini API key. Please update your key in Profile > Integrations.'`
  - `RESOURCE_EXHAUSTED` → `'Gemini API quota exceeded. Please check your usage limits.'`
  - All others → `'Gemini could not process the image. Please try a clearer photo.'`
- **Directive success toast (F5)**: `ReceiptCapture.jsx` success toast reads `'Receipt scanned — check the form below'` (not generic "processed").
- **Encrypted key storage**: Migration columns: `gemini_api_key_encrypted` (TEXT), `gemini_key_configured` (BOOLEAN), `gemini_key_updated_at` (DATE). Follow exactly.
- **Never expose key to frontend**: `profileService.toDTO()` returns `geminiKeyConfigured: user.geminiKeyConfigured` (boolean only). Raw/decrypted key only accessed in `receiptService.js` during scan.
- **Gemini model**: Use `gemini-1.5-flash`.
- **Gemini prompt**: Ask for strict JSON with `merchant`, `date` (YYYY-MM-DD), `total` (number), `notes`, `items[]` (name/qty/unitPrice), and `confidence` object matching the same shape. Parse response with `JSON.parse()` wrapped in try/catch.
- **multer**: Already installed (v2.1.1). Use `multer({ storage: multer.memoryStorage() })` — keep image in memory buffer, convert to base64 for Gemini `inlineData`.
- **Connect modal UX**: Password-type input (text obscured), link to Gemini key page, "Save" button (disabled until input non-empty) calls `PUT /api/v1/profile` with `{ geminiApiKey: "<key>" }`, dispatches `updateProfile({ geminiKeyConfigured: true })` on success.
- **Disconnect UX**: Button calls `PUT /api/v1/profile` with `{ geminiApiKey: null }`, dispatches `updateProfile({ geminiKeyConfigured: false })`.
- **No Gemini key flow**: If `geminiKeyConfigured` is `false` in Redux, `ReceiptCapture` shows an Ant Design `<Alert type="info">` prompting to connect — no upload UI rendered.
- **Form pre-fill in AddTransaction**: `form.setFieldsValue({ amount: data.total, date: data.date, notes: data.merchant, items: data.items })`. Also call `setItemsTotal(data.items?.length ? data.total : null)` to keep items total display in sync.
- **Yellow warnings**: `AddTransaction` stores `extractedConfidence` state (initially `null`). For each uncertain field (confidence < 0.8), add `validateStatus="warning"` and `extra="Extracted value — please verify"` to the `Form.Item`. For line items, if any item confidence < 0.8, show a one-time `<Alert type="warning">` above the items list.

## Implementation Plan

### Tasks

- [x] Task 1: `npm install @google/generative-ai` in `hemat-api/`
  - File: `hemat-api/package.json` (modified by npm)
  - Action: Run `cd hemat-api && npm install @google/generative-ai`

- [x] Task 2: Create `hemat-api/src/shared/utils/crypto.js` — shared encryption utility
  - File: `hemat-api/src/shared/utils/crypto.js`
  - Action: Create new file:
    ```js
    'use strict';
    const crypto = require('crypto');

    const ALGORITHM = 'aes-256-gcm';

    // Fail fast at startup — do not wait for first user request
    if (!process.env.GEMINI_ENCRYPTION_KEY) {
      throw new Error('GEMINI_ENCRYPTION_KEY environment variable is required but not set.');
    }

    function encryptKey(apiKey) {
      const iv = crypto.randomBytes(16);
      const key = Buffer.from(process.env.GEMINI_ENCRYPTION_KEY, 'hex');
      const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
      let encrypted = cipher.update(apiKey, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      const authTag = cipher.getAuthTag();
      return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
    }

    function decryptKey(encrypted) {
      const [ivHex, authTagHex, ciphertext] = encrypted.split(':');
      const iv = Buffer.from(ivHex, 'hex');
      const authTag = Buffer.from(authTagHex, 'hex');
      const key = Buffer.from(process.env.GEMINI_ENCRYPTION_KEY, 'hex');
      const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
      decipher.setAuthTag(authTag);
      let decrypted = decipher.update(ciphertext, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    }

    module.exports = { encryptKey, decryptKey };
    ```
  - Notes: Module-level check throws at server startup if env var missing (F3). Both `profileService` and `receiptService` import from here.

- [x] Task 3: Update `User.js` — add 3 Gemini fields
  - File: `hemat-api/src/features/auth/User.js`
  - Action: Add these fields inside `User.init({...})`:
    ```js
    geminiApiKeyEncrypted: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    geminiKeyConfigured: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    geminiKeyUpdatedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    ```
  - Notes: `underscored: true` maps these to `gemini_api_key_encrypted`, `gemini_key_configured`, `gemini_key_updated_at` — matching the migration exactly.

- [x] Task 4: Run DB migration
  - Action: `cd hemat-api && npm run db:migrate`
  - Notes: Adds the 3 columns to `users` table in MySQL.

- [x] Task 5: Create `receiptService.js` — Gemini scan
  - File: `hemat-api/src/features/receipts/receiptService.js`
  - Action: Create new file:
    ```js
    'use strict';
    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const { User } = require('../../models');
    const AppError = require('../../shared/errors/AppError');
    const { decryptKey } = require('../../shared/utils/crypto');

    const MAX_IMAGE_BYTES = 3.5 * 1024 * 1024; // 3.5MB — gemini-1.5-flash inline limit

    const GEMINI_PROMPT = `Analyze this receipt image and extract transaction information.
    Return ONLY a valid JSON object with this exact structure, no markdown:
    {
      "merchant": "store name or null",
      "date": "YYYY-MM-DD or null",
      "total": 75000,
      "notes": "optional description or null",
      "items": [
        { "name": "item name", "qty": 1, "unitPrice": 25000 }
      ],
      "confidence": {
        "merchant": 0.95,
        "date": 0.90,
        "total": 0.95,
        "items": [
          { "name": 0.95, "qty": 0.9, "unitPrice": 0.95 }
        ]
      }
    }
    All prices in the smallest currency unit (e.g. IDR, no decimals needed).
    If a field cannot be determined, use null for strings and 0 for numbers.
    Confidence values are 0.0-1.0 where 1.0 = very certain.`;

    exports.scanReceipt = async (userId, imageBuffer, mimeType) => {
      // F2: Guard against images too large for Gemini inline data
      if (imageBuffer.length > MAX_IMAGE_BYTES) {
        throw new AppError('Image too large. Please use a photo under 3.5MB.', 400);
      }

      const user = await User.findByPk(userId);
      if (!user) throw new AppError('User not found', 404);
      if (!user.geminiKeyConfigured) {
        throw new AppError('Gemini API key not configured. Please add your key in Profile > Integrations.', 400);
      }

      const apiKey = decryptKey(user.geminiApiKeyEncrypted);

      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const result = await model.generateContent([
          GEMINI_PROMPT,
          { inlineData: { data: imageBuffer.toString('base64'), mimeType } },
        ]);

        const text = result.response.text().trim();
        // Strip markdown code fences if Gemini ignores the "no markdown" instruction
        const clean = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
        const parsed = JSON.parse(clean);
        return parsed;
      } catch (err) {
        // F4: Map Gemini SDK error strings to user-friendly messages
        const msg = err.message || '';
        if (msg.includes('API_KEY_INVALID')) {
          throw new AppError('Invalid Gemini API key. Please update your key in Profile > Integrations.', 400);
        }
        if (msg.includes('RESOURCE_EXHAUSTED')) {
          throw new AppError('Gemini API quota exceeded. Please check your usage limits.', 429);
        }
        if (err instanceof SyntaxError) {
          throw new AppError('Gemini could not parse the receipt. Please try a clearer photo.', 422);
        }
        throw new AppError('Gemini could not process the image. Please try a clearer photo.', 422);
      }
    };
    ```

- [x] Task 6: Create `receiptController.js`
  - File: `hemat-api/src/features/receipts/receiptController.js`
  - Action: Create:
    ```js
    'use strict';
    const receiptService = require('./receiptService');

    exports.scan = async (req, res, next) => {
      try {
        if (!req.file) {
          return res.status(400).json({ success: false, error: 'No image file provided' });
        }
        const result = await receiptService.scanReceipt(
          req.user.id,
          req.file.buffer,
          req.file.mimetype
        );
        res.json({ success: true, data: result });
      } catch (err) {
        next(err);
      }
    };
    ```

- [x] Task 7: Create `receiptRouter.js`
  - File: `hemat-api/src/features/receipts/receiptRouter.js`
  - Action: Create:
    ```js
    'use strict';
    const express = require('express');
    const router = express.Router();
    const multer = require('multer');
    const receiptController = require('./receiptController');

    const upload = multer({
      storage: multer.memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB hard cap
      fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) cb(null, true);
        else cb(new Error('Only image files are allowed'));
      },
    });

    // POST /api/v1/receipts/scan
    router.post('/scan', upload.single('image'), receiptController.scan);

    module.exports = router;
    ```

- [x] Task 8: Mount receipts router in `routes/index.js`
  - File: `hemat-api/src/routes/index.js`
  - Action: Add after the profile router line:
    ```js
    router.use('/receipts', require('../features/receipts/receiptRouter'));
    ```

- [x] Task 9: Update `profileService.js` — Gemini key save + DTO
  - File: `hemat-api/src/features/profile/profileService.js`
  - Action:
    1. Add at top: `const { encryptKey } = require('../../shared/utils/crypto');`
    2. In `updateProfile`, add handling for `geminiApiKey` (after existing field checks):
       ```js
       if (data.geminiApiKey !== undefined) {
         if (data.geminiApiKey === null) {
           user.geminiApiKeyEncrypted = null;
           user.geminiKeyConfigured = false;
           user.geminiKeyUpdatedAt = null;
         } else {
           user.geminiApiKeyEncrypted = encryptKey(data.geminiApiKey);
           user.geminiKeyConfigured = true;
           user.geminiKeyUpdatedAt = new Date();
         }
       }
       ```
    3. In `toDTO`, add: `geminiKeyConfigured: user.geminiKeyConfigured`

- [x] Task 10: Add `geminiApiKey` validator to `profileRouter.js`
  - File: `hemat-api/src/features/profile/profileRouter.js`
  - Action: In the `PUT /` route validators, add:
    ```js
    body('geminiApiKey')
      .optional({ nullable: true })
      .if(body('geminiApiKey').not().isNull())
      .isString().withMessage('Gemini API key must be a string')
      .notEmpty().withMessage('Gemini API key cannot be empty'),
    ```

- [x] Task 11: Add `geminiKeyConfigured` to `profileSlice.js`
  - File: `hemat/src/store/slices/profileSlice.js`
  - Action: Add `geminiKeyConfigured: false` to `initialState`.
  - Notes: When `useLoadData` calls `setProfile(apiResponse)`, the `geminiKeyConfigured` boolean from the API populates this field.

- [x] Task 12: Create `receiptApi.js` — multipart fetch service
  - File: `hemat/src/shared/services/receiptApi.js`
  - Action: Create:
    ```js
    import { store } from '../../store';
    import { setUnauthenticated } from '../../store/slices/authSlice';

    const BASE = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/receipts`;

    export const receiptApi = {
      scan: async (imageFile) => {
        const formData = new FormData();
        formData.append('image', imageFile);

        const response = await fetch(`${BASE}/scan`, {
          method: 'POST',
          credentials: 'include',
          body: formData,
          // NO Content-Type header — browser sets multipart/form-data with boundary automatically
        });

        if (response.status === 401) {
          store.dispatch(setUnauthenticated());
          throw new Error('Unauthenticated');
        }

        const json = await response.json();
        if (!json.success) throw new Error(json.error || 'Failed to scan receipt');
        return json.data;
      },
    };
    ```

- [x] Task 13: Update `Profile.jsx` — add Integrations card
  - File: `hemat/src/features/profile/components/Profile.jsx`
  - Action:
    1. Add to icon imports: `ApiOutlined, CheckCircleOutlined, DisconnectOutlined`
    2. Add to antd imports: `Modal, Tag` (Input already imported)
    3. Add state: `geminiModalOpen` (false), `geminiKey` (''), `geminiSaving` (false)
    4. Read from Redux: `const geminiKeyConfigured = useSelector(state => state.profile.geminiKeyConfigured)`
    5. Add `handleConnectGemini`:
       ```js
       const handleConnectGemini = async () => {
         setGeminiSaving(true);
         try {
           await profileApi.update({ geminiApiKey: geminiKey });
           dispatch(updateProfile({ geminiKeyConfigured: true }));
           message.success('Gemini connected');
           setGeminiModalOpen(false);
           setGeminiKey('');
         } catch (err) {
           message.error(err.message);
         } finally {
           setGeminiSaving(false);
         }
       };
       ```
    6. Add `handleDisconnectGemini`:
       ```js
       const handleDisconnectGemini = async () => {
         try {
           await profileApi.update({ geminiApiKey: null });
           dispatch(updateProfile({ geminiKeyConfigured: false }));
           message.success('Gemini disconnected');
         } catch (err) {
           message.error(err.message);
         }
       };
       ```
    7. Add Integrations card after the Settings card:
       ```jsx
       <Card title={<Text strong>Integrations</Text>} styles={{ body: { padding: 0 } }}>
         <Flex justify="space-between" align="center" style={{ padding: '12px 16px' }}>
           <Flex align="center" gap={8}>
             <ApiOutlined style={{ color: token.colorTextSecondary }} />
             <div>
               <Text>Gemini AI</Text>
               <div>
                 {geminiKeyConfigured
                   ? <Tag color="success" icon={<CheckCircleOutlined />}>Connected</Tag>
                   : <Tag color="default">Not connected</Tag>}
               </div>
             </div>
           </Flex>
           {geminiKeyConfigured
             ? <Button danger size="small" icon={<DisconnectOutlined />} onClick={handleDisconnectGemini}>Disconnect</Button>
             : <Button type="primary" size="small" onClick={() => setGeminiModalOpen(true)}>Connect</Button>}
         </Flex>
       </Card>
       ```
    8. Add Modal before the closing `</Flex>`:
       ```jsx
       <Modal
         title="Connect Gemini AI"
         open={geminiModalOpen}
         onCancel={() => { setGeminiModalOpen(false); setGeminiKey(''); }}
         onOk={handleConnectGemini}
         okText="Save"
         confirmLoading={geminiSaving}
         okButtonProps={{ disabled: !geminiKey.trim() }}
       >
         <Input.Password
           placeholder="Enter your Gemini API key"
           value={geminiKey}
           onChange={(e) => setGeminiKey(e.target.value)}
           style={{ marginTop: 8 }}
         />
         <Text type="secondary" style={{ display: 'block', marginTop: 8, fontSize: 12 }}>
           Get your API key at{' '}
           <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">
             aistudio.google.com
           </a>
           . Your key is encrypted and stored securely — never shared.
         </Text>
       </Modal>
       ```

- [x] Task 14: Replace `ReceiptCapture.jsx` — real API, `onExtracted` prop
  - File: `hemat/src/features/transactions/components/ReceiptCapture.jsx`
  - Action: Full rewrite. Remove all Redux dispatch and transactionApi imports (no longer saves). Key structure:
    ```jsx
    import { useState, useRef } from 'react';
    import { useSelector } from 'react-redux';
    import { Button, message, Modal, Alert } from 'antd';
    import { CameraOutlined, LoadingOutlined } from '@ant-design/icons';
    import { receiptApi } from '@/shared/services/receiptApi';

    export function ReceiptCapture({ onExtracted }) {
      const geminiKeyConfigured = useSelector(state => state.profile.geminiKeyConfigured);
      const [isModalOpen, setIsModalOpen] = useState(false);
      const [isProcessing, setIsProcessing] = useState(false);
      const [imagePreview, setImagePreview] = useState(null);
      const [selectedFile, setSelectedFile] = useState(null);
      const fileInputRef = useRef(null);

      const handleFileSelect = (event) => {
        const file = event.target.files?.[0];
        if (file) {
          setSelectedFile(file);
          const reader = new FileReader();
          reader.onload = (e) => setImagePreview(e.target?.result);
          reader.readAsDataURL(file);
        }
      };

      const processReceipt = async () => {
        if (!selectedFile) { message.error('Please select an image first'); return; }
        setIsProcessing(true);
        try {
          const data = await receiptApi.scan(selectedFile);
          onExtracted(data);
          handleClose();
          message.success('Receipt scanned — check the form below'); // F5
        } catch (err) {
          message.error(err.message || 'Failed to scan receipt');
        } finally {
          setIsProcessing(false);
        }
      };

      const handleClose = () => {
        setIsModalOpen(false);
        setImagePreview(null);
        setSelectedFile(null);
      };

      // If no Gemini key — show prompt only, no upload UI
      if (!geminiKeyConfigured) {
        return (
          <Alert
            type="info"
            message="Connect Gemini AI in Profile > Integrations to enable receipt scanning"
            showIcon
          />
        );
      }

      return (
        <>
          <Button type="primary" icon={<CameraOutlined />} onClick={() => setIsModalOpen(true)} size="large" block>
            Scan Receipt
          </Button>
          <Modal title="Scan Receipt" open={isModalOpen} onCancel={handleClose} footer={null} width={400}>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              ref={fileInputRef}
              onChange={handleFileSelect}
              style={{ display: 'none' }}
            />
            {imagePreview ? (
              <div style={{ textAlign: 'center', marginBottom: 16 }}>
                <img src={imagePreview} alt="Receipt" style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }} />
              </div>
            ) : (
              <div
                style={{ textAlign: 'center', padding: 32, marginBottom: 16, cursor: 'pointer', border: '1px dashed #d9d9d9', borderRadius: 8 }}
                onClick={() => fileInputRef.current?.click()}
              >
                <CameraOutlined style={{ fontSize: 48, color: '#999' }} />
                <div style={{ marginTop: 8, color: '#999' }}>Tap to capture or select image</div>
              </div>
            )}
            <Button type="primary" block onClick={processReceipt} disabled={!selectedFile} loading={isProcessing}>
              {isProcessing ? 'Processing...' : 'Process Receipt'}
            </Button>
          </Modal>
        </>
      );
    }

    export default ReceiptCapture;
    ```

- [x] Task 15: Update `AddTransaction.jsx` — callback, pre-fill, yellow warnings
  - File: `hemat/src/features/transactions/components/AddTransaction.jsx`
  - Action:
    1. Add to antd imports: `Alert`
    2. Add state: `const [extractedConfidence, setExtractedConfidence] = useState(null)`
    3. Add `handleExtracted` callback:
       ```js
       const handleExtracted = (data) => {
         form.setFieldsValue({
           amount: data.total,
           date: data.date || today,
           notes: data.merchant || '',
           items: (data.items || []).map(i => ({
             name: i.name,
             qty: i.qty,
             unitPrice: i.unitPrice,
           })),
         });
         if (data.items?.length) {
           const total = data.items.reduce((sum, i) => sum + (i.qty || 1) * (i.unitPrice || 0), 0);
           setItemsTotal(total > 0 ? total : null);
         }
         setExtractedConfidence(data.confidence || null);
       };
       ```
    4. Add uncertainty helper (place near top of component body):
       ```js
       const isUncertain = (field) => extractedConfidence && (extractedConfidence[field] ?? 1) < 0.8;
       ```
    5. Pass callback to ReceiptCapture:
       ```jsx
       children: <ReceiptCapture onExtracted={handleExtracted} />,
       ```
    6. Add `validateStatus` and `extra` to Amount, Date, Notes `Form.Item`s:
       - Amount: `validateStatus={isUncertain('total') ? 'warning' : ''}` and `extra={isUncertain('total') ? 'Extracted value — please verify' : undefined}`
       - Date: same with `'date'`
       - Notes: same with `'merchant'`
    7. Above `<Form.List name="items">`, add warning banner:
       ```jsx
       {extractedConfidence?.items?.some(i =>
         (i.name ?? 1) < 0.8 || (i.qty ?? 1) < 0.8 || (i.unitPrice ?? 1) < 0.8
       ) && (
         <Alert
           type="warning"
           message="Some line items may be inaccurate — please review"
           showIcon
           style={{ marginBottom: 8 }}
         />
       )}
       ```

### Acceptance Criteria

- [x] AC 1: Given user has no Gemini key configured, when they open the "Scan Receipt" panel in AddTransaction, then they see an informational alert prompting to connect Gemini in Profile — no file picker is shown.

- [x] AC 2: Given user navigates to Profile, when they scroll to the Integrations card, then they see a "Gemini AI" row with "Not connected" tag and a "Connect" button.

- [x] AC 3: Given user clicks "Connect", when the modal opens, then they see a password-style API key input, a link to aistudio.google.com, and a "Save" button (disabled until input is non-empty).

- [x] AC 4: Given user enters a valid Gemini API key and clicks Save, when the API call succeeds, then the Integrations card shows a green "Connected" tag and the modal closes.

- [x] AC 5: Given user is connected, when they open Scan Receipt, then the camera/file picker UI is shown (not the alert).

- [x] AC 6: Given user selects a receipt image and taps "Process Receipt", when the backend returns successfully, then: (a) the modal closes, (b) the AddTransaction form fields (amount, date, notes, line items) are pre-filled, (c) toast reads "Receipt scanned — check the form below".

- [x] AC 7: Given a field's confidence is < 0.8, when the form is pre-filled, then that Form.Item renders with yellow `validateStatus="warning"` and "Extracted value — please verify" hint.

- [x] AC 8: Given any line item's confidence is < 0.8, when the form is pre-filled, then a yellow Alert banner appears above the items list.

- [x] AC 9: Given user reviews the pre-filled form, selects a category, and submits, then the transaction is saved exactly as in the normal manual flow.

- [x] AC 10: Given user clicks "Disconnect" on the Integrations card, when the API call succeeds, then status returns to "Not connected" and the key is cleared from the DB.

- [x] AC 11: Given the backend has no `GEMINI_ENCRYPTION_KEY` env var, when the server starts, then startup fails immediately with a clear error message.

- [x] AC 12: Given the user's Gemini key is invalid, when scan is triggered, then the frontend shows "Invalid Gemini API key. Please update your key in Profile > Integrations."

- [x] AC 13: Given the user's Gemini quota is exceeded, when scan is triggered, then the frontend shows "Gemini API quota exceeded. Please check your usage limits."

- [x] AC 14: Given the uploaded image exceeds 3.5MB, when scan is triggered, then the backend returns "Image too large. Please use a photo under 3.5MB." and the form is not pre-filled.

## Additional Context

### Dependencies

- `@google/generative-ai` — NEW, must be installed in `hemat-api/` (`npm install @google/generative-ai`)
- `multer` — already in `hemat-api/package.json` (v2.1.1)
- `crypto` — Node built-in, no install needed
- No new frontend packages required

### Testing Strategy

No test framework — manual testing against ACs:

1. Start server without `GEMINI_ENCRYPTION_KEY` → verify startup error (AC 11)
2. Profile > Integrations: Connect with a real Gemini API key → verify "Connected" badge (AC 4)
3. AddTransaction > Scan Receipt: verify file picker shows (AC 5)
4. Select a receipt photo → Process → verify form pre-fills, toast is correct (AC 6)
5. Verify uncertain fields show yellow warnings (AC 7, 8)
6. Submit pre-filled form → verify transaction saved in list (AC 9)
7. Profile > Disconnect → verify "Not connected" (AC 10)
8. Scan Receipt with no key → verify alert prompt (AC 1)
9. Connect with invalid key → scan → verify error message (AC 12)
10. Upload image > 3.5MB → verify size error toast (AC 14)

### Notes

- **Encryption key setup**: Add `GEMINI_ENCRYPTION_KEY=<64-char-hex>` to `hemat-api/.env`. Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- **`ReceiptCapture` no longer needs Redux dispatch**: All `addTransaction`, `updateWallet`, `transactionApi` imports removed — component is now a pure capture+scan widget.
- **Collapse does not auto-close**: After scan, the Collapse panel stays open but the modal inside closes. User sees the "check the form below" toast and scrolls down. Full Collapse auto-close (lifting `activeKey` to `AddTransaction`) is a future polish item.
- **`geminiKeyConfigured` source**: Loaded via `GET /api/v1/profile` in `useLoadData` — no change to `GET /api/v1/auth/me` needed.
- **Gemini response JSON stripping**: Some Gemini responses wrap JSON in markdown code fences despite "no markdown" instruction. The service strips ` ```json ` fences before `JSON.parse()` as a defensive measure.
