# File Management & Storage Architecture

This document provides a comprehensive, production-grade reference for all directories, files, state stores, and persistence layers across the **Multi-Tenant QR Digital Menu Platform SaaS (v1)**.

---

## 1. Directory Tree & Taxonomy

```text
├── / (Root Configuration, Build & Specs)
│   ├── AGENTS.md                                   # Master project rules & architectural priorities
│   ├── QR_Digital_Menu_Platform_Feature_List_v1.md # Master P0/P1/P2 product feature list
│   ├── Restaurant_Owner_Dashboard_Deep_Feature_Breakdown.md # Owner portal spec
│   ├── Super_Admin_Panel_Deep_Feature_Breakdown.md # Platform Super Admin spec
│   ├── GIT_WORKFLOW.md                             # Conventional Commits & release branching
│   ├── TEST_ACCOUNTS_AND_CREDENTIALS.md            # 10 Multi-role credentials documentation
│   ├── firebase-applet-config.json                 # Firebase project connection credentials
│   ├── firebase-blueprint.json                     # Firestore collections schema blueprint
│   ├── firestore.rules                             # Production security rules for Firestore RBAC
│   ├── package.json                                # NPM package dependencies and scripts
│   ├── server.ts                                   # Full-stack Express backend & Vite middleware server
│   ├── tsconfig.json                               # Strict TypeScript compiler configuration
│   └── vite.config.ts                              # Vite SPA bundler, PWA & alias configuration
│
├── /src
│   ├── App.tsx                                     # Primary route tree & RoleRouteGuard boundaries
│   ├── main.tsx                                    # React 18 DOM mount entry point
│   ├── index.css                                   # Global Tailwind v4 directives & typography
│   │
│   ├── context/                                    # Global React Context Stores & State Managers
│   │   ├── AuthContext.tsx                         # User session, Firebase Auth, roles, loyalty
│   │   ├── SecurityContext.tsx                     # Multi-tenant cross-boundary isolation & assertions
│   │   ├── MenuContext.tsx                         # Tenant catalog, dishes, orders, live audit logs
│   │   ├── CartContext.tsx                         # Guest order tray, quantities, notes, promo codes
│   │   ├── LanguageContext.tsx                     # Multilingual i18n localization store (5 languages)
│   │   └── ToastContext.tsx                        # Global notifications, alert toasts, error banners
│   │
│   ├── pages/                                      # Master Pages Domain Architecture
│   │   ├── index.ts                                # Centralized master barrel re-exports across all 5 folders
│   │   ├── admin/                                  # Admin Panel Domain
│   │   │   ├── super-admin/                        # Super Admin Panel
│   │   │   │   ├── SuperAdminDashboard.tsx         # Platform control plane, health SLA cards & tenant table
│   │   │   │   ├── TestCredentialsSuite.tsx        # Fast multi-role testing switchboard with Gmail-free auth
│   │   │   │   ├── SystemScalabilityReportPage.tsx # Firebase quotas & burst capacity telemetry
│   │   │   │   └── index.ts                        # Super admin domain barrel exports
│   │   │   └── client-admin/                       # Client Admin Panel (Restaurant Operations)
│   │   │       ├── Admin.tsx                       # Unified Owner Workspace & menu builder
│   │   │       ├── ManagerPanel.tsx                # Floor manager terminal & staff shifts
│   │   │       ├── KitchenKds.tsx                  # Full-screen Kitchen Display System (KDS)
│   │   │       ├── CashierPanel.tsx                # Cashier billing, POS settlement & receipts
│   │   │       ├── DispatchPanel.tsx               # Order captain dispatch & server runner board
│   │   │       ├── AnalyticsPage.tsx               # Revenue, category velocity & table turnover metrics
│   │   │       ├── Dashboard.tsx                   # Persona-adaptive terminal console
│   │   │       └── index.ts                        # Client admin domain barrel exports
│   │   │
│   │   ├── saas/                                   # SaaS Platform Website Domain
│   │   │   ├── ProductLanding.tsx                  # SaaS marketing & conversion landing page
│   │   │   ├── RegisterRestaurant.tsx              # 5-step owner registration & onboarding wizard
│   │   │   ├── Home.tsx                            # Platform showcase home view
│   │   │   └── index.ts                            # SaaS platform domain barrel exports
│   │   │
│   │   ├── product/                                # Main Restaurant Product Domain (Diner-facing)
│   │   │   ├── WelcomeLanding.tsx                  # Diner QR landing page & table greeting
│   │   │   ├── Menu.tsx                            # Digital interactive food menu catalog
│   │   │   ├── OrderStatusPage.tsx                 # Real-time 4-stage cooking progress & waiter bell
│   │   │   ├── OrderHistoryPage.tsx                # Customer order tracker & receipts
│   │   │   ├── Reserve.tsx                         # Dining table reservation & seating slots
│   │   │   ├── OfficeBoxService.tsx                # Corporate catering & meal subscription view
│   │   │   ├── About.tsx, Heritage.tsx, Gallery.tsx, Journal.tsx, Contact.tsx, ContactReserve.tsx
│   │   │   └── index.ts                            # Diner product domain barrel exports
│   │   │
│   │   └── utility-legal/                          # Utility, Demo, Diagnostics & Legal Domain
│   │       ├── LegalAndPrivacy.tsx                 # Platform terms of service, privacy & compliance
│   │       ├── UserManual.tsx                      # Comprehensive interactive product manual
│   │       ├── FeatureListDoc.tsx                  # Live v1 feature specification viewer
│   │       ├── PerformanceStressTestPage.tsx       # 500-user concurrent traffic stress testing cockpit
│   │       ├── PreLaunchVerification.tsx           # System diagnostics & health check dashboard
│   │       ├── NotFoundPage.tsx                    # 404 Error screen with recovery routes
│   │       ├── ReconnectingPage.tsx                # Network reconnecting & offline queue sync gateway
│   │       ├── AccessDenied.tsx                    # 403 Security violation & auth remediation view
│   │       └── index.ts                            # Utility & legal domain barrel exports
│   │
│   ├── components/                                 # UI Submodules & Feature Blocks
│   │   ├── admin/                                  # Admin Component Submodules
│   │   │   ├── super-admin/                        # Super Admin components (Design studio, audit, health)
│   │   │   ├── client-admin/                       # Client Admin components (Menu catalog, KDS, POS)
│   │   │   └── index.ts                            # Admin components barrel exports
│   │   ├── admin/                                  # Restaurant Owner Admin Tab Panels
│   │   │   ├── SuperAdminTab.tsx                   # Super Admin tenant directory & moderation
│   │   │   ├── MenuCatalogTab.tsx                  # Category, Subcategory & Dish CRUD builder
│   │   │   ├── RestaurantSettingsTab.tsx           # Branding, colors, taxes, currencies, operating hours
│   │   │   ├── QRCodeTab.tsx                       # High-res SVG/PNG QR generator & PDF standees
│   │   │   ├── LiveDispatchTab.tsx                 # Live orders incoming feed & status transitions
│   │   │   ├── AnalyticsDashboardTab.tsx           # Charts, revenue summaries, best-seller rankings
│   │   │   ├── StaffRosterManagerTab.tsx           # Staff accounts, roles, access PINs
│   │   │   ├── RolePermissionsManagerModal.tsx     # Granular RBAC permissions editor
│   │   │   ├── AuditLogViewerModal.tsx             # Platform & tenant audit trail inspector
│   │   │   └── RateLimiterTelemetryModal.tsx       # Live API traffic & DDoS telemetry monitor
│   │   │
│   │   ├── superadmin/                             # Super Admin Specific Modals
│   │   │   ├── TenantDossierModal.tsx              # Deep tenant profile, KYC, plan, QR preview
│   │   │   └── TenantSubscriptionAdjustModal.tsx   # Plan tier, pricing override & payment status
│   │   │
│   │   ├── registration/                           # Restaurant Registration Stepper Components
│   │   │   ├── StepOwnerVerification.tsx           # Step 1: Firebase Google Auth or Phone OTP
│   │   │   ├── StepIdentity.tsx                    # Step 2: Restaurant brand, slug, category, tagline
│   │   │   ├── StepOwnership.tsx                   # Step 3: Owner bio, GSTIN, phone, address, hours
│   │   │   ├── StepFloorsAndTables.tsx             # Step 4: Floor plan, table count, QR density
│   │   │   ├── StepPlanSelection.tsx               # Step 5: Subscription tier (Starter/Pro/Enterprise)
│   │   │   └── StepSuccess.tsx                     # Step 6: Portal launch, credentials & QR pack
│   │   │
│   │   ├── auth/                                   # Authentication & Route Protection
│   │   │   └── RoleRouteGuard.tsx                  # Enforces role permissions and route access
│   │   │
│   │   ├── cashier/                                # Cashier Settlement Components
│   │   │   └── ReceiptGenerator.tsx                # GST-compliant print & PDF thermal receipt engine
│   │   │
│   │   ├── common/                                 # Shared Infrastructure Components
│   │   │   ├── ErrorBoundary.tsx                   # Chunk-load retry & graceful crash boundaries
│   │   │   ├── DynamicSeoHead.tsx                  # Dynamic meta tags, OpenGraph & JSON-LD
│   │   │   └── PageLoadingFallback.tsx             # Route transition skeleton loader
│   │   │
│   │   ├── layout/                                 # Shell Navigation & Framing
│   │   │   ├── Navbar.tsx                          # Universal top navigation bar
│   │   │   ├── Footer.tsx                          # Universal footer & legal links
│   │   │   ├── CartDrawer.tsx                      # Slide-out diner cart drawer
│   │   │   ├── AuthModal.tsx                       # Universal login/OTP/PIN modal
│   │   │   ├── FloatingQrScanner.tsx               # Camera QR scanner button & preview
│   │   │   └── OfflineSyncIndicator.tsx            # Network status & IndexedDB/Sync queue badge
│   │   │
│   │   └── menu/                                   # Diner Menu UI
│   │       ├── DishCard.tsx                        # Dish presentation card with dietary badges
│   │       ├── CategoryNav.tsx                     # Horizontal sticky category tab bar
│   │       └── FilterBar.tsx                       # Jain, Vegan, Spicy, Gluten-Free filter pills
│   │
│   ├── services/                                   # Platform Services & External Integrations
│   │   ├── firebaseSyncService.ts                  # Real-time Firestore subscriptions & writes
│   │   ├── offlineSyncService.ts                   # Offline queue & automatic background flush
│   │   ├── auditService.ts                         # System audit logging & security event capture
│   │   ├── pdfStandeeGenerator.ts                  # Client-side printable PDF table tent generator
│   │   └── rateLimiter.ts                          # Client/server token-bucket rate limiter
│   │
│   ├── utils/                                      # Utility Helper Modules
│   │   ├── qrUtils.ts                              # QR payload encoding, decoding & URL builders
│   │   ├── validation.ts                           # Regex validation (Email, Phone, GSTIN, Slugs)
│   │   ├── themePreferences.ts                     # Dark/Light theme & local storage preferences
│   │   └── soundEffects.ts                         # Audio chime for new KDS orders & bell rings
│   │
│   ├── data/                                       # Presets, Seed Data & Test Accounts
│   │   ├── tenantPresets.ts                        # Pre-configured restaurant tenants
│   │   ├── testCredentials.ts                      # 10 Ready-to-use persona credentials
│   │   └── menuData.ts                             # Default Sattvic & Indian dishes catalog
│   │
│   └── types/                                      # TypeScript Definitions & Interfaces
│       ├── types.ts                                # Core Dish, Category, Order, CartItem types
│       ├── adminRoles.ts                           # RBAC permissions & role feature maps
│       └── audit.ts                                # Audit event payload structures
```

---

## 2. Global State Stores (`src/context/`)

| Context Store File | What Data is Stored / Managed | Persistence Medium | Key Consumers / Dependencies |
| :--- | :--- | :--- | :--- |
| `src/context/AuthContext.tsx` | • Current user profile (`uid`, `name`, `email`, `role`, `isSuperAdmin`, `isVerified`, `phone`)<br>• Firebase User auth token<br>• Loyalty points balance & transaction history<br>• Auth modal visibility state<br>• Sign-in / Sign-up / OTP / PIN / Google Auth handlers | • Firebase Auth Session<br>• `localStorage: sri_harivansh_user`<br>• `localStorage: shk_active_staff_session`<br>• Firestore: `/users/{uid}`, `/admins/{uid}` | `App.tsx`, `RoleRouteGuard.tsx`, `AuthModal.tsx`, `Navbar.tsx`, `Dashboard.tsx`, `Admin.tsx` |
| `src/context/SecurityContext.tsx` | • Cross-tenant isolation boundaries<br>• User assigned restaurant ID (`userAssignedRestaurantId`)<br>• Platform Super Admin bypass validation<br>• `assertAccess(tenantId)` enforcement throwing `CrossTenantAccessError`<br>• Security violation error alerts | • In-Memory React Context<br>• Cross-checked against `AuthContext` and `MenuContext` | All operational panels, `Admin.tsx`, `ManagerPanel.tsx`, `KitchenKds.tsx`, `CashierPanel.tsx` |
| `src/context/MenuContext.tsx` | • Active restaurant tenant (`activeTenant`)<br>• All loaded tenants list (`tenants`)<br>• Dish catalog (`dishes`)<br>• Category hierarchy (`categories`)<br>• Active live orders (`dispatchOrders`)<br>• Platform audit log entries (`auditLogs`)<br>• Active staff role ID (`activeStaffRoleId`)<br>• CRUD operations for dishes, categories, tenants, orders | • Firestore real-time collections:<br>  - `/tenants`<br>  - `/orders`<br>  - `/audit_logs`<br>• `localStorage: active_tenant_id`<br>• `localStorage: shk_active_tenant` | `Menu.tsx`, `WelcomeLanding.tsx`, `KitchenKds.tsx`, `DispatchPanel.tsx`, `CashierPanel.tsx`, `Admin.tsx`, `Dashboard.tsx` |
| `src/context/CartContext.tsx` | • Customer active order tray (`items`: dish, quantity, selected portion, custom notes)<br>• Active table ID & tenant context<br>• Applied promo code & discount calculations<br>• Cart drawer open/closed state<br>• Subtotal, GST (5%), service charge calculation | • `localStorage: diner_cart_items`<br>• `localStorage: diner_active_table`<br>• In-Memory Context | `CartDrawer.tsx`, `DishCard.tsx`, `Menu.tsx`, `WelcomeLanding.tsx` |
| `src/context/LanguageContext.tsx` | • Active display language (`en`, `hi`, `gu`, `fr`, `de`)<br>• Multilingual translation dictionary lookup (`t(key)`)<br>• RTL / LTR layout flag | • `localStorage: shk_preferred_lang`<br>• Browser navigator language detection | All UI pages, `Navbar.tsx`, `Menu.tsx`, `WelcomeLanding.tsx` |
| `src/context/ToastContext.tsx` | • Active notification toast queue<br>• Toast type (`success`, `error`, `warning`, `info`)<br>• Auto-dismiss timeout (typically 3500ms) | • In-Memory transient React state | Triggered by all forms, order dispatchers, and auth handlers |

---

## 3. Page Routing & Responsibility Matrix (`src/pages/`)

| Page File | URL Route(s) | Clearance / Allowed Roles | What State is Stored / Consumed | Purpose & Features |
| :--- | :--- | :--- | :--- | :--- |
| `ProductLanding.tsx` | `/`, `/product`, `/platform` | Public (All) | Consumes SaaS plan features & tenant statistics | High-converting marketing landing page explaining the QR SaaS platform, ROI calculator, and direct link to `/register`. |
| `WelcomeLanding.tsx` | `/welcome`, `/qr`, `/portal` | Public (Diner) | Consumes `tenant` & `table` from URL query params. Sets `activeTenant` and table in `CartContext`. | Welcomes the diner after scanning physical QR code. Shows restaurant hero banner, dietary philosophy, and "View Menu" button. |
| `Menu.tsx` | `/menu` | Public (Diner) | Consumes `categories`, `dishes`, `activeTenant`. Manages filter states (`veg`, `jain`, `spicy`, search query). | Digital interactive menu. Real-time availability indicators (86ed dishes greyed out), search bar, dish photos, cart addition. |
| `OrderHistoryPage.tsx` | `/orders`, `/order-history` | Public (Diner) | Reads `orders` filtered by active customer phone or table identifier. | Live order tracker for diners. Shows order state (`received` → `preparing` → `ready` → `served`), estimated prep time, itemized bill. |
| `RegisterRestaurant.tsx` | `/register`, `/onboard` | Public / New Owners | Manages 5-step registration form state: Verified owner ID, Brand info, Ops, Floors/Tables, Plan. | Self-service multi-tenant onboarding. Verifies phone/Google Auth before building portal; provisions tenant into Firestore. |
| `Admin.tsx` | `/admin`, `/owner`, `/super-admin` | Owner, Manager, Super-Admin | Consumes full tenant catalog, order feed, staff roster, system logs. | Unified administrative suite. Contains 12 sub-tabs (Menu Catalog, QR Generator, Restaurant Settings, Staff Roles, Live Dispatch, Analytics). |
| `Dashboard.tsx` | `/dashboard`, `/dashboard/*` | Staff, Owner, Super-Admin | Persona-adaptive console. Locks down tabs based on user's authenticated role. | Unified staff console providing tailored views for Owner, Manager, Dispatcher, Cashier, and Super Admin. |
| `KitchenKds.tsx` | `/kitchen-kds`, `/kitchen` | Kitchen, Manager, Owner, Admin | Consumes live `dispatchOrders`. Manages prep timer, ticket bump (`preparing` → `ready`), audio alerts. | High-contrast Kitchen Display System for cooks. Displays tickets, item ingredients, special instructions, and bump buttons. |
| `ManagerPanel.tsx` | `/manager` | Manager, Owner, Admin | Consumes dish catalog for instant "86" toggles, table occupancy status, and floor staff performance. | Floor manager terminal for instant item 86ing, table assignment, complimentary dish approvals, and daily revenue pulse. |
| `DispatchPanel.tsx` | `/dispatch`, `/captain` | Dispatch, Captain, Owner, Admin | Consumes ready tickets from kitchen, waiter assignments, runner dispatch. | Order dispatch board for captains and runners to route food from kitchen pass to specific dining tables. |
| `CashierPanel.tsx` | `/cashier`, `/billing` | Cashier, Owner, Admin | Consumes completed orders, payment methods (Cash, UPI, Card), split bill calculation, GST invoices. | Cashier terminal for settling bills, applying manager discounts, recording payments, and generating printed receipts. |
| `AnalyticsPage.tsx` | `/analytics`, `/sales-analytics` | Owner, Manager, Admin | Consumes historical order records, revenue aggregated by category, peak hour graphs. | Sales & operational analytics: revenue trends, average order value, top 10 dishes, table turnover velocity. |
| `PreLaunchVerification.tsx`| `/verify`, `/diagnostics` | Public / QA Engineers | Evaluates Firestore connection, auth state, tenant integrity, QR generator, print engine. | Automated pre-launch diagnostic suite verifying 20+ functional platform checks before restaurant launch. |
| `TestCredentialsSuite.tsx`| `/testing`, `/credentials` | Public / Developers / QA | Exposes 10 pre-configured test personas with 1-click authentication and role switching. | Fast-testing dashboard allowing instant login as Super Admin, Restaurant Owner, Kitchen Chef, Dispatch Captain, or Diner. |
| `AccessDenied.tsx` | `/access-denied`, `/403` | Public (Triggered on 403) | Reads query parameters: `reason`, `required`, `path`, `currentRole`. | Security violation page. Explains why access was rejected and provides 1-click remediation (Google sign-in, Persona switch). |
| `UserManual.tsx` | `/manual`, `/docs` | Public (All) | Static documentation & interactive troubleshooting guide. | Step-by-step user guide for Diners, Restaurant Owners, Kitchen Staff, and Super Admins. |
| `FeatureListDoc.tsx` | `/feature-list`, `/spec` | Public (All) | Reads `QR_Digital_Menu_Platform_Feature_List_v1.md`. | Master P0/P1/P2 platform feature specification viewer. |

---

## 4. Component Submodules Breakdown (`src/components/`)

### 4.1 Admin Modules (`src/components/admin/`)
- `MenuCatalogTab.tsx`: Category & Subcategory manager; Dish creation and editing modal; Dietary attribute checkboxes (Jain, Vegan, Gluten-Free); Real-time availability switch.
- `RestaurantSettingsTab.tsx`: Restaurant profile editor (Name, Tagline, Phone, Address, Operating Hours); Currency symbol selector; GST percentage; Brand color customization.
- `QRCodeTab.tsx`: SVG QR Code generator for all tables; Custom table range generator; High-resolution PNG exporter; Standee PDF generator trigger.
- `LiveDispatchTab.tsx`: Live order monitoring board; Visual status column transitions; Order cancellation with reason; Acoustic bell chime on incoming orders.
- `AnalyticsDashboardTab.tsx`: Metric cards (Gross Sales, Orders Today, Active Tables, Avg Ticket); Category sales distribution bar charts.
- `StaffRosterManagerTab.tsx`: Team member invitations; Role assignment (Manager, Kitchen, Dispatch, Cashier); 4-digit PIN assignment.
- `SuperAdminTab.tsx`: Platform super admin view; Table of all registered restaurant tenants; Verification badge, Payment status toggle; Suspension/Reactivation buttons; Deep Tenant Dossier launcher.
- `AuditLogViewerModal.tsx`: Searchable and filterable modal displaying system-wide and tenant-specific audit events (timestamp, actor, action, IP, payload).
- `RateLimiterTelemetryModal.tsx`: Real-time dashboard showing client request rates, token bucket capacity, and rate limit violations.

### 4.2 Super Admin Modals (`src/components/superadmin/`)
- `TenantDossierModal.tsx`: 360-degree restaurant audit modal. Displays owner contact, plan pricing, payment status, active menu counts, and live QR code preview with instant download.
- `TenantSubscriptionAdjustModal.tsx`: Billing modal allowing super admins to update a tenant's plan tier (Starter, Professional, Enterprise), plan amount ($/mo), and payment status (`paid`, `pending`, `trial`, `comped`).

### 4.3 Registration Wizard (`src/components/registration/`)
- `StepOwnerVerification.tsx`: Step 1 of registration. Enforces Google OAuth or SMS OTP verification before the user can build their restaurant portal.
- `StepIdentity.tsx`: Step 2. Configures restaurant name, URL slug (auto-validated for uniqueness), culinary category, and tagline.
- `StepOwnership.tsx`: Step 3. Captures owner full name, official email, mobile phone, GSTIN number, physical address, and operating hours.
- `StepFloorsAndTables.tsx`: Step 4. Configures dining sections (Main Dining, Garden, Rooftop) and number of tables with automatic QR generation.
- `StepPlanSelection.tsx`: Step 5. Allows owner to select billing cycle and subscription plan (Starter, Pro, Enterprise).
- `StepSuccess.tsx`: Step 6. Displays congratulations screen, provides direct links to the customer menu and admin portal, and allows instant ZIP download of all table QR codes.

### 4.4 Authentication & Guards (`src/components/auth/` & `src/components/AuthModal.tsx`)
- `RoleRouteGuard.tsx`: Wrapper for protected routes in `App.tsx`. Compares active user role against `allowedRoles`. Grants Super Admin universal bypass; permits owners to inspect staff roles; redirects unauthorized users to `/access-denied`.
- `AuthModal.tsx`: Central modal supporting 4 sign-in methods:
  1. Standard Firebase Email & Password
  2. 1-Click Google OAuth
  3. 6-Digit SMS / Email OTP
  4. 4-Digit Quick Staff PIN (Role specific: Owner PIN `1234`, Kitchen PIN `0000`)

---

## 5. Universal Data Storage Matrix

| Storage Location | Key / Collection Name | Data Structure & Type | Persistence Scope | Description & Usage |
| :--- | :--- | :--- | :--- | :--- |
| **LocalStorage** | `sri_harivansh_user` | `JSON (UserProfile)` | Persistent | Cached authenticated user session (UID, role, email, display name). |
| **LocalStorage** | `shk_active_staff_session` | `JSON ({ memberId, role, name })` | Persistent | Fast PIN authenticated staff session for terminal devices. |
| **LocalStorage** | `active_tenant_id` | `string (e.g. 'sri-harivansh')` | Persistent | Currently active tenant identifier for the active browser session. |
| **LocalStorage** | `shk_active_tenant` | `JSON (TenantProfile)` | Persistent | Cached full tenant object for offline operation. |
| **LocalStorage** | `diner_cart_items` | `JSON (CartItem[])` | Persistent | Preserves diner's tray items even if browser is refreshed. |
| **LocalStorage** | `diner_active_table` | `string (e.g. 'T-4')` | Persistent | Active table identifier assigned to diner from scanned QR code. |
| **LocalStorage** | `custom_pin_{tenantId}_{role}` | `string (4-digit numeric)` | Persistent | Overridden custom staff PIN for owner or kitchen roles. |
| **LocalStorage** | `shk_offline_order_queue` | `JSON (DispatchOrder[])` | Persistent | Orders placed while offline; automatically flushed when connection is restored. |
| **LocalStorage** | `shk_preferred_lang` | `string ('en' \| 'hi' \| 'gu' \| ...)`| Persistent | User's selected display language. |
| **Firestore** | `/tenants/{tenantId}` | Document (`TenantProfile`) | Cloud Persistent | Master multi-tenant record (name, slug, owner info, tables, subscription, status). |
| **Firestore** | `/tenants/{tenantId}/dishes` | Subcollection / Root (`Dish[]`) | Cloud Persistent | Dish catalog for the restaurant (pricing, ingredients, 86 availability status). |
| **Firestore** | `/orders/{orderId}` | Document (`DispatchOrder`) | Cloud Persistent | Live dining orders (items, table number, tenant ID, status: received/prep/ready/settled). |
| **Firestore** | `/users/{uid}` | Document (`UserProfile`) | Cloud Persistent | User directory and assigned role. |
| **Firestore** | `/admins/{uid}` | Document (`{ role: 'super-admin' }`)| Cloud Persistent | Whitelisted platform super-administrator accounts. |
| **Firestore** | `/audit_logs/{logId}` | Document (`AuditEvent`) | Cloud Persistent | Immutable audit log of all administrative actions, status changes, and logins. |
| **URL Parameters** | `?tenant=slug` or `?t=slug` | `string` | Transient / Shareable | Identifies the restaurant tenant when opening a QR link. |
| **URL Parameters** | `?table=T1` or `?r=T1` | `string` | Transient / Shareable | Identifies the dining table number. |
| **URL Parameters** | `?mode=super-admin` | `string` | Transient / Route | Switches the `/admin` page between Restaurant Workspace and Super Admin modes. |
| **URL Parameters** | `?view=manager` | `string` | Transient / Route | Sets active persona view on `/dashboard`. |

---

## 6. Security Classification & Boundary Rules

1. **Tenant Isolation**:
   - Every database document in `/orders`, `/dishes`, and `/audit_logs` includes a mandatory `restaurantId` or `tenantId`.
   - `SecurityContext.assertAccess(targetRestaurantId)` must be invoked before executing any state mutation. Non-super-admins cannot read or write data belonging to another tenant.
2. **Super Admin Protection**:
   - The `super-admin` role CANNOT be self-selected during public user registration.
   - Only accounts matching `admin@sriharivansh.com` or explicitly whitelisted in Firestore `/admins` obtain Super Admin authority.
3. **Operational Terminal Guarding**:
   - Routes `/kitchen`, `/manager`, `/dispatch`, `/cashier`, `/analytics`, and `/dashboard` are strictly guarded by `RoleRouteGuard`. Unauthenticated visitors are routed to `/access-denied` with full audit logging.
