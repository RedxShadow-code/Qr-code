<div align="center">
  <a href="/">
    <img 
      src="/logo.png" 
      alt="Sri Harivansh Kitchens Official Emblem — Restaurant Owner Dashboard & Menu Management Workspace Logo" 
      width="112" 
      height="112" 
      style="border-radius: 50%; object-fit: contain; box-shadow: 0 8px 24px rgba(0,0,0,0.12); border: 2.5px solid #E5C158; background: #FFFDF9; padding: 4px; display: inline-block; margin: 12px auto;" 
    />
  </a>
  <h1 align="center" style="margin-top: 8px; margin-bottom: 4px;">Restaurant Owner Dashboard — Deep Feature Breakdown</h1>
  <p align="center"><em>Tenant Onboarding, Menu Hierarchy, 86 Stock Toggles & QR Standees</em></p>
</div>

Scope: everything a restaurant owner/manager sees and does after logging in. Organized by screen/module. Priority tags (P0/P1/P2) carry over from the master feature list.

---

## 1. Onboarding & Account Setup

### 1.1 Signup & Authentication
- Email + password, or Google/phone OTP sign-in `P0`
- Email verification `P0`
- **Restaurant Registration Portal (`/register`)**: Dedicated multi-step wizard capturing restaurant name, auto-generated URL slug, dietary model, dining tables, floor plan, owner credentials, and instant portal activation `P0` [Implemented]
- Restaurant name capture at signup (creates the tenant) `P0` [Implemented]

### 1.2 Restaurant Profile & Identity
- Restaurant name, tagline `P0` [Implemented]
- Logo upload & preset avatar `P0` [Implemented]
- Cover/banner image `P0` [Implemented]
- Address (with map pin, optional) `P1` [Implemented]
- Phone number, WhatsApp number `P0` [Implemented]
- Operating hours (per day, with "closed today" override) `P1` [Implemented]
- Cuisine type tags (for future discovery features) `P2` [Implemented]
- Social links (Instagram, website) `P1` [Implemented]

### 1.3 Onboarding Flow & First Steps
- Guided first-time setup wizard (`/register`: Brand → Contacts → Dining Floors → Plan → Instant Launch) `P0` [Implemented]
- Automatic seed categories and table QR code generation upon registration `P0` [Implemented]
- Empty-state prompts ("Add your first category to get started") `P0` [Implemented]
- Sample/demo menu pre-loaded so dashboard isn't blank on first login `P2` [Implemented]

---

## 2. Welcome Page & Branding Studio (Centralized 1-Place Setup)

### 2.1 Unified Restaurant Branding & Logo
- **Official Restaurant Name**: Live sync with customer menu, receipts, and standees `P0`
- **Logo Uploader & Image URL**: Direct image upload or web URL with sample presets `P0`
- **Brand Tagline & Welcome Subtitle**: Descriptive culinary concept tagline `P0`

### 2.2 Section-by-Section Welcome Page Editor
- **Welcome Hero Controls**: Custom display greeting and language toggle visibility `P1`
- **Table Number QR Prompt**: Toggle and customizable text for seated guests `P1`
- **Action Buttons (CTAs)**: Primary & secondary buttons with customizable labels and routes `P1`
- **Quick Services Cards**: Interactive cards manager (add, toggle, edit, reorder, and assign icons) `P1`
- **Trust & Heritage Badges**: Pill-shaped badges highlighting freshness, tradition, and hygiene `P1`
- **Footer Navigation & Legal Links**: Copyright notice and toggleable links (Heritage, Contact, Legal) `P1`
- **Real-Time Interactive Simulator**: Dual-mode (Mobile 375px & Desktop) live preview device frame `P0`

---

## 3. Menu Builder

### 3.1 Category Management
- Create category (name, optional description, optional image) `P0`
- Edit category `P0`
- Delete category (with confirmation + "X items will be deleted/moved" warning) `P0`
- Reorder categories via drag-and-drop `P1`
- Hide/show category without deleting (e.g., seasonal menu) `P1`
- Subcategory support, if hierarchy depth = 3 (per your open decision) `P0/P2 — depends on decision`

### 3.2 Item Management
- Add item: name, description, price `P0`
- Item image upload (single) `P0`
- Multiple images per item (gallery) `P2`
- Dietary tags: veg / non-veg / vegan / egg / gluten-free `P0`
- Spice level indicator `P1`
- Availability toggle (in stock / sold out) `P0`
- "Chef's special" / "Bestseller" / "New" badges `P1`
- Item-level reordering within category (drag-and-drop) `P1`
- Duplicate item (fast way to create variants) `P1`
- Bulk delete / bulk move items between categories `P2`

### 3.3 Variants & Add-ons *(only if menu complexity requires it)*
- Size variants (Small/Medium/Large with separate prices) `P1`
- Add-ons / extras (e.g., extra cheese, +₹20) `P1`
- Combo/meal grouping `P2`

### 3.4 Pricing & Regional Settings
- Base price `P0`
- Currency setting (per restaurant, useful if platform goes multi-region) `P1`
- Tax/service charge display note (informational only, not calculated — no ordering) `P2`

### 3.5 Bulk Operations
- CSV/Excel import for full menu upload `P2`
- Export menu as CSV (backup, or to send to print designer) `P2`

---

## 4. QR Code Management

### 4.1 QR Generation & Print Formats
- Auto-generate QR code on restaurant creation `P0`
- Download QR as PNG `P0`
- Download QR as print-ready PDF (with restaurant name/logo framed) `P0`
- Regenerate QR (invalidates old one — needed if restaurant rebrands) `P1`

### 4.2 Per-Table Codes & Custom Styling
- Per-table QR codes (Table 1, Table 2…) with bulk PDF sheet download `P1`
- Custom QR design (color, embedded logo) `P2`

---

## 5. Live Menu Controls

### 5.1 Real-Time Availability & Stock Toggles
- Real-time "sold out" toggle reflected on customer view within seconds `P0`

### 5.2 Temporary Pauses & Scheduled Shifts
- Temporary full-menu pause (e.g., kitchen closed early) — shows "Menu temporarily unavailable" `P1`
- Scheduled availability (e.g., breakfast items only visible 7–11am) `P2`

---

## 6. Preview & Publish

### 6.1 Live Mobile Viewport Preview
- Live preview of customer-facing menu inside dashboard (exact mobile view) `P0`

### 6.2 Staging & Version History
- Draft vs. Published state — edit without affecting live menu, then publish `P1`
- Change history / last-updated timestamp `P2`

---

## 7. Analytics (Owner-Facing)

### 7.1 Traffic & Scan Metrics
- Total menu views (daily/weekly/monthly) `P1`
- QR scan count `P1`

### 7.2 Popular Items & Peak Hours
- Most-viewed items `P1`
- Peak scan times (helps staffing decisions) `P2`
- Item click-through rate within menu `P2`

---

## 8. Team & Access

### 8.1 Single-Owner Baseline (v1)
- Single owner login only `P0` *(v1 baseline)*

### 8.2 Multi-Staff Delegated Roles & Audit Logs
- Invite staff with restricted access (menu edits only, no billing) `P2`
- Activity log — who changed what, when `P2`

---

## 9. Billing & Subscription *(only if monetized from day one)*

### 9.1 Plan Management & Upgrades
- View current plan & entitlements `P1` — **Implemented** (`RestaurantSettingsTab.tsx`: tier badge, table quota, active modules status)
- Upgrade/downgrade plan `P1`

### 9.2 Payment Methods & Invoicing
- Payment method management `P1`
- Invoice/receipt history `P2`

---

## 10. Notifications

### 10.1 Operational & Velocity Alerts
- Email alert when QR scan volume is unusually high/low `P2`
- Reminder to update menu if untouched for 30+ days `P2`

### 10.2 Administrative & Maintenance Notices
- Platform announcements (new features, downtime) `P2`

---

## 11. Settings

### 11.1 Security & Profile Settings
- Change password / account email `P0` — **Implemented**

### 11.2 Account Lifecycle & Localization
- Delete restaurant account (with data export offer first) `P1` — **Implemented** (`RestaurantSettingsTab.tsx` & `TenantDataExportModal.tsx` + Super Admin gated deletion)
- Language preference for dashboard UI (not the menu itself) `P2`

---

### Build Note
Sections 1–6 are the actual v1. Sections 7–11 are almost entirely P1/P2 — resist pulling them forward just because they're listed here. This document is deliberately exhaustive so your team can see the full surface area and *choose* what to defer, not so all of it ships at once.
