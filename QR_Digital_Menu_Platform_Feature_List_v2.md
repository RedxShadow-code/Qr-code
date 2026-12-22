# QR Digital Menu Platform — SaaS v2 Master Specification

This specification documents the **Version 2 (v2)** commercial SaaS capabilities layered on top of the **Version 1 (v1)** digital QR menu core. All v1 default behavior (`view_only` mode with v2 gates locked) remains preserved unless activated per tenant.

---

## 1. Core SaaS v2 Entitlements & Feature Keys

Defined in `src/types/entitlements.ts` and `src/utils/v2Activation.ts`:

| Feature Key | Capability | Default in v1 (`view_only`) | Activated in v2 |
| --- | --- | --- | --- |
| `onlinePayments` | Razorpay, Stripe & Direct UPI payment capture | Locked | Enabled |
| `tableReservations` | Public `/reserve` bookings, waitlist & floor table assignment | Locked | Enabled |
| `loyaltyRewards` | Guest points earn/redeem engine & Loyalty CRM ledger | Locked | Enabled |
| `automatedEdgeSsl` | Cloudflare Edge TLS 1.3 certificate provisioning & renewal tracking | Subdomain wildcard | Enabled for custom domains |

---

## 2. Shipped SaaS v2 Modules

### A. Online Payment Capture (`UpiPaymentModal`, `CartDrawer`, `POST /api/v2/payments/capture`)
- Supports **UPI QR/Collect**, **Razorpay** (India), and **Stripe** (International multi-currency INR, USD, EUR, GBP).
- Server-verified capture endpoint validates tenant status, currency, and positive finite amount before logging `payment_captures` and audit entries.

### B. Table Reservations & Waitlist Engine (`Reserve.tsx`, `ReservationsTab.tsx`, `/api/reservations`)
- Guests book tables publicly on `/reserve` with automatic slot capacity detection. Peak slots promote requests to `waitlisted` when capacity is exceeded.
- Restaurant owners and managers can confirm waitlisted parties, assign exact floor tables (`assignedTable`), seat guests, and mark bookings completed.

### C. Guest Loyalty & Rewards CRM (`loyaltyEngine.ts`, `LoyaltyRewardsTab.tsx`, `/api/v2/loyalty/:tenantId`)
- Configurable earn rate per 100 spent, points-per-currency redemption rate, and minimum redemption threshold.
- Automatic tier progression (`Bronze` → `Silver` → `Gold` → `Royal`) synced across `tenants/{tenantId}/loyalty_members`.
- Integrated into `CartDrawer` checkout so returning guests can redeem points against their order subtotal.

### D. Automated Edge SSL (`CustomDomainManagerCard.tsx`, `/api/domains/verify`)
- Verifying a custom domain records `edgeSslStatus: 'active_ssl'`, `edgeSslProvider: 'Cloudflare Edge TLS 1.3'`, and 1-year `edgeSslExpiresAt` auto-renewal tracking.

### E. Partner Support Escalation Queue (`RestaurantSettingsTab.tsx`, `SuperAdminTab.tsx`, `/api/support-tickets`)
- Restaurant owners submit categorized, prioritized support tickets directly from **Settings & Roadmap**.
- Super Admins manage the real-time **Partner Support Queue** with status filters, resolution notes, and audit logging.

### F. One-Click v1 → v2 Activation (`activateTenantV2Suite`)
- Available in both the **Restaurant Owner Settings** roadmap panel and **Super Admin Tenant Directory** rows to seamlessly enable `live_kds`, checkout, online payments, reservations, loyalty, and Edge SSL.
