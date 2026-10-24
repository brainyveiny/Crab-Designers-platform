# Crab Designer Platform — Milestone 3 Final Security Review

**Document Status:** Authoritative Security Architecture & Audit Report  
**Date:** October 21, 2026  
**Auditor:** Staff Software Engineer, Application Security Engineer & Database Architect  
**Scope:** Complete review of all 12 tables, migrations, RLS policies, security-definer functions, identity & invitation lifecycle, audit integrity, and test suites.  
**Repository:** `crab-hq`

---

## 1. Executive Summary & Security Posture

Milestone 3 established authentication, multi-tenant isolation, row-level security (RLS), and server-side authorization across the Crab Designer Platform. This final security review independently analyzes the implementation of all 12 core tables:
1. `companies`
2. `users`
3. `divisions`
4. `projects`
5. `project_members`
6. `work_items`
7. `work_item_dependencies`
8. `entries`
9. `decisions`
10. `metrics`
11. `audit_logs`
12. `invitations`

### Overall Assessment
- **Baseline Strength:** Strong multi-tenant foundation. The use of composite foreign keys (`fk_work_items_project_company`, `fk_entries_project_company`), `SET search_path = public` on all `SECURITY DEFINER` functions, strict private note isolation, and immutability triggers on `audit_logs` provides robust defense in depth.
- **P0 Defects:** **0** confirmed P0 vulnerabilities (no unauthenticated data leaks or global privilege bypasses).
- **P1 Defects:** **4** confirmed P1 defects (work item project reassignment, decision approval enforcement at RLS level, cross-company assignee validation, atomic invitation acceptance).
- **P2 Defects:** **1** confirmed P2 defect (cross-project dependency validation).
- **Informational Findings:** **2** findings regarding audit log immutability boundaries and test role separation.

---

## 2. In-Depth Domain Review

### A. Identity and Invitations

| Requirement | Implementation Status | Evidence / Analysis |
| :--- | :---: | :--- |
| **Identity Mapping (`auth.users.id` to `public.users.id`)** | **Verified** | Schema primary key `users.id UUID` directly corresponds to `auth.users.id`. `auth.uid()` is referenced across all RLS helper functions. |
| **Untrusted Metadata Protection** | **Verified** | `raw_user_meta_data` from client signup requests is strictly ignored. The application does not permit self-signup to create active users or tenants. |
| **Invitation Token Entropy & Storage** | **Verified** | `invitations.token TEXT NOT NULL UNIQUE` stores cryptographically random strings. Indexed for fast lookup. |
| **Invitation Expiration & Single-Use** | **Remediation Required (P1)** | Schema defines `expires_at` and `accepted_at`. However, a database-level atomic acceptance routine (`accept_invitation`) was missing, risking race conditions under concurrent requests. |
| **Email Normalization & Verification** | **Remediation Required (P1)** | Normalization (`LOWER(TRIM(email))`) must be strictly enforced during invitation creation and acceptance. |
| **Account Lifecycle & Suspension** | **Verified** | `auth_user_company_id()` and `auth_user_role()` require `status = 'active'`. Deactivated, suspended, and invited accounts are denied all data access by RLS. |
| **Public Founder / Tenant Creation** | **Verified** | Public signups cannot create a company or founder. Creation is restricted to seed data or administrative provisioning. |

### B. Row-Level Security (RLS) Across All 12 Tables

| Table | SELECT | INSERT | UPDATE | DELETE | Review Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `companies` | Same Company | Superuser Only | Founder Only | Superuser Only | Properly isolated. Non-founders cannot update company name/slug. |
| `users` | Same Company | Admin Provisioned | Self (Profile only) / Admin | Superuser Only | `trg_prevent_unauthorized_user_self_update` blocks self-escalation of role, company_id, or status. |
| `divisions` | Same Company | Admin/Founder | Admin/Founder | Admin/Founder | Division ownership isolated by company. |
| `projects` | Readable (Member, Lead, Founder, Public) | Founder/Admin/Manager | Project Lead | Owner / Founder | Strong visibility model. Prevents cross-company reads and writes. |
| `project_members` | Readable Project | Project Lead | Project Lead | Project Lead | `trg_project_members_company_check` blocks cross-company memberships. |
| `work_items` | Readable Project | Project Member / Admin | Assigned / Member / Admin | Owner / Admin / Project Owner | **P1 Defect:** `work_items_update` `WITH CHECK` missing project membership check during reassignment. |
| `work_item_dependencies` | Readable Project | Member / Admin | Member / Admin | Member / Admin | **P2 Defect:** Lacks validation that `blocker_id` belongs to the same tenant. |
| `entries` | Private (Author ONLY), Project, Company | Author in Readable Project | Author ONLY | Author ONLY | **Strict Author Isolation:** Founders/admins cannot view private notes authored by others. Composite FK prevents cross-company attachment. |
| `decisions` | Inherits Entry | Author / Admin / Manager | Author / Admin / Approver | Superuser / Entry Cascade | **P1 Defect:** Author who is a non-lead could approve their own decision at RLS level. |
| `metrics` | Readable Project | Member / Admin / Manager | Member / Admin / Manager | Member / Admin / Manager | Bound to readable projects within company. |
| `audit_logs` | Admin / Founder ONLY | Authenticated (Actor matches self) | **BLOCKED** | **BLOCKED** | `trg_audit_logs_immutable` rejects any `UPDATE` or `DELETE`. |
| `invitations` | Admin / Founder ONLY | Admin / Founder ONLY | Admin / Founder ONLY | Admin / Founder ONLY | Restricted to company administrators. |

### C. Audit Integrity

- **Actor Attribution:** Non-privileged users can only insert audit rows where `actor_id = auth_user_id() OR actor_id IS NULL`. Attempting to forge `actor_id` to another user fails RLS check `audit_logs_insert_actor`.
- **Immutability Trigger:** `trg_audit_logs_immutable` triggers `BEFORE UPDATE OR DELETE ON audit_logs` and raises an exception.
- **Security Boundary Disclosure:** As required by sound security engineering, the audit log is immutable against application users and non-superusers. Database administrators, superusers, and processes with `ALTER TABLE DISABLE TRIGGER` retain physical database access.

### D. Security-Definer Functions

All `SECURITY DEFINER` functions in `supabase/migrations/20261021000001_rls_policies.sql` were inspected:
- `auth_user_company_id()`: `STABLE SECURITY DEFINER SET search_path = public`
- `auth_user_role()`: `STABLE SECURITY DEFINER SET search_path = public`
- `is_project_member(p_id UUID)`: `STABLE SECURITY DEFINER SET search_path = public`
- `is_project_readable(p_id UUID)`: `STABLE SECURITY DEFINER SET search_path = public`
- `is_project_lead(p_id UUID)`: `STABLE SECURITY DEFINER SET search_path = public`
- `prevent_unauthorized_user_self_update()`: `SECURITY DEFINER SET search_path = public`

**Findings:**
1. All functions explicitly specify `SET search_path = public`, preventing search-path hijacking attacks.
2. `is_project_lead` directly queries `projects` and `project_members` without calling recursive policies, guaranteeing recursion-free execution.
3. Execution grants: In production, functions should be granted strictly to `authenticated` and `service_role`.

### E. Test Validity

- **PostgreSQL Test Suite (`scripts/verify-m3-security.sql`):**
  Executes queries under an unprivileged role `test_app_user` with explicit `SET ROLE test_app_user` and `SET request.jwt.claim.sub`. This confirms that PostgreSQL RLS is genuinely enforced rather than bypassed by superuser privileges.
- **Application Test Suite (`src/lib/security.test.ts`):**
  Uses Vitest to test the server Data Access Layer (`src/lib/dal.ts`). Validates session verification, account suspension, cross-company access denial, strict private note protection, and decision approval checks.

### F. Account Deletion and Retention

Foreign-key constraint analysis:
- `projects.owner_id`: `ON DELETE RESTRICT`
- `divisions.owner_id`: `ON DELETE RESTRICT`
- `work_items.owner_id`: `ON DELETE RESTRICT`
- `entries.author_id`: `ON DELETE RESTRICT`
- `users.company_id`: `ON DELETE RESTRICT`

**Result:** Hard deletion of a user who owns projects, divisions, tasks, or authored entries is physically prevented by the relational engine. Account lifecycle requires deactivating the account (`status = 'deactivated'`) or performing an explicit ownership transfer before deletion. Historical business records and audit snapshots are preserved.

---

## 3. Findings Register

### Finding M3-SEC-01 (P1): Work Item Project Reassignment Privilege Bypass
- **Severity:** P1 (High)
- **Source File:** `supabase/migrations/20261021000001_rls_policies.sql`, lines 298-311
- **Attack Scenario:** An authorized user updates a work item and changes `project_id` to a private project within the same company where they have no membership or write permissions. The existing `work_items_update` `WITH CHECK` clause only verified `company_id = auth_user_company_id()`.
- **Status:** Confirmed
- **Remediation:** Add `AND is_project_readable(project_id) AND (is_project_member(project_id) OR auth_user_role() IN ('founder', 'admin', 'manager'))` to `work_items_update` `WITH CHECK`.
- **Test Evidence:** Add automated test in `src/lib/security.test.ts` verifying that moving a work item into an unauthorized project is rejected.

### Finding M3-SEC-02 (P1): Decision Approval Authority Enforcement at RLS Level
- **Severity:** P1 (High)
- **Source File:** `supabase/migrations/20261021000001_rls_policies.sql`, lines 428-442
- **Attack Scenario:** In `decisions_update`, the policy permits `entries.author_id = auth_user_id()` to perform updates. While DAL enforces `canApproveDecision()`, a client submitting an update directly via Supabase client could alter `status = 'approved'` and `approver_id = auth_user_id()`, approving their own decision without project owner or founder authority.
- **Status:** Confirmed
- **Remediation:** Add trigger `trg_enforce_decision_approval_authority` verifying that changing status to `'approved'` or `'rejected'` requires `auth_user_role() IN ('founder', 'admin')` or ownership of the parent project.
- **Test Evidence:** Add automated test in `scripts/verify-m3-security.sql` and `src/lib/security.test.ts`.

### Finding M3-SEC-03 (P1): Cross-Company Assignee Integrity
- **Severity:** P1 (High)
- **Source File:** `supabase/migrations/20261021000000_core_schema.sql`, lines 66, 89, 136
- **Attack Scenario:** `projects.owner_id`, `divisions.owner_id`, and `work_items.owner_id` reference `users(id)` without a composite foreign key verifying matching `company_id`. A malicious user could set `owner_id` to a UUID belonging to another company's user.
- **Status:** Confirmed
- **Remediation:** Implement trigger `trg_validate_owner_same_company` on `projects`, `divisions`, and `work_items` to ensure assigned owner belongs to the same tenant.
- **Test Evidence:** Automated verification script testing cross-tenant assignment rejection.

### Finding M3-SEC-04 (P1): Atomic Invitation Acceptance Procedure
- **Severity:** P1 (High)
- **Source File:** `supabase/migrations/20261021000001_rls_policies.sql`, lines 9-24
- **Attack Scenario:** Missing atomic stored procedure to accept invitations. Without row-level locking (`FOR UPDATE`) and atomic transaction execution, an invitation could be accepted multiple times, expired invitations could be claimed, or email mismatches could occur under concurrent requests.
- **Status:** Confirmed
- **Remediation:** Implement `accept_invitation(p_token TEXT)` `SECURITY DEFINER` function with `FOR UPDATE` lock, email normalization, expiration checks, atomic `public.users` activation, and audit logging.
- **Test Evidence:** Add test case covering expired, revoked, mismatched, and valid invitation acceptance.

### Finding M3-SEC-05 (P2): Cross-Project Dependency Integrity
- **Severity:** P2 (Medium)
- **Source File:** `supabase/migrations/20261021000001_rls_policies.sql`, lines 340-353
- **Attack Scenario:** `work_item_dependencies` validates permissions on `blocked_id`, but does not verify that `blocker_id` belongs to the same company and is accessible to the user.
- **Status:** Confirmed
- **Remediation:** Add trigger or policy check ensuring `blocker_id`'s company matches `blocked_id`'s company.
- **Test Evidence:** Test cross-company dependency rejection.

### Finding M3-SEC-06 (Informational): Audit Log Immutability Scope
- **Severity:** Informational
- **Source File:** `supabase/migrations/20261021000001_rls_policies.sql`, lines 480-490
- **Details:** The audit log is immutable against application users, authenticated sessions, and RLS contexts. Superusers and direct database administrators retain physical database access. This is documented as the standard PostgreSQL security boundary.

---

## 4. Stage A Gate Determination

**Verdict:** Stage A Security Review complete.  
**Action Required:** Remediate P1 findings (M3-SEC-01 through M3-SEC-04) and P2 finding (M3-SEC-05) in **Stage B** before opening the Milestone 4 Gate.
