# Crab Designer Platform — Phase 1 Dependency Matrix & Critical Path Analysis

**Document Status:** Architectural Dependency Matrix & Sequencing Analysis  
**Version:** 1.0.0  
**Date:** October 2026  
**Author:** Staff Engineer & Technical Program Lead  
**Target Entity:** Crab Inc. / Crab Designer Platform (`crab-hq`)  
**Cross-Reference:** [Phase 1 Authoritative Roadmap](docs/implementation/phase-1-authoritative-roadmap.md) | [Phase 1 Progress Tracker](docs/implementation/phase-1-progress.md)

---

## 1. Executive Dependency Architecture

This document maps all task-level dependencies across the six Phase 1 implementation milestones. It identifies:
1. **Zero-Prerequisite Tasks**: Work that can begin immediately on the local codebase without waiting for external infrastructure or database provisioning.
2. **Database-Blocked Tasks**: Tasks that require a local or remote PostgreSQL / Supabase instance.
3. **Security-Blocked Tasks**: Tasks that strictly require active authentication middleware and Row-Level Security (RLS) enforcement before execution.
4. **The Critical Path**: The longest sequence of dependent activities that dictates the minimum delivery time for Phase 1.

```
[Independent Local Work]
   T1.1 (ESLint Fixes) ──────┐
   T1.2 (Fix 404 Links) ─────┼──► [Exit Gate 1]
   T1.3 (Task Dialog) ───────┤         │
   T1.4 (Vitest Harness) ────┘         ▼
                                [External Setup: Supabase Instance]
                                       │
                                       ▼
                                T2.1 (Env Validation)
                                       │
                                       ▼
                                T2.2 (Schema Migration) ──► T2.3 (Seed Data)
                                       │
                                       ▼
                                [Exit Gate 2]
                                       │
                                       ▼
                                T3.1 (Middleware) ◄──► T3.2 (Login Page)
                                       │
                                       ▼
                                T3.3 (RLS Policies)
                                       │
                                       ▼
                                T3.4 (Security Tests)
                                       │
                                       ▼
                                [Exit Gate 3]
                                       │
                                       ▼
                                T4.1, T4.2 (Server Actions) ◄──► T4.4 (Health Engine)
                                       │
                                       ▼
                                T4.3, T4.5 (UI Integration to Database)
                                       │
                                       ▼
                                [Exit Gate 4]
                                       │
                                       ▼
                                T5.1, T5.2, T5.3 (Automated Test Suite)
                                       │
                                       ▼
                                T5.4 (CI Pipeline)
                                       │
                                       ▼
                                [Exit Gate 5]
                                       │
                                       ▼
                                T6.1 (Audit Logging) ◄──► T6.2 (Empty/Loading States)
                                       │
                                       ▼
                                T6.3, T6.4 (Docs & Readiness Review)
                                       │
                                       ▼
                                [Exit Gate 6: Phase 1 Complete]
```

---

## 2. Complete Task Dependency Matrix

| Task ID | Task Title | Milestone | Direct Prerequisites | Prerequisite Type | Can Run in Parallel? | Blocked by External Setup? | Blocks |
| :--- | :--- | :---: | :--- | :--- | :---: | :---: | :--- |
| **T1.1** | Fix React 19 Compiler ESLint Violations | M1 | None | None (Code only) | Yes (with T1.2, T1.3, T1.4) | No | Exit Gate 1, T5.4 |
| **T1.2** | Fix Command Palette Broken 404 Routes | M1 | None | None (Code only) | Yes (with T1.1, T1.3, T1.4) | No | Exit Gate 1, T5.3 |
| **T1.3** | Replace `window.prompt()` with Task Modal | M1 | None | None (Code only) | Yes (with T1.1, T1.2, T1.4) | No | Exit Gate 1, T4.3 |
| **T1.4** | Install & Configure Vitest Test Harness | M1 | None | None (Code only) | Yes (with T1.1, T1.2, T1.3) | No | Exit Gate 1, T3.4, T5.1 |
| **T2.1** | Supabase Config & Zod Env Schema | M2 | Exit Gate 1 | Code / Config | No (first task of M2) | Yes (needs Supabase URL/keys) | T2.2, T3.1 |
| **T2.2** | Core Relational Schema Migration | M2 | T2.1 | Database | No | Yes (needs running DB) | T2.3, T3.3, T4.1 |
| **T2.3** | Database Seed Script (Synthetic IDs) | M2 | T2.2 | Database | No | Yes (needs running DB) | Exit Gate 2 |
| **T3.1** | Route Protection Middleware | M3 | Exit Gate 2 | Code / Auth | Yes (with T3.2) | No (uses local config) | Exit Gate 3 |
| **T3.2** | Login / Authentication Flow Page | M3 | Exit Gate 2 | Code / UI | Yes (with T3.1) | No (uses local config) | Exit Gate 3 |
| **T3.3** | Database Row-Level Security (RLS) | M3 | T2.2, T3.1 | Security / Database | No | Yes (needs running DB) | T3.4, T4.1 |
| **T3.4** | Automated Security Test Suite | M3 | T1.4, T3.3 | Security / Code | No | Yes (needs running DB) | Exit Gate 3, T4.1 |
| **T4.1** | Server Actions for Work Items | M4 | Exit Gate 3 | Code / Database | Yes (with T4.2, T4.4) | No | T4.3, T5.2 |
| **T4.2** | Server Actions for Entries & Decisions | M4 | Exit Gate 3 | Code / Database | Yes (with T4.1, T4.4) | No | T4.3, T5.2 |
| **T4.3** | Wire Project Workspace to Server Actions | M4 | T1.3, T4.1, T4.2 | Code / UI | No | No | Exit Gate 4, T5.3 |
| **T4.4** | Centralized Health Calculation Engine | M4 | Exit Gate 3 | Code / Logic | Yes (with T4.1, T4.2) | No | T4.5, T5.1 |
| **T4.5** | Wire Command Center to Live Database | M4 | T4.1, T4.4 | Code / UI | No | No | Exit Gate 4, T5.3 |
| **T5.1** | Health Engine Unit Tests | M5 | T1.4, T4.4 | Testing / Code | Yes (with T5.2, T5.3) | No | T5.4 |
| **T5.2** | Server Action Integration Tests | M5 | T1.4, T4.1, T4.2 | Testing / Code | Yes (with T5.1, T5.3) | Yes (needs test DB) | T5.4 |
| **T5.3** | UI Component Regression Tests | M5 | T1.4, T4.3, T4.5 | Testing / UI | Yes (with T5.1, T5.2) | No | T5.4 |
| **T5.4** | CI Pipeline Configuration | M5 | T1.1, T5.1, T5.2, T5.3 | DevOps / Code | No | No | Exit Gate 5 |
| **T6.1** | Immutable Audit Logging Service | M6 | Exit Gate 5 | Code / Database | Yes (with T6.2, T6.3) | No | Exit Gate 6 |
| **T6.2** | Empty, Loading & Error State Polish | M6 | Exit Gate 5 | Code / UI | Yes (with T6.1, T6.3) | No | Exit Gate 6 |
| **T6.3** | Setup & Onboarding Documentation | M6 | Exit Gate 5 | Documentation | Yes (with T6.1, T6.2) | No | Exit Gate 6 |
| **T6.4** | Phase 1 Final Readiness Assessment | M6 | T6.1, T6.2, T6.3 | Verification | No | No | Phase 1 Complete |

---

## 3. Critical Path Analysis

The critical path represents the minimum sequential chain of dependent tasks:

$$\text{Critical Path} = \mathbf{T1.1} \rightarrow \mathbf{T2.1} \rightarrow \mathbf{T2.2} \rightarrow \mathbf{T3.3} \rightarrow \mathbf{T3.4} \rightarrow \mathbf{T4.1} \rightarrow \mathbf{T4.3} \rightarrow \mathbf{T5.2} \rightarrow \mathbf{T5.4} \rightarrow \mathbf{T6.1} \rightarrow \mathbf{T6.4}$$

### Critical Path Milestones:
1. **Linter & Interaction Correctness** (`T1.1`): Unblocks clean build baseline.
2. **Environment Validation & Schema Migration** (`T2.1` $\rightarrow$ `T2.2`): Unblocks all database access.
3. **RLS Security Policies & Security Testing** (`T3.3` $\rightarrow$ `T3.4`): Enforces least privilege; unblocks persistent server mutations.
4. **Server Actions & UI Wiring** (`T4.1` $\rightarrow$ `T4.3`): Delivers real persistence for tasks and notes.
5. **Integration Testing & CI** (`T5.2` $\rightarrow$ `T5.4`): Confirms regression-free build pipeline.
6. **Auditability & Readiness Sign-off** (`T6.1` $\rightarrow$ `T6.4`): Closes Phase 1.

---

## 4. Parallelization Opportunities (Non-Critical Path)

The following workstreams can execute concurrently alongside the critical path:

- **Workstream A (UI Polish & Modals)**:
  - `T1.2` (Fix Command Palette 404 links) and `T1.3` (Task modal) can proceed immediately in parallel with `T1.1` (ESLint fixes) and `T1.4` (Vitest setup).
- **Workstream B (Authentication UI)**:
  - `T3.2` (Login page UI) can be styled and constructed in parallel with `T3.1` (Middleware route protection).
- **Workstream C (Health Calculation Engine)**:
  - `T4.4` (Health engine pure calculation logic) and `T5.1` (Health engine unit tests) can be written completely independently of database actions because `calculateProjectHealth()` is a pure TypeScript function.
- **Workstream D (Documentation & Skeletons)**:
  - `T6.2` (Loading skeletons and empty states) and `T6.3` (Setup documentation) can be drafted in parallel with `T6.1` (Audit logging service).

---

## 5. External Setup & Environmental Prerequisites

| External Prerequisite | Required By | Description & Provisioning Plan |
| :--- | :---: | :--- |
| **Supabase Instance (Local or Cloud)** | `T2.1` | PostgreSQL database with PostgREST, Auth schema, and pgcrypto extensions. Provision via local Docker (`npx supabase start`) or cloud dashboard. |
| **Environment Secrets (`.env.local`)** | `T2.1` | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Must never be committed to git. |
| **GitHub Actions Secrets** | `T5.4` | Repository secrets configured for CI test runs (test database URL or local service container in GitHub Actions workflow). |

---

## 6. Risk-Triggered Blocking Conditions

The following conditions require halting forward progress on dependent tasks until resolved:

1. **Failure of `npm run lint`**: If `T1.1` is not complete, no new features may be committed.
2. **Missing Database Instance**: If Supabase credentials are not provided, work stops at `T2.1`. Workstream C (pure TypeScript health engine) may continue, but database tasks remain blocked.
3. **Security Test Failure in `T3.4`**: If any RLS negative test fails (e.g., User B can see User A's private notes), **all Milestone 4 workflow integrations are strictly halted** until RLS policies are patched.
4. **Data Mixing Violation**: If any code attempts to read from `prototype-data.ts` in production routes after Milestone 4, the build must be failed.
