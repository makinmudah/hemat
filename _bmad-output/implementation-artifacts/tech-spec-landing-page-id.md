---
title: 'Landing Page (Bahasa Indonesia)'
slug: 'landing-page-id'
created: '2026-03-06'
status: 'Completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['React 18', 'React Router v5', 'Ant Design 5', 'Redux Toolkit', 'Vite']
files_to_modify:
  - 'hemat/src/App.jsx'
  - 'hemat/src/features/auth/components/Login.jsx'
files_to_create:
  - 'hemat/src/features/auth/components/LandingPage.jsx'
code_patterns:
  - 'Ant Design theme tokens via antdTheme.useToken() — never hardcode bg/text colors'
  - 'React Router v5: useHistory, Switch, Route, Redirect, BrowserRouter as Router'
  - 'Redux: useDispatch + useSelector'
  - 'Feature-based folder structure under src/features/'
test_patterns: []
---

# Tech-Spec: Landing Page (Bahasa Indonesia)

**Created:** 2026-03-06

## Overview

### Problem Statement

Unauthenticated users hit a bare-minimum login screen with no value proposition. New users have zero context about what hemat does or why they should sign up.

### Solution

Add a dedicated landing page at `/` (hero + 3 feature cards + CTAs in Bahasa Indonesia), move the login action to `/login`, and update `AuthGate` routing so unauthenticated users at `/` see the landing page, unauthenticated users at `/login` see the login screen, authenticated users go directly to the Dashboard, and any other unauthenticated URL (e.g. `/profile` after logout) redirects to `/`.

### Scope

**In Scope:**
- `LandingPage.jsx` — Hero section, 3 feature cards (outcome-first copy in Bahasa Indonesia), secondary CTA ("Pelajari fitur") that scrolls to features section via `id="fitur"`, primary CTA "Masuk dengan Google" linking to `/login`
- Ant Design dark/light theme support using existing design tokens
- `/login` route wrapping existing `Login.jsx` — add back link to `/`
- `AuthGate` routing update: unauthenticated `<Router>` with `<Switch>`: `/login` → Login, `/` → LandingPage, `*` → `<Redirect to="/" />`
- Logout redirect handled automatically by the AuthGate `<Redirect to="/" />` catch-all — no Profile.jsx routing change needed

**Out of Scope:**
- Real screenshots or mockup images
- Social proof stats / user counts
- Footer with external links
- Animations / video backgrounds

## Context for Development

### Codebase Patterns

- **Theme tokens**: Use `const { token } = antdTheme.useToken()` for ALL colors. Never hardcode bg/text colors — they are algorithm-driven for dark/light mode. Brand primary is `#0d9488` (teal). Use `token.colorBgLayout`, `token.colorBgContainer`, `token.colorText`, `token.colorTextSecondary`, `token.colorPrimary`, `token.colorBorderSecondary`.
- **React Router v5**: Use `Switch`, `Route`, `Redirect` from `react-router-dom`. `BrowserRouter` is already imported as `Router` in `App.jsx`.
- **Router ownership**: `<Router>` lives only inside `AuthenticatedApp`. The unauthenticated branch in `AuthGate` currently has no Router — a new wrapping `<Router>` must be added to the unauthenticated branch.
- **Redux auth actions**: `setAuthenticated`, `setUnauthenticated` from `store/slices/authSlice`.
- **Component location**: New component goes in `src/features/auth/components/LandingPage.jsx` — same folder as `Login.jsx`.
- **Ant Design components**: `Button`, `Typography`, `Card`, `Row`, `Col`, `theme as antdTheme` from `antd`. Icons from `@ant-design/icons`.
- **No test framework** in the project — no tests required.

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `hemat/src/App.jsx` | `AuthGate` function (lines ~420–458) — unauthenticated branch to replace |
| `hemat/src/features/auth/components/Login.jsx` | Current login component — add back link |
| `hemat/src/shared/theme/tokens.js` | Brand tokens — primary `#0d9488`, `borderRadius: 8`, `borderRadiusLG: 12`, font Inter |
| `hemat/src/store/slices/authSlice.js` | `setUnauthenticated` action reference |

### Technical Decisions

- **3 feature cards**: cleaner grid, faster scan, matches target user who wants simplicity
- **Outcome-first copy**: cards lead with user benefit sentence, not feature label
- **`id="fitur"`** on features section: required for secondary CTA smooth-scroll (`href="#fitur"`)
- **Back link on `/login`**: plain `href="/"` — Login renders inside the unauthenticated Router so link works
- **Logout handled by `<Redirect to="/" />`** in unauthenticated Router catch-all — no Profile.jsx change needed. When `setUnauthenticated()` is dispatched, AuthGate re-renders with the unauthenticated Router, which reads the current URL (e.g. `/profile`) and the catch-all Redirect takes the user to `/` (LandingPage).
- **DO NOT** add bg/text color tokens to `themeTokens` — the comment in `tokens.js` explicitly warns against it.

## Implementation Plan

### Tasks

- [x] Task 1: Create `LandingPage.jsx`
  - File: `hemat/src/features/auth/components/LandingPage.jsx`
  - Action: Create new component. Full content:
    - **Hero section**: App name "hemat" as large heading, tagline "Kendalikan keuanganmu", sub-tagline "Catat pengeluaran, pantau budget, dan hemat lebih banyak — langsung dari genggamanmu.", two buttons: primary `<Button type="primary" size="large" href="/login">Masuk dengan Google</Button>` and default `<Button size="large" href="#fitur">Pelajari fitur</Button>`
    - **Features section**: `<section id="fitur">` containing an Ant Design `<Row gutter={[24, 24]}>` with 3 `<Col xs={24} sm={8}>` columns, each containing a `<Card>`:
      1. Icon `WalletOutlined`, title **"Tahu ke mana uangmu pergi"**, description *"Catat setiap pengeluaran dan pemasukan di berbagai dompet — tunai, bank, atau e-wallet."*
      2. Icon `BellOutlined`, title **"Jangan sampai over budget"**, description *"Atur batas kategori dan terima notifikasi sebelum anggaran habis."*
      3. Icon `WifiOutlined`, title **"Kerja tanpa internet"**, description *"Semua fitur tetap bisa dipakai saat offline — data otomatis tersinkron saat kembali online."*
    - All colors via `const { token } = antdTheme.useToken()` — use `token.colorBgLayout` for page background, `token.colorText` for headings, `token.colorTextSecondary` for sub-text.
    - Max content width: 960px, centered with `margin: '0 auto'`, `padding: 24`
  - Notes: No router hooks needed — this is a pure display component. `href="/login"` and `href="#fitur"` are plain HTML anchor hrefs, no `<Link>` required.

- [x] Task 2: Update `AuthGate` in `App.jsx`
  - File: `hemat/src/App.jsx`
  - Action: Replace the unauthenticated branch of `AuthGate` (currently `return <Login />`) with:
    ```jsx
    return (
      <Router>
        <Switch>
          <Route exact path="/login" component={Login} />
          <Route exact path="/" component={LandingPage} />
          <Redirect to="/" />
        </Switch>
      </Router>
    );
    ```
  - Also add import at top of file: `import LandingPage from "./features/auth/components/LandingPage";`
  - Notes: `Router` (`BrowserRouter`) and `Switch`, `Route`, `Redirect` are already imported in `App.jsx`. The `<Redirect to="/" />` catch-all handles post-logout redirect automatically.

- [x] Task 3: Update `Login.jsx` — add back link
  - File: `hemat/src/features/auth/components/Login.jsx`
  - Action: Add a back link above the title. Import `ArrowLeftOutlined` from `@ant-design/icons`. Add:
    ```jsx
    <a
      href="/"
      style={{ color: token.colorTextSecondary, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
    >
      <ArrowLeftOutlined /> Kembali ke beranda
    </a>
    ```
    Place it as the first child inside the page container `<div>`, before the `<h1>hemat</h1>`.
  - Notes: Plain `href="/"` is fine — Login renders inside the unauthenticated Router from Task 2.

### Acceptance Criteria

- [ ] AC 1: Given an unauthenticated user visits `/`, when the page loads, then the landing page is displayed with the hero section (heading "Kendalikan keuanganmu"), 3 feature cards, and both CTAs visible.

- [ ] AC 2: Given an unauthenticated user is on the landing page, when they click "Masuk dengan Google", then they are navigated to `/login` showing the login screen.

- [ ] AC 3: Given an unauthenticated user is on `/login`, when they click "Kembali ke beranda", then they are taken back to `/` showing the landing page.

- [ ] AC 4: Given an unauthenticated user is on the landing page, when they click "Pelajari fitur", then the page smoothly scrolls to the features section (the 3 cards).

- [ ] AC 5: Given an authenticated user visits `/`, when the app loads, then they see the Dashboard (not the landing page).

- [ ] AC 6: Given an authenticated user clicks "Sign Out" on the Profile page, when logout completes, then the landing page is displayed at `/`.

- [ ] AC 7: Given the device is in dark mode, when the landing page is viewed, then all colors adapt correctly using Ant Design dark algorithm (no hardcoded colors visible in light-on-dark or dark-on-light mismatches).

- [ ] AC 8: Given an unauthenticated user navigates directly to `/profile` (e.g. typed in address bar), when the page loads, then they are redirected to `/` and see the landing page.

## Additional Context

### Dependencies

- No new npm packages required — all needed components (`Card`, `Row`, `Col`, `Button`, `Typography`) are in existing `antd` dependency. Icons (`WalletOutlined`, `BellOutlined`, `WifiOutlined`, `ArrowLeftOutlined`) are in existing `@ant-design/icons`.

### Testing Strategy

No existing test framework in the project — manual testing against ACs is sufficient.

**Manual test steps:**
1. Open app while unauthenticated → verify landing page at `/`
2. Click "Pelajari fitur" → verify smooth scroll to feature cards
3. Click "Masuk dengan Google" → verify navigation to `/login`
4. On `/login`, click "Kembali ke beranda" → verify back to `/`
5. Log in → verify Dashboard loads, not landing page
6. Go to Profile → click "Sign Out" → verify landing page appears at `/`
7. Navigate directly to `/profile` while unauthenticated → verify redirect to `/`
8. Toggle dark mode on the login page → verify landing page also adapts correctly

### Notes

- The `ThemeToggle` component is not included in the landing page or login page — this is intentional to keep the unauthenticated experience simple. If needed in future, it can be added as a small icon in the top-right corner.
- The `WifiOutlined` icon represents offline capability — alternative: `CloudOutlined` or `DisconnectOutlined` if a "no wifi" metaphor is preferred.
- The secondary CTA `href="#fitur"` relies on the browser's native smooth scroll. If the project needs explicit smooth scroll behavior, add `scroll-behavior: smooth` to the root CSS (already may exist — check `index.css`).
