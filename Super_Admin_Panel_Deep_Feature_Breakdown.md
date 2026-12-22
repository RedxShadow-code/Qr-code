<div align="center">
  <a href="/">
    <img 
      src="/logo.png" 
      alt="Sri Harivansh Kitchens Official Emblem — Super Admin Central Governance & Moderation Control Platform Logo" 
      width="112" 
      height="112" 
      style="border-radius: 50%; object-fit: contain; box-shadow: 0 8px 24px rgba(0,0,0,0.12); border: 2.5px solid #E5C158; background: #FFFDF9; padding: 4px; display: inline-block; margin: 12px auto;" 
    />
  </a>
  <h1 align="center" style="margin-top: 8px; margin-bottom: 4px;">Super Admin Panel — Deep Feature Breakdown</h1>
  <p align="center"><em>Global Tenant Governance, Suspension/Activation & Health Telemetry</em></p>
</div>

This is the panel **you and your internal team** use to run the platform across all restaurants. It exists to answer one question repeatedly: *"Something's wrong or something needs attention — can I see it and fix it without touching the database directly?"*

Every feature below is written with the use case first, because an admin panel spec without a "why" turns into a random pile of toggles.

---

## 1. Restaurant Account Management

**Use case:** A restaurant signs up, or you're onboarding one manually during sales calls. You need to see, search, and manage every tenant on the platform.

### 1.1 Tenant Directory & Inspection
- List/search all restaurants (name, slug, creation date, plan, table count, and status) `P0` — **Implemented**
- Status Indicators: Active, Suspended, Trial, Pending Review with real-time Firestore sync `P0` — **Implemented**
- Explicit Creation Date column formatted cleanly for rapid auditing `P0` — **Implemented**
- View single restaurant detail dossier: profile, menu size, QR scan count, owner email, phone, last active `P0` — **Implemented**

### 1.2 Tenant Onboarding & Support Intervention
- Manually create a restaurant account (for white-glove onboarding of early customers) `P1` — **Implemented**
- Edit restaurant details on their behalf (support requests: "can you fix my restaurant name, I can't find the setting") `P1` — **Implemented**
- Impersonate/login-as-restaurant workspace for direct support debugging `P1` — **Implemented**
  - **Use case:** Owner says "my menu builder is broken" — you need to see exactly what they see, not guess

### 1.3 Tenant Lifecycle, Verification & Enforcement
- **Quick Action Links in Super Admin Table:**
  - **Verify Account Link / Button:** 1-click account verification and approval (`isOwnerVerified: true`, `approvalStatus: 'approved'`), logging audit events immediately `P0` — **Implemented**
  - **Suspend / Activate Link / Button:** 1-click restaurant menu lockdown or reactivation with audit log traceability `P0` — **Implemented**
- Permanently delete a restaurant + data (GDPR/data-request compliance) `P1` — **Implemented**

### 1.4 Super Admin Exclusive Design System & Figma Vector Studio (16 Blueprints across 5 Folders)
- **Platform Owner Design Studio:** Accessible exclusively to `super-admin` roles (isolated from tenant workspaces) `P0` — **Implemented**
- **Organized into 5 Dedicated Architectural Folders:**
  1. **Super Admin Panel Folder:**
     - Super Admin Health & Tenants Control Plane (`/admin?mode=super-admin`)
     - Platform Audit Trail & Tamper-Evident Security Logs (`/admin?mode=super-admin&tab=audit`)
     - Test Credentials & Roles Engine with Gmail-free Auth (`/credentials`)
  2. **Client Admin Panel Folder:**
     - Owner Menu & 86 Catalog Builder (`/admin`)
     - Kitchen Display System (KDS Bump Station) (`/kitchen-kds`)
     - Cash Register & Tender POS (`/cash`)
     - Order Dispatch & Runner Station (`/dispatch`)
     - Sales & Revenue Command Analytics (`/analytics`)
  3. **SaaS Platform Website Folder:**
     - SaaS Platform Hero & Conversion Landing (`/platform`)
     - Restaurant Onboarding Wizard (`/register-restaurant`)
  4. **Main Product (Diner-facing) Folder:**
     - Diner Mobile QR Menu (`/menu`)
     - Real-Time Order Status Tracker (`/order-status`)
     - Table Reservation & Dining Booking (`/reserve`)
     - Table QR Standee Print Card 300 DPI (`/qr`)
  5. **Utility, Demo & Legal Folder:**
     - Performance Stress Test & Concurrency Cockpit (`/stress-test`)
     - Terms of Service & Privacy Policy Document (`/legal`)
- **Export Controls:** 1-click **Download SVG**, 1-click **Download PNG (2x Retina)**, 1-click **Copy for Figma (native vectors)**, **Download Folder SVGs (Batch)**, and **Download Complete Master Kit (All 16 SVGs)** `P0` — **Implemented**

---

## 2. Platform-Wide Monitoring

**Use case:** You need to know if the platform is healthy without waiting for a restaurant to complain.

### 2.1 Global Platform Telemetry
- Dashboard: total restaurants, total active menus, total QR scans (platform-wide) `P0`
- New signups over time (daily/weekly graph) `P1`

### 2.2 Retention, Resource Bandwidth & Health
- Churn tracking — restaurants that stopped updating menus or went inactive `P1`
  - **Use case:** Flags accounts likely to cancel, lets you reach out proactively
- Storage/bandwidth usage per restaurant `P1`
  - **Use case:** One restaurant uploading huge unoptimized images could blow your hosting costs — you need visibility before it becomes a bill surprise
- Error/uptime monitoring integration (or at least a status feed) `P1`

---

## 3. Content Moderation

**Use case:** This is a public multi-tenant platform — anyone can sign up and type anything into a menu item name/description.

### 3.1 Content Review Queue
- Flagged content queue (profanity, spam, inappropriate images) `P1`
  - Can be manual review initially; automated filtering is a later optimization, not v1

### 3.2 Global Overrides & Tenant Blacklisting
- Manually remove/edit a specific menu item or image platform-wide `P0`
- Block re-registration of a banned restaurant (by email/domain) `P2`

---

## 4. Billing & Subscription Oversight *(only relevant if monetized)*

**Use case:** A restaurant emails "I was charged but my plan shows as free" — you need to see and fix billing state without going into Stripe/payment provider directly every time.

### 4.1 Subscription State & Customer Adjustments
- View subscription status per restaurant (plan, renewal date, payment status) `P1` — **Implemented** (Interactive plan badges, table summary, payment status indicator)
- Manually apply a discount, extend trial, or comp a plan `P1` — **Implemented** (`TenantSubscriptionAdjustModal.tsx`: override plan tier, payment status, comp access with audit reason, custom table allocation quota, and quick +14/+30/+60 days trial extensions)
  - **Use case:** Sales/partnership deals, early adopter goodwill, refund disputes

### 4.2 Revenue Analytics & Failed Payments
- Failed payment log `P1`
- Revenue dashboard (MRR, active paying restaurants, churned revenue) `P2`

---

## 5. Support Operations

**Use case:** Restaurant owners will email/message you when something breaks. You need a system, not a scattered inbox.

### 5.1 Inbound Inquiries & Account Documentation
- Support ticket intake (or lightweight contact form → internal queue) `P2`
- Internal notes per restaurant account (so support history isn't lost between team members) `P1`
  - **Use case:** Owner calls again about the same issue — whoever answers can see prior context instantly

### 5.2 Resolution Acceleration
- Canned response templates for common issues `P2`

---

## 6. Platform Configuration

**Use case:** Global settings that shouldn't require a code deploy every time you want to change them.

### 6.1 Plan Tier Architecture & Feature Flags
- Manage subscription plan tiers and pricing `P1`
- Feature flags — enable/disable a feature for specific restaurants (beta testing new features on select accounts) `P2`
  - **Use case:** You built per-table QR codes — roll it out to 5 pilot restaurants before releasing platform-wide

### 6.2 Global Announcements & Legal Policies
- Global announcement banner (shown in all owner dashboards) `P2`
- Terms of Service / Privacy Policy version management `P2`

---

## 7. Team & Internal Access

**Use case:** As you grow, you're not the only person managing the platform.

### 7.1 Role-Based Access Control (RBAC)
- Admin roles: super admin (full access) vs. support staff (restaurant view/edit only, no billing/deletion rights) `P1`

### 7.2 Immutable Audit Trail
- Admin action audit log — who suspended which account, who edited what `P1`
  - **Use case:** Accountability and debugging when something changes unexpectedly

---

## 8. Data & Compliance

**Use case:** Legal/compliance obligations that come with running a SaaS handling customer data.

### 8.1 Data Portability & GDPR Purge
- Export all data for a given restaurant (data portability requests) `P1` — **Implemented** (`TenantDataExportModal.tsx`: JSON config backup, CSV dish catalog, CSV categories, full export bundle)
- Full account deletion with data purge confirmation `P1` — **Implemented** (`TenantPermanentDeleteModal.tsx`: typed slug confirmation, cascading catalog wipe, audit event logging)

### 8.2 Disaster Recovery & Point-in-Time Restore
- Backup/restore capability for a single tenant's menu data `P2`
  - **Use case:** Owner accidentally deletes their entire menu — you need to restore from backup rather than say "sorry, it's gone"

---

## 9. Launch Scope (What v1 Actually Needs)

### 9.1 Immediate P0 Launch Capabilities
Realistically, at launch with a handful of restaurants, you personally need:
- **1.1–1.3** (list, view, suspend/reactivate)
- **2.1** (basic health dashboard)
- **3.2** (manual content removal — legal/reputational safety net)

### 9.2 Scaling Milestones
Everything else in this document becomes necessary as you scale past "I personally know every restaurant on the platform" — which is worth naming explicitly to your team as the trigger point for building sections 4–8, rather than building them speculatively now.
