---
stepsCompleted: [1, 2, 3]
inputDocuments: ["/_bmad-output/planning-artifacts/prd.md", "/_bmad-output/planning-artifacts/architecture.md"]
workflowType: 'epics'
project_name: 'hemat'
user_name: 'Mas Dian'
date: '2026-02-18'
---

# hemat - Epic Breakdown

## Overview

This document provides the complete epic and story breakdown for hemat, decomposing the requirements from the PRD, Architecture requirements into implementable stories.

## Requirements Inventory

### Functional Requirements

**MVP Features (F1-F12):**

| ID | Requirement |
|----|-------------|
| F1 | Dashboard - Display overview: total balance, recent transactions, quick stats |
| F2 | Transaction List - View all transactions with filter/sort |
| F3 | Add Transaction - Manual entry form: amount, category, wallet, notes |
| F4 | Transaction Detail - View transaction details with edit/delete |
| F5 | Rating System - Rate transactions 1-5 stars (worth it assessment) |
| F6 | Wallets Management - View, add, edit, delete wallets with balances |
| F7 | Categories - View categories with budget limits |
| F8 | Insights - Basic spending insights and charts |
| F9 | Dummy Data - Pre-populated sample transactions for testing |
| F10 | Local Persistence - Save data to IndexedDB |
| F11 | Bottom Navigation - Home, Add, Wallets, Insights |
| F12 | Routing - React Router v5 with protected routes |

**Post-MVP (F13-F16):**

| ID | Requirement |
|----|-------------|
| F13 | Camera Capture - Photo receipt, OCR via Gemini API |
| F14 | Budget Alerts - Notifications when near budget limit |
| F15 | Wallet Transfers - Transfer between wallets |
| F16 | Streaks & Badges - Gamification for rating consistency |

### NonFunctional Requirements

| Category | Requirements |
|----------|--------------|
| **Performance** | < 3s load on 3G, < 500KB bundle |
| **Reliability** | Zero data loss, offline mode |
| **Usability** | < 60s onboarding, < 30s add transaction, WCAG Level A |
| **Security** | Google OAuth 2.0, secure token management |

### Additional Requirements

- **Starter Template**: CRA with PWA template
- **Data Storage**: IndexedDB via Dexie.js
- **Project Structure**: Feature-based folder organization
- **State**: Redux Toolkit with slices per feature
- **Forms**: Ant Design Form components
- **Layout**: Ant Design Grid (Row/Col)

### FR Coverage Map

| Epic | Features Covered |
|------|------------------|
| Epic 1: Project Setup | F9, F10, F11, F12 |
| Epic 2: Core Transactions | F1, F2, F3, F4, F5 |
| Epic 3: Wallet Management | F6 |
| Epic 4: Categories & Budgets | F7 |
| Epic 5: Insights | F8 |
| Epic 6: Post-MVP Features | F13, F14, F15, F16 |

## Epic List

- Epic 1: Project Setup & Infrastructure
- Epic 2: Transaction Management
- Epic 3: Wallet Management
- Epic 4: Categories & Budgets
- Epic 5: Insights & Analytics
- Epic 6: Post-MVP Features (Future)

---

## Epic 1: Project Setup & Infrastructure

**Goal:** Set up the complete development environment, project structure, and core infrastructure.

### Story 1.1: Initialize Project with CRA PWA Template

As a developer,
I want to initialize the project with create-react-app PWA template,
So that I have a working React app with PWA capabilities.

**Acceptance Criteria:**

**Given** Node.js 18+ is installed
**When** I run `npx create-react-app hemat --template cra-template-pwa`
**Then** A new React project is created with PWA support
**And** The app can be installed as a PWA

### Story 1.2: Install Dependencies

As a developer,
I want to install all required dependencies,
So that the project has all necessary libraries.

**Acceptance Criteria:**

**Given** The CRA project exists
**When** I run `npm install antd @reduxjs/toolkit react-redux react-router-dom@5 dexie`
**Then** All dependencies are installed without errors

### Story 1.3: Set Up Feature-Based Folder Structure

As a developer,
I want to create the feature-based folder structure,
So that code is organized by feature.

**Acceptance Criteria:**

**Given** The project exists
**When** I create the folder structure: features/, shared/, store/
**Then** The folder structure matches the architecture decision

### Story 1.4: Configure Redux Store

As a developer,
I want to configure the Redux store with slices,
So that state management is ready.

**Acceptance Criteria:**

**Given** Redux Toolkit is installed
**When** I create store/index.js and store/slices/
**Then** Redux store is configured with Provider

### Story 1.5: Set Up IndexedDB with Dexie

As a developer,
I want to set up IndexedDB using Dexie.js,
So that data can be persisted locally.

**Acceptance Criteria:**

**Given** Dexie.js is installed
**When** I create the database configuration
**Then** IndexedDB is ready with tables for transactions, wallets, categories

### Story 1.6: Configure React Router v5

As a developer,
I want to set up React Router v5 with bottom navigation,
So that users can navigate between screens.

**Acceptance Criteria:**

**Given** React Router v5 is installed
**When** I configure routes and navigation
**Then** All routes are accessible: /, /transactions, /wallets, /insights

### Story 1.7: Add Dummy Data

As a developer,
I want to add pre-populated sample transactions,
So that the app has demo data for testing.

**Acceptance Criteria:**

**Given** IndexedDB is configured
**When** I seed the database with sample data
**Then** The app displays sample transactions, wallets, categories on first load

---

## Epic 2: Transaction Management

**Goal:** Implement complete transaction lifecycle from adding to rating.

### Story 2.1: View Dashboard

As a user,
I want to see the dashboard with overview,
So that I can quickly see my financial status.

**Acceptance Criteria:**

**Given** The user is logged in
**When** The dashboard loads
**Then** Total balance, recent transactions, and quick stats are displayed

### Story 2.2: View Transaction List

As a user,
I want to view all transactions with filtering and sorting,
So that I can find specific transactions.

**Acceptance Criteria:**

**Given** Transactions exist
**When** The user views the transaction list
**Then** All transactions are displayed with filter/sort options

### Story 2.3: Add Transaction Manually

As a user,
I want to manually add a transaction with amount, category, wallet, and notes,
So that I can record my spending.

**Acceptance Criteria:**

**Given** The add transaction form
**When** I enter amount, select category, select wallet, add notes, and save
**Then** The transaction is saved to IndexedDB and appears in the list

### Story 2.4: View Transaction Detail

As a user,
I want to view transaction details with edit/delete options,
So that I can review or modify my transactions.

**Acceptance Criteria:**

**Given** A transaction exists
**When** I click on a transaction
**Then** The detail view shows all information with edit/delete options

### Story 2.5: Rate Transaction

As a user,
I want to rate a transaction 1-5 stars,
So that I can track if the purchase was "worth it".

**Acceptance Criteria:**

**Given** A transaction exists
**When** I rate it 1-5 stars
**Then** The rating is saved and used for insights

---

## Epic 3: Wallet Management

**Goal:** Implement wallet CRUD and balance tracking.

### Story 3.1: View Wallets

As a user,
I want to view all my wallets with balances,
So that I know how much money I have in each wallet.

**Acceptance Criteria:**

**Given** Wallets exist
**When** I navigate to wallets
**Then** All wallets with balances are displayed

### Story 3.2: Add Wallet

As a user,
I want to add a new wallet with name and balance,
So that I can track multiple accounts.

**Acceptance Criteria:**

**Given** The add wallet form
**When** I enter name and initial balance, then save
**Then** The wallet is created and appears in the list

### Story 3.3: Edit Wallet

As a user,
I want to edit a wallet's name or balance,
So that I can correct mistakes.

**Acceptance Criteria:**

**Given** A wallet exists
**When** I edit the wallet details
**Then** The changes are saved

### Story 3.4: Delete Wallet

As a user,
I want to delete a wallet,
So that I can remove accounts I no longer use.

**Acceptance Criteria:**

**Given** A wallet exists
**When** I delete the wallet
**Then** The wallet is removed (transactions remain but unlinked)

---

## Epic 4: Categories & Budgets

**Goal:** Implement category management with budget limits.

### Story 4.1: View Categories

As a user,
I want to view all categories with their budget limits,
So that I can see my spending categories.

**Acceptance Criteria:**

**Given** Categories exist
**When** I navigate to categories
**Then** All categories with budgets are displayed

### Story 4.2: Add Category

As a user,
I want to add a new category with budget limit,
So that I can organize my spending.

**Acceptance Criteria:**

**Given** The add category form
**When** I enter name and budget limit, then save
**Then** The category is created

### Story 4.3: Edit Category

As a user,
I want to edit a category's name or budget,
So that I can adjust my budgets.

**Acceptance Criteria:**

**Given** A category exists
**When** I edit the category
**Then** The changes are saved

### Story 4.4: Delete Category

As a user,
I want to delete a category,
So that I can remove unused categories.

**Acceptance Criteria:**

**Given** A category exists
**When** I delete the category
**Then** The category is removed (transactions remain but uncategorized)

---

## Epic 5: Insights & Analytics

**Goal:** Implement spending insights and visualizations.

### Story 5.1: View Spending Insights

As a user,
I want to view spending insights and charts,
So that I can understand my spending patterns.

**Acceptance Criteria:**

**Given** Transactions exist
**When** I navigate to insights
**Then** Spending breakdown by category is displayed

### Story 5.2: View Budget Progress

As a user,
I want to see budget progress per category,
So that I know how much I've spent vs. budget.

**Acceptance Criteria:**

**Given** Categories with budgets exist
**When** I view insights
**Then** Progress bars show spent vs. budget per category

---

## Epic 6: Post-MVP Features (Future)

**Goal:** Advanced features for future phases.

### Story 6.1: Camera Capture with OCR (Post-MVP)

As a user,
I want to capture a receipt photo and extract data with Gemini API,
So that I can quickly add transactions.

### Story 6.2: Budget Alerts (Post-MVP)

As a user,
I want to receive notifications when near budget limit,
So that I can control my spending.

### Story 6.3: Wallet Transfers (Post-MVP)

As a user,
I want to transfer money between wallets,
So that I can manage my funds.

### Story 6.4: Streaks & Badges (Post-MVP)

As a user,
I want to earn streaks and badges for consistent rating,
So that I stay motivated to track my spending.
