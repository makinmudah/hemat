---
title: 'Responsive Navigation with Sidebar and FAB'
slug: 'responsive-navigation-sidebar-fab'
created: '2026-02-18'
status: 'completed'

## Review Notes
- Adversarial review completed
- Findings: 10 total, 10 fixed, 0 skipped
- Resolution approach: walk-through
- Additional user requests implemented:
  - Add button moved to center of mobile bottom nav with primary color styling
  - Icons in bottom nav made larger (22px)
  - Notification bell and theme toggle positioned at bottom of Sider with proper spacing
  - All accessibility improvements (aria-labels, semantic nav structure, focus styles)
stepsCompleted: [1, 2, 3, 4]
tech_stack: ['React 19.2.0', 'Ant Design 6.3.0', 'React Router DOM 5.3.4', 'Redux Toolkit 2.11.2']
files_to_modify: ['src/App.jsx', 'src/index.css', 'src/shared/hooks/useResponsive.js']
code_patterns: ['theme.useToken() for colors', 'ConfigProvider two-layer pattern', 'feature-based folders']
test_patterns: ['Manual breakpoint testing', 'Dark mode verification']
---

# Tech-Spec: Responsive Navigation with Sidebar and FAB

**Created:** 2026-02-18

## Overview

### Problem Statement

The app currently uses a single navigation pattern (fixed bottom nav + drawer) regardless of screen size. This is suboptimal for desktop users who expect sidebar navigation. Additionally, the "Add Transaction" feature lacks visual emphasis on mobile where quick logging is critical.

### Solution

Implement responsive navigation that switches between a collapsible left sidebar (desktop) and a centered bottom nav with prominent FAB for "Add" (mobile). Merge all navigation items into the sidebar, eliminating the separate drawer on desktop.

### Scope

**In Scope:**
- Responsive navigation system with breakpoint at 768px
- Collapsible left sidebar for desktop (icon-only collapsed, full when expanded)
- Centered bottom nav for mobile with FAB-style "Add" button
- Centered content container on desktop
- Remove/hide the drawer on desktop (sidebar replaces it)
- Dark mode support for all new components

**Out of Scope:**
- Changing navigation items/destinations
- New pages or features
- Animation beyond basic CSS transitions

## Context for Development

### Codebase Patterns

- **Theme System**: Use `theme.useToken()` from antd for all colors — no hardcoded hex values
- **ConfigProvider Pattern**: Two-layer pattern — outer sets tokens + algorithm, inner (inside AppLayout) sets component overrides like `headerBg`
- **Layout Structure**: `Layout` → `Header` + `Content` (no Sider currently)
- **Navigation**: `BottomNav` component uses Ant Design `Menu` in horizontal mode, fixed at bottom
- **Drawer Items**: `DRAWER_ITEMS` array contains secondary nav (Wallets, Categories, Insights, Profile)
- **CSS**: `index.css` contains page transitions and touch target rules

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `src/App.jsx` | Main layout, navigation components, routing — major refactor needed |
| `src/index.css` | Global styles — add responsive layout, FAB, centered container |
| `src/shared/theme/tokens.js` | Theme tokens — reference only, no changes needed |

### Technical Decisions

1. **Breakpoint Detection**: Use Ant Design's `Grid.useBreakpoint()` hook — returns `{ xs, sm, md, lg, xl }` booleans. Use `md` (768px) as the mobile/desktop switch. **Fallback**: default to mobile if undefined.

2. **Layout Strategy**:
   - **Desktop (≥768px)**: `Layout` with `Sider` (left) + `Content` (right, centered container)
   - **Mobile (<768px)**: Current pattern with `Header` (top) + `Content` + `BottomNav` (fixed bottom)

3. **Sidebar Behavior**:
   - Collapsible with `collapsed` state via `useState(false)`
   - `collapsedWidth: 80` (icon-only)
   - `defaultCollapsed: false` on desktop (starts expanded)
   - All nav items merged (Home, Add, Transactions, Wallets, Categories, Insights, Profile)
   - App name/branding at top of sidebar
   - Theme toggle and notification bell at bottom of sidebar

4. **FAB Implementation**:
   - Circular `Button` with `type="primary"`, size `large`
   - Positioned absolutely, centered horizontally, elevated above bottom nav
   - `borderRadius: '50%'`, `width: 56`, `height: 56`
   - Uses `PlusOutlined` icon (distinct from sidebar `PlusCircleOutlined`)
   - **Note**: Box-shadow uses `rgba(0, 0, 0, 0.15)` — acceptable deviation from token pattern (standard elevation, works in both modes)

5. **Centered Container (Desktop)**:
   - Max-width: `720px` (good for readability)
   - Margin: `0 auto`
   - Padding: `24px`

6. **Z-Index Hierarchy**:
   - Sidebar: 100
   - Bottom nav: 1000
   - FAB: 1001
   - Drawers/Modals: 1000+ (Ant Design default)

7. **Mobile Active State Logic**:
   - Home button active when on `/`
   - Transactions button active when on `/transactions/*`
   - Neither button active on other pages (`/add`, `/wallets`, `/categories`, `/insights`, `/profile`) — user is in a sub-section

## Implementation Plan

### Tasks

- [x] **Task 1: Create responsive breakpoint hook**
  - File: `src/shared/hooks/useResponsive.js` (CREATE)
  - Action: Create a custom hook that wraps `Grid.useBreakpoint()` and returns `{ isMobile, isDesktop, screens }`
  - Status: ✅ Complete

- [x] **Task 2: Add FAB and desktop container CSS**
  - File: `src/index.css` (MODIFY)
  - Action: Added responsive navigation styles
  - Status: ✅ Complete

- [x] **Task 3: Refactor App.jsx — imports and constants**
  - File: `src/App.jsx` (MODIFY)
  - Action: Added imports, PlusOutlined icon, useResponsive hook, ALL_NAV_ITEMS constant
  - Status: ✅ Complete

- [x] **Task 4: Refactor App.jsx — create DesktopLayout component**
  - File: `src/App.jsx` (MODIFY)
  - Action: Created DesktopLayout with collapsible Sider, branding, nav menu, bottom controls
  - Status: ✅ Complete

- [x] **Task 5: Refactor App.jsx — create MobileLayout component**
  - File: `src/App.jsx` (MODIFY)
  - Action: Created MobileLayout with header, content, centered bottom nav, FAB, hamburger drawer
  - Status: ✅ Complete

- [x] **Task 6: Refactor App.jsx — conditional layout rendering**
  - File: `src/App.jsx` (MODIFY)
  - Action: AppLayout conditionally renders DesktopLayout or MobileLayout based on breakpoint
  - Status: ✅ Complete

- [x] **Task 7: Run lint and fix issues**
  - Command: `npm run lint`
  - Action: Fixed unused `isMobile` variable
  - Status: ✅ Complete — 0 errors

### Acceptance Criteria

- [ ] **AC1**: Given the viewport width is ≥768px, when the page loads, then a collapsible left sidebar is visible with all 7 navigation items, "hemat" branding at the top, and active page highlighted.

- [ ] **AC2**: Given the viewport width is <768px, when the page loads, then a centered bottom nav with 2 tabs (Home, Transactions) and a prominent circular FAB "Add" button is visible.

- [ ] **AC3**: Given the desktop sidebar is expanded, when the user clicks the collapse trigger, then the sidebar collapses to 80px width showing only icons, "H" branding, and bottom controls collapse to icons only.

- [ ] **AC4**: Given the desktop sidebar is collapsed, when the user clicks the expand trigger, then the sidebar expands to 200px width showing icons, labels, "hemat" branding, and theme toggle becomes visible.

- [ ] **AC5**: Given the viewport width is ≥768px, when content is displayed, then it is centered with max-width 720px and padding 24px, and transitions smoothly when sidebar collapses/expands.

- [ ] **AC6**: Given the viewport width is <768px, when the FAB is visible, then it is positioned 70px from the bottom, centered horizontally, with primary color background and 56x56px dimensions.

- [ ] **AC7**: Given the viewport width is <768px, when the user is on Home page, then the Home button shows primary color; when on Transactions page, the Transactions button shows primary color; when on other pages, neither button is highlighted.

- [ ] **AC8**: Given dark mode is enabled, when viewing either layout, then all navigation components use token-derived colors (no hardcoded values).

- [ ] **AC9**: Given the viewport width is ≥768px, when clicking the notification bell in the sidebar, then the NotificationCenter drawer opens.

- [ ] **AC10**: Given the viewport width is <768px, when clicking the hamburger menu in the header, then a drawer opens with secondary navigation items (Wallets, Categories, Insights, Profile).

- [ ] **AC11**: Given the lint command is run, when all changes are complete, then `npm run lint` passes with 0 errors.

## Additional Context

### Dependencies

- **No new dependencies required**
- Ant Design `Grid.useBreakpoint()` — built-in to antd v6
- `Layout.Sider` — built-in to antd v6

### Testing Strategy

**Manual Testing:**
1. Open app at 1024px width (desktop)
   - Verify sidebar is visible on left with "hemat" branding at top
   - Verify all 7 nav items are displayed
   - Verify current page is highlighted in sidebar
   - Click collapse trigger, verify sidebar collapses to 80px with "H" branding
   - Click expand trigger, verify sidebar expands to 200px with "hemat" branding
   - Verify content is centered with max-width 720px
   - Verify content transitions smoothly during collapse/expand
   - Click notification bell in sidebar, verify NotificationCenter opens
   - Toggle dark mode via sidebar theme toggle

2. Resize to 768px width (breakpoint)
   - Verify layout switches to mobile
   - Verify bottom nav appears at bottom
   - Verify FAB is visible above bottom nav

3. Open app at 375px width (mobile)
   - Verify bottom nav with 2 tabs centered
   - Verify FAB is prominent and clickable
   - Click FAB, verify navigation to `/add`
   - Navigate to Home, verify Home button shows active state (primary color)
   - Navigate to Transactions, verify Transactions button shows active state
   - Navigate to Wallets (via hamburger drawer), verify neither bottom nav button is active
   - Click hamburger menu, verify drawer opens with secondary nav items

4. Toggle dark mode on both layouts
   - Verify all components use correct colors
   - No hardcoded colors visible

5. Test content scrolling on mobile
   - Verify content has sufficient bottom padding (130px) to not be obscured by FAB/bottom nav

### Notes

- **Breakpoint**: 768px — desktop is `≥768px`, mobile is `<768px`. CSS uses `min-width: 768px` for desktop styles.
- **FAB specs**: 56x56px, circular, primary color, `bottom: 70px`, `z-index: 1001`. Box-shadow `rgba(0,0,0,0.15)` is acceptable deviation (standard elevation).
- **Sidebar specs**: 200px expanded, 80px collapsed, collapsible trigger at bottom
- **Content container**: max-width 720px, padding 24px
- **Desktop controls**: Sidebar contains branding (top), nav menu (middle), notification bell + theme toggle (bottom)
- **Mobile controls**: Header contains app name, notification bell, theme toggle, hamburger menu; Bottom nav contains Home + Transactions tabs; FAB for Add
- **Hamburger drawer**: Mobile only — contains Wallets, Categories, Insights, Profile
- **Z-index hierarchy**: Sidebar (100) < Bottom nav (1000) < FAB (1001) ≤ Drawers (1000+)
- **Sidebar collapse state**: Not persisted across sessions — starts expanded on each load (future enhancement: persist to localStorage)
- **Icon distinction**: FAB uses `PlusOutlined` (simple +), sidebar uses `PlusCircleOutlined` (circle with +) for visual distinction
- **Active state logic**: Mobile bottom nav only highlights Home/Transactions when on those exact pages; on sub-pages, user orientation comes from page content and hamburger drawer
