/**
 * Vector SVG Blueprints for Platform Pages
 * Divided into 5 distinct architectural folders:
 * 1. Super Admin Panel
 * 2. Client Admin Panel
 * 3. SaaS Platform Website
 * 4. Main Product (Diner-facing)
 * 5. Utility, Demo & Legal
 */

// -------------------------------------------------------------
// 1. SUPER ADMIN: Platform Audit Trail & Tamper-Evident Logs (900 x 600)
// -------------------------------------------------------------
export const getSuperAdminAuditSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600" style="background:#0F172A; font-family:'DM Sans', -apple-system, sans-serif;">
  <rect width="900" height="600" fill="#0F172A"/>
  
  <!-- Header Bar -->
  <rect width="900" height="64" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <circle cx="36" cy="32" r="14" fill="#3B82F6"/>
  <text x="36" y="36" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">FB</text>
  <text x="64" y="32" font-size="14" font-weight="800" fill="#FFFFFF">SUPER ADMIN CONSOLE</text>
  <text x="64" y="46" font-size="10" fill="#94A3B8">Tamper-Evident Audit Trail &amp; System Event Logs</text>
  <rect x="740" y="20" width="130" height="26" rx="13" fill="#10B981" fill-opacity="0.2"/>
  <text x="805" y="37" font-size="10" font-weight="800" fill="#34D399" text-anchor="middle">● ZERO-TRUST IMMUTABLE</text>

  <!-- Filter & Search Toolbar -->
  <g transform="translate(32, 84)">
    <rect width="836" height="48" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="24" y="28" font-size="12" fill="#94A3B8">🔍 Filter by tenant, actor, severity or timestamp...</text>
    <rect x="700" y="10" width="116" height="28" rx="8" fill="#3B82F6"/>
    <text x="758" y="28" font-size="11" font-weight="700" fill="#FFFFFF" text-anchor="middle">Export CSV / JSON</text>
  </g>

  <!-- Table Header -->
  <g transform="translate(32, 148)">
    <rect width="836" height="36" rx="8" fill="#1E293B"/>
    <text x="24" y="23" font-size="11" font-weight="700" fill="#94A3B8">TIMESTAMP</text>
    <text x="180" y="23" font-size="11" font-weight="700" fill="#94A3B8">TENANT</text>
    <text x="320" y="23" font-size="11" font-weight="700" fill="#94A3B8">ACTOR &amp; ROLE</text>
    <text x="490" y="23" font-size="11" font-weight="700" fill="#94A3B8">ACTION TYPE</text>
    <text x="680" y="23" font-size="11" font-weight="700" fill="#94A3B8">SEVERITY / STATUS</text>
  </g>

  <!-- Log Row 1 -->
  <g transform="translate(32, 194)">
    <rect width="836" height="56" rx="8" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="24" y="33" font-size="11" fill="#E2E8F0">2026-06-01 14:32:04</text>
    <text x="180" y="33" font-size="11" font-weight="700" fill="#F8FAFC">Sri Harivansh Kitchens</text>
    <text x="320" y="33" font-size="11" fill="#38BDF8">Super Admin (Root)</text>
    <text x="490" y="33" font-size="11" font-weight="600" fill="#E2E8F0">Tenant Verification Approved</text>
    <rect x="680" y="18" width="80" height="22" rx="11" fill="#10B981" fill-opacity="0.2"/>
    <text x="720" y="33" font-size="10" font-weight="700" fill="#34D399" text-anchor="middle">VERIFIED</text>
  </g>

  <!-- Log Row 2 -->
  <g transform="translate(32, 260)">
    <rect width="836" height="56" rx="8" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="24" y="33" font-size="11" fill="#E2E8F0">2026-06-01 14:15:22</text>
    <text x="180" y="33" font-size="11" font-weight="700" fill="#F8FAFC">Royal Biryani Darbar</text>
    <text x="320" y="33" font-size="11" fill="#CBD5E1">Kitchen Chef (KTC-104)</text>
    <text x="490" y="33" font-size="11" font-weight="600" fill="#E2E8F0">Dish Marked 86 (Sold Out)</text>
    <rect x="680" y="18" width="80" height="22" rx="11" fill="#F59E0B" fill-opacity="0.2"/>
    <text x="720" y="33" font-size="10" font-weight="700" fill="#FBBF24" text-anchor="middle">STOCK_86</text>
  </g>

  <!-- Log Row 3 -->
  <g transform="translate(32, 326)">
    <rect width="836" height="56" rx="8" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="24" y="33" font-size="11" fill="#E2E8F0">2026-06-01 13:58:11</text>
    <text x="180" y="33" font-size="11" font-weight="700" fill="#F8FAFC">Nirvana Organic Vegan</text>
    <text x="320" y="33" font-size="11" fill="#CBD5E1">Floor Captain (CAP-02)</text>
    <text x="490" y="33" font-size="11" font-weight="600" fill="#E2E8F0">Order #ORD-841 Settled (Cash)</text>
    <rect x="680" y="18" width="80" height="22" rx="11" fill="#3B82F6" fill-opacity="0.2"/>
    <text x="720" y="33" font-size="10" font-weight="700" fill="#60A5FA" text-anchor="middle">SETTLED</text>
  </g>

  <!-- Log Row 4 -->
  <g transform="translate(32, 392)">
    <rect width="836" height="56" rx="8" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="24" y="33" font-size="11" fill="#E2E8F0">2026-06-01 13:40:09</text>
    <text x="180" y="33" font-size="11" font-weight="700" fill="#F8FAFC">Bikanervala Express</text>
    <text x="320" y="33" font-size="11" fill="#F43F5E">Security Monitor</text>
    <text x="490" y="33" font-size="11" font-weight="600" fill="#E2E8F0">Rate Limit Exceeded (64 req/m)</text>
    <rect x="680" y="18" width="80" height="22" rx="11" fill="#EF4444" fill-opacity="0.2"/>
    <text x="720" y="33" font-size="10" font-weight="700" fill="#F87171" text-anchor="middle">THROTTLED</text>
  </g>

  <!-- Footer Pagination -->
  <g transform="translate(32, 530)">
    <text x="0" y="24" font-size="11" fill="#94A3B8">Showing 1-4 of 1,280 recorded audit events · Encrypted SHA-256 Chain</text>
    <rect x="740" y="6" width="96" height="28" rx="8" fill="#334155"/>
    <text x="788" y="24" font-size="11" font-weight="700" fill="#FFFFFF" text-anchor="middle">Next Page →</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 2. SUPER ADMIN: Test Credentials Engine (With/Without Gmail) (900 x 600)
// -------------------------------------------------------------
export const getSuperAdminCredsSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600" style="background:#0B132B; font-family:'DM Sans', -apple-system, sans-serif;">
  <rect width="900" height="600" fill="#0B132B"/>
  
  <!-- Header Bar -->
  <rect width="900" height="64" fill="#1C2541" stroke="#3A506B" stroke-width="1"/>
  <rect x="32" y="16" width="32" height="32" rx="8" fill="#48CAE4"/>
  <text x="48" y="37" font-size="14" font-weight="900" fill="#0B132B" text-anchor="middle">🔑</text>
  <text x="76" y="32" font-size="14" font-weight="800" fill="#FFFFFF">TEST CREDENTIALS &amp; ROLES ENGINE</text>
  <text x="76" y="46" font-size="10" fill="#8D99AE">Usable With or Without Gmail · 1-Click Activate &amp; Deactivate</text>
  <rect x="730" y="18" width="140" height="28" rx="8" fill="#06D6A0"/>
  <text x="800" y="36" font-size="11" font-weight="800" fill="#073B4C" text-anchor="middle">+ New Test Account</text>

  <!-- Credential Card 1: Super Admin -->
  <g transform="translate(32, 88)">
    <rect width="406" height="220" rx="16" fill="#1C2541" stroke="#64DFDF" stroke-width="1.5"/>
    <rect x="20" y="20" width="110" height="22" rx="11" fill="#7209B7" fill-opacity="0.3"/>
    <text x="75" y="35" font-size="10" font-weight="800" fill="#C77DFF" text-anchor="middle">PLATFORM ADMIN</text>
    <rect x="320" y="18" width="66" height="22" rx="6" fill="#06D6A0" fill-opacity="0.2"/>
    <text x="353" y="33" font-size="10" font-weight="800" fill="#06D6A0" text-anchor="middle">ACTIVE</text>
    <text x="20" y="70" font-size="16" font-weight="800" fill="#FFFFFF">Super Admin (Central Platform)</text>
    <text x="20" y="92" font-size="11" fill="#8D99AE">Member ID: ADM-001 · Full Root Permission</text>
    <rect x="20" y="112" width="366" height="48" rx="8" fill="#0B132B"/>
    <text x="32" y="132" font-size="11" fill="#8D99AE">Email: admin@sriharivansh.com</text>
    <text x="32" y="148" font-size="11" font-family="monospace" fill="#48CAE4">Auth: Verified Google OAuth Allowlist</text>
    <rect x="20" y="174" width="176" height="30" rx="8" fill="#48CAE4"/>
    <text x="108" y="193" font-size="11" font-weight="800" fill="#0B132B" text-anchor="middle">1-Click Sign In</text>
    <rect x="204" y="174" width="182" height="30" rx="8" fill="#EF476F" fill-opacity="0.2" stroke="#EF476F" stroke-width="1"/>
    <text x="295" y="193" font-size="11" font-weight="700" fill="#EF476F" text-anchor="middle">Deactivate Account</text>
  </g>

  <!-- Credential Card 2: Restaurant Owner -->
  <g transform="translate(462, 88)">
    <rect width="406" height="220" rx="16" fill="#1C2541" stroke="#3A506B" stroke-width="1"/>
    <rect x="20" y="20" width="120" height="22" rx="11" fill="#F77F00" fill-opacity="0.3"/>
    <text x="80" y="35" font-size="10" font-weight="800" fill="#FCBF49" text-anchor="middle">RESTAURANT OWNER</text>
    <rect x="320" y="18" width="66" height="22" rx="6" fill="#06D6A0" fill-opacity="0.2"/>
    <text x="353" y="33" font-size="10" font-weight="800" fill="#06D6A0" text-anchor="middle">ACTIVE</text>
    <text x="20" y="70" font-size="16" font-weight="800" fill="#FFFFFF">Owner: Sri Harivansh Kitchens</text>
    <text x="20" y="92" font-size="11" fill="#8D99AE">Member ID: OWN-101 · Full Menu &amp; Staff Control</text>
    <rect x="20" y="112" width="366" height="48" rx="8" fill="#0B132B"/>
    <text x="32" y="132" font-size="11" fill="#8D99AE">Email: owner@sriharivansh.com</text>
    <text x="32" y="148" font-size="11" font-family="monospace" fill="#FCBF49">Auth: Owner Account + Custom PIN</text>
    <rect x="20" y="174" width="176" height="30" rx="8" fill="#F77F00"/>
    <text x="108" y="193" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">1-Click Sign In</text>
    <rect x="204" y="174" width="182" height="30" rx="8" fill="#EF476F" fill-opacity="0.2" stroke="#EF476F" stroke-width="1"/>
    <text x="295" y="193" font-size="11" font-weight="700" fill="#EF476F" text-anchor="middle">Deactivate Account</text>
  </g>

  <!-- Credential Card 3: Kitchen Chef (Without Gmail) -->
  <g transform="translate(32, 332)">
    <rect width="406" height="220" rx="16" fill="#1C2541" stroke="#3A506B" stroke-width="1"/>
    <rect x="20" y="20" width="100" height="22" rx="11" fill="#06D6A0" fill-opacity="0.3"/>
    <text x="70" y="35" font-size="10" font-weight="800" fill="#06D6A0" text-anchor="middle">KITCHEN KDS</text>
    <rect x="300" y="18" width="86" height="22" rx="6" fill="#7209B7" fill-opacity="0.2"/>
    <text x="343" y="33" font-size="9" font-weight="800" fill="#C77DFF" text-anchor="middle">NO GMAIL REQ</text>
    <text x="20" y="70" font-size="16" font-weight="800" fill="#FFFFFF">Head Chef Rameshwar (KDS)</text>
    <text x="20" y="92" font-size="11" fill="#8D99AE">Member ID: KTC-104 · Direct KDS Bump Screen</text>
    <rect x="20" y="112" width="366" height="48" rx="8" fill="#0B132B"/>
    <text x="32" y="132" font-size="11" fill="#8D99AE">Login via Member ID: KTC-104</text>
    <text x="32" y="148" font-size="11" font-family="monospace" fill="#06D6A0">Pass: Chef@2026 | PIN: 5555</text>
    <rect x="20" y="174" width="176" height="30" rx="8" fill="#06D6A0"/>
    <text x="108" y="193" font-size="11" font-weight="800" fill="#0B132B" text-anchor="middle">1-Click Sign In</text>
    <rect x="204" y="174" width="182" height="30" rx="8" fill="#EF476F" fill-opacity="0.2" stroke="#EF476F" stroke-width="1"/>
    <text x="295" y="193" font-size="11" font-weight="700" fill="#EF476F" text-anchor="middle">Deactivate Account</text>
  </g>

  <!-- Credential Card 4: Floor Captain & Dispatch -->
  <g transform="translate(462, 332)">
    <rect width="406" height="220" rx="16" fill="#1C2541" stroke="#3A506B" stroke-width="1"/>
    <rect x="20" y="20" width="116" height="22" rx="11" fill="#118AB2" fill-opacity="0.3"/>
    <text x="78" y="35" font-size="10" font-weight="800" fill="#48CAE4" text-anchor="middle">FLOOR CAPTAIN</text>
    <rect x="320" y="18" width="66" height="22" rx="6" fill="#06D6A0" fill-opacity="0.2"/>
    <text x="353" y="33" font-size="10" font-weight="800" fill="#06D6A0" text-anchor="middle">ACTIVE</text>
    <text x="20" y="70" font-size="16" font-weight="800" fill="#FFFFFF">Floor Captain &amp; Dispatcher</text>
    <text x="20" y="92" font-size="11" fill="#8D99AE">Member ID: CAP-201 · Table Serving &amp; Bell Response</text>
    <rect x="20" y="112" width="366" height="48" rx="8" fill="#0B132B"/>
    <text x="32" y="132" font-size="11" fill="#8D99AE">Login via Member ID: CAP-201</text>
    <text x="32" y="148" font-size="11" font-family="monospace" fill="#48CAE4">Pass: Dispatch@2026 | PIN: 7777</text>
    <rect x="20" y="174" width="176" height="30" rx="8" fill="#118AB2"/>
    <text x="108" y="193" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">1-Click Sign In</text>
    <rect x="204" y="174" width="182" height="30" rx="8" fill="#EF476F" fill-opacity="0.2" stroke="#EF476F" stroke-width="1"/>
    <text x="295" y="193" font-size="11" font-weight="700" fill="#EF476F" text-anchor="middle">Deactivate Account</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 3. CLIENT ADMIN: Order Dispatch & Floor Captain Station (800 x 600)
// -------------------------------------------------------------
export const getDispatchStationSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#131B23; font-family:'DM Sans', sans-serif;">
  <rect width="800" height="600" fill="#131B23"/>
  
  <!-- Header Bar -->
  <rect width="800" height="60" fill="#1C2733" stroke="#2B3A4A" stroke-width="1"/>
  <text x="28" y="36" font-size="16" font-weight="800" fill="#FFFFFF">ORDER DISPATCH &amp; RUNNER HUB</text>
  <text x="420" y="36" font-size="12" fill="#8B9EB0">Sri Harivansh Kitchens · 4 Ready to Serve</text>
  <rect x="680" y="16" width="90" height="28" rx="8" fill="#22C55E"/>
  <text x="725" y="34" font-size="11" font-weight="800" fill="#0B132B" text-anchor="middle">● LIVE KDS</text>

  <!-- Ready Ticket 1 -->
  <g transform="translate(28, 84)">
    <rect width="232" height="470" rx="14" fill="#1C2733" stroke="#22C55E" stroke-width="2"/>
    <rect width="232" height="48" rx="14 14 0 0" fill="#22C55E"/>
    <text x="16" y="30" font-size="14" font-weight="900" fill="#0B132B">TABLE 04 · TICKET #108</text>
    <text x="16" y="74" font-size="11" fill="#8B9EB0">Dine-in · Wait Time: 12m</text>
    <rect x="16" y="90" width="200" height="1" fill="#2B3A4A"/>
    <text x="16" y="118" font-size="12" font-weight="700" fill="#FFFFFF">1x Rajasthani Baati Thali</text>
    <text x="16" y="136" font-size="10" fill="#8B9EB0">Extra Churma + Pure Ghee</text>
    <text x="16" y="166" font-size="12" font-weight="700" fill="#FFFFFF">2x Kesar Pista Lassi</text>
    <text x="16" y="184" font-size="10" fill="#8B9EB0">Cold Clay Kulhad</text>
    <rect x="16" y="210" width="200" height="50" rx="8" fill="#131B23"/>
    <text x="28" y="232" font-size="10" fill="#F59E0B">🔔 Customer Bell: Water Refill</text>
    <text x="28" y="248" font-size="9" fill="#8B9EB0">Flagged 2m ago</text>
    <rect x="16" y="400" width="200" height="44" rx="10" fill="#22C55E"/>
    <text x="116" y="427" font-size="12" font-weight="900" fill="#0B132B" text-anchor="middle">DISPATCH TO RUNNER</text>
  </g>

  <!-- Ready Ticket 2 -->
  <g transform="translate(284, 84)">
    <rect width="232" height="470" rx="14" fill="#1C2733" stroke="#3B82F6" stroke-width="1.5"/>
    <rect width="232" height="48" rx="14 14 0 0" fill="#3B82F6"/>
    <text x="16" y="30" font-size="14" font-weight="900" fill="#FFFFFF">TABLE 12 · TICKET #109</text>
    <text x="16" y="74" font-size="11" fill="#8B9EB0">Dine-in · Wait Time: 8m</text>
    <rect x="16" y="90" width="200" height="1" fill="#2B3A4A"/>
    <text x="16" y="118" font-size="12" font-weight="700" fill="#FFFFFF">2x Kathiyawadi Undhiyu</text>
    <text x="16" y="136" font-size="10" fill="#8B9EB0">With Bajra Rotla &amp; White Butter</text>
    <text x="16" y="166" font-size="12" font-weight="700" fill="#FFFFFF">1x Malpua with Rabdi</text>
    <text x="16" y="400" width="200" height="44" rx="10" fill="#3B82F6"/>
    <text x="116" y="427" font-size="12" font-weight="900" fill="#FFFFFF" text-anchor="middle">DISPATCH TO RUNNER</text>
  </g>

  <!-- Ready Ticket 3 (Takeaway Box) -->
  <g transform="translate(540, 84)">
    <rect width="232" height="470" rx="14" fill="#1C2733" stroke="#F59E0B" stroke-width="1.5"/>
    <rect width="232" height="48" rx="14 14 0 0" fill="#F59E0B"/>
    <text x="16" y="30" font-size="14" font-weight="900" fill="#0B132B">TAKEAWAY #BX-04</text>
    <text x="16" y="74" font-size="11" fill="#8B9EB0">Office Box · Packed in Hot Bag</text>
    <rect x="16" y="90" width="200" height="1" fill="#2B3A4A"/>
    <text x="16" y="118" font-size="12" font-weight="700" fill="#FFFFFF">4x Executive Sattvic Thali</text>
    <text x="16" y="136" font-size="10" fill="#8B9EB0">Customer: Ananya S. (+91 98765...)</text>
    <text x="16" y="400" width="200" height="44" rx="10" fill="#F59E0B"/>
    <text x="116" y="427" font-size="12" font-weight="900" fill="#0B132B" text-anchor="middle">HANDOVER TO GUEST</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 4. CLIENT ADMIN: Sales, Revenue & Table Turnover Analytics (800 x 600)
// -------------------------------------------------------------
export const getAnalyticsRevenueSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#0F172A; font-family:'DM Sans', sans-serif;">
  <rect width="800" height="600" fill="#0F172A"/>
  
  <!-- Header -->
  <rect width="800" height="60" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <text x="28" y="36" font-size="16" font-weight="800" fill="#FFFFFF">SALES &amp; REVENUE COMMAND</text>
  <text x="320" y="36" font-size="11" fill="#94A3B8">Live Daily Snapshot · Sri Harivansh Kitchens</text>
  <rect x="680" y="16" width="90" height="28" rx="8" fill="#3B82F6"/>
  <text x="725" y="34" font-size="11" font-weight="700" fill="#FFFFFF" text-anchor="middle">Today ▼</text>

  <!-- Metric 1: Today's Revenue -->
  <g transform="translate(28, 84)">
    <rect width="172" height="96" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="16" y="28" font-size="10" font-weight="700" fill="#94A3B8">NET SALES (TODAY)</text>
    <text x="16" y="60" font-size="22" font-weight="900" fill="#34D399">₹58,420</text>
    <text x="16" y="80" font-size="10" fill="#34D399">↑ +18.4% vs last week</text>
  </g>

  <!-- Metric 2: Total Orders -->
  <g transform="translate(216, 84)">
    <rect width="172" height="96" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="16" y="28" font-size="10" font-weight="700" fill="#94A3B8">ORDERS PROCESSED</text>
    <text x="16" y="60" font-size="22" font-weight="900" fill="#60A5FA">142</text>
    <text x="16" y="80" font-size="10" fill="#94A3B8">Avg ₹411 per ticket</text>
  </g>

  <!-- Metric 3: QR Scans -->
  <g transform="translate(404, 84)">
    <rect width="172" height="96" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="16" y="28" font-size="10" font-weight="700" fill="#94A3B8">QR TABLE SCANS</text>
    <text x="16" y="60" font-size="22" font-weight="900" fill="#FBBF24">384</text>
    <text x="16" y="80" font-size="10" fill="#FBBF24">37% scan-to-order rate</text>
  </g>

  <!-- Metric 4: Table Turnover -->
  <g transform="translate(592, 84)">
    <rect width="180" height="96" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="16" y="28" font-size="10" font-weight="700" fill="#94A3B8">AVG SEATING TIME</text>
    <text x="16" y="60" font-size="22" font-weight="900" fill="#C084FC">34 min</text>
    <text x="16" y="80" font-size="10" fill="#C084FC">4.8 turns per table</text>
  </g>

  <!-- Hourly Sales Bar Chart -->
  <g transform="translate(28, 204)">
    <rect width="470" height="360" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="20" y="32" font-size="13" font-weight="800" fill="#FFFFFF">Hourly Order Velocity &amp; Peak Rush</text>
    <text x="20" y="50" font-size="10" fill="#94A3B8">Peak lunch: 1:30 PM (38 orders) · Peak dinner: 8:45 PM (46 orders)</text>
    
    <!-- Bars -->
    <rect x="40" y="240" width="28" height="60" rx="4" fill="#3B82F6"/>
    <text x="54" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">12 PM</text>

    <rect x="90" y="160" width="28" height="140" rx="4" fill="#3B82F6"/>
    <text x="104" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">1 PM</text>

    <rect x="140" y="140" width="28" height="160" rx="4" fill="#10B981"/>
    <text x="154" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">2 PM</text>

    <rect x="190" y="250" width="28" height="50" rx="4" fill="#3B82F6"/>
    <text x="204" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">4 PM</text>

    <rect x="240" y="210" width="28" height="90" rx="4" fill="#3B82F6"/>
    <text x="254" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">6 PM</text>

    <rect x="290" y="120" width="28" height="180" rx="4" fill="#F59E0B"/>
    <text x="304" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">8 PM</text>

    <rect x="340" y="100" width="28" height="200" rx="4" fill="#10B981"/>
    <text x="354" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">9 PM</text>

    <rect x="390" y="220" width="28" height="80" rx="4" fill="#3B82F6"/>
    <text x="404" y="320" font-size="9" fill="#94A3B8" text-anchor="middle">10 PM</text>
  </g>

  <!-- Top 4 Signature Dishes Ranking -->
  <g transform="translate(516, 204)">
    <rect width="256" height="360" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="18" y="32" font-size="13" font-weight="800" fill="#FFFFFF">Top Grossing Dishes</text>
    <text x="18" y="50" font-size="10" fill="#94A3B8">Ranked by revenue volume</text>

    <g transform="translate(18, 74)">
      <text x="0" y="14" font-size="11" font-weight="700" fill="#FFFFFF">#1 Baati Thali</text>
      <text x="0" y="30" font-size="10" fill="#34D399">42 sold · ₹20,958</text>
      <rect x="0" y="38" width="220" height="6" rx="3" fill="#334155"/>
      <rect x="0" y="38" width="180" height="6" rx="3" fill="#10B981"/>
    </g>

    <g transform="translate(18, 140)">
      <text x="0" y="14" font-size="11" font-weight="700" fill="#FFFFFF">#2 Undhiyu &amp; Rotla</text>
      <text x="0" y="30" font-size="10" fill="#60A5FA">31 sold · ₹11,780</text>
      <rect x="0" y="38" width="220" height="6" rx="3" fill="#334155"/>
      <rect x="0" y="38" width="130" height="6" rx="3" fill="#3B82F6"/>
    </g>

    <g transform="translate(18, 206)">
      <text x="0" y="14" font-size="11" font-weight="700" fill="#FFFFFF">#3 Shahi Paneer (Sattvic)</text>
      <text x="0" y="30" font-size="10" fill="#FBBF24">19 sold · ₹6,650</text>
      <rect x="0" y="38" width="220" height="6" rx="3" fill="#334155"/>
      <rect x="0" y="38" width="90" height="6" rx="3" fill="#F59E0B"/>
    </g>

    <g transform="translate(18, 272)">
      <text x="0" y="14" font-size="11" font-weight="700" fill="#FFFFFF">#4 Basundi Malpua</text>
      <text x="0" y="30" font-size="10" fill="#C084FC">26 sold · ₹4,940</text>
      <rect x="0" y="38" width="220" height="6" rx="3" fill="#334155"/>
      <rect x="0" y="38" width="70" height="6" rx="3" fill="#A855F7"/>
    </g>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 5. SAAS PLATFORM: SaaS Platform Hero & Conversion Landing (900 x 600)
// -------------------------------------------------------------
export const getSaasLandingSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600" style="background:#090D16; font-family:'DM Sans', sans-serif;">
  <rect width="900" height="600" fill="#090D16"/>
  
  <!-- Navigation Header -->
  <rect width="900" height="64" fill="#0E1626" stroke="#1E293B" stroke-width="1"/>
  <circle cx="36" cy="32" r="14" fill="#F59E0B"/>
  <text x="36" y="36" font-size="12" font-weight="900" fill="#0B132B" text-anchor="middle">QR</text>
  <text x="64" y="32" font-size="14" font-weight="800" fill="#FFFFFF">FOODIE BITE SAAS</text>
  <text x="64" y="46" font-size="10" fill="#94A3B8">Multi-Tenant QR Digital Menu Platform</text>
  
  <text x="440" y="36" font-size="12" fill="#CBD5E1">Features</text>
  <text x="520" y="36" font-size="12" fill="#CBD5E1">Pricing</text>
  <text x="590" y="36" font-size="12" fill="#CBD5E1">Live Demo</text>
  <text x="680" y="36" font-size="12" fill="#CBD5E1">Sign In</text>
  <rect x="750" y="18" width="120" height="28" rx="8" fill="#F59E0B"/>
  <text x="810" y="36" font-size="11" font-weight="800" fill="#0B132B" text-anchor="middle">Start Free Trial</text>

  <!-- Hero Headline -->
  <g transform="translate(60, 110)">
    <rect width="180" height="26" rx="13" fill="#F59E0B" fill-opacity="0.15" stroke="#F59E0B" stroke-width="1"/>
    <text x="90" y="17" font-size="10" font-weight="800" fill="#FBBF24" text-anchor="middle">⚡ 0% COMMISSION · V1 LAUNCH</text>
    
    <text x="0" y="70" font-size="34" font-weight="900" fill="#FFFFFF" font-family="'Yatra One', serif">
      Launch Your Restaurant's
    </text>
    <text x="0" y="110" font-size="34" font-weight="900" fill="#FBBF24" font-family="'Yatra One', serif">
      QR Digital Menu in 2 Minutes.
    </text>

    <text x="0" y="150" font-size="13" fill="#94A3B8" max-width="440">
      Zero app downloads required for diners. Instant scan-to-browse, real-time 86 stock toggles,
    </text>
    <text x="0" y="168" font-size="13" fill="#94A3B8">
      kitchen KDS bump bar, and acrylic standee generation in one unified SaaS.
    </text>

    <!-- CTA Buttons -->
    <rect x="0" y="200" width="180" height="46" rx="12" fill="#F59E0B"/>
    <text x="90" y="228" font-size="13" font-weight="800" fill="#0B132B" text-anchor="middle">Register Restaurant →</text>

    <rect x="200" y="200" width="160" height="46" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="280" y="228" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle">Explore Live Demo</text>
  </g>

  <!-- Hero Mockup Display (Right) -->
  <g transform="translate(560, 110)">
    <!-- Standee Frame Mockup -->
    <rect width="280" height="420" rx="24" fill="#1E293B" stroke="#D4AF37" stroke-width="2"/>
    <rect x="20" y="20" width="240" height="120" rx="16" fill="#111827"/>
    <text x="140" y="55" font-size="11" font-weight="800" fill="#F3E5AB" text-anchor="middle">SRI HARIVANSH KITCHENS</text>
    <text x="140" y="78" font-size="16" font-weight="900" fill="#FFFFFF" text-anchor="middle">Scan For Menu</text>
    <text x="140" y="98" font-size="10" fill="#9CA3AF" text-anchor="middle">Table 04 · Pure Desi Ghee</text>
    
    <!-- QR Code Center -->
    <rect x="65" y="160" width="150" height="150" rx="16" fill="#FFFFFF"/>
    <rect x="85" y="180" width="30" height="30" fill="#0B132B"/>
    <rect x="165" y="180" width="30" height="30" fill="#0B132B"/>
    <rect x="85" y="260" width="30" height="30" fill="#0B132B"/>
    <rect x="130" y="220" width="20" height="20" fill="#D4AF37"/>

    <rect x="40" y="336" width="200" height="36" rx="10" fill="#D4AF37"/>
    <text x="140" y="358" font-size="11" font-weight="800" fill="#0B132B" text-anchor="middle">Browse 38 Dishes</text>
  </g>

  <!-- Feature Value Highlights (Bottom) -->
  <g transform="translate(60, 480)">
    <rect width="240" height="80" rx="12" fill="#0E1626" stroke="#1E293B" stroke-width="1"/>
    <text x="18" y="32" font-size="12" font-weight="800" fill="#FFFFFF">⚡ Sub-Second QR Scan</text>
    <text x="18" y="52" font-size="10" fill="#94A3B8">Browser-native, 0 install required</text>

    <rect x="260" y="0" width="240" height="80" rx="12" fill="#0E1626" stroke="#1E293B" stroke-width="1"/>
    <text x="278" y="32" font-size="12" font-weight="800" fill="#FFFFFF">🍳 Kitchen KDS Included</text>
    <text x="278" y="52" font-size="10" fill="#94A3B8">Bump station with rush timer</text>

    <rect x="520" y="0" width="320" height="80" rx="12" fill="#0E1626" stroke="#1E293B" stroke-width="1"/>
    <text x="538" y="32" font-size="12" font-weight="800" fill="#FFFFFF">🛡️ Multi-Tenant Isolation</text>
    <text x="538" y="52" font-size="10" fill="#94A3B8">Zero data cross-leakage &amp; Google Cloud Firestore persistence</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 6. MAIN PRODUCT: Dining Table Reservation & Booking (390 x 844)
// -------------------------------------------------------------
export const getReserveDiningSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844" style="background:#FAF7F2; font-family:'DM Sans', sans-serif;">
  <rect width="390" height="844" rx="36" fill="#FAF7F2" stroke="#D4AF37" stroke-width="2"/>
  
  <!-- Header Bar -->
  <rect width="390" height="50" fill="#1E2B1F" rx="36 36 0 0"/>
  <text x="32" y="32" font-size="12" font-weight="700" fill="#FFFFFF">9:41</text>
  
  <g transform="translate(0, 50)">
    <rect width="390" height="100" fill="#1E2B1F"/>
    <text x="24" y="36" font-size="10" font-weight="800" fill="#F3E5AB" letter-spacing="2">SRI HARIVANSH KITCHENS</text>
    <text x="24" y="64" font-size="22" font-weight="800" fill="#FFFFFF" font-family="'Yatra One', serif">Table Reservation</text>
    <text x="24" y="84" font-size="11" fill="#E2E8F0">Sattvic Dining · Sacred Atmosphere</text>
  </g>

  <!-- Guest Count Selector -->
  <g transform="translate(24, 170)">
    <text x="0" y="16" font-size="12" font-weight="800" fill="#1A1D20">Select Number of Guests</text>
    <rect x="0" y="30" width="60" height="44" rx="12" fill="#1E2B1F"/>
    <text x="30" y="58" font-size="14" font-weight="800" fill="#F3E5AB" text-anchor="middle">2</text>
    
    <rect x="70" y="30" width="60" height="44" rx="12" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="100" y="58" font-size="14" font-weight="700" fill="#1A1D20" text-anchor="middle">4</text>

    <rect x="140" y="30" width="60" height="44" rx="12" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="170" y="58" font-size="14" font-weight="700" fill="#1A1D20" text-anchor="middle">6</text>

    <rect x="210" y="30" width="60" height="44" rx="12" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="240" y="58" font-size="14" font-weight="700" fill="#1A1D20" text-anchor="middle">8+</text>
  </g>

  <!-- Meal Slot Tabs -->
  <g transform="translate(24, 270)">
    <text x="0" y="16" font-size="12" font-weight="800" fill="#1A1D20">Dining Service</text>
    <rect x="0" y="30" width="165" height="46" rx="12" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="82" y="58" font-size="12" font-weight="700" fill="#1A1D20" text-anchor="middle">Lunch (12 PM - 3 PM)</text>

    <rect x="177" y="30" width="165" height="46" rx="12" fill="#1E2B1F"/>
    <text x="260" y="58" font-size="12" font-weight="800" fill="#F3E5AB" text-anchor="middle">Dinner (7 PM - 11 PM)</text>
  </g>

  <!-- Time Slots Grid -->
  <g transform="translate(24, 370)">
    <text x="0" y="16" font-size="12" font-weight="800" fill="#1A1D20">Available Slots</text>
    <rect x="0" y="30" width="105" height="38" rx="10" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="52" y="54" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="middle">7:00 PM</text>

    <rect x="118" y="30" width="105" height="38" rx="10" fill="#1E2B1F"/>
    <text x="170" y="54" font-size="11" font-weight="800" fill="#F3E5AB" text-anchor="middle">7:45 PM (Selected)</text>

    <rect x="236" y="30" width="105" height="38" rx="10" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="288" y="54" font-size="11" font-weight="700" fill="#1A1D20" text-anchor="middle">8:30 PM</text>
  </g>

  <!-- Guest Details Input Card -->
  <g transform="translate(24, 470)">
    <rect width="342" height="180" rx="16" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    <text x="20" y="30" font-size="11" font-weight="700" fill="#1A1D20">Lead Guest Name</text>
    <rect x="20" y="40" width="302" height="38" rx="8" fill="#FAF7F2" stroke="#E2E8F0" stroke-width="1"/>
    <text x="32" y="64" font-size="11" fill="#4A5568">Acharya Rajesh Sharma</text>

    <text x="20" y="100" font-size="11" font-weight="700" fill="#1A1D20">WhatsApp Phone Number</text>
    <rect x="20" y="110" width="302" height="38" rx="8" fill="#FAF7F2" stroke="#E2E8F0" stroke-width="1"/>
    <text x="32" y="134" font-size="11" fill="#4A5568">+91 98765 43210</text>
  </g>

  <!-- Bottom Confirm Button -->
  <g transform="translate(24, 730)">
    <rect width="342" height="54" rx="16" fill="#1E2B1F"/>
    <text x="171" y="33" font-size="14" font-weight="800" fill="#F3E5AB" text-anchor="middle">CONFIRM TABLE RESERVATION</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 7. UTILITY & LEGAL: Performance Stress Test Cockpit (800 x 600)
// -------------------------------------------------------------
export const getStressTestSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#0F172A; font-family:'DM Sans', sans-serif;">
  <rect width="800" height="600" fill="#0F172A"/>
  
  <!-- Header -->
  <rect width="800" height="60" fill="#1E293B" stroke="#334155" stroke-width="1"/>
  <text x="28" y="36" font-size="16" font-weight="800" fill="#FFFFFF">PERFORMANCE STRESS TEST &amp; CONCURRENCY COCKPIT</text>
  <rect x="660" y="16" width="110" height="28" rx="8" fill="#10B981"/>
  <text x="715" y="34" font-size="11" font-weight="800" fill="#0B132B" text-anchor="middle">● ZERO CRASHES</text>

  <!-- Metrics Row -->
  <g transform="translate(28, 84)">
    <rect width="172" height="90" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="16" y="26" font-size="10" font-weight="700" fill="#94A3B8">SIMULATED DINERS</text>
    <text x="16" y="56" font-size="24" font-weight="900" fill="#FBBF24">500 Users</text>
    <text x="16" y="74" font-size="10" fill="#94A3B8">Burst table orders &amp; scans</text>

    <rect x="190" y="0" width="172" height="90" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="206" y="26" font-size="10" font-weight="700" fill="#94A3B8">P95 LATENCY</text>
    <text x="206" y="56" font-size="24" font-weight="900" fill="#34D399">42 ms</text>
    <text x="206" y="74" font-size="10" fill="#34D399">Sub-50ms target met</text>

    <rect x="380" y="0" width="172" height="90" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="396" y="26" font-size="10" font-weight="700" fill="#94A3B8">THROUGHPUT</text>
    <text x="396" y="56" font-size="24" font-weight="900" fill="#60A5FA">2,480 req/s</text>
    <text x="396" y="74" font-size="10" fill="#60A5FA">Token bucket intact</text>

    <rect x="570" y="0" width="174" height="90" rx="12" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="586" y="26" font-size="10" font-weight="700" fill="#94A3B8">ERROR RATE</text>
    <text x="586" y="56" font-size="24" font-weight="900" fill="#34D399">0.00%</text>
    <text x="586" y="74" font-size="10" fill="#34D399">0 dropped orders</text>
  </g>

  <!-- Concurrency Control Panel -->
  <g transform="translate(28, 194)">
    <rect width="716" height="370" rx="14" fill="#1E293B" stroke="#334155" stroke-width="1"/>
    <text x="24" y="36" font-size="14" font-weight="800" fill="#FFFFFF">Real-Time Traffic Spike Simulation Wave</text>
    <text x="24" y="56" font-size="11" fill="#94A3B8">Simulates concurrent dinner rush spikes with automatic Sentry crash boundary monitoring.</text>

    <!-- Latency Waveform Curve -->
    <path d="M 40 280 Q 140 180, 240 220 T 440 140 T 640 260 L 680 270" fill="none" stroke="#34D399" stroke-width="3"/>
    <circle cx="440" cy="140" r="6" fill="#34D399"/>
    <text x="440" y="125" font-size="11" font-weight="800" fill="#34D399" text-anchor="middle">Peak Burst: 42ms</text>

    <!-- Test Trigger Controls -->
    <rect x="24" y="300" width="200" height="42" rx="10" fill="#3B82F6"/>
    <text x="124" y="326" font-size="12" font-weight="800" fill="#FFFFFF" text-anchor="middle">⚡ Trigger 500-User Surge</text>

    <rect x="236" y="300" width="180" height="42" rx="10" fill="#10B981"/>
    <text x="326" y="326" font-size="12" font-weight="800" fill="#0B132B" text-anchor="middle">Audit Memory Leak</text>

    <rect x="428" y="300" width="180" height="42" rx="10" fill="#334155"/>
    <text x="518" y="326" font-size="12" font-weight="700" fill="#E2E8F0" text-anchor="middle">Reset Metrics</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 8. UTILITY & LEGAL: Terms of Service & Privacy Policy Layout (800 x 600)
// -------------------------------------------------------------
export const getLegalPrivacySvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600" style="background:#FAF7F2; font-family:'DM Sans', sans-serif;">
  <rect width="800" height="600" fill="#FAF7F2"/>
  
  <!-- Header Bar -->
  <rect width="800" height="60" fill="#1E2B1F"/>
  <text x="32" y="36" font-size="15" font-weight="800" fill="#FFFFFF">TERMS OF SERVICE &amp; PRIVACY COMPLIANCE</text>
  <text x="580" y="36" font-size="10" fill="#E2E8F0">Last Updated: June 2026 · SaaS v1.0</text>

  <!-- Legal Body Container -->
  <g transform="translate(32, 84)">
    <rect width="736" height="480" rx="16" fill="#FFFFFF" stroke="#D4AF37" stroke-width="1"/>
    
    <text x="32" y="40" font-size="16" font-weight="800" fill="#1A1D20" font-family="'Yatra One', serif">1. Platform Scope &amp; Multi-Tenant Boundaries</text>
    <text x="32" y="64" font-size="11" fill="#4A5568" max-width="670">
      Foodie Bite provides a digital menu presentation, table QR scanning, and kitchen display infrastructure.
    </text>
    <text x="32" y="82" font-size="11" fill="#4A5568">
      Each restaurant operates in a strictly isolated tenant namespace. In accordance with v1 specifications, direct in-app
    </text>
    <text x="32" y="100" font-size="11" fill="#4A5568">
      payment processing gateways are excluded; tender settlements occur physically via Cashier or UPI at table.
    </text>

    <text x="32" y="140" font-size="16" font-weight="800" fill="#1A1D20" font-family="'Yatra One', serif">2. Diner Privacy &amp; Zero Mandatory Accounts</text>
    <text x="32" y="164" font-size="11" fill="#4A5568">
      Diners are never required to register or provide phone numbers to view menus or place orders. When phone numbers
    </text>
    <text x="32" y="182" font-size="11" fill="#4A5568">
      are optionally provided for order status updates, they are never shared across tenants or sold to third parties.
    </text>

    <text x="32" y="222" font-size="16" font-weight="800" fill="#1A1D20" font-family="'Yatra One', serif">3. Restaurant Tenant Verification &amp; Moderation</text>
    <text x="32" y="246" font-size="11" fill="#4A5568">
      Platform Super Admins maintain zero-trust authority to verify, moderate, or suspend tenant instances that violate
    </text>
    <text x="32" y="264" font-size="11" fill="#4A5568">
      food safety regulations or misuse digital QR trademarks. Suspended tenants immediately cease serving guest traffic.
    </text>

    <text x="32" y="304" font-size="16" font-weight="800" fill="#1A1D20" font-family="'Yatra One', serif">4. Offline Resilience &amp; Data Synchronization</text>
    <text x="32" y="328" font-size="11" fill="#4A5568">
      Service workers cache static catalog assets locally. Orders queued offline are automatically synchronized via
    </text>
    <text x="32" y="346" font-size="11" fill="#4A5568">
      idempotent batch transmission upon network restoration, preventing duplicate kitchen orders.
    </text>

    <!-- Sign-off Seal -->
    <rect x="32" y="390" width="220" height="42" rx="10" fill="#FAF7F2" stroke="#D4AF37" stroke-width="1"/>
    <text x="142" y="415" font-size="11" font-weight="800" fill="#1E2B1F" text-anchor="middle">✓ FSSAI &amp; GDPR Ready Architecture</text>
  </g>
</svg>`;
};

// -------------------------------------------------------------
// 9. SUPER ADMIN: Modular 3-Column Executive Grid Wireframe Template (1440 x 960)
// Brand Identity: Sattvic, Forest Green (#1E3D2F), Saffron (#E67A17), Parchment (#FBFBF7), Gold (#D4AF37)
// -------------------------------------------------------------
export const getSuperAdminModular3ColumnSvg = (): string => {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 960" width="1440" height="960" style="background:#0B132B; font-family:'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <defs>
    <filter id="saCardShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="6" stdDeviation="12" flood-color="#000000" flood-opacity="0.35"/>
    </filter>
    <linearGradient id="saHeaderGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#1E3D2F"/>
      <stop offset="50%" stop-color="#142B21"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="saGoldAccent" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#D4AF37"/>
      <stop offset="50%" stop-color="#F3E5AB"/>
      <stop offset="100%" stop-color="#E67A17"/>
    </linearGradient>
    <linearGradient id="saMetricGrad1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
  </defs>

  <!-- Deep Canvas Background -->
  <rect width="1440" height="960" fill="#090E17"/>

  <!-- Left Sidebar (250px wide) -->
  <g id="sidebar" transform="translate(0, 0)">
    <rect width="250" height="960" fill="#0D1520" stroke="#1E293B" stroke-width="1"/>
    
    <!-- Platform Logo -->
    <g transform="translate(24, 28)">
      <rect width="40" height="40" rx="10" fill="#1E3D2F" stroke="#D4AF37" stroke-width="1.5"/>
      <text x="20" y="25" font-size="16" font-weight="900" fill="#D4AF37" text-anchor="middle">FB</text>
      <text x="52" y="20" font-size="15" font-weight="800" fill="#FFFFFF" letter-spacing="0.5">FOODIE BITE</text>
      <text x="52" y="34" font-size="10" font-weight="700" fill="#E67A17" letter-spacing="1">SUPER ADMIN</text>
    </g>

    <!-- Navigation Items -->
    <g transform="translate(16, 100)">
      <!-- Active Item: 3-Col Executive Grid -->
      <rect width="218" height="44" rx="10" fill="#1E3D2F" stroke="#D4AF37" stroke-opacity="0.5" stroke-width="1"/>
      <text x="44" y="27" font-size="13" font-weight="700" fill="#FFFFFF">Executive Grid</text>
      <circle cx="26" cy="22" r="5" fill="#E67A17"/>
      
      <!-- Nav 2 -->
      <g transform="translate(0, 52)">
        <rect width="218" height="40" rx="8" fill="transparent"/>
        <text x="44" y="25" font-size="13" font-weight="500" fill="#94A3B8">Tenant Management</text>
        <circle cx="26" cy="20" r="4" fill="#475569"/>
      </g>

      <!-- Nav 3 -->
      <g transform="translate(0, 98)">
        <rect width="218" height="40" rx="8" fill="transparent"/>
        <text x="44" y="25" font-size="13" font-weight="500" fill="#94A3B8">Live Kitchen KDS</text>
        <circle cx="26" cy="20" r="4" fill="#475569"/>
      </g>

      <!-- Nav 4 -->
      <g transform="translate(0, 144)">
        <rect width="218" height="40" rx="8" fill="transparent"/>
        <text x="44" y="25" font-size="13" font-weight="500" fill="#94A3B8">Staff &amp; RBAC Roster</text>
        <circle cx="26" cy="20" r="4" fill="#475569"/>
      </g>

      <!-- Nav 5 -->
      <g transform="translate(0, 190)">
        <rect width="218" height="40" rx="8" fill="transparent"/>
        <text x="44" y="25" font-size="13" font-weight="500" fill="#94A3B8">Tamper-Evident Logs</text>
        <circle cx="26" cy="20" r="4" fill="#475569"/>
      </g>

      <!-- Nav 6 -->
      <g transform="translate(0, 236)">
        <rect width="218" height="40" rx="8" fill="transparent"/>
        <text x="44" y="25" font-size="13" font-weight="500" fill="#94A3B8">Rate Limit Telemetry</text>
        <circle cx="26" cy="20" r="4" fill="#475569"/>
      </g>

      <!-- Nav 7 -->
      <g transform="translate(0, 282)">
        <rect width="218" height="40" rx="8" fill="transparent"/>
        <text x="44" y="25" font-size="13" font-weight="500" fill="#94A3B8">Figma Design Studio</text>
        <circle cx="26" cy="20" r="4" fill="#E67A17"/>
      </g>
    </g>

    <!-- Super Admin Identity Card in Sidebar Footer -->
    <g transform="translate(16, 850)">
      <rect width="218" height="80" rx="12" fill="#131C28" stroke="#1E293B" stroke-width="1"/>
      <circle cx="36" cy="40" r="16" fill="#1E3D2F" stroke="#D4AF37" stroke-width="1"/>
      <text x="36" y="44" font-size="11" font-weight="900" fill="#D4AF37" text-anchor="middle">GG</text>
      <text x="64" y="34" font-size="12" font-weight="700" fill="#FFFFFF">Gungun Gupta</text>
      <text x="64" y="48" font-size="10" font-family="monospace" fill="#38BDF8">officialgungungupta13</text>
      <rect x="64" y="54" width="70" height="16" rx="4" fill="#E67A17" fill-opacity="0.2"/>
      <text x="99" y="65" font-size="9" font-weight="800" fill="#F59E0B" text-anchor="middle">ROOT MASTER</text>
    </g>
  </g>

  <!-- Top Executive Header Bar (74px high) -->
  <g id="top-header" transform="translate(250, 0)">
    <rect width="1190" height="74" fill="url(#saHeaderGrad)" stroke="#1E293B" stroke-width="1"/>
    <rect x="0" y="72" width="1190" height="2" fill="url(#saGoldAccent)"/>

    <text x="32" y="36" font-size="18" font-weight="800" fill="#FFFFFF" letter-spacing="0.3">PLATFORM SUPER ADMIN CONTROL PLANE</text>
    <text x="32" y="54" font-size="11" fill="#94A3B8">Modular 3-Column Sovereign Dashboard Grid · Sattvic Multi-Tenant Cloud Architecture</text>

    <!-- Status Pills -->
    <g transform="translate(760, 22)">
      <rect width="110" height="30" rx="15" fill="#10B981" fill-opacity="0.15" stroke="#10B981" stroke-opacity="0.4"/>
      <text x="55" y="19" font-size="10" font-weight="800" fill="#34D399" text-anchor="middle">● 99.98% HEALTH</text>
    </g>
    <g transform="translate(885, 22)">
      <rect width="130" height="30" rx="15" fill="#E67A17" fill-opacity="0.15" stroke="#E67A17" stroke-opacity="0.4"/>
      <text x="65" y="19" font-size="10" font-weight="800" fill="#FBBF24" text-anchor="middle">⚡ 42 RESTAURANTS</text>
    </g>
    <g transform="translate(1030, 22)">
      <rect width="125" height="30" rx="15" fill="#0284C7" fill-opacity="0.15" stroke="#0284C7" stroke-opacity="0.4"/>
      <text x="62" y="19" font-size="10" font-weight="800" fill="#38BDF8" text-anchor="middle">🔒 RBAC ENFORCED</text>
    </g>
  </g>

  <!-- ========================================================================= -->
  <!-- MAIN 3-COLUMN MODULAR CONTENT GRID                                        -->
  <!-- Total Width: 1190px (32px left/right padding -> 1126px available)         -->
  <!-- Col 1: 350px (Metric Cards)                                              -->
  <!-- Col 2: 430px (Active Kitchen Status)                                     -->
  <!-- Col 3: 318px (Staff Management Table)                                    -->
  <!-- Gutters: 14px                                                            -->
  <!-- ========================================================================= -->

  <!-- COLUMN 1: High-Level Platform Metric Cards (350px) -->
  <g id="col-1-metric-cards" transform="translate(282, 94)">
    <!-- Column Title -->
    <text x="0" y="16" font-size="14" font-weight="800" fill="#F8FAFC" letter-spacing="0.5">1. PLATFORM VITAL METRICS</text>
    <text x="0" y="32" font-size="11" fill="#64748B">Real-time throughput, tenant health &amp; SLAs</text>

    <!-- Card 1.1: Active Multi-Tenant Directory -->
    <g transform="translate(0, 44)">
      <rect width="350" height="150" rx="16" fill="url(#saMetricGrad1)" stroke="#334155" stroke-width="1" filter="url(#saCardShadow)"/>
      <rect x="20" y="18" width="8" height="8" rx="4" fill="#10B981"/>
      <text x="36" y="24" font-size="11" font-weight="700" fill="#94A3B8">ACTIVE RESTAURANT TENANTS</text>
      
      <text x="20" y="68" font-size="34" font-weight="900" fill="#FFFFFF">42</text>
      <text x="76" y="66" font-size="13" font-weight="600" fill="#34D399">+3 This Week</text>

      <!-- Mini Breakdown Pill Rows -->
      <g transform="translate(20, 92)">
        <rect width="92" height="28" rx="6" fill="#10B981" fill-opacity="0.12" stroke="#10B981" stroke-opacity="0.3"/>
        <text x="46" y="18" font-size="10" font-weight="700" fill="#34D399" text-anchor="middle">39 Active</text>
      </g>
      <g transform="translate(120, 92)">
        <rect width="92" height="28" rx="6" fill="#F59E0B" fill-opacity="0.12" stroke="#F59E0B" stroke-opacity="0.3"/>
        <text x="46" y="18" font-size="10" font-weight="700" fill="#FBBF24" text-anchor="middle">2 Pending</text>
      </g>
      <g transform="translate(220, 92)">
        <rect width="92" height="28" rx="6" fill="#EF4444" fill-opacity="0.12" stroke="#EF4444" stroke-opacity="0.3"/>
        <text x="46" y="18" font-size="10" font-weight="700" fill="#F87171" text-anchor="middle">1 Suspended</text>
      </g>
    </g>

    <!-- Card 1.2: Peak Concurrency & Throughput -->
    <g transform="translate(0, 210)">
      <rect width="350" height="150" rx="16" fill="url(#saMetricGrad1)" stroke="#334155" stroke-width="1" filter="url(#saCardShadow)"/>
      <rect x="20" y="18" width="8" height="8" rx="4" fill="#38BDF8"/>
      <text x="36" y="24" font-size="11" font-weight="700" fill="#94A3B8">CONCURRENT TABLE SESSIONS</text>
      
      <text x="20" y="68" font-size="34" font-weight="900" fill="#FFFFFF">1,840</text>
      <text x="130" y="66" font-size="13" font-weight="600" fill="#38BDF8">Peak Traffic Hour</text>

      <text x="20" y="104" font-size="11" fill="#94A3B8">Token Bucket Rate Limiter: <tspan fill="#34D399" font-weight="700">84 / 120 req/sec</tspan></text>
      <!-- Progress Bar -->
      <rect x="20" y="116" width="310" height="8" rx="4" fill="#1E293B"/>
      <rect x="20" y="116" width="217" height="8" rx="4" fill="#38BDF8"/>
    </g>

    <!-- Card 1.3: Platform Gross Volume -->
    <g transform="translate(0, 376)">
      <rect width="350" height="150" rx="16" fill="url(#saMetricGrad1)" stroke="#334155" stroke-width="1" filter="url(#saCardShadow)"/>
      <rect x="20" y="18" width="8" height="8" rx="4" fill="#D4AF37"/>
      <text x="36" y="24" font-size="11" font-weight="700" fill="#94A3B8">ORDERS &amp; RUNNING GMV (TODAY)</text>
      
      <text x="20" y="68" font-size="32" font-weight="900" fill="#D4AF37">₹8,42,900</text>
      <text x="200" y="66" font-size="13" font-weight="600" fill="#34D399">2,140 Orders</text>

      <g transform="translate(20, 94)">
        <text x="0" y="14" font-size="11" fill="#94A3B8">Vedic Sattvic Thalis: <tspan fill="#FFFFFF" font-weight="700">64%</tspan></text>
        <text x="160" y="14" font-size="11" fill="#94A3B8">Avg Pacing: <tspan fill="#34D399" font-weight="700">14.2 min</tspan></text>
        <text x="0" y="32" font-size="11" fill="#94A3B8">Average Check Size: <tspan fill="#FFFFFF" font-weight="700">₹394 / table</tspan></text>
      </g>
    </g>

    <!-- Card 1.4: Cloud Firestore Database SLA -->
    <g transform="translate(0, 542)">
      <rect width="350" height="120" rx="16" fill="#131C28" stroke="#1E3D2F" stroke-width="1.5"/>
      <text x="20" y="26" font-size="12" font-weight="800" fill="#D4AF37">PERSISTENT FIRESTORE SLA</text>
      <text x="20" y="52" font-size="11" fill="#94A3B8">Latency: <tspan fill="#34D399" font-weight="700">18ms</tspan> · Region: <tspan fill="#FFFFFF">asia-southeast1</tspan></text>
      <text x="20" y="72" font-size="11" fill="#94A3B8">Offline Sync Idempotency: <tspan fill="#34D399" font-weight="700">100% Guaranteed</tspan></text>
      <rect x="20" y="86" width="310" height="20" rx="6" fill="#1E3D2F" fill-opacity="0.4"/>
      <text x="175" y="100" font-size="10" font-weight="700" fill="#D4AF37" text-anchor="middle">🔒 Zero Data Collision Policy Enforced</text>
    </g>
  </g>

  <!-- COLUMN 2: Active Kitchen Status & Live Floor Expediting (430px) -->
  <g id="col-2-kitchen-status" transform="translate(646, 94)">
    <text x="0" y="16" font-size="14" font-weight="800" fill="#F8FAFC" letter-spacing="0.5">2. ACTIVE KITCHEN STATUS &amp; KDS</text>
    <text x="0" y="32" font-size="11" fill="#64748B">Live tenant station queues, pacing &amp; 86 alerts</text>

    <!-- Kitchen Card 1: Sri Harivansh Sattvic Pure Veg -->
    <g transform="translate(0, 44)">
      <rect width="430" height="180" rx="16" fill="#131F1A" stroke="#1E3D2F" stroke-width="1.5" filter="url(#saCardShadow)"/>
      
      <!-- Card Header -->
      <g transform="translate(18, 20)">
        <rect width="10" height="10" rx="5" fill="#10B981"/>
        <text x="18" y="10" font-size="13" font-weight="800" fill="#FFFFFF">Sri Harivansh Kitchens (Pure Veg)</text>
        <rect x="290" y="-4" width="94" height="24" rx="12" fill="#10B981" fill-opacity="0.2"/>
        <text x="337" y="12" font-size="10" font-weight="800" fill="#34D399" text-anchor="middle">PACING OPTIMAL</text>
      </g>

      <!-- Active Metrics -->
      <g transform="translate(18, 56)">
        <text x="0" y="16" font-size="24" font-weight="900" fill="#D4AF37">8 <tspan font-size="12" fill="#94A3B8" font-weight="500">Orders in KDS</tspan></text>
        <text x="150" y="16" font-size="24" font-weight="900" fill="#FFFFFF">11m <tspan font-size="12" fill="#94A3B8" font-weight="500">Avg Prep Time</tspan></text>
        <text x="290" y="16" font-size="24" font-weight="900" fill="#38BDF8">4 <tspan font-size="12" fill="#94A3B8" font-weight="500">Tables Live</tspan></text>
      </g>

      <!-- Live Tickets Snippet -->
      <g transform="translate(18, 96)">
        <rect width="394" height="36" rx="8" fill="#1E2B1F" stroke="#D4AF37" stroke-opacity="0.3" stroke-width="1"/>
        <text x="12" y="22" font-size="11" font-weight="700" fill="#FFFFFF">Table 04 · Rajasthani Baati Thali x2</text>
        <text x="280" y="22" font-size="11" fill="#F59E0B" font-weight="700">6m Remaining</text>
      </g>

      <g transform="translate(18, 140)">
        <rect width="394" height="26" rx="6" fill="#1E293B"/>
        <text x="12" y="17" font-size="10" fill="#94A3B8">Stations: Bilona Ghee Tandoor (Active) · Churma (Clear)</text>
      </g>
    </g>

    <!-- Kitchen Card 2: Royal Biryani & Tandoor Darbar -->
    <g transform="translate(0, 238)">
      <rect width="430" height="180" rx="16" fill="#201719" stroke="#E11D48" stroke-opacity="0.4" stroke-width="1.5" filter="url(#saCardShadow)"/>
      
      <!-- Card Header -->
      <g transform="translate(18, 20)">
        <rect width="10" height="10" rx="5" fill="#F43F5E"/>
        <text x="18" y="10" font-size="13" font-weight="800" fill="#FFFFFF">The Royal Biryani &amp; Kebab Darbar</text>
        <rect x="290" y="-4" width="94" height="24" rx="12" fill="#E11D48" fill-opacity="0.2"/>
        <text x="337" y="12" font-size="10" font-weight="800" fill="#FB7185" text-anchor="middle">HIGH LOAD</text>
      </g>

      <!-- Active Metrics -->
      <g transform="translate(18, 56)">
        <text x="0" y="16" font-size="24" font-weight="900" fill="#FB7185">19 <tspan font-size="12" fill="#94A3B8" font-weight="500">Orders in KDS</tspan></text>
        <text x="150" y="16" font-size="24" font-weight="900" fill="#FFFFFF">18m <tspan font-size="12" fill="#94A3B8" font-weight="500">Avg Prep Time</tspan></text>
        <text x="290" y="16" font-size="24" font-weight="900" fill="#38BDF8">9 <tspan font-size="12" fill="#94A3B8" font-weight="500">Tables Live</tspan></text>
      </g>

      <!-- Live Tickets Snippet -->
      <g transform="translate(18, 96)">
        <rect width="394" height="36" rx="8" fill="#2A1B1E" stroke="#E11D48" stroke-opacity="0.4" stroke-width="1"/>
        <text x="12" y="22" font-size="11" font-weight="700" fill="#FFFFFF">Table 11 · Dum Pukht Clay Pot Biryani x3</text>
        <text x="280" y="22" font-size="11" fill="#F43F5E" font-weight="700">14m (Bottleneck)</text>
      </g>

      <g transform="translate(18, 140)">
        <rect width="394" height="26" rx="6" fill="#1E293B"/>
        <text x="12" y="17" font-size="10" fill="#FB7185">⚡ Auto-Alert sent to Dispatch Captain to pace new appetizers</text>
      </g>
    </g>

    <!-- Real-time 86 Stockout Notice Card -->
    <g transform="translate(0, 432)">
      <rect width="430" height="110" rx="16" fill="#1E1D19" stroke="#D97706" stroke-width="1.5"/>
      <g transform="translate(18, 18)">
        <text x="0" y="14" font-size="12" font-weight="800" fill="#FBBF24">⚡ REAL-TIME 86 INVENTORY STOCKOUT BROADCAST</text>
        <text x="0" y="36" font-size="11" fill="#E2E8F0">"Kesariya Rabdi Malpua" marked Sold Out by Chef at 14:15</text>
        <text x="0" y="54" font-size="10" fill="#94A3B8">Propagated instantly to all customer phone screens in 34ms via Firestore</text>
        <rect x="0" y="64" width="160" height="20" rx="4" fill="#D97706" fill-opacity="0.2"/>
        <text x="80" y="78" font-size="9" font-weight="800" fill="#FBBF24" text-anchor="middle">STOCKOUT ENFORCED</text>
      </g>
    </g>

    <!-- Table Call Bell Real-Time Dispatch -->
    <g transform="translate(0, 556)">
      <rect width="430" height="106" rx="16" fill="#131C28" stroke="#0284C7" stroke-width="1.5"/>
      <g transform="translate(18, 18)">
        <text x="0" y="14" font-size="12" font-weight="800" fill="#38BDF8">🔔 SMART TABLE CALL BELL DISPATCH</text>
        <text x="0" y="36" font-size="11" fill="#E2E8F0">Table 08 (Terrace) · Requested Water &amp; Cutlery</text>
        <text x="0" y="54" font-size="10" fill="#94A3B8">Assigned to Runner Vikram · Ack Time: 42 seconds</text>
        <rect x="0" y="62" width="120" height="20" rx="4" fill="#10B981" fill-opacity="0.2"/>
        <text x="60" y="76" font-size="9" font-weight="800" fill="#34D399" text-anchor="middle">✓ ACKNOWLEDGED</text>
      </g>
    </g>
  </g>

  <!-- COLUMN 3: Responsive Staff Management Table & RBAC Sovereignty (318px) -->
  <g id="col-3-staff-table" transform="translate(1090, 94)">
    <text x="0" y="16" font-size="14" font-weight="800" fill="#F8FAFC" letter-spacing="0.5">3. STAFF &amp; RBAC ROSTER</text>
    <text x="0" y="32" font-size="11" fill="#64748B">PIN authentication, roles &amp; permissions</text>

    <!-- Staff Roster Container -->
    <g transform="translate(0, 44)">
      <rect width="318" height="618" rx="16" fill="url(#saMetricGrad1)" stroke="#334155" stroke-width="1" filter="url(#saCardShadow)"/>
      
      <!-- Staff Item 1: Gungun Gupta (Super Admin) -->
      <g transform="translate(14, 16)">
        <rect width="290" height="84" rx="10" fill="#1E2B1F" stroke="#D4AF37" stroke-width="1.5"/>
        <circle cx="28" cy="28" r="14" fill="#1E3D2F" stroke="#D4AF37" stroke-width="1"/>
        <text x="28" y="32" font-size="11" font-weight="900" fill="#D4AF37" text-anchor="middle">GG</text>
        <text x="50" y="24" font-size="12" font-weight="800" fill="#FFFFFF">Gungun Gupta</text>
        <text x="50" y="38" font-size="10" font-family="monospace" fill="#38BDF8">ADM-000 · Google OAuth</text>
        <rect x="200" y="16" width="76" height="20" rx="10" fill="#E67A17" fill-opacity="0.2"/>
        <text x="238" y="30" font-size="9" font-weight="800" fill="#F59E0B" text-anchor="middle">SUPER ADMIN</text>
        <text x="14" y="66" font-size="9" fill="#94A3B8">Universal governance &amp; tenant suspension</text>
      </g>

      <!-- Staff Item 2: Sri Harivansh (Owner) -->
      <g transform="translate(14, 110)">
        <rect width="290" height="84" rx="10" fill="#131C28" stroke="#1E293B" stroke-width="1"/>
        <circle cx="28" cy="28" r="14" fill="#0F172A"/>
        <text x="28" y="32" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">SH</text>
        <text x="50" y="24" font-size="12" font-weight="800" fill="#FFFFFF">Sri Harivansh</text>
        <text x="50" y="38" font-size="10" font-family="monospace" fill="#94A3B8">OWN-101 · Custom PIN</text>
        <rect x="210" y="16" width="66" height="20" rx="10" fill="#10B981" fill-opacity="0.15"/>
        <text x="243" y="30" font-size="9" font-weight="800" fill="#34D399" text-anchor="middle">OWNER</text>
        <text x="14" y="66" font-size="9" fill="#94A3B8">Sattvic Pure Veg tenant management</text>
      </g>

      <!-- Staff Item 3: Ramesh Sharma (Manager) -->
      <g transform="translate(14, 204)">
        <rect width="290" height="84" rx="10" fill="#131C28" stroke="#1E293B" stroke-width="1"/>
        <circle cx="28" cy="28" r="14" fill="#0F172A"/>
        <text x="28" y="32" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">RS</text>
        <text x="50" y="24" font-size="12" font-weight="800" fill="#FFFFFF">Ramesh Sharma</text>
        <text x="50" y="38" font-size="10" font-family="monospace" fill="#94A3B8">MGR-701 · Custom PIN</text>
        <rect x="210" y="16" width="66" height="20" rx="10" fill="#3B82F6" fill-opacity="0.15"/>
        <text x="243" y="30" font-size="9" font-weight="800" fill="#60A5FA" text-anchor="middle">MANAGER</text>
        <text x="14" y="66" font-size="9" fill="#94A3B8">Floor assignment &amp; stockout triggers</text>
      </g>

      <!-- Staff Item 4: Chef Farooq (Kitchen KDS) -->
      <g transform="translate(14, 298)">
        <rect width="290" height="84" rx="10" fill="#131C28" stroke="#1E293B" stroke-width="1"/>
        <circle cx="28" cy="28" r="14" fill="#0F172A"/>
        <text x="28" y="32" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">FQ</text>
        <text x="50" y="24" font-size="12" font-weight="800" fill="#FFFFFF">Chef Farooq</text>
        <text x="50" y="38" font-size="10" font-family="monospace" fill="#94A3B8">KIT-501 · PIN: 5555</text>
        <rect x="210" y="16" width="66" height="20" rx="10" fill="#F59E0B" fill-opacity="0.15"/>
        <text x="243" y="30" font-size="9" font-weight="800" fill="#FBBF24" text-anchor="middle">KITCHEN</text>
        <text x="14" y="66" font-size="9" fill="#94A3B8">KDS prep stations &amp; bump bar actions</text>
      </g>

      <!-- Staff Item 5: Vikram (Dispatch Captain) -->
      <g transform="translate(14, 392)">
        <rect width="290" height="84" rx="10" fill="#131C28" stroke="#1E293B" stroke-width="1"/>
        <circle cx="28" cy="28" r="14" fill="#0F172A"/>
        <text x="28" y="32" font-size="11" font-weight="800" fill="#FFFFFF" text-anchor="middle">VK</text>
        <text x="50" y="24" font-size="12" font-weight="800" fill="#FFFFFF">Vikram Singh</text>
        <text x="50" y="38" font-size="10" font-family="monospace" fill="#94A3B8">DSP-601 · PIN: 6666</text>
        <rect x="210" y="16" width="66" height="20" rx="10" fill="#8B5CF6" fill-opacity="0.15"/>
        <text x="243" y="30" font-size="9" font-weight="800" fill="#A78BFA" text-anchor="middle">DISPATCH</text>
        <text x="14" y="66" font-size="9" fill="#94A3B8">Table food runners &amp; expediting</text>
      </g>

      <!-- Security Notice -->
      <g transform="translate(14, 492)">
        <rect width="290" height="108" rx="8" fill="#0D1520" stroke="#1E293B" stroke-width="1"/>
        <text x="12" y="22" font-size="11" font-weight="800" fill="#D4AF37">🔒 ZERO-TRUST SECURITY ENFORCED</text>
        <text x="12" y="40" font-size="10" fill="#94A3B8">• Staff pins are tenant-isolated</text>
        <text x="12" y="56" font-size="10" fill="#94A3B8">• Deactivated credentials block login in &lt;1s</text>
        <text x="12" y="72" font-size="10" fill="#94A3B8">• QR code logins permanently blocked for staff</text>
        <rect x="12" y="82" width="266" height="20" rx="4" fill="#1E3D2F"/>
        <text x="145" y="96" font-size="9" font-weight="800" fill="#D4AF37" text-anchor="middle">All Logins Signed by Firebase Auth</text>
      </g>
    </g>
  </g>

  <!-- Bottom Brand Footer (60px high) -->
  <g transform="translate(250, 900)">
    <rect width="1190" height="60" fill="#0B111A" stroke="#1E293B" stroke-width="1"/>
    <text x="32" y="35" font-size="11" fill="#64748B">Sattvic QR Digital Menu Platform SaaS · Version 1.0.0 · Production Architecture</text>
    <text x="1150" y="35" font-size="11" font-weight="700" fill="#D4AF37" text-anchor="end">✦ Exportable Vector Layout Template (1440 × 960) · Compatible with Figma, Illustrator &amp; Sketch</text>
  </g>
</svg>`;
};
