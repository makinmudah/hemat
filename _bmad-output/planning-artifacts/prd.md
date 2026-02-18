---
stepsCompleted: ["step-01-init", "step-02-discovery", "step-03-success", "step-04-journeys", "step-06-innovation", "step-07-project-type", "step-08-scoping", "step-09-functional", "step-10-nonfunctional", "step-11-polish"]
inputDocuments: ["/_bmad-output/brainstorming/brainstorming-session-2026-02-18.md"]
workflowType: 'prd'
workflow_completed: true
classification:
  projectType: Web App (React + create-react-app + Ant Design + PWA)
  domain: Personal Finance
  complexity: Medium
  projectContext: Greenfield
  notes:
    - No social features (users don't want comparison with friends)
    - No Bank API integration
    - Receipt scanning using free Gemini API
    - Month-over-month comparison feature
    - MySQL database with REST API
    - Offline via PWA service worker
userPersonas:
  - name: Adit
    age: 25
    profile: Young Professional
    income: "Rp 8-15 million/month"
    painPoints: "Can't track where money goes, wants to save for goals"
    frustrations: "Complicated apps, too many features"
    wants: "Quick capture, clear insights, simple UI"
  - name: Budi
    age: 35
    profile: Family Breadwinner
    income: "Rp 15-25 million/month"
    painPoints: "Joint accounts, tracking family expenses"
    frustrations: "Apps that don't work offline"
    wants: "Reliable offline access, multiple wallets, budget alerts"
  - name: Citra
    age: 21
    profile: Student
    income: "Rp 1-3 million/month"
    painPoints: "Hard to save, peer pressure spending"
    frustrations: "Feel guilty about 'unworthy' purchases"
    wants: "'Worth it' rating to reflect on spending, streaks for good habits"
riskMitigation:
  onboarding: "First-time setup must be under 60 seconds"
  cameraGuide: "Clear camera guide required for receipt clarity"
  manualFallback: "Manual entry always available when OCR fails"
  immediateValue: "First insight must be immediate and valuable"
  storageOptimization: "Image compression for storage performance"
riskAssessment:
  technical:
    - risk: "Gemini API rate limits"
      likelihood: "Medium"
      impact: "High"
      mitigation: "Retry logic, manual fallback, cache responses"
    - risk: "IndexedDB storage quota"
      likelihood: "Low"
      impact: "Medium"
      mitigation: "Compress images, show storage usage"
    - risk: "PWA offline caching"
      likelihood: "Medium"
      impact: "Medium"
      mitigation: "Service worker versioning, cache invalidation"
    - risk: "Google OAuth failures"
      likelihood: "Low"
      impact: "High"
      mitigation: "Show error, allow skip/retry"
  ux:
    - risk: "Onboarding drop-off"
      likelihood: "High"
      impact: "High"
      mitigation: "Under 60-sec setup, pre-filled demo data"
    - risk: "OCR misreads"
      likelihood: "Medium"
      impact: "Medium"
      mitigation: "Clear camera guide, easy manual edit"
    - risk: "Rating fatigue"
      likelihood: "Medium"
      impact: "Medium"
      mitigation: "Make optional, show streak benefits"
    - risk: "No perceived value"
      likelihood: "High"
      impact: "High"
      mitigation: "Immediate first insight after first transaction"
  business:
    - risk: "User churn after 1 week"
      likelihood: "High"
      impact: "High"
      mitigation: "Streak reminders, quick wins"
    - risk: "Feature scope creep"
      likelihood: "High"
      impact: "Medium"
      mitigation: "Stick to MVP, defer features"
    - risk: "Gemini API costs (if scaling)"
      likelihood: "Medium"
      impact: "Medium"
      mitigation: "Monitor usage, plan tier upgrade"
scampER:
  combine:
    - "Rating + Budget: 'Rated spending' progress showing worth-it vs not-worth-it"
    - "Categories + Time: Monthly category pulse visualization"
  adapt:
    - "Rating prompt: Adapt to in-app tap"
    - "Gemini OCR: Adapt for Indonesian receipt formats"
  modify:
    - "Streak: Category-specific streaks"
    - "Badges: Time-based badges (Monthly, Yearly)"
  putToOtherUses:
    - "Rating data: Merchant recommendations"
    - "Category patterns: Budget suggestions"
  eliminate:
    - "Real backend API: Eliminated for MVP (use dummy data)"
    - "Export: Eliminated (keep simple)"
    - "Social features: Eliminated (users don't want)"
  reverse:
    - "Budget display: Show 'remaining' not just 'spent'"
    - "Rating: Auto-suggest rating based on category average"
architectureDecisions:
  frontend:
    framework: "React with create-react-app + Ant Design"
    rationale: "Speed of development, proven PWA support, Ant Design fits Indonesian UI patterns"
  stateManagement:
    solution: "Redux (Redux Toolkit)"
    rationale: "Simple, predictable state, redux-persist for offline"
  routing:
    solution: "React Router v5"
    routes:
      - "/login" - "Google Auth"
      - "/" - "Dashboard (protected)"
      - "/wallets" - "Wallet management"
      - "/transactions" - "Transaction list"
      - "/transactions/:id" - "Transaction detail + rating"
      - "/insights" - "Spending insights"
      - "/settings" - "App settings"
  authentication:
    solution: "Google SSO (OAuth 2.0)"
    rationale: "Simple login, no password management, familiar for Indonesian users"
  ocr:
    solution: "Gemini API (free tier)"
    rationale: "Free (critical for MVP), good accuracy for receipt text"
    mitigation: "Show loading state, offer manual entry fallback"
  storage:
    database: "MySQL"
    protocol: "REST API"
    mvp: "Use dummy/mock data (no real backend)"
    offline: "PWA service worker for caching"
  pwa:
    strategy: "Service Worker + Web App Manifest"
    features: "Offline-first, Add to home screen, Push notifications"
stakeholderRecommendations:
  architect:
    name: "Winston"
    role: "Architect"
    recommendation: |
      **State Management (Redux):**
      - Use Redux Toolkit with createSlice for each domain (receipts, ratings, wallets, categories)
      - Normalize state with IDs as keys for O(1) lookups
      - Use createAsyncThunk for Gemini API calls with retry logic (3 attempts, exponential backoff)
      - Persist Redux state to IndexedDB via redux-persist with custom storage adapter
      
      **Routing (React Router v5):**
      - Use Switch (v5) not Routes (v6) - wrap routes in exact path matching
      - Use useHistory (v5) not useNavigate (v6) for programmatic navigation
      - Implement lazy loading with React.lazy + Suspense for route-based code splitting
      - Use withRouter HOC for class components, hooks for functional components
      
      **Offline Strategy:**
      - Service Worker with Workbox for caching static assets and API responses
      - IndexedDB via Dexie.js for structured offline storage
      - Queue mutations when offline, sync when online
      
  pm:
    name: "John"
    role: "Product Manager"
    recommendation: |
      **MVP Priority:**
      1. Transaction capture flow (camera → review → save)
      2. Rating system (1-5 stars, post-transaction)
      3. Wallet CRUD + category management
      
      **Success Metrics:**
      - First transaction < 30 seconds
      - Rating completion rate > 70%
      - Day-7 retention via streak notifications
      
      **User Flow Focus:**
      - Bottom nav: Home | Add | Wallets | Insights
      - No authentication gate for MVP (defer Google OAuth)
      - Demo data pre-loaded for immediate value
      
      **Routing (React Router v5):**
      - /login → Google Auth
      - / → Dashboard (protected)
      - /wallets → Wallet management
      - /transactions → Transaction list
      - /transactions/:id → Transaction detail + rating
      - /insights → Spending insights
      - /settings → App settings
---

# Product Requirements Document - hemat

**Author:** Mas Dian
**Date:** 2026-02-18

## Success Criteria

### User Success

- First transaction completed in < 30 seconds
- User understands their spending pattern within 7 days
- User can answer: "Was this purchase worth it?" after each transaction
- Streak maintained for 4+ weeks (habit formation)

### Business Success

- Day-1 retention: Users return to add second transaction
- Day-7 retention: Active users with 3+ transactions
- Day-30 retention: Users checking insights weekly
- Rating completion rate: > 70% of transactions rated

### Technical Success

- PWA loads in < 3 seconds on 3G
- Offline mode: Full functionality without internet
- OCR success rate: > 80% readable receipts
- Data persistence: Zero data loss

### Measurable Outcomes

| Metric | Target |
|--------|--------|
| First transaction time | < 30 seconds |
| Rating completion rate | > 70% |
| Day-7 retention | > 50% |
| OCR success rate | > 80% |
| PWA load time (3G) | < 3 seconds |

## Product Scope

### MVP - Minimum Viable Product

- Transaction capture (manual + camera)
- 1-5 star rating system
- Wallet CRUD (multiple wallets)
- Category management with budgets
- Offline-first PWA
- Basic insights dashboard
- **Dummy/mock data** (no real backend)

### Growth Features (Post-MVP)

- Gemini OCR integration
- Month-over-month comparison
- Streak/badges gamification
- Wallet-to-wallet transfers
- Budget alerts

### Vision (Future)

- Wallet Health Score
- "Future You" spending projection
- AI-powered budget suggestions
- Category-specific streaks

## Innovation: "Worth It" Rating System

### What "Worth It" Means

The rating system is NOT about cheap vs expensive. It's about **personal value assessment**:

- **Worth it** = The purchase delivered value/satisfaction
- **Not worth it** = The purchase didn't meet expectations

### Examples

| Purchase | Amount | Rating | Reason |
|----------|--------|--------|--------|
| Premium coffee | Rp 45,000 | ★★★★★ | Delicious, enjoyed every sip |
| Cheap instant coffee | Rp 5,000 | ★★☆☆☆ | Taste terrible, wasted money |
| Impulse snack | Rp 25,000 | ★☆☆☆☆ | Bought but didn't want it |
| Treat after hard work | Rp 100,000 | ★★★★★ | Deserved reward |

### Key Insight

**"Worth it" is subjective** - Rp 50,000 can be worth it for one person but not another. The app helps users **define their own value criteria** through consistent rating.

### Value Calculation: Frequency & Durability

The app helps users calculate value by tracking:

1. **Frequency of Use/Visit**
   - How often do they return to the same place/merchant?
   - How often do they repurchase the same item?
   
2. **Item Durability**
   - Did the item break quickly (bad value)?
   - Did it last long (good value)?
   
3. **Cost Per Use**
   - Rp 500,000 jacket worn 50 times = Rp 10,000/use = WORTH IT
   - Rp 100,000 shirt worn once = Rp 100,000/use = NOT WORTH IT

### Insights Generated

The app provides insights like:
- "This merchant: You've visited 10 times this month - that's Rp 75,000 average per visit"
- "This item lasted 3 months - that's great value!"
- "You rated this merchant 4/5 stars average - consistent satisfaction!"

### Implementation: Simple User Interactions

**User Flow:**

1. **Add Item** - Select frequency preset: Daily → Weekly → Monthly → Rarely → One-time
2. **Log Use** - Tap "+" button when used
3. **View Insight** - See value score on detail page

### Implementation: UI Design

1. **Value Score Badge** - Stars derived from use frequency on each item
2. **Insight Card** - "This item pays for itself after X uses" - detail view only
3. **Color Coding** - Green (high value) → Yellow → Red (low value)

### Implementation: Redux State

**New Slice: `valueMetrics`**
```javascript
{
  itemId: {
    useCount: number,
    lastUsed: timestamp,
    initialFrequency: 'daily' | 'weekly' | 'monthly' | 'rarely'
  }
}
```

- Computed selector derives valueScore (1-5) from useCount / expectedUses ratio
- Persist to localStorage (no backend changes for MVP)

## User Journeys

### Journey 1: Citra (Student) - First Time User

**Opening Scene:** Citra downloads hemat from browser, wants to track her monthly allowance.

**Rising Action:**
1. Opens app → sees clean dashboard with sample data
2. Taps "+" to add first transaction
3. Enters manually: "Boba" - Rp 25,000 - Food
4. Saves → sees transaction in list

**Climax:** Clicks on transaction → rates ★★★★☆ (worth it!)
5. Opens Insights → sees spending breakdown
6. Notices streak: "Rate 3 more to start your streak!"

**Resolution:** "This is easy! I can actually see where my money goes."

### Journey 2: Adit (Young Professional) - Capture Receipt

**Opening Scene:** Adit just finished lunch (Rp 75,000), has receipt.

**Rising Action:**
1. Opens app → taps camera icon
2. Takes photo of receipt
3. App shows "Processing..." → extracts: "Chicken Rice - Rp 75,000"
4. Reviews/edits → saves
5. Prompts: "Rate this?" → ★★★★★

**Climax:** 
- App shows: "This month's food spending: Rp 1,200,000"
- "That's 15% less than last month! 💪"

**Resolution:** "Finally, I know exactly what I spent on food."

### Journey 3: Budi (Family Breadwinner) - Multiple Wallets

**Opening Scene:** Budi gets salary, needs to allocate to different expenses.

**Rising Action:**
1. Opens Wallets → sees: Cash, Bank BCA, GoPay
2. Adds new wallet: "Tabungan Keluarga" - Rp 5,000,000
3. Creates category budgets: Food Rp 2M, Transport Rp 1M, Kids Rp 1.5M
4. Makes transfer: Bank BCA → Cash (Rp 500,000)

**Climax:**
- Budget alert: "Food budget 80% spent this week"
- Checks: Actually overspent by Rp 200,000

**Resolution:** "Good catch! I'll cut food spending next week."

### Journey Requirements Summary

| Capability | Required By |
|-----------|-------------|
| Onboarding with sample data | Citra, Adit, Budi |
| Manual transaction entry | Citra, Adit, Budi |
| Camera capture | Adit, Budi |
| Rating system | Citra, Adit |
| Insights dashboard | Citra, Adit, Budi |
| Multiple wallets | Budi |
| Category budgets | Budi |
| Budget alerts | Budi |
| Offline support | Budi |

## Domain-Specific Requirements

### Data Architecture

- **Database:** MySQL
- **Protocol:** REST API
- **MVP Phase:** Use dummy/mock data (no real backend)
- **Offline:** PWA service worker for caching

### Key Technical Considerations

1. **MVP (Mock Data)**
   - Pre-populated sample transactions
   - Mock API responses
   - Local state management with Redux

2. **Post-MVP (Real Backend)**
   - MySQL database connection
   - REST API integration
   - Offline sync with service worker

3. **Indonesian Market**
   - Currency format: Rp 1.000.000
   - No decimal (Rupiah)
   - Gemini OCR for Indonesian receipts

## Web App Specific Requirements

### Browser & Platform

- **Type:** Single Page Application (SPA) with PWA
- **Browser Support:** Modern browsers (Chrome, Firefox, Safari, Edge - latest 2 versions)
- **Platform:** Desktop and Mobile web

### Design Approach

- **Mobile First:** Designed for mobile first, scales up to desktop
- **Responsive:** Adapts to all screen sizes
- **Offline-First:** Works without internet via PWA service worker

### Performance Targets

- **Load Time:** Accessible on slow internet (2G/3G)
- **Optimizations:**
  - Code splitting (React.lazy)
  - Image compression
  - Service worker caching
  - Minimal bundle size

### Accessibility

- **Level:** Good practice (WCAG Level A compliance)
- **Requirements:**
  - Keyboard navigation
  - Screen reader compatible
  - Sufficient color contrast
  - Touch-friendly targets (min 44px)

## Project Scoping & Phased Development

### MVP Strategy & Philosophy

**MVP Approach:** Experience MVP - Focus on delivering a seamless user experience with core tracking functionality

**Philosophy:** Ship a working app that users can use immediately with dummy data for UI testing

### MVP Feature Set (Phase 1)

**Core User Journeys Supported:**
1. Citra (First Time User) - Add transaction, rate, view insights
2. Adit (Professional) - Add transaction, view list
3. Budi (Family) - View wallets, categories

**Must-Have Capabilities:**
- Dashboard with sample transactions
- Add transaction (manual entry)
- Transaction list view
- Rating system (1-5 stars)
- Wallets list
- Categories list
- Basic insights

### Post-MVP Features

**Phase 2 (Growth):**
- Camera capture with Gemini OCR
- Multiple wallets with transfers
- Budget alerts
- Streaks & badges gamification

**Phase 3 (Expansion):**
- Wallet Health Score
- "Future You" projection
- AI budget suggestions
- Category-specific streaks

### Risk Mitigation Strategy

| Risk | Mitigation |
|------|------------|
| OCR complexity | Defer to Phase 2 |
| Real backend | Use dummy data for MVP |
| Offline sync | PWA caching only |

## Functional Requirements

### Core Features (MVP)

| ID | Feature | Description |
|----|---------|-------------|
| F1 | Dashboard | Display overview: total balance, recent transactions, quick stats |
| F2 | Transaction List | View all transactions with filter/sort |
| F3 | Add Transaction | Manual entry form: amount, category, wallet, notes |
| F4 | Transaction Detail | View transaction details with edit/delete |
| F5 | Rating System | Rate transactions 1-5 stars (worth it assessment) |
| F6 | Wallets Management | View, add, edit, delete wallets with balances |
| F7 | Categories | View categories with budget limits |
| F8 | Insights | Basic spending insights and charts |
| F9 | Dummy Data | Pre-populated sample transactions for testing |
| F10 | Local Persistence | Save data to localStorage |
| F11 | Bottom Navigation | Home, Add, Wallets, Insights |
| F12 | Routing | React Router v5 with protected routes |

### Post-MVP Features (Phase 2)

| ID | Feature | Description |
|----|---------|-------------|
| F13 | Camera Capture | Photo receipt, OCR via Gemini API |
| F14 | Budget Alerts | Notifications when near budget limit |
| F15 | Wallet Transfers | Transfer between wallets |
| F16 | Streaks & Badges | Gamification for rating consistency |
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

## Non-Functional Requirements

### Performance

| Requirement | Target |
|------------|--------|
| Initial load | < 3 seconds on 3G |
| Time to interactive | < 5 seconds |
| Bundle size | < 500KB (gzipped) |

### Reliability

| Requirement | Target |
|------------|--------|
| Data persistence | Zero data loss |
| Offline mode | Full functionality without internet |
| Error handling | Graceful degradation with user feedback |

### Usability

| Requirement | Target |
|------------|--------|
| Onboarding time | < 60 seconds |
| Task completion | Add transaction < 30 seconds |
| Accessibility | WCAG Level A |

### Security

| Requirement | Target |
|------------|--------|
| Authentication | Google OAuth 2.0 |
| Data storage | Local + encrypted in transit |
| Session | Secure token management |

### Scalability (Post-MVP)

| Requirement | Target |
|------------|--------|
| API rate limits | Handle Gemini API limits |
| Database | MySQL with REST API |
| Offline sync | Queue + sync when online |
