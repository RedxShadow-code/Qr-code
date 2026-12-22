<div align="center">
  <a href="/">
    <img 
      src="assets/logo.png" 
      alt="Foodie Bite & Sri Harivansh Kitchens — Multi-Tenant QR Digital Menu Platform SaaS Logo" 
      width="150" 
      height="150" 
      style="border-radius: 50%; object-fit: contain; box-shadow: 0 16px 40px rgba(0,0,0,0.15); border: 3.5px solid #D4AF37; background: #FFFDF9; padding: 6px; display: inline-block; margin: 18px auto;" 
    />
  </a>
  <h1 align="center" style="margin-top: 12px; margin-bottom: 6px; font-weight: 800; font-size: 2.35rem; color: #1A202C;">Foodie Bite &bull; Sri Harivansh Kitchens</h1>
  <p align="center" style="font-size: 1.15rem; color: #4A5568; margin-top: 0;">
    <strong>Multi-Tenant QR Digital Menu SaaS Platform (v1)</strong>
  </p>
  <p align="center">
    <em>Zero-Friction Camera-Scanned Menus &bull; Real-Time Order Status Tracker &bull; Offline Auto-Sync &bull; Figma Design Exporter &bull; Kitchen Display System (KDS) &bull; Sentry Telemetry</em>
  </p>

  <p align="center">
    <a href="#license--alternative-recommendations"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
    <a href="#installation-instructions"><img src="https://img.shields.io/badge/Stack-React%2019%20%7C%20TypeScript%20%7C%20Express%20%7C%20Tailwind-emerald.svg" alt="Stack" /></a>
    <a href="#feature-matrix--priority-tiers"><img src="https://img.shields.io/badge/Release-v1.0.0-gold.svg" alt="Release v1.0.0" /></a>
    <a href="#figma-design-system-exporter--front-end-blueprints"><img src="https://img.shields.io/badge/Design%20Kit-Figma%20Tokens%20JSON-purple.svg" alt="Figma Tokens" /></a>
    <a href="#production-monitoring--sentry-telemetry"><img src="https://img.shields.io/badge/Telemetry-Sentry%20React%20v11-orange.svg" alt="Sentry Telemetry" /></a>
  </p>
</div>

---

## Table of Contents
1. [Project Title & Description](#project-title--description)
2. [Feature Matrix & Priority Tiers](#feature-matrix--priority-tiers)
3. [Installation Instructions](#installation-instructions)
4. [Usage Guide](#usage-guide)
   - [Diner Experience (Zero-Friction QR Scan)](#1-diner-experience-zero-friction-qr-scan)
   - [Real-Time Diner Order Status Tracking View](#2-real-time-diner-order-status-tracking-view)
   - [Offline Order Flow & Automatic Synchronization](#3-offline-order-flow--automatic-synchronization)
   - [Figma Design System Exporter & Front-End Blueprints](#4-figma-design-system-exporter--front-end-blueprints)
   - [Voice-Controlled Ordering (Web Speech API)](#5-voice-controlled-ordering-browser-native-web-speech-api)
   - [Restaurant Owner Experience & Onboarding](#6-restaurant-owner-experience--onboarding)
   - [Kitchen Operations Screen (KDS)](#7-kitchen-operations-screen-kds)
   - [Front Desk Cash Register & Tender Change Calculator](#8-front-desk-cash-register--tender-change-calculator)
   - [Performance Stress Test & Concurrency Simulation Suite](#9-performance-stress-test--concurrency-simulation-suite)
   - [Super Admin Platform Oversight](#10-super-admin-platform-oversight)
5. [Resilience, Offline & Error Recovery](#resilience-offline--error-recovery)
   - [Production Monitoring & Sentry Telemetry](#production-monitoring--sentry-telemetry)
   - [Network Disconnection & Live Reconnecting Overlay](#network-disconnection--live-reconnecting-overlay)
   - [Dedicated 404 Error Recovery Page](#dedicated-404-error-recovery-page)
6. [Architecture & Technology Stack](#architecture--technology-stack)
7. [Pre-Configured Test Credentials](#pre-configured-test-credentials)
8. [Contribution Guidelines](#contribution-guidelines)
9. [License & Alternative Recommendations](#license--alternative-recommendations)

---

## Project Title & Description

**Foodie Bite / Sri Harivansh Kitchens** is an enterprise-grade, high-reliability **Multi-Tenant QR Digital Menu Platform SaaS (v1)**. Designed specifically for high-velocity culinary hospitality operators, it solves the physical menu dilemma by replacing slow paper menus and clunky native apps with instant, browser-based QR digital menus accessible on any smartphone camera in under a second.

### Key Value Propositions
- **Zero-Friction Diner Access**: Diners point their native iOS or Android camera at a tabletop QR standee to immediately browse high-resolution dishes, dietary badges, and spice levels—no account creation, app downloads, or passwords required.
- **Real-Time Diner Order Tracking**: Full 4-stage visual progress tracker (Received &rarr; Cooking in Kitchen &rarr; Dispatched to Table &rarr; Served) with live prep countdown, itemized bill, and 1-tap waiter call button.
- **Offline Table Ordering with Auto-Sync**: Seamlessly queues orders when internet drops, saves them safely on the device, and automatically transmits them to the kitchen display screen as soon as connectivity resumes.
- **Admin Figma Design System Exporter**: Built-in design studio tool allowing owners and UI/UX designers to export complete W3C Design Tokens, Figma-ready HTML blueprints, SVG vector frames, and redesign documentation in 1 click.
- **Hierarchical Menu Architecture**: Flexible three-tier data hierarchy (`Category` &rarr; `Subcategory (optional)` &rarr; `Item`) with price variants, dietary tags (Sattvic, Jain, Vegan, Gluten-Free), and preparation descriptions.
- **Real-Time "86" Sold-Out Toggles**: Kitchens or managers can mark any dish unavailable with a single tap, propagating immediately across all scanned diner phones and KDS stations.
- **Browser-Native Voice Ordering**: Diners can speak their order naturally in English or Hindi (e.g., *"Add 2 Paneer Butter Masala"* or *"Ek Masala Dosa"*) using the W3C Web Speech API—running 100% locally with **zero paid external AI tokens or server fees**.
- **Front Desk Cash Register & Tender Calculator**: Internal POS cashier workflow for physical bill settlement, exact cash calculation, fast denomination breakdown, and instant change-due computation.
- **Proactive Crash Telemetry (Sentry)**: Enterprise error boundaries with `@sentry/react` tracking, component stack captures, user breadcrumbs, and diagnostic event IDs.

---

## Feature Matrix & Priority Tiers

Adhering strictly to `QR_Digital_Menu_Platform_Feature_List_v1.md`, all platform capabilities follow an explicit priority framework:

| Priority Tier | Definition | Core Modules Included | Status |
| :--- | :--- | :--- | :--- |
| **`P0` (Launch Blockers)** | Core MVP capabilities required for production launch. | &bull; Instant QR Scan & View (`/menu`)<br/>&bull; Category &rarr; Item Hierarchy<br/>&bull; Dish Name, Price, Description & Image<br/>&bull; Dietary Tags & Spice Level Indicators<br/>&bull; Mobile-First Responsive Scan Layout<br/>&bull; Real-Time Diner Order Tracking (`/order-status`)<br/>&bull; Offline Table Ordering & Background Sync<br/>&bull; Restaurant Owner Registration (`/register-restaurant`)<br/>&bull; Category & Item Catalog Builder<br/>&bull; High-Resolution Printable Table QR Generator<br/>&bull; Super Admin Tenant Directory & Status Toggles<br/>&bull; 404 Error Recovery (`/404`)<br/>&bull; Network Reconnection Banner & Offline Guard (`/offline`) | **Implemented & Verified** |
| **`P1` (Fast-Follows)** | High-value operational workflows shipped post-MVP. | &bull; Admin Figma Design System Exporter (`/admin` &rarr; Figma Kit)<br/>&bull; Full-Text Menu Search & Dietary Filter Chips<br/>&bull; Real-Time "Currently Unavailable" (86) Toggles<br/>&bull; Kitchen Display System (`/kitchen-kds`)<br/>&bull; Front Desk Cash Register & Tender Change (`/cash`)<br/>&bull; Concurrency Stress Testing Suite (`/stress-test`)<br/>&bull; Sentry Runtime Telemetry & Crash Boundaries<br/>&bull; Super Admin Test Credentials Engine (`/credentials`)<br/>&bull; Immutable Security Audit Logs<br/>&bull; Multi-Location Branch Switcher<br/>&bull; Browser-Native Voice Ordering (Web Speech API)<br/>&bull; Live Mobile Viewport Preview | **Implemented & Verified** |
| **`P2` (Deferred)** | Explicitly out of scope for v1. | &bull; Public Guest Reviews & Star Ratings<br/>&bull; Customer Loyalty & Reward Point Programs<br/>&bull; Third-Party POS Hardware Sync<br/>&bull; Online Payment Gateways & External Checkout | **Explicitly Deferred** |

---

## Installation Instructions

### Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher (or `bun` / `pnpm`)

### 1. Clone the Repository
```bash
git clone https://github.com/your-org/qr-digital-menu-platform.git
cd qr-digital-menu-platform
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to create your local `.env` configuration:
```bash
cp .env.example .env
```

Review and populate the required environment variables:
```env
# Server Port (Default is 3000)
PORT=3000

# Client Configuration
VITE_APP_TITLE="Sri Harivansh Kitchens"
VITE_API_BASE_URL="/api"

# Production Crash Telemetry (Optional)
VITE_SENTRY_DSN="https://examplePublicKey@o0.ingest.sentry.io/0"
VITE_SENTRY_ENVIRONMENT="development"
VITE_SENTRY_TRACES_SAMPLE_RATE="1.0"
```

### 4. Run Development Server
The application runs a unified full-stack Node/Express + Vite server:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:3000`.

### 5. Validate TypeScript & Linter
```bash
npm run lint
```

### 6. Build for Production
```bash
npm run build
```

---

## Usage Guide

### 1. Diner Experience (Zero-Friction QR Scan)
- **Menu Entry**: Navigate to `/menu` or scan a simulated table QR code (e.g., `/menu?table=04&tenant=sri-harivansh`).
- **Category Browsing**: Tap horizontal category chips (Main Course, Starters, Breads, Desserts, Beverages) to scroll smoothly through sections.
- **Dietary Filters**: Toggle instant filters for **Pure Veg**, **Jain Friendly** (no onion/garlic), **Vegan**, and **High Spice**.
- **Item Details**: Tap any dish to view ingredients, nutritional insights, and regional heritage details.

### 2. Real-Time Diner Order Status Tracking View
- **Access**: Navigate to `/order-status/:orderId`, `/status/:orderId`, or `/track`. Accessible directly from the floating order pill on the diner menu or immediately after checkout.
- **4-Stage Stepper Progression**:
  1. **Order Received & Confirmed**: Ticket timestamped and queued on the Kitchen KDS.
  2. **Cooking in Kitchen**: Active chef animation, cook window progress, and estimated time remaining (e.g. `~10 mins`).
  3. **Dispatched / Ready for Table**: Notification that food is plated hot and en route to Table `04` (or ready at pickup counter).
  4. **Served & Completed**: Bill confirmation and satisfaction card.
- **Interactive Actions**:
  - **Call Waiter**: Alerts the floor captain with the exact table number.
  - **Add More Items**: Returns to the menu to add extra breads or desserts to the existing table tab.
  - **Copy Track ID**: One-tap copy of the alphanumeric order reference for diner peace of mind.

### 3. Offline Order Flow & Automatic Synchronization
- **Zero Interruption Dining**: Diners can place table orders even if restaurant Wi-Fi drops or mobile signal is weak in basement dining rooms.
- **Queueing Engine (`src/services/offlineOrderSync.ts`)**:
  - Orders are stored in local persistent device storage with complete itemization, table number, and dietary modifications.
  - The diner receives an immediate confirmation with an amber **"Order Saved Offline — Auto-Sync Ready"** badge.
- **Automatic Background Sync**:
  - Automatically listens for `window.addEventListener('online')` and Service Worker sync events.
  - As soon as connectivity restores, orders are seamlessly dispatched to `/api/orders` and Firestore without user intervention.
  - Displays a green confirmation toast and sounds a subtle success chime upon kitchen receipt.

### 4. Figma Design System Exporter & Front-End Blueprints
- **Access**: Inside `/admin`, click the **Figma Kit** button in the top navigation bar or select the **Figma Design Exporter** tab in the sidebar.
- **Downloadable Assets**:
  - **`figma-tokens.json`**: W3C Design Tokens Community Group format compatible with the **Tokens Studio for Figma** plugin (Colors, Typography, Spacing, Radii, Shadows).
  - **`figma-screens.html`**: Clean, standalone HTML blueprints containing responsive frames for the Diner Menu (390x844), Kitchen KDS ticket (420x500), and Table QR Standee. Ready for the **"HTML to Design"** Figma plugin.
  - **`FIGMA_REDESIGN_GUIDE.md`**: Complete step-by-step documentation detailing 8px layout grids, typography tokens, and import workflows.
  - **Master Kit Bundle**: One-click download of the complete design system in a single JSON package.
- **Interactive Token Inspector**: Live color swatches with 1-click hex copying and interactive typography hierarchy specimens.

### 5. Voice-Controlled Ordering (Browser-Native Web Speech API)
- **How to Use**: Tap the microphone icon in the demo navbar or menu floating action button.
- **Spoken Commands**:
  - *"Add two Paneer Butter Masala"*
  - *"Ek Masala Dosa and one Mango Lassi"*
  - *"Two plates Dal Makhani please"*
- **Browser-Native Architecture**: Uses the standard W3C Web Speech API (`SpeechRecognition`). All speech synthesis and parsing runs directly in the client browser—**no paid cloud AI API keys, tokens, or server-side latency**.

### 6. Restaurant Owner Experience & Onboarding
- **New Registration**: Visit `/register-restaurant` to complete the 4-step wizard:
  1. *Owner Identity Verification* (Google OAuth or SMS OTP)
  2. *Brand Identity & Custom URL Slug* (`/{slug}`)
  3. *Floor Plan & Table Count Configuration*
  4. *Plan Tier Selection & Activation*
- **Hierarchical Menu Catalog Builder**: Add, edit, or remove categories, subcategories, dish prices, and dietary tags.
- **Printable 300 DPI QR Studio**: Generate and download printable standees formatted with custom table numbers and restaurant branding.
- **Real-Time 86 Out-of-Stock Toggle**: Mark items unavailable in under 300ms.

### 7. Kitchen Operations Screen (KDS)
- **Access**: Navigate to `/kitchen-kds`.
- **Workflow Progression**: Tickets transition seamlessly through `Incoming` &rarr; `Preparing` &rarr; `Ready for Dispatch` &rarr; `Delivered`.
- **Auditory Chimes**: Multi-frequency web audio chimes notify kitchen teams immediately when a high-priority rush ticket is received.

### 8. Front Desk Cash Register & Tender Change Calculator
- **Access**: Navigate to `/cash`, `/cashier`, or `/billing`.
- **Features**:
  - Table bill lookup and itemization.
  - Fast tender buttons (Exact, Round, ₹500 note, ₹2000 note, +₹100, +₹500).
  - Real-time change due computation and currency denomination recommendation.
  - Offline receipt issuance.

### 9. Performance Stress Test & Concurrency Simulation Suite
- **Access**: Navigate to `/stress-test`, `/performance-test`, or via `/pre-launch` Tab 7.
- **Stress Profiles**: 10, 25, 50, or 100+ concurrent simulated diners across *Peak Rush*, *Rapid Reads*, *Mixed Realistic*, and *86 Stockout Storm*.
- **Metrics**: Real-time throughput (req/s), average & p95 latency curve, 429 throttle counters, and a 24-table pulse matrix.

### 10. Super Admin Platform Oversight
- **Access**: Navigate to `/admin` and select the **Platform Master** credential.
- **Capabilities**: Global tenant directory, pre-configured role switcher, system health metrics, and immutable audit logs.

---

## Resilience, Offline & Error Recovery

### Production Monitoring & Sentry Telemetry
The platform incorporates production-grade crash tracking via `@sentry/react` (`src/lib/sentry.ts`):

```typescript
import * as Sentry from '@sentry/react';
import { initSentry, captureException, addBreadcrumb } from './lib/sentry';

// Automatic startup initialization
initSentry();

// Proactive user interaction breadcrumbs
addBreadcrumb('Diner initiated table checkout', 'action', { table: '04' });

// Runtime capture within ErrorBoundary
captureException(new Error('KDS Ticket audio context suspended'));
```

- **Global Entry Point**: Initialized in `src/main.tsx` before React renders.
- **Defensive ErrorBoundary**: Wrapped around core routing in `src/components/common/ErrorBoundary.tsx`. Uncaught UI exceptions capture component stacks, transmit Sentry events, and display a user-friendly recovery card with the unique **Sentry Event ID** for customer support resolution.

### Network Disconnection & Live Reconnecting Overlay
1. **Global Floating Banner (`<ReconnectingOverlay />`)**: Automatically detects `window.addEventListener('offline')`, sounds a subtle alert, displays an auto-reconnecting countdown timer (5s), and pings `/api/health` before dismissing.
2. **Offline Order Queue Indicator (`<OfflineSyncIndicator />`)**: Displays pending orders awaiting network restoration, with 1-click manual retry and background auto-sync.
3. **Dedicated Recovery Route (`/offline` or `/reconnecting`)**: A standalone diagnostics page providing network connection health tests, local storage cache inspection, and manual retry controls.

### Dedicated 404 Error Recovery Page
- **Route**: Accessible at `/404` and automatically intercepts any unmatched path (`*`).
- **Features**: Foodie Bite branded visual illustration, clear description of the missing route, and quick-jump navigation cards to the Digital Menu (`/menu`), QR Standee (`/qr`), Homepage (`/`), or Staff Portal (`/admin`).

---

## Architecture & Technology Stack

The platform is structured into clean, decoupled layers:

```text
/
├── backend/                   # Scalable Express backend & business logic
│   ├── controllers/           # HTTP controllers (auth, tenant, menu, order, audit)
│   ├── models/                # Domain models and persistent transactional store
│   ├── routes/                # Express router definitions (/api/*)
│   └── services/              # Domain services and validation logic
│
├── src/                       # Frontend React 19 SPA
│   ├── api/                   # Typed client API integration
│   ├── components/            # Reusable UI component library
│   │   ├── admin/             # Catalog builder, Figma exporter, QR studio, theme settings
│   │   ├── cashier/           # Cash register, denomination calculator & tender modal
│   │   ├── common/            # ErrorBoundary, ReconnectingOverlay, Header, Footer
│   │   ├── demo/              # Slimmed-down demo navigation & sandbox tools
│   │   ├── diagnostics/       # Concurrency stress tester & telemetry metrics
│   │   ├── kds/               # Kitchen display system ticket components
│   │   ├── orders/            # Diner order status view & active order banner
│   │   ├── registration/      # High-contrast onboarding wizard steps
│   │   └── voice/             # Web Speech API voice ordering modal
│   ├── context/               # React Context (Auth, Cart, Menu, Language)
│   ├── lib/                   # Production Sentry configuration & crash telemetry
│   ├── pages/                 # Route pages (ProductLanding, Menu, OrderStatus, Cashier, Admin)
│   ├── services/              # Offline order sync & background worker registration
│   └── utils/                 # Audio chimes, haptics, and QR generation
│
├── public/                    # Static assets (logo.png, icons, PWA manifest)
├── assets/                    # Platform brand assets (logo.png)
└── server.ts                  # Unified Express + Vite dev server entry point
```

### Core Technologies
- **Frontend**: React 19, TypeScript 5.8, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Design Tokens & Kit**: W3C Design Tokens JSON, Tokens Studio format, HTML-to-Figma blueprints
- **Crash Telemetry**: `@sentry/react` v11.8+
- **Backend**: Node.js, Express 4, TypeScript via `tsx`
- **Database & Auth**: Google Cloud Firestore, Firebase Authentication
- **Speech Engine**: W3C Web Speech API (`webkitSpeechRecognition`, `speechSynthesis`)
- **QR Generation**: Canvas `qrcode` with SVG and PNG export at 300 DPI
- **Build Tooling**: Vite 6, Autoprefixer, PostCSS

---

## Pre-Configured Test Credentials

For development and demonstration purposes, test credentials can be accessed directly at `/credentials` or via the **Quick Login** selector in `/admin`:

| Role Title | Member ID | PIN / Passcode | Description |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `ADM-001` | `9999` (or `Admin@2026Master`) | Full platform governance, tenant suspensions, and system audit logs. |
| **Restaurant Owner** | `OWN-101` | `1234` (or `Owner@2026`) | Master control over Sri Harivansh Kitchens catalog, QR codes, settings, and Figma Kit. |
| **Operations Manager** | `MGR-701` | `4321` (or `Manager@2026`) | Live table management, stockout toggles, and cashier summaries. |
| **Kitchen Chef** | `KTC-402` | `0000` (or `Kitchen@2026`) | Dedicated Kitchen KDS dispatch and preparation status screen. |
| **Cashier / POS Desk** | `CSH-201` | `1111` (or `Cashier@2026`) | Front desk cash register, tender calculation & offline bill settlement. |
| **Floor Captain** | `CAP-301` | `2222` (or `Captain@2026`) | Table status monitoring, service call response, and order intake. |

---

## Contribution Guidelines

We welcome contributions to the platform! To maintain code quality and architectural integrity, all contributors must follow the conventions specified in `GIT_WORKFLOW.md`.

### 1. Branching Strategy
- `main`: Production-ready code only. Direct commits are restricted.
- `develop`: Primary integration branch for active development.
- `feature/<scope>-<title>`: New features branched from `develop` (e.g., `feature/voice-i18n-support`).
- `bugfix/<scope>-<title>`: Bug fixes branched from `develop` (e.g., `bugfix/qr-query-param`).
- `hotfix/<version>-<title>`: Critical patches branched from `main`.

### 2. Commit Message Standards (Conventional Commits 1.0.0)
All commit messages must follow the [Conventional Commits v1.0.0](https://www.conventionalcommits.org/) specification:
```text
<type>(<scope>): <short imperative description>

[optional body providing technical context]

[optional footer(s) such as Closes #123]
```

**Common Commit Types**:
- `feat`: A new user-facing or tenant feature
- `fix`: A bug fix
- `docs`: Documentation updates
- `style`: Formatting or cosmetic tweaks (no code logic changes)
- `refactor`: Code reorganization without functional change
- `test`: Adding or modifying automated tests
- `perf`: Performance improvements or stress testing optimizations

### 3. Pull Request Checklist
Before opening a Pull Request into `develop`:
1. Run `npm run lint` (`tsc --noEmit`) to ensure zero TypeScript compiler warnings or errors.
2. Run `npm run build` to confirm production bundle packaging succeeds.
3. Verify that changes comply with the priority tiers in `QR_Digital_Menu_Platform_Feature_List_v1.md`.
4. Ensure no childish emojis are introduced into user-facing components; use Lucide vector icons instead.
5. Provide a clear description of the problem solved and test steps performed.

---

## License & Alternative Recommendations

### Current License: MIT License
This project is licensed under the terms of the **MIT License**. See the [LICENSE](LICENSE) file for the full legal text.

```text
MIT License
Copyright (c) 2026 Sri Harivansh Kitchens & Foodie Bite Contributors
```

### Alternative Licensing Considerations for SaaS Operations
While the MIT License provides maximum freedom and permissiveness, organizations planning to commercialize or operate this platform may want to consider alternative models:

1. **GNU Affero General Public License v3 (AGPL-3.0)** *(Recommended for Open-Core SaaS)*:
   - **Why Consider**: If someone hosts the platform as a commercial cloud service over a network, AGPL-3.0 legally requires them to release their modifications as open source. This prevents larger cloud providers or competitors from creating closed, proprietary hosted forks without contributing improvements back.
2. **Apache License 2.0**:
   - **Why Consider**: Offers the same permissive business-friendly terms as MIT, but adds explicit **patent rights grants** and **trademark protections**, protecting your brand name, emblem, and QR dispatch processes.
3. **Business Source License 1.1 (BSL) / Fair Source**:
   - **Why Consider**: Popularized by Sentry and CockroachDB, BSL allows anyone to view, modify, and self-host the code for internal use, while restricting competitors from offering a competing multi-tenant commercial SaaS without a commercial license. The code automatically converts to open-source (e.g., Apache 2.0) after a fixed period (typically 3–4 years).

---

<div align="center">
  <sub>Built with craftsmanship for high-velocity culinary hospitality. &copy; 2026 Foodie Bite &bull; Sri Harivansh Kitchens.</sub>
</div>
