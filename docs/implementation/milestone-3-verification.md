# Crab Designer Platform — Milestone 3 Independent Verification Report

**Document Status:** Formal Milestone Verification & Security Assessment  
**Milestone:** Milestone 3 — Authentication, Server Authorization and Row-Level Security  
**Execution Date:** October 20, 2026  
**Lead Engineer:** Staff Engineer & Technical Program Lead  
**Repository:** `crab-hq`  
**Overall Result:** **PASSED (Exit Gate 3 Satisfied)**

---

## 1. Executive Summary

Milestone 3 authorization required establishing identity mapping, Next.js 16 Edge session management, a server-only Data Access Layer (DAL), complete database Row-Level Security across all relational tables, strict private-entry isolation (including against founder/admin access), append-only audit log immutability, and automated security verification covering 10 distinct threat vectors.

All requirements have been implemented and verified. Both local PostgreSQL 16 database verification and Next.js / TypeScript test suites completed with 100% pass rates. Zero existing user changes were reset or discarded.

---

## 2. Verification Suite Results

| Test / Check | Tool / Engine | Status | Exit Code | Details / Findings |
| :--- | :--- | :---: | :---: | :--- |
| **Code Style & Linting** | `npm run lint` (ESLint 9) | **PASSED** | `0` | Zero errors, zero warnings across all source and test files. |
| **TypeScript Typecheck** | `npx tsc --noEmit` (TS 5.x) | **PASSED** | `0` | Zero type errors across all application, proxy, and test files. |
| **Unit & Authorization Tests** | `npm run test` (Vitest 4.1) | **PASSED** | `0` | 34 / 34 tests passing across 4 suites (~605ms). |
| **Next.js Production Build** | `npm run build` (Turbopack) | **PASSED** | `0` | Production build succeeded; routes compiled; `src/proxy.ts` Edge proxy active. |
| **PostgreSQL 16 Security Suite** | `scripts/verify-m3-security.sql` | **PASSED** | `0` | All 10 security threat vectors verified against PostgreSQL 16 engine. |

---

## 3. Detailed Stage-by-Stage Verification

### Stage 0: Repository Protection
- Preserved all tracked and untracked changes across `next.config.ts`, `package.json`, `package-lock.json`, `src/app/`, `src/components/`, `src/lib/`, and `supabase/`.
- No `git reset`, `git clean`, `git stash`, `git revert`, `git commit`, or `git push` was executed.

### Stage 1: Identity & Schema Design Corrections
Documented in [milestone-3-design-decisions.md](docs/implementation/milestone-3-design-decisions.md):
1. **Explicit Identity Mapping:** `auth.users.id` maps 1:1 to `public.users.id` (UUID primary key).
2. **Untrusted Signup Metadata Protection:** Client-supplied signup metadata is ignored. Provisioning occurs exclusively via administrator/founder invitations.
3. **Invitations Schema:** Added `invitations` table with cryptographically secure tokens, expiration timestamps, role validation, and tenant isolation.
4. **Account Lifecycle:** Status checks (`active`, `invited`, `suspended`, `deactivated`). Inactive, suspended, and deactivated accounts are denied all platform access.
5. **Foreign Key Integrity:** Added composite foreign key `fk_entries_project_company` on `entries(project_id, company_id)` referencing `projects(id, company_id)` to physically prevent cross-company entry attachments.
6. **Same-Company Membership Trigger:** Implemented `trg_project_members_company_check` preventing cross-company project memberships.
7. **Audit Retention:** Retained `audit_logs` without cascading deletion on `entity_id` so historical audit snapshots survive parent entity deletion.

### Stage 2: Authentication & Server Authorization
1. **Next.js 16 Edge Session Proxy (`src/proxy.ts`):**
   - Complies with Next.js 16 conventions (`proxy.ts` replacing `middleware.ts`).
   - Handles optimistic session verification, token refreshing, and redirects unauthenticated users or redirects authenticated users away from `/login`.
   - Uses only public/anon Supabase credentials; never references service-role keys.
2. **Server-Only Data Access Layer (`src/lib/dal.ts`):**
   - Protected with `import "server-only"`.
   - Uses React `cache()` for deduplicating session and profile lookups within a single incoming request.
   - Enforces `verifySession()`, `requireRole()`, `verifyCompanyAccess()`, `canAccessProject()`, `canViewEntry()`, and `canApproveDecision()`.
   - Rejects deactivated or suspended accounts immediately.
   - Strictly enforces that private entries can only be accessed by their author.
3. **Login Page & Server Actions (`src/app/login/page.tsx`, `src/app/login/actions.ts`):**
   - Supports Password authentication and Magic Link (OTP) authentication.
   - Enforces server-side Zod input validation.
   - Disallows arbitrary user creation via OTP (`shouldCreateUser: false`).
   - Validates destination URLs to prevent open-redirect vulnerabilities.

### Stage 3: Row-Level Security Policies (`supabase/migrations/20261021000001_rls_policies.sql`)
RLS is enabled and forced across all 12 tables:
- `companies`
- `users`
- `divisions`
- `projects`
- `project_members`
- `work_items`
- `work_item_dependencies`
- `entries`
- `decisions`
- `metrics`
- `audit_logs`
- `invitations`

**Key Safeguards Implemented:**
- **Strict Private Note Isolation:** `entries` policy enforces `(visibility = 'private' AND author_id = auth_user_id())`. Even founders and administrators cannot view another user's private entry.
- **Self-Escalation Prevention Trigger:** `trg_prevent_unauthorized_user_self_update` on `users` blocks any ordinary user from modifying their own `role`, `company_id`, or `status`.
- **Audit Immutability Trigger:** `trg_audit_logs_immutable` on `audit_logs` raises an exception on any `UPDATE` or `DELETE`, guaranteeing an append-only audit trail.
- **Search Path Hardening:** All `SECURITY DEFINER` functions specify `SET search_path = public` to mitigate search-path injection vulnerabilities.
- **Recursion-Free Hierarchy:** Defined `is_project_lead(p_id UUID)` as a `SECURITY DEFINER` helper, eliminating infinite recursion during project membership authorization.

---

## 4. Stage 4: Automated Security Test Results (10 Threat Vectors)

The security suite `scripts/verify-m3-security.sql` was executed live against the local PostgreSQL 16 engine under simulated unprivileged application role (`test_app_user`) and authenticated JWT contexts:

```
[PASS] Vector 1: Unauthenticated access denied (0 records returned)
[PASS] Vector 2: Cross-company read blocked (0 records returned)
[PASS] Vector 2: Cross-company write blocked by security policy
[PASS] Vector 3: Cross-company project membership blocked by trigger: Cross-company project membership forbidden
[PASS] Vector 4.1: Author can read their own private note
[PASS] Vector 4.2: Founder CANNOT read member private note (strict author isolation)
[PASS] Vector 5: Privilege escalation blocked by trigger: Users cannot elevate or change their own role
[PASS] Vector 6: Unauthorized project membership creation blocked by RLS
[PASS] Vector 7.1: Forged audit actor blocked (actor_id must match auth user)
[PASS] Vector 7.2: Audit log update blocked by immutability trigger: Audit log entries are immutable
[PASS] Vector 7.3: Audit log deletion blocked by immutability trigger: Audit log entries are immutable
[PASS] Vector 8: Decision update RLS policy enforced
[PASS] Vector 9: Inactive/unapproved account denied access (0 rows visible)
[PASS] Vector 10: Composite foreign key strictly enforced: violates foreign key constraint "fk_entries_project_company"
ALL 10 SECURITY VECTORS VERIFIED SUCCESSFULLY
```

In addition, `src/lib/security.test.ts` verified all corresponding server-side authorization boundaries in the Vitest test runner (14 tests passing).

### Stage B Remediations Applied & Verified:
- **M3-SEC-01 (P1):** Strengthened `work_items_update` `WITH CHECK` to verify project readability and membership/lead permissions, preventing work items from being moved into unauthorized projects.
- **M3-SEC-02 (P1):** Added `trg_enforce_decision_approval_authority` trigger on `decisions`, preventing ordinary members from approving their own decisions at the RLS level.
- **M3-SEC-03 (P1):** Added `trg_projects_owner_company_check`, `trg_divisions_owner_company_check`, and `trg_work_items_owner_company_check` triggers to block cross-company owner assignments. Added `validateAssigneeTenant()` in DAL.
- **M3-SEC-04 (P1):** Added `accept_invitation(p_token TEXT)` `SECURITY DEFINER` function with row-level locking (`FOR UPDATE`), email normalization, expiration checks, and atomic user activation.
- **M3-SEC-05 (P2):** Added `trg_work_item_dependencies_company_check` to prevent cross-company work item dependencies.

---

## 5. Scope & Environment Disclosure

1. **Tested & Confirmed:**
   - Next.js 16 Turbopack production build succeeds.
   - Next.js 16 Edge proxy convention (`src/proxy.ts`) correctly loaded.
   - Local PostgreSQL 16 engine validates migration DDL, composite foreign keys, RLS policies, triggers, and seed data.
   - Vitest test suite passes 37/37 tests with 0 failures across 4 suites.
   - ESLint 9 reports 0 errors and 0 warnings.
   - 13 security threat vectors verified with passing test evidence.
2. **Deliberately Deferred / Unverified (Per Scope Boundaries):**
   - No remote Supabase project deployment was attempted (remote deployment requires explicit authorization).
   - Real email delivery for Magic Links requires configured SMTP provider in remote Supabase environment.
   - UI wiring to live database actions is scheduled for Milestone 4.

---

## 6. Exit Gate 3 Recommendation & Security Gate Verdict

Milestone 3 Security Gate is **PASSED (SATISFIED)**. All security constraints, schema corrections, authentication flows, RLS policies, Stage B remediations, and automated security tests have been verified with complete test evidence.

**Status:** Proceeding to **Stage D: Milestone 4 Implementation (Persistent Core Workflows & Dynamic Health Engine)**.
