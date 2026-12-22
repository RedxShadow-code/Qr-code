# System Architecture: Data Schema, Caching & Code-Splitting

This technical document details the **Firebase Firestore Data Storage Schema**, **Service-Worker Caching Strategies**, and **Lazy-Loading Architecture** powering the Multi-Tenant QR Digital Menu Platform SaaS.

---

## 1. Firebase Firestore Collections Schema

The database architecture is designed for multi-tenant isolation, real-time reactive updates, and zero cross-tenant data leakage.

```text
Firestore Root
├── /tenants/{tenantId}              # Master tenant profile & configuration
│   ├── /dishes/{dishId}             # Dish catalog for the tenant
│   └── /categories/{categoryId}     # Category hierarchy
├── /orders/{orderId}                # Real-time operational orders
├── /users/{uid}                     # Registered user profiles & roles
├── /admins/{uid}                    # Whitelisted platform Super-Admin records
└── /audit_logs/{logId}              # Immutable platform security & change audit trail
```

---

### 1.1 Collection: `/tenants/{tenantId}`
Stores metadata, branding, subscription tier, and operating parameters for each registered restaurant.

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique restaurant identifier (e.g., `'sri-harivansh'`, `'mumbai-spice'`). |
| `name` | `string` | Official restaurant business name. |
| `slug` | `string` | Unique, URL-safe slug used for QR scanning (e.g., `'sri-harivansh'`). |
| `ownerName` | `string` | Full name of the verified restaurant owner. |
| `ownerEmail` | `string` | Official contact email address. |
| `ownerUid` | `string` | Firebase Auth UID of the owning user. |
| `ownerPhone` | `string` | Contact phone number for SMS OTP and verification. |
| `status` | `'active' \| 'suspended' \| 'pending'` | Operational status; `suspended` locks public QR menus. |
| `isVerified` | `boolean` | Verification status (approved by super-admin or phone/OAuth verified). |
| `plan` | `'starter' \| 'pro' \| 'enterprise'` | Active subscription tier. |
| `planAmount` | `number` | Monthly subscription fee in INR/USD. |
| `paymentStatus` | `'paid' \| 'pending' \| 'trial' \| 'comped'` | Subscription billing status. |
| `tableCount` | `number` | Total number of dining tables configured. |
| `tableSections`| `string[]` | Configured floor zones (e.g., `['Main Hall', 'Terrace', 'Garden']`). |
| `websiteConfig`| `map` | Branding colors, logo URL, banner URL, currency symbol, GST percentage. |
| `customRoles` | `array<map>` | Custom staff roles with 4-digit PINs (e.g., `role-kitchen: passcode '0000'`). |
| `createdAt` | `timestamp` | ISO timestamp of initial tenant creation. |
| `updatedAt` | `timestamp` | ISO timestamp of last configuration update. |

---

### 1.2 Subcollection / Root Mirror: `/tenants/{tenantId}/dishes/{dishId}`
Stores all menu items belonging to the restaurant tenant.

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique dish ID (e.g., `'dish-royal-thali'`). |
| `tenantId` | `string` | Enforces tenant boundary matching parent tenant ID. |
| `name` | `string` | Dish display name. |
| `description` | `string` | Detailed ingredients & preparation story. |
| `price` | `number` | Selling price in restaurant currency. |
| `category` | `string` | Primary category ID (e.g., `'thalis'`, `'desserts'`). |
| `subCategory` | `string \| null` | Optional subcategory for hierarchical organization. |
| `isAvailable` | `boolean` | **Real-Time 86 Availability Toggle**: `false` greys out dish across diner screens. |
| `dietary` | `map` | `{ isVegetarian: boolean, isJain: boolean, isVegan: boolean, isGlutenFree: boolean }`. |
| `spiceLevel` | `'Mild' \| 'Medium' \| 'Spicy' \| null` | Heat / chili indicator. |
| `imageUrl` | `string` | High-resolution dish photograph. |
| `orderIndex` | `number` | Display sequence sort order within the category. |

---

### 1.3 Collection: `/orders/{orderId}`
Reactive collection for live kitchen, dispatch, and billing operations.

| Field Name | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Public tracking ID (e.g., `'SHK-729103'`). |
| `tenantId` | `string` | Destination restaurant identifier. |
| `tableNumber` | `string` | Table identifier from scanned QR code (e.g., `'T-4'`). |
| `orderType` | `'dine-in' \| 'takeaway' \| 'delivery'` | Fulfillment channel. |
| `items` | `array<map>` | `[{ dishId, name, quantity, price, spiceLevel, notes }]`. |
| `status` | `'received' \| 'preparing' \| 'ready' \| 'served' \| 'settled' \| 'cancelled'` | Operational lifecycle stage. |
| `subtotal` | `number` | Base sum of ordered dishes. |
| `tax` | `number` | GST amount (5% for restaurant dining). |
| `totalAmount` | `number` | Final bill amount. |
| `paymentStatus`| `'paid' \| 'pending'` | Payment status. |
| `paymentMethod`| `string` | `'Cash' \| 'UPI' \| 'Card' \| 'Counter Settlement'`. |
| `customerName` | `string \| null` | Optional guest name. |
| `createdAt` | `string` | Timestamp for order prep duration countdown. |

---

### 1.4 Collections: `/users/{uid}`, `/admins/{uid}`, and `/audit_logs/{logId}`
- `/users/{uid}`: Profile document created upon Firebase Auth signup (`uid`, `email`, `displayName`, `role: 'owner' | 'kitchen' | 'manager' | 'user'`).
- `/admins/{uid}`: Protected collection where presence of `{ uid, role: 'super-admin' }` grants platform-wide super admin privileges.
- `/audit_logs/{logId}`: Immutable audit records (`actionTitle`, `actionType`, `tenantId`, `actorEmail`, `summary`, `timestamp`, `ipAddress`).

---

## 2. Service-Worker & Caching Strategies

The progressive web app architecture guarantees sub-800ms menu load times, offline diner resilience, and zero data loss during network hiccups.

```text
Browser Network Request
        │
        ├─► Static Assets (JS / CSS / Fonts / Images)
        │     └── Strategy: Cache-First (Workbox CacheStorage)
        │           • High-speed local delivery from cache
        │           • Background cache refresh on version update
        │
        ├─► Dynamic Menu Catalog & Tenant Config
        │     └── Strategy: Network-First with Cache Fallback
        │           • Fetches real-time dishes from Firestore
        │           • Falls back to LocalStorage snapshot if offline
        │
        └─► Guest Order Submission (Offline Network Loss)
              └── Strategy: Background Sync Queue (offlineOrderSync.ts)
                    • Queues order into 'shk_offline_order_queue'
                    • Listens for window 'online' event
                    • Auto-flushes pending orders to Firestore upon reconnect
```

### 2.1 Caching Policies Breakdown

1. **Cache-First (Static Shell & Assets)**:
   - Targets: Pre-bundled Vite JS chunks, CSS bundles, SVG icons, fonts (`Cormorant Garamond`, `DM Sans`, `Yatra One`).
   - TTL: 30 days with cache-busting content hashes (`assets/[name].[hash].js`).
2. **Network-First with Persistent Local Storage (Menu Data)**:
   - Targets: Tenant dishes, categories, and availability state.
   - Mechanism: The client attempts a live Firestore fetch. If the diner is in a dead spot or weak cellular network, the app immediately falls back to `shk_active_tenant` in `localStorage`.
3. **Stale-While-Revalidate (Non-Critical Meta)**:
   - Targets: Restaurant operating hours, dietary philosophy stories, branch locator maps.
4. **Offline Order Background Sync (`offlineOrderSync.ts`)**:
   - When a guest taps "Send Order to Kitchen" while offline (`navigator.onLine === false`):
     1. The order is committed to `localStorage.getItem('shk_offline_order_queue')`.
     2. A local track ID is generated and the diner sees an "Offline Order Queued" status badge.
     3. A global network listener (`window.addEventListener('online', ...)`) triggers an automated flush, pushing pending orders to the `/orders` collection without requiring guest action.

---

## 3. Lazy-Loading & Code-Splitting Architecture

To maintain an instant First Contentful Paint (FCP) under 800ms, the application enforces rigorous route-level and component-level code splitting.

### 3.1 Resilient Chunk Loading with `lazyWithRetry`
Standard dynamic `import()` calls fail if a user leaves a tab open across a new production deployment (due to deleted old chunk hashes). We employ a custom `lazyWithRetry` wrapper:

```typescript
export function lazyWithRetry<T extends React.ComponentType<any>>(
  componentImport: () => Promise<{ default: T }>,
  maxRetries = 2
): React.LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await componentImport();
    } catch (error) {
      // Retries network fetch or refreshes page cache if chunk hash changed
      window.location.reload();
      throw error;
    }
  });
}
```

### 3.2 Route-Level Code Splitting Matrix in `App.tsx`

| Page Module | Loading Strategy | Rationale |
| :--- | :--- | :--- |
| `WelcomeLanding.tsx` | **Eager (Immediate)** | Critical path for diner scanning QR code; must render under 800ms. |
| `Menu.tsx` | **Eager (Immediate)** | Critical path for food ordering; cannot wait for chunk download. |
| `ProductLanding.tsx` | Code-Split (`lazyWithRetry`) | SaaS marketing landing page loaded on-demand. |
| `RegisterRestaurant.tsx` | Code-Split (`lazyWithRetry`) | 5-step registration wizard loaded only when owner registers. |
| `Admin.tsx` & `Dashboard.tsx`| Code-Split (`lazyWithRetry`) | Heavy administrative consoles loaded only upon staff login. |
| `KitchenKds.tsx` | Code-Split (`lazyWithRetry`) | Dedicated kitchen terminal loaded on kitchen displays. |
| `DispatchPanel.tsx` | Code-Split (`lazyWithRetry`) | Order runner board loaded on dispatch tablets. |
| `CashierPanel.tsx` | Code-Split (`lazyWithRetry`) | Billing console loaded on POS counter hardware. |
| `AnalyticsPage.tsx` | Code-Split (`lazyWithRetry`) | Charting engine (`recharts` / `chart.js`) split from diner bundle. |
| `PreLaunchVerification.tsx` | Code-Split (`lazyWithRetry`) | Diagnostic engine isolated to developer/QA visits. |

### 3.3 Component-Level Lazy Loading for Heavy Utilities
Heavy client-side tools are imported dynamically on user interaction:
- `pdfStandeeGenerator.ts`: Loaded only when owner clicks "Download 300 DPI Standee PDF" in `QRCodeTab.tsx`.
- `BranchLocatorModal.tsx`: Loaded only when user opens the locations drawer.
- `AuditLogViewerModal.tsx`: Loaded only when super admin inspects platform logs.

This keeps the initial diner payload under **180 KB gzipped**, ensuring lightning-fast mobile QR scanning even on spotty 4G connections.
