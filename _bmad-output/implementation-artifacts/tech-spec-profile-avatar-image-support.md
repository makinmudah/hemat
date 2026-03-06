---
title: 'Profile Avatar URL & Image Support'
slug: 'profile-avatar-image-support'
created: '2026-03-06'
status: 'completed'
stepsCompleted: [1, 2, 3, 4]
tech_stack: [react, antd, redux-toolkit, vite, express-v5, sequelize-v6, mariadb, passport-google-oauth20]
files_to_modify: [
  'hemat/hemat/src/shared/components/ProfileAvatar.jsx',
  'hemat/hemat/src/features/profile/components/Profile.jsx',
  'hemat/hemat/src/App.jsx',
  'hemat-api/src/config/passport.js'
]
code_patterns: [
  'API envelope: { success: true, data: ... }',
  'profileApi fetch-wrapper with 401 redirect',
  'Redux profileSlice: setProfile / updateProfile',
  'Ant Design Menu items array with icon/label/key',
  'underscored: true Sequelize models',
  'Passport findOrCreate with defaults'
]
test_patterns: [manual-curl-backend, manual-browser-frontend]
---

# Tech-Spec: Profile Avatar URL & Image Support

**Created:** 2026-03-06

## Overview

### Problem Statement

After migrating to Google OAuth, the `User.avatar` field stores a Google profile photo URL (e.g. `https://lh3.googleusercontent.com/a/ACg8ocK0...=s96-c`). However, the frontend `Profile.jsx` renders `{profile.avatar}` as raw text inside a `<div>`, which only worked for emoji strings (`👤`). The URL is displayed as a broken text string instead of an image.

Additionally, `passport.js` uses `findOrCreate` with `defaults` — meaning `avatar` and `displayName` are only set on the first signup. Subsequent logins never refresh these fields, even if the user changes their Google profile picture.

### Solution

1. Create a reusable `ProfileAvatar` component that detects whether `avatar` is a URL or emoji and renders `<img>` or text accordingly.
2. Update `passport.js` to refresh `avatar` and `displayName` from Google on every login.
3. Add a "Sync with Google" button in Profile edit mode that triggers re-authentication to refresh the Google photo.
4. Show the avatar in the mobile header, desktop sidebar, and hamburger drawer.

### Scope

**In Scope:**
- Smart avatar rendering (URL → `<img>`, emoji → text) in a reusable component
- Update `passport.js` to update `avatar`/`displayName` on every login (not just first)
- "Sync with Google" button in Profile edit mode that redirects to OAuth flow to refresh photo
- Show avatar in mobile header, desktop sidebar nav, and drawer menu
- Keep emoji avatar picker as an alternative option

**Out of Scope:**
- Custom image upload (camera/file picker)
- Avatar cropping or resizing
- CDN or image proxy
- Avatar in notification center or transaction list

## Context for Development

### Codebase Patterns

**Frontend:**
- React + Ant Design + Redux Toolkit, Vite build
- Shared components live in `hemat/hemat/src/shared/components/` (e.g., `ThemeToggle.jsx`, `InstallPrompt.jsx`)
- `App.jsx` defines nav items as `ALL_NAV_ITEMS` and `DRAWER_ITEMS` arrays with `{ key, icon, label }` shape — Ant Design `<Menu items={...} />`
- Profile nav uses `<UserOutlined />` icon — replaceable with a custom avatar element
- `profileSlice` initial state has `avatar: '👤'` — API profile response may return `null` or a URL
- `profileApi.js` uses same fetch-wrapper pattern as other API services

**Backend:**
- Express v5 + Sequelize v6 + MariaDB
- `User` model: `avatar` is `DataTypes.STRING, allowNull: true` — stores either emoji string or URL
- `passport.js` uses `User.findOrCreate({ where: { googleId }, defaults: {...} })` — `defaults` only apply on create, NOT on find
- `findOrCreate` returns `[user, created]` — `created` boolean tells us if user is new
- `authController.googleCallback` receives `req.user` (Sequelize instance) from Passport, signs JWT
- `profileService.toDTO()` returns `{ displayName, avatar, currencyPref, theme, notificationPrefs }`
- No Google access token is stored — cannot call Google APIs later

**Key Constraint — Google Sync without stored token:**
Since we don't store Google access tokens, we can't fetch Google profile data on-demand. The "Sync with Google" button will redirect to the full OAuth flow (`/api/v1/auth/google`), which triggers Passport to get fresh profile data from Google and update the DB. Then the frontend reloads profile from the API. No new backend endpoint needed.

### Files to Reference

| File | Purpose | Action |
| ---- | ------- | ------ |
| `hemat/hemat/src/shared/components/ProfileAvatar.jsx` | Reusable avatar component | **CREATE** |
| `hemat/hemat/src/features/profile/components/Profile.jsx` | Profile page — avatar display + edit + emoji picker | **MODIFY** |
| `hemat/hemat/src/App.jsx` | Mobile header, desktop sidebar, drawer nav | **MODIFY** |
| `hemat-api/src/config/passport.js` | Google OAuth strategy | **MODIFY** |
| `hemat/hemat/src/shared/services/profileApi.js` | Frontend profile API service | No change — sync uses window redirect, not API call |
| `hemat-api/src/features/profile/profileRouter.js` | Profile routes | No change |
| `hemat-api/src/features/profile/profileService.js` | Profile service | No change |
| `hemat/hemat/src/store/slices/profileSlice.js` | Redux profile state | No change |

### Technical Decisions

1. **URL detection:** `avatar?.startsWith('http')` — Google URLs always start with `https://`. Emojis never do. `null` returns falsy (safe).

2. **Reusable `ProfileAvatar` component:** Accepts `avatar` (string|null), `size` (number), optional `background` color. Renders:
   - URL → `<img>` with `borderRadius: '50%'`, `objectFit: 'cover'`, `width`/`height` from `size`
   - Emoji/null → colored circle `<div>` with emoji text (fallback `👤`), `fontSize` scaled to ~50% of `size`

3. **Passport refresh on login:** After `findOrCreate`, if `created === false`, call `user.update({ avatar, displayName })` with fresh Google values. This updates the DB row on every login.

4. **"Sync with Google" approach:** Frontend redirects to `${VITE_API_BASE_URL}/api/v1/auth/google` — re-runs full OAuth flow. Passport callback updates user record with fresh Google data, redirects back to frontend. `useLoadData` fires on mount and refreshes profile from API. No new backend endpoint needed.

5. **Nav avatar placement:**
   - Desktop sidebar: Replace `<UserOutlined />` icon in Profile menu item with `<ProfileAvatar size={20} />`
   - Mobile header: Add small avatar next to theme toggle, bell, and hamburger icons
   - Drawer menu: Replace `<UserOutlined />` icon in Profile item with `<ProfileAvatar size={20} />`

## Implementation Plan

### Tasks

- [x] **Task 1: Update `passport.js` to refresh avatar on every login**
  - File: `hemat-api/src/config/passport.js`
  - Action: After `findOrCreate`, check if `created === false`. If so, call `user.update({ avatar: profile.photos?.[0]?.value || user.avatar, displayName: profile.displayName || user.displayName })` to refresh from Google data. Keep existing values as fallback if Google returns null.
  - Current code:
    ```js
    const [user] = await User.findOrCreate({
      where: { googleId: profile.id },
      defaults: { email, displayName, avatar },
    });
    return done(null, user);
    ```
  - After:
    ```js
    const [user, created] = await User.findOrCreate({
      where: { googleId: profile.id },
      defaults: { email, displayName, avatar },
    });
    if (!created) {
      await user.update({
        avatar: profile.photos?.[0]?.value || user.avatar,
        displayName: profile.displayName || user.displayName,
      });
    }
    return done(null, user);
    ```

- [x] **Task 2: Create `ProfileAvatar` shared component**
  - File: `hemat/hemat/src/shared/components/ProfileAvatar.jsx` (NEW)
  - Action: Create a component that accepts `{ avatar, size, style }` props.
    - If `avatar?.startsWith('http')` → render `<img src={avatar} />` with circular styling and `objectFit: 'cover'`
    - Otherwise → render a circular `<div>` with the emoji character (or `👤` if null/undefined)
    - Use Ant Design `theme.useToken()` for `background` color on the emoji fallback circle
    - `size` prop controls `width`, `height` (both img and div), and `fontSize` (div only, ~50% of size)
  - Component signature:
    ```jsx
    export function ProfileAvatar({ avatar, size = 40, style }) { ... }
    ```

- [x] **Task 3: Update `Profile.jsx` to use `ProfileAvatar` and add "Sync with Google"**
  - File: `hemat/hemat/src/features/profile/components/Profile.jsx`
  - Changes:
    1. Import `ProfileAvatar` from `@/shared/components/ProfileAvatar`
    2. Replace the two avatar `<div>` blocks (view mode line ~119-131, edit mode line ~69-81) with `<ProfileAvatar avatar={...} size={72} />`
    3. In edit mode, the avatar picker preview should use `<ProfileAvatar avatar={editedAvatar} size={72} />`
    4. Add a "Sync with Google" button below the emoji picker in edit mode:
       ```jsx
       <Button
         icon={<GoogleOutlined />}
         onClick={() => {
           window.location.href = `${import.meta.env.VITE_API_BASE_URL || ''}/api/v1/auth/google`;
         }}
       >
         Sync with Google
       </Button>
       ```
    5. Import `GoogleOutlined` from `@ant-design/icons`
    6. Note: `GoogleOutlined` is available in `@ant-design/icons` — no new dependency needed

- [x] **Task 4: Update `App.jsx` to show avatar in navigation**
  - File: `hemat/hemat/src/App.jsx`
  - Changes:
    1. Import `ProfileAvatar` from `@/shared/components/ProfileAvatar`
    2. Import `useSelector` (already imported) to read `state.profile.avatar`
    3. Move nav item arrays inside the layout components (they need access to `avatar` from Redux store), OR create a wrapper component that reads avatar and passes it
    4. **Desktop sidebar (`DesktopLayout`):**
       - Read `const avatar = useSelector(state => state.profile.avatar);`
       - Build nav items dynamically, replacing Profile's `icon: <UserOutlined />` with `icon: <ProfileAvatar avatar={avatar} size={20} />`
    5. **Mobile header (`MobileLayout`):**
       - Read `const avatar = useSelector(state => state.profile.avatar);`
       - Add avatar button next to the bell/theme/hamburger icons:
         ```jsx
         <Button type="text" onClick={() => history.push('/profile')} style={{ padding: 0, minWidth: 44, minHeight: 44 }}>
           <ProfileAvatar avatar={avatar} size={28} />
         </Button>
         ```
    6. **Drawer menu (`MobileLayout`):**
       - Build `DRAWER_ITEMS` dynamically inside the component, replacing Profile's `icon: <UserOutlined />` with `icon: <ProfileAvatar avatar={avatar} size={20} />`
    7. Since `ALL_NAV_ITEMS` and `DRAWER_ITEMS` are currently module-level constants, they need to become functions or be moved inside the component to access the `avatar` variable. Use a `useMemo` to avoid re-creating on every render:
       ```jsx
       const navItems = useMemo(() => ALL_NAV_ITEMS.map(item =>
         item.key === '/profile'
           ? { ...item, icon: <ProfileAvatar avatar={avatar} size={20} /> }
           : item
       ), [avatar]);
       ```

### Acceptance Criteria

- [ ] **AC 1:** Given a user who logged in with Google OAuth, when they view the Profile page, then their Google profile photo is displayed as a circular image (not raw URL text).

- [ ] **AC 2:** Given a user with a Google photo avatar, when they enter edit mode and select an emoji avatar, then the emoji avatar replaces the photo and is saved to the server.

- [ ] **AC 3:** Given a user with an emoji avatar, when they view the Profile page, then the emoji is displayed in a colored circle (same as before migration).

- [ ] **AC 4:** Given a user whose `avatar` is `null`, when they view the Profile page, then the fallback `👤` emoji is displayed in a colored circle.

- [ ] **AC 5:** Given a returning user, when they log in via Google OAuth, then their `avatar` and `displayName` in the database are updated with the latest values from Google.

- [ ] **AC 6:** Given a user on the Profile edit page, when they click "Sync with Google", then they are redirected to the Google OAuth flow, and after completing it, the frontend loads with the updated Google photo.

- [ ] **AC 7:** Given a logged-in user on any page, when they look at the desktop sidebar or mobile header, then their avatar (photo or emoji) is visible in the navigation.

- [ ] **AC 8:** Given a logged-in user, when they open the mobile hamburger drawer, then their avatar is shown next to the Profile menu item.

## Additional Context

### Dependencies

- No new npm packages needed
- `GoogleOutlined` icon is part of `@ant-design/icons` (already installed)
- Google profile photo URLs are publicly accessible (no auth needed to render `<img>`)
- `User.avatar` column is `STRING(255)` — Google photo URLs are ~100 chars, well within limit

### Testing Strategy

**Backend (curl):**
1. Login with Google → check DB: `avatar` column should contain a `https://lh3.googleusercontent.com/...` URL
2. Login again → check DB: `avatar` should be refreshed (verify with a different user or by manually changing the value between logins)
3. `GET /api/v1/profile` → response includes `avatar` field with URL

**Frontend (browser):**
1. After Google login → Profile page shows circular photo (not URL text)
2. Edit mode → emoji picker works, selecting emoji updates avatar to emoji
3. Edit mode → "Sync with Google" button redirects to OAuth, returns with Google photo
4. Desktop sidebar → Profile nav item shows small avatar
5. Mobile header → avatar button visible next to bell/theme/hamburger
6. Mobile drawer → Profile item shows small avatar
7. `null` avatar → fallback `👤` emoji in colored circle
8. Page refresh → avatar persists from API

### Notes

- Google photo URLs from `lh3.googleusercontent.com` support size params (e.g. `=s96-c` for 96px circle crop). The default `=s96-c` is fine for all our use cases (largest display is 72px on Profile page).
- The `avatar` field in the `users` table is `STRING` — supports both short emoji strings and full URLs without schema change.
- `profileSlice` initial state has `avatar: '👤'` — this serves as fallback before API data loads, preventing flash of empty state.
- The "Sync with Google" button re-runs the full OAuth flow. This means the user briefly leaves the app and returns. This is acceptable UX for a sync action that happens rarely.
- `passport.js` update uses `user.avatar` as fallback: `profile.photos?.[0]?.value || user.avatar` — if Google returns no photo (unlikely but possible), the existing avatar is preserved.

## Review Notes
- Adversarial review completed
- Findings: 11 total, 5 fixed, 6 skipped
- Resolution approach: auto-fix
- F1 (High): Added confirmation dialog before Google Sync navigation
- F4 (Medium): Only refresh avatar on login, not displayName (preserves user edits)
- F7 (Low): Added onError fallback for broken image URLs
- F8 (Low): Added role="img" and aria-label on emoji fallback
- F9 (Low): Added referrerPolicy="no-referrer" on external images
- F2/F6: Mitigated by restricting to https:// only (not http://)
- F3: Skipped — matches existing codebase pattern (optimistic update)
- F5: Skipped — Google URLs are ~100 chars, well within STRING(255)
- F10/F11: Skipped — noise
