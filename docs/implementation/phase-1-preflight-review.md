# Crab Designer Platform — Phase 1 Pre-Implementation Preflight Review

**Document Status:** Formal Architectural Preflight & Implementation Readiness Review  
**Version:** 1.0.0  
**Date:** October 2026  
**Auditor / Lead:** Staff Engineer & Technical Program Lead  
**Target Entity:** Crab Inc. / Crab Designer Platform (`crab-hq`)  
**Evaluation Result:** **`READY WITH CONDITIONS`**  
**Cross-References:**  
- [Phase 1 Authoritative Roadmap](docs/implementation/phase-1-authoritative-roadmap.md)
- [Phase 1 Dependency Matrix](docs/implementation/phase-1-dependency-matrix.md)
- [Phase 1 Progress Tracker](docs/implementation/phase-1-progress.md)

---

## 1. Verified Repository Facts & Ground Truth

The following parameters were independently verified against the physical files, package manifests, and runtime environment of `crab-hq`:

| Parameter | Observed & Verified Repository Fact | Supporting File Path |
| :--- | :--- | :--- |
| **Git Working Tree** | Branch `master`. Initial commit `7de9f41`. All prototype code exists as uncommitted working changes. No work will be overwritten or lost. | `crab-hq/.git` |
| **Installed Next.js Engine** | **Next.js 16.4.2 (App Router, Turbopack)**. React 19.3.0, TypeScript 5.x. | `crab-hq/package.json:27-29`, `crab-hq/node_modules/next/package.json:3` |
| **Routing Conventions** | 8 routes compiled: `/`, `/_not-found`, `/activity`, `/knowledge`, `/projects`, `/projects/[id]`, `/settings`. Zero API routes exist (`src/app/api` absent). | `crab-hq/src/app` |
| **Supabase Dependencies** | Installed in `node_modules`: `@supabase/supabase-js` (v2.118.0) and `@supabase/ssr` (v0.12.7). Zero clients initialized in `src/`. | `crab-hq/package.json:20-21`, `crab-hq/package-lock.json` |
| **Environment Configuration** | `.env.local.example` exists. `.env.local` is **absent**. Zero live credentials or active database connections exist in the workspace. | `crab-hq/.env.local.example` |
| **Static Data Mocking** | 100% of data rendered in the application originates from static arrays in `src/lib/prototype-data.ts`. | `crab-hq/src/lib/prototype-data.ts` |
| **Linter Status** | `npm run lint` fails with **14 problems (7 errors, 7 warnings)** due to React 19 compiler rules and an out-of-order callback reference. | `crab-hq/src/components/navigation/command-palette.tsx`, `crab-hq/src/app/settings/page.tsx` |
| **Compiler Status** | `npx tsc --noEmit` exits **0** (0 errors). `npm run build` exits **0** (Turbopack builds all pages). | Terminal execution log |
| **Automated Tests** | Zero test files exist. No test framework or test script configured in `package.json`. | `crab-hq/package.json:5-10` |
| **Interactive State Defects** | Task creation in `ProjectWorkspace` uses browser `window.prompt()` mutating local React `useState` only. Discarded on reload. | `crab-hq/src/components/projects/project-workspace.tsx:576–605` |
| **Navigation Link Defects** | Command Palette references `/notes/new`, `/updates/new`, `/work/new`. None exist in `src/app`, causing 404 errors. | `crab-hq/src/components/navigation/command-palette.tsx:85–108` |

---

## 2. Next.js 16.4.2 Authentication & Routing Architecture Review

Next.js 16 introduces breaking architectural changes from earlier Next.js versions. A review of `node_modules/next/dist/docs/` and `crab-hq/AGENTS.md` reveals critical guidance that must govern the Phase 1 implementation:

### 2.1 The `middleware.ts` Deprecation in Next.js 16
- **Documentation Evidence**: `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/middleware.md` explicitly specifies:
  > *"The `middleware.js` file convention has been **deprecated** in Next.js 16 and renamed to `proxy.js` (or `proxy.ts`). All functionality remains the same — only the file and export names have changed."*
- **Roadmap Correction**: Task `T3.1` in the implementation roadmap must target `src/proxy.ts` with export `export default async function proxy(req: NextRequest) { ... }`, rather than deprecated `middleware.ts`.

### 2.2 Optimistic Edge Proxy vs. Secure Data Access Layer (DAL)
- **Documentation Evidence**: `node_modules/next/dist/docs/01-app/02-guides/authentication.md:1020–1200` establishes that edge proxying should **only** perform optimistic checks (reading session cookies to redirect unauthenticated requests away from protected routes), and must **never** execute direct database queries to avoid latency on prefetched routes.
- **Mandatory Next.js 16 Architecture**:
  1. **Edge Proxy (`src/proxy.ts`)**: Fast, optimistic cookie inspection. Pre-filters unauthenticated traffic and redirects to `/login`.
  2. **Data Access Layer (`src/lib/dal.ts`)**: Implements `verifySession()` wrapped in React `cache()` with `import 'server-only'`. Performs secure database checks and user role resolution at the data source.
  3. **Data Transfer Objects (DTO)**: Server components call DAL functions that return strictly typed, least-privilege DTOs, preventing internal database columns (e.g., service tokens, audit internals) from leaking to client components.
  4. **Next.js 16 Error Conventions**: Leverage `unauthorized.tsx` and `forbidden.tsx` in `src/app` for idiomatic HTTP 401/403 boundary handling.

---

## 3. Supabase Client Architecture & Credential Boundary Review

To prevent credential leakage and enforce database integrity, the Supabase client architecture must strictly adhere to the following credential boundary rules:

### 3.1 Credential Boundary Matrix

| Client Type | Instantiation Module | Environment Variable Used | Permitted Context | Enforced Security Context |
| :--- | :--- | :--- | :--- | :--- |
| **Browser Client** | `src/lib/supabase/client.ts` | `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client Components (`"use client"`) only | Runs under public/anon role. Subject 100% to PostgreSQL Row-Level Security (RLS) via user's JWT cookie. |
| **Server Client (User Context)** | `src/lib/supabase/server.ts` | `NEXT_PUBLIC_SUPABASE_URL`<br>`NEXT_PUBLIC_SUPABASE_ANON_KEY` | Server Components, Server Actions (`"use server"`), DAL | Reads/writes HTTP-only cookies via `next/headers`. Runs strictly as the authenticated user (`auth.uid()`). Subject 100% to RLS. |
| **Admin Client (Elevated Context)** | `src/lib/supabase/admin.ts` | `NEXT_PUBLIC_SUPABASE_URL`<br>`SUPABASE_SERVICE_ROLE_KEY` | Explicit server-only utility modules (`import 'server-only'`) | **Bypasses RLS.** Strictly isolated. Never imported in client components, server actions, or page loaders. |

### 3.2 Explicit Justification of Elevated Server Operations
The service-role key (`SUPABASE_SERVICE_ROLE_KEY`) must **never** be used for ordinary application operations. It is strictly justified for three specific operations:
1. **Initial Seed & System User Provisioning**: Creating the default founder user and initial reference divisions during migration deployment (`supabase/seed.sql`).
2. **Immutable System Audit Log Ingestion**: Ensuring that `audit_logs` entries cannot be intercepted or modified by client manipulation.
3. **Scheduled Background Maintenance (Cron)**: Evaluating portfolio health and flagging stale metrics during unauthenticated cron runs (`/api/cron/daily-check`).

---

## 4. Minimum Viable Phase 1 Schema Review

The 11 database tables proposed in the Phase 1 roadmap were audited against Phase 1's minimum viable operational workflows. Every table is classified below:

| Table Name | Phase 1 Classification | Supporting Workflow | Operational Consequence if Deferred |
| :--- | :--- | :--- | :--- |
| **`companies`** | **Required by Specific Workflow** | Multi-venture organizational scoping; company-wide visibility. | Hardcoded company ID; impossible to isolate corporate assets if Crab Inc. provisions multiple subsidiaries. |
| **`users`** | **Required for Phase 1** | Single-Threaded Ownership (DRI); user roles (`founder`, `manager`, `member`); avatars. | Platform cannot attribute tasks or enforce ownership; RLS fails. |
| **`divisions`** | **Required by Specific Workflow** | Grouping ventures in `/projects` directory by operational division (Education, Tech, Marketplace). | Portfolio directory loses its primary visual hierarchy and renders as an unorganized flat list. |
| **`projects`** | **Required for Phase 1** | Core venture management; stage-gate tracking (Stages 1–7); project workspace canvas. | Core platform is non-functional. |
| **`project_members`** | **Required for Phase 1** | Enforcing project-level RLS visibility; contributor role delegation. | All projects would have to be globally public or strictly founder-only; team collaboration is broken. |
| **`work_items`** | **Required for Phase 1** | Task tracking; Kanban board; milestones; blocker escalation; health engine inputs. | Work management, task delivery, and automated health calculation are non-functional. |
| **`work_item_dependencies`** | **Required by Specific Workflow** | CAP-04 Cross-project dependencies; blocker propagation; cycle detection. | Dependencies remain unrendered in UI; critical path blocking relationships remain invisible. |
| **`entries`** | **Required for Phase 1** | Private founder notes; shared project updates; research memos; decisions. | Knowledge base, private note taking, and team updates are non-functional. |
| **`decisions`** | **Required by Specific Workflow** | CAP-03 Crab Decision Records (CDRs); Type 1 vs Type 2 reversibility; founder approvals. | Decisions remain untracked free-text cards without authorization audit trails. |
| **`metrics`** | **Deferrable (Minimal Phase 1)** | CAP-08 Controllable inputs/outputs; health engine stale metric checks. | **Can be implemented with minimal schema** (name, value, target, freshness) without historical timeseries (`metric_history` deferred to Phase 4). |
| **`audit_logs`** | **Required for Phase 1** | CAP-14 Tamper-evident audit logging; tracking stage transitions, decision signoffs, and role changes. | Complete lack of governance traceability; violates enterprise security audit standards. |

### Schema Unresolved Decisions (Pending Founder Input):
1. **`cycles` (Sprints / Cycles)**:
   - *Status*: **Unresolved pending founder decision**.
   - *Analysis*: In `src/types/index.ts`, `WorkItem` contains `cycleId: string | null` and `Project` contains `currentCycleId`. However, Phase 1 focuses on continuous Kanban/Table execution rather than complex cycle cadences.
   - *Recommendation*: Defer `cycles` table to Phase 2; allow `cycle_id` to remain an optional nullable column on `work_items` without foreign key enforcement in Phase 1.
2. **`ideas` (Stage 1 Inbox)**:
   - *Status*: Formally scheduled for Phase 2 (`ITEM-P1-01`). In Phase 1, project concepts enter directly at `stage = 1` in `projects`.

---

## 5. Project Health Rules: Mechanics vs. Policy Thresholds

The project health engine must clearly decouple **deterministic calculation mechanics** from **subjective policy thresholds**. The policy thresholds below require explicit founder confirmation:

```
┌────────────────────────────────────────────────────────────────────────┐
│                   DETERMINISTIC CALCULATION MECHANICS                  │
│                   (Fixed Code Logic in health-engine.ts)               │
│                                                                        │
│ 1. Scan work_items where status = 'blocked' or type = 'blocker'        │
│ 2. Scan milestones where status != 'done' and dueDate < today          │
│ 3. Scan metrics where lastUpdatedAt < (today - threshold)              │
│ 4. Scan activity_events where timestamp < (today - threshold)          │
│ 5. Compile human-readable evidence strings into ProjectHealth.evidence │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Evaluated against
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     POLICY THRESHOLDS (FOUNDER APPROVAL)               │
│                     (Configurable Constants in health-rules.ts)        │
│                                                                        │
│ Threshold 1: Overdue milestone grace period   ──► [Default: > 3 days]  │
│ Threshold 2: Metric staleness duration        ──► [Default: > 14 days] │
│ Threshold 3: Inactive project stale threshold ──► [Default: > 30 days] │
│ Threshold 4: Team member task overload cap    ──► [Default: > 5 tasks] │
│ Threshold 5: Blocker severity scope           ──► [Default: ANY blocker│
│                                                   degrades to Blocked] │
└────────────────────────────────────────────────────────────────────────┘
```

### Policy Thresholds Flagged for Founder Decision:

1. **Overdue Milestone Grace Period**:
   - *Proposed Default*: Milestone is flagged as `overdue` and project degrades to `at-risk` if incomplete **$> 3$ calendar days** past `dueDate`.
   - *Founder Decision*: Confirm whether grace period should be 0 days (strict), 3 days, or 7 days.
2. **Metric Staleness Duration**:
   - *Proposed Default*: Metric marked `stale` and project degrades to `at-risk` if unupdated for **$> 14$ calendar days**.
   - *Founder Decision*: Confirm whether 14 days is appropriate for early-stage ventures or should vary by metric frequency (e.g., weekly vs monthly).
3. **Inactive Project Threshold**:
   - *Proposed Default*: Project status marked `unknown` if zero activity events are logged in **$> 30$ calendar days**.
   - *Founder Decision*: Confirm whether 30 days of inactivity indicates abandonment.
4. **Blocker Severity Scope**:
   - *Proposed Default*: Does **any** task marked `status === 'blocked'` degrade the entire project to `blocked`, or only tasks with `priority === 'urgent'` or `type === 'blocker'`?
   - *Recommendation*: Only tasks with `type === 'blocker'` or `priority === 'urgent'` should trigger full project `blocked` status; ordinary tasks with `priority === 'medium'` or `low` should trigger `at-risk`.

---

## 6. Canonical Documentation Hierarchy

To eliminate contradictory sources of truth across duplicate directories, the following canonical document hierarchy is established:

```
.\
│
├── crab-hq\docs\                               <── CANONICAL SOURCE OF TRUTH
│   ├── audits\
│   │   ├── crab-non-ai-capability-gap-audit.md  (Exhaustive 17-capability audit)
│   │   ├── crab-non-ai-implementation-backlog.md(Master backlog)
│   │   └── crab-non-ai-audit-verification.md   (Physical verification log)
│   └── implementation\
│       ├── phase-1-authoritative-roadmap.md     (6-milestone technical roadmap)
│       ├── phase-1-dependency-matrix.md         (24-task dependency matrix)
│       ├── phase-1-progress.md                  (Progress tracking dashboard)
│       └── phase-1-preflight-review.md          (This preflight review document)
│
└── docs\                                       <── WORKSPACE NAVIGATION POINTERS
    ├── audits\                                  (Relative markdown link pointers)
    └── implementation\                          (Relative markdown link pointers)
```

**Recommendation**: All future documentation edits must occur within `crab-hq/docs/`. The root `docs/` folder must contain only lightweight relative markdown pointers. No files need to be deleted.

---

## 7. Review of 24-Task Dependency Matrix & Required Corrections

A detailed review of the 24 tasks in `phase-1-dependency-matrix.md` identified three required corrections:

### Correction 1: Update Task `T3.1` to Next.js 16 Proxy Convention
- **Issue**: `T3.1` specified `src/middleware.ts`. Next.js 16 deprecates `middleware.ts` in favor of `src/proxy.ts`.
- **Correction**: Update `T3.1` title to *"Edge Route Protection Proxy (`src/proxy.ts`)"* and pair it with `src/lib/dal.ts` for secure server-side session verification.

### Correction 2: Advance Health Engine Logic (`T4.4`) to Parallel Workstream
- **Issue**: In the original matrix, `T4.4` (Health Calculation Engine) was placed in Milestone 4 blocked behind Milestone 3 (Authentication).
- **Correction**: `calculateProjectHealth()` is a **pure TypeScript function** that has zero database or authentication dependencies. `T4.4` can safely be developed and unit-tested (`T5.1`) in parallel during Milestone 1 or 2, accelerating the critical path.

### Correction 3: Explicit RLS Security Testing Gate
- **Issue**: In the original matrix, security testing (`T3.4`) was listed as an internal M3 task, but its blocking relationship on Milestone 4 workflow integration was not strictly gated.
- **Correction**: Formally enforce that Milestone 4 Server Actions (`T4.1`, `T4.2`) are **strictly blocked** until `T3.4` automated security tests pass with 100% success on negative authorization tests.

---

## 8. Final Pre-Implementation Evaluation

### Evaluation Status: **`READY WITH CONDITIONS`**

#### Justification:
- **Milestone 1 is 100% READY TO START**: All four Milestone 1 tasks (`T1.1` ESLint fixes, `T1.2` Command Palette 404 route fixes, `T1.3` task creation modal dialog, `T1.4` Vitest test harness setup) are local code modifications that have **zero external dependencies** and require no database provisioning.
- **Milestones 2–6 are CONDITIONED on Two Prerequisites**:
  1. **Supabase Environment Provisioning**: Provisioning a local Docker or cloud Supabase instance and configuring `.env.local` with valid URL and anon keys before beginning Milestone 2 (`T2.1`).
  2. **Founder Threshold Approvals**: Confirming the four project health policy thresholds before finalizing Milestone 4 (`T4.4`).

---

## 9. Exact Commands & Prerequisites to Start Milestone 1 Safely

Milestone 1 can begin immediately upon authorization.

### Safe Execution Sequence for Milestone 1:

1. **Step 1: Install Vitest & Testing Libraries (`T1.4`)**:
   ```powershell
   cd "crab-hq"
   npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
   ```
2. **Step 2: Fix ESLint React 19 Compiler Violations (`T1.1`)**:
   - Refactor `src/app/settings/page.tsx` to use lazy initial state for theme/transparency.
   - Refactor `src/components/navigation/command-palette.tsx` to reorder `executeCommand` callback before keyboard listeners and remove synchronous `setState` in `useEffect`.
   - Remove unused imports in `project-workspace.tsx`, `primitives.tsx`, and `app-shell.tsx`.
3. **Step 3: Fix 404 Navigation Links in Command Palette (`T1.2`)**:
   - Update `command-palette.tsx` to replace `href: "/notes/new"` with modal action triggers.
4. **Step 4: Replace `window.prompt()` in Project Workspace (`T1.3`)**:
   - In `project-workspace.tsx`, implement a controlled Task Creation Dialog with accessible form inputs.
5. **Step 5: Verify Milestone 1 Exit Gate**:
   ```powershell
   npm run lint
   npx tsc --noEmit
   npm run test
   ```
   *Expected Result*: `npm run lint` exits with code 0 (zero errors, zero warnings); `tsc` exits 0; `vitest` passes smoke tests.
