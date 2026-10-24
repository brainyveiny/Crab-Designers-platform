# Crab HQ — Stage 1: Organizational and Authorization Foundation
## Architecture & Verification Summary Report

**Version:** 1.0.0-stage1  
**Timestamp:** 2026-10-21T10:30:00Z  
**Status:** COMPLETE & VERIFIED  
**Stage Boundary:** Stage 1 Foundation Complete — Ready for Stage 2 (Secure Shared Application Foundation)

---

## 1. Executive Summary

In accordance with the **Crab HQ Master Architecture & Implementation Plan**, Stage 1 delivers the foundational multi-tenant and multi-venture company operating platform architecture. Crab HQ is engineered as a **modular monolith** with a shared PostgreSQL database, strict organization and resource boundaries, scoped role-based access control (RBAC), and private-by-default records.

All changes were implemented additively and conservatively without discarding existing working functionality, resetting the database, or breaking existing entity references.

---

## 2. Multi-Tenant Organizational Model & Database Schema

### 2.1 Entity Hierarchy
The data model enforces the canonical operating hierarchy:
$$\text{Organization (Companies)} \longrightarrow \text{Ventures} \longrightarrow \text{Projects} \longrightarrow \text{Work Items} \longrightarrow \text{Entries / Decisions}$$

### 2.2 Forward Migration: `20261021000002_ventures_and_rbac.sql`
A forward-only, non-destructive migration was created and registered in `supabase/migrations/20261021000002_ventures_and_rbac.sql` with the following enhancements:

1. **Role Constraint Expansion**:
   - Expanded `users.role` check constraint to support all 6 organizational role tiers:
     `'founder'`, `'admin'`, `'manager'`, `'member'`, `'viewer'`, `'collaborator'`.
2. **Ventures Entity (`ventures`)**:
   - `id` (UUID, primary key)
   - `company_id` (UUID references `companies(id)` ON DELETE CASCADE)
   - `name`, `slug`, `description`
   - `status`: `'discovery' | 'validation' | 'building' | 'scaling' | 'paused' | 'spun_off' | 'archived'` (default `'discovery'`)
   - `lead_id` (UUID references `users(id)` ON DELETE SET NULL)
   - Composite unique constraint `uq_ventures_id_company (id, company_id)` ensuring strict composite foreign keys.
   - Unique slug constraint per organization `uq_ventures_company_slug (company_id, slug)`.
3. **Venture Memberships (`venture_members`)**:
   - Scoped venture team assignments: `(venture_id, user_id)` primary key.
   - Scoped roles: `'lead' | 'contributor' | 'viewer'`.
4. **Project Hierarchy Integration**:
   - Added `venture_id UUID REFERENCES ventures(id) ON DELETE SET NULL` to `projects`.
   - Preserved backward-compatible `division_id` while backfilling legacy divisions directly into ventures.
5. **Cross-Tenant Validation Database Triggers**:
   - `trg_ventures_lead_company_check`: Ensures venture lead belongs to the exact same `company_id` as the venture.
   - `trg_venture_members_company_check`: Prevents adding users to a venture belonging to a different tenant.
6. **Row-Level Security (RLS) Policies**:
   - RLS enabled on `ventures` and `venture_members`.
   - Access strictly gated via `users.company_id = auth.uid()` mapping and active membership verification.

---

## 3. Scoped Roles and Centralized Permission Engine

Centralized authorization is enforced via [`src/lib/permissions.ts`](src/lib/permissions.ts), eliminating duplicated security logic and frontend-only checks.

### 3.1 Permission Matrix

| Operation | Founder | Admin | Venture Lead | Project Manager | Team Member | Viewer / Advisor | Collaborator | Confidentiality Rules |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `view_organization` | Yes | Yes | Yes | Yes | Yes | Yes | Scoped | Read-only tenant overview |
| `manage_organization` | Yes | Yes | No | No | No | No | No | Org governance, invites, roles |
| `view_venture` | Yes | Yes | Yes (all/own) | Scoped | Scoped | Scoped | Explicit | Scoped by venture membership |
| `manage_venture` | Yes | Yes | Assigned | No | No | No | No | Venture settings and roadmap |
| `manage_venture_membership` | Yes | Yes | Assigned | No | No | No | No | Venture team management |
| `view_project` | Yes | Yes | Assigned venture | Assigned | Member | Explicit | Explicit | Hierarchy validated |
| `manage_project` | Yes | Yes | Assigned venture | Assigned | No | No | No | Project settings & milestones |
| `create_or_assign_work` | Yes | Yes | Assigned venture | Assigned | Assigned | No | No | Work item management |
| `view_confidential_resource` | Author only | Author only | Author only | Author only | Author only | Author only | Author only | **Author-only default (founder/admin cannot bypass)** |
| `create_or_approve_decision`| Yes | Yes | Assigned venture | No | No | No | No | Strategic approvals |
| `manage_integrations` | Yes | Yes | No | No | No | No | No | Organization-level webhooks/API |
| `export_or_delete_records` | Yes | Admin (limited) | Assigned (scoped) | No | No | No | No | Deletion safeguards |

### 3.2 Private Resource Isolation
Private notes and entries are strictly restricted to their original author:
```typescript
if (action === "view_confidential_resource") {
  if (context?.isPrivate && context.resourceAuthorId) {
    return context.resourceAuthorId === session.authUserId;
  }
}
```
*Neither Organization Founder nor Administrator status grants implicit access to another user's private records.*

---

## 4. Server-Side Data Access & Security Primitives

### 4.1 Data Access Layer (`src/lib/dal.ts`)
- Added `requirePermission(action, context)`: Server-side gate that validates active session, user status (`active`), and RBAC action permissions before allowing data operations.
- Added `canAccessVenture(ventureId, requiredRole)`: Validates whether the caller has the required venture-scoped role.

### 4.2 Organization & Membership Lifecycle (`src/lib/server/organization.ts`)
- `getOrganization`: Retrieves tenant information.
- `getOrganizationMembers`: Enumerates tenant members with roles and statuses.
- `getPendingInvitations`: Enumerates pending invites.
- `inviteMember`: Issues cryptographically secure, SHA-256 hashed invite tokens with 7-day expiration.
- `revokeInvitation`: Revokes pending invites with audit logging.
- `updateMemberRole`: Enforces hierarchy restrictions (prevents self-role elevation).
- `setMemberStatus`: Allows suspending or reactivating members.
- `removeMember`: Soft-deactivates accounts, revoking session access.
- `transferOrganizationOwnership`: Allows the current founder to designate a new founder with strict guardrails:
  - Caller must be an active founder.
  - Target must be an active tenant member.
  - Final founder safeguards prevent an organization from being left without an active founder.
- **Audit History**: Every membership, role, invite, and ownership event is immutably logged to `audit_logs`.

### 4.3 Ventures Management Module (`src/lib/server/ventures.ts`)
- `getVentures`: Retrieves all organization ventures with project counts and lead profiles.
- `getVentureById`: Retrieves specific venture details and associated projects.
- `createVenture`: Validates inputs via Zod, verifies lead tenant membership, creates venture record, auto-assigns lead membership, and creates audit log.
- `updateVenture`: Updates venture metadata/status with tenant verification.
- `addVentureMember`: Adds scoped member (`lead | contributor | viewer`) with tenant isolation checks.
- `updateVentureMemberRole`: Updates member role within a venture.
- `removeVentureMember`: Removes member from a venture.

---

## 5. Automated Verification & Quality Gates

### 5.1 Vitest Test Suites
All 82 tests pass across 9 test suites:
- `src/lib/permissions.test.ts` (16 tests): Tenant isolation, suspended account rejection, organization governance, venture lead scoping, project manager scoping, viewer write rejection, private note author isolation, decision approvals, deletion rules.
- `src/lib/server/organization-ventures.test.ts` (9 tests): Invitation lifecycle, secure token hashing, self-role escalation prevention, final founder protection, ownership transfer, venture creation, update, venture membership scoping, and audit trails.
- `src/lib/server/crud.test.ts` (8 tests): Multi-tenant database CRUD and validation.
- `src/lib/server/health.test.ts` (7 tests): Database and service health check tests.
- `src/lib/security.test.ts` (14 tests): Content-Security-Policy and header security.
- `src/lib/utils.test.ts` (14 tests): Utility and date formatting tests.
- `src/lib/env.test.ts` (5 tests): Environment schema validation tests.
- `src/app/projects/actions.test.ts` (5 tests): Project server action tests.
- `src/components/projects/task-validation.test.ts` (4 tests): Client validation tests.

```text
Test Files  9 passed (9)
     Tests  82 passed (82)
  Duration  6.64s
```

### 5.2 ESLint & TypeScript Compilation
- `npm run lint`: **0 errors, 0 warnings**
- `npx tsc --noEmit`: **0 type errors**

### 5.3 Next.js Turbopack Production Build
- `npm run build`: **Compiled successfully**
- Generated static and dynamic route manifests for `/`, `/login`, `/activity`, `/knowledge`, `/projects`, `/projects/[id]`, `/settings`.

---

## 6. Stage Boundary & Recommendations for Stage 2

Stage 1 is complete. Per the execution instructions:
> *"Stop at the Stage 1 boundary and present the implementation results before proceeding to Stage 2."*

### Next Steps for Stage 2 (Secure Shared Application Foundation):
1. Connect frontend views to the new `ventures` data model (add Venture selector and venture-filtered project views).
2. Implement organization & venture switcher in the application sidebar.
3. Build the Organization Settings -> Team & Invitations management UI using `src/lib/server/organization.ts`.
4. Implement reusable PermissionGuard components and access-denied states across client navigation.
