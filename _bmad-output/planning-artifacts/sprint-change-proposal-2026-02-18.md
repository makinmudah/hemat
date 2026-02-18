# Sprint Change Proposal
**Project:** hemat
**Author:** Mas Dian
**Date:** 2026-02-18
**Workflow:** Correct Course (bmad-bmm-correct-course)

---

## Section 1: Issue Summary

### Problem Statement

All planned epics (1–6, Stories 1.1–6.4) have been successfully completed. The hemat MVP and all post-MVP features are implemented and functional. This change proposal is not triggered by a bug or failed implementation — it is a **deliberate strategic enhancement** to evolve the app toward a more polished, retention-focused product.

### Change Trigger

After completing the full MVP + post-MVP plan, the product owner (Mas Dian) has identified three priority areas for the next phase:

1. **Notifications** — The existing budget alerts (Story 6.2) are transient Ant Design messages with no history. Users have no notification center, no streak reminders, and no persistent alert log.
2. **User Profile** — There is no concept of a user in the current app. The PRD deferred Google OAuth; the intent is now to implement a local profile (no auth required) with editable name, avatar, and preferences.
3. **UI Revamp** — The current UI was built for functional correctness. A visual and UX overhaul is needed: new color theme, dark mode, simplified navigation, improved card layouts, and better mobile UX.

### Discovery Context

- Discovered: Post-completion of all 6 planned epics
- Evidence: Running app at `hemat/hemat/` with all features working; PRD notes notifications and OAuth as deferred; no UX spec was produced during planning phase

---

## Section 2: Impact Analysis

### Epic Impact

| Epic | Status | Impact |
|------|--------|--------|
| Epic 1: Project Setup | Complete | Minor — `db.js` needs 2 new tables; theme config added to `vite.config.js` |
| Epic 2: Transactions | Complete | Moderate — all screens restyled in Epic 9 |
| Epic 3: Wallets | Complete | Moderate — wallet cards restyled in Epic 9 |
| Epic 4: Categories | Complete | Moderate — category cards restyled; Categories nav tab moves to top menu |
| Epic 5: Insights | Complete | Moderate — charts/cards restyled; Insights nav tab moves to top menu |
| Epic 6: Post-MVP | Complete | Moderate — budget alerts (Story 6.2) upgraded in Epic 7 (notification center) |
| Epic 7: Notifications | **NEW** | New epic — in-app notification center, budget alert upgrade, streak reminders |
| Epic 8: User Profile | **NEW** | New epic — local profile screen, edit form, settings (dark mode toggle) |
| Epic 9: UI Revamp | **NEW** | New epic — design system overhaul, dark mode, nav redesign, card redesign, mobile polish |

### Story Impact

No existing stories need to be rolled back or modified. All changes are **additive**. Existing code will be refactored/restyled in Epic 9 stories but functionality is preserved.

### Artifact Conflicts

| Artifact | Required Change |
|----------|----------------|
| PRD (`prd.md`) | Add F17–F26 to Functional Requirements |
| Architecture (`architecture.md`) | Add 3 new Redux slices, 2 new DB tables, new routes, new nav pattern |
| Epics (`epics.md`) | Add Epics 7, 8, 9 with full story listings |

### Technical Impact

| Area | Change |
|------|--------|
| `store/slices/` | Add `notificationsSlice.js`, `profileSlice.js`, `themeSlice.js` |
| `shared/services/db.js` | Add `notifications` and `userProfile` tables |
| `App.jsx` | Add `/profile` route; restructure navigation (3-tab bottom nav + header top menu) |
| `vite.config.js` / `main.jsx` | Ant Design `ConfigProvider` theme tokens; dark mode support |
| All feature components | Restyled in Epic 9 stories |

---

## Section 3: Recommended Approach

**Selected Path: Direct Adjustment — Add New Epics 7, 8, 9**

### Rationale

- All existing work is complete and functional — no rollback warranted
- New features are cleanly additive (new slices, new routes, new screens)
- UI revamp touches existing components but does not alter business logic
- Zero risk to data integrity or existing feature set

### Implementation Sequence

**Epic 9 → Epic 8 → Epic 7** (recommended)

| Order | Epic | Reason |
|-------|------|--------|
| 1st | Epic 9: UI Revamp | Establishes design system (theme tokens, dark mode, new nav) — all subsequent work uses the new design |
| 2nd | Epic 8: User Profile | New profile screen built in the new design; dark mode toggle lives here |
| 3rd | Epic 7: Notifications | Notification center and bell icon added to the finalized UI chrome |

### Effort Estimate

| Epic | Stories | Estimated Effort |
|------|---------|-----------------|
| Epic 9: UI Revamp | 6 stories | High — touches all screens |
| Epic 8: User Profile | 3 stories | Medium — new feature, isolated |
| Epic 7: Notifications | 3 stories | Medium — builds on existing alert logic |
| **Total** | **12 stories** | **~2–3 sprint cycles** |

### Risk Assessment

| Risk | Level | Mitigation |
|------|-------|-----------|
| Dark mode CSS conflicts | Medium | Use Ant Design `ConfigProvider` token system exclusively |
| Nav restructure breaking existing routes | Low | Keep all existing routes; only change the nav component |
| Profile data migration | Low | New IndexedDB table — no migration needed |
| Notification center complexity | Low | In-app only (no push) — simpler implementation |

---

## Section 4: Detailed Change Proposals

### A — PRD Update: Add F17–F26

**File:** `_bmad-output/planning-artifacts/prd.md`
**Section:** Functional Requirements → Post-MVP Features table

**OLD:**
```
| F13 | Camera Capture | Photo receipt, OCR via Gemini API |
| F14 | Budget Alerts | Notifications when near budget limit |
| F15 | Wallet Transfers | Transfer between wallets |
| F16 | Streaks & Badges | Gamification for rating consistency |
```

**NEW (append after F16):**
```
| F17 | Notification Center | In-app notification history with bell icon in header |
| F18 | Budget Alert Upgrade | Persistent banners + notification log for budget thresholds |
| F19 | Streak Reminders | In-app notification when no transaction logged today/this week |
| F20 | User Profile | Local profile: display name, avatar, currency pref — stored in IndexedDB |
| F21 | Profile Screen | Dedicated /profile route with editable user info and app settings |
| F22 | UI Theme Revamp | New color palette via Ant Design theme token customization |
| F23 | Dark Mode | Light/dark mode toggle, preference persisted in user profile |
| F24 | Simplified Navigation | Bottom nav: 3 tabs (Home, Add, Transactions); top header menu for secondary screens |
| F25 | Improved Card Layouts | Dashboard, list items, wallet/category cards redesigned for readability |
| F26 | Mobile UX Polish | Touch gesture support, larger tap targets, smooth page transitions |
```

**Rationale:** Formally captures all new features in the PRD for traceability.

---

### B — Architecture Update: New Slices, DB Tables, Routes, Navigation

**File:** `_bmad-output/planning-artifacts/architecture.md`

#### B1 — Redux Store

**OLD:**
```
store/slices/: transactionsSlice.js, walletsSlice.js, categoriesSlice.js
```
**NEW (add):**
```
store/slices/notificationsSlice.js   — notification items array, unread count, mark-read actions
store/slices/profileSlice.js         — displayName, avatar, currencyPref, loaded from IndexedDB
store/slices/themeSlice.js           — 'light' | 'dark', persisted via profileSlice
```

#### B2 — IndexedDB Tables

**OLD:**
```
Tables: transactions, wallets, categories
```
**NEW:**
```
Tables: transactions, wallets, categories, notifications, userProfile
```

#### B3 — Routing

**OLD:**
```
Routes: /, /transactions, /transactions/:id, /wallets, /insights, /add
Bottom nav: Home | Transactions | Add | Wallets | Categories (5 tabs)
```
**NEW:**
```
Routes: /, /transactions, /transactions/:id, /wallets, /insights, /add, /profile
Bottom nav: Home | Add | Transactions (3 tabs)
Top header menu: Wallets | Categories | Insights | Profile
```

**Rationale:** 3-tab bottom nav surfaces core frequent actions; secondary screens in header menu reduces cognitive load on mobile.

---

### C — Epics Document: Add Epics 7, 8, 9

**File:** `_bmad-output/planning-artifacts/epics.md`
**Action:** Append after Epic 6

---

**Epic 7: Notifications & Alerts**

Goal: Upgrade the existing alert system to a persistent, dismissable notification center.

| Story | Title | Description |
|-------|-------|-------------|
| 7.1 | Notification Center UI | Bell icon in app header; drawer/panel showing notification list with unread count badge |
| 7.2 | Upgrade Budget Alerts | Budget threshold events (75%, 90%, 100%+) now create persistent notification records in `notificationsSlice` + displayed in notification center |
| 7.3 | Streak Reminder Notifications | When no transaction logged today, create an in-app reminder notification on next app open |

---

**Epic 8: User Profile**

Goal: Give users a personal identity within the app and centralized settings.

| Story | Title | Description |
|-------|-------|-------------|
| 8.1 | Profile Screen | New `/profile` route: shows display name, avatar (initials or emoji), currency preference |
| 8.2 | Edit Profile | Form to update display name, avatar; changes persisted to IndexedDB `userProfile` table and `profileSlice` |
| 8.3 | App Settings on Profile | Dark/light mode toggle; notification preferences (enable/disable streak reminders); settings persisted in profile |

---

**Epic 9: UI Revamp & Polish**

Goal: Transform the app from functional to polished — new design system, dark mode, improved navigation, and better mobile UX.

| Story | Title | Description |
|-------|-------|-------------|
| 9.1 | Ant Design Theme Customization | New primary color token (e.g. teal/indigo), updated border-radius, typography scale via `ConfigProvider` |
| 9.2 | Dark Mode | `themeSlice` with light/dark toggle; Ant Design `ConfigProvider` algorithm switching (`defaultAlgorithm` vs `darkAlgorithm`) |
| 9.3 | Navigation Redesign | Simplify bottom nav to 3 tabs (Home, Add, Transactions); add top header with hamburger/menu for secondary screens |
| 9.4 | Dashboard Card Redesign | Hero balance card, income/expense summary cards, top spending redesigned with new spacing and typography |
| 9.5 | List & Detail Card Redesign | Transaction list items, wallet cards, category cards — improved visual hierarchy, icons, spacing |
| 9.6 | Mobile UX Polish | Minimum 44px tap targets, page transition animations, swipe-friendly list actions |

---

## Section 5: Implementation Handoff

### Scope Classification: **Moderate**

This change adds 3 new epics (12 stories) affecting all screens but not altering business logic. No fundamental replan needed — existing PRD goals are fully met; this is deliberate expansion.

### Handoff Plan

| Role | Responsibility |
|------|---------------|
| **Development team** | Implement all stories in sequence: Epic 9 → Epic 8 → Epic 7 |
| **Product Owner (Mas Dian)** | Review each story output; approve visual direction at start of Epic 9 (color palette, dark mode design) |
| **Scrum Master (BMAD Bob)** | Run `bmad-bmm-sprint-planning` to generate sprint plan for Epics 7–9 |

### Next Steps After Approval

1. Run `/bmad-bmm-create-epics-and-stories` to formalize Epics 7–9 with full story acceptance criteria
2. Run `/bmad-bmm-sprint-planning` to create sprint plan
3. Run `/bmad-bmm-dev-story` story by story, starting with Story 9.1

### Success Criteria

- [ ] All existing features continue to work after UI revamp
- [ ] Dark mode is visually consistent across all screens
- [ ] Notification center shows all budget alerts and streak reminders
- [ ] Profile screen accessible and editable
- [ ] Bottom nav simplified to 3 tabs, all secondary screens accessible via top menu
- [ ] `npm run lint` passes after every story
- [ ] Mobile tap targets ≥ 44px throughout

---

*Sprint Change Proposal generated by BMAD Correct Course workflow — 2026-02-18*
