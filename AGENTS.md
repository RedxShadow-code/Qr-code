# Project Instructions & Specifications

This project is a **Multi-Tenant QR Digital Menu Platform SaaS (v1)**.
All architecture, feature implementations, and updates MUST strictly align with the specifications documented in the following 3 master files:

1. **`QR_Digital_Menu_Platform_Feature_List_v1.md`**: Master feature list, priority tiers (`P0`, `P1`, `P2`), and explicit out-of-scope boundaries (No ordering, checkout, or payment gateways in v1).
2. **`Super_Admin_Panel_Deep_Feature_Breakdown.md`**: Platform super-admin capabilities for tenant management, suspension/activation, content moderation, health monitoring, and system metrics.
3. **`Restaurant_Owner_Dashboard_Deep_Feature_Breakdown.md`**: Restaurant owner experience covering tenant onboarding, hierarchical menu builder (Categories → Subcategories → Items), dietary tags, availability toggles, QR generator, and live mobile preview.
4. **`GIT_WORKFLOW.md`**: Official Git branching model (main/develop/feature), Conventional Commits 1.0.0, and release versioning standards.
5. **`STAFF_FRONTEND_ARCHITECTURE_AND_DESIGN_SYSTEM.md`**: Master Staff Frontend Engineering & Design System Handbook (50–900 tokens, 60-30-10 surfaces, multi-tenant isolation, mobile viewport budgets, sandbox contracts, and pre-deploy verification gates).

## Key Directives:
- **Priority Discipline**: Focus strictly on `P0` (launch blockers) and `P1` (fast-follows). Never build `P2` or out-of-scope features unless explicitly instructed by the user.
- **Hierarchy & Data Model**: Hierarchy structure follows `Category` → `Subcategory (optional)` → `Item` with dietary tags, spice indicators, and real-time availability.
- **Frontend & Design Architecture**: All UI work, multi-tenant pages, themes, and demo views must comply with `STAFF_FRONTEND_ARCHITECTURE_AND_DESIGN_SYSTEM.md`.
- **Version Control & Commits**: Follow the branching strategy and Conventional Commits standard defined in `GIT_WORKFLOW.md`.
- **Always Consult & Update**: When planning new modules or updating existing ones, reference and keep these `.md` files updated to reflect actual progress.

