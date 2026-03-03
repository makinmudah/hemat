# Story 9.2: Dark Mode

Status: done

## Story

As a user,
I want to switch between light and dark mode,
so that I can use the app comfortably in any lighting condition.

## Acceptance Criteria

1. **AC1** — A `themeSlice.js` Redux slice exists in `src/store/slices/` with state shape `{ mode: 'light' | 'dark' }` and a `toggleTheme` action.
2. **AC2** — The Redux store (`src/store/index.js`) registers `themeSlice` under the key `theme`.
3. **AC3** — `App.jsx` reads `state.theme.mode` from Redux and passes the appropriate Ant Design algorithm (`theme.defaultAlgorithm` for light, `theme.darkAlgorithm` for dark) to `ConfigProvider`.
4. **AC4** — A `ThemeToggle` component (`src/shared/components/ThemeToggle.jsx`) renders a sun/moon icon button that dispatches `toggleTheme` on click.
5. **AC5** — `ThemeToggle` is rendered inside `AppLayout` in the top-right area of the screen (fixed position, above the bottom nav).
6. **AC6** — Switching mode is instantaneous — no page reload, no flicker.
7. **AC7** — The selected theme mode persists across page refreshes (stored in `localStorage` key `hemat-theme-mode`).
8. **AC8** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Create `themeSlice.js` with localStorage persistence (AC: 1, 7)
  - [x] 1.1 — Create `src/store/slices/themeSlice.js` using `createSlice`
  - [x] 1.2 — Initialize state by reading `localStorage.getItem('hemat-theme-mode')` — default to `'light'` if not set
  - [x] 1.3 — Add `toggleTheme` reducer: flips `'light'` ↔ `'dark'`, writes new value to `localStorage.setItem('hemat-theme-mode', newMode)`

- [x] Task 2: Register `themeSlice` in Redux store (AC: 2)
  - [x] 2.1 — Import `themeReducer` from `./slices/themeSlice` in `src/store/index.js`
  - [x] 2.2 — Add `theme: themeReducer` to the `reducer` object in `configureStore`

- [x] Task 3: Wire Ant Design algorithm switching in `App.jsx` (AC: 3, 6)
  - [x] 3.1 — Import `theme as antdTheme` from `antd` in `App.jsx`
  - [x] 3.2 — In the `App` component, read `mode` via `useSelector(state => state.theme.mode)`
  - [x] 3.3 — Pass `algorithm: mode === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm` to `ConfigProvider`'s `theme` prop alongside existing `token: themeTokens`
  - [x] 3.4 — Keep `themeTokens` applied in both light and dark modes (custom palette persists across modes)

- [x] Task 4: Create `ThemeToggle` component (AC: 4)
  - [x] 4.1 — Create `src/shared/components/ThemeToggle.jsx`
  - [x] 4.2 — Use `useSelector` to read `state.theme.mode` and `useDispatch` to dispatch `toggleTheme`
  - [x] 4.3 — Render an Ant Design `Button` with `type="text"` showing `<SunOutlined />` when dark (click → go light) and `<MoonOutlined />` when light (click → go dark)
  - [x] 4.4 — Add `title` attribute for accessibility: `"Switch to light mode"` / `"Switch to dark mode"`

- [x] Task 5: Add `ThemeToggle` to `AppLayout` (AC: 5)
  - [x] 5.1 — Import `ThemeToggle` into `App.jsx`
  - [x] 5.2 — Render `<ThemeToggle />` inside `AppLayout` with fixed positioning: `position: 'fixed', top: 12, right: 16, zIndex: 1001`

- [x] Task 6: Verify lint and persistence (AC: 7, 8)
  - [x] 6.1 — Run `npm run lint` — fix any issues
  - [x] 6.2 — Verify `localStorage.setItem` is called in the reducer (code inspection)
  - [x] 6.3 — Verify initial state reads from `localStorage` (code inspection)

## Dev Notes

### From Story 9.1 (Previous Story Learnings)
- `src/shared/theme/tokens.js` is now the single theme token source — do NOT duplicate tokens
- `ConfigProvider` already wraps `<Router>` in `App.jsx` with `theme={{ token: themeTokens }}`
- We are extending the existing `ConfigProvider` `theme` prop — add `algorithm` alongside `token`
- `App.jsx` import pattern: named imports from `antd`, hooks from `react-redux`, local imports using relative paths (not `@/` in App.jsx)
- The `no-unused-vars` ESLint rule ignores UPPER_CASE — no impact here

### Ant Design v6 Dark Mode API
```jsx
import { theme as antdTheme } from 'antd';

// Light mode (default):
<ConfigProvider theme={{ token: themeTokens, algorithm: antdTheme.defaultAlgorithm }}>

// Dark mode:
<ConfigProvider theme={{ token: themeTokens, algorithm: antdTheme.darkAlgorithm }}>
```
- `theme.darkAlgorithm` automatically adjusts ALL antd component colors for dark mode
- Custom `themeTokens` (like `colorPrimary: '#0d9488'`) are preserved in dark mode — the algorithm works on top of them
- Do NOT use `theme.compactAlgorithm` — not needed
- `algorithm` can also be an array `[antdTheme.darkAlgorithm]` — either form works, use single value

### `themeSlice.js` Pattern (Follow Existing Slice Convention)
Follow the exact same pattern as `transactionsSlice.js` and `walletsSlice.js`:
```js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  mode: localStorage.getItem('hemat-theme-mode') || 'light',
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    toggleTheme: (state) => {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      localStorage.setItem('hemat-theme-mode', state.mode);
    },
  },
});

export const { toggleTheme } = themeSlice.actions;
export default themeSlice.reducer;
```
- `localStorage` access in `initialState` is safe — Vite browser builds have `window.localStorage`
- `localStorage.setItem` inside a reducer is a side effect but acceptable here (lightweight, no async)

### `ThemeToggle` Icon Convention
- Import from `@ant-design/icons` — already a project dependency
- `SunOutlined` = visible when in dark mode (click to go light)
- `MoonOutlined` = visible when in light mode (click to go dark)
- Use Ant Design `Button` with `type="text"` for the toggle — no border, no background, fits any theme

### `ThemeToggle` Positioning
Fixed top-right, above all other content. Must not overlap Ant Design notification popups (which use `zIndex: 1000` by default). Use `zIndex: 1001`:
```jsx
<ThemeToggle style={{ position: 'fixed', top: 12, right: 16, zIndex: 1001 }} />
// OR wrap in a div with that style inside AppLayout
```

### Current `store/index.js` (Must Match Pattern)
```js
import { configureStore } from '@reduxjs/toolkit';
import transactionsReducer from './slices/transactionsSlice';
import walletsReducer from './slices/walletsSlice';
import categoriesReducer from './slices/categoriesSlice';

export const store = configureStore({
  reducer: {
    transactions: transactionsReducer,
    wallets: walletsReducer,
    categories: categoriesReducer,
    // ADD: theme: themeReducer
  },
});
```

### ESLint Watch Points
- `useSelector` and `useDispatch` must be imported from `react-redux`
- `SunOutlined`, `MoonOutlined` must be imported from `@ant-design/icons`
- `toggleTheme` must be imported from the slice before dispatching
- `antdTheme` import: `import { theme as antdTheme } from 'antd'` — avoid naming collision with local `themeTokens`

### No New Dependencies
All required packages are already installed:
- `antd@6.3.0` — provides `theme.darkAlgorithm`, `theme.defaultAlgorithm`, `Button`
- `@ant-design/icons` — provides `SunOutlined`, `MoonOutlined`
- `react-redux` — provides `useSelector`, `useDispatch`
- `@reduxjs/toolkit` — provides `createSlice`

### Testing Approach
No automated test framework. Verification via:
1. `npm run lint` — 0 errors required
2. Code inspection: `themeSlice` reads localStorage on init, writes on toggle
3. Code inspection: `ConfigProvider` receives `algorithm` based on `state.theme.mode`

### File Locations
| File | Action |
|------|--------|
| `src/store/slices/themeSlice.js` | CREATE |
| `src/store/index.js` | MODIFY — add theme reducer |
| `src/App.jsx` | MODIFY — add algorithm to ConfigProvider, add ThemeToggle |
| `src/shared/components/ThemeToggle.jsx` | CREATE |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 9.2]
- [Source: _bmad-output/implementation-artifacts/9-1-ant-design-theme-customization.md] — Story 9.1 learnings
- [Source: hemat/src/App.jsx] — current App structure post-9.1
- [Source: hemat/src/store/index.js] — current store structure
- [Source: hemat/src/store/slices/transactionsSlice.js] — slice pattern to follow

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References
- `npm run lint` → 0 errors ✓
- Node code inspection (11/11 checks passed):
  - themeSlice: `localStorage.getItem` on init ✓, `localStorage.setItem` on toggle ✓, `toggleTheme` exported ✓, default `'light'` fallback ✓
  - App.jsx: `algorithm` in ConfigProvider ✓, `darkAlgorithm` ✓, `defaultAlgorithm` ✓, `state.theme.mode` selector ✓, `ThemeToggle` rendered ✓
  - store/index.js: `theme: themeReducer` registered ✓

### Completion Notes List
- Created `src/store/slices/themeSlice.js` — `{ mode: 'light' | 'dark' }` state, `toggleTheme` action, localStorage read on init and write on every toggle
- Created `src/shared/components/ThemeToggle.jsx` — `Button type="text"` with `SunOutlined`/`MoonOutlined` icons, accessibility `title` attribute, dispatches `toggleTheme`
- Modified `src/store/index.js` — added `theme: themeReducer` to `configureStore`
- Modified `src/App.jsx` — added `theme as antdTheme` import, `useSelector` for mode, `algorithm` passed to `ConfigProvider`, `ThemeToggle` rendered fixed top-right (`zIndex: 1001`)
- `ThemeToggle` uses `@/` absolute import for `toggleTheme` from slice; `App.jsx` uses relative imports (consistent with existing pattern in each file)

### File List
- `hemat/src/store/slices/themeSlice.js` — CREATED; MODIFIED in code review (localStorage try/catch)
- `hemat/src/store/index.js` — MODIFIED (theme reducer added)
- `hemat/src/App.jsx` — MODIFIED (algorithm + ThemeToggle added); MODIFIED in code review (ThemeToggle always shown in collapsed sidebar)
- `hemat/src/shared/components/ThemeToggle.jsx` — CREATED; MODIFIED in code review (aria-label, tap target)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Removed `{!collapsed && ...}` guard on `ThemeToggle` in `DesktopLayout` — toggle now always visible regardless of sidebar collapse state (`App.jsx:140`)
- [M1 FIXED] Added `minWidth: 44, minHeight: 44` to `ThemeToggle` button — consistent WCAG tap target with all other buttons (`ThemeToggle.jsx`)
- [L1 FIXED] Added `aria-label` to `ThemeToggle` alongside existing `title` — deduped string into `label` variable (`ThemeToggle.jsx`)
- [L2 FIXED] Wrapped `localStorage` reads/writes in `getSavedMode()` helper and try/catch in reducer — resilient to `SecurityError` in restricted environments (`themeSlice.js`)

### Change Log
- 2026-02-18: Story 9.2 implemented — dark mode via Redux themeSlice + Ant Design darkAlgorithm + ThemeToggle component
- 2026-02-27: Code review — H1 fixed (ThemeToggle hidden in collapsed sidebar); M1 fixed (tap target); L1 fixed (aria-label); L2 fixed (localStorage try/catch)
