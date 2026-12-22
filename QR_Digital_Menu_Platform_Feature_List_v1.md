<div align="center">
  <a href="/">
    <img 
      src="/logo.png" 
      alt="Sri Harivansh Kitchens Official Emblem — Multi-Tenant QR Digital Menu Platform Master Architecture & Feature Specifications Logo" 
      width="112" 
      height="112" 
      style="border-radius: 50%; object-fit: contain; box-shadow: 0 8px 24px rgba(0,0,0,0.12); border: 2.5px solid #E5C158; background: #FFFDF9; padding: 4px; display: inline-block; margin: 12px auto;" 
    />
  </a>
  <h1 align="center" style="margin-top: 8px; margin-bottom: 4px;">QR Digital Menu Platform — Feature List (v1)</h1>
  <p align="center"><em>Master Specification & Priority Framework (P0 / P1 / P2)</em></p>
</div>

## Executive Summary & Priority Framework

### Product Summary
Multi-tenant SaaS. Any restaurant signs up, builds their menu, gets a QR code. Customers scan → view a hierarchical, read-only digital menu. No ordering or payment in v1.

### Priority Tier Definitions
- `P0` — Launch blocker. Product is not usable without this.
- `P1` — Fast follow, ship within weeks of launch.
- `P2` — Explicitly deferred. Do not build in v1 even if it looks small.

---

## 1. Customer-Facing (QR Scan → Menu View)

### 1.1 Core Scanning & Hierarchy (P0)
- **1.1 Scan QR**: Instant menu load, no login or mobile app required `P0` *(Core value proposition — frictionless)*
- **1.2 Hierarchy View**: Category → Subcategory (optional) → Item `P0` *(Max depth 2-3 levels)*
- **1.3 Item Detail**: Name, price, description, dish image `P0`
- **1.4 Dietary Tags**: Veg, non-veg, vegan, gluten-free, spicy level indicator `P0`
- **1.5 Mobile-First Layout**: Optimized responsive view for smartphone camera scans `P0`

### 1.2 Search, Discovery & Availability (P1)
- **1.6 Search**: Keyword search within menu `P1` *(High value for 30+ items — Implemented)*
- **1.7 Filtering**: Tag & category filtering `P1` *(Implemented)*
- **1.8 Availability**: "Currently unavailable" / 86 flag on sold-out items `P1` *(Real-time toggle — Implemented)*
- **1.9 Custom Branding**: Restaurant logo, cover image, and theme colors on public page `P1` *(Implemented)*
- **1.10 Kitchen Pause Notice**: Real-time kitchen pause banner for preparation windows `P1` *(Implemented)*
- **1.11 Item Variants & Add-ons**: Portion sizes (Half/Full) and extra add-ons selection `P1` *(Implemented)*
- **1.12 Logged-In User Order History**: View past orders, item details, total prices, timestamps, and reorder from Cloud Firestore `P1` *(Implemented)*
- **1.13 Post-Meal Guest Feedback**: Star ratings & specific diner notes sent directly to Owner Inbox (`isDemoMode` isolated on `/demo`) `P1` *(Implemented)*

### 1.3 Deferred Customer Capabilities (P2)
- **1.14 Loyalty Programs**: Customer reward points `P2` *(Deferred)*

---

## 2. Owner-Facing (Restaurant Dashboard)

### 2.1 Identity & Menu Builder (P0)
- **2.1 Authentication & Dedicated Onboarding**: Owner signup & login at `/register-restaurant` with Google OAuth, Business Email + Password, OTP phone verify, custom Staff PIN, Logo/Banner upload, inline DNS CNAME/TXT preview, and `/legal` terms enforcement `P0` *(Implemented)*
- **2.2 Restaurant Profile**: Name, logo, physical address, opening hours (dynamically synced on `/home` & `/welcome`) `P0` *(Implemented)*
- **2.3 Category Management**: Create, edit, reorder, and delete menu categories `P0` *(Implemented)*
- **2.4 Item Management**: Create, edit, reorder, and delete items within categories with plan cap enforcement (`100` Starter dishes / Unlimited Pro & Enterprise) `P0` *(Implemented)*
- **2.5 Image Uploads**: Compressed image uploads for logo, banner, and dish photography (`compressImageFile`) `P0` *(Implemented)*
- **2.6 QR Generation & Thermal POS**: Brand-styled table QR standee generator + 80mm/58mm POS thermal print utility `P0` *(Implemented)*
- **2.7 Availability & Table Occupancy Toggles**: Real-time dish 86 toggles and Firestore table occupancy locks (`15` Starter / `40` Pro / `200` Enterprise table limits) `P0` *(Implemented)*

### 2.2 Reordering, Scheduling & Analytics (P1)
- **2.8 Category & Dish Reordering**: Instant up/down order position controls `P1` *(Implemented)*
- **2.9 Daypart Menu Scheduling**: Automated Breakfast / Lunch / Dinner visibility rules `P1` *(Implemented & Plan-Gated)*
- **2.10 Staging & Live Publishing**: Staging draft vs live published workflow with discard `P1` *(Implemented)*
- **2.11 Operations Analytics & Export**: 24h table occupancy rate charts, 7-day sales revenue trend, peak ordering hours heatmap, Today/Week/Month filters, CSV export, Employee Shift Tracker, and Low-Stock Pantry Alerts `P1` *(Implemented)*

### 2.3 Marketing, Demo & Sandbox Previews (P1)
- **2.12 Product Information & Showcase**: Dedicated product landing page at `/product` with unified tier pricing, multi-outlet QR standee preview, and Sandbox links `P1` *(Implemented)*
- **2.13 Isolated Sandboxes**: Read-only previews for Diner (`/demo`), Owner Ops (`/admin?preview=sandbox`), and Kitchen KDS (`/kitchen-kds?demo=true`) `P1` *(Implemented)*
- **2.14 SEO & Search Engine Setup**: `robots.txt`, `sitemap.xml`, OpenGraph, Twitter Cards, Schema.org `P1` *(Implemented)*

### 2.4 Bulk Ingestion & Roles (P1)
- **2.15 Multi-Staff Role Passcodes**: Departmental role switching with PIN validation `P1` *(Implemented)*
- **2.16 Bulk CSV Ingestion**: Bulk import menu items via CSV/spreadsheet with quota checks `P1` *(Implemented)*

---

## 3. Platform / Super-Admin

### 3.1 Tenant Governance (P0)
- **3.1 Global Admin Console**: View and manage all registered restaurant accounts `P0`
- **3.2 Tenant Lifecycle**: Instant suspend/activate controls for tenant restaurants `P0`

### 3.2 Platform Usage Metrics (P1)
- **3.3 Telemetry Monitoring**: Platform storage, image uploads, and request volume `P1`

### 3.3 Monetization, v1 Isolation & Intake
- **3.4 Paid-Tier Trial Model (No Free Tier)**: All new restaurants launch on a 14-day free trial of paid Starter / Pro / Enterprise tiers scaled by concurrent diner capacity (`1`–`1,000+` concurrent diners) and table limits; billing gateway capture is locked until v2 `P1/P2` *(Trial & pricing calculator implemented; payment capture locked for v2)*
- **3.5 Developer & Diagnostics Isolation**: Internal diagnostic routes (`/verify`, `/scalability`), the `Figma Design Exporter`, and the internal `Testing Panel` trigger are strictly hidden from regular restaurant owners and public diners, accessible only to Super Admins or explicit demo sandboxes `P0` *(Implemented)*
- **3.6 Support Intake**: In-app support ticketing & contact intake `P2` *(Deferred)*

---

## 4. Explicitly Out of Scope / Locked Until v2

These workflows are surfaced cleanly with explicit `Locked · Coming in v2` badges and roadmap panels (`V2LockedFeaturePanel`) so newly onboarded v1 restaurants launch as frictionless Scan-to-View QR Digital Menus without noisy POS complexity:
- **Interactive Cart Ordering, Kitchen KDS, Dispatcher & Cashier POS** (`orderWorkflow: 'view_only'` is the clean v1 default for all new signups; kitchen/dispatch/cashier tabs render `V2LockedFeaturePanel` until v2 activation; `sri-harivansh` demo preserves interactive showcase capabilities)
- **Payment Gateway Capture** (Razorpay / Stripe online diner checkout — locked for v2)
- **Table Reservations Engine** (Advance dining booking & waitlist — locked for v2)
- **Loyalty & Rewards Programs** (Customer points & vouchers — locked for v2)
- **Niche Vertical Modules on Non-Sattvic Outlets** (Ayurveda Energy Harmonizer, Regional India Map, Corporate Office Box Service disabled by default for new non-Sattvic tenants unless explicitly enabled)
- **Native mobile app & Automated Edge SSL** (Scan-and-view web PWA in v1; automated custom domain SSL in v2)

---

## 5. Architectural Decisions (Resolved for v1)

### 5.1 Monetization Model
**Resolved**: Zero perpetual free tier. All plans launch with a 14-day trial on Starter / Pro / Enterprise tiers with transparent table and peak concurrent diner (`1`–`1,000+`) capacity add-ons (`capacityPricing.ts`). Automated payment gateway capture moves into v2.

### 5.2 Hierarchy Depth & Clean v1 Defaults
**Resolved**: Subcategories are optional (`Category → Subcategory (optional) → Item`), and new SaaS partner onboarding (`/register-restaurant` and Super-Admin Provisioning Wizard) defaults to `view_only` (`Scan-to-View QR Menu · v1 Recommended`) with clean neutral defaults.

### 5.3 Image Hosting & CDN
Client-side image compression (`compressImageFile`) + Firestore & localStorage tenant asset isolation handles brand logos, banners, and dish cards in v1.

### 5.4 Version Control & Git Release Pipeline (P0 Standard)
The platform follows the official Git Flow specification documented in `GIT_WORKFLOW.md`:
- `main` branch holds tagged, production-deployable releases (`v1.0.0`).
- `develop` branch integrates active sprints.
- Conventional Commits 1.0.0 (`feat`, `fix`, `docs`, `refactor`, etc.) are enforced with defined architectural scopes (`menu`, `admin`, `super-admin`, `theme-studio`, `kds`, `qr`, `firestore`, `auth`).

