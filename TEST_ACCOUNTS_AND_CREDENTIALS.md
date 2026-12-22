# Platform Test Credentials & Multi-Tenant Role Directory (v1)

> **Universal Test Accounts Directory**  
> This reference document details the **10 Pre-Configured Test Personas** designed to test the full operational lifecycle of the Multi-Tenant QR Digital Menu Platform SaaS without requiring external identity providers.

---

## Quick Reference Table

| # | Role / Persona | Member ID | Login Email | Password | PIN | Target Panel URL | Key Scope & Capabilities |
|---|---|---|---|---|---|---|---|
| **1** | **Super Admin Platform Master** | `ADM-001` | `admin@sriharivansh.com` | `Admin@2026Master` | `9999` | `/super-admin` | Multi-tenant governance, suspension/activation, global allotments, Theme & Wallpaper Studio, audit telemetry. |
| **2** | **Restaurant Owner & Director** | `OWN-101` | `owner.sriharivansh@gmail.com` | `Owner@2026` | `1234` | `/owner` | Complete operational control, hierarchical category & item builder, 86 availability toggles, QR standee generator. |
| **3** | **Operations & Floor Manager** | `MGR-701` | `ramesh.manager@gmail.com` | `Manager@2026` | `4321` | `/manager` | Floor monitoring, table assignments, real-time order tracking, 86 stockout controls, kitchen pacing coordination. |
| **4** | **Executive Head Chef (KDS)** | `KTC-402` | `govind.chef@gmail.com` | `Kitchen@2026` | `0000` | `/kitchen` | Kitchen Display System, real-time ticket queue, cooking countdown timers, course pacing, bump-to-ready. |
| **5** | **Floor Captain & Order Dispatch** | `CAP-301` | `suresh.captain@gmail.com` | `Captain@2026` | `2222` | `/dispatch` | Order fulfillment queue, table delivery runner assignments, takeaway packaging verification, pickup alerts. |
| **6** | **Front Desk Cashier (POS)** | `CSH-201` | `pooja.cashier@gmail.com` | `Cashier@2026` | `1111` | `/cashier` | Point-of-Sale billing, split billing calculations, cash & UPI settlements, tax breakdowns, table clearance. |
| **7** | **Floor Waiter / Attendant** | `SRV-505` | `waiter.arjun@gmail.com` | `Waiter@2026` | `5555` | `/menu?table=T-4` | Guest table assistance, waiter-assisted ordering, dietary suggestions, table call bell response. |
| **8** | **VIP Registered Diner** | `DNR-808` | `vip.diner@brajheritage.org` | `Diner@2026` | `7777` | `/portal` | 100+ Sattvic Loyalty Points, past order history, personalized dietary favorites, 1-tap reordering. |
| **9** | **Walk-in Guest Diner (QR)** | `GST-004` | `guest.table4@brajheritage.org` | `Guest@2026` | `1004` | `/menu?table=T-4&tenant=sri-harivansh` | Frictionless zero-login dining experience simulated via Table T-4 QR code deep link. |
| **10** | **Franchise Partner (Onboarding)** | `FRN-909` | `merchant.franchise@gmail.com` | `Merchant@2026` | `8888` | `/register` | Self-serve restaurant tenant onboarding 4-step wizard, floor layout designer, catalog auto-seeding. |

---

## Detailed Persona Specifications

### 1. Super Admin Platform Master
- **Name**: Sri Harivansh (Platform Master)
- **Role Identifier**: `super-admin`
- **Email**: `admin@sriharivansh.com`
- **Password**: `Admin@2026Master`
- **Fast Gate PIN**: `9999`
- **Target URL**: `/super-admin` (or via `/admin` top mode switch)
- **Privileges**:
  - Full visibility across all tenant restaurants in the platform.
  - Activate, suspend, or configure tenant operational quotas.
  - Super Admin Theme & Wallpaper Studio for uploading global assets.
  - Inspect platform-wide audit trail logs and API rate limiter telemetry.

### 2. Restaurant Owner & General Director
- **Name**: Sri Harivansh (Restaurant Owner)
- **Role Identifier**: `owner`
- **Email**: `owner.sriharivansh@gmail.com`
- **Password**: `Owner@2026`
- **Fast Gate PIN**: `1234`
- **Target URL**: `/owner` (or `/admin`)
- **Privileges**:
  - Hierarchical Menu Management (Category → Subcategory → Item).
  - Real-time 86 availability toggles (dishes turn off across all diner phones in <200ms).
  - Vector QR Code Generator for standalone table acrylic standees.
  - Restaurant profile, dietary model, opening hours, and staff roster.

### 3. Operations & Floor Manager
- **Name**: Ramesh Sharma (Operations Manager)
- **Role Identifier**: `manager`
- **Email**: `ramesh.manager@gmail.com`
- **Password**: `Manager@2026`
- **Fast Gate PIN**: `4321`
- **Target URL**: `/manager`
- **Privileges**:
  - Live dining floor table grid with real-time occupancy indicators.
  - Inventory threshold warnings & quick-86 dish toggles.
  - Table service bell response and waiter dispatch coordination.
  - Shift summary and operational throughput analytics.

### 4. Executive Head Chef (Kitchen KDS)
- **Name**: Chef Govind Maharaj (Head Chef)
- **Role Identifier**: `kitchen`
- **Email**: `govind.chef@gmail.com`
- **Password**: `Kitchen@2026`
- **Fast Gate PIN**: `0000`
- **Target URL**: `/kitchen`
- **Privileges**:
  - High-contrast touch-friendly Kitchen Display System (KDS).
  - Visual ticket timers (green `<10m`, amber `10-20m`, pulsing red `>20m`).
  - Course-by-course firing and 1-tap bump to "Ready for Dispatch".
  - Strict dietary flags (Pure Jain, Sattvic, Gluten-Free alerts).

### 5. Floor Captain & Order Dispatch
- **Name**: Suresh Verma (Floor Captain)
- **Role Identifier**: `dispatch`
- **Email**: `suresh.captain@gmail.com`
- **Password**: `Captain@2026`
- **Fast Gate PIN**: `2222`
- **Target URL**: `/dispatch`
- **Privileges**:
  - Kitchen-to-Table fulfillment coordination.
  - Assign food runners to active dining tables.
  - Takeaway & Office Meal Box packaging verification.
  - Table service bell notification management.

### 6. Front Desk Cashier (POS & Billing)
- **Name**: Pooja Patel (Front Cashier)
- **Role Identifier**: `cashier`
- **Email**: `pooja.cashier@gmail.com`
- **Password**: `Cashier@2026`
- **Fast Gate PIN**: `1111`
- **Target URL**: `/cashier`
- **Privileges**:
  - Table bill aggregation and itemized checkout.
  - Split billing calculation with automated CGST/SGST tax breakdown.
  - Printable Receipt Generator with restaurant branding and table details.
  - Table turnover release and clearance.

### 7. Floor Waiter / Service Attendant
- **Name**: Arjun Kumar (Service Attendant)
- **Role Identifier**: `waiter`
- **Email**: `waiter.arjun@gmail.com`
- **Password**: `Waiter@2026`
- **Fast Gate PIN**: `5555`
- **Target URL**: `/menu?table=T-4`
- **Privileges**:
  - Assisted digital ordering for seated diners.
  - Instant response to guest water, cutlery, and bill call bells.
  - Dietary recommendation and chef special guidance.

### 8. VIP Registered Diner (Loyalty Member)
- **Name**: Radha Raman Das (VIP Member)
- **Role Identifier**: `user`
- **Email**: `vip.diner@brajheritage.org`
- **Password**: `Diner@2026`
- **Fast Gate PIN**: `7777`
- **Target URL**: `/portal`
- **Privileges**:
  - 100+ Sattvic Loyalty Points balance display and redemption.
  - One-tap reordering of favorite sattvic preparations.
  - Past digital receipt records and spice level preferences.

### 9. Walk-In Table Guest (Zero-Login QR)
- **Name**: Guest Diner (Table T-4)
- **Role Identifier**: `guest`
- **Email**: `guest.table4@brajheritage.org`
- **Password**: `Guest@2026`
- **Fast Gate PIN**: `1004`
- **Target URL**: `/menu?table=T-4&tenant=sri-harivansh`
- **Privileges**:
  - Instant zero-permission access via QR scan.
  - Filter by Ahimsa Pure Veg, Jain (No onion/garlic), and Vegan tags.
  - Add to cart with subtle haptic vibration feedback.
  - One-tap Waiter Assistance call bell.

### 10. Franchise Partner (New Merchant Onboarding)
- **Name**: Vikram Singhania (Franchisee Partner)
- **Role Identifier**: `onboarding`
- **Email**: `merchant.franchise@gmail.com`
- **Password**: `Merchant@2026`
- **Fast Gate PIN**: `8888`
- **Target URL**: `/register`
- **Privileges**:
  - 4-step self-service restaurant tenant onboarding wizard.
  - Configure restaurant slug, brand colors, and dining floor layout.
  - Automatic demo menu catalog auto-seeding upon completion.

---

## In-App Testing Suite Access

For convenience during development and demonstration, the interactive **Test Credentials Suite** can be opened at any time:
- **Direct Route**: Navigate to `/credentials` in the address bar.
- **Admin Workspace**: Click the **"Test Credentials Suite"** button in the header of the Super Admin or Restaurant Admin panels.
- **Staff Gate**: When prompted for a PIN at `/admin`, an instant shortcut link allows opening the Test Credentials Suite to sign in with one click.
