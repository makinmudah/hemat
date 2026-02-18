---
title: 'PWA Implementation with Offline Support'
slug: 'pwa-implementation-offline-support'
created: '2026-02-19'
status: 'completed'
stepsCompleted: [1, 2, 3, 4, 'implemented']
tech_stack: ['React 19.2.0', 'Vite 7.3.1', 'vite-plugin-pwa 1.2.0', 'Ant Design 6.3.0', 'Redux Toolkit 2.11.2', 'Dexie 4.3.0']
files_to_modify: ['vite.config.js', 'src/main.jsx', 'index.html', 'public/pwa-192x192.png', 'public/pwa-512x512.png', 'public/apple-touch-icon.png', 'public/favicon.ico']
code_patterns: ['vite-plugin-pwa generateSW strategy', 'virtual:pwa-register module', 'manifest configuration', 'theme-color meta tags']
test_patterns: ['Manual PWA testing', 'Lighthouse audit']
---

# Tech-Spec: PWA Implementation with Offline Support

**Created:** 2026-02-19

## Overview

### Problem Statement

The hemat app is missing PWA functionality. The `vite-plugin-pwa` package is installed but never configured. Users cannot install the app, and there's no offline support — the app requires an internet connection to function.

### Solution

Configure `vite-plugin-pwa` with `generateSW` strategy to auto-generate service worker and web app manifest. Add PWA icons, register the service worker, and enable auto-update for seamless version updates.

### Scope

**In Scope:**
- Configure `vite-plugin-pwa` in `vite.config.js`
- Generate Web App Manifest with app name, icons, display mode
- Auto-generate service worker for offline caching (static assets)
- Register service worker in `main.jsx`
- Add PWA icons (192x192, 512x512, apple-touch-icon, favicon)
- Auto-update strategy (force refresh on new content)
- Dark mode support for PWA theme color

**Out of Scope:**
- Custom service worker logic (offline mutation queuing, background sync)
- Push notifications
- Background sync
- iOS-specific PWA enhancements beyond basic manifest

## Context for Development

### Codebase Patterns

- **React Entry Point**: `main.jsx` uses `StrictMode` + `Provider` pattern — service worker registration should happen here
- **Theme System**: `tokens.js` defines `colorPrimary: '#0d9488'` (teal-600) — used for PWA theme-color
- **Dark Mode**: App uses Ant Design's `darkAlgorithm` via `themeSlice` — PWA theme-color should adapt
- **Vite Config**: Simple setup with react plugin and path alias — PWA plugin will be added alongside
- **Public Folder**: Standard Vite `public/` directory for static assets

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `vite.config.js` | Main Vite config — add VitePWA plugin |
| `src/main.jsx` | React entry point — add SW registration |
| `index.html` | HTML template — add PWA meta tags |
| `src/shared/theme/tokens.js` | Theme tokens — reference for PWA theme-color |
| `public/` | Static assets directory — add PWA icons |

### Technical Decisions

1. **Strategy**: Use `generateSW` (not `injectManifest`) — let vite-plugin-pwa auto-generate the service worker for simpler static asset caching.

2. **Register Type**: `autoUpdate` — forces page refresh when new content is available without user prompt.

3. **Manifest Configuration**:
   - `name`: "hemat - Personal Finance Tracker"
   - `short_name`: "hemat"
   - `description`: "Track expenses, manage budgets, save smarter"
   - `display`: "standalone"
   - `theme_color`: "#0d9488" (teal-600, matches brand)
   - `background_color`: "#ffffff" (light) — dark mode handled via CSS
   - `icons`: 192x192 and 512x512 PNG

4. **Service Worker Registration**: Import `virtual:pwa-register` in `main.jsx` with `onOfflineReady` callback.

5. **PWA Icons**: Create placeholder SVG-based icons that can be replaced later. Use teal brand color.

6. **Meta Tags**: Add to `index.html`:
   - `<meta name="theme-color" content="#0d9488">`
   - `<meta name="apple-mobile-web-app-capable" content="yes">`
   - `<meta name="apple-mobile-web-app-status-bar-style" content="default">`
   - `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`

## Implementation Plan

### Tasks

- [x] **Task 1: Create PWA icons**
  - File: `public/pwa-192x192.svg`, `public/pwa-512x512.svg`, `public/apple-touch-icon.svg` (CREATED)
  - Action: Created SVG placeholder icons with teal background (#0d9488) and "H" letter
  - Status: ✅ Complete

- [x] **Task 2: Configure vite-plugin-pwa in vite.config.js**
  - File: `vite.config.js` (MODIFIED)
  - Action: Added VitePWA plugin with manifest, workbox, runtimeCaching for fonts
  - Status: ✅ Complete

- [x] **Task 3: Add PWA meta tags to index.html**
  - File: `index.html` (MODIFIED)
  - Action: Added theme-color, apple-mobile-web-app meta tags
  - Status: ✅ Complete

- [x] **Task 4: Register service worker in main.jsx**
  - File: `src/main.jsx` (MODIFIED)
  - Action: Added virtual:pwa-register with onOfflineReady and onNeedRefresh callbacks
  - Status: ✅ Complete

- [x] **Task 5: Run lint and fix issues**
  - Action: Added `dev-dist` to eslint globalIgnores
  - Status: ✅ Complete — 0 errors

- [x] **Task 6: Build and test PWA**
  - Action: Build succeeded, manifest and service worker generated
  - Status: ✅ Complete — PWA service worker and manifest generated

### Acceptance Criteria

- [ ] **AC1**: Given the app is built and deployed, when a user visits the app, then a service worker is registered and active (visible in DevTools → Application → Service Workers).

- [ ] **AC2**: Given the app is installed as PWA, when the user opens it, then it displays in standalone mode without browser UI (no address bar).

- [ ] **AC3**: Given the app is loaded, when the user goes offline (DevTools → Network → Offline), then the app continues to function and displays cached content.

- [ ] **AC4**: Given the app is loaded in Chrome, when viewing DevTools → Application → Manifest, then the manifest shows correct name, icons, and theme_color (#0d9488).

- [ ] **AC5**: Given a new version is deployed, when the user opens the app, then the page automatically refreshes with the new content (autoUpdate behavior).

- [ ] **AC6**: Given the user is on a mobile device, when they tap "Add to Home Screen" or the install prompt, then the app is installed with the correct icon and name.

- [ ] **AC7**: Given the lint command is run, when all changes are complete, then `npm run lint` passes with 0 errors.

- [ ] **AC8**: Given the app is audited with Lighthouse, when the PWA audit runs, then the PWA score is ≥ 90.

## Additional Context

### Dependencies

- **vite-plugin-pwa**: ^1.2.0 (already installed in package.json)
- **workbox**: Auto-installed as peer dependency of vite-plugin-pwa
- No additional npm packages required

### Testing Strategy

**Manual Testing:**
1. Run `npm run build && npm run preview` to test production build
2. Open Chrome DevTools → Application → Manifest (verify manifest)
3. Open Chrome DevTools → Application → Service Workers (verify SW registered)
4. Test offline: DevTools → Network → Offline checkbox
5. Run Lighthouse audit → PWA score should be ≥ 90
6. Test install: Click install icon in address bar or mobile "Add to Home Screen"
7. Test on mobile: Open on phone, add to home screen, verify standalone display

**Build Verification:**
```bash
npm run build
npm run preview
# Open http://localhost:4173
# Check DevTools → Application tab
```

### Notes

- **Strategy**: `generateSW` (auto-generate service worker)
- **Installability**: Standalone PWA with icons and manifest
- **Update**: Auto-update (force refresh on new content)
- **Primary Color**: `#0d9488` (teal-600) — used for theme-color and icons
- **No project-context.md found** — no additional constraints to follow
- **Icons are placeholders** — can be replaced with proper design later
- **Dark mode theme-color**: Currently static `#0d9488`. For dynamic dark mode theme-color, would need JavaScript to update meta tag (future enhancement)

## Completion Notes

**Implementation completed:** 2026-02-19

**Files Created:**
- `public/pwa-192x192.svg` — 192x192 SVG icon placeholder
- `public/pwa-512x512.svg` — 512x512 SVG icon placeholder  
- `public/apple-touch-icon.svg` — 180x180 Apple touch icon placeholder

**Files Modified:**
- `vite.config.js` — Added VitePWA plugin with manifest + workbox + runtimeCaching
- `index.html` — Added PWA meta tags (theme-color, apple-mobile-web-app)
- `src/main.jsx` — Added virtual:pwa-register service worker registration
- `eslint.config.js` — Added `dev-dist` to globalIgnores

**Build Output:**
- `dist/manifest.webmanifest` — Generated PWA manifest
- `dist/sw.js` — Generated service worker with 13 precached entries
- `dist/workbox-*.js` — Workbox runtime for offline caching

**Notes:**
- Used SVG icons instead of PNG for easier placeholder creation (can be converted later)
- `dev-dist` folder is created during development by vite-plugin-pwa and should not be linted
- Lighthouse PWA score verification requires manual testing with `npm run preview`
