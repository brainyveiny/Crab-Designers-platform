# Crab Designer Platform — Non-AI Capability Gap Audit & Implementation Assessment

**Document Status:** Master Capability Gap Audit & Architectural Assessment  
**Version:** 1.0.0  
**Date:** October 2026  
**Auditor:** Principal Enterprise Architect & Systems Auditor  
**Target Entity:** Crab Inc. / Crab Designer Platform (`crab-hq`)  
**Scope:** Exhaustive non-AI operational capabilities, database schemas, APIs, security/permissions, UI/UX functional wiring, testability, and deterministic rule-based automation.

---

## 1. Executive Summary

A comprehensive, evidence-based technical audit was conducted on the **Crab Designer Platform** repository (`crab-hq`). The audit inspected the application codebase, route architecture, UI component layer, database interactions, authentication mechanisms, linting/build configurations, and runtime behavior to establish the factual implementation status of the 17 agreed non-AI product capabilities.

### Key Audit Findings

1. **High Visual Fidelity vs. Zero Persistent Storage**:  
   The platform features a modern, responsive, and aesthetically refined frontend constructed with Next.js 16 (App Router), React 19, and Tailwind CSS v4. However, **the application is currently a static prototype**. 100% of the live application data (users, projects, work items, entries, activity, metrics, health records) is hardcoded in `src/lib/prototype-data.ts`. While `@supabase/supabase-js` and `@supabase/ssr` are listed in `package.json`, there is no active Supabase client initialization, no database schema migration files, no SQL tables, and no `.env.local` configuration.

2. **Ephemeral In-Memory State Mutations**:  
   Interactive capabilities such as task creation in the Projects workspace use a native `window.prompt()` modal and append items strictly to React component local state (`useState`). Refreshing the browser or navigating between routes discards all changes. Secondary primary action buttons (such as "New Project", "Log Decision", "Share", and "Save draft") lack `onClick` handlers or trigger dead links.

3. **Absence of Server-Side Security & Access Controls**:  
   While the type system defines `UserRole` (`founder`, `manager`, `member`, `admin`) and `Visibility` (`private`, `project`, `company`), and the UI displays privacy banners (e.g., "Private to Alex Chen"), **zero server-side access control, session validation, or row-level security (RLS) is implemented**. All prototype records are bundled directly into the client application, meaning any user who visits the site can inspect all data.

4. **Broken Internal Navigation Routes**:  
   The Command Palette (`⌘K`) lists quick actions pointing to `/notes/new`, `/updates/new`, and `/work/new`. None of these routes exist in `src/app`, resulting in immediate 404 ("Not Found") errors.

5. **Linting Failures & React 19 Compiler Violations**:  
   While `tsc --noEmit` completes with zero type errors and `next build` compiles successfully, `npm run lint` fails with **14 problems (7 errors, 7 warnings)**. These stem from React 19 compiler violations (`setState` called synchronously inside `useEffect` in `settings/page.tsx` and `command-palette.tsx`) and an out-of-order variable reference (`executeCommand` referenced before declaration).

6. **Zero Automated Tests**:  
   The repository contains **zero test files** (no unit, integration, or end-to-end tests) and has no test framework configured in `package.json`.

---

## 2. Capability Audit Summary Matrix

Across the 17 agreed capability areas evaluated under the mandatory audit definitions:

| Status | Count | Percentage | Definition |
| :--- | :---: | :---: | :--- |
| **IMPLEMENTED** | **0** | 0% | Works end-to-end with persistent data, enforced permissions, and verified workflows. |
| **PARTIAL** | **7** | 41.2% | Some structural or UI capability exists, but core functional workflows are missing. |
| **UI-ONLY** | **5** | 29.4% | Interface controls exist visually but have no backing persistence, state wiring, or business logic. |
| **BACKEND-ONLY** | **0** | 0% | API or service logic exists without a user interface. |
| **BROKEN** | **2** | 11.8% | Capability exists but fails, produces runtime errors, or causes security violations. |
| **MISSING** | **3** | 17.6% | No implementation found in source code, schema, or UI. |
| **UNVERIFIED** | **0** | 0% | Evidence is sufficient to classify all 17 capabilities. |
| **Total** | **17** | 100% | Full scope assessed. |

---

## 3. Repository Reconnaissance Baseline

| Dimension | Observed Repository State |
| :--- | :--- |
| **Repository Path** | `crab-hq` |
| **Framework & Engine** | Next.js 16.4.2 (App Router, Turbopack enabled) |
| **Runtime & Language** | Node.js v20+, TypeScript 5.x, React 19.3.0 |
| **Styling & Tokens** | Tailwind CSS v4, custom CSS variables in `src/app/globals.css` |
| **Routes Discovered** | 8 routes: `/` (Command Center), `/projects` (Portfolio), `/projects/[id]` (Workspace), `/activity` (Stream), `/knowledge` (Decisions & Research), `/settings` (Preferences), `/_not-found`, and layout roots. |
| **API Endpoints** | **0 endpoints**. No `src/app/api` directory exists. |
| **Database & ORM** | None active. Dependencies `@supabase/supabase-js` (v2.118.0) and `@supabase/ssr` (v0.12.7) installed, but zero clients initialized and zero SQL/schema files present. |
| **State Management** | Component-level React `useState` and hardcoded static data from `src/lib/prototype-data.ts`. |
| **Static Verification** | `npx tsc --noEmit` passed (Exit Code 0). `npm run lint` failed (Exit Code 1, 7 errors, 7 warnings). `npm run build` passed (Exit Code 0). |
| **Runtime Verification** | `npm run dev` active on `http://localhost:3000` (HTTP 200 OK verified via HTTP request). |

---

## 4. Capability Evidence Matrix (17 Capabilities)

The following matrix provides the definitive, evidence-backed evaluation of all 17 agreed capabilities.

| ID | Capability Name | Status | Existing Implementation | Evidence (Files, Routes, Entities) | Verified Behavior | Missing or Defective Behavior | Security / Data-Integrity Implications | Dependencies | Recommended Action | Priority | Verification Method |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CAP-01** | **Unified Idea Inbox** | **MISSING** | None. Uncontrolled textarea placeholder in Notes tab. | `src/types/index.ts`, `src/components/projects/project-workspace.tsx:936-943` | Placeholder text mentions "ideas", but has no associated state or handler. | No dedicated inbox route, no Idea schema, no status flow (Accept, Investigate, Defer, Reject), no conversion to venture/project. | Lost opportunities; founder thoughts trapped in transient textareas without audit records. | Database schema; Project entity. | Build dedicated Idea Inbox module with 1-click conversion to Project. | **P1** | Code inspection & route grep. |
| **CAP-02** | **Hypothesis & Experiment Tracker** | **PARTIAL** | WorkItemType `"experiment"` and EntryType `"research"`. | `src/types/index.ts:21,35`, `src/components/projects/project-workspace.tsx:994-1014` | Research tab renders title and description cards from static prototype array. | Lacks structured fields for hypothesis, test method, expected criteria, observed evidence, limitations, and resulting decision. | Unverifiable assumptions; experiments cannot be linked to stage-gate exit evidence. | Entry & WorkItem entities. | Extend Research entity with structured Hypothesis/Experiment schema. | **P1** | Source inspection & UI verification. |
| **CAP-03** | **Decision & Approval Queue** | **PARTIAL** | EntryType `"decision"`, Decision List on dashboard and knowledge page. | `src/types/index.ts:36`, `src/app/knowledge/page.tsx:43-55`, `src/components/dashboard/command-center.tsx:230-244` | Renders past decisions with author, timestamp, and summary. "Log Decision" button links to `/knowledge`. | No decision status (pending, approved, rejected, deferred), no authorized approver field, no reversibility classification (Type 1 vs 2), no follow-up work spawning. | Uncontrolled governance; unrecorded approvals lead to strategy drift and duplicated debates. | User entity; WorkItem entity. | Implement formal Crab Decision Record (CDR) workflow with sign-off states. | **P1** | Route test & component audit. |
| **CAP-04** | **Cross-Project Dependencies** | **UI-ONLY** | `WorkItem.dependencyIds: string[]` exists in data model. | `src/types/index.ts:133`, `src/lib/prototype-data.ts:277`, `src/components/projects/project-workspace.tsx` | Single prototype item (`wi_003`) references `wi_002` in static array. | UI completely ignores `dependencyIds`. Not rendered in table, kanban, or workspace overview. No cycle detection or impact analysis. | Downstream deadline slips remain invisible; critical path blockers fail to escalate. | WorkItem entity. | Render dependency badges in Task table/kanban; add cycle detection and blocker alerts. | **P1** | Source inspection & UI inspection. |
| **CAP-05** | **Company-Wide Search** | **BROKEN** | `CommandPalette` (⌘K) filters static navigation and project titles. Local table search in workspace. | `src/components/navigation/command-palette.tsx:43-140`, `src/components/projects/project-workspace.tsx:567` | Filters 8 hardcoded navigation links and 4 project names. Local task table filters by title text. | Does not search work items, notes, research, decisions, or activity. Quick-create links point to non-existent routes (`/notes/new`, etc.), causing 404s. | User workflow interruption; critical decisions and research become unfindable across ventures. | Full-text indexing in database. | Build centralized full-text search across all entities; fix 404 links in palette. | **P1** | Keyboard trigger & link execution test. |
| **CAP-06** | **Project Health & Freshness Rules** | **PARTIAL** | Hardcoded `ProjectHealth` records rendered in Command Center and Project Workspace. | `src/types/index.ts:257-266`, `src/lib/prototype-data.ts:586-641`, `src/components/dashboard/command-center.tsx:87-101` | Displays status pills ("on-track", "at-risk", "blocked") and bulleted evidence strings from static data. | Health calculations are entirely hardcoded. No dynamic rule engine evaluating overdue milestones, missing owners, or stale metrics. | False sense of security; unhealthy projects with missing telemetry may appear "on-track". | WorkItem, Metric, and Milestone entities. | Create centralized deterministic health calculation utility based on explicit rules. | **P0** | Code audit of calculation logic. |
| **CAP-07** | **Resource & Attention Planning** | **PARTIAL** | Command Center "Needs Attention" list aggregates blockers and milestones. | `src/components/dashboard/command-center.tsx:138-181`, `src/lib/prototype-data.ts:576-584` | Surfaces count of blocked tasks and milestones with owner avatars. | No resource capacity model, no allocation view per individual, no cross-venture workload view, no founder bottleneck detection. | Founder overload; hidden resource contention across concurrent ventures. | WorkItem and User entities. | Implement a minimal workload & commitment view by assignee across ventures. | **P2** | UI analysis & data schema audit. |
| **CAP-08** | **Outcome & Benefits Tracking** | **PARTIAL** | `Metric` entity supporting categories, targets, and freshness indicators. | `src/types/index.ts:188-206`, `src/lib/prototype-data.ts:476-572`, `src/components/projects/project-workspace.tsx:523-560` | Renders value, target, and period with clean handling of "Unavailable" states. | Static data only. No historical variance tracking, no baseline definition, no explanation of variance, no linked retrospective decisions. | Inability to evaluate venture return on investment; divergence between forecast and actual. | Metric & Project entities. | Add baseline, variance explanation, and historical log to Metric module. | **P2** | UI inspection & schema review. |
| **CAP-09** | **Reusable Operating Playbooks** | **MISSING** | None. Documented in corporate research dossiers but absent from code. | `CRAB_INC_OPERATING_MODEL_MASTER_DOSSIER.md:Section 5` | Detailed markdown templates exist in documentation directory only. | No playbook or template entity in code, no UI to instantiate a project from a playbook, no checklist generator. | Inconsistent project kickoff; repetitive operational errors across ventures. | Project & WorkItem entities. | Create a starter playbook library (Kickoff, Release, Postmortem, Archival). | **P2** | Codebase grep & route audit. |
| **CAP-09** | **Integration Health** | **UI-ONLY** | `Integration` interface in types; OAuth placeholders in `.env.local.example`. | `src/types/index.ts:208-221`, `.env.local.example:18-31` | Types defined for `github`, `gdrive`, `manual` with status flags. | Zero backend OAuth handlers, zero sync webhooks, zero settings UI to manage or inspect integration status. | Silent data synchronization failures; exposure of unencrypted tokens if improperly stored. | Backend API routes; Supabase Vault. | Implement minimal GitHub synchronization service with explicit health monitoring. | **P2** | Route search & configuration inspection. |
| **CAP-11** | **Conventional Automation History** | **MISSING** | None. No background job worker, queue, or automation log exists. | None | No automation code or tables found. | No execution history, retry tracking, failure alerting, or trigger definitions for deterministic rules. | Silent automation failures; uncontrolled race conditions or duplicate actions. | Database & background queue (pg-boss or BullMQ). | Build lightweight execution log for deterministic triggers (milestone alerts, blocker flags). | **P2** | Code search & dependency audit. |
| **CAP-12** | **Venture Archival & Learning** | **PARTIAL** | `ProjectStatus` enum includes `"archived"`. `Cycle` has `lessons` field. | `src/types/index.ts:17,181` | Status enum supports `"archived"`, and cycle supports lesson strings. | No archival UI action, no closure checklist, no obligation resolution check, no safeguards against broken referential links. | Accidental deletion or permanent abandonment of venture assets without institutional learning. | Project, WorkItem, and Entry entities. | Add structured "Archive Venture" modal capturing closure reasons and lessons learned. | **P2** | UI code audit & schema check. |
| **CAP-13** | **Permissions & Private Info** | **BROKEN** | UI callouts indicate privacy; `Visibility` and `UserRole` enums exist. | `src/types/index.ts:10,39`, `src/app/activity/page.tsx:59-64`, `src/app/settings/page.tsx:200-221` | Informational callouts inform user that private notes are isolated. | **Zero server-side enforcement.** No auth middleware, no session check, no RLS policies. Any client can inspect all company data. | **CRITICAL SECURITY RISK**: Total exposure of confidential venture records, private founder notes, and financial data. | Supabase Auth; Next.js Middleware; RLS. | Implement Supabase authentication, Next.js route protection, and database RLS policies. | **P0** | Source inspection & runtime URL test. |
| **CAP-14** | **Auditability & Change History** | **UI-ONLY** | `AuditLog` interface defined in `src/types/index.ts`. | `src/types/index.ts:223-235`, `src/components/projects/project-workspace.tsx:1068-1113` | Types defined for actor, action, beforeState, afterState. History tab renders basic activity events. | No audit logging service, no database audit table, no automated tracking of stage transitions, permissions, or decisions. | Complete lack of accountability for consequential changes; inability to reconstruct incident causes. | Supabase triggers or server action logging. | Build automated audit logging service for decisions, status changes, and stage transitions. | **P0** | Code audit & schema inspection. |
| **CAP-15** | **Missing Data & Data Quality** | **PARTIAL** | `NotionMetricPropertyCard` displays "Unavailable" for null values. `HealthIndicator` has "unknown". | `src/components/projects/project-workspace.tsx:524-539`, `src/components/ui/primitives.tsx:288-306` | Explicitly avoids rendering null as 0 in metric cards. | Tasks without owners display as "Unassigned" without triggering health warnings. Health scores are hardcoded rather than derived from data quality. | Distorted operational dashboards; incomplete data treated as neutral rather than risky. | Health calculation engine. | Enforce missing data validation in project health rules; flag incomplete projects. | **P0** | Component inspection & rendering check. |
| **CAP-16** | **Archival, Retention & Recovery** | **MISSING** | None. No backup routines, export tools, or soft-deletion flags. | None | No code or schema support found. | No `deleted_at` soft deletion, no project export (JSON/CSV), no automated backup scripts, no restoration verification. | Catastrophic data loss in event of accidental deletion or platform corruption. | Database schema; backup policy. | Implement soft-deletion columns and data export utilities for all core entities. | **P1** | Codebase grep & configuration audit. |
| **CAP-17** | **Testability & Maintainability** | **BROKEN** | Clean modular component structure, but fails linting and has zero tests. | `package.json:6-10`, `eslint.config.mjs`, `src/components/navigation/command-palette.tsx` | `tsc --noEmit` exits 0; `next build` generates static bundle cleanly. | `npm run lint` fails with 14 issues. Zero test files exist. Command palette links 404. Task creation uses `window.prompt()`. | Production regressions; broken user interactions; fragile codebase unable to support team growth. | Vitest / React Testing Library; ESLint fixes. | Fix ESLint errors; introduce Vitest unit test suite; replace window.prompt with proper modals. | **P0** | Ran `npm run lint`, `tsc`, `next build`. |

---

## 5. Detailed Findings by Capability Group

### Group A — Portfolio and Idea Management

#### Capability 1: Unified Idea Inbox (Status: MISSING | Priority: P1)
- **Observed State**: No database table, API route, or UI view exists for idea capture or triage. The only mention of ideas is an uncontrolled `<textarea>` placeholder on line 940 of `project-workspace.tsx` inside the Private Notes tab ("Type '/' for commands or capture rough thoughts, estimates, and ideas..."), which has no state binding or submit handler.
- **Defects & Gaps**:
  1. No structured idea capture schema (problem statement, target market, proposed solution, origin, viability score).
  2. No triage workflow (Accept, Investigate, Defer, Reject) with documented rationale.
  3. No conversion mechanism to promote an accepted idea into a Stage 1 Project while preserving initial notes and discovery history.
  4. No search or deduplication mechanism to prevent repeated exploration of rejected concepts.
- **Architectural Recommendation**: Introduce an `Idea` entity linked to `Division` with status flow: `inbox` $\rightarrow$ `evaluating` $\rightarrow$ `deferred` / `rejected` / `converted`. Add a `/ideas` route with quick capture.

#### Capability 2: Hypothesis and Experiment Tracker (Status: PARTIAL | Priority: P1)
- **Observed State**: `WorkItemType` includes `"experiment"` and `EntryType` includes `"research"`. In `ProjectWorkspace`, the Research tab displays research documents as simple title and description cards (`NotionDocumentCard`).
- **Defects & Gaps**:
  1. The data structure is unstructured text; it lacks scientific hypothesis tracking fields (assumption, test method, falsification criteria, actual results, limitation notes).
  2. Experiments cannot be linked directly to stage-gate evidence (e.g., proving technical viability for Stage 2 exit).
  3. No state tracking for experiment execution (`designed` $\rightarrow$ `running` $\rightarrow$ `validated` $\rightarrow$ `invalidated`).
- **Architectural Recommendation**: Enhance the `Entry` model when `type === 'research'` with a structured `ExperimentMetadata` JSONB schema storing test parameters, metrics observed, and resulting decisions.

#### Capability 3: Decision and Approval Queue (Status: PARTIAL | Priority: P1)
- **Observed State**: Decisions exist as `Entry` records (`type === "decision"`). The dashboard displays "Recent Decisions" and `/knowledge` shows an "Architecture & Product Decisions" list. A "Log Decision" button exists in the Command Center header.
- **Defects & Gaps**:
  1. The "Log Decision" button links to `/knowledge`, where there is no form, button, or dialog to actually record a new decision.
  2. The `Entry` schema does not store decision status (`proposed`, `approved`, `rejected`, `superseded`), approver ID, or deadline.
  3. It lacks the Crab Decision Record (CDR) standard: reversibility classification (Type 1 One-Way Door vs. Type 2 Two-Way Door), assumption triggers, and review dates.
  4. Approving a decision cannot automatically create linked follow-up work items.
- **Architectural Recommendation**: Upgrade the Decision record into a first-class `Decision` entity with explicit authorization gates, reversibility flags, and automatic task creation upon founder approval.

#### Capability 4: Cross-Project Dependencies (Status: UI-ONLY | Priority: P1)
- **Observed State**: `WorkItem` contains `dependencyIds: string[]`. Prototype item `wi_003` lists `dependencyIds: ["wi_002"]`.
- **Defects & Gaps**:
  1. Neither the Task Table nor the Kanban board renders dependency badges or relationships. The user cannot see that task `wi_003` is blocked by `wi_002`.
  2. There is no dependency picker in the task creation or editing flow.
  3. No cross-venture dependency matrix exists to highlight when a shared platform (e.g., Crab API Platform) is blocking a client venture (e.g., LearnPath).
  4. No cycle detection exists to prevent circular dependency deadlocks.
- **Architectural Recommendation**: Render visual dependency tags ("Blocked by #002") in task rows; add a visual dependency drawer in the workspace; implement cycle prevention on save.

---

### Group B — Search, Execution and Portfolio Visibility

#### Capability 5: Company-Wide Search (Status: BROKEN | Priority: P1)
- **Observed State**: The Command Palette (`⌘K`) implemented in `command-palette.tsx` provides quick fuzzy matching over a hardcoded static list of 8 navigation items and active project names. In `project-workspace.tsx`, a search bar filters the task table in local memory.
- **Defects & Gaps**:
  1. The search palette cannot search work items, milestone deliverables, decisions, research memos, notes, or activity logs.
  2. **Broken Navigation Links**: Static commands in `command-palette.tsx` (lines 85–108) navigate to `/notes/new`, `/updates/new`, and `/work/new`. None of these pages exist in the application, triggering a Next.js 404 error when selected.
  3. No permission filtering: does not distinguish private notes from company-wide knowledge.
- **Architectural Recommendation**: Implement server-side search querying PostgreSQL full-text search indexes (`tsvector`) across all searchable entities; replace dead links with modal action dialogs.

#### Capability 6: Project Health and Freshness Rules (Status: PARTIAL | Priority: P0)
- **Observed State**: Project health badges ("On Track", "At Risk", "Blocked", "Unknown") and detailed bulleted evidence are prominently rendered in the Command Center and Project Workspace.
- **Defects & Gaps**:
  1. **All health statuses are completely hardcoded** in `PROTOTYPE_PROJECT_HEALTH` (`src/lib/prototype-data.ts:586–641`).
  2. There is no automated computation or rule engine. Overdue milestones, blocked work items, or stale metrics do not update the project health score.
  3. If a project has zero activity or missing metrics, it is not systematically flagged as "Stale" or "Unknown" unless manually entered.
- **Architectural Recommendation**: Create a pure, deterministic TypeScript utility `calculateProjectHealth(project, workItems, metrics, activity)` executed on server load. Rule priority:
  - If any Sev-1 blocker exists $\rightarrow$ `blocked`.
  - If milestones are overdue by $>3$ days or metrics are stale by $>14$ days $\rightarrow$ `at-risk`.
  - If active items exist and all metrics fresh $\rightarrow$ `on-track`.
  - If no activity in $>30$ days $\rightarrow$ `unknown`.

#### Capability 7: Resource and Attention Planning (Status: PARTIAL | Priority: P2)
- **Observed State**: The Command Center displays an "Attention Required" section listing blocked items and approaching milestones, attributed to their respective owners.
- **Defects & Gaps**:
  1. There is no portfolio-level workload view or capacity planner.
  2. The founder cannot view how many concurrent active projects or tasks are assigned to a single engineer or venture lead across divisions.
  3. Commitments are not compared against available capacity; founder bottlenecks (decisions awaiting founder sign-off) are not tracked as a distinct resource constraint.
- **Architectural Recommendation**: Create a lightweight "People & Commitments" dashboard showing active assignments per person, highlighting overloaded contributors ($>5$ concurrent active tasks).

#### Capability 8: Outcome and Benefits Tracking (Status: PARTIAL | Priority: P2)
- **Observed State**: The `Metric` data structure supports category (`reach`, `engagement`, `adoption`, `business`), unit, value, target, and freshness (`fresh`, `stale`, `unavailable`). The UI renders Notion-style property cards.
- **Defects & Gaps**:
  1. Metrics are strictly static records. There is no way to log a new metric data point or view historical trendlines.
  2. No baseline metric value is recorded, preventing true benefit calculation ($\text{Benefit} = \text{Actual} - \text{Baseline}$).
  3. No mechanism to link a metric variance (e.g., D30 retention below target) to a corrective decision or postmortem.
- **Architectural Recommendation**: Add `baselineValue`, `varianceReason`, and a `MetricHistory` table storing timestamped values for lightweight sparkline rendering.

---

### Group C — Knowledge and Repeatable Operations

#### Capability 9: Reusable Operating Playbooks (Status: MISSING | Priority: P2)
- **Observed State**: Comprehensive playbooks (Working Backwards PR/FAQ, Project Charters, WBR Updates, Postmortems) are thoroughly detailed in `docs/CRAB_INC_OPERATING_MODEL_MASTER_DOSSIER.md`, but zero implementation exists in the application codebase.
- **Defects & Gaps**:
  1. No playbook entity in `src/types/index.ts`.
  2. No template picker when creating a project or entry.
  3. Teams must manually copy-paste raw markdown from external documents into textareas.
- **Architectural Recommendation**: Add a `Playbook` database entity with pre-seeded templates (e.g., "PR/FAQ Document", "Product Launch Checklist", "Incident Postmortem") selectable during entry or project creation.

#### Capability 10: Integration Health (Status: UI-ONLY | Priority: P2)
- **Observed State**: `Integration` entity type exists in `src/types/index.ts` with fields for provider, status, scopes, and error message. `.env.local.example` lists OAuth secrets for GitHub and Google Drive.
- **Defects & Gaps**:
  1. No backend API routes exist to handle OAuth handshakes (`/api/integrations/github/callback` does not exist).
  2. No UI exists in `/settings` or `/projects` to view, connect, or disconnect integrations.
  3. No synchronization workers, retry logic, or error logging exist.
- **Architectural Recommendation**: Defer full OAuth integrations until data foundations are secure. When ready, implement a GitHub webhook receiver for automated commit/PR milestone linking with visible connection status.

#### Capability 11: Conventional Automation History (Status: MISSING | Priority: P2)
- **Observed State**: No background worker, scheduled task runner, or event trigger system exists.
- **Defects & Gaps**:
  1. No automated actions exist (e.g., automatically flagging a project as "at-risk" when a milestone date passes).
  2. No automation log or execution history table exists.
- **Architectural Recommendation**: Implement deterministic business rules via Next.js server actions and database triggers first. Record all automated state changes in the `AuditLog` table.

#### Capability 12: Venture Archival and Learning (Status: PARTIAL | Priority: P2)
- **Observed State**: `ProjectStatus` supports `"archived"`. `Cycle` supports a `lessons` string field.
- **Defects & Gaps**:
  1. There is no UI button, menu, or modal to archive an active project.
  2. No exit checklist or validation (e.g., verifying that all open tasks are closed or reassigned).
  3. No dedicated "Archived Projects" vault or retrospective report generator.
- **Architectural Recommendation**: Add an "Archive Project" action under project settings requiring a documented closure reason and retrospective summary before updating status to `archived`.

---

### Group D — Security, Integrity and Operational Reliability

#### Capability 13: Permissions and Private Information (Status: BROKEN | Priority: P0)
- **Observed State**: The UI renders privacy badges ("Private", "Company", "Project") and informational callouts ("Role-based Activity: Only events you have permission to view are surfaced").
- **Defects & Gaps**:
  1. **CRITICAL FLAW**: There is **no authentication or authorization enforcement on the server**.
  2. There is no Next.js `middleware.ts` intercepting requests.
  3. All prototype records are bundled directly into the client JavaScript bundle.
  4. Visiting any project URL gives complete read access to all entries, tasks, and metrics regardless of who is browsing.
- **Security Finding (Severity: CRITICAL)**:
  - *Vulnerability*: Complete exposure of confidential project data and private notes.
  - *Remediation*: Implement Supabase Auth, Next.js server session middleware, and PostgreSQL Row-Level Security (RLS) policies enforcing `user_id` ownership on private notes.

#### Capability 14: Auditability and Change History (Status: UI-ONLY | Priority: P0)
- **Observed State**: `AuditLog` type is defined in `src/types/index.ts` with fields for `actorId`, `action`, `beforeState`, `afterState`, and `timestamp`.
- **Defects & Gaps**:
  1. No audit log table exists in any database.
  2. User actions (editing a task, changing status) generate no audit records.
  3. The History tab in `project-workspace.tsx` renders static `ActivityEvent` objects rather than tamper-evident audit logs.
- **Architectural Recommendation**: Implement a centralized `audit_logs` table populated automatically via server actions when decisions are approved, project stages change, or permissions are modified.

#### Capability 15: Missing Data and Data Quality (Status: PARTIAL | Priority: P0)
- **Observed State**: `NotionMetricPropertyCard` specifically avoids treating null metrics as zero, rendering a dedicated `"Unavailable"` badge (`project-workspace.tsx:537`).
- **Defects & Gaps**:
  1. Handling is inconsistent across other screens. In the Projects directory (`/projects`), projects without health data render a fallback `"0 items"` badge instead of an `"Unassessed"` warning.
  2. Tasks without owners display `"Unassigned"` without flagging an operational risk.
- **Architectural Recommendation**: Standardize missing-data states across all components. Enforce that missing metric or milestone telemetry explicitly penalizes project health.

#### Capability 16: Archival, Retention and Recovery (Status: MISSING | Priority: P1)
- **Observed State**: No soft-deletion columns (`deleted_at`), no data export endpoints, and no automated backup scripts exist in the repository.
- **Defects & Gaps**:
  1. In-memory items added via the UI are instantly deleted upon page refresh.
  2. No data portability (cannot export a project workspace to markdown or JSON).
- **Architectural Recommendation**: Add `deleted_at` timestamps to all database tables for reversible soft deletion; add an "Export Workspace Data" utility.

#### Capability 17: Testability and Maintainability (Status: BROKEN | Priority: P0)
- **Observed State**: TypeScript compilation (`tsc --noEmit`) passes cleanly with zero errors. `next build` builds all 8 pages without compile errors.
- **Defects & Gaps**:
  1. **ESLint Failure**: Running `npm run lint` fails with **14 problems (7 errors, 7 warnings)**. Key errors:
     - `command-palette.tsx:168`: `executeCommand` accessed before declaration (`react-hooks/immutability`).
     - `command-palette.tsx:149,191`: `setQuery` and `setSelectedIndex` called directly inside `useEffect` body (`react-hooks/set-state-in-effect`).
     - `settings/page.tsx:23`: `setTheme` called directly inside `useEffect` body (`react-hooks/set-state-in-effect`).
  2. **Zero Automated Tests**: No test runner (Vitest, Jest) or test files exist in the repository.
  3. **Broken User Workflows**: Task creation uses browser `window.prompt()`. Quick navigation in command palette triggers 404s.
- **Architectural Recommendation**:
  - Reorder `executeCommand` in `command-palette.tsx` and refactor effect-based state resets to pass ESLint.
  - Install Vitest and React Testing Library; create automated smoke tests for core pages.
  - Replace `window.prompt()` with a proper accessible Radix UI dialog.

---

## 6. Audit of Rule-Based Automation Workflows

The following table audits the 8 proposed deterministic operating workflows:

| Trigger | Proposed Deterministic Action | Intended Human Role | Observed Repository State | Risk / Gap | Feasibility & Recommendation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **A milestone becomes overdue** | Flag milestone as overdue; update project health to "At Risk"; highlight in Command Center. | Project Owner explains delay and updates target date. | **Absent**. Milestone due dates are static strings. Overdue item `wi_002` (due Oct 19, 2026) is not dynamically highlighted as overdue. | Unnoticed milestone slips. | **High Feasibility**. Implement pure function comparing `dueDate < today` during project health calculation. |
| **A project becomes blocked** | Surface blocker immediately in Command Center banner; require blocker explanation. | Blocker Owner logs root cause and escalation path. | **UI-Only**. Blocked items are filtered in `CommandCenter`, but creating a blocker is in-memory only. | Blockers remain buried without notifications. | **High Feasibility**. Add blocker flag to task model; immediately trigger Andon Cord banner in header. |
| **Venture advances to new stage** | Verify mandatory evidence artifacts (PR/FAQ, Prototype, SLA); require gate signoff. | Founder or Authorized Lead approves transition. | **Absent**. 7-stage lifecycle exists only in research documents; `ProjectStatus` has only 5 basic states. | Unvalidated ideas consume engineering spend without exit criteria. | **High Feasibility**. Expand project schema to include `stage (1–7)` and require evidence checklist before advancing. |
| **Significant decision approved** | Create linked follow-up work items assigned to project lead. | Decision Owner confirms and assigns work items. | **Absent**. Decisions have no approval action and cannot spawn work items. | Decisions fail to translate into operational execution. | **Medium Feasibility**. Add `action_items` field to Decision schema; spawn tasks on approval. |
| **Project marked completed** | Prompt for final outcome metrics and retrospective lessons learned. | Project Lead completes retrospective memo. | **Absent**. Status change to "completed" has no verification checklist or retrospective prompt. | Lessons lost; outcomes never verified against initial targets. | **Medium Feasibility**. Add project completion modal requiring actual vs target metric review. |
| **Scheduled review approaches** | Compile project WBR metrics, active blockers, and milestone progress. | Founder conducts Weekly Business Review. | **Absent**. No scheduling or notification engine exists. | WBR updates become manual, irregular, and labor-intensive. | **Medium Feasibility**. Generate on-demand WBR summary view on the Command Center every Monday. |
| **Integration fails** | Log synchronization failure; mark status as `error`; retry if safe. | Integration Owner re-authorizes credentials. | **Absent**. No integrations are actively connected. | Unnoticed synchronization blackouts. | **Defer**. Implement health logging when integrations are built in later phases. |
| **Background job fails** | Record error in execution log; follow exponential backoff. | Engineer investigates repeated failures. | **Absent**. No background worker exists. | Silent data corruption or orphaned tasks. | **Defer**. Add job queue logging when background worker infrastructure is deployed. |

---

## 7. Security, Integrity & Reliability Assessment

### Severity Summary
- **Critical Issues (P0)**: 1 (Complete absence of server-side authentication and RLS).
- **High Issues (P0/P1)**: 3 (Data ephemerality / no persistence; ESLint compiler errors; broken 404 navigation links).
- **Medium Issues (P1/P2)**: 3 (Zero automated tests; unhandled dependency rendering; hardcoded health telemetry).

### In-Depth Defect Records

#### Defect SEC-01 (Critical): Absence of Server-Side Authorization & Session Validation
- **Location**: `src/app/layout.tsx`, `src/app/page.tsx`, `src/lib/prototype-data.ts`
- **Description**: The entire application runs as an open static prototype. Although the user object defines roles (`founder`, `manager`, `member`) and items have visibility flags (`private`, `project`, `company`), no authorization checks occur on the server.
- **Impact**: Any unauthenticated client can access all private founder notes, project roadmaps, and decision records.
- **Remediation**: Configure Supabase Auth, implement Next.js middleware to reject unauthenticated requests, and enable PostgreSQL Row-Level Security (RLS) on all tables.

#### Defect DATA-02 (High): Ephemeral Data Storage & Lack of Persistence
- **Location**: `src/components/projects/project-workspace.tsx:576–605`
- **Description**: Task creation relies on `window.prompt()` and appends objects strictly to local component `useState`. Refreshing or navigating routes resets all data to `prototype-data.ts`.
- **Impact**: Zero user modifications are persisted; real work cannot be conducted on the platform.
- **Remediation**: Connect form dialogs to Supabase client / Next.js Server Actions backed by PostgreSQL tables.

#### Defect CODE-03 (High): ESLint Failures & React 19 Compiler Incompatibilities
- **Location**: `src/components/navigation/command-palette.tsx:168,149,191`, `src/app/settings/page.tsx:23`
- **Description**: `npm run lint` fails with 14 problems. `command-palette.tsx` accesses `executeCommand` before declaration, and both `settings/page.tsx` and `command-palette.tsx` call `setState()` directly inside `useEffect()` bodies, violating React 19 rules against cascading renders.
- **Impact**: CI/CD build pipelines fail; potential rendering thrash and unstable performance.
- **Remediation**: Refactor effect logic into event handlers or use `useSyncExternalStore` / key-based component resets; reorder callback definitions.

#### Defect NAV-04 (High): Broken Internal Navigation Links in Command Palette
- **Location**: `src/components/navigation/command-palette.tsx:85–108`
- **Description**: The quick-create options in the Command Palette point to `/notes/new`, `/updates/new`, and `/work/new`. None of these pages exist in `src/app`.
- **Impact**: Users selecting these primary commands encounter dead 404 pages.
- **Remediation**: Implement the missing creation dialogs or replace route navigation with modal state openers.

---

## 8. Prioritized Implementation Backlog Summary

To transform the Crab Designer Platform from a visual prototype into a dependable, production-ready operational workspace, development must proceed across 4 disciplined phases:

```
[Phase 1: Foundation, Correctness & Reliability] (P0) — Immediate Priority
   ├── Fix ESLint React 19 compiler errors & out-of-order declarations
   ├── Fix Command Palette dead routes (replace with accessible modals)
   ├── Initialize Supabase client, PostgreSQL migrations & core schema
   ├── Enforce server-side authentication & Row-Level Security (RLS)
   └── Establish automated testing harness (Vitest + React Testing Library)

[Phase 2: Portfolio, Ideas & Decision Governance] (P1)
   ├── Build Unified Idea Inbox with 1-click Project Conversion
   ├── Implement 7-Stage Venture Lifecycle & Evidence Exit Gates
   ├── Construct Crab Decision Record (CDR) System & Approval Queue
   └── Extend Hypothesis & Experiment Tracking Schema

[Phase 3: Dependencies, Search & Explainable Health] (P1)
   ├── Surface Cross-Project Dependencies in Table and Kanban views
   ├── Implement PostgreSQL Full-Text Search across all workspace records
   └── Deploy Centralized Deterministic Health & Freshness Engine

[Phase 4: Outcomes, Workload & Knowledge Playbooks] (P2)
   ├── Deploy Metrics Variance Tracking (Baselines & Sparklines)
   ├── Build Founder Attention & Workload Distribution View
   ├── Implement Reusable Operating Playbooks & Template Engine
   └── Establish Structured Venture Archival & Postmortem Protocol
```

---

## 9. Deferred Capabilities Register

The following capabilities are explicitly classified as **P3 (Deferred)** and must not be implemented in the current non-AI operational phase:

1. **AI Agents & Autonomous Task Execution**:
   - *Rationale*: Operational workflows, evidence standards, and human ownership must be hardened before introducing autonomous agents.
2. **AI-Based Venture Evaluation & Scoring**:
   - *Rationale*: Venture viability decisions must remain strictly founder-led and grounded in human judgment and verified customer evidence.
3. **Semantic Vector Search (RAG)**:
   - *Rationale*: Conventional PostgreSQL full-text search (`tsvector` / `websearch_to_tsquery`) is significantly cheaper, simpler, deterministic, and fully adequate for early-stage portfolio sizes.
4. **Third-Party OAuth Integrations (Google Drive, Slack, Jira)**:
   - *Rationale*: Crab Designer Platform is intended to be the internal source of truth; premature third-party syncing creates unnecessary maintenance overhead.
5. **Complex Multi-Tier Organizational Structures**:
   - *Rationale*: Crab Inc. operates as a founder-led federated studio; matrix management and complex enterprise permissions are counterproductive.

---

## 10. Final Implementation Recommendations

1. **Do Not Rewrite the Frontend**: The existing Next.js App Router architecture, UI layout (`AppShell`, `Sidebar`, `CommandCenter`, `ProjectWorkspace`), and CSS design token system in `globals.css` are well-structured, accessible, and performant. They provide an outstanding foundation.
2. **Focus 100% of Next Phase on Data Persistence & Correctness**: Do not add new visual screens until Supabase database migrations, server actions, authentication, and RLS policies are active.
3. **Resolve Lint Errors and Broken Links Immediately**: Clear the 14 ESLint issues and replace the dead Command Palette routes to ensure CI/CD hygiene.
4. **Enforce Deterministic Operating Truth**: Replace hardcoded health strings with explainable, automated rule calculations based on real work item and milestone data.
