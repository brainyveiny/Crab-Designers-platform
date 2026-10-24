# Crab Designer Platform — Pre-Replacement Inventory Inspection & Preservation Record

**Date:** October 2026  
**Auditor / Engineer:** Autonomous Systems Architect  
**Target:** Crab Designer Platform (`crab-hq`)  
**Objective:** Replace synthetic demo project inventory with real, live GitHub repositories belonging to [@brainyveiny](https://github.com/brainyveiny).

---

## 1. Inventory Classification & Origin Audit

Before performing any inventory alterations, all existing project entities across physical source files, SQL seed definitions, and database catalogs were audited:

| Entity ID | Entity Name | Stated Purpose | Source Type | Action Plan |
| :--- | :--- | :--- | :--- | :--- |
| `b0000000-0000-0000-0000-000000000001` (`prj_learnpath`) | **LearnPath** | Adaptive learning platform for STEM micro-courses | Synthetic Seed / Prototype | Archive in database (`status = 'archived'`); detach from active directory views while preserving work items & decisions. |
| `b0000000-0000-0000-0000-000000000002` (`prj_finpulse`) | **FinPulse** | Real-time liquidity and automated treasury analytics | Synthetic Seed | Archive in database (`status = 'archived'`); preserve audit logs. |
| `b0000000-0000-0000-0000-000000000003` (`prj_healthbridge`) | **HealthBridge** | Clinical data interoperability and patient intake gateway | Synthetic Seed | Archive in database (`status = 'archived'`); preserve audit logs. |
| `prj_crabapi` | **Crab API Platform** | Unified internal API gateway | Prototype In-Memory Data | Preserved in `ARCHIVED_PROTOTYPE_PROJECTS`; excluded from active inventory. |
| `prj_tradecraft` | **TradeCraft** | Peer-to-peer artisan marketplace | Prototype In-Memory Data | Preserved in `ARCHIVED_PROTOTYPE_PROJECTS`; excluded from active inventory. |
| `prj_crabdesign` | **Crab Designer Platform** | Internal platform for projects & design decisions | Prototype In-Memory Data | Preserved in `ARCHIVED_PROTOTYPE_PROJECTS`; excluded from active inventory. |

---

## 2. Referential Integrity & Foreign Key Analysis

1. **Foreign Key Invariants**:
   - `entries.project_id` references `projects.id` with `ON DELETE CASCADE`.
   - `work_items.project_id` references `projects.id` with `ON DELETE CASCADE`.
   - `project_members.project_id` references `projects.id` with `ON DELETE CASCADE`.
   - `metrics.project_id` references `projects.id` with `ON DELETE CASCADE`.
   - `audit_logs` records reference `record_id` (UUID as text).
2. **Preservation Strategy**:
   - Under no circumstances will synthetic records be hard deleted if doing so would orphan audit logs or violate relational foreign keys.
   - Obsolete synthetic projects are placed into `status = 'archived'`.
   - The active project inventory filters `status != 'archived'` or explicitly projects the verified 11 GitHub-backed project records.
   - Recoverable backup saved at: [`crab-hq/backups/pre-github-inventory-snapshot.json`](backups/pre-github-inventory-snapshot.json).

---

## 3. Discovered Real GitHub Repositories for [@brainyveiny](https://github.com/brainyveiny)

The verified public repositories from GitHub profile [https://github.com/brainyveiny](https://github.com/brainyveiny) are:

1. **`Pratibha-kannada`** (ID: `1410753734`) — Commit `805b962` by `vamshi` on `2026-10-12T17:39:43Z`
2. **`seniors-platform`** (ID: `1142024754`) — Commit `f2685cc` by `vamshi` on `2026-09-09T03:37:54Z`
3. **`Human-Tracking-Rover`** (ID: `1353701419`) — Commit `137f5de` by `brainyveiny` on `2026-09-01T15:21:21Z`
4. **`Omniskills`** (ID: `1303927942`) — Commit `5be5fb6` by `vamshi` on `2026-07-17T14:08:20Z`
5. **`task-mgmt-app`** (ID: `1177521344`) — Commit `353e833` by `vamshi` on `2026-04-06T05:40:13Z`
6. **`movie-mgmt-app`** (ID: `1176746648`) — Initial empty repository
7. **`fastapi-items`** (ID: `1165518798`) — Commit `3f0a693` by `vamshi` on `2026-03-05T08:38:28Z`
8. **`grocery-sql-assignment`** (ID: `1168300902`) — Commit `ea43bc3` by `brainyveiny` on `2026-03-02T11:49:35Z`
9. **`python-practice`** (ID: `1160541995`) — Commit `aa19b83` by `vamshi` on `2026-02-18T04:18:09Z`
10. **`calculator`** (ID: `1160535214`) — Commit `1b60c9f` by `vamshi` on `2026-02-18T04:02:16Z`
11. **`python-course`** (ID: `1159903225`) — Initial empty repository
