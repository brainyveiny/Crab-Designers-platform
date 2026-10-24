# Crab Designer Platform — Non-AI Implementation Backlog

**Document Status:** Actionable Implementation Backlog & Engineering Roadmap  
**Version:** 1.0.0  
**Date:** October 2026  
**Auditor:** Principal Enterprise Architect  
**Target Entity:** Crab Inc. / Crab Designer Platform (`crab-hq`)  
**Scope:** Prioritized, implementation-ready non-AI engineering tickets with acceptance criteria, test plans, and security considerations.

---

## Overview & Execution Strategy

This backlog operationalizes the findings of the **Crab Designer Platform Non-AI Capability Gap Audit**. Every backlog item is structured with explicit problem statements, file references, acceptance criteria, test plans, and definitions of done to enable immediate engineering execution upon founder approval.

### Phase Progression
- **Phase 1: Foundation, Correctness & Reliability (P0)** — Establish database persistence, authentication, RLS security, resolve ESLint compiler errors, fix dead routes, and set up automated tests.
- **Phase 2: Portfolio, Ideas & Decision Governance (P1)** — Build the Idea Inbox, 7-stage venture lifecycle gates, Crab Decision Record (CDR) queue, and structured hypothesis tracking.
- **Phase 3: Dependencies, Search & Explainable Health (P1)** — Wire cross-project dependencies, implement PostgreSQL full-text search, and deploy a deterministic health engine.
- **Phase 4: Outcomes, Workload & Knowledge Playbooks (P2)** — Implement metric variance tracking, workload views, reusable playbooks, and venture archival workflows.
- **Phase 5: Integrations & Rule-Based Automation (P2)** — Build GitHub software traceability, automation execution logging, and audit history.

---

# Phase 1: Foundation, Correctness & Reliability (P0)

### ITEM-P0-01: Fix ESLint React 19 Compiler Violations & Variable Ordering
- **Identifier**: `ITEM-P0-01`
- **Title**: Resolve React 19 Compiler ESLint Errors in Settings and Command Palette
- **Problem Statement**: `npm run lint` fails with 14 problems (7 errors, 7 warnings), blocking automated CI checks and risking component re-render thrashing.
- **Current Behavior**:
  - `command-palette.tsx:168`: `executeCommand` is accessed before it is declared (`react-hooks/immutability`).
  - `command-palette.tsx:149,191`: `setQuery` and `setSelectedIndex` are invoked synchronously inside `useEffect` bodies (`react-hooks/set-state-in-effect`).
  - `settings/page.tsx:23`: `setTheme`, `setReduceTransparency`, and `setReduceMotion` are called synchronously inside `useEffect` (`react-hooks/set-state-in-effect`).
  - Unused variable warnings across 4 files.
- **Desired Behavior**: `npm run lint` exits with code 0. State initialization from `localStorage` uses lazy initial state functions or `useSyncExternalStore`. `executeCommand` is defined before usage.
- **Priority**: **P0**
- **Dependencies**: None.
- **Relevant Files**:
  - `src/components/navigation/command-palette.tsx`
  - `src/app/settings/page.tsx`
  - `src/components/projects/project-workspace.tsx`
  - `src/components/shell/app-shell.tsx`
  - `src/components/ui/primitives.tsx`
- **Acceptance Criteria**:
  1. Running `npm run lint` completes with zero errors and zero warnings.
  2. The command palette opens, resets query, and executes commands without React compiler warnings in the console.
  3. Settings page loads theme and transparency preferences from `localStorage` without hydration mismatches.
- **Test Plan**: Run `npm run lint` in terminal; run `npx tsc --noEmit`; verify in browser that opening `⌘K` and toggling theme in `/settings` works cleanly.
- **Security Considerations**: None.
- **Definition of Done**: Clean linter run in CI; no console warnings during theme switching or palette usage.

---

### ITEM-P0-02: Fix Command Palette Dead Routes & Action Handlers
- **Identifier**: `ITEM-P0-02`
- **Title**: Replace Dead Palette Routes (`/notes/new`, `/updates/new`, `/work/new`) with Creation Modals
- **Problem Statement**: Users selecting quick actions in the Command Palette (`⌘K`) encounter Next.js 404 Not Found error pages because the target routes do not exist.
- **Current Behavior**: `command-palette.tsx` defines static items with `href: "/notes/new"`, `href: "/updates/new"`, and `href: "/work/new"`, triggering 404 errors.
- **Desired Behavior**: Quick actions open lightweight creation dialogs directly over the current view, allowing immediate capture of notes, updates, or work items without losing context.
- **Priority**: **P0**
- **Dependencies**: `ITEM-P0-01`
- **Relevant Files**:
  - `src/components/navigation/command-palette.tsx`
  - `src/components/shell/app-shell.tsx`
  - `src/components/ui/primitives.tsx`
- **Acceptance Criteria**:
  1. Selecting "New Private Note" in `⌘K` opens a Note Creation Dialog.
  2. Selecting "New Shared Update" opens an Update Broadcast Dialog.
  3. Selecting "New Work Item" opens a Task Creation Dialog.
  4. Zero routes in `command-palette.tsx` return 404 errors.
- **Test Plan**: Open `⌘K`, navigate through each creation command via keyboard and enter key, verify modal opens and focus is trapped correctly.
- **Security Considerations**: Ensure note dialog defaults visibility to `private`.
- **Definition of Done**: All commands in palette execute functional actions; zero dead links.

---

### ITEM-P0-03: Supabase Client Setup, PostgreSQL Migrations & Core Schema
- **Identifier**: `ITEM-P0-03`
- **Title**: Initialize Supabase Client and Establish Core Relational Database Tables
- **Problem Statement**: All application data is currently hardcoded in `src/lib/prototype-data.ts`. User modifications are ephemeral and vanish upon browser refresh.
- **Current Behavior**: Application reads static arrays (`PROTOTYPE_PROJECTS`, `PROTOTYPE_WORK_ITEMS`, etc.). No database tables or migrations exist.
- **Desired Behavior**: Core schema is deployed in PostgreSQL via Supabase migrations. Server-side Supabase client (`@supabase/ssr`) is configured. Entities persist across sessions.
- **Priority**: **P0**
- **Dependencies**: None.
- **Relevant Files**:
  - `src/lib/supabase/client.ts` (browser client)
  - `src/lib/supabase/server.ts` (server client with cookies)
  - `supabase/migrations/20261021000000_core_schema.sql`
  - `.env.local.example`, `.env.local`
- **Acceptance Criteria**:
  1. Tables created: `divisions`, `projects`, `project_members`, `work_items`, `entries`, `metrics`, `activity_events`, `audit_logs`.
  2. Foreign keys and cascade constraints properly configured.
  3. Proper indexes created on `project_id`, `owner_id`, `status`, and `due_date`.
  4. Environment variables for Supabase URL and anon key validated via Zod schema.
- **Test Plan**: Execute migration against local/staging Supabase instance; run seed script; verify row counts in database table view.
- **Security Considerations**: Never commit `.env.local` to git; enforce `service_role` key isolation on server side only.
- **Definition of Done**: Schema migration applied cleanly; TypeScript database types generated from schema; prototype data imported as initial seed.

---

### ITEM-P0-04: Server-Side Authentication & Row-Level Security (RLS) Enforcement
- **Identifier**: `ITEM-P0-04`
- **Title**: Implement Route Protection Middleware and PostgreSQL Row-Level Security (RLS)
- **Problem Statement**: Zero server-side security exists. Any unauthenticated visitor can access private notes and confidential company projects.
- **Current Behavior**: Application renders mock data unconditionally. No session check occurs.
- **Desired Behavior**: Unauthenticated requests redirect to `/login`. Supabase RLS policies restrict private notes strictly to the author, project items to project members, and company items to authenticated organization members.
- **Priority**: **P0**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/middleware.ts`
  - `src/app/login/page.tsx`
  - `supabase/migrations/20261021000001_rls_policies.sql`
- **Acceptance Criteria**:
  1. `src/middleware.ts` validates session cookies on all protected routes (`/`, `/projects/*`, `/activity`, `/knowledge`, `/settings`).
  2. RLS policy on `entries` restricts `visibility = 'private'` rows strictly to `author_id = auth.uid()`.
  3. RLS policy on `projects` permits access if `visibility = 'company'` or user is a record in `project_members`.
  4. Unauthenticated users cannot bypass protection via direct API or server action calls.
- **Test Plan**: Test querying private note with User A and User B session tokens; verify User B receives 0 rows. Test unauthenticated request to `/projects`; verify redirect to `/login`.
- **Security Considerations**: Enforce principle of least privilege; deny all by default before applying specific permissive policies.
- **Definition of Done**: RLS active and verified on 100% of tables; automated route protection middleware active.

---

### ITEM-P0-05: Automated Testing Harness Setup (Vitest + React Testing Library)
- **Identifier**: `ITEM-P0-05`
- **Title**: Setup Vitest, React Testing Library, and Smoke Test Suite
- **Problem Statement**: The repository contains zero automated test files, making code changes prone to regression.
- **Current Behavior**: No `test` script exists in `package.json`. No test infrastructure installed.
- **Desired Behavior**: Developer can run `npm run test` to execute fast unit and component integration tests.
- **Priority**: **P0**
- **Dependencies**: `ITEM-P0-01`
- **Relevant Files**:
  - `package.json`
  - `vitest.config.ts`
  - `src/lib/utils.test.ts`
  - `src/components/ui/primitives.test.tsx`
  - `src/components/dashboard/command-center.test.tsx`
- **Acceptance Criteria**:
  1. `npm run test` runs Vitest and passes cleanly.
  2. Unit tests verify date utilities, compact number formatting, and class merger in `utils.ts`.
  3. Component test verifies `HealthIndicator` renders appropriate styles for all 4 health states.
  4. Component test verifies `AttentionRow` displays blocker and milestone pills correctly.
- **Test Plan**: Execute `npm run test` in terminal; verify 100% pass rate.
- **Security Considerations**: None.
- **Definition of Done**: Vitest configured; initial test suite passing in $< 3$ seconds.

---

# Phase 2: Portfolio, Ideas & Decision Governance (P1)

### ITEM-P1-01: Unified Idea Inbox & Triage System (Stage 1 Intake)
- **Identifier**: `ITEM-P1-01`
- **Title**: Build Dedicated Idea Inbox with 1-Click Conversion to Stage 1 Project
- **Problem Statement**: Exploratory venture ideas have no structured intake or triage home, leading to lost concepts or premature coding.
- **Current Behavior**: No idea entity or inbox view exists.
- **Desired Behavior**: A dedicated `/ideas` route allows rapid capture of ideas with fields: Title, Problem, Target Market, Opportunity, Source. Ideas can be triaged (Investigate, Defer, Reject, Accept). Accepting an idea converts it into a Stage 1 Project while preserving provenance.
- **Priority**: **P1**
- **Dependencies**: `ITEM-P0-03`, `ITEM-P0-04`
- **Relevant Files**:
  - `src/types/index.ts`
  - `src/app/ideas/page.tsx`
  - `src/components/ideas/idea-inbox.tsx`
  - `src/components/navigation/sidebar.tsx`
  - `supabase/migrations/20261021000002_ideas_schema.sql`
- **Acceptance Criteria**:
  1. `ideas` table exists with status (`inbox`, `investigating`, `deferred`, `rejected`, `accepted`).
  2. Idea capture form saves record to Supabase.
  3. "Convert to Project" button creates a new `projects` row with `stage = 1`, copying problem and opportunity descriptions, and marks idea as `accepted` with `converted_project_id`.
  4. Rejection requires a mandatory reason field to preserve organizational memory.
- **Test Plan**: Create idea; change status to rejected with reason; create second idea; click convert to project; verify new project appears in `/projects` with linked idea reference.
- **Security Considerations**: Ideas default to company visibility unless marked confidential.
- **Definition of Done**: `/ideas` route live, fully wired to database, with 1-click project promotion working end-to-end.

---

### ITEM-P1-02: 7-Stage Venture Lifecycle & Stage-Gate Enforcement
- **Identifier**: `ITEM-P1-02`
- **Title**: Implement 7-Stage Venture Lifecycle Model with Evidence Gate Validation
- **Problem Statement**: Projects lack structured lifecycle gates; experimental concepts can be treated as active ventures without meeting validation evidence requirements.
- **Current Behavior**: `ProjectStatus` is a flat 5-value enum (`planning`, `active`, `paused`, `completed`, `archived`).
- **Desired Behavior**: Projects track numerical stages:
  - Stage 1: Thesis & Concept Definition
  - Stage 2: Customer Discovery & Problem Validation
  - Stage 3: Technical Spikes & Feasibility Prototyping
  - Stage 4: Minimum Viable Product (Alpha/Beta)
  - Stage 5: Commercialization & Repeatable Value
  - Stage 6: Scaling & Operational Optimization
  - Stage 7: Maturity, Spinoff, or Controlled Retirement
  Advancement requires checking mandatory evidence criteria.
- **Priority**: **P1**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/types/index.ts`
  - `src/components/projects/stage-gate-indicator.tsx`
  - `src/components/projects/project-workspace.tsx`
  - `src/lib/stage-gate-rules.ts`
- **Acceptance Criteria**:
  1. `projects` table stores `stage (1–7)` alongside operational status (`active`, `paused`, `archived`).
  2. Project workspace displays an interactive 7-stage progress bar.
  3. Attempting to advance from Stage 2 to Stage 3 checks for linked PR/FAQ or customer validation entry.
  4. Only users with role `founder` or `manager` can authorize stage transitions.
- **Test Plan**: Create project in Stage 1; attempt to advance without required fields; verify validation error; provide required research link; verify stage advances cleanly.
- **Security Considerations**: Stage transitions must be validated on the server via Server Action.
- **Definition of Done**: Stage-gate component rendered in project header; server action enforces transition validation rules.

---

### ITEM-P1-03: Crab Decision Records (CDR) & Approval Queue
- **Identifier**: `ITEM-P1-03`
- **Title**: Construct Standardized Crab Decision Record (CDR) System with Reversibility
- **Problem Statement**: Strategic decisions are debated repeatedly because context, reversibility, assumptions, and authorized approvals are not systematically recorded.
- **Current Behavior**: Decisions are basic unstructured text cards. No approval workflow exists. "Log Decision" button in Command Center links to an empty static page.
- **Desired Behavior**: Standardized CDR workflow with fields:
  - Reversibility: Type 1 (One-Way Door, requires founder signoff) vs Type 2 (Two-Way Door, DRI delegable).
  - Status: `draft` $\rightarrow$ `proposed` $\rightarrow$ `approved` / `rejected` / `superseded`.
  - Context, Trade-offs Considered, Assumption Invalidation Triggers, and Review Date.
  - Pending approval queue highlighted on Command Center.
- **Priority**: **P1**
- **Dependencies**: `ITEM-P0-03`, `ITEM-P0-04`
- **Relevant Files**:
  - `src/types/index.ts`
  - `src/app/knowledge/page.tsx`
  - `src/components/decisions/decision-modal.tsx`
  - `src/components/dashboard/command-center.tsx`
  - `supabase/migrations/20261021000003_decisions_schema.sql`
- **Acceptance Criteria**:
  1. Dedicated `decisions` table with reversibility and approval fields.
  2. "Log Decision" button opens CDR creation modal with Type 1 / Type 2 selector.
  3. Type 1 decisions require founder approval; pending approvals appear in Command Center "Needs Attention" queue.
  4. Approving a decision can optionally generate follow-up work items in the target project.
- **Test Plan**: Log Type 1 decision as manager; verify appears in founder approval queue; approve as founder; verify state transitions to `approved` and timestamp is recorded.
- **Security Considerations**: Non-founders cannot approve Type 1 decisions.
- **Definition of Done**: CDR creation, approval workflow, and dashboard exception queue operational end-to-end.

---

### ITEM-P1-04: Structured Hypothesis & Experiment Tracking Extension
- **Identifier**: `ITEM-P1-04`
- **Title**: Extend Research Module with Structured Hypothesis Testing Schema
- **Problem Statement**: Technical spikes and market experiments lack structured success criteria, making stage-gate exit validation ambiguous.
- **Current Behavior**: Research tab shows generic unstructured text documents.
- **Desired Behavior**: When creating an entry of type `research`, users can designate it as an `experiment`, capturing: Core Assumption, Test Method, Success Metric, Target Value, Observed Value, and Resulting Decision.
- **Priority**: **P1**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/types/index.ts`
  - `src/components/projects/project-workspace.tsx`
  - `src/components/research/experiment-card.tsx`
- **Acceptance Criteria**:
  1. Research tab supports filtering between general memos and structured experiments.
  2. Experiment card displays pill for outcome: `validated`, `invalidated`, or `inconclusive`.
  3. Structured fields persist to PostgreSQL database.
- **Test Plan**: Create experiment with assumption and target threshold; record results; verify card displays colored outcome badge and appears in project overview.
- **Security Considerations**: None.
- **Definition of Done**: Experiment creation and rendering operational in project Research tab.

---

# Phase 3: Dependencies, Search & Explainable Health (P1)

### ITEM-P1-05: Cross-Project Dependency Model & Visualization
- **Identifier**: `ITEM-P1-05`
- **Title**: Wire Cross-Project Dependencies into Work Views with Blocker Warnings
- **Problem Statement**: Task dependencies exist in the data model (`dependencyIds`) but are completely invisible in the UI, causing teams to miss critical path delays.
- **Current Behavior**: Task table and Kanban board do not display dependencies.
- **Desired Behavior**:
  1. Task table and Kanban cards display a dependency badge (e.g., "Blocked by #002" or "Blocks 2 items").
  2. Clicking badge highlights the blocking item.
  3. If a blocking item becomes overdue, downstream items automatically flag a warning icon.
  4. Dependency selector in task editing flow prevents circular selections.
- **Priority**: **P1**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/components/projects/project-workspace.tsx`
  - `src/components/ui/primitives.tsx`
  - `src/lib/dependency-graph.ts`
- **Acceptance Criteria**:
  1. Task table shows "Dependencies" column with interactive badges.
  2. Kanban cards display red blocker indicator when an upstream dependency is incomplete.
  3. Circular dependencies (A blocks B, B blocks A) are rejected with a user-facing error message.
- **Test Plan**: Link Task B to depend on Task A; verify badge on Task B; mark Task A blocked; verify Task B shows warning; attempt to link Task A to depend on Task B; verify circularity rejection.
- **Security Considerations**: Ensure user cannot view details of dependencies belonging to projects they are not authorized to view.
- **Definition of Done**: Dependency badges, blocker propagation, and cycle prevention active in table and kanban views.

---

### ITEM-P1-06: Unified Company-Wide Search Engine (PostgreSQL Full-Text)
- **Identifier**: `ITEM-P1-06`
- **Title**: Implement Unified PostgreSQL Full-Text Search Across Projects, Tasks, and Knowledge
- **Problem Statement**: The current Command Palette only matches static route names and project titles. Users cannot search tasks, decisions, notes, or research.
- **Current Behavior**: Command palette searches hardcoded client array.
- **Desired Behavior**: Typing in `⌘K` queries a unified PostgreSQL `tsvector` index returning grouped results: Projects, Work Items, Decisions, Research, and Activity, respecting user permissions.
- **Priority**: **P1**
- **Dependencies**: `ITEM-P0-03`, `ITEM-P0-04`
- **Relevant Files**:
  - `src/components/navigation/command-palette.tsx`
  - `src/app/api/search/route.ts` or Server Action
  - `supabase/migrations/20261021000004_fulltext_search.sql`
- **Acceptance Criteria**:
  1. Database migration adds generated `tsvector` columns and GIN indexes across searchable tables.
  2. Search debounces input by 200ms and queries server-side search endpoint.
  3. Results are categorized with icons (Folders for Projects, CheckSquare for Tasks, Target for Decisions).
  4. Selecting a result navigates directly to the target item.
  5. Private notes of other users never appear in search results.
- **Test Plan**: Search for a specific word inside a task description; verify task appears in results; search for private note as second user; verify note does not appear.
- **Security Considerations**: All search queries must enforce user session RLS filters.
- **Definition of Done**: Server-side full-text search integrated into `⌘K` with permission isolation.

---

### ITEM-P1-07: Centralized Explainable Health Calculation Engine
- **Identifier**: `ITEM-P1-07`
- **Title**: Replace Hardcoded Health Data with Centralized Deterministic Calculation Engine
- **Problem Statement**: Project health indicators are hardcoded in `prototype-data.ts`. Projects with real blockers or overdue milestones do not dynamically reflect risk.
- **Current Behavior**: Health is a static mock object.
- **Desired Behavior**: A deterministic TypeScript engine `calculateProjectHealth()` evaluates live project data and computes:
  - `overallStatus`: `on-track` | `at-risk` | `blocked` | `unknown`
  - `evidence`: Array of human-readable bullet points explaining the status calculation.
  - Centralized rules:
    - Sev-1 blocker present $\rightarrow$ `blocked`
    - Overdue milestone $>3$ days or stale metric $>14$ days $\rightarrow$ `at-risk`
    - Inactive $>30$ days or zero work items $\rightarrow$ `unknown`
    - Active items and zero overdue/blockers $\rightarrow$ `on-track`
- **Priority**: **P0**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/lib/health-engine.ts`
  - `src/lib/health-engine.test.ts`
  - `src/components/dashboard/command-center.tsx`
  - `src/components/projects/project-workspace.tsx`
- **Acceptance Criteria**:
  1. `calculateProjectHealth()` is a pure function covered by 100% unit test coverage.
  2. Adding an overdue milestone immediately changes project health to `at-risk` with explicit evidence string.
  3. Adding a blocker item immediately changes health to `blocked`.
  4. All components consume health dynamically from this central engine.
- **Test Plan**: Unit test all permutation rules; verify Command Center updates health badge when task status changes to blocked in workspace.
- **Security Considerations**: None.
- **Definition of Done**: Zero hardcoded health strings; dynamic health calculation active across all views.

---

# Phase 4: Outcomes, Workload & Knowledge Playbooks (P2)

### ITEM-P2-01: Metric Variance Tracking (Baselines & Sparklines)
- **Identifier**: `ITEM-P2-01`
- **Title**: Implement Metric Baselines, Historical Values, and Variance Tracking
- **Problem Statement**: Metrics are static snapshots lacking historical baselines, preventing measurement of actual progress or ROI.
- **Current Behavior**: Metrics show single value and target.
- **Desired Behavior**: Metrics record initial `baselineValue`, target value, current value, and timestamped log of historical updates. Displays percentage progress toward target.
- **Priority**: **P2**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/types/index.ts`
  - `src/components/projects/project-workspace.tsx`
  - `supabase/migrations/20261021000005_metric_history.sql`
- **Acceptance Criteria**:
  1. User can log a new data point for an existing metric with timestamp and source note.
  2. Metric card renders progress bar: $\frac{\text{Current} - \text{Baseline}}{\text{Target} - \text{Baseline}} \times 100$.
  3. Stale metrics ($>14$ days without update) render yellow indicator.
- **Test Plan**: Create metric with baseline 10, target 100, current 55; verify 50% progress displays; update current to 100; verify 100% complete indicator.
- **Security Considerations**: None.
- **Definition of Done**: Metric update modal and historical logging active.

---

### ITEM-P2-02: Founder Resource & Attention Allocation View
- **Identifier**: `ITEM-P2-02`
- **Title**: Build Multi-Venture Workload & Commitment Map for Founder Oversight
- **Problem Statement**: Founder cannot see how engineering attention is distributed across ventures or detect overloaded team members.
- **Current Behavior**: Work items can be assigned to owners, but no aggregated capacity view exists.
- **Desired Behavior**: A lightweight "People & Commitments" view under Settings or Command Center grouping active work items and decisions by assignee across all ventures. Highlights team members with $>5$ active tasks.
- **Priority**: **P2**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/components/dashboard/command-center.tsx`
  - `src/app/people/page.tsx`
- **Acceptance Criteria**:
  1. View lists all active team members with counts of active tasks, blocked items, and overdue deliverables.
  2. Overload badge displays when active tasks exceed 5.
  3. Clicking a team member filters the cross-venture task list to their commitments.
- **Test Plan**: Assign 6 tasks across 2 projects to a user; verify overload flag triggers; complete 2 tasks; verify overload flag clears.
- **Security Considerations**: Only visible to users with role `founder` or `manager`.
- **Definition of Done**: Cross-venture workload dashboard operational.

---

### ITEM-P2-03: Reusable Operating Playbooks & Template Instantiation
- **Identifier**: `ITEM-P2-03`
- **Title**: Implement Reusable Operating Playbook Library & 1-Click Checklist Generator
- **Problem Statement**: Best-practice workflows (Amazon PR/FAQ, Project Kickoff, Postmortem) exist only in markdown files and are not embedded into platform operations.
- **Current Behavior**: No template mechanism exists.
- **Desired Behavior**: A template selector allows 1-click instantiation of:
  - Working Backwards PR/FAQ Document (into project Research tab).
  - Product Launch Checklist (generating 8 pre-seeded milestone tasks).
  - Incident Postmortem / 5 Whys (into project Decisions tab).
- **Priority**: **P2**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/lib/playbooks.ts`
  - `src/components/projects/playbook-modal.tsx`
- **Acceptance Criteria**:
  1. "Apply Playbook" button in Project Workspace header.
  2. Selecting "Product Launch" creates pre-defined milestone deliverables in the Tasks table.
  3. Selecting "PR/FAQ" creates a formatted document template in the Research tab.
- **Test Plan**: Open new project; apply "Product Launch" playbook; verify standard launch tasks appear in To Do column.
- **Security Considerations**: None.
- **Definition of Done**: Playbook library active with at least 3 standard templates.

---

### ITEM-P2-04: Structured Venture Archival & Postmortem Protocol
- **Identifier**: `ITEM-P2-04`
- **Title**: Build Structured Project Archival Workflow with Mandatory Lessons Learned
- **Problem Statement**: Retiring or pausing a venture is unstructured; assets and learnings are lost when a project ceases active development.
- **Current Behavior**: Project status can only be toggled in prototype data.
- **Desired Behavior**: "Archive Project" action triggers a structured modal requiring:
  - Reason for Archival (`market_invalidation`, `completed`, `merged`, `defunded`).
  - Summary of Lessons Learned.
  - Confirmation of open task reassignment or cancellation.
  - Archived projects move to an "Archived" section in the portfolio view.
- **Priority**: **P2**
- **Dependencies**: `ITEM-P0-03`
- **Relevant Files**:
  - `src/components/projects/archive-modal.tsx`
  - `src/app/projects/page.tsx`
- **Acceptance Criteria**:
  1. Archiving requires typing confirmation and providing closure rationale.
  2. Open tasks in archived project are marked `cancelled` or reassigned.
  3. Archived projects remain readable in read-only mode under `/projects?filter=archived`.
- **Test Plan**: Archive test project; verify closure rationale persists in project metadata; verify project is hidden from active portfolio grid.
- **Security Considerations**: Only project owners or founders can archive a project.
- **Definition of Done**: Archival modal, database update, and portfolio filter active.

---

# Phase 5: Integrations & Rule-Based Automation (P2)

### ITEM-P2-05: Integration Hub & GitHub Software Traceability
- **Identifier**: `ITEM-P2-05`
- **Title**: Build Lightweight GitHub Webhook Ingest for Commit & PR Milestone Traceability
- **Problem Statement**: Software development progress in GitHub repositories is disconnected from platform work items.
- **Current Behavior**: Integrations exist only as TypeScript types; no backend routes exist.
- **Desired Behavior**: A secure webhook endpoint `/api/integrations/github/webhook` receives push and pull_request events, parses commit messages referencing work item IDs (e.g., `fixes wi_003`), and appends an activity event or updates task status.
- **Priority**: **P2**
- **Dependencies**: `ITEM-P0-03`, `ITEM-P0-04`
- **Relevant Files**:
  - `src/app/api/integrations/github/webhook/route.ts`
  - `src/lib/integrations/github.ts`
  - `src/app/settings/page.tsx`
- **Acceptance Criteria**:
  1. Webhook verifies HMAC-SHA256 signature using `GITHUB_WEBHOOK_SECRET`.
  2. Valid PR merge referencing task ID automatically updates work item status to `done`.
  3. Activity event is logged attributing commit to GitHub user with external link.
  4. Integration settings page displays connection status and last sync timestamp.
- **Test Plan**: Send simulated GitHub webhook payload with valid HMAC signature; verify target task status changes to `done` and activity stream logs the merge.
- **Security Considerations**: Reject any webhook payload with missing or invalid signature.
- **Definition of Done**: Webhook endpoint live, signature-verified, and updating work items.

---

### ITEM-P2-06: Rule-Based Automation Engine & Execution History
- **Identifier**: `ITEM-P2-06`
- **Title**: Deploy Deterministic Automation Rules & Execution Audit Log
- **Problem Statement**: Operational rules (flagging overdue milestones, escalating blockers) must run automatically without human polling.
- **Current Behavior**: No automation engine or execution logs exist.
- **Desired Behavior**: Scheduled cron endpoint (e.g., via Vercel Cron or Supabase Edge Functions) executes daily at 06:00 UTC:
  1. Checks for overdue milestones and updates project health.
  2. Checks for stale metrics and flags warning.
  3. Records execution run in `automation_logs` with runtime and affected row count.
- **Priority**: **P2**
- **Dependencies**: `ITEM-P0-03`, `ITEM-P1-07`
- **Relevant Files**:
  - `src/app/api/cron/daily-check/route.ts`
  - `supabase/migrations/20261021000006_automation_schema.sql`
- **Acceptance Criteria**:
  1. Cron endpoint protected by `CRON_SECRET` authorization header.
  2. Identifies all milestones with `due_date < now()` and `status != 'done'`.
  3. Updates target records and writes an execution entry in `automation_logs`.
  4. Failed runs log error details and retry count without breaking database transactions.
- **Test Plan**: Trigger cron endpoint with curl passing auth header; verify execution logged and overdue items flagged.
- **Security Considerations**: Ensure endpoint cannot be triggered by public unauthenticated requests.
- **Definition of Done**: Daily cron route live with execution history logging.

---

### ITEM-P2-07: Audit Logging & Change History Subsystem
- **Identifier**: `ITEM-P2-07`
- **Title**: Implement Tamper-Evident Audit Logging for Decisions, Roles, and Lifecycle Transitions
- **Problem Statement**: Critical governance actions (decision approvals, venture stage changes, permission updates) leave no permanent audit trail.
- **Current Behavior**: `AuditLog` interface exists in types but is never used.
- **Desired Behavior**: All consequential mutations automatically write to `audit_logs` storing `actor_id`, `action`, `entity_type`, `entity_id`, `before_state`, and `after_state`.
- **Priority**: **P0**
- **Dependencies**: `ITEM-P0-03`, `ITEM-P0-04`
- **Relevant Files**:
  - `src/lib/audit.ts`
  - `src/app/settings/page.tsx`
  - `supabase/migrations/20261021000007_audit_logs.sql`
- **Acceptance Criteria**:
  1. `audit_logs` table has `INSERT` permission only; `UPDATE` and `DELETE` are disallowed via RLS.
  2. Approving a decision writes an audit record capturing before and after status.
  3. Advancing a project stage writes an audit record with timestamp and user ID.
  4. Audit logs are viewable in the platform settings by founders only.
- **Test Plan**: Advance project stage; query `audit_logs` table; verify record contains accurate before and after state JSON.
- **Security Considerations**: Audit logs must be immutable (append-only).
- **Definition of Done**: Immutable audit logging active for all governance actions.
