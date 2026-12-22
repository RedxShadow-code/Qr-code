# Security Specification: Multi-Tenant QR Digital Menu Platform

## 1. Data Invariants
1. **Public Read-Only Menu Access**: Unauthenticated customers who scan a restaurant QR code must be able to view categories and dishes of active tenants without login.
2. **Tenant Isolation**: Only authenticated restaurant owners or verified super-admins can create, update, or delete categories and dishes belonging to a specific tenant.
3. **Super-Admin Sovereignty**: Users whose UID exists in `/admins/{userId}` can view, moderate, activate, or suspend any restaurant tenant and inspect platform telemetry.
4. **Order Submissions**: Seated guests or customers can submit orders to `/tenants/{tenantId}/orders/{orderId}`, but only authenticated restaurant staff/owners or admins can update order status.
5. **No Cross-Tenant Pollution**: Category and dish items must strictly reference their parent `tenantId`.

## 2. The Dirty Dozen Payloads (Security Attack Vectors)
1. Unauthenticated client attempts to delete a dish item (`/tenants/{tenantId}/dishes/{dishId}`) -> REJECTED (Permission Denied).
2. Authenticated user A attempts to update the brand settings of Tenant B (`/tenants/{tenantB}`) -> REJECTED.
3. Attacker injects 50KB junk string as `tenantId` -> REJECTED by `isValidId()` guard.
4. Malicious client attempts to create an admin document `/admins/{maliciousUid}` -> REJECTED (Admin registry is restricted to pre-existing super-admins).
5. Unauthenticated user attempts to update dish prices or toggle 86 availability -> REJECTED.
6. User attempts to modify `role` in user profile to elevate to `super-admin` -> REJECTED.
7. Client writes order with negative price or empty item list -> REJECTED by validation helper.
8. Attacker attempts to list all private tenant financial billing data without permission -> REJECTED.
9. Malicious client sends invalid non-alphanumeric collection ID -> REJECTED.
10. Attacker attempts to overwrite tenant `ownerUid` to hijack restaurant ownership -> REJECTED.
11. Client attempts to insert arbitrary shadow fields into category documents -> REJECTED by key checks.
12. Suspended tenant owner attempts to publish new menu items -> REJECTED (Tenant must be active).

## 3. Global Helpers
- `isValidId(id)`: Enforces alphanumeric IDs under 128 characters.
- `isSignedIn()`: Checks non-null `request.auth`.
- `isAdmin()`: Verifies existence in `/admins/$(request.auth.uid)`.
- `isTenantOwner(tenantId)`: Verifies caller UID equals `resource.data.ownerUid` or `request.auth.uid`.
