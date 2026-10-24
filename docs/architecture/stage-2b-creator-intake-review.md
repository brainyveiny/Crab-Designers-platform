# Crab HQ — Stage 2B: Creator Intake and Review Experience
## Architecture & Verification Summary Report

**Version:** 1.0.0-stage2b  
**Timestamp:** 2026-10-22T10:38:00Z  
**Status:** COMPLETE & VERIFIED  
**Stage Boundary:** Stage 2B Complete — Full End-to-End Creator Intake & Internal Review System Operational

---

## 1. Executive Summary

Stage 2B operationalizes the actual **Crab Creator-First Business Model**:
1. **Creator-First Intake**: External creators propose opportunities, pitches, and businesses without transferring intellectual property, equity, or proprietary algorithms.
2. **Confidentiality & Isolation**: Creators can view and manage only their own submissions. Internal reviewer deliberations and internal notes are strictly isolated and never returned to external creators.
3. **Interactive Information Request Cycle**: Reviewers can ask clarifying questions, placing submissions into `needs_information`. Creators can respond and optionally update their problem/solution statements, returning the opportunity to `under_review`.
4. **Internal Review Workspace**: A dedicated, permission-gated review queue allowing Crab staff to evaluate submissions, log confidential internal deliberation notes, assign reviewers, issue rationale-backed decisions (accept, reject, defer), and safely convert accepted submissions into projects or ventures with duplicate-conversion prevention.

---

## 2. Implemented User Workflows & Routes

### 2.1 Creator-Facing Experience
- `/submissions`: Creator dashboard showing all submissions belonging to the authenticated creator, current statuses, next action badges (e.g. "Action Required: Respond to Reviewer"), and filter tabs.
- `/submissions/new`: Polished submission wizard with title, description, problem, solution, categorized support checklists (`funding`, `technical`, `design`, `distribution`, `advisory`, `legal`, `operations`), and a mandatory Creator IP Non-Transfer Acknowledgment.
- `/submissions/[id]`: Submission detail page with an interactive Creator Action Center:
  - Respond to reviewer requests for information (inline form returning status to `under_review`).
  - Submitter withdrawal with confirmation modal.
  - Creator-visible review timeline (submission, status transitions, reviewer requests, submitter responses, terminal decisions).
  - Explicit omission of internal reviewer deliberation notes.

### 2.2 Internal Reviewer Experience
- `/review`: Review Queue gated to users with `review_submission` permission (`founder`, `admin`, `manager`, `member`). Creators navigating directly are rejected with `<AccessDenied />`.
  - Queue metrics: Total Queue, Under Review, Needs Information, Accepted.
  - Filters by Status (`under_review`, `needs_information`, `accepted`, `rejected`, `deferred`) and Origin (`Creator Pitches` vs `Internal Crab`).
  - Quick claim and direct review action button.
- `/review/[id]`: Full Evaluation Workspace:
  - Dossier view: description, problem, solution, requested support categories, submitter identity.
  - Reviewer decision modals: Start Review, Request Information, Accept, Reject, Defer (with mandatory rationales).
  - Reviewer assignment / self-claim button.
  - **Confidential Internal Notes Thread**: Isolated internal deliberations thread with real-time add note capability.
  - **Conversion into Project or Venture**: For accepted submissions, an authorized conversion modal allowing target selection (`project` or `venture`), name, purpose, and venture association with duplicate conversion prevention.

---

## 3. Database Schema & Migration Changes

### Migration: `supabase/migrations/20261021000004_submission_review_notes.sql`
- **`is_internal` Flag**: Added `is_internal BOOLEAN NOT NULL DEFAULT false` column to `submission_reviews`.
- **Constraint Expansion**: Expanded `action` check constraint to include `'internal_note'`.
- **Row-Level Security (RLS) Isolation**:
  Replaced `submission_reviews_select_policy` so that while founders, admins, and assigned reviewers can inspect all records, submitters (creators) can **only select records where `is_internal = false`**.
- **Performance Index**: Added index on `submission_reviews(is_internal)`.

---

## 4. Server Boundary & Confidentiality Enforcement

1. **Double-Layered Isolation**:
   - Database layer: Postgres RLS prevents external creators from querying internal notes.
   - Server module layer: `getSubmissionReviews()` checks caller permissions and enforces `.eq("is_internal", false)` as well as an in-memory defensive post-filter `reviews.filter((r) => !r.isInternal)`.
2. **State Machine Verification**:
   - `submitted` $\rightarrow$ `under_review` $\leftrightarrow$ `needs_information` $\rightarrow$ `accepted` | `rejected` | `deferred` | `withdrawn`.
   - `respondToInformationRequest()` validates submitter identity (`submission.submitter_id === session.authUserId`) and current status `needs_information`. Non-submitters are rejected with `ForbiddenError`.
   - Status updates require rationales when consequential (`rejected`, `deferred`, `needs_information`).
3. **Safe Conversion**:
   - Only `accepted` submissions can be converted.
   - Idempotency enforced via database unique constraint `uq_submissions_conversion` and server-side checks. Duplicate conversion attempts throw `Error`.
   - Conversion does not transfer creator IP, grant organization-wide permissions, or create equity contracts automatically.

---

## 5. Verification & Quality Gates

| Verification Gate | Result | Notes |
|:---|:---:|:---|
| Unit & Integration Tests (`npm test`) | **PASS** | 107/107 tests passing across 11 test suites |
| Submissions Domain Suite (`submissions.test.ts`) | **PASS** | 16 tests covering creator intake, isolation, internal note isolation, creator responses, and reviewer assignment |
| ESLint (`npm run lint`) | **PASS** | 0 errors, 0 warnings |
| TypeScript Check (`npx tsc --noEmit`) | **PASS** | 0 errors |
| Production Build (`npm run build`) | **PASS** | All 13 routes compiled and optimized |

---

## 6. Manual Setup & Testing Instructions

1. **To test as an External Creator**:
   - Log in or run session with role `"creator"`.
   - Navigate to `/submissions` $\rightarrow$ View "My Submissions" dashboard.
   - Click "Submit Opportunity" $\rightarrow$ Fill out wizard at `/submissions/new` and submit.
   - Opportunity appears in dashboard with `submitted` status.
2. **To test as an Internal Crab Reviewer**:
   - Log in or run session with role `"founder"` or `"admin"`.
   - Navigate to `/review` $\rightarrow$ View incoming opportunity in queue.
   - Click into `/review/[id]`:
     - Click "Claim & Start Review" $\rightarrow$ status updates to `under_review`.
     - Click "Request Info" $\rightarrow$ enter question $\rightarrow$ transitions to `needs_information`.
     - Add internal note $\rightarrow$ verify note appears with confidential badge.
   - Switch to creator view:
     - Verify the information request banner appears.
     - Verify internal note is **completely absent**.
     - Type response and submit $\rightarrow$ status returns to `under_review`.
   - Return to reviewer view:
     - Click "Accept" $\rightarrow$ status becomes `accepted`.
     - Click "Convert to Project / Venture" $\rightarrow$ confirm $\rightarrow$ linked project/venture created.
