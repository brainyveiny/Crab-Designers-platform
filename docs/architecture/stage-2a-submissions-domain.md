# Crab HQ — Stage 2A: Creator and Opportunity Domain Foundation
## Architecture & Verification Summary Report

**Version:** 1.0.0-stage2a  
**Timestamp:** 2026-10-21T11:30:00Z  
**Status:** COMPLETE & VERIFIED  
**Stage Boundary:** Stage 2A Foundation Complete — Ready for Stage 2B (Submission Intake & Review Workflows)

---

## 1. Executive Summary

In Stage 2A, Crab HQ evolves its domain model to support the actual **Crab Business Model**:
- Crab accepts both **internally initiated opportunities** (from Crab personnel) and **external creator submissions** (from independent external founders and creators).
- **Creator Autonomy & IP Protection**: External creators retain legal ownership of their projects. Crab provides agreed-upon strategic services, funding, technical infrastructure, design resources, operational mentorship, and partnership collaboration.
- **Strict Creator Confidentiality**: An authenticated creator can only access and view their own submissions. They have zero visibility into other creators' submissions, internal crab opportunities, reviewer deliberations, or confidential evaluations.
- **Lifecycle & Review Traceability**: Submissions follow an explicit finite state machine with immutable review history and audit logging.
- **Explicit Conversion**: Accepted submissions can be converted into projects or ventures through an authorized, idempotent server operation without automatically creating legal commitments or assuming IP transfers.

All additions are forward-only, preserving existing organizations, ventures, projects, RBAC, RLS, and audit infrastructures.

---

## 2. Domain Schema & Database Migration

### 2.1 Forward Migration: `20261021000003_submissions_domain.sql`

Registered in `supabase/migrations/20261021000003_submissions_domain.sql` and `scripts/run-db-tests.sh`:

1. **Role Expansion**:
   - Expanded `users.role` check constraint to include `'creator'`:
     `'founder'`, `'admin'`, `'manager'`, `'member'`, `'viewer'`, `'collaborator'`, `'creator'`.
   - Updated `invitations.role` check constraint identically.

2. **Submissions Table (`submissions`)**:
   - `id` (UUID, primary key)
   - `company_id` (UUID references `companies(id)` ON DELETE CASCADE)
   - `origin` (`'internal' | 'external'`)
   - `submitter_id` (UUID references `users(id)` ON DELETE RESTRICT)
   - `title` (TEXT, NOT NULL)
   - `description` (TEXT, NOT NULL)
   - `problem` (TEXT, nullable)
   - `solution` (TEXT, nullable)
   - `requested_support` (JSONB, NOT NULL DEFAULT `'[]'::jsonb`) — supports structured categories (`funding`, `technical`, `design`, `advisory`, `legal`, `operations`) with notes and requested amounts.
   - `status` (`'submitted' | 'under_review' | 'needs_information' | 'accepted' | 'rejected' | 'deferred' | 'withdrawn'`)
   - `reviewer_id` (UUID references `users(id)` ON DELETE SET NULL)
   - `decision_rationale` (TEXT, nullable)
   - `decision_date` (TIMESTAMPTZ, nullable)
   - `converted_entity_type` (`'project' | 'venture' | NULL`)
   - `converted_entity_id` (UUID, nullable)
   - `confidentiality_level` (`'standard' | 'restricted' | 'highly_confidential'`)
   - `created_at`, `updated_at` (TIMESTAMPTZ)
   - Composite Unique: `uq_submissions_id_company (id, company_id)`
   - Unique Conversion: `uq_submissions_conversion (converted_entity_type, converted_entity_id)` preventing cross-linking and duplicate conversions.

3. **Submission Review History Table (`submission_reviews`)**:
   - `id` (UUID, primary key)
   - `submission_id` (UUID references `submissions(id)` ON DELETE CASCADE)
   - `reviewer_id` (UUID references `users(id)` ON DELETE RESTRICT)
   - `action` (`'assign' | 'request_information' | 'respond_information' | 'accept' | 'reject' | 'defer' | 'comment'`)
   - `previous_status`, `new_status` (`text`)
   - `notes` (TEXT, nullable)
   - `created_at` (TIMESTAMPTZ)

4. **Integrity Triggers**:
   - `trg_submissions_submitter_company_check`: Enforces that `submitter_id` belongs to the exact same `company_id`.
   - `trg_submissions_reviewer_company_check`: Enforces that `reviewer_id` belongs to the exact same `company_id`.

5. **Row-Level Security (RLS)**:
   - RLS enabled on `submissions` and `submission_reviews`.
   - **Creator isolation**: Creators can only query submissions where `submitter_id = auth.uid()`.
   - **Internal members**: Can see internal opportunities and assigned/authorized external submissions.
   - **Founders & Admins**: Can view and manage all submissions in their company intake.

---

## 3. Submission Lifecycle & State Machine

```
   [ Creator / Team Member ]
             |
             v
        [submitted]
             |
             | (review starts)
             v
       [under_review] <------------------------+
         |          |                          |
         |          | (request info)           | (submitter responds)
         |          v                          |
         |    [needs_information] -------------+
         |
         +------------+---------------+
         |            |               |
         v            v               v
    [accepted]   [rejected]      [deferred]
         |
         v (authorized conversion)
   [Project / Venture]

   * Note: A submitter may transition to [withdrawn] from submitted, under_review, or needs_information.
```

### Transition Rules:
- `submitted` -> `under_review`, `withdrawn`
- `under_review` -> `needs_information`, `accepted`, `rejected`, `deferred`, `withdrawn`
- `needs_information` -> `under_review`, `withdrawn`
- Terminal states: `accepted`, `rejected`, `deferred`, `withdrawn`.
- An information request cannot silently accept or reject.
- Rejection, deferral, and acceptance require rationale and are recorded in `submission_reviews` and `audit_logs`.

---

## 4. Authorization & Confidentiality Enforcement

1. **Role Enforcement**:
   - `creator`: Can only submit with `origin: "external"`. Automatically forced by the server module.
   - Cannot view internal workspace, internal submissions, or other creators' submissions.
2. **Server-Side Guard (`canAccessSubmission`)**:
   - Validates authenticated session and active account status.
   - Rejects cross-tenant access with `ForbiddenError`.
   - Distinguishes creator vs reviewer vs founder/admin.
   - Verifies actions: `create_submission`, `view_submission`, `review_submission`, `convert_submission`.
3. **Audit Trail**:
   - Every review action records an entry in `submission_reviews`.
   - Status changes and conversions record structured audit events via `logAuditEvent()`.

---

## 5. Project & Venture Conversion

- **Authorized Operation**: Only `founder`, `admin`, or assigned `reviewer` can trigger conversion.
- **Prerequisite**: Submission must be in `accepted` status.
- **Idempotency**: Checked via DB unique constraint and server-side check. Duplicate conversion attempts throw `ConflictError`.
- **IP Protection**: Conversion explicitly sets up a project (status: `planning`) or venture (status: `discovery`) linked via `converted_entity_type` and `converted_entity_id`. It does **not** grant organization-wide membership, infer legal ownership, or transfer intellectual property rights.

---

## 6. Verification & Quality Gates

| Verification Gate | Result | Notes |
|:---|:---:|:---|
| Unit & Integration Tests (`npm test`) | **PASS** | 102/102 tests passing across 11 test suites |
| Submissions Suite (`submissions.test.ts`) | **PASS** | 11 comprehensive lifecycle, isolation & conversion tests |
| TypeScript Check (`npx tsc --noEmit`) | **PASS** | 0 errors |
| ESLint (`npm run lint`) | **PASS** | 0 warnings, 0 errors |
