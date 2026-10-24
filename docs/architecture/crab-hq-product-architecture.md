# Crab HQ — Master Product Architecture & Operating Platform Foundation

**Document Version:** 1.0.0-architecture-alignment  
**Date:** 2026-10-22  
**Status:** IMPLEMENTED & VERIFIED  
**Stage Boundary:** Product Architecture Alignment, Canonical Navigation, and Company Pulse Foundation Complete  

---

## 1. Product Vision & Core Principles

Crab HQ is a **venture intelligence platform with integrated execution tools**. It is explicitly designed for Crab's founders and leadership to understand and steer company direction, portfolio health, critical risks, and venture execution—with controlled, permission-gated access for internal teams, external creators, advisors, and partners.

It is **not** a generic project-management board, a cosmetic dashboard, or an arbitrary task tracker.

### Core Strategic Questions Crab HQ Answers
1. **Strategic Direction**: Where is the company heading, and what are our active high-level objectives?
2. **Venture Composition**: Which internal Crab ventures and external creator-led partnerships are being developed?
3. **Execution Reality**: What actual progress and deliverables are occurring right now?
4. **Attention & Risk**: Which milestones are blocked or overdue, and what decisions need leadership action?
5. **Resource Allocation**: What capital, infrastructure, and team commitments are assigned to each initiative?
6. **Expectations & Outcomes**: What can the company realistically expect from its ventures based on verified evidence rather than speculative forecasts?

### Core Business Architecture Invariants
- **Dual Venture Model**:
  - **Internal Ventures**: Initiated by Crab and led by internal staff.
  - **Creator-Led Ventures**: External creator-led partnerships whose creators retain legal ownership of their intellectual property, algorithms, equity, and business assets under their applicable agreements.
- **Support & Collaboration**: Crab provides shared infrastructure, capital, design, engineering, advisory, distribution, and operational support.
- **Conversion Boundary**: Converting a submission to a project or venture is an authorized platform operation that establishes a workspace; it **never** automatically creates a legal entity, executes equity transfers, or assumes intellectual property assignment.
- **Membership Isolation**: Organization-level membership does not automatically grant visibility or access to every venture or creator project. Venture memberships are explicitly granted and scoped per initiative.
- **Strict Creator Privacy**: External creators can only view their own submissions and explicitly authorized venture workspaces. Creators have zero visibility into other creators' submissions, internal review deliberations, or internal company strategy.

---

## 2. Product Intelligence & Evidence Principles

Crab HQ connects strategy, execution, evidence, and decisions by enforcing strict separation of concerns:

| Domain Concept | Definition | Data Source | Rule |
|:---|:---|:---|:---|
| **Reported Status** | A human-provided assessment of progress or sentiment. | Status badges (`on-track`, `at-risk`, `in_progress`). | Subjective; distinguished from verified evidence. |
| **Observed Activity** | A source-reported system or developer event. | Audit logs, GitHub webhook events, commits. | Proves technical activity, not customer adoption. |
| **Milestone Completion** | An explicitly defined deliverable accepted as complete. | Work items with `type = 'milestone'` and status `done`. | Requires deliverable verification; non-speculative. |
| **Business Outcome** | A measurable customer, commercial, or operational result. | Verified metrics from live data connectors. | Only shown when metric definition & source are verified. |
| **Decision** | An authorized leadership action based on available evidence. | Decision records (`type = 'decision'`) with approval audit. | Immutable audit trail with reversibility classification. |

### Strict KPI & Freshness Policy
- **Zero Manufactured Metrics**: No hardcoded or speculative ARR counters, venture valuations, completion percentages, or AI venture scores.
- **Truthful Availability**: If a data connector or external service is not yet connected, the platform reports `Unavailable` or `Pending Setup`, **never a misleading `0`**.
- **No Black-Box Scoring**: Project health is deterministic, explainable, and derived purely from source records (blockers, overdue dates, active work).

---

## 3. Information Architecture (IA)

The Crab HQ application shell establishes 9 primary sections with strict role-aware adaptation:

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                                 CRAB HQ SHELL                                │
├──────────────────────────────────────┬───────────────────────────────────────┤
│          Internal Crab Personnel     │            External Creators          │
│    (Founder, Admin, Manager, Member) │                (Creator)              │
├──────────────────────────────────────┼───────────────────────────────────────┤
│ 1. Company Pulse       (/)           │ 1. Company Pulse      (/) [Scoped]    │
│ 2. Strategy            (/strategy)   │ 2. My Submissions     (/submissions)  │
│ 3. Portfolio           (/portfolio)  │ 3. Authorized Projects(/projects)     │
│ 4. Engineering         (/engineering)│ 4. Settings & Access  (/settings)     │
│ 5. Opportunities       (/submissions)│                                       │
│    - Review Queue      (/review)     │ [Internal strategy, review queue,     │
│ 6. People & Teams      (/team)       │  engineering repos, and finance are   │
│ 7. Resources & Finance (/finance)    │  completely hidden & rejected by DAL] │
│ 8. Integrations        (/integrations│                                       │
│ 9. Settings & Access   (/settings)   │                                       │
└──────────────────────────────────────┴───────────────────────────────────────┘
```

### Primary Section Responsibilities
1. **Company Pulse** (`/`): Executive-level overview of company strategic direction, portfolio health, critical blockers, and verified activity.
2. **Strategy** (`/strategy`): Company objectives, time horizons, strategic priorities, and measurable outcomes.
3. **Portfolio** (`/portfolio`): Internal ventures, creator-led ventures, lifecycle stages (`discovery`, `validation`, `building`, `scaling`), and connected projects.
4. **Engineering** (`/engineering`): Engineering traceability hub documenting repository associations, commits, pull request merges, and CI/CD verification evidence.
5. **Opportunities** (`/submissions` & `/review`): Creator opportunity intake, interactive information request cycles, confidential internal notes, and authorized project/venture conversion.
6. **People & Teams** (`/team`): Organization directory, role hierarchy, and venture membership scoping.
7. **Resources & Finance** (`/finance`): Transparent status of capital allocation, venture budgets, and resource commitments (Phase 3 roadmap).
8. **Integrations** (`/integrations`): Connected services registry (GitHub, Google Drive, Webhooks) with cryptographic least-privilege security.
9. **Settings & Access** (`/settings`): Organization profile, membership invitation management, role updates, and audit logging.

---

## 4. Company Pulse Architecture & Data Flow

Company Pulse aggregates live operational data via `src/lib/server/pulse.ts` (`getCompanyPulseData()`):

```
       [ Client Request: / ]
                │
                ▼
        [ verifySession() ] ─── Account Inactive? ──> ForbiddenError
                │
                ├─────────────────────────────────────────────────┐
                ▼                                                 ▼
     [ Role: Founder / Staff ]                           [ Role: Creator ]
                │                                                 │
  ┌─────────────┼─────────────┐                     ┌─────────────┴─────────────┐
  │ Query:      │ Query:      │ Query:              │ Query:                    │ Query:
  │ Objectives  │ Ventures    │ Work Items &        │ Own Submissions           │ Authorized
  │ (Company)   │ (Internal + │ Decisions           │ & Creator Ventures        │ Projects
  │             │  Creator)   │                     │                           │
  └─────────────┼─────────────┘                     └─────────────┬─────────────┘
                ▼                                                 ▼
  [ Deterministic Health Engine ]                   [ Creator Scoped Pulse ]
  (evaluateProjectHealth)                                         │
                │                                                 │
                ▼                                                 │
  [ Attention Engine ]                                            │
  - Overdue milestones (due_date < now)                           │
  - Unresolved blockers (status = 'blocked')                      │
  - Pending decisions (status = 'proposed')                       │
                │                                                 │
                ▼                                                 ▼
  [ CompanyPulse View: Notion-Inspired Editorial Workspace Component ]
```

---

## 5. Schema Evolution & Reused Entities

### 5.1 Reused Existing Schema
- `companies`: Multi-tenant organization boundaries.
- `users`: Authenticated user profiles with roles (`founder`, `admin`, `manager`, `member`, `viewer`, `collaborator`, `creator`).
- `ventures` & `venture_members`: Multi-venture entity and venture-level scoped RBAC.
- `projects` & `project_members`: Project workspaces and initiative membership.
- `work_items` & `work_item_dependencies`: Tasks, milestones, deliverables, blockers, and dependency graphs.
- `entries` & `decisions`: Notes, research, and type-1/type-2 decision records.
- `submissions` & `submission_reviews`: Dual-origin opportunity intake with creator isolation and confidential reviewer notes.
- `audit_logs`: Immutable, append-only operational event logging.

### 5.2 Additive Migration: `20261021000005_company_pulse_and_strategy.sql`
1. **`company_objectives`**:
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE`
   - `title TEXT NOT NULL`, `description TEXT NOT NULL DEFAULT ''`
   - `time_horizon TEXT NOT NULL DEFAULT 'Q4 2026'`
   - `status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'achieved', 'paused', 'cancelled'))`
   - `target_metric TEXT NULL`, `current_metric_value TEXT NULL`
   - `owner_id UUID NULL REFERENCES users(id) ON DELETE SET NULL`
   - RLS policy: Read-accessible to active company members (creators excluded); modify-accessible to founders/admins.
2. **`ventures` Additions**:
   - `origin TEXT NOT NULL DEFAULT 'internal' CHECK (origin IN ('internal', 'creator'))`
   - `source_submission_id UUID NULL REFERENCES submissions(id) ON DELETE SET NULL`
   - `objective_id UUID NULL REFERENCES company_objectives(id) ON DELETE SET NULL`

---

## 6. GitHub Integration Readiness Contract

### Current Verified Status
**Unconnected / Contract Defined**: No live GitHub OAuth or webhook integration exists in the repository. The application truthfully displays "Pending Setup" and does not simulate fake commit graphs or mock repository feeds.

### Minimal Integration Contract
1. **Repository-to-Venture Mapping**:
   - Schema link: `venture_repositories(venture_id, project_id, github_repo_id, full_name, default_branch)`.
   - Repositories are explicitly mapped to authorized ventures and projects by administrators.
2. **Event Ingestion Categories**:
   - `push`: Commits parsed for task references (`fixes: WI-104`). Attributed as `execution` activity.
   - `pull_request`: Merged PRs stream as deliverable evidence.
   - `workflow_run` / `deployment`: CI test suite verification and deployment environment evidence.
   - `release`: Tagged software releases mapped to macro milestones.
3. **Least-Privilege Security**:
   - GitHub App installed with **read-only** repository contents and metadata access.
   - Zero source code storage or cloning on Crab HQ servers.
   - Inbound webhook endpoint `/api/integrations/github/webhook` verifies HMAC-SHA256 signatures via `GITHUB_WEBHOOK_SECRET`.
4. **Epistemic Limits (What Code Evidence Proves vs Does Not Prove)**:
   - *A commit proves developer activity; it does not prove working software.*
   - *A merged PR proves code delivery; it does not prove deployment.*
   - *A deployment proves availability; it does not prove user adoption or business success.*

---

## 7. Security Architecture & Boundary Verification

1. **Authentication & Invariant Enforcement**:
   - Server-side Data Access Layer (`src/lib/dal.ts`) validates sessions independently on every request.
   - Client-supplied IDs, roles, and authorship claims are never trusted.
2. **Cross-Tenant Isolation**:
   - Enforced by both PostgreSQL Row-Level Security policies and defensive server DAL filtering (`company_id = session.profile.companyId`).
3. **Creator Isolation**:
   - External creators can query only their own submissions (`submitter_id = session.authUserId`) and explicitly assigned ventures.
   - Reviewer deliberation notes (`is_internal = true`) are filtered out at both the Postgres RLS layer and the server module boundary.
   - Internal strategy, team directories, and engineering repos return `<AccessDenied />` or throw `ForbiddenError`.
4. **Private Note Isolation**:
   - Private entries are readable strictly and exclusively by their original author. Even organization founders cannot view another user's private notes.

---

## 8. Verification Matrix

| Verification Check | Target | Actual Result | Verification Method |
|:---|:---:|:---:|:---|
| **Unit & Integration Suite** | All tests passing | **PASS (112/112 tests)** | `npm test` via Vitest across 12 test suites |
| **Pulse Test Suite** | Tenant & role isolation | **PASS (5/5 tests)** | `src/lib/server/pulse.test.ts` |
| **ESLint Quality Gate** | 0 warnings, 0 errors | **PASS (0 warnings, 0 errors)** | `npm run lint` |
| **TypeScript Typecheck** | 0 compiler errors | **PASS (0 errors)** | `npx tsc --noEmit` |
| **Production Build** | All 18 routes compiled | **PASS (18/18 routes)** | `npm run build` |
| **CI Database Migration Runner** | Migrations 0–5 & RLS | **PREPARED (`scripts/run-db-tests.sh`)** | Local Postgres container test script |
| **Hosted Remote DB Verification** | Remote Supabase RLS | **UNVERIFIED (Remote credentials withheld)** | Documented reproducible steps in report |

---

## 9. Phased Roadmap & Next Steps

- **Completed**:
  - Stage 1: Organizational multi-tenant foundation & RBAC.
  - Stage 2A: Opportunity and creator intake domain with state machine.
  - Stage 2B: Creator intake experience, interactive Q&A cycle, review queue, and project/venture conversion.
  - Architecture Alignment: 9-section canonical Information Architecture and Company Pulse foundation.
- **Recommended Next Stage (Stage 3A: Strategy & Engineering Ingestion)**:
  1. Build interactive Strategy management workspace (objective creation modal, venture-objective linkage).
  2. Implement GitHub Webhook ingestion endpoint (`/api/integrations/github/webhook`) with HMAC signature verification to stream live commit and PR evidence.
  3. Establish venture milestones Gantt / roadmap timeline linking milestones to GitHub releases.
