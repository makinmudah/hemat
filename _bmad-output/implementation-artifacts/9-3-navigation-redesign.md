# Story 9.3: Navigation Redesign

Status: done

## Story

As a user,
I want a simplified bottom navigation with 3 core tabs and a header menu for secondary screens,
so that the most common actions are always one tap away and the interface feels uncluttered on mobile.

## Acceptance Criteria

1. **AC1** — The bottom navigation contains exactly 3 tabs: **Home** (`/`), **Add** (`/add`), **Transactions** (`/transactions`) — in that order, with appropriate icons.
2. **AC2** — A fixed top header bar is visible on all screens containing: the app name "hemat" on the left, a hamburger/menu icon on the right that opens an Ant Design `Drawer`.
3. **AC3** — The Drawer contains navigation items for: **Wallets** (`/wallets`), **Categories** (`/categories`), **Insights** (`/insights`), and **Profile** (`/profile`) — even though `/profile` doesn't exist yet, the menu item must be present (navigating to it will redirect to `/` via the existing `<Redirect>`).
4. **AC4** — All existing routes remain intact and accessible — no routes are removed from `App.jsx`.
5. **AC5** — The currently active bottom-tab is highlighted (selected state).
6. **AC6** — Navigating via the Drawer closes the Drawer automatically.
7. **AC7** — The `ThemeToggle` button (from Story 9.2) is moved into the top header bar (right side, next to the menu icon) — it must NOT remain as a separate fixed-position element.
8. **AC8** — `npm run lint` passes with zero errors.

## Tasks / Subtasks

- [x] Task 1: Refactor `BottomNav` to 3 tabs (AC: 1, 5)
  - [x] 1.1 — Update the `items` array in `BottomNav` to only include: Home (`/`), Add (`/add`), Transactions (`/transactions`)
  - [x] 1.2 — Use icons: `HomeOutlined`, `PlusCircleOutlined`, `UnorderedListOutlined` (replace `SearchOutlined` with `UnorderedListOutlined` for Transactions)
  - [x] 1.3 — Remove `WalletOutlined` and `AppstoreOutlined` from the bottom nav (keep imports only if used elsewhere)

- [x] Task 2: Create `AppHeader` component inside `App.jsx` (AC: 2, 7)
  - [x] 2.1 — Add Ant Design `Header` from `antd` Layout to `AppLayout`
  - [x] 2.2 — Style header: `position: 'fixed'`, `top: 0`, `width: '100%'`, `zIndex: 1002`, `display: 'flex'`, `alignItems: 'center'`, `justifyContent: 'space-between'`, `padding: '0 16px'`, height `48px`
  - [x] 2.3 — Left side: app name `<span style={{ fontSize: 20, fontWeight: 700 }}>hemat</span>`
  - [x] 2.4 — Right side: `<ThemeToggle />` then menu button via `<Menu>` with `MenuOutlined` icon
  - [x] 2.5 — Add `drawerOpen` state with `useState(false)` in `AppLayout`

- [x] Task 3: Create navigation Drawer (AC: 3, 6)
  - [x] 3.1 — Add Ant Design `Drawer` component inside `AppLayout`, controlled by `drawerOpen` state
  - [x] 3.2 — Drawer props: `title="Menu"`, `placement="right"`, `onClose={() => setDrawerOpen(false)}`, `open={drawerOpen}`, `width={240}`
  - [x] 3.3 — Inside Drawer render a `Menu` with `mode="inline"` and items: Wallets, Categories, Insights, Profile (with matching icons)
  - [x] 3.4 — `onClick` on each menu item: call `history.push(key)` then `setDrawerOpen(false)`

- [x] Task 4: Adjust `Content` top margin for fixed header (AC: 4)
  - [x] 4.1 — Update `<Content>` `marginTop` from `24` to `48` to account for the fixed 48px header
  - [x] 4.2 — Keep `paddingBottom: 60` on `<Layout>` for the fixed bottom nav

- [x] Task 5: Remove standalone `ThemeToggle` fixed div (AC: 7)
  - [x] 5.1 — Remove the `<div style={{ position: 'fixed', top: 12, right: 16, zIndex: 1001 }}>` wrapper div containing `<ThemeToggle />` that was added in Story 9.2
  - [x] 5.2 — `ThemeToggle` is now rendered inside the header — no more standalone fixed positioning

- [x] Task 6: Clean up unused imports and run lint (AC: 8)
  - [x] 6.1 — Remove `SearchOutlined` import if no longer used
  - [x] 6.2 — Add new imports: `Drawer`, `Header` from antd; `MenuOutlined`, `UnorderedListOutlined`, `BarChartOutlined`, `UserOutlined` from `@ant-design/icons`; `useState` from `react`
  - [x] 6.3 — Run `npm run lint` — 0 errors ✓

## Dev Notes

### From Stories 9.1 & 9.2 (Previous Learnings)
- `App.jsx` uses relative imports (NOT `@/`), all component files use `@/`
- `ThemeToggle` is currently a fixed-position `<div>` in `AppLayout` — **must be moved** into the new header
- `ConfigProvider` wraps `<Router>` in `App()` — do NOT move it
- `useSelector` is already imported in `App.jsx` (for `state.theme.mode`) — can reuse
- `useState` is NOT currently imported in `App.jsx` — must add it
- ESLint `no-unused-vars` will flag removed imports — clean them up

### Ant Design v6 Layout Pattern
```jsx
import { Layout } from 'antd';
const { Header, Content } = Layout;

// Inside AppLayout return:
<Layout style={{ minHeight: '100vh', paddingBottom: 60 }}>
  <Header style={{ position: 'fixed', top: 0, width: '100%', zIndex: 1002, ... }}>
    {/* app name + ThemeToggle + menu button */}
  </Header>
  <Content style={{ marginTop: 48 }}>  {/* 48 = header height */}
    <Switch>...</Switch>
  </Content>
  <BottomNav ... />
  <Drawer ...>...</Drawer>
</Layout>
```
- `Header` height default is 64px in Ant Design — override with `style={{ height: 48, lineHeight: '48px' }}`
- Use `zIndex: 1002` for the header (above ThemeToggle's old `1001` and bottom nav's `1000`)

### Drawer Navigation Menu Pattern
```jsx
<Drawer title="Menu" placement="right" onClose={() => setDrawerOpen(false)} open={drawerOpen} width={240}>
  <Menu
    mode="inline"
    onClick={({ key }) => { history.push(key); setDrawerOpen(false); }}
    items={[
      { key: '/wallets',    icon: <WalletOutlined />,    label: 'Wallets' },
      { key: '/categories', icon: <AppstoreOutlined />,  label: 'Categories' },
      { key: '/insights',   icon: <BarChartOutlined />,  label: 'Insights' },
      { key: '/profile',    icon: <UserOutlined />,      label: 'Profile' },
    ]}
  />
</Drawer>
```
- `UserOutlined` from `@ant-design/icons` — for Profile (even though the route doesn't exist yet)
- `BarChartOutlined` from `@ant-design/icons` — for Insights
- Drawer `open` prop (NOT `visible` — that was antd v4 API)

### Bottom Nav — Updated Items
```jsx
items={[
  { key: '/',             icon: <HomeOutlined />,          label: 'Home' },
  { key: '/add',          icon: <PlusCircleOutlined />,    label: 'Add' },
  { key: '/transactions', icon: <UnorderedListOutlined />, label: 'Transactions' },
]}
```

### `getCurrentKey()` — No Change Needed
The existing logic already handles all paths correctly. No modification required for the 3-tab bottom nav since the paths (`/`, `/add`, `/transactions`) are already covered.

### Header Background in Dark Mode
Ant Design's `Layout.Header` automatically picks up dark mode background from `ConfigProvider`. No manual color override needed — the theme algorithm handles it.

### `useState` Hook Placement
Add `useState` to the React import at the top. The `drawerOpen` state lives in `AppLayout` (not `App`) because `AppLayout` is inside `<Router>` context and needs `useHistory`.

### Imports Summary for `App.jsx`
**Add:**
- `useState` from `'react'`
- `Header` from the `Layout` destructure: `const { Header, Content } = Layout;`
- `Drawer` from `'antd'`
- `MenuOutlined`, `UnorderedListOutlined`, `UserOutlined`, `BarChartOutlined` from `'@ant-design/icons'`

**Remove:**
- `SearchOutlined` (replaced by `UnorderedListOutlined`)
- The standalone fixed `<div>` wrapping `<ThemeToggle />`

**Keep:**
- `WalletOutlined`, `AppstoreOutlined` (now used in Drawer menu)
- All existing route imports

### File Locations
| File | Action |
|------|--------|
| `src/App.jsx` | MODIFY — major refactor of AppLayout |

### References
- [Source: _bmad-output/planning-artifacts/epics.md#Story 9.3]
- [Source: _bmad-output/planning-artifacts/sprint-change-proposal-2026-02-18.md#Proposal B — Navigation Pattern]
- [Source: hemat/src/App.jsx] — current structure post-9.2
- [Source: _bmad-output/implementation-artifacts/9-2-dark-mode.md] — ThemeToggle placement to migrate

## Dev Agent Record

### Agent Model Used
anthropic/claude-sonnet-4-6

### Debug Log References
- `npm run lint` → 0 errors ✓
- Code inspection: 21/21 checks passed (all ACs verified)

### Completion Notes List
- Refactored `BottomNav` to 3 tabs: Home / Add / Transactions; `UnorderedListOutlined` replaces `SearchOutlined`
- Added fixed `<Header>` (48px, `zIndex: 1002`) with "hemat" brand name left, `ThemeToggle` + menu icon right
- Menu icon uses `<Menu mode="horizontal">` with `MenuOutlined` item — keeps Ant Design theme-aware styling
- `Drawer` (`placement="right"`, `width=240`) contains 4 secondary nav items: Wallets, Categories, Insights, Profile; closes automatically on selection
- `ThemeToggle` moved from standalone fixed div into the header — `zIndex: 1001` wrapper removed
- `Content` `marginTop` updated 24 → 48px to clear the new fixed header
- `useState` added to React imports; `Header` added to Layout destructure; `Drawer` added to antd imports
- `SearchOutlined` removed; `WalletOutlined`, `AppstoreOutlined` retained for Drawer menu

### File List
- `hemat/src/App.jsx` — MODIFIED (major refactor: header, drawer, 3-tab bottom nav, ThemeToggle migration); MODIFIED in code review (hamburger Button, bell aria-label, tap targets, isAddActive ring)
- `hemat/src/index.css` — MODIFIED in code review (bottom nav clearance 70px → 80px)

### Code Review Fixes (2026-02-27)
- [H1 FIXED] Replaced `<Menu mode="horizontal" selectable={false}>` hamburger with `<Button type="text" aria-label="Open menu">` — correct ARIA role, no keyboard nav overhead (`App.jsx`)
- [M1 FIXED] Added `aria-label="Notifications"` to mobile header bell button — matches desktop bell (`App.jsx`)
- [M2 FIXED] Added `minWidth: 44, minHeight: 44` to Home and Transactions bottom-nav buttons — WCAG 2.5.5 tap targets (`App.jsx`)
- [L1 FIXED] Added `isAddActive` state; FAB shows a `colorPrimaryBorder` ring when on `/add` route; all three tabs now have `aria-pressed` for screen readers (`App.jsx`)
- [L2 FIXED] Increased `.app-content-mobile` `padding-bottom: 70px` → `80px` to fully clear 72px nav height (`index.css`)

### Change Log
- 2026-02-18: Story 9.3 implemented — navigation redesign: fixed header + 3-tab bottom nav + right-side Drawer
- 2026-02-27: Code review — H1 fixed (hamburger semantics); M1 fixed (bell aria-label); M2 fixed (tap targets); L1 fixed (Add active state); L2 fixed (content clearance)
