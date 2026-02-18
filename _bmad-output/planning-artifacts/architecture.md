---
stepsCompleted: [1, 2, 3, 4]
inputDocuments: ["/_bmad-output/planning-artifacts/prd.md"]
workflowType: 'architecture'
project_name: 'hemat'
user_name: 'Mas Dian'
date: '2026-02-18'
---

# Architecture Decision Document

_This document builds collaboratively through step-by-step discovery. Sections are appended as we work through each architectural decision together._

## Missing Architectural Aspects (Identified via Party Mode)

### High Priority

1. **Onboarding Flow**
   - Required for first-time users
   - Setup wizard for creating first wallet and category
   - Pre-populated demo data for immediate value

2. **Service Worker / Offline Strategy**
   - PWA offline-first implementation
   - Cache static assets and API responses
   - Queue mutations when offline

### Medium Priority

3. **Error Handling**
   - Global error boundaries
   - Retry logic for failed operations
   - User-friendly error messages

4. **Mock Data Centralization**
   - Dedicated mock data service layer
   - Not scattered in components

5. **Search & Filter**
   - Transaction search by date, amount, category

### Lower Priority (Post-MVP)

6. **Notifications**
   - Budget alerts
   - Streak reminders

7. **Export**
   - CSV/PDF export capability

8. **Monitoring**
   - Error tracking (Sentry)
   - Analytics implementation

---

*Technical stack remains unchanged: React + CRA + Ant Design + Redux + React Router v5*

## Project Context Analysis

### Requirements Overview

**Functional Requirements:**
- 16 total requirements (12 MVP + 4 Post-MVP)
- Core: Dashboard, Transactions, Rating, Wallets, Categories, Insights
- Data: Dummy data, Local persistence
- Navigation: Bottom nav, React Router v5

**Non-Functional Requirements:**
- Performance: < 3s load on 3G, < 500KB bundle
- Offline-first PWA
- WCAG Level A accessibility
- Google OAuth 2.0 security

### Scale & Complexity

| Aspect | Assessment |
|--------|------------|
| **Project complexity** | Medium |
| **Primary domain** | Web App (SPA + PWA) |
| **Cross-cutting concerns** | Offline sync, Auth, State management |
| **Estimated components** | 8-10 major components |

### Technical Constraints

- MVP: Dummy data, local storage only
- Post-MVP: MySQL + REST API
- Indonesian market: Currency format Rp 1.000.000, Gemini OCR

## Starter Template Evaluation

### Primary Technology Domain

Web Application (SPA + PWA) based on project requirements

### Technical Preferences (Already Defined)

| Category | Choice |
|----------|--------|
| Framework | React (create-react-app) |
| UI Library | Ant Design |
| State Management | Redux (Redux Toolkit) |
| Routing | React Router v5 |
| PWA | cra-template-pwa |

### Starter Option: create-react-app

**Initialization Command:**

```bash
npx create-react-app hemat --template cra-template-pwa
cd hemat
npm install antd @reduxjs/toolkit react-redux react-router-dom@5
```

**Architectural Decisions Provided:**

- **Build Tool**: Webpack (CRA default)
- **Language**: JavaScript (can add TypeScript)
- **Styling**: CSS Modules + Ant Design
- **Routing**: react-router-dom v5
- **State**: Redux Toolkit (to be configured)
- **PWA**: Service worker via cra-template-pwa

### Note on CRA Status

⚠️ **CRA Deprecated (Feb 2025)**: React team recommends Vite for new projects. However, for this project, we continue with CRA as per user preference. The app will still function - just without active maintenance.

---

*Technical stack remains unchanged: React + CRA + Ant Design + Redux + React Router v5*

## Core Architectural Decisions

### Data Architecture

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Local Storage** | IndexedDB | Larger capacity, structured data, better for PWA |
| **Library** | Dexie.js | Simplified IndexedDB wrapper, easier to use |

### Project Structure

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Organization** | Feature-based | `features/transactions/`, `features/wallets/` - scales better |

### Feature-Based Folder Structure

```
src/
├── features/
│   ├── transactions/      # Transaction-related code
│   │   ├── components/   # Transaction components
│   │   ├── store/        # Redux slice
│   │   └── index.js      # exports
│   ├── wallets/          # Wallet-related code
│   ├── categories/       # Category-related code
│   ├── insights/         # Insights-related code
│   └── auth/             # Auth-related code
├── shared/
│   ├── components/       # Reusable components
│   ├── hooks/           # Custom hooks
│   ├── services/         # API services, IndexedDB
│   └── utils/            # Utility functions
├── App.js
└── index.js
```

---

**Decisions Summary:**

- ✅ IndexedDB (via Dexie.js) for data persistence
- ✅ Feature-based project structure
- ✅ Ant Design Form for forms
- ✅ Ant Design Grid for layouts
- ✅ One Redux slice per feature

### Component Architecture

| Component | Library |
|-----------|---------|
| **Forms** | Ant Design Form |
| **Layout** | Ant Design Grid (Row/Col) |
| **UI Components** | Ant Design (Card, List, Button, etc.) |

### Redux Store Structure

```
store/
├── index.js           # Store configuration
├── slices/
│   ├── transactionsSlice.js
│   ├── walletsSlice.js
│   ├── categoriesSlice.js
│   ├── notificationsSlice.js  # notification items array, unread count, mark-read actions
│   ├── profileSlice.js        # displayName, avatar, currencyPref, loaded from IndexedDB
│   └── themeSlice.js          # 'light' | 'dark', persisted via profileSlice
└── selectors/         # Memoized selectors
```

### API Layer (Post-MVP)

- REST API structure
- Error response format: `{ success: boolean, error: string, data: any }`

---

## Architecture Summary

### Complete Technical Stack

| Layer | Technology |
|-------|------------|
| **Framework** | React + CRA (PWA template) |
| **UI Library** | Ant Design |
| **State** | Redux Toolkit |
| **Routing** | React Router v5 |
| **Storage** | IndexedDB (Dexie.js) |
| **Auth** | Google OAuth 2.0 |
| **OCR** | Gemini API (Post-MVP) |

### Project Initialization

```bash
npx create-react-app hemat --template cra-template-pwa
cd hemat
npm install antd @reduxjs/toolkit react-redux react-router-dom@5 dexie
```

### Key Decisions Made

1. ✅ IndexedDB for local persistence (not localStorage)
2. ✅ Feature-based folder structure
3. ✅ Ant Design Form for all forms
4. ✅ Redux slice per feature
5. ✅ Service worker for PWA offline support

---

## Phase 2 Architecture Updates (Sprint Change 2026-02-18)

### IndexedDB Tables (Updated)

**OLD:** `transactions`, `wallets`, `categories`

**NEW:** `transactions`, `wallets`, `categories`, `notifications`, `userProfile`

| Table | Purpose |
|-------|---------|
| `notifications` | Stores notification records: id, type, message, read, createdAt |
| `userProfile` | Single-row store: displayName, avatar, currencyPref, theme, notificationPrefs |

### Routing (Updated)

| Route | Component | Notes |
|-------|-----------|-------|
| `/` | Dashboard | Home tab |
| `/add` | AddTransaction | Add tab |
| `/transactions` | TransactionList | Transactions tab |
| `/transactions/:id` | TransactionDetail | — |
| `/wallets` | WalletList | Via top menu |
| `/categories` | CategoryList | Via top menu |
| `/insights` | Insights | Via top menu |
| `/profile` | Profile | NEW — via top menu |

### Navigation Pattern (Updated)

**Bottom Nav (3 tabs — core frequent actions):**
- Home | Add | Transactions

**Top Header Menu (secondary screens):**
- Wallets | Categories | Insights | Profile

### Theme & Dark Mode Architecture

- Ant Design `ConfigProvider` wraps entire app in `App.jsx`
- Theme tokens defined in `shared/theme/tokens.js`
- `themeSlice` in Redux stores `'light' | 'dark'` preference
- Ant Design algorithms: `theme.defaultAlgorithm` (light) / `theme.darkAlgorithm` (dark)
- Theme preference persisted to `userProfile` IndexedDB table

---

**Architecture Document Updated — Phase 2**
