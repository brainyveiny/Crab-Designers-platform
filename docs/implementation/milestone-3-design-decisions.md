# Crab Designer Platform — Milestone 3 Identity & Authorization Design Decisions

**Document Status:** Formal Architecture & Security Specification  
**Milestone:** Milestone 3 — Authentication, Server Authorization & RLS Enforcement  
**Auditor / Lead:** Staff Engineer & Technical Program Lead  
**Target Repository:** `crab-hq`  

---

## 1. Identity Mapping & Profile Provisioning

### 1.1 Direct 1-to-1 Mapping (`auth.users.id` == `public.users.id`)
- `public.users.id` is explicitly identical to Supabase's `auth.users.id`.
- Foreign key: In Supabase environments, `public.users(id)` references `auth.users(id) ON DELETE CASCADE`.
- This ensures `auth.uid()` returned by Supabase JWTs directly matches `owner_id`, `author_id`, `actor_id`, and `user_id` across all relational tables without costly subqueries or intermediate lookups.

### 1.2 Untrusted Client Signup Metadata Protection
- Supabase Auth allows users to pass arbitrary JSON in `raw_user_meta_data` via `supabase.auth.signUp({ options: { data: { ... } } })`.
- **Security Rule:** The database trigger and application Data Access Layer **strictly ignore** authorization claims in user metadata (e.g., `role`, `company_id`, `status`).
- Any new self-service signup defaults unconditionally to:
  - `role = 'member'` (cannot self-appoint as `founder` or `admin`).
  - `status = 'invited'` or `'suspended'` until verified against a trusted invitation or approved by an administrator.

### 1.3 Trusted Company Provisioning & Invitations
- An `invitations` table records administrative invites:
  - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
  - `company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE`
  - `email TEXT NOT NULL`
  - `role TEXT NOT NULL CHECK (role IN ('manager', 'member', 'admin'))` (Disallows inviting secondary `founder`)
  - `invited_by UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE`
  - `token TEXT NOT NULL UNIQUE`
  - `expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days')`
  - `accepted_at TIMESTAMPTZ NULL`
- When a user signs up, the profile creation trigger checks for a matching unexpired invitation by email. If found, it links the user to the inviting `company_id` with the pre-approved `role` and activates the account (`status = 'active'`).
- If no valid invitation exists and no company exists, the initial user creation is restricted to administrative/seed provisioning.

---

## 2. Inactive Users, Deactivation & Ownership Transfer

1. **Deactivated / Suspended Account Enforcement:**
   - `users.status IN ('active', 'invited', 'suspended', 'deactivated')`.
   - The security-definer helper functions `auth_user_company_id()` and `auth_user_role()` require `WHERE id = auth.uid() AND status = 'active'`.
   - If an account is suspended or deactivated, helper functions return `NULL`. Because all RLS policies require a non-null company match, all reads, inserts, updates, and deletes are instantly denied across the entire database.
2. **Single-Threaded Ownership & Deletion Guard:**
   - `projects.owner_id` has `ON DELETE RESTRICT`.
   - An active venture DRI cannot be hard-deleted from the database while owning active projects. The administrator or founder must explicitly reassign project ownership before account deletion can proceed.
3. **Historical Retention vs. Cascade:**
   - `audit_logs`: Uses scalar `entity_id TEXT` (NOT a foreign key cascade). Audit logs survive permanently even if the referenced user, project, or task is deleted.
   - `entries` & `decisions`: Author deletion is prevented (`ON DELETE RESTRICT`) so institutional knowledge and CDR decision approvals are preserved.
   - `projects`: Division deletion sets `division_id = NULL` (`ON DELETE SET NULL`), retaining the project under the company umbrella.

---

## 3. Tenant Isolation & Cross-Company Boundary Guards

1. **Composite Foreign Key on `entries`:**
   - In M2, `entries` referenced `projects(id)` and `companies(id)` independently.
   - M3 introduces `CONSTRAINT fk_entries_project_company FOREIGN KEY (project_id, company_id) REFERENCES projects(id, company_id) ON DELETE CASCADE`.
   - This eliminates the cross-company entry attack vector.
2. **Project Membership Same-Company Constraint:**
   - A database trigger `trg_project_members_company_check` validates that `NEW.user_id` belongs to the exact same `company_id` as `NEW.project_id`. Attempts to add users from other companies to a project fail with a database exception.

---

## 4. Next.js 16 Edge Proxy & Data Access Layer (DAL)

1. **Edge Proxy (`src/proxy.ts`):**
   - Next.js 16 convention replacing deprecated `middleware.ts`.
   - Operates optimistically at the network edge: inspects session cookies and redirects unauthenticated users to `/login`.
   - Does not perform direct database queries to avoid latency on prefetched routes.
2. **Data Access Layer (`src/lib/dal.ts`):**
   - Marked `import 'server-only'`.
   - Wrapped in React `cache()`.
   - Implements `verifySession()`: queries Supabase Auth server client, resolves active `public.users` identity, and returns authenticated user context.
   - Enforces resource-level authorization (e.g., checking if user is DRI or project member) in Server Actions before performing mutations.
   - Never trusts client-supplied `company_id`, `role`, or `author_id`.

---

## 5. Row-Level Security (RLS) Policy Architecture

All 11 tables enforce RLS:
- **Private Notes:** `visibility = 'private' AND author_id = auth.uid()`. Strictly inaccessible to any other user, including founders and admins.
- **Cross-Company Isolation:** Enforced via `company_id = auth_user_company_id()`.
- **Audit Logs:** Immutable. Zero `UPDATE` and zero `DELETE` policies defined. `INSERT` requires `actor_id = auth.uid()`.
- **Search Path Hardening:** All `SECURITY DEFINER` functions explicitly set `SET search_path = public` to prevent schema search path hijacking.
