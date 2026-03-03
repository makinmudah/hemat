# Story 9.1: Ant Design Theme Customization

Status: done

## Story

As a developer,
I want to configure a custom Ant Design theme with a new color palette, border-radius, and typography via ConfigProvider,
so that the app has a distinctive, polished visual identity that all components inherit automatically.

## Acceptance Criteria

1. **AC1** — A `shared/theme/tokens.js` file exports a single `themeTokens` object containing at minimum: `colorPrimary`, `borderRadius`, `fontFamily`, and `fontSize` custom values.
2. **AC2** — `App.jsx` wraps `AppLayout` (and therefore the entire app) in Ant Design `<ConfigProvider theme={{ token: themeTokens }}>`.
3. **AC3** — The existing `index.css` Vite default styles (dark background `#242424`, white text, blue link colors) are replaced with clean, neutral light-mode defaults that do not conflict with Ant Design's theme.
4. **AC4** — All existing routes and components continue to render without visual breakage or console errors after the theme is applied.
5. **AC5** — `npm run lint` passes with zero errors after all changes.
6. **AC6** — Theme tokens are defined in ONE place only (`shared/theme/tokens.js`) — no inline theme overrides scattered in components.

## Tasks / Subtasks

- [x] Task 1: Create `src/shared/theme/tokens.js` with custom theme tokens (AC: 1, 6)
  - [x] 1.1 — Create directory `src/shared/theme/` if it doesn't exist
  - [x] 1.2 — Define and export `themeTokens` object with: `colorPrimary` (teal/indigo palette), `borderRadius` (8), `fontFamily` (Inter or system-ui), `fontSize` (14)
  - [x] 1.3 — Add JSDoc comment documenting each token's purpose

- [x] Task 2: Wrap app in `ConfigProvider` with custom theme (AC: 2)
  - [x] 2.1 — Import `ConfigProvider` from `antd` and `themeTokens` from `@/shared/theme/tokens` in `App.jsx`
  - [x] 2.2 — Wrap the `<Router>` inside `<ConfigProvider theme={{ token: themeTokens }}>` in the `App` component
  - [x] 2.3 — Verify `ConfigProvider` is the outermost wrapper (inside `Provider` from Redux, outside `Router`)

- [x] Task 3: Clean up `index.css` Vite defaults (AC: 3)
  - [x] 3.1 — Remove or replace the dark `background-color: #242424` and white `color` on `:root`
  - [x] 3.2 — Remove the `color-scheme: light dark` declaration that forces dark mode
  - [x] 3.3 — Set clean body defaults: `margin: 0`, `min-height: 100vh`, `background-color: #f5f5f5` (light neutral)
  - [x] 3.4 — Remove opinionated `button`, `h1`, `a` default overrides that fight with Ant Design styles

- [x] Task 4: Verify no regressions (AC: 4, 5)
  - [x] 4.1 — Run `npm run lint` and fix any issues
  - [x] 4.2 — Visually verify (via code inspection) that Dashboard, TransactionList, WalletList, CategoryList, Insights components still render with their Ant Design components intact
  - [x] 4.3 — Confirm no `undefined` or `null` theme token references exist

## Dev Notes

### Project Stack (Confirmed)
- **Framework**: React 19 + Vite 7 (NOT CRA — architecture doc is outdated on this point)
- **UI**: Ant Design v6.3.0 — uses `ConfigProvider` with `theme.token` for global token overrides
- **State**: Redux Toolkit 2.x — store in `src/store/index.js`
- **Routing**: React Router v5.3.4 — `BrowserRouter`, `Switch`, `Route`, `useHistory`, `useLocation`
- **Build**: Vite ESM — `@/` alias resolves to `src/` (configured in `vite.config.js`)
- **Lint**: ESLint v9 flat config — `eslint.config.js` with `no-unused-vars` rule (ignore UPPER_CASE pattern)

### Ant Design v6 Theme System
- Use `<ConfigProvider theme={{ token: { ...themeTokens } }}>` — NOT `theme.customize` (v5 API)
- Token overrides at `theme.token` level apply globally to ALL antd components
- Available global tokens: `colorPrimary`, `colorSuccess`, `colorWarning`, `colorError`, `borderRadius`, `fontFamily`, `fontSize`, `colorBgBase`, `colorTextBase`, etc.
- Do NOT use `theme.components` for this story — that's component-level overrides (out of scope)
- Do NOT use `theme.algorithm` yet — that is for dark mode (Story 9.2)
- Reference: https://ant.design/docs/react/customize-theme

### Current `App.jsx` Structure (Must Preserve)
```
App()
  ├── useLoadData()          ← loads DB → Redux on mount
  ├── useBudgetAlerts()      ← watches transactions/categories, fires antd notification
  └── <ConfigProvider theme={{ token: themeTokens }}>   ← NEW wrapper
        └── <Router>
              └── <AppLayout />
                    ├── <Content>  ← routes (Switch)
                    └── <BottomNav>
```
- `ConfigProvider` wraps `<Router>` inside `App()` — this ensures antd `notification` API (used by `useBudgetAlerts`) also picks up theme tokens
- Do NOT move `useLoadData` or `useBudgetAlerts` — they must stay in `App()`

### `index.css` Current Issues
The current `index.css` is the Vite scaffolding default — it sets a dark background (`#242424`) and white text on `:root`. This fights with Ant Design's default light theme and causes visual inconsistencies. It must be cleaned up as part of this story.

**Keep:** `font-synthesis`, `text-rendering`, `-webkit-font-smoothing` (performance/rendering quality)
**Keep:** `min-width: 320px` on body (mobile minimum)
**Remove:** `color-scheme: light dark`, `color: rgba(255,255,255,0.87)`, `background-color: #242424`, opinionated `button`/`a`/`h1` overrides

### Recommended Color Palette
Use a **teal-green** primary to differentiate from the default Ant Design blue — fits a finance/savings app:
- `colorPrimary`: `'#0d9488'` (Tailwind teal-600 equivalent — professional, trustworthy)
- Alternatively: `'#4f46e5'` (indigo) for a more modern fintech feel

### File Locations
| File | Action |
|------|--------|
| `src/shared/theme/tokens.js` | CREATE — new file |
| `src/App.jsx` | MODIFY — add ConfigProvider wrapper |
| `src/index.css` | MODIFY — strip Vite defaults |

### No New Dependencies
Ant Design's `ConfigProvider` is already installed (`antd@6.3.0`). No additional packages needed.

### ESLint Rules to Watch
- `no-unused-vars` — ensure all imports in `App.jsx` are used
- `react-hooks/rules-of-hooks` — do not call hooks conditionally
- `react-refresh/only-export-components` — only default export components from component files

### Testing Approach
This story has no automated test framework configured (no Vitest/Jest in `package.json`). Tests are via:
1. `npm run lint` — must pass with 0 errors
2. Code inspection — verify `ConfigProvider` wraps the app, `themeTokens` is imported correctly
3. The dev server can be started with `npm run dev` to visually verify if needed

### Project Structure Notes
- All new files must use ES module syntax (`export const`, `export default`) — project is `"type": "module"`
- Use `@/` absolute imports (e.g., `import themeTokens from '@/shared/theme/tokens'`)
- Feature folders: `src/features/`, shared code: `src/shared/`, store: `src/store/`
- New `src/shared/theme/` directory fits the existing `src/shared/` pattern (alongside `components/`, `hooks/`, `services/`, `utils/`)

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 9.1]
- [Source: _bmad-output/planning-artifacts/architecture.md#Phase 2 Architecture Updates - Theme & Dark Mode Architecture]
- [Source: _bmad-output/planning-artifacts/sprint-change-proposal-2026-02-18.md#Proposal B]
- [Source: hemat/src/App.jsx] — existing App structure
- [Source: hemat/src/index.css] — Vite defaults to replace
- [Source: hemat/vite.config.js] — `@/` alias configuration
- [Source: hemat/package.json] — antd@6.3.0 confirmed installed

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References
- Task 4.1: `npm run lint` → 0 errors, 0 warnings ✓
- Task 4.3: Node ESM import verification of `themeTokens` — all 4 required tokens present and non-null ✓
- Verified `ConfigProvider` wraps `<Router>` in `App.jsx` via grep ✓
- Verified `themeTokens` only defined in `tokens.js` and used only in `App.jsx` via grep ✓
- Verified `background-color: #242424` and `color-scheme: light dark` removed from `index.css` via grep ✓

### Completion Notes List
- Created `src/shared/theme/tokens.js` with design tokens (colorPrimary, colorSuccess, colorWarning, colorError, borderRadius, borderRadiusLG, fontSize, fontSizeLG, fontFamily, motionDurationMid, motionDurationSlow) — all fully JSDoc-documented
- Primary color set to `#0d9488` (teal-600) — professional finance app palette
- `App.jsx` updated: `ConfigProvider` wraps `<Router>`, preserving `useLoadData` and `useBudgetAlerts` hook positions
- `index.css` stripped of all Vite dark-mode defaults; now contains only browser resets and rendering quality hints
- Note: `BarChartOutlined` is imported and actively used in `ALL_NAV_ITEMS` (insights nav entry) — not removed
- No new npm dependencies required

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Extracted `componentTokens` (Layout.headerBg, Menu.itemBg) from inline `MobileLayout` override into `src/shared/theme/tokens.js` — AC6 now satisfied; all theme overrides in one place
- [H1 FIXED] Removed nested `<ConfigProvider theme={{ components: headerOverride }}>` from `MobileLayout`; `componentTokens` now wired at root `ConfigProvider` in `App()`
- [L1 FIXED] Changed `size={240}` → `width={240}` on hamburger `<Drawer>` — `size` only accepts `"default"|"large"` string enum

### File List
- `hemat/src/shared/theme/tokens.js` — CREATED; MODIFIED in code review (added `componentTokens` export)
- `hemat/src/App.jsx` — MODIFIED (ConfigProvider added; further modified in code review: nested ConfigProvider removed, `componentTokens` wired at root, `Drawer width` prop fixed)
- `hemat/src/index.css` — MODIFIED (Vite defaults stripped, clean reset applied)

### Change Log
- 2026-02-18: Story 9.1 implemented — Ant Design theme customization via ConfigProvider + tokens.js + index.css cleanup
- 2026-02-27: Code review — H1 fixed (AC6 violation: componentTokens extracted to tokens.js, nested ConfigProvider removed); L1 fixed (Drawer width prop); M2 completion notes corrected
