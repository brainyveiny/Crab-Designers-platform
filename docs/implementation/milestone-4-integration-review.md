# Crab Designer Platform — Milestone 4 Integration Review

**Document Status:** Formal Integration Audit & Verification Review  
**Date:** October 21, 2026  
**Auditor:** Staff Software Engineer, QA Architect & Application Security Engineer  
**Repository:** `crab-hq`

---

## 1. Executive Summary

Milestone 4 implemented the database persistence modules (`src/lib/server/projects.ts`, `src/lib/server/work-items.ts`, `src/lib/server/entries.ts`, `src/lib/server/metrics.ts`, `src/lib/server/health.ts`), establishing Zod input validation, RLS defense in depth, tenant boundaries, and audit logging.

However, an independent end-to-end trace from the UI layer to the database revealed an **integration gap**:
- The Next.js page components (`src/app/projects/page.tsx`, `src/app/projects/[id]/page.tsx`, `src/app/page.tsx`) were still importing and rendering prototype data from `src/lib/prototype-data.ts`.
- The UI client components (`TaskCreateDialog` in `src/components/projects/task-dialog.tsx` and `WorkDatabaseTab` in `src/components/projects/project-workspace.tsx`) were modifying local React component state in memory (`setItems`), generating synthetic IDs (`wi_${Date.now()}`), and **never executing Server Actions to persist mutations to PostgreSQL**.
- Changes made through the task dialog and Kanban board were lost immediately upon browser refresh.

This review details the exact state of every user action and specifies the remediation plan to connect the UI to the server persistence layer.

---

## 2. Feature-by-Feature Integration Verification Matrix

| Feature / User Action | UI Entry Point | Server Action / Persistence Module | Database Table | Integration Status | Findings / Integration Gap |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **Authentication & Login** | `src/app/login/page.tsx` | `src/app/login/actions.ts` | `auth.users`, `public.users` | **Fully connected** | Email/Password and OTP actions validate input with Zod, authenticate via Supabase Auth, and redirect via Edge proxy. |
| **Session & Proxy Navigation** | `src/proxy.ts` | `src/proxy.ts`, `src/lib/dal.ts` | Supabase Session Cookies | **Fully connected** | Next.js 16 Edge proxy validates tokens with `@supabase/ssr`, redirects unauthenticated users or authenticated users on `/login`. |
| **List Projects** | `src/app/projects/page.tsx` | `src/lib/server/projects.ts` (`getProjects`) | `projects`, `divisions` | **Partially connected** | Backend query implemented and tested, but `projects/page.tsx` still renders `PROTOTYPE_PROJECTS`. |
| **View Project Detail** | `src/app/projects/[id]/page.tsx` | `src/lib/server/projects.ts` (`getProjectById`) | `projects` | **Partially connected** | Backend query implemented and tested, but route reads `PROTOTYPE_PROJECTS.find(id)`. |
| **Create Project** | New Project Button | `src/lib/server/projects.ts` (`createProject`) | `projects`, `audit_logs` | **Unreachable via UI** | Action exists on backend with role & tenant checks, but no modal/form is wired in UI. |
| **List Work Items** | `WorkDatabaseTab` | `src/lib/server/work-items.ts` (`getWorkItems`) | `work_items`, `work_item_dependencies` | **Partially connected** | Backend query exists; page passes static `PROTOTYPE_WORK_ITEMS` down as props. |
| **Create Work Item (Task Dialog)** | `TaskCreateDialog` | `src/lib/server/work-items.ts` (`createWorkItem`) | `work_items`, `audit_logs` | **Local-only state** | Dialog generates `wi_${Date.now()}` and updates React state; does not invoke `createWorkItem`. Data disappears on refresh. |
| **Update Work Item Status** | Kanban Column / Table Select | `src/lib/server/work-items.ts` (`updateWorkItem`) | `work_items`, `audit_logs` | **Local-only state** | `handleStatusChange` only calls `setItems`; does not call `updateWorkItem`. Changes lost on refresh. |
| **Private Notes Isolation** | `NotionNotesTab` | `src/lib/server/entries.ts` (`getEntries`) | `entries` | **Partially connected** | RLS policy and DAL author isolation verified in tests; UI displays static `PROTOTYPE_ENTRIES`. |
| **Decision Approval** | Decisions Tab | `src/lib/server/entries.ts` (`approveDecision`) | `decisions`, `audit_logs` | **Partially connected** | DAL and RLS trigger `trg_enforce_decision_approval_authority` verified; UI not wired to trigger approval action. |
| **Project Health Calculation** | Health Badge / Attention Panel | `src/lib/server/health.ts` (`evaluateProjectHealth`) | Derived from `work_items` & `entries` | **Partially connected** | Engine verified by 7 unit tests; UI reads static `PROTOTYPE_PROJECT_HEALTH`. |
| **Activity Feed** | `src/app/activity/page.tsx` | `audit_logs` query | `audit_logs` | **Prototype state** | Reads static `PROTOTYPE_ACTIVITY`. |

---

## 3. Confirmed Integration Gaps & Root Cause

1. **Missing Server Action Bridge in Route Handlers:**
   The server persistence modules in `src/lib/server/` were implemented as pure server-only libraries (`import "server-only"`), but client components cannot import server-only modules directly. Next.js App Router requires explicit Server Actions marked with `"use server"` to be exposed to client forms and event handlers.
2. **Disconnected Task Creation Flow:**
   In `src/components/projects/task-dialog.tsx`, `handleSubmit` creates an in-memory object and passes it to `onTaskCreated(newTask)`. It does not call an asynchronous server action, nor does it wait for database confirmation.
3. **Disconnected Status Mutation Flow:**
   In `src/components/projects/project-workspace.tsx`, `handleStatusChange` only updates local React state without persisting to the `work_items` table.
4. **Static Route Prop Injection:**
   `src/app/projects/page.tsx` and `src/app/projects/[id]/page.tsx` pass prototype constants directly to child components instead of checking for authenticated live data.

---

## 4. Remediation Plan (Small, Scoped Integration Fixes)

1. **Expose Server Actions (`src/app/projects/actions.ts`):**
   - Create `"use server"` action `createWorkItemAction` that invokes `createWorkItem` from `src/lib/server/work-items.ts`.
   - Create `"use server"` action `updateWorkItemStatusAction` that invokes `updateWorkItem` from `src/lib/server/work-items.ts`.
   - Create `"use server"` action `createProjectAction` that invokes `createProject` from `src/lib/server/projects.ts`.
   - Maintain graceful fallback for demo/unauthenticated environments so prototype preview continues to function when Supabase credentials are not configured.
2. **Wire `TaskCreateDialog` to Server Action:**
   - Modify `handleSubmit` in `src/components/projects/task-dialog.tsx` to dispatch `createWorkItemAction`.
   - Display server error message if validation fails.
   - Revalidate path on success so newly created tasks persist across page refreshes.
3. **Wire Kanban / Table Status Updates:**
   - Update `handleStatusChange` in `src/components/projects/project-workspace.tsx` to call `updateWorkItemStatusAction`.
4. **Wire Server Queries in Project Pages:**
   - In `src/app/projects/page.tsx` and `src/app/projects/[id]/page.tsx`, attempt to fetch live projects, work items, and entries via DAL when a live session exists. Evaluate health dynamically with `evaluateProjectHealth`.
5. **Add Automated Integration Tests:**
   - Validate that Server Actions invoke database persistence, create audit logs, and reject invalid/cross-tenant inputs.
