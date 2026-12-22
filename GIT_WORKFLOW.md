# Version Control & Git Workflow Specification

This document establishes the official Version Control System (VCS) standards, branching strategy, commit conventions, and release management policies for the **Sri Harivansh Kitchens — Multi-Tenant QR Digital Menu Platform SaaS (v1)**.

---

## 1. Core Principles

1. **Traceability**: Every commit, branch, and release tag must be traceable to an explicit feature, bug fix, or architectural requirement.
2. **Clean History**: Commit logs must remain linear, descriptive, and atomic. A single commit represents one logical change that builds and passes all lint checks.
3. **Production Stability**: The `main` branch is strictly production-ready at all times. Direct pushes to `main` and `develop` are prohibited in collaborative environments; all changes pass through reviewed Pull Requests.
4. **Automated Verification**: Every commit and PR must successfully pass `npm run lint` (`tsc --noEmit`) and `npm run build` prior to merge.

---

## 2. Branching Strategy

The repository follows an enhanced **Git Flow / Trunk-Staging hybrid** optimized for multi-tenant SaaS delivery:

```text
  hotfix/v1.0.1 ────────────────────────┐
     ▲                                   ▼
 [main] ──────● (v1.0.0) ────────────────● (v1.0.1) ─────────────● (v1.1.0)
     │                                   ▲                        ▲
     │                                   │                        │
     ▼                                   │        release/v1.1.0 ─┘
 [develop] ──●───────●────────●──────────┴──●──────────●──────────┘
             ▲       ▲        ▲             ▲          ▲
             │       │        │             │          │
   feature/theme-studio       │     feature/branch-switcher
                              │
                     bugfix/qr-table-deep-link
```

### 2.1 Branch Taxonomy

| Branch Type | Source | Target | Naming Convention | Lifecycle & Description |
| :--- | :--- | :--- | :--- | :--- |
| **Production** | — | — | `main` | Permanent. Production deployment branch. Every merge is tagged with a SemVer tag (e.g., `v1.0.0`). |
| **Development** | `main` | `main` | `develop` | Permanent. Primary integration branch where sprint features and verified bugfixes coalesce. |
| **Feature** | `develop` | `develop` | `feature/<scope>-<kebab-title>` | Ephemeral. New functional capabilities (e.g., `feature/admin-theme-studio`, `feature/tenant-branch-switcher`). |
| **Bugfix** | `develop` | `develop` | `bugfix/<scope>-<kebab-title>` | Ephemeral. Fixes for defects identified during development or staging testing. |
| **Release** | `develop` | `main` & `develop` | `release/v<SemVer>` | Ephemeral. Release candidate stabilization, final documentation updates, and version bumping (e.g., `release/v1.1.0`). |
| **Hotfix** | `main` | `main` & `develop` | `hotfix/v<SemVer>-<kebab-title>` | Ephemeral. Emergency patches for critical bugs impacting live production tenants (e.g., `hotfix/v1.0.1-firestore-permission`). |

---

## 3. Commit Message Guidelines (Conventional Commits 1.0.0)

All commit messages **MUST** strictly adhere to the [Conventional Commits v1.0.0](https://www.conventionalcommits.org/) standard.

### 3.1 Structural Format

```text
<type>(<scope>): <short imperative description>

[optional body providing technical context and motivation]

[optional footer(s) such as BREAKING CHANGE or closes #issue]
```

### 3.2 Permitted Types

| Type | Intent & Usage | Example |
| :--- | :--- | :--- |
| `feat` | A new user-facing or tenant-facing feature | `feat(theme-studio): add developer theme upload and pattern switcher` |
| `fix` | A bug fix in existing functional logic | `fix(qr): resolve deep link table parameter encoding on iOS Safari` |
| `docs` | Documentation-only changes (Markdown, guides, comments) | `docs(git): add version control and branching workflow documentation` |
| `style` | Formatting, whitespace, or cosmetic tweaks with no logic change | `style(menu): normalize padding on category pills` |
| `refactor` | Code refactoring without changing user functionality | `refactor(context): decouple theme palette hooks from MenuContext` |
| `perf` | Code changes that improve performance or reduce bundle size | `perf(images): implement browser-side WebP compression before upload` |
| `test` | Adding missing tests or correcting existing tests | `test(pricing): add unit tests for discount percentage validation` |
| `build` | Changes affecting build tooling, dependencies, or bundler configs | `build(vite): configure esbuild production cjs bundling` |
| `ci` | Changes to CI/CD workflows, lint configs, or deploy scripts | `ci(github): add PR lint and build verification workflow` |
| `chore` | Routine repository maintenance, dependency updates, or chore work | `chore(deps): update lucide-react to latest compatible version` |
| `revert` | Reverts a previous commit | `revert: revert "feat(kds): audio chime trigger on ticket creation"` |

### 3.3 Standardized Scopes

To maintain a searchable git history across our multi-tenant SaaS architecture, use the following defined scopes:

- `menu`: Public diner menu, category list, dish cards, and dietary filters.
- `admin`: Restaurant owner dashboard, onboarding flow, and category/item management.
- `super-admin`: Platform governance, multi-tenant directory, suspension, and allotments.
- `theme-studio`: Wallpaper studio, palette registries, and watermark pattern engine.
- `kds`: Kitchen Display System, ticket progression, and countdown timers.
- `qr`: QR code generator, standee vector layout, and table deep linking.
- `firestore`: Database schema, indexes, security rules, and seed scripts.
- `auth`: Multi-tenant session state, role-based access control (RBAC), and permissions.
- `i18n`: Transliteration, multilingual support, and regional terminology.
- `core`: Shared global providers, routing, layout wrappers, and utilities.

### 3.4 Formatting Rules

- **Imperative Mood**: Use imperative present tense in the subject ("add" instead of "added" or "adds"; "fix" instead of "fixed").
- **Lowercase Subject**: Start the subject with a lowercase letter directly after the colon and space.
- **No Trailing Period**: Do not end the subject line with a period.
- **Subject Length Limit**: Keep the header line to **72 characters or fewer**.
- **Breaking Changes**: Indicate breaking changes either with an exclamation mark after type/scope (`feat(auth)!: ...`) or with `BREAKING CHANGE:` in the commit footer.

#### Examples:

**Good Commits:**
- `feat(theme-studio): integrate developer catalog with restaurant settings`
- `fix(firestore): correct audit log actor role enum validation`
- `docs(vcs): document branching strategy and commit message rules`
- `refactor(admin): split theme studio into modular sub-components`

**Bad Commits (Avoid):**
- `Updates` *(Uninformative, missing type and scope)*
- `fixed some bugs in the menu` *(Past tense, non-conventional)*
- `feat: WROTE NEW CODE.` *(All-caps, trailing period, no scope)*

---

## 4. Semantic Versioning (SemVer 2.0.0)

Releases are versioned according to `MAJOR.MINOR.PATCH`:

- **`MAJOR` (v1.0.0 -> v2.0.0)**: Incompatible architectural overhauls, database schema migrations with breaking changes, or major platform redesigns.
- **`MINOR` (v1.0.0 -> v1.1.0)**: Backward-compatible functional enhancements (e.g., adding multi-location branch management, bulk CSV item import).
- **`PATCH` (v1.0.0 -> v1.0.1)**: Backward-compatible defect fixes, security patches, and minor UI corrections.

### 4.1 Release Tagging Convention

All production releases on `main` must be annotated Git tags:

```bash
git tag -a v1.0.0 -m "Release v1.0.0: Multi-Tenant QR Digital Menu Platform (v1 Core Launch)"
git push origin v1.0.0
```

---

## 5. Developer Git Cheat Sheet

### 5.1 Starting a New Feature

```bash
# 1. Ensure develop is up to date
git checkout develop
git pull origin develop

# 2. Create your feature branch
git checkout -b feature/admin-allotment-editor

# 3. Develop, test, and verify
npm run lint
npm run build

# 4. Stage and commit with conventional message
git add src/components/admin/TenantAllotmentModal.tsx
git commit -m "feat(admin): add resource quota and allotment limits editor"
```

### 5.2 Preparing a Pull Request

```bash
# Rebase on develop to incorporate recent changes cleanly
git fetch origin
git rebase origin/develop

# Verify clean compile
npm run lint

# Push feature branch
git push -u origin feature/admin-allotment-editor
```

### 5.3 Hotfix Workflow

```bash
# 1. Branch directly off main
git checkout main
git pull origin main
git checkout -b hotfix/v1.0.1-qr-routing

# 2. Fix the bug, test, and commit
git commit -m "fix(qr): sanitize table query parameter against XSS injection"

# 3. Merge to main and tag
git checkout main
git merge --no-ff hotfix/v1.0.1-qr-routing
git tag -a v1.0.1 -m "Release v1.0.1: Security patch for QR table parameter"

# 4. Back-merge hotfix into develop
git checkout develop
git merge --no-ff hotfix/v1.0.1-qr-routing
git branch -d hotfix/v1.0.1-qr-routing
```

---

## 6. Pre-Commit Checklist

Before staging and committing code, every developer must verify:
- [x] Code passes TypeScript compilation without errors: `npm run lint`.
- [x] Production build succeeds without errors: `npm run build`.
- [x] No temporary debugging artifacts, `console.log` floods, or test files are committed.
- [x] Sensitive secrets (API keys, credentials, service accounts) are **never** committed and `.env.example` remains updated.
- [x] Commit message conforms to Conventional Commits standard.
