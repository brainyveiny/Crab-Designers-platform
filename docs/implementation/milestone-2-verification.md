# Crab Designer Platform — Milestone 2 Verification Report

**Milestone:** Milestone 2 — Database Foundation, Relational Schema & Migrations  
**Status:** **COMPLETED & VERIFIED**  
**Execution Date:** October 20, 2026  
**Auditor / Engineer:** Staff Engineer & Technical Program Lead  
**Target Repository:** `crab-hq`  

---

## 1. Executive Summary

Milestone 2 of the approved Phase 1 implementation roadmap has been executed, tested on an actual local PostgreSQL engine, and independently verified.

All work strictly adhered to the authorized scope:
- Established a clean, relational PostgreSQL schema via version-controlled migrations.
- Separated public client environment variables from server execution; strictly excluded `SUPABASE_SERVICE_ROLE_KEY` from the client schema.
- Reconciled the database schema with Crab's multi-venture operating model without premature speculative tables.
- Implemented and verified synthetic, idempotent seed fixtures.
- Preserved all existing user changes with zero Git commits, pushes, resets, or stashes.
- Verified all four core code quality gates (`npm run lint`, `npx tsc --noEmit`, `npm run test`, `npm run build`) with exit code 0.

### Milestone 2 Scorecard

| Task / Objective | Target | Final State | Verification Result |
| :--- | :--- | :--- | :---: |
| **T2.1: Supabase Config & Zod Env** | Validated env schema + browser/server client factories | `src/lib/env.ts`, `client.ts`, `server.ts` implemented; `SUPABASE_SERVICE_ROLE_KEY` excluded | **PASS** |
| **T2.2: Core Database Migration** | 11 core relational tables with constraints, indexes, triggers | `20261021000000_core_schema.sql` executed cleanly on local PostgreSQL 16 engine | **PASS** |
| **T2.3: Synthetic Seed Dataset** | Repeatable, non-destructive test fixtures | `supabase/seed.sql` executed and verified idempotent (`ON CONFLICT DO NOTHING`) | **PASS** |
| **Live Database Verification** | Live PostgreSQL syntax and constraint testing | Executed against local PostgreSQL 16 (`psql.exe`); constraints verified | **PASS** |
| **Lint Verification** | Clean code hygiene, 0 errors, 0 warnings | `npm run lint` exits with code 0 | **PASS** |
| **TypeScript Typecheck** | Zero type errors across new modules | `npx tsc --noEmit` exits with code 0 | **PASS** |
| **Automated Tests** | Vitest test suite passing | 23/23 tests pass in 510ms (includes 5 new env tests) | **PASS** |
| **Next.js Production Build** | Full application build succeeds | `npm run build` exits with code 0 | **PASS** |

---

## 2. Operating Model & Schema Reconciliation

Prior to finalizing migration DDL, the proposed tables were reconciled against [src/types/index.ts](src/types/index.ts) and Crab's corporate governance requirements.

### Table-to-Workflow Mapping
| Table Name | Operating Model Purpose | Primary Keys & Foreign Keys | Key Constraints & Indexes |
| :--- | :--- | :--- | :--- |
| `companies` | Multi-venture corporate umbrella entity. | `id UUID PK` | Unique `slug`, `updated_at` trigger. |
| `users` | Directory of founders, managers, and members. | `id UUID PK`, `company_id FK` | Unique `email`, `role` and `status` CHECKs. Index on `company_id`. |
| `divisions` | Business verticals (Education, Tech, Healthcare, Marketplace). | `id UUID PK`, `company_id FK`, `owner_id FK` | Composite unique `(id, company_id)`. Index on `company_id`, `owner_id`. |
| `projects` | Venture initiative container with single-threaded DRI. | `id UUID PK`, `company_id FK`, `division_id FK`, `owner_id FK` | Foreign key `(division_id, company_id)` enforces same-company boundary. `stage` CHECK ($1 \le \text{stage} \le 7$). Indexes on `company_id`, `owner_id`, `status`. |
| `project_members` | Explicit project-level RBAC (`owner`, `manager`, `contributor`, `viewer`). | Composite PK `(project_id, user_id)` | Foreign keys cascade on delete. Index on `user_id`. |
| `work_items` | Tasks, deliverables, milestones, experiments, and blockers. | `id UUID PK`, `project_id FK`, `company_id FK`, `owner_id FK` | Foreign key `(project_id, company_id)` enforces same-company scoping. `status`, `priority`, and `type` CHECKs. Indexes on `status`, `owner_id`, `due_date`. |
| `work_item_dependencies` | Task blocking relationships (directed acyclic graph). | Composite PK `(blocked_id, blocker_id)` | Anti-self-loop constraint `CHECK (blocked_id != blocker_id)`. Index on `blocker_id`. |
| `entries` | Private thoughts, shared updates, research memos, decisions. | `id UUID PK`, `company_id FK`, `project_id FK` (nullable), `author_id FK` | `visibility` CHECK (`private`, `project`, `company`). Index on `(author_id, visibility)`. |
| `decisions` | Crab Decision Records (CDRs) extending entries with governance semantics. | `entry_id UUID PK FK -> entries(id)` | 1-to-1 extension of entries. `reversibility` CHECK (`type_1`, `type_2`), `status` CHECK. Indexes on `status`, `approver_id`. |
| `metrics` | Quantitative workspace health indicators. | `id UUID PK`, `project_id FK` | `category` and `freshness` CHECKs. Index on `project_id`. |
| `audit_logs` | Append-oriented audit trail. | `id UUID PK`, `company_id FK`, `actor_id FK` (nullable) | Scalar `entity_id TEXT` (deliberately NOT an FK cascade) ensuring audit retention after entity deletion. |

### Resolution of Architectural Questions
1. **Company vs. Division Scoping:**
   Projects belong unconditionally to a `company_id` and optionally to a `division_id`. A composite foreign key constraint `FOREIGN KEY (division_id, company_id) REFERENCES divisions(id, company_id) ON DELETE SET NULL` strictly prevents cross-company leakage (a project in Company A cannot reference a division in Company B).
2. **Ownership vs. Membership:**
   Every project and work item requires an explicit `owner_id` (single-threaded DRI) with `ON DELETE RESTRICT` to prevent orphan projects. Multi-user team participation is represented in `project_members`.
3. **Private vs. Shared Entries:**
   The `visibility` column establishes semantic scoping (`private`, `project`, `company`). Private notes default to `visibility = 'private'`. *In accordance with Milestone 2 instructions, this column establishes the relational contract but is not claimed as an access control mechanism until RLS is implemented and verified in Milestone 3.*
4. **Decisions Extending Entries:**
   The `decisions` table uses `entry_id` as its primary key referencing `entries(id) ON DELETE CASCADE`. Decisions inherit the rich-text title and body from `entries` while maintaining specialized governance fields (`reversibility`, `approver_id`, `superseded_by`).
5. **Audit Record Survival on Entity Deletion:**
   In `audit_logs`, `entity_id` is stored as scalar `TEXT`, NOT a cascading foreign key. When a work item or project is deleted, its historical audit record and `before_state` JSON snapshot survive intact. This is not claimed as tamper-proof WORM storage, but as an append-oriented PostgreSQL logging structure.

---

## 3. Environment & Supabase Client Implementation (T2.1)

### Files Created:
1. `src/lib/env.ts`:
   - Zod schema validating `NEXT_PUBLIC_SUPABASE_URL` (valid URL format), `NEXT_PUBLIC_SUPABASE_ANON_KEY` (non-empty string), and `NEXT_PUBLIC_APP_URL` (defaults to `http://localhost:3000`).
   - Throws clear diagnostic errors detailing missing variables.
   - `SUPABASE_SERVICE_ROLE_KEY` is strictly excluded from the client schema.
2. `src/lib/supabase/client.ts`:
   - Browser client factory utilizing `@supabase/ssr` `createBrowserClient`.
   - Uses exclusively public, publishable credentials.
3. `src/lib/supabase/server.ts`:
   - Server client factory utilizing `@supabase/ssr` `createServerClient`.
   - Integrates with Next.js 15/16 asynchronous `cookies()` API.
   - Operates under the user's authenticated session without service-role key leakage.
4. `src/lib/env.test.ts`:
   - 5 unit tests validating rejection of missing URLs, malformed URLs, empty keys, successful parsing with defaults, and strict exclusion of service-role keys from the schema shape.

---

## 4. Database Migration & Seed Verification (T2.2 & T2.3)

### Migration File:
`supabase/migrations/20261021000000_core_schema.sql`

### Seed File:
`supabase/seed.sql`
- Contains synthetic test fixtures with deterministic UUID vectors (`c000...`, `a000...`, `d000...`, `b000...`).
- Populates 1 synthetic company, 3 synthetic users, 4 synthetic divisions, 3 synthetic projects (LearnPath, FinPulse, HealthBridge), work items (including 1 blocked blocker item), dependencies, entries, CDR-001 decision, metrics, and audit log.
- Uses `ON CONFLICT DO NOTHING` for 100% repeatability.

### Live PostgreSQL Engine Verification:
Because a local PostgreSQL 16 engine (`postgresql-x64-16`) was detected running on the host, a temporary scratch database (`crab_test_migration_db`) was created to execute live DDL and DML validation:

1. **Migration Execution:**
   Command: `psql.exe -U postgres -d crab_test_migration_db -f supabase/migrations/20261021000000_core_schema.sql`
   Result: **Clean exit (code 0)**. 11 tables, 29 indexes, 7 updated_at triggers, and 1 trigger function created without error.
2. **Seed Execution (First Run):**
   Command: `psql.exe -U postgres -d crab_test_migration_db -f supabase/seed.sql`
   Result: **Clean exit (code 0)**. All records inserted successfully.
3. **Idempotency Execution (Second Run):**
   Command: `psql.exe -U postgres -d crab_test_migration_db -f supabase/seed.sql`
   Result: **Clean exit (code 0)**. Returned `INSERT 0 0` across all statements; zero duplicate-key errors.
4. **Constraint Verification:**
   - Anti-self-loop dependency check: Tested `chk_no_self_dependency` by inserting self-referencing work item; engine returned `ERROR: violates check constraint "chk_no_self_dependency"`.
   - Project stage check: Tested `projects_stage_check` by inserting stage 9; engine returned `ERROR: violates check constraint "projects_stage_check"`.
5. **Audit Log Retention Verification:**
   - Deleted project `'b0000000-0000-0000-0000-000000000001'`.
   - Queried `audit_logs WHERE entity_id = 'b0000000-0000-0000-0000-000000000001'`.
   - Result: Returned `1` row intact; audit record survived entity cascade.
6. **Cleanup:**
   - Scratch database dropped (`DROP DATABASE crab_test_migration_db`). No lingering test databases left behind.

---

## 5. Local Code Quality Verification Commands

| Command | Exit Code | Result Summary |
| :--- | :---: | :--- |
| `npm run lint` | `0` | 0 errors, 0 warnings. |
| `npx tsc --noEmit` | `0` | Zero type errors. |
| `npm run test` | `0` | 23/23 tests pass (14 utils tests, 4 route tests, 5 env tests). |
| `npm run build` | `0` | Production build compiles 7 static/dynamic routes successfully. |

---

## 6. Strict Exclusions Check

- **No Auth / Middleware:** No edge middleware or login flows were implemented (reserved for M3).
- **No RLS Claims:** No RLS policies were written or claimed as verified security (reserved for M3).
- **No UI Wiring:** Current prototype UI continues using `prototype-data.ts`; no server actions or UI mutations were wired to the database (reserved for M4).
- **No In-Flight Changes Lost:** All uncommitted user changes preserved; no git commits or push operations performed.

---

## 7. Exit Gate Determination

**Milestone 2 Exit Criteria Checklist:**
- [x] Zod environment schema throws clear error if Supabase variables are missing.
- [x] Core migration applies cleanly with zero SQL errors (verified on PostgreSQL 16 engine).
- [x] All 11 tables verified in database catalog.
- [x] Foreign keys, cascading constraints, and check constraints verified.
- [x] Seed script executes and populates initial reference records without error (repeatability verified).

**Determination: MILESTONE 2 IS OFFICIALLY COMPLETE.**  
Execution is stopped. Awaiting explicit authorization for Milestone 3 (Authentication, Server Authorization & RLS Enforcement).
