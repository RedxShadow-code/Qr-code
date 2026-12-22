# System Flowcharts & User Journeys

This document contains visual diagrams (Mermaid.js and embedded SVG) modeling the **Authentication Flow**, **Role-Based Access & Redirection**, and the **Diner QR Scan-to-Order Journey** in the Multi-Tenant QR Digital Menu SaaS Platform.

---

## 1. End-to-End User Journey: QR Scan to Order Fulfillment

```mermaid
sequenceDiagram
    autonumber
    actor Diner as 📱 Diner (Guest)
    participant QR as 🪧 Table QR Standee
    participant Welcome as 🌐 /welcome?tenant=slug&table=4
    participant Menu as 🍽️ /menu
    participant Cart as 🛒 CartDrawer
    participant FS as ☁️ Firestore (/orders)
    participant KDS as 👨‍🍳 /kitchen-kds
    participant Dispatch as 🏃 /dispatch
    participant POS as 💳 /cashier

    Diner->>QR: Scans Camera QR Code
    QR->>Welcome: Opens /welcome?tenant=slug&table=4
    Note over Welcome: MenuContext resolves tenant slug<br/>CartContext stores table number (4)
    Welcome->>Menu: Clicks "Explore Menu"
    Note over Menu: Loads active catalog<br/>Checks 86 availability<br/>Applies Jain/Veg/Spicy filters
    Diner->>Menu: Adds dishes with custom spice & notes
    Menu->>Cart: Opens Cart Tray
    Diner->>Cart: Clicks "Send Order to Kitchen" (100% Guest Checkout)
    Cart->>FS: Writes live order doc { status: 'received', table: '4', items: [...] }
    FS-->>KDS: Real-time listener triggers audio bell 🔔
    FS-->>Cart: Returns trackId (#SHK-XXXXXX)
    Cart->>Diner: Navigates to /orders (Real-time prep tracker)
    
    rect rgb(20, 30, 20)
        Note over KDS,POS: Restaurant Kitchen & Floor Execution
        KDS->>FS: Cook taps "Start Preparing" (status ➔ 'preparing')
        KDS->>FS: Cook bumps order when plated (status ➔ 'ready')
        FS-->>Dispatch: Ticket flashes green on Captain Board
        Dispatch->>FS: Runner delivers to Table 4 (status ➔ 'served')
        Diner->>POS: Requests Bill settlement
        POS->>FS: Cashier collects payment & prints receipt (status ➔ 'settled')
    end
```

---

## 2. Authentication Flow & Role-Based Redirection

```mermaid
flowchart TD
    Start([User Initiates Authentication]) --> Modal[AuthModal.tsx]
    
    Modal --> AuthChoice{Select Sign-In Method}
    
    AuthChoice -->|Method 1| Google[Google OAuth Popup<br/>signInWithGooglePopup]
    AuthChoice -->|Method 2| EmailPass[Email & Password<br/>signInWithEmailAndPassword]
    AuthChoice -->|Method 3| OTP[6-Digit SMS / Email OTP<br/>handleSendOtp & handleVerifyOtp]
    AuthChoice -->|Method 4| PIN[4-Digit Fast Staff PIN<br/>Owner: 1234 | Kitchen: 0000]

    Google --> Resolve[AuthContext.tsx<br/>Resolve User Role & Token]
    EmailPass --> Resolve
    OTP --> Resolve
    PIN --> Resolve

    Resolve --> CheckSuper{Is Super Admin?<br/>admin@sriharivansh.com OR Firestore /admins}
    
    CheckSuper -->|YES| SuperRole[Role: 'super-admin']
    CheckSuper -->|NO| CheckStaff{Identify Role Assignment}

    CheckStaff -->|Restaurant Owner| OwnerRole[Role: 'owner']
    CheckStaff -->|Kitchen Staff| KitchenRole[Role: 'kitchen']
    CheckStaff -->|Floor Manager| ManagerRole[Role: 'manager']
    CheckStaff -->|Captain / Runner| DispatchRole[Role: 'dispatch']
    CheckStaff -->|POS Cashier| CashierRole[Role: 'cashier']
    CheckStaff -->|Diner / Customer| GuestRole[Role: 'guest' / 'user']

    SuperRole --> RouteSuper[/super-admin<br/>Platform Multi-Tenant Governance/]
    OwnerRole --> RouteOwner[/admin or /dashboard/owner<br/>Menu Builder, QR Studio, Analytics/]
    KitchenRole --> RouteKitchen[/kitchen-kds<br/>Kitchen Display Terminal/]
    ManagerRole --> RouteManager[/manager<br/>Floor Operations & 86 Item Toggles/]
    DispatchRole --> RouteDispatch[/dispatch<br/>Order Runner & Delivery Board/]
    CashierRole --> RouteCashier[/cashier<br/>POS Settlement & GST Receipt Print/]
    GuestRole --> RouteGuest[/menu or /welcome<br/>Interactive Food Menu/]

    subgraph Security Layer [RoleRouteGuard.tsx & SecurityContext]
        RouteSuper -.-> GuardCheck{Validate Clearance}
        RouteOwner -.-> GuardCheck
        RouteKitchen -.-> GuardCheck
        RouteManager -.-> GuardCheck
        RouteDispatch -.-> GuardCheck
        RouteCashier -.-> GuardCheck
        GuardCheck -->|Unauthorized| Denied[/access-denied?reason=role_unauthorized<br/>403 Violation remediation/]
        GuardCheck -->|Authorized| AuthorizedView[Render Protected Workspace Component]
    end
```

---

## 3. High-Resolution SVG Architectural Flowchart

Below is a self-contained, responsive SVG flowchart illustrating both the Authentication Gate and the Diner QR Journey:

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 640" width="100%" height="auto" style="background:#0f172a; border-radius:16px; font-family:'DM Sans',-apple-system,sans-serif;">
  <defs>
    <linearGradient id="gold" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>
    <linearGradient id="emerald" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#059669" />
    </linearGradient>
    <linearGradient id="blue" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#3b82f6" />
      <stop offset="100%" stop-color="#2563eb" />
    </linearGradient>
    <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
      <path d="M 0 0 L 6 3 L 0 6 z" fill="#94a3b8" />
    </marker>
  </defs>

  <!-- Title -->
  <text x="40" y="46" fill="#f8fafc" font-size="20" font-weight="700">QR DIGITAL MENU SAAS • DUAL FLOW ARCHITECTURE</text>
  <text x="40" y="70" fill="#94a3b8" font-size="13">Left: Diner QR Scan-to-Order Flow • Right: Staff Authentication &amp; Role Redirection</text>

  <!-- LEFT: DINER JOURNEY -->
  <g transform="translate(40, 100)">
    <rect width="530" height="500" rx="12" fill="#1e293b" stroke="#334155" stroke-width="1.5" />
    <rect width="530" height="38" rx="12" fill="#0f172a" />
    <text x="20" y="24" fill="#10b981" font-size="13" font-weight="700">📱 DINER JOURNEY (TABLE QR TO FULFILLMENT)</text>

    <!-- Step 1 -->
    <rect x="24" y="55" width="482" height="52" rx="8" fill="#0f172a" stroke="#10b981" stroke-width="1" />
    <text x="40" y="80" fill="#f8fafc" font-size="12" font-weight="700">1. Scan Table QR Standee: /welcome?tenant=slug&amp;table=4</text>
    <text x="40" y="96" fill="#94a3b8" font-size="11">MenuContext parses tenant slug • CartContext locks Table 4</text>

    <!-- Arrow -->
    <line x1="265" y1="107" x2="265" y2="125" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- Step 2 -->
    <rect x="24" y="125" width="482" height="52" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1" />
    <text x="40" y="150" fill="#f8fafc" font-size="12" font-weight="700">2. Interactive Digital Menu: /menu</text>
    <text x="40" y="166" fill="#94a3b8" font-size="11">Jain / Veg / Spicy Filters • Real-Time 86 Check (sold-out greyed out)</text>

    <!-- Arrow -->
    <line x1="265" y1="177" x2="265" y2="195" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- Step 3 -->
    <rect x="24" y="195" width="482" height="52" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1" />
    <text x="40" y="220" fill="#f8fafc" font-size="12" font-weight="700">3. Cart Tray (CartDrawer.tsx) • Guest Checkout</text>
    <text x="40" y="236" fill="#94a3b8" font-size="11">Special instructions, spice level, subtotal + GST 5% calculation</text>

    <!-- Arrow -->
    <line x1="265" y1="247" x2="265" y2="265" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- Step 4 -->
    <rect x="24" y="265" width="482" height="60" rx="8" fill="#052e16" stroke="#10b981" stroke-width="1.5" />
    <text x="40" y="290" fill="#34d399" font-size="12" font-weight="700">4. Live Order Dispatched to Firestore /orders</text>
    <text x="40" y="306" fill="#cbd5e1" font-size="11">Generates Track ID • Audio alert bell triggers on Kitchen KDS terminal</text>

    <!-- Arrow -->
    <line x1="265" y1="325" x2="265" y2="345" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- Step 5 Lifecycle -->
    <rect x="24" y="345" width="482" height="130" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1" />
    <text x="40" y="370" fill="#f59e0b" font-size="12" font-weight="700">5. Order Status Lifecycle Pipeline:</text>
    <text x="40" y="394" fill="#cbd5e1" font-size="11">• received ➔ Ticket arrives on Kitchen Display System (/kitchen-kds)</text>
    <text x="40" y="414" fill="#cbd5e1" font-size="11">• preparing ➔ Cook taps Start Prep; prep timer increments</text>
    <text x="40" y="434" fill="#cbd5e1" font-size="11">• ready ➔ Bumped on KDS; Runner picks up on /dispatch board</text>
    <text x="40" y="454" fill="#cbd5e1" font-size="11">• served ➔ Food placed at Table 4; Cashier settles bill on /cashier</text>
  </g>

  <!-- RIGHT: AUTH & ROLE REDIRECTION -->
  <g transform="translate(630, 100)">
    <rect width="530" height="500" rx="12" fill="#1e293b" stroke="#334155" stroke-width="1.5" />
    <rect width="530" height="38" rx="12" fill="#0f172a" />
    <text x="20" y="24" fill="#3b82f6" font-size="13" font-weight="700">🔐 AUTHENTICATION &amp; ROLE-BASED ROUTING</text>

    <!-- Sign-In Methods -->
    <rect x="24" y="55" width="482" height="66" rx="8" fill="#0f172a" stroke="#3b82f6" stroke-width="1" />
    <text x="40" y="78" fill="#60a5fa" font-size="12" font-weight="700">1. Authentication Methods (AuthModal.tsx):</text>
    <text x="40" y="96" fill="#cbd5e1" font-size="11">• Google OAuth (1-click verified) • Email &amp; Password (Firebase Auth)</text>
    <text x="40" y="112" fill="#cbd5e1" font-size="11">• 6-Digit SMS / Email OTP • 4-Digit Fast Staff PIN (1234/0000)</text>

    <!-- Arrow -->
    <line x1="265" y1="121" x2="265" y2="138" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- Role Resolution -->
    <rect x="24" y="138" width="482" height="54" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1" />
    <text x="40" y="162" fill="#f8fafc" font-size="12" font-weight="700">2. Role Resolution Engine (AuthContext.tsx)</text>
    <text x="40" y="178" fill="#94a3b8" font-size="11">Validates Super Admin email • Reads tenant assignment • Checks session</text>

    <!-- Arrow -->
    <line x1="265" y1="192" x2="265" y2="209" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- Redirection Matrix -->
    <rect x="24" y="209" width="482" height="180" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1" />
    <text x="40" y="233" fill="#f59e0b" font-size="12" font-weight="700">3. Role-Based Navigation Routing:</text>
    <text x="40" y="257" fill="#c084fc" font-size="11">👑 super-admin ➔ /super-admin (Tenant Moderation &amp; System Health)</text>
    <text x="40" y="277" fill="#fbbf24" font-size="11">🏪 owner ➔ /admin or /dashboard/owner (Menu Catalog, QR Studio, Staff)</text>
    <text x="40" y="297" fill="#34d399" font-size="11">👨‍🍳 kitchen ➔ /kitchen-kds (Full-screen ticket bumping &amp; timers)</text>
    <text x="40" y="317" fill="#60a5fa" font-size="11">🏃 dispatch ➔ /dispatch (Captain runner delivery board)</text>
    <text x="40" y="337" fill="#f43f5e" font-size="11">💵 cashier ➔ /cashier (Billing POS, split checks &amp; GST receipt)</text>
    <text x="40" y="357" fill="#94a3b8" font-size="11">🍽️ guest / user ➔ /menu (Public digital ordering experience)</text>

    <!-- Arrow -->
    <line x1="265" y1="389" x2="265" y2="405" stroke="#94a3b8" stroke-width="2" marker-end="url(#arrow)" />

    <!-- RoleRouteGuard -->
    <rect x="24" y="405" width="482" height="70" rx="8" fill="#1e1b4b" stroke="#6366f1" stroke-width="1.5" />
    <text x="40" y="430" fill="#a5b4fc" font-size="12" font-weight="700">4. Route Shield (RoleRouteGuard.tsx &amp; SecurityContext)</text>
    <text x="40" y="448" fill="#cbd5e1" font-size="11">• Strict authorization verification before rendering admin views</text>
    <text x="40" y="464" fill="#cbd5e1" font-size="11">• Unauthorized requests redirect to /access-denied (403 Remediation)</text>
  </g>
</svg>
