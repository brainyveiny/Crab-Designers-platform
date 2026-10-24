# Crab Designer Platform — Phase 1 Authoritative Implementation Roadmap

**Document Status:** Master Implementation Architecture & Engineering Roadmap  
**Version:** 1.0.0  
**Date:** October 2026  
**Author:** Staff Engineer & Technical Program Lead  
**Target Entity:** Crab Inc. / Crab Designer Platform (`crab-hq`)  
**Scope:** Reconciled technical findings, ordered implementation sequence (Milestones 1–6), architectural prerequisites, acceptance criteria, security requirements, and verification exit gates.

---

## 1. Executive Summary

This roadmap establishes the single authoritative, implementation-ready plan for **Phase 1: Foundation, Correctness & Reliability** of the Crab Designer Platform.

The platform is designed as an internal operational workspace for **Crab Inc.**, a founder-led multi-venture organization incubating and operating software platforms, education systems, semiconductor initiatives, and marketplaces.

### Reconciled Platform Baseline
The audit confirmed that Crab Designer Platform features an aesthetically refined, modern frontend built on Next.js 16 (App Router), React 19, and Tailwind CSS v4, with cohesive global design tokens. However, **the application currently operates purely as a client-side prototype**:
- 100% of data rendered in the application is imported from hardcoded mock arrays in `src/lib/prototype-data.ts`.
- Zero database tables, migrations, or active client connections exist (despite `@supabase/supabase-js` being installed).
- Zero server-side authentication, session validation, or database Row-Level Security (RLS) is active.
- Data modifications in the UI (e.g., adding tasks via browser `window.prompt()`) mutate local React `useState` only and are lost upon page reload.
- The Command Palette (`⌘K`) contains dead links to non-existent routes (`/notes/new`, `/updates/new`, `/work/new`), causing Next.js 404 errors.
- `npm run lint` fails with 14 problems (7 errors, 7 warnings) due to React 19 compiler violations and an out-of-order callback declaration.
- Zero automated tests exist in the repository.

### Strategic Objective for Phase 1
Phase 1 does **not** introduce new complex features, AI automation, semantic search, or third-party integrations. Instead, Phase 1 establishes **operational truth, data persistence, and security integrity**:
1. Fix code defects, React 19 compiler errors, broken navigation routes, and ephemeral interactions.
2. Deploy a robust PostgreSQL relational schema via Supabase migrations supporting company-scoped multi-venture tenancy, single-threaded ownership (DRI), project stage-gates, and append-only audit logging.
3. Implement server-side authentication, route protection middleware, and strict Row-Level Security (RLS) with automated security test verification.
4. Replace in-memory prototype mutations with persistent Server Actions backed by the database.
5. Deploy a centralized, deterministic project health engine to replace hardcoded health strings.
6. Establish an automated testing harness (unit, integration, and security tests) to prevent regressions.

---

## 2. Reconciled Audit Findings & Accounting Corrections

To eliminate ambiguities across prior audit records, the following formal corrections and baseline classifications are established:

### 2.1 Reconciled Capability Accounting (17 Agreed Capabilities)
The previous summary table in Section 2 of the Capability Gap Audit contained an arithmetic discrepancy against its own detailed table. The exact reconciled count across the 17 agreed capabilities is:

| Status | Corrected Count | Reconciled Capability Breakdown |
| :--- | :---: | :--- |
| **IMPLEMENTED** | **0** | No capability is fully operational with persistent storage and server-enforced access controls. |
| **PARTIAL** | **7** | **CAP-02** (Hypothesis/Experiment Tracker), **CAP-03** (Decision Queue), **CAP-06** (Project Health Rules), **CAP-07** (Attention Planning), **CAP-08** (Outcome Tracking), **CAP-12** (Venture Archival), **CAP-15** (Data Quality Handling). |
| **UI-ONLY** | **3** | **CAP-04** (Dependencies — model field exists but hidden in UI), **CAP-10** (Integration Health — types exist, zero UI/backend), **CAP-14** (Auditability — types exist, zero persistence/UI). |
| **BACKEND-ONLY** | **0** | Zero standalone backend APIs exist. |
| **BROKEN** | **3** | **CAP-05** (Search — dead 404 links in palette), **CAP-13** (Permissions — zero server-side enforcement), **CAP-17** (Testability — failing linter, zero tests). |
| **MISSING** | **4** | **CAP-01** (Unified Idea Inbox), **CAP-09** (Reusable Playbooks), **CAP-11** (Automation History), **CAP-16** (Archival & Recovery). |
| **Total** | **17** | **100% of capabilities reconciled.** ($0 + 7 + 3 + 0 + 3 + 4 = 17$). |

*Correction Note on Duplicate IDs*: In Section 4 of `crab-non-ai-capability-gap-audit.md`, "Integration Health" was mistakenly assigned ID `CAP-09` (colliding with "Reusable Operating Playbooks"). It is formally re-indexed as **CAP-10**.

### 2.2 Separation of Findings, Observations, Recommendations & Assumptions

| Category | Reconciled Item | Verified Status / Evidence |
| :--- | :--- | :--- |
| **Confirmed Repository Finding** | Next.js 16.4.2, React 19.3.0, TypeScript 5, Tailwind CSS v4 | `package.json`, `next.config.ts`, `src/app/globals.css`. Verified. |
| **Confirmed Repository Finding** | Zero database tables, migrations, or backend API routes | `src/app/api` does not exist; zero `.sql` files in repo. Verified. |
| **Confirmed Repository Finding** | `npm run lint` fails with 14 problems (7 errors, 7 warnings) | Ran `npm run lint`; failed with exit code 1. Verified. |
| **Confirmed Repository Finding** | `npx tsc --noEmit` and `npm run build` pass cleanly | Ran commands; both exited with code 0. Verified. |
| **Confirmed Repository Finding** | Command Palette contains broken links to `/notes/new`, `/updates/new`, `/work/new` | `src/components/navigation/command-palette.tsx:85–108`. Verified. |
| **Confirmed Repository Finding** | Task creation uses `window.prompt()` mutating local React state | `src/components/projects/project-workspace.tsx:576–605`. Verified. |
| **Confirmed Repository Finding** | Zero automated test files in repository | Grep search for `*test*` and `*spec*` returned zero results. Verified. |
| **Confirmed Repository Finding** | Health indicators in Command Center and Workspace are hardcoded static data | `src/lib/prototype-data.ts:586–641`. Verified. |
| **Auditor-Reported Observation** | Design tokens, typography, and visual UI layouts are high quality | UI inspection confirms clean Notion/Linear styling. |
| **Auditor-Reported Observation** | Complete lack of server-side security is a critical exposure risk | Client bundle contains all private notes and records. |
| **Auditor-Reported Observation** | Hardcoded health scores present a false sense of security | Real blockers do not dynamically degrade health scores. |
| **Technical Recommendation** | Preserve existing frontend architecture; do not perform a rewrite | App router layout, shell, and primitives are well structured. |
| **Technical Recommendation** | Build database persistence and server-side authorization before UI expansion | Real work cannot be performed on transient state. |
| **Unverified Assumption** | A live Supabase project is provisioned or reachable | **Unverified**. No credentials exist in repo (`.env.local` absent). |
| **Unverified Assumption** | Production hosting infrastructure has automated backup guarantees | **Unverified**. Hosting provider configuration not audited. |

---

## 3. Core Architectural Prerequisites

Before completing Phase 1, the following foundational architecture must be implemented:

### 3.1 Relational Data Model & Multi-Venture Tenancy
The database schema must explicitly represent the organizational structure of Crab Inc. without relying on multi-tenant complexity:
1. `companies`: Top-level organizational entity (e.g., Crab Inc.).
2. `users`: System users mapped to `auth.users.id`, with global role (`founder`, `manager`, `member`, `admin`) and status.
3. `divisions`: Operational segments (e.g., Education, Technology, Marketplace) owned by a user DRI.
4. `projects`: Ventures and initiatives. Must include:
   - `stage`: Integer 1 to 7 corresponding to the Crab Inc. Venture Lifecycle.
   - `status`: `planning`, `active`, `paused`, `completed`, `archived`.
   - `owner_id`: Mandatory foreign key to `users` (Single-Threaded Ownership).
   - `visibility`: `private`, `project`, `company`.
5. `project_members`: Relational junction table mapping users to projects with roles (`owner`, `manager`, `contributor`, `viewer`).
6. `work_items`: Tasks, milestones, deliverables, experiments, blockers. Must support:
   - Mandatory single `owner_id` (DRI).
   - Explicit `due_date` and `priority`.
   - `cycle_id` foreign key.
7. `work_item_dependencies`: Explicit relational join table (`blocking_item_id`, `blocked_item_id`) replacing raw string arrays.
8. `entries`: Notes, updates, research memos, decisions. Must support:
   - `type`: `note`, `update`, `research`, `decision`, `meeting`, `change`.
   - `visibility`: `private`, `project`, `company`.
   - `author_id`: Mandatory foreign key.
9. `decisions`: Dedicated entity extending `entries` for Crab Decision Records (CDRs):
   - `reversibility`: `type_1` (one-way door, requires founder approval) vs `type_2` (two-way door, delegable).
   - `status`: `draft`, `proposed`, `approved`, `rejected`, `superseded`.
   - `approver_id`: User authorizing the decision.
10. `metrics`: Controllable inputs and lagging outputs with `baseline_value`, `target_value`, `current_value`, and `freshness`.
11. `audit_logs`: Append-only, tamper-evident log table storing `actor_id`, `action`, `entity_type`, `entity_id`, `before_state` (JSONB), `after_state` (JSONB), and `timestamp`.

### 3.2 Security, Authentication & Row-Level Security (RLS) Architecture
1. **Authentication**: Powered by Supabase Auth (`@supabase/ssr`) storing secure, HTTP-only cookie sessions.
2. **Edge Route Protection**: `src/middleware.ts` intercepts all requests to `/`, `/projects/*`, `/activity`, `/knowledge`, `/settings`, redirecting unauthenticated users to `/login`.
3. **Database RLS Policies**:
   - `entries`: Rows with `visibility = 'private'` are accessible **strictly** by `author_id = auth.uid()`. Rows with `visibility = 'project'` require membership in `project_members`. Rows with `visibility = 'company'` are visible to active company members.
   - `projects`: Readable if `visibility = 'company'` or user is listed in `project_members` or user role is `founder`.
   - `audit_logs`: **Append-only**. RLS permits `INSERT` from authenticated service actions; `UPDATE` and `DELETE` are disallowed for all roles including administrators.
4. **Security Testing Prerequisite**: No security-complete status may be declared based on code inspection alone. An automated security test suite must execute simulated attacks (unauthenticated query, user B querying user A's private notes, role escalation) and verify rejection.

### 3.3 Prototype vs. Production Data Hygiene
- `src/lib/prototype-data.ts` must be completely disconnected from production execution paths.
- Test data used in development or staging must be populated via a dedicated `supabase/seed.sql` script using clearly designated synthetic IDs (e.g., `seed_usr_...`, `seed_prj_...`) so that mock records can never be confused with real corporate data.

---

## 4. Phase 1 Authoritative Implementation Sequence (6 Milestones)

Development must proceed strictly through the following six milestones. No milestone may begin until the preceding milestone's exit gate is verified.

```
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 1: Correctness, Linter Hygiene & Broken Interactions         │
│ (Fix React 19 compiler errors, 404 dead routes, replace window.prompt) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Exit Gate 1: Linter & Types Clean
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 2: Database Foundation, Relational Schema & Migrations       │
│ (PostgreSQL tables, indexes, constraints, seed data, Zod env schema)   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Exit Gate 2: Clean Migration & Seed
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 3: Authentication, Server Authorization & RLS Enforcement    │
│ (Route middleware, cookie sessions, RLS policies, security tests)      │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Exit Gate 3: Security Test Pass
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 4: Persistent Core Workflows & Dynamic Health Engine         │
│ (Server actions, persistent tasks/entries, dynamic health calculation) │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Exit Gate 4: End-to-End Persistence
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 5: Automated Regression & Integration Test Suite             │
│ (Vitest + React Testing Library unit, component, and action coverage)  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Exit Gate 5: CI Test Suite Pass
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│ MILESTONE 6: Hardening, Auditability, Setup & Readiness Review         │
│ (Append-only audit logging, empty/error states, setup documentation)   │
└────────────────────────────────────────────────────────────────────────┘
```

---

### Milestone 1: Correctness, Linter Hygiene & Broken Interactions

**Objective**: Eliminate all static analysis failures, resolve React 19 compiler incompatibilities, fix dead 404 links, and eliminate browser prompt interactions.

#### Tasks:
- **T1.1: Fix React 19 Compiler ESLint Violations**:
  - Refactor `src/app/settings/page.tsx` to eliminate synchronous `setState()` calls inside `useEffect`. Use lazy initial state for theme, transparency, and motion preferences.
  - Refactor `src/components/navigation/command-palette.tsx` to eliminate synchronous state resets in `useEffect`. Reorder callback definitions so `executeCommand` is declared before its reference in keyboard event listeners.
  - Remove all unused imports (`Badge`, `Link`, `Sparkles`, `project`, `cn`) across `src/components/`.
- **T1.2: Fix Command Palette Broken Navigation Routes**:
  - Remove dead route references (`/notes/new`, `/updates/new`, `/work/new`) from `src/components/navigation/command-palette.tsx`.
  - Wire palette create commands to open accessible modal dialogs or trigger in-context creation workflows.
- **T1.3: Replace Browser `window.prompt()` with Accessible Task Modal**:
  - In `src/components/projects/project-workspace.tsx:576–605`, remove `window.prompt("Enter task name:")`.
  - Implement a clean Radix UI / custom modal dialog for creating work items with fields for title, description, priority, owner, and due date.
- **T1.4: Install & Configure Vitest Test Harness**:
  - Install `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, and `jsdom`.
  - Add `vitest.config.ts` and `"test": "vitest run"` to `package.json`.
  - Create initial smoke test verifying utility functions in `src/lib/utils.test.ts`.

#### Verification & Exit Gate 1:
- `npm run lint` exits with code 0 (zero errors, zero warnings).
- `npx tsc --noEmit` exits with code 0.
- `npm run test` executes and passes.
- Command Palette open/navigation test confirms zero 404 errors.
- Task creation trigger opens a controlled modal with keyboard focus trap (no `window.prompt()`).

---

### Milestone 2: Database Foundation, Relational Schema & Migrations

**Objective**: Establish a robust, relational PostgreSQL schema via Supabase migrations, with complete support for multi-venture governance, single-threaded ownership, dependencies, and audit logging.

#### Tasks:
- **T2.1: Supabase Configuration & Environment Schema Validation**:
  - Create `src/lib/env.ts` using Zod to validate required runtime environment variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
  - Create Supabase client factories: `src/lib/supabase/client.ts` (browser) and `src/lib/supabase/server.ts` (server component / server action with cookie support).
- **T2.2: Core Database Migration (`supabase/migrations/20261021000000_core_schema.sql`)**:
  - Define tables: `companies`, `users`, `divisions`, `projects`, `project_members`, `work_items`, `work_item_dependencies`, `entries`, `decisions`, `metrics`, `activity_events`, `audit_logs`.
  - Add constraints:
    - Mandatory `owner_id` on `projects` and `work_items`.
    - Range check on `projects.stage` ($1 \le \text{stage} \le 7$).
    - Enum checks on statuses, priorities, visibilities, and decision reversibility.
  - Create performance indexes on foreign keys, `status`, `stage`, and `due_date`.
- **T2.3: Database Seed Script (`supabase/seed.sql`)**:
  - Write seed script populating baseline reference divisions, founder account, sample projects, and standardized metrics.
  - Prefix all seed IDs with `seed_` to prevent confusion with production data.

#### Verification & Exit Gate 2:
- Migration runs cleanly on a local/test PostgreSQL instance with zero errors.
- Relational integrity confirmed (foreign keys, cascading deletes, check constraints verified).
- Zod environment validator correctly throws informative error if Supabase variables are missing.
- Database seed script populates cleanly.

---

### Milestone 3: Authentication, Server Authorization & RLS Enforcement

**Objective**: Secure the platform so that all access is authenticated, route protection is enforced at the edge, and PostgreSQL Row-Level Security restricts data access according to user role and visibility.

#### Tasks:
- **T3.1: Route Protection Middleware (`src/middleware.ts`)**:
  - Implement Next.js middleware using `@supabase/ssr` to read session cookies.
  - Redirect unauthenticated requests for `/`, `/projects/*`, `/activity`, `/knowledge`, `/settings` to `/login`.
  - Pass authenticated user identity and role to downstream Server Components via request headers.
- **T3.2: Login / Authentication Flow (`src/app/login/page.tsx`)**:
  - Build minimalist, secure email/password and magic link login page matching the Crab design tokens.
  - Handle authentication state, session cookie setting, and error banners.
- **T3.3: Row-Level Security Policies (`supabase/migrations/20261021000001_rls_policies.sql`)**:
  - Enable RLS on all 11 database tables.
  - `entries` policy: `visibility = 'private'` allows `SELECT`, `UPDATE`, `DELETE` **only** where `author_id = auth.uid()`.
  - `projects` policy: Access granted if `visibility = 'company'` or user exists in `project_members` or user role is `founder`.
  - `work_items` policy: Access inherited from project membership.
  - `audit_logs` policy: `INSERT` permitted for authenticated server actions; `UPDATE` and `DELETE` blocked for all roles.
- **T3.4: Automated Security Test Suite (`src/lib/security.test.ts`)**:
  - Implement integration tests executing queries against Supabase using different mock JWT tokens:
    - Test A: Unauthenticated client receives permission denied on all tables.
    - Test B: User 1 queries private note authored by User 2 $\rightarrow$ receives 0 rows.
    - Test C: User attempts direct SQL update on `audit_logs` $\rightarrow$ rejected by RLS.
    - Test D: Contributor attempts to modify project stage $\rightarrow$ rejected by policy.

#### Verification & Exit Gate 3:
- Automated security test suite passes 100%.
- Unauthenticated browser request to `/projects` immediately redirects to `/login`.
- RLS verified: private entries created by User A are completely invisible to User B.
- `audit_logs` table confirmed immutable (updates/deletions fail).

---

### Milestone 4: Persistent Core Workflows & Dynamic Health Engine

**Objective**: Connect the frontend UI components to persistent PostgreSQL storage via Next.js Server Actions, and deploy a centralized deterministic health calculation engine.

#### Tasks:
- **T4.1: Server Actions for Work Items (`src/actions/work-items.ts`)**:
  - `createWorkItem(data)`: Validates input with Zod, inserts row into `work_items`, revalidates project route.
  - `updateWorkItemStatus(id, status)`: Updates status, logs activity event, recalculates health.
  - `assignWorkItem(id, ownerId)`: Updates single DRI owner.
- **T4.2: Server Actions for Entries & Decisions (`src/actions/entries.ts`)**:
  - `createEntry(data)`: Handles notes, updates, and research memos.
  - `createDecision(data)`: Handles CDR creation with reversibility (Type 1 vs Type 2) and target review dates.
- **T4.3: Wire Workspace UI to Server Actions**:
  - In `src/components/projects/project-workspace.tsx`, replace `useState` task additions with `useTransition` and `createWorkItem`.
  - Replace static notes textarea with controlled form calling `createEntry`.
  - Wire status dropdowns in Task Table and Kanban board to `updateWorkItemStatus`.
- **T4.4: Centralized Deterministic Project Health Engine (`src/lib/health-engine.ts`)**:
  - Replace hardcoded `PROTOTYPE_PROJECT_HEALTH` with pure TypeScript function `calculateProjectHealth(project, workItems, metrics, activity)`.
  - Deterministic evaluation rules:
    - If any open item has `type === 'blocker'` or `status === 'blocked'` $\rightarrow$ status is `blocked`.
    - Else if any milestone has `due_date < now()` and `status != 'done'` $\rightarrow$ status is `at-risk`.
    - Else if any metric has `freshness === 'stale'` ($>14$ days without update) $\rightarrow$ status is `at-risk`.
    - Else if project has zero activity in $>30$ days $\rightarrow$ status is `unknown`.
    - Else if active tasks exist with no blockers $\rightarrow$ status is `on-track`.
  - Return human-readable `evidence: string[]` detailing the exact factors triggering the status.
- **T4.5: Wire Command Center & Projects Directory to Live Database**:
  - Update `src/app/page.tsx` and `src/app/projects/page.tsx` to fetch real rows from Supabase.
  - Compute portfolio attention counters dynamically from open blockers and approaching milestones.

#### Verification & Exit Gate 4:
- Creating a task in `/projects/[id]` persists to the database and survives page reload.
- Changing task status in Kanban board updates table view and database immediately.
- Adding a blocker task immediately shifts project health badge from `on-track` to `blocked` on both the workspace header and the Command Center dashboard.
- Zero reliance on `prototype-data.ts` in live execution paths.

---

### Milestone 5: Automated Regression & Integration Test Suite

**Objective**: Harden the codebase against regressions by establishing comprehensive unit, component, and Server Action test coverage.

#### Tasks:
- **T5.1: Health Engine Unit Tests (`src/lib/health-engine.test.ts`)**:
  - Test all permutation rules: blocker detection, overdue milestone detection, stale metric detection, healthy project state, unknown/inactive state.
  - Verify edge cases: missing data, null dates, empty work item arrays.
- **T5.2: Server Action Integration Tests (`src/actions/work-items.test.ts`)**:
  - Test task creation validation (reject empty title, invalid priority, invalid project ID).
  - Test single-threaded owner enforcement.
  - Test optimistic updates and revalidation triggers.
- **T5.3: UI Component Regression Tests (`src/components/dashboard/command-center.test.tsx`)**:
  - Verify `CommandCenter` renders dynamic attention counters accurately.
  - Verify `AttentionRow` renders blocker pills and milestone dates.
  - Verify `ProjectWorkspace` tab navigation preserves state across tab clicks.
- **T5.4: CI Pipeline Configuration (`.github/workflows/ci.yml`)**:
  - Configure GitHub Actions pipeline running:
    1. `npm run lint`
    2. `npx tsc --noEmit`
    3. `npm run test`
    4. `npm run build`

#### Verification & Exit Gate 5:
- Entire test suite passes in $< 10$ seconds.
- Test coverage on core business logic (`src/lib/`, `src/actions/`) exceeds 80%.
- CI pipeline completes cleanly with zero errors.

---

### Milestone 6: Hardening, Auditability, Setup & Readiness Assessment

**Objective**: Implement immutable audit logging, verify empty/error states, provide exhaustive setup documentation, and evaluate production readiness.

#### Tasks:
- **T6.1: Immutable Audit Logging Service (`src/lib/audit.ts`)**:
  - Automatically write audit records upon:
    - Project stage transition ($1 \rightarrow 7$).
    - Decision approval or status change.
    - Project member role assignment.
    - Blocker resolution.
  - Enforce that `audit_logs` writes cannot be rolled back or modified.
- **T6.2: Empty, Loading & Error State Verification**:
  - Verify accessible loading skeletons (`loading.tsx`) on `/`, `/projects`, `/projects/[id]`.
  - Verify descriptive empty states (`EmptyState`) for projects with zero tasks, zero decisions, or zero metrics.
  - Verify error boundaries (`error.tsx`) capture and display recoverable errors.
- **T6.3: Setup & Onboarding Documentation**:
  - Update `README.md` with exact local setup instructions, Node.js version requirements, Supabase CLI setup, migration commands, and testing instructions.
  - Document production deployment guidelines (environment variable configuration, database backup policy, and secrets management).
- **T6.4: Phase 1 Final Readiness Assessment**:
  - Conduct formal audit verification against all Phase 1 exit gates.
  - Compile final readiness briefing for the founder.

#### Verification & Exit Gate 6:
- Consequential governance actions generate verifiable rows in `audit_logs`.
- All pages render clean empty and loading states without console errors.
- `README.md` allows a fresh engineer to clone, configure, migrate, and run the platform in $< 10$ minutes.
- Formal Phase 1 exit sign-off recorded.

---

## 5. Explicit Exit Gates Summary

| Milestone | Exit Gate Criteria | Verification Command | Gate Status |
| :--- | :--- | :--- | :---: |
| **M1: Correctness** | Linter clean (0 errors, 0 warnings); TypeScript clean; zero 404 routes; zero browser prompts. | `npm run lint && npx tsc --noEmit && npm run test` | **READY FOR WORK** |
| **M2: Database** | PostgreSQL migrations execute cleanly; relational integrity verified; seed data loads; Zod env valid. | `npx supabase migration up && npx supabase db reset` | **BLOCKED ON M1** |
| **M3: Auth & Security** | Route protection active; RLS policies verified; automated security tests pass 100%. | `npm run test src/lib/security.test.ts` | **BLOCKED ON M2** |
| **M4: Workflows** | Data mutations persist to database; health calculated dynamically; zero prototype data in runtime. | `npm run build && npm run test` + manual workflow check | **BLOCKED ON M3** |
| **M5: Testing** | $>80\%$ logic coverage; all unit, component, action, and security tests pass in CI. | `npm run test:coverage && npm run build` | **BLOCKED ON M4** |
| **M6: Readiness** | Audit logging verified; empty/loading states verified; setup docs complete; ready for founder review. | Full verification run + checklist audit | **BLOCKED ON M5** |

---

## 6. Deferred Capabilities (Explicit Scope Boundaries)

To protect delivery velocity and engineering focus, the following capabilities are **strictly deferred** from Phase 1:

1. **AI Operations & Autonomous Agents**: Out of scope. No agentic evaluation, automated decision drafting, or synthetic intelligence.
2. **Semantic Vector Search (RAG)**: Out of scope. PostgreSQL full-text search (`tsvector`) will be deployed in Phase 2; vector databases are deferred.
3. **Third-Party OAuth Synchronization (Google Drive, Slack, Jira)**: Out of scope. Crab Designer Platform is the primary internal source of truth.
4. **Automated Multi-Venture Portfolio Financial Scenario Modeling**: Out of scope. Complex Monte Carlo or financial modeling is deferred to Phase 3.
5. **Realtime WebSocket Collaboration (Live Multi-Cursor Typing)**: Out of scope. Standard optimistic Server Actions with revalidation provide full operational responsiveness.

---

## 7. Known Risks, Technical Debt & Unresolved Decisions

1. **Supabase Provisioning Dependency**:
   - *Risk*: Implementation of Milestones 2–4 requires an active Supabase project (local Docker container or cloud instance).
   - *Mitigation*: Provide standard Supabase CLI configuration (`supabase/config.toml`) allowing fully offline local development via Docker.
2. **React 19 Server Components & Client Boundaries**:
   - *Risk*: Mixing client state with server component streaming can trigger hydration warnings if client wrappers are misplaced.
   - *Mitigation*: Keep page roots as Server Components fetching data; isolate interactive controls (forms, dialogs, tabs) into leaf Client Components (`"use client"`).
3. **Single-Threaded Ownership (DRI) Enforcement**:
   - *Risk*: Teams accustomed to shared or committee ownership may resist mandatory single `owner_id` constraints.
   - *Mitigation*: Strictly enforce single owner at the database constraint level while allowing multiple assignees in secondary contributor roles via `project_members`.
4. **Founder Sign-off Gate**:
   - *Requirement*: This roadmap is a technical plan. Execution of code modifications, migrations, or dependency changes requires explicit founder authorization before proceeding.
