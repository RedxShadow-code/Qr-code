# Staff Frontend Engineering & Design System Handbook

**Perspective**: 12-Year Google Staff Frontend Engineer (L6/L7)  
**Scope**: Multi-Tenant SaaS Design Systems, Component Architecture, State Isolation, Performance & Pre-Deploy Quality Gates  
**Status**: Mandatory Engineering & Design Standard (Consult alongside Master Feature Specifications)

---

## 0. First Principles & Order of Resolution

When visual preferences, product density, or architectural tradeoffs compete, resolve decisions strictly in this priority order—a lower priority **never** justifies breaking a higher one:

1. **Correctness & Tenant Isolation**: Every interactive element performs a real state transition; zero cross-tenant cultural, currency, or dietary leaks; zero silent errors or dead clicks.
2. **Legibility & Accessibility (WCAG AA+)**: Minimum `4.5:1` body text contrast (`3:1` large/UI icons), visible `:focus-visible` rings, minimum `44×44px` touch targets on mobile (`≥40px` desktop), keyboard navigability, `prefers-reduced-motion` support.
3. **Layout Stability & Viewport Math**: Zero horizontal overflow (`overflow-x: clip` / responsive flex-wrap discipline), zero layout shift (`CLS < 0.05`), clean desktop framing (`960px–1280px` structured containers) paired with phone-first ergonomics (`360px–430px`).
4. **Spatial & Typographic Hierarchy**: Consistent `4px/8px` grid spacing, `container_padding ≥ inner_child_gap`, `r_inner = max(0, r_outer - padding)`, capped line measure (`55–72ch`), `tabular-nums` on every price/KPI/timer.
5. **Domain Aesthetics & Anti-Slop Restraint**: Authentic, deliberate typography, 50–900 tokenized color ramps, 60-30-10 surface budget, and quiet visual polish without artificial AI clutter.

---

## 1. 50–900 Color Token System & 60-30-10 Surface Governance

Never hardcode ad-hoc hex colors in JSX (`bg-[#...]`). Every brand primary, secondary, semantic state, and neutral surface resolves through a structured **50–900 tonal ramp** backed by CSS custom properties (`--color-*`) so white-label restaurant themes swap cleanly across every route.

### 1.1 Standard 50–900 Tonal Scale Contract
| Shade | Intent | Contrast Guidance |
| :--- | :--- | :--- |
| **50** | Soft ambient tint / subtle callout surface | Dark text (`800/900`) only |
| **100** | Hover tint / muted container wash | Dark text (`800/900`) only |
| **200** | Hairline borders / soft dividers | Non-text UI boundaries |
| **300** | Active ring accents / muted disabled state | Never use for body text on white |
| **400** | Decorative accent trim / dark-mode icons | High-contrast dark surfaces only |
| **500** | Brand anchor / focal icon fill | Pair with `50/900` depending on luminance |
| **600** | **Primary interactive surface (CTA buttons, active tabs)** | White text (`#FFFFFF`) ≥ `4.5:1` verified |
| **700** | Button `:hover` / pressed active state | White text ≥ `5.5:1` |
| **800** | High-contrast eyebrow labels / badge text on `50/100` | Light surfaces (`50/100`) |
| **900** | **Primary typography & dark structural headers** | Crisp `12:1+` contrast on canvas |

### 1.2 60-30-10 Distribution Rule
- **60% Neutral Canvas**: Crisp warm/cool neutral field (`50` or neutral `#FDFBF7` / `#F8FAFC`)—never pure neon or competing textures behind dense text.
- **30% Structural Surfaces**: Crisp elevated cards, subtle `1px` borders (`200`), and muted secondary copy (`600`/`700` neutral).
- **10% Accent Budget**: Concentrated strictly on **one primary CTA per viewport frame**, active filter toggles, and focused ring indicators. Never color-flood headers with multiple rival gradient banners.
- **Zero-Hue-Only Semantics**: Never communicate dietary classification, kitchen availability (`86'd`), payment state, or error conditions with color alone—always pair color tokens with an explicit text label or symbol (`Veg` · `Sold Out` · `Ready`).

---

## 2. Multi-Tenant White-Label Isolation Laws

In a multi-tenant SaaS where one codebase serves Pure Sattvic Indian temples, Hyderabadi Royal Mughlai kitchens, Vegan wellness bowls, and Neapolitan pizzerias:

1. **No Global Cultural Leakage**:
   - Festival banners (`Ekadashi Vrat`), consecrated mantras (`Prasad`), regional terminology (`Prana`, `Ahimsa`, `Jain Prep`, `Thali`, `Hyderabad Only`), and ambient cultural particles (`SattvicParticles`) MUST be strictly gated behind tenant predicates (`isSattvicOutlet`, `websiteConfig.dietaryModel`, or tenant-scoped CMS records keyed by `tenantId`).
   - Switching `activeTenantId` must flush stale CMS seeds, category caches, cart order drafts, and theme overrides deterministically on frame 1.
2. **Zero False-Zero Filters (Strict Data-Driven Affordances)**:
   - Never display dietary, allergen, or classification filters (`Sattvic (0)`, `Vegan (0)`, `Gluten-Free (0)`, `Veg` toggle) whose count across the tenant's active catalog is `0`.
   - Hide empty filter strips completely rather than rendering disabled or empty rows.
   - Adapt geographic/origin filters dynamically: show Indian state filters/maps only when Indian state metadata exists; use culinary-neutral `"Origin & Culinary Regions"` headers for Italian/global outlets.
3. **Tenant-Locked Currency Governance**:
   - **Accepted currency belongs in Admin Configuration (`INR`, `USD`, `EUR`, `GBP`, `IRR`, `IRT`)**—never expose arbitrary diner currency conversion switchers inside customer `/menu` or checkout drawers (which creates billing disputes and price confusion).
   - Multi-currency conversion (`useCurrencyStore`) is strictly for SaaS Pricing tiers, Super Admin Onboarding defaults, and Restaurant Admin Settings preview. Every menu price and tax calculation uses `tabular-nums` formatted cleanly with `0` decimals for zero-cent currencies (`INR`, `IRR`, `IRT`) and `2` decimals for fractional currencies (`USD`, `EUR`, `GBP`).

---

## 3. Mobile-First Layout Architecture & Viewport Budgets

Over 85% of QR menu scans happen on `360px–430px` smartphone viewports inside dim or hurried dining rooms.

### 3.1 Top Bar & Sticky Chrome Budget (15% Mobile Cap)
- **Top Navigation Contract (Desktop & Sandbox)**: Maximum 3 cleanly separated zones (`Brand Mark` — `Concise Navigation` — `1 Primary Action`), all links `whitespace-nowrap shrink-0`. No dual stacked status tickers or subtitle pill clusters attached to the brand logo.
- **Mobile Sticky Ceiling (`≤15%` viewport height)**: Combined sticky top bar + floating cart bar must leave ≥85% of vertical height unobstructed for menu browsing.
- **Default Filter Collapse on Mobile (`<768px`)**: Search input stays immediately reachable (`1-tap`), while heavy secondary drawers (category grids, multi-allergen toggles, regional pickers, daypart chips) start collapsed behind a single clean `"Filters"` button showing an active-count indicator.

### 3.2 Zero-Pill & Card Density Discipline
- **No Static Pill Clutter**: Render static metadata (`category · spice level · region · prep time`) as unboxed clean typography separated by middots (`·`), reserving rounded pill shapes (`button`) exclusively for interactive triggers.
- **No Card-Inside-Card Nesting**: Avoid putting bordered rounded boxes inside bordered rounded cards; separate sections with intentional vertical rhythm (`space-y-6`) or crisp `1px` hairline dividers.
- **No Thick Left Accent Stripes (`border-l-4`)**: Separate callouts via clean surface contrast and uniform `1px` borders.
- **No Fake System Telemetry or Marketing Tours**: Do not clutter demos with floating multi-step coachmarks or unrequested palette switchers that compete with the actual product experience.

---

## 4. Interactive Sandbox (`/demo`) vs. Production Boundary Contracts

A SaaS showcase sandbox must **demonstrate the complete product journey** cleanly without leaving dead links or triggering external live side-effects:

1. **Seamless Full-Funnel Continuity**: Keep prospective restaurant owners inside the single sandbox frame (`/demo?view=welcome|home|menu|lunch-box|reserve|order&tenant=...`) across every internal link (`Explore Menu`, `Meal Boxes`, `Reserve Table`, `Story`, `Order Simulation`). Never eject a demo visitor onto unbranded production routes that strip away the demo context bar.
2. **Real-Time Tenant Visual Transformation**: Switching outlets in the sandbox immediately resets custom theme overrides, applies the outlet's CSS variables (`applyThemeToDocument`), swaps the dish photography, updates categories/subcategories, recomputes valid dietary filters, and updates currency symbols.
3. **Hermetic Order & Kitchen Simulation**: Submitting an order, reserving a table, or requesting a corporate Lunch Box inside `/demo` must NEVER fire external `https://wa.me/...` redirects or write dirty records to live production Firestore collections. Instead, transition smoothly into an **in-sandbox Interactive Guest Tracker & Kitchen KOT Simulator** where prospects can watch itemized prep tickets advance from `Received → Preparing → Ready → Served` in real time.
4. **Zero Exposed Credentials on Public Surfaces**: Never print Super Admin or Restaurant Owner emails/passwords/PINs on public landing pages or marketing cards. Gate credential/role test switchers strictly inside authenticated Super Admin / Owner testing drawers (`showTestingTrigger`).

---

## 5. Performance, Bundle Hygiene & Code Architecture

- **TypeScript Strictness**: Explicit domain types (`SupportedCurrencyCode`, `WebsiteConfig`, `TenantAccount`, `DispatchOrder`); zero implicit `any` in state stores or service boundaries.
- **Compositor-Only Motion**: Animate exclusively `transform` and `opacity` with crisp `150–200ms` easing (`cubic-bezier(0.16, 1, 0.3, 1)`). Respect `@media (prefers-reduced-motion: reduce)`.
- **Asset Determinism & Safe Image Fallbacks**: Never rely on flaky external hotlinks (`unsplash.com`, `picsum.photos`). Bundle vetted culinary assets via static ES imports in `src/utils/brandAssets.ts` (`4:3` for dish/lunchbox cards, `16:9` for hero backdrops), include `loading="lazy"` below the fold, and supply graceful `onError` visual fallbacks so zero broken `<img>` frames ever appear.
- **Domain Separation**:
  - `src/utils/*` — Pure math/formatters (`currency.ts`, `fuzzySearch.ts`, `menuScheduling.ts`) with unit test coverage.
  - `src/services/*` — Scoped persistence & sync adapters strictly partitioned by `tenantId`.
  - `src/components/*` — Reusable pure presentation & interactive controls decoupled from hardcoded tenant copy.

---

## 6. Pre-Deploy Engineering Verification Gate

Before any release or PR merge to `main`/`develop`:
1. **Multi-Tenant Audit**: Switch rapidly across all preset outlets (`Sri Harivansh Kitchens`, `Royal Nawabi Biryani House`, `Nirvana Vegan Cafe`, `Trattoria Bella Roma`)—verify zero cultural, dietary, currency, CMS, or hero copy cross-contamination.
2. **Mobile `375px` & Desktop `1440px` Check**: Zero horizontal scrollbars, single-line header controls (`whitespace-nowrap`), collapsed mobile filters, clear CTA above the fold.
3. **Static & Type Safety**: `npx tsc --noEmit`, `npm run lint`, and `npm run build` succeed cleanly with zero errors.
4. **Regression Suite**: `npx vitest run` passes 100%, verifying multi-tenant isolation, currency math (`INR`, `USD`, `EUR`, `GBP`, `IRR`, `IRT`), filtering accuracy, and demo flow continuity.
