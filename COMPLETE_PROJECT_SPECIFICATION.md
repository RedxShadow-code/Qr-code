# Multi-Tenant QR Digital Menu Platform SaaS (v1)
## Master Project Architecture, System Flowcharts & Specification Bible

---

## Table of Contents
1. [Executive Summary & Product Vision](#1-executive-summary--product-vision)
2. [High-Level System Architecture Diagram](#2-high-level-system-architecture-diagram)
3. [End-to-End User Journey Diagrams](#3-end-to-end-user-journey-diagrams)
   - 3.1 [Diner Experience: QR Scan to Order Fulfillment](#31-diner-experience-qr-scan-to-order-fulfillment)
   - 3.2 [Restaurant Owner Onboarding & Verification Flow](#32-restaurant-owner-onboarding--verification-flow)
   - 3.3 [Real-Time Kitchen KDS & Floor Dispatch Cycle](#33-real-time-kitchen-kds--floor-dispatch-cycle)
   - 3.4 [Super Admin Governance & Account Moderation Flow](#34-super-admin-governance--account-moderation-flow)
4. [Role-Based Access Control (RBAC) & Security Architecture](#4-role-based-access-control-rbac--security-architecture)
   - 4.1 [Role Privilege & Permission Matrix](#41-role-privilege--permission-matrix)
   - 4.2 [Multi-Method Authentication State Machine](#42-multi-method-authentication-state-machine)
   - 4.3 [Route Guarding & Redirection Decision Tree](#43-route-guarding--redirection-decision-tree)
5. [Firestore Database Schema & Entity-Relationship Diagram](#5-firestore-database-schema--entity-relationship-diagram)
   - 5.1 [Entity Relationship Diagram (ERD)](#51-entity-relationship-diagram-erd)
   - 5.2 [Collection Specifications & Security Rules](#52-collection-specifications--security-rules)
6. [Offline PWA & Edge Caching Architecture](#6-offline-pwa--edge-caching-architecture)
7. [Comprehensive Directory & File Management Architecture](#7-comprehensive-directory--file-management-architecture)
8. [Feature Priority Roadmap & Scope Boundaries](#8-feature-priority-roadmap--scope-boundaries)
9. [Test Credentials, Diagnostics & Persona Matrix](#9-test-credentials-diagnostics--persona-matrix)

---

## 1. Executive Summary & Product Vision

The **Multi-Tenant QR Digital Menu Platform SaaS (v1)** is an enterprise-grade hospitality operating system designed for fine dining, regional thali houses, high-turnover bistros, and multi-location culinary chains.

### 1.1 Core Problems Solved
- **Elimination of Paper Menu Reprint Costs**: Physical restaurants spend ₹2,800 to ₹4,500 per table each year replacing stained, dog-eared laminated physical menus. This system cuts reprint costs to ₹0.
- **Sub-200ms Sold-Out (86) Dish Broadcasts**: Floor servers no longer take orders for dishes that the kitchen ran out of 10 minutes ago. Cooks flip a single switch on the KDS, and all guest smartphone menus immediately reflect the change.
- **Zero Aggregator Commissions**: Unlike food delivery platforms charging 20% to 30% take-rates on dine-in orders, Foodie Bite operates on a flat software subscription, allowing operators to keep 100% of their turnover.
- **Zero App Download Friction**: Functions as an edge-delivered Progressive Web App (PWA). Diners point their smartphone camera at the table QR code and the menu opens in under 800 milliseconds without App Store or Play Store installation.

---

## 2. High-Level System Architecture Diagram

```mermaid
graph TB
    subgraph ClientLayer["1. Client Edge & Device Layer (PWA / Mobile Safari / Chrome)"]
        DinerDevice["📱 Diner Guest Smartphone<br/>(Camera QR / Lightweight PWA)"]
        OwnerTerminal["💻 Owner Management Portal<br/>(Desktop / iPad Console)"]
        KDSTerminal["👨‍🍳 Kitchen Pass Screen (KDS)<br/>(Station Bump Line)"]
        CaptainTerminal["🏃 Floor Captain Terminal<br/>(Dispatch & Runner Board)"]
        POSTerminal["💳 Cashier Terminal<br/>(Thermal GST Settlement)"]
        SuperAdminTerminal["🛡️ Super Admin Control Plane<br/>(Global Governance)"]
    end

    subgraph GatewayLayer["2. Routing, Authentication & Security Gateway"]
        ViteRouter["⚡ React Router v7 Engine"]
        RoleGuard["🔒 RoleRouteGuard.tsx<br/>(RBAC Route Enforcer)"]
        AuthContext["🔑 AuthContext.tsx<br/>(Google OAuth / Email / Phone OTP / Staff PIN)"]
        SecurityContext["🛡️ SecurityContext.tsx<br/>(Rate Limiting & Audit Trail)"]
    end

    subgraph StateLayer["3. Unified Reactive State Stores (React Context)"]
        MenuContext["🍽️ MenuContext.tsx<br/>(Tenant Catalog, Active Floor, 86 Sync)"]
        CartContext["🛒 CartContext.tsx<br/>(Table Number, Order Items, Notes)"]
        LanguageContext["🌐 LanguageContext.tsx<br/>(EN, HI, GU Localization)"]
        ThemeContext["🎨 ThemeContext.tsx<br/>(Branding Colors, Typography)"]
    end

    subgraph OfflineLayer["4. Offline-First PWA Cache & Sync Tier"]
        ServiceWorker["⚙️ Service Worker (PWA)"]
        OfflineQueue["📦 IndexedDB / LocalStorage Queue<br/>(shk_offline_order_queue)"]
        AutoReSync["🔄 Online Event Auto-Synchronizer"]
    end

    subgraph CloudLayer["5. Cloud Infrastructure & Persistence Tier"]
        Firestore["☁️ Google Cloud Firestore<br/>(Multi-Tenant Isolated Collections)"]
        FirebaseAuth["🔐 Firebase Authentication<br/>(OAuth, SMS OTP, Custom Claims)"]
        EdgeCDN["🌐 Cloudflare Edge CDN<br/>(Static Assets & Micro-Caching)"]
        ExpressProxy["🚀 Express Server Proxy (Port 3000)<br/>(API Routing & Server-Side Rules)"]
    end

    %% Wiring Client Layer to Gateway
    DinerDevice --> ViteRouter
    OwnerTerminal --> RoleGuard
    KDSTerminal --> RoleGuard
    CaptainTerminal --> RoleGuard
    POSTerminal --> RoleGuard
    SuperAdminTerminal --> RoleGuard

    RoleGuard --> AuthContext
    AuthContext --> SecurityContext
    ViteRouter --> StateLayer

    %% Wiring State Layer to Offline Tier
    StateLayer --> OfflineQueue
    OfflineQueue --> ServiceWorker
    ServiceWorker --> AutoReSync

    %% Wiring State Layer to Cloud Tier
    StateLayer --> Firestore
    AuthContext --> FirebaseAuth
    AutoReSync --> Firestore
    ViteRouter --> EdgeCDN
    ExpressProxy --> Firestore
```

---

## 3. End-to-End User Journey Diagrams

### 3.1 Diner Experience: QR Scan to Order Fulfillment

```mermaid
sequenceDiagram
    autonumber
    actor Diner as 📱 Diner (Guest)
    participant QR as 🪧 Table QR Standee
    participant Welcome as 🌐 /welcome (Slug + Table Resolver)
    participant Menu as 🍽️ /menu (Active Catalog & Filters)
    participant Cart as 🛒 CartDrawer (Tray)
    participant FS as ☁️ Firestore (/orders)
    participant KDS as 👨‍🍳 /kitchen-kds (Kitchen Pass)
    participant Dispatch as 🏃 /dispatch (Floor Captain)
    participant Cashier as 💳 /cashier (Thermal POS)

    Diner->>QR: Points Smartphone Camera at Table 04 Standee
    QR->>Welcome: Opens /welcome?tenant=sri-harivansh&table=4
    Note over Welcome: Resolves tenant slug 'sri-harivansh'<br/>Locks table number 4 in CartContext
    Welcome->>Menu: Clicks "Explore Menu"
    Note over Menu: Loads active catalog<br/>Checks 86 availability in real-time<br/>Applies Jain / Sattvic / Vegan filters
    Diner->>Menu: Selects dishes with custom spice & notes
    Menu->>Cart: Opens Cart Tray
    Diner->>Cart: Taps "Send Order to Kitchen" (100% Guest Checkout)
    Cart->>FS: Writes live order doc { table: '4', status: 'received', items: [...] }
    FS-->>KDS: Real-time listener plays audio bell chime 🔔
    FS-->>Cart: Returns trackId (#SHK-XXXXXX)
    Cart->>Diner: Navigates to real-time order tracking status
    
    rect rgb(240, 248, 255)
        Note over KDS,Cashier: Kitchen & Dining Room Fulfillment
        KDS->>FS: Cook taps "Start Prep" (status ➔ 'preparing')
        KDS->>FS: Cook bumps order when plated (status ➔ 'ready')
        FS-->>Dispatch: Ticket flashes green on Captain Board
        Dispatch->>FS: Runner delivers to Table 4 (status ➔ 'served')
        Diner->>Cashier: Requests Bill settlement
        Cashier->>FS: Collects payment & prints GST receipt (status ➔ 'settled')
    end
```

---

### 3.2 Restaurant Owner Onboarding & Verification Flow

```mermaid
flowchart TD
    Start([Restaurant Owner Arrives on Landing Page]) --> Step1[Step 1: Identity & Verification<br/>Google OAuth or Phone OTP]
    
    Step1 --> VerifyDecision{Is Owner Verified?}
    VerifyDecision -->|No| TriggerVerify[Send SMS OTP or Trigger OAuth Popup]
    TriggerVerify --> VerifyDecision
    
    VerifyDecision -->|Yes| Step2[Step 2: Brand Identity<br/>Restaurant Name, Slug, Cuisine, Dietary Model]
    
    Step2 --> Step3[Step 3: Ownership & Coordinates<br/>Manager Name, Contact Phone, City, GSTIN]
    
    Step3 --> Step4[Step 4: Dining Room Layout<br/>Floor Zones: Courtyard, Rooftop, Terrace<br/>Table Count: e.g. 24 Tables]
    
    Step4 --> Step5[Step 5: Subscription Plan Selection<br/>Starter: Free | Pro: ₹1,499 | Enterprise]
    
    Step5 --> Step6[Step 6: Catalog Ingestion<br/>Pick Starter Cuisine Preset OR Import CSV Excel]
    
    Step6 --> Provision[Provisioning Engine<br/>Creates /tenants/{tenantId}<br/>Generates 300 DPI QR Table Standees]
    
    Provision --> Dashboard([Redirects to /admin Workspace])
```

---

### 3.3 Real-Time Kitchen KDS & Floor Dispatch Cycle

```mermaid
stateDiagram-v2
    [*] --> Received: Diner places order from Table 04
    
    Received --> Preparing: Cook taps "Start Prep" on KDS line
    note right of Received
        Acoustic chime plays on KDS
        Ticket appears in amber
    end note
    
    Preparing --> Ready: Cook finishes plating & bumps ticket
    note right of Preparing
        Countdown timer ticks
        Station: Hot Line / Tandoor
    end note
    
    Ready --> Served: Floor runner delivers dish to Table 04
    note right of Ready
        Dispatch screen flashes green
        Captain dispatches runner
    end note
    
    Served --> Settled: Cashier accepts payment & prints thermal GST bill
    
    Settled --> [*]: Order archived to Firestore metrics
```

---

### 3.4 Super Admin Governance & Account Moderation Flow

```mermaid
flowchart TD
    AdminLogin([Super Admin Logs In<br/>admin@sriharivansh.com]) --> SuperDashboard[/admin?mode=super-admin]
    
    SuperDashboard --> TabChoice{Select Governance View}
    
    TabChoice -->|Directory| TenantDir[Restaurant Accounts Table<br/>Status: Active / Suspended / Pending]
    TabChoice -->|Verification| VerifyTab[Manual Account Approval Queue<br/>Verify Phone / GST / Identity]
    TabChoice -->|Audit Logs| AuditTab[Platform Immutable Audit Trail<br/>Tenant creations, status toggles, edits]
    TabChoice -->|Health| HealthTab[System Telemetry<br/>Memory, PWA latency, Firestore ping]
    
    TenantDir --> ActionChoice{Moderation Action}
    
    ActionChoice -->|Suspend| SuspendAction[Toggle Status ➔ 'suspended'<br/>Instantly locks public guest QR menus]
    ActionChoice -->|Activate| ActivateAction[Toggle Status ➔ 'active'<br/>Restores all tables & order streams]
    ActionChoice -->|Impersonate| ImpersonateAction[Switch active tenant context<br/>Inspect owner workspace read-only]
    
    VerifyTab --> ApproveAction[Click 'Approve & Verify'<br/>Marks isVerified = true]
    
    SuspendAction --> LogAudit[Write to /audit_logs]
    ActivateAction --> LogAudit
    ApproveAction --> LogAudit
```

---

## 4. Role-Based Access Control (RBAC) & Security Architecture

### 4.1 Role Privilege & Permission Matrix

| Role Identifier | Landing (`/`) | Guest Menu (`/menu`) | Owner Admin (`/admin`) | Kitchen (`/kitchen-kds`) | Dispatch (`/dispatch`) | Cashier (`/cashier`) | Super Admin (`/admin?mode=super-admin`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`guest` (Diner)** | ✅ View | ✅ Order & Call Bell | ❌ Locked (403) | ❌ Locked (403) | ❌ Locked (403) | ❌ Locked (403) | ❌ Locked (403) |
| **`kitchen` (Cook)** | ✅ View | ✅ View | ❌ Read-Only Spectator | ✅ Full KDS Bump & 86 | ❌ Locked (403) | ❌ Locked (403) | ❌ Locked (403) |
| **`dispatch` (Runner)** | ✅ View | ✅ View | ❌ Read-Only Spectator | ❌ View Only | ✅ Full Delivery Bump | ❌ Locked (403) | ❌ Locked (403) |
| **`cashier` (Counter)** | ✅ View | ✅ View | ❌ Read-Only Spectator | ❌ View Only | ❌ View Only | ✅ Settle & Print GST | ❌ Locked (403) |
| **`owner` / `manager`** | ✅ View | ✅ View | ✅ Full Configuration | ✅ Full Access | ✅ Full Access | ✅ Full Access | ❌ Locked (403) |
| **`super-admin`** | ✅ View | ✅ View | ✅ Full Access | ✅ Full Access | ✅ Full Access | ✅ Full Access | ✅ Global Governance |

---

### 4.2 Multi-Method Authentication State Machine

```mermaid
flowchart TD
    UserStart([User Accesses Protected Route]) --> GuardCheck{Is User Authenticated?}
    
    GuardCheck -->|Yes| RoleCheck{Has Required Role?}
    RoleCheck -->|Yes| AllowRoute[Allow Access to Screen]
    RoleCheck -->|No| DeniedRoute[Redirect to /access-denied]
    
    GuardCheck -->|No| ShowAuth[Display Authentication Modal / PIN Lock]
    
    ShowAuth --> MethodSelect{Choose Auth Method}
    
    MethodSelect -->|Method 1: Google OAuth| GoogleOAuth[signInWithGooglePopup<br/>Firebase Auth]
    MethodSelect -->|Method 2: Email & Password| EmailPass[signInWithEmailAndPassword<br/>Clamped RBAC]
    MethodSelect -->|Method 3: SMS Phone OTP| PhoneOtp[handleSendOtp ➔ handleVerifyOtp<br/>6-Digit Code]
    MethodSelect -->|Method 4: Quick Staff PIN| StaffPin[4-Digit Passcode<br/>Owner: 1234 | Kitchen: 0000]
    MethodSelect -->|Method 5: Test Credential| TestCred[1-Click Diagnostic Persona<br/>10 Pre-Configured Roles]
    
    GoogleOAuth --> SetSession[Populate AuthContext & Session Storage]
    EmailPass --> SetSession
    PhoneOtp --> SetSession
    StaffPin --> SetSession
    TestCred --> SetSession
    
    SetSession --> RoleCheck
```

---

### 4.3 Route Guarding & Redirection Decision Tree

```mermaid
flowchart LR
    URL[Requested URL] --> Match{Route Pattern}
    
    Match -->|'/' or '/product'| PublicLanding[ProductLanding.tsx<br/>Public Minimalist Brutalist SaaS]
    Match -->|'/welcome' or '/menu'| PublicDiner[WelcomeLanding.tsx / Menu.tsx<br/>Public Diner QR Experience]
    Match -->|'/admin'| OwnerGuard[RoleRouteGuard<br/>allowedRoles: owner, manager, admin]
    Match -->|'/kitchen-kds'| KDSGuard[RoleRouteGuard<br/>allowedRoles: kitchen, manager, owner]
    Match -->|'/dispatch'| DispatchGuard[RoleRouteGuard<br/>allowedRoles: dispatch, manager, owner]
    Match -->|'/cashier'| CashierGuard[RoleRouteGuard<br/>allowedRoles: cashier, manager, owner]
    Match -->|'/super-admin'| SuperGuard[RoleRouteGuard<br/>allowedRoles: super-admin only]
    
    OwnerGuard -->|Authorized| RenderAdmin[Render Owner Workspace]
    OwnerGuard -->|Unauthorized| DenyAdmin[Redirect /access-denied]
    
    SuperGuard -->|Authorized| RenderSuper[Render Super Admin Dashboard]
    SuperGuard -->|Unauthorized| DenySuper[Redirect /access-denied]
```

---

## 5. Firestore Database Schema & Entity-Relationship Diagram

### 5.1 Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    TENANTS ||--o{ CATEGORIES : "contains"
    TENANTS ||--o{ DISHES : "contains"
    TENANTS ||--o{ ORDERS : "receives"
    TENANTS ||--o{ AUDIT_LOGS : "logs actions for"
    USERS ||--o{ ORDERS : "places or manages"

    TENANTS {
        string id PK "Unique tenant ID (e.g. 'sri-harivansh')"
        string slug UK "URL-safe slug for table QR links"
        string name "Official restaurant business name"
        string ownerName "Verified owner full name"
        string ownerEmail "Owner contact email address"
        string ownerPhone "Owner phone number for OTP"
        string status "'active' | 'suspended' | 'pending'"
        boolean isVerified "Super admin verification flag"
        string plan "'starter' | 'pro' | 'enterprise'"
        number tableCount "Total number of physical dining tables"
        array tableSections "Floor zones (Courtyard, Rooftop)"
        json websiteConfig "Logo, banner, colors, GST rate"
        timestamp createdAt "Initial creation timestamp"
        timestamp updatedAt "Last configuration update"
    }

    CATEGORIES {
        string id PK "Unique category ID (e.g. 'cat-thalis')"
        string tenantId FK "Parent restaurant tenant ID"
        string name "Category display name"
        string description "Culinary category description"
        number sortOrder "Display sequence integer"
        boolean isActive "Visibility status toggle"
    }

    DISHES {
        string id PK "Unique dish ID (e.g. 'dish-royal-thali')"
        string tenantId FK "Parent restaurant tenant ID"
        string categoryId FK "Foreign key to CATEGORIES"
        string name "Dish display name"
        string description "Ingredients & preparation details"
        number price "Selling price in currency"
        boolean inStock "Real-time 86 availability toggle"
        array dietaryTags "['sattvic', 'jain', 'vegan']"
        string spiceLevel "'mild' | 'medium' | 'high'"
        string imageUrl "CDN image asset URL"
    }

    ORDERS {
        string id PK "Unique order ID (e.g. 'shk-ord-9042')"
        string tenantId FK "Parent restaurant tenant ID"
        string tableNumber "Dining table identifier (e.g. 'T-04')"
        string floorZone "Floor section (e.g. 'Main Courtyard')"
        string status "'received' | 'preparing' | 'ready' | 'served' | 'settled'"
        array items "List of ordered dishes, quantities & notes"
        number subtotal "Pre-tax order total"
        number gstAmount "5% restaurant GST calculated"
        number finalTotal "Payable bill amount"
        timestamp createdAt "Order creation timestamp"
        timestamp updatedAt "Order state change timestamp"
    }

    USERS {
        string uid PK "Firebase Auth UID"
        string email "User email address"
        string role "'guest' | 'kitchen' | 'dispatch' | 'cashier' | 'owner' | 'super-admin'"
        string tenantId FK "Bound tenant context"
        boolean isVerified "Identity verification flag"
        timestamp lastLoginAt "Last session timestamp"
    }

    AUDIT_LOGS {
        string id PK "Unique audit entry UUID"
        string tenantId FK "Target tenant ID"
        string actorUid "UID of acting user"
        string actorEmail "Email of acting user"
        string action "'tenant_status_changed' | 'dish_86_toggled' | 'role_assigned'"
        json details "Before & after payload diff"
        timestamp timestamp "Immutable audit timestamp"
    }
```

---

### 5.2 Collection Specifications & Security Rules

```text
/tenants/{tenantId}
  ├── read: Publicly readable for active tenants.
  ├── write: Restricted to verified tenant owner or platform super-admin.
  
/tenants/{tenantId}/dishes/{dishId}
  ├── read: Publicly readable for active menus.
  ├── write: Restricted to tenant staff/owner (86 toggle) or owner (price/edit).
  
/orders/{orderId}
  ├── read: Publicly readable by matching order token/table; readable by tenant staff.
  ├── create: Open to public guests (guest ordering).
  ├── update: Restricted to tenant staff (cook bump, runner serve, cashier settle).
  
/users/{uid}
  ├── read: Owner of profile or super-admin.
  ├── write: Owner of profile; role elevation strictly validated.
  
/admins/{uid}
  ├── read/write: Restricted to whitelisted super-admin accounts (admin@sriharivansh.com).
  
/audit_logs/{logId}
  ├── read: Strictly restricted to super-admin.
  ├── write: Append-only via server rules or audited client actions.
```

---

## 6. Offline PWA & Edge Caching Architecture

```mermaid
flowchart TD
    Request[HTTP Request / Resource Fetch] --> SW{Service Worker Active?}
    
    SW -->|No| DirectNetwork[Fetch Direct from Network]
    
    SW -->|Yes| StrategyCheck{Resource Type?}
    
    StrategyCheck -->|Static Assets JS, CSS, Fonts, Images| CacheFirst[Cache-First Strategy<br/>Fast sub-100ms render]
    CacheFirst --> CacheHit{Asset in Cache?}
    CacheHit -->|Yes| ServeCache[Serve from Service Worker Cache]
    CacheHit -->|No| FetchAndCache[Fetch from Edge CDN & Save to Cache]
    
    StrategyCheck -->|Menu Catalog & Tenant Configuration| StaleWhileRevalidate[Stale-While-Revalidate<br/>Instant render + background update]
    StaleWhileRevalidate --> ServeStale[Serve cached catalog immediately]
    ServeStale --> BackgroundFetch[Fetch fresh Firestore doc in background]
    BackgroundFetch --> UpdateStorage[Update IndexedDB & fire state change]
    
    StrategyCheck -->|Diner Order Submission| NetworkFirst[Network-First Strategy]
    NetworkFirst --> IsOnline{Is Device Online?}
    IsOnline -->|Yes| PostOrder[Write order directly to Firestore]
    IsOnline -->|No| QueueOrder[Save order to shk_offline_order_queue]
    QueueOrder --> ShowOfflineBanner[Display 'Order Queued Offline' status]
    ShowOfflineBanner --> ListenOnline[Listen for 'online' event]
    ListenOnline --> DrainQueue[Auto-flush queue to Firestore upon reconnection]
```

---

## 7. Comprehensive Directory & File Management Architecture

```text
/
├── index.html                       # HTML5 entry point with SEO, JSON-LD, PWA meta
├── package.json                     # Production dependencies & build scripts
├── tsconfig.json                    # Strict TypeScript configuration
├── vite.config.ts                   # Vite build pipeline & PWA manifest setup
├── firestore.rules                  # Production Firestore security rules
├── firebase-blueprint.json          # Schema declarations & index definitions
├── server.ts                        # Full-stack Express server with dev middlewares
├── metadata.json                    # Platform capabilities & permissions manifest
│
├── public/                          # Static public web assets
│   ├── favicon-32x32.png            # Web browser favicon
│   ├── manifest.webmanifest         # PWA progressive web app manifest
│   ├── robots.txt                   # Search crawler directives
│   ├── sitemap.xml                  # Canonical XML sitemap
│   └── flows/                       # Architectural SVG flowchart assets
│       └── platform_flowchart.svg   # Vector master flowchart
│
└── src/                             # Application source code
    ├── main.tsx                     # React 19 root bootstrap
    ├── App.tsx                      # Master routing engine & role guards
    │
    ├── components/                  # Modular UI components
    │   ├── Navbar.tsx               # Compact global navigation header
    │   ├── CartDrawer.tsx           # Guest checkout & order drawer
    │   ├── TableQrScannerModal.tsx  # Camera QR code scanner dialog
    │   ├── TableServiceCallModal.tsx# Water, Cutlery, Bill chime modal
    │   │
    │   ├── auth/                    # Security & authentication components
    │   │   ├── AuthModal.tsx        # Multi-method authentication dialog
    │   │   └── RoleRouteGuard.tsx   # Enforcing RBAC route barriers
    │   │
    │   ├── admin/                   # Operator & Super-Admin management widgets
    │   │   ├── RestaurantAdminSidebar.tsx # Collapsible management sidebar
    │   │   ├── MenuCategoryEditor.tsx     # Drag-and-drop category builder
    │   │   ├── DishFormModal.tsx          # Dish creation & dietary tagging
    │   │   ├── LiveMenuPreviewModal.tsx   # Real-time mobile phone mockup
    │   │   ├── StaffRosterManagerTab.tsx  # PIN and custom staff roles
    │   │   ├── AuditLogViewerModal.tsx    # Platform audit log inspector
    │   │   └── RateLimiterTelemetryModal.tsx # Token bucket telemetry
    │   │
    │   └── registration/            # 6-Step Restaurant Onboarding Wizard
    │       ├── StepOwnerVerification.tsx # Step 1: Phone/OAuth verification
    │       ├── StepIdentity.tsx          # Step 2: Brand identity & cuisine
    │       ├── StepOwnership.tsx         # Step 3: Owner credentials
    │       ├── StepFloorsAndTables.tsx   # Step 4: Floor zones & tables
    │       ├── StepPlanSelection.tsx     # Step 5: Subscription tiers
    │       └── StepSuccess.tsx           # Step 6: Instant QR launch pack
    │
    ├── context/                     # Reactive React state management
    │   ├── AuthContext.tsx          # RBAC authentication & session state
    │   ├── MenuContext.tsx          # Multi-tenant catalog, active 86 state
    │   ├── CartContext.tsx          # Table number, cart dishes, order queue
    │   ├── SecurityContext.tsx      # Token-bucket rate limiter & security
    │   └── LanguageContext.tsx      # Multilingual i18n localization
    │
    ├── data/                        # Static presets & starter packs
    │   ├── tenantPresets.ts         # Default tenant profiles & configurations
    │   └── starterMenuPresets.ts    # 1-Click cuisine menu starter kits
    │
    ├── pages/                       # Application route entry points
    │   ├── ProductLanding.tsx       # Minimalist brutalist SaaS landing page
    │   ├── WelcomeLanding.tsx       # Diner table QR landing (/welcome)
    │   ├── Menu.tsx                 # Diner interactive catalog (/menu)
    │   ├── KitchenKds.tsx           # Kitchen Display System (/kitchen-kds)
    │   ├── DispatchPanel.tsx        # Floor runner captain board (/dispatch)
    │   ├── CashierPanel.tsx         # POS thermal receipt terminal (/cashier)
    │   ├── Admin.tsx                # Owner dashboard & Super-Admin portal
    │   ├── RegisterRestaurant.tsx   # Multi-step restaurant onboarding wizard
    │   ├── AccessDenied.tsx         # 403 Security barrier & diagnostics
    │   └── UserManual.tsx           # Complete operator manual & docs
    │
    └── utils/                       # Core helper utilities
        ├── qrUtils.ts               # 300 DPI vector QR generator
        ├── brandAssets.ts           # Culinary photography assets
        └── thermalReceiptFormatter.ts # ESC/POS 58mm/80mm receipt generator
```

---

## 8. Feature Priority Roadmap & Scope Boundaries

### Priority Tiers Defined

| Priority Tier | Status | Scope Description |
| :--- | :---: | :--- |
| **`P0` (Launch Blockers)** | **100% Complete** | • Multi-tenant QR generation with table deep links.<br/>• Sub-800ms camera menu load via PWA.<br/>• Hierarchical menu (Category → Dish) with Sattvic & Jain tags.<br/>• Real-time 86 stockout toggles.<br/>• Super Admin account directory and manual verification approval.<br/>• 100% guest table checkout to live KDS kitchen terminal. |
| **`P1` (Fast Follows)** | **100% Complete** | • Quiet waiter service calling bells (Water, Cutlery, Bill).<br/>• Multi-floor zone routing (Courtyard, Rooftop, Terrace).<br/>• Printable daily menu formatter for physical tables.<br/>• Bulk CSV Excel menu import and export.<br/>• Thermal 80mm GST receipt settlement.<br/>• Multi-role staff PIN access (Kitchen: 0000, Owner: 1234). |
| **`P2` (Future V2 Plans)** | **Strictly Out of Scope for v1** | • Customer credit card payment gateway processing (Razorpay / Stripe).<br/>• Third-party home delivery fleet integration (Dunzo / Shadowfax).<br/>• Multi-language voice AI ordering bot. |

---

## 9. Test Credentials, Diagnostics & Persona Matrix

For rapid stakeholder evaluation, QA verification, and compliance checks, the platform includes 10 pre-configured 1-click testing personas accessible via `/testing` or `/admin`:

| Persona ID | Display Name | Associated Email | Access Role | Target Workspace |
| :--- | :--- | :--- | :--- | :--- |
| `cred-super-admin` | Platform Super Admin | `admin@sriharivansh.com` | `super-admin` | Global Governance Control Plane |
| `cred-owner-gungun` | Verified Owner | `officialgungungupta13@gmail.com` | `owner` | Sri Harivansh Kitchens (Full Control) |
| `cred-owner-sattvic` | Heritage Restaurateur | `owner.sriharivansh@gmail.com` | `owner` | Regional Vegetarian Fine Dining |
| `cred-manager` | Operations Floor Captain | `manager.sriharivansh@gmail.com` | `manager` | Floor Routing & Staff Scheduling |
| `cred-kitchen` | Head Line Chef | `chef.hotkitchen@sriharivansh.com` | `kitchen` | `/kitchen-kds` (Ticket Bumping & 86) |
| `cred-dispatch` | Runner Captain | `dispatch@sriharivansh.com` | `dispatch` | `/dispatch` (Table Runner Delivery) |
| `cred-cashier` | Cash Counter Lead | `cashier@sriharivansh.com` | `cashier` | `/cashier` (GST Thermal Settlement) |
| `cred-diner-t4` | Guest Diner (Table 04) | `diner.guest.t4@foodiebite.local` | `guest` | `/menu?table=4` (Guest Session) |
| `cred-tenant-pending`| Pending Verification | `onboarding.cafe@newventure.in` | `owner` (Pending) | Super Admin Verification Queue |
| `cred-tenant-suspended`| Suspended Account | `flagged.bistro@compliance.org` | `owner` (Locked) | Security Suspension Testing |

---

## Conclusion & Invariant Rules
1. **Multi-Tenant Isolation**: No restaurant can view, modify, or receive orders belonging to another tenant ID.
2. **Offline Resilience**: Network drops never halt table menu browsing; catalogs stay cached in device storage.
3. **No Commission Burden**: The platform remains an uncompromised software platform charging 0% transaction cuts.
