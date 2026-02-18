---
stepsCompleted: [1, 2, 3, 4]
session_active: false
workflow_completed: true
ideas_generated: "50+"
session_topic: 'hemat - Personal finance tracking app with image-based transaction recording and expense rating system'
session_goals: 'Feature ideation for image-based expense tracking, rating system to evaluate if expenses are "worth it", spending insights, mobile-first PWA experience'
selected_approach: 'Progressive Technique Flow'
techniques_used: ['What If Scenarios', 'Forced Relationships', 'Mind Mapping', 'Five Whys', 'SCAMPER Method', 'Concept Blending', 'Decision Tree Mapping']
priority_themes: ['Transaction Capture', 'Rating & Gamification', 'Categories & Budgets']
---

# Brainstorming Session Results

**Facilitator:** Mas Dian
**Date:** 2026-02-18

---

## Session Overview

**Topic:** hemat - Personal finance tracking app with image-based transaction recording and expense rating system

**Goals:** Feature ideation for image-based expense tracking, rating system to evaluate if expenses are "worth it", spending insights, mobile-first PWA experience

**Core Problem:** "Hemat solves the problem of financial uncertainty - helping users feel in control of their money so they can make decisions aligned with what truly matters to them."

---

## Technique Selection

**Approach:** Progressive Technique Flow

**Progressive Techniques:**

- **Phase 1 - Expansive Exploration:** What If Scenarios + Forced Relationships
- **Phase 2 - Pattern Recognition:** Mind Mapping + Five Whys
- **Phase 3 - Idea Development:** SCAMPER Method + Concept Blending
- **Phase 4 - Action Planning:** Decision Tree Mapping

---

## Phase 1: Expansive Exploration Results

### Key Ideas Generated

**Feature: AI Receipt Extraction**
- Single receipt per transaction
- Supports digital + physical receipts
- Manual input fallback when unreadable
- Local storage using web technologies

**Feature: Rating System**
- 1-5 star rating scale
- Monthly "worth it" vs "not worth it" insights
- Historical average auto-fill for same items
- Optional rating after submit + re-rating on revisit

**Feature: Gamification**
- Weekly rating streaks
- Simple achievement badges
- Category-specific badges

**Feature: Category System**
- Auto-categorization by merchant/AI
- User-customizable categories
- Category-specific budgets

**Feature: Wallet System**
- Multiple wallets support
- Manual balance entry
- Wallet-to-wallet transfers
- Budgets are category-based, NOT wallet-based

**Feature: Insights & Comparison**
- Month-over-month comparison
- Year-over-year comparison
- Category-based comparison

---

## Phase 2: Pattern Recognition Results

### Key Themes

1. **Control** - Track, categorize, understand → feeling in control
2. **Intentionality** - Rating, budgets → spending aligned with values
3. **Habit Building** - Streaks, consistency → long-term financial health
4. **Simplicity** - Offline, PWA, single receipt → frictionless tracking

### Idea Clusters

- **Cluster 1:** Transaction Capture (Camera → AI extract → Manual → Local)
- **Cluster 2:** Rating & Insights (Stars → Gamification → Worth-it insights)
- **Cluster 3:** Organization (Categories → Budgets → Wallets → Transfers)
- **Cluster 4:** User Experience (Dashboard → Navigation → Onboarding → Notifications)

---

## Phase 3: Idea Development Results

### Concept Blended: Wallet Health Score

- Overall budget adherence per wallet
- Consistency of tracking
- "Worth it" rating ratio per wallet
- Visual health indicators (percentage scores)
- Wallet-specific recommendations
- Trend tracking (improving/declining)

---

## Phase 4: Action Planning Results

### Priority Themes Selected

1. **Theme 1: Transaction Capture** - Entry point, essential
2. **Theme 2: Rating & Gamification** - Unique differentiator
3. **Theme 3: Categories & Budgets** - Core organization

### MVP Build Sequence

| Week | Focus | Deliverables |
|------|-------|---------------|
| Week 1 | Theme 1 | Camera UI, Manual entry, Transaction list, Local storage |
| Week 2 | Theme 2 | Star rating, Worth-it calculation, Streak display |
| Week 3 | Theme 3 | Categories, Budgets, Wallets, Transfers |
| Week 4 | Integration | Connect all parts, Polish, Testing |

### MVP Scope: Ultra-Minimal UI/UX with Mocked Data

**5 Core Screens:**
1. Home Dashboard - Quick stats, recent transactions
2. Add Transaction - Camera UI + Manual form
3. Transaction Detail - With rating (1-5 stars)
4. Wallets Management - Add/Edit/Delete wallets
5. Insights - Mock charts/graphs

**MVP Features (v1.0):**
- Receipt camera capture (UI only)
- Manual transaction entry
- 1-5 star rating system
- Multiple wallets with manual balance
- Category management (auto + custom)
- Category budgets
- Local storage with seed data
- Bottom navigation

**Mocking Strategy:**
- Mock AI extraction (simulated delay → sample data)
- Mock local storage (localStorage with seed data)
- Mock rating persistence
- Mock streak/badges display
- Pre-populated sample transactions

---

## Session Summary

**Total Ideas Generated:** 50+

**Core Differentiators:**
1. Image-based transaction with AI extraction
2. 1-5 star "worth it" rating system
3. Weekly streak + badges gamification
4. Offline-first PWA (no backend initially)
5. Wallet Health Score concept

**Next Steps:**
1. Build 5-screen MVP UI with mocked data (Week 1-4)
2. Test rating UX flow
3. Validate category/budget UI
4. Backend implementation after UI complete

---

## Session Complete

🎉 **Congratulations!**

Your brainstorming session generated 50+ ideas across 4 phases, organized into actionable themes with clear implementation priorities.

**Document saved:** `_bmad-output/brainstorming/brainstorming-session-2026-02-18.md`

Ready to start building? Let me know when you want to begin implementation!
