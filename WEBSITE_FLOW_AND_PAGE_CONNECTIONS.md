# Website Flow & Page Connections Architecture

This document maps out the entire navigational flow, page connectivity, authentication barriers, and operational state transitions across the **Multi-Tenant QR Digital Menu Platform SaaS (v1)**.

---

## 1. High-Level System Architecture Flowchart

```text
                                  ┌───────────────────────────────┐
                                  │   Diner Physical QR Code      │
                                  │   (e.g., Table 4 Standee)     │
                                  └───────────────┬───────────────┘
                                                  │ Scans via Camera
                                                  ▼
                                  ┌───────────────────────────────┐
                                  │   /welcome?tenant=slug&table=4│
                                  │   WelcomeLanding (Greeting)   │
                                  └───────────────┬───────────────┘
                                                  │ Clicks "View Menu"
                                                  ▼
                                  ┌───────────────────────────────┐
                                  │   /menu?tenant=slug&table=4   │
                                  │   Interactive Digital Menu    │
                                  └───────┬───────────────┬───────┘
                                          │               │
                     Adds dishes to Tray  │               │ Views past orders
                                          ▼               ▼
                        ┌───────────────────┐    ┌───────────────────┐
                        │    CartDrawer     │    │   /order-history  │
                        │    (Slide-out)    │    │   Order Tracker   │
                        └─────────┬─────────┘    └───────────────────┘
                                  │ Submits Order
                                  ▼
                        ┌───────────────────┐
                        │  Firestore Order  │
                        │  /orders (Live)   │
                        └─────────┬─────────┘
                                  │
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│   /kitchen-kds   │    │    /dispatch     │    │     /cashier     │
│   Kitchen Display│    │  Captain Board   │    │  Billing & POS   │
│   (Cooks / Bump) │    │  (Table Runners) │    │  (Receipt Print) │
└──────────────────┘    └──────────────────┘    └──────────────────┘
```

---

## 2. Five Core Website Flows

### Flow 1: Diner In-Restaurant QR Ordering Experience

```text
[Diner Scans QR Code on Table]
               │
               ▼
       /welcome?tenant={slug}&table={tableId}
               │
               ├─► MenuContext resolves {slug} -> activeTenant
               ├─► CartContext records {tableId}
               ▼
        WelcomeLanding Page
               │
               ▼ [Clicks "Explore Digital Menu"]
         /menu?tenant={slug}&table={tableId}
               │
               ├─► Filters: Jain, Veg, Vegan, Gluten-Free, Spicy
               ├─► Real-Time 86 Check: Unavailable dishes greyed out
               ├─► Adds items with special instructions to CartTray
               ▼
          CartDrawer (Slide-out)
               │
               ▼ [Clicks "Send Order to Kitchen"]
      Order Dispatched to Firestore
               │
               ├─► Live Order added to `/orders` collection
               ├─► Table state set to "Occupied"
               ├─► Bell chime rings on Kitchen KDS terminal
               ▼
      /orders or /order-history
        (Diner monitors preparation progress: Received ➔ Preparing ➔ Ready ➔ Served)
```

---

### Flow 2: Restaurant Owner Registration & Onboarding Flow

```text
[Prospective Restaurant Owner visits Landing Page]
               │
               ▼
       / (Root Redirect) or /product
               │
               ▼ [Clicks "Register Restaurant" / "Get Started"]
          /register (RegisterRestaurant.tsx)
               │
   ┌───────────┴──────────────────────────────────────────────┐
   │ 5-STEP GUIDED REGISTRATION WIZARD                        │
   ├──────────────────────────────────────────────────────────┤
   │ STEP 1: Owner Identity Verification                      │
   │   • Google OAuth Sign-In OR SMS/Email OTP (6-digit)      │
   │   • Prevents unverified account spam; binds Owner UID    │
   │                                                          │
   │ STEP 2: Brand & Identity                                 │
   │   • Restaurant Name, Cuisine Category, Tagline           │
   │   • Unique URL Slug generation (e.g., 'mumbai-spice')    │
   │   • Logo & Cover Banner URLs                             │
   │                                                          │
   │ STEP 3: Ownership & Operations                           │
   │   • Owner Full Name, Official Email, Phone Number        │
   │   • GSTIN Number, Physical Address, Operating Hours      │
   │                                                          │
   │ STEP 4: Floors & Table Layout                            │
   │   • Floor Sections (Dining Hall, Terrace, Garden)        │
   │   • Table Count configuration (T-1 to T-25)              │
   │                                                          │
   │ STEP 5: Subscription Plan Selection                      │
   │   • Plan Tier: Starter ($29/mo), Pro ($79/mo), Enterprise│
   │   • Monthly or Annual Billing Cycle                      │
   └───────────┬──────────────────────────────────────────────┘
               │
               ▼ [Submits Final Registration]
   Tenant Provisioning Engine (firebaseSyncService)
               │
               ├─► Writes new tenant doc to Firestore `/tenants/{id}`
               ├─► Seeds default categories & sample dishes
               ├─► Emits Platform Audit Event (`tenant_status_change`)
               ├─► Sets active session role to 'owner'
               ▼
   STEP 6: StepSuccess.tsx (Portal Ready)
               │
               ├─► Preview & Download Table QR Standees (ZIP/PDF)
               ├─► Direct Link: "Open Customer Menu" (`/menu?tenant={slug}`)
               └─► Direct Link: "Launch Owner Portal" (`/admin`)
```

---

### Flow 3: Authentication, Security Guard & Role Routing Flow

```text
               [User Clicks "Sign In" or Accesses Protected Route]
                                        │
                                        ▼
                                 AuthModal.tsx
          ┌─────────────────────────────┼─────────────────────────────┐
          ▼                             ▼                             ▼
   Google OAuth                  Email & Password               Fast Staff PIN
   (1-Click Verified)            (Firebase Auth)               (Owner: 1234, KDS: 0000)
          └─────────────────────────────┬─────────────────────────────┘
                                        │
                                        ▼
                               AuthContext.tsx
                      (Resolves Session & Role Clearance)
                                        │
          ┌─────────────────────────────┼─────────────────────────────┐
          ▼                             ▼                             ▼
   Role: 'super-admin'           Role: 'owner'                 Role: 'kitchen' / Staff
          │                             │                             │
          ▼                             ▼                             ▼
    /super-admin                  /admin                        /kitchen-kds
    (Platform Control)            (Restaurant Workspace)        (Kitchen Display)
```

#### Detailed Role Authorization Route Guard Flow:

```text
Request to Route: {targetPath}
          │
          ▼
   RoleRouteGuard.tsx
          │
          ├─► Is user logged in?
          │     ├─ NO  ──► Redirect to /access-denied?reason=role_unauthorized
          │     └─ YES ──► Continue
          │
          ├─► Is user Super Admin?
          │     ├─ YES, and route allows 'super-admin' or opts in via allowSuperAdminBypass ──► Render Protected Page
          │     ├─ YES, targeting a tenant operational panel without bypass ──► Redirect to /access-denied?reason=super_admin_tenant_isolation
          │     └─ NO  ──► Continue
          │
          ├─► Is user Restaurant Owner/Admin targeting a departmental staff route?
          │     ├─ YES (when allowOwnerBypassForStaffRoles is true) ──► Render Protected Page
          │     └─ NO  ──► Continue
          │
          ├─► Does user role match allowedRoles for {targetPath}?
          │     ├─ YES ──► Render Protected Page
          │     └─ NO  ──► Redirect to /access-denied (Display remediation options)
```

---

### Flow 4: Operational Terminal & Order Lifecycle Flow

```text
[Diner Places Order on /menu]
               │
               ▼
         Status: 'received'
               │
               ├─► Audio alert chimes on Kitchen Display System (/kitchen-kds)
               ├─► New ticket appears on Captain Board (/dispatch)
               │
               ▼ [Cook taps "Start Preparing" on KDS]
         Status: 'preparing'
               │
               ├─► Kitchen timer starts counting prep duration
               │
               ▼ [Cook taps "Bump Order" when dishes are plated]
         Status: 'ready'
               │
               ├─► Ticket flashes green on /dispatch for Table Runners
               ├─► Server brings food to Table
               │
               ▼ [Server taps "Delivered" on /dispatch]
         Status: 'served'
               │
               ▼ [Diner finishes meal & asks for bill]
         Cashier Terminal (/cashier)
               │
               ├─► Cashier reviews itemized bill & taxes (GST 5%)
               ├─► Applies manager discount or promo code if applicable
               ├─► Records payment: Cash / UPI / Card
               ├─► Prints thermal GST receipt
               ▼
         Status: 'settled' (Order Archived to History)
```

---

### Flow 5: Super Admin Platform Governance & Moderation Flow

```text
[Super Admin logs in with platform credentials]
               │
               ▼
     /super-admin or /admin?mode=super-admin
               │
               ▼
        SuperAdminTab.tsx
               │
               ├─► View all registered restaurant accounts
               ├─► Filter by Verification Status: All / Verified / Unverified
               ├─► Filter by Payment Status: All / Paid / Pending / Comped
               │
   ┌───────────┴──────────────────────────────────────────────┐
   │ SUPER ADMIN MANAGEMENT ACTIONS                           │
   ├──────────────────────────────────────────────────────────┤
   │ 1. View Tenant Dossier Modal (TenantDossierModal.tsx)    │
   │    • Inspect Owner KYC, Email, Phone, GSTIN              │
   │    • Check table count, menu dish volume, creation date  │
   │    • Instant QR code preview & high-res SVG download     │
   │                                                          │
   │ 2. Account Moderation                                    │
   │    • Manually Approve / Flag unverified signups          │
   │    • Suspend delinquent tenant (disables public menu)    │
   │    • Reinstate suspended tenant                          │
   │                                                          │
   │ 3. Subscription & Billing Adjustments                    │
   │    • Change Plan Tier: Starter / Pro / Enterprise        │
   │    • Set monthly plan amount ($/mo)                      │
   │    • Toggle Payment Status: Paid / Pending / Comped      │
   │                                                          │
   │ 4. Platform Audit Trail (AuditLogViewerModal.tsx)        │
   │    • Immutable history of tenant creations & status edits│
   └──────────────────────────────────────────────────────────┘
```

---

## 3. Page-to-Page Connectivity Matrix

| Source Page | User Interaction / Event | Destination Page | Context / Data Passed | Required Role |
| :--- | :--- | :--- | :--- | :--- |
| `ProductLanding` (`/`, `/product`, `/platform`) | Clicks "Register Restaurant" | `RegisterRestaurant` (`/register`, `/register-restaurant`, `/onboard`) | — | Public |
| `ProductLanding` (`/`, `/product`, `/platform`) | Clicks "Diner Demo" | `DemoSandbox` (`/demo?table=04`) | `?view=&tenant=&table=` | Public |
| `ProductLanding` (`/`) | Scans QR code (`?tenant=`, `?table=`, `?qr=`, `?t=`, `?r=`) | `WelcomeLanding` (`/welcome`) | `?tenant={slug}&table={t}` | Public |
| `WelcomeLanding` (`/welcome`) | Clicks "Explore Digital Menu" | `Menu` (`/menu`) | `?tenant={slug}&table={t}` | Public |
| `Menu` (`/menu`) | Clicks "View Tray" / Adds Item | `CartDrawer` (Slide-out) | Cart items & notes | Public |
| `CartDrawer` | Clicks "Send Order to Kitchen" | `OrderStatusPage` / `OrderHistoryPage` (`/order-status`, `/orders`) | Order ID, Table, Status | Public |
| `Menu` (`/menu`) | Clicks "My Orders" in header | `OrderHistoryPage` (`/orders`, `/order-history`, `/my-orders`) | Table ID, Active Phone | Public |
| `Any Page` | Clicks "Staff Login" / User Icon | `AuthModal` (Modal) | Target redirect route | Public |
| `AuthModal` | Successfully logs in as Owner | `Admin` (`/admin`, `/owner`, `/dashboard/owner`) | Active Tenant Context | Owner, Admin |
| `AuthModal` | Successfully logs in as Super Admin | `SuperAdminDashboard` (`/super-admin`, `/admin/super-admin`, `/dashboard/super-admin`) | Super Admin clearance (strict tenant isolation) | Super Admin |
| `AuthModal` | Fast PIN login as Kitchen (`0000`) | `KitchenKds` (`/kitchen-kds`, `/kitchen`) | Tenant orders | Kitchen, Owner |
| `SuperAdminDashboard` | Opens System Audit or Credentials | `/verify`, `/credentials`, `/testing` | Platform root clearance | Super Admin |
| `Admin` (`/admin`) | Clicks "Launch KDS Terminal" | `KitchenKds` (`/kitchen-kds`, `/kitchen?demo=true` for sandbox) | Live incoming queue | Kitchen, Owner |
| `Admin` (`/admin`) | Clicks "Dispatch Board" | `DispatchPanel` (`/dispatch`, `/captain`) | Ready food orders | Dispatch, Owner |
| `Admin` (`/admin`) | Clicks "POS Cashier Terminal" | `CashierPanel` (`/cashier`, `/cash`, `/billing`) | Unsettled tables | Cashier, Owner |
| `Admin` (`/admin`) | Clicks "Sales Analytics" | `AnalyticsPage` (`/analytics`, `/sales-analytics`) | Revenue aggregations | Owner, Manager |
| `RoleRouteGuard` | Unauthorized or isolated Super Admin access | `AccessDenied` (`/access-denied`, `/403`, `/unauthorized`) | `?reason=&required=&path=` | Public (403) |
| `AccessDenied` | Clicks "Sign in with Google" / Persona | Target attempted page | Elevated credentials | Authenticated |
| `RegisterRestaurant` | Completes Step 5 registration | `StepSuccess` (In-page) | Newly created tenant doc | Owner |
| `StepSuccess` | Clicks "Launch Restaurant Workspace" | `Admin` (`/admin`) | New Tenant ID | Owner |
| `StepSuccess` | Clicks "View Live Customer Menu" | `Menu` (`/menu?tenant={slug}`) | Slug & default tables | Public |

---

## 4. Visual Mermaid Architecture Diagrams

### 4.1 Master Platform State Machine

```mermaid
stateDiagram-v2
    [*] --> PublicVisitor
    
    state PublicVisitor {
        LandingPage --> RegisterRestaurant: Wants QR Menu for their Restaurant
        LandingPage --> WelcomeLanding: Scans Physical Table QR Code
    }
    
    state RegisterRestaurant {
        Step1_OwnerVerification --> Step2_BrandIdentity: Google Auth or SMS OTP Verified
        Step2_BrandIdentity --> Step3_Operations: Valid Slug & Name
        Step3_Operations --> Step4_FloorsTables: Contact & GSTIN saved
        Step4_FloorsTables --> Step5_PlanSelect: Tables generated
        Step5_PlanSelect --> Step6_Provisioned: Tenant created in Firestore
    }
    
    state DinerExperience {
        WelcomeLanding --> DigitalMenu: Clicks "View Menu"
        DigitalMenu --> CartTray: Adds Dishes
        CartTray --> OrderDispatched: Submits Order
        OrderDispatched --> OrderTracker: Real-time tracking
    }
    
    state KitchenOperations {
        OrderDispatched --> KDS_Received: Audio Bell Ring
        KDS_Received --> KDS_Preparing: Cook starts prep
        KDS_Preparing --> KDS_Ready: Plating complete
        KDS_Ready --> Dispatch_Runner: Runner takes food
        Dispatch_Runner --> Table_Served: Food placed on table
        Table_Served --> Cashier_Settled: Payment collected & receipt printed
    }
    
    state SuperAdminGovernance {
        PlatformDirectory --> InspectTenantDossier: Review details
        InspectTenantDossier --> ModerateTenant: Approve / Flag / Suspend
        ModerateTenant --> AdjustSubscription: Modify plan / payment
    }
```

---

## 5. Standalone SVG Flowchart

A dedicated, scalable vector diagram for the entire platform is available at:
- **SVG File**: `/public/flows/platform_flowchart.svg`
- Can be viewed directly in any web browser or imported into design tools.
