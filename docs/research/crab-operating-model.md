# Crab Inc. Corporate Operating Model: Multi-Venture Governance & Execution

**Document Status:** Approved Operational Architecture  
**Version:** 1.0.0  
**Scope:** Governance structure, venture lifecycle, authority allocation, meeting cadence, resource allocation, and risk management across all Crab Inc. initiatives.

---

## 1. Corporate Architecture: The "Federated Studio" Operating Model

Crab Inc. is structured neither as a monolithic functional corporation nor as a passive financial holding company. It operates as a **Federated Venture Studio**: a central platform providing high-leverage shared corporate capabilities to autonomous, single-threaded venture teams.

```
                    ┌──────────────────────────────────────────────┐
                    │                  CRAB INC.                   │
                    │           (Founder & Central Hub)            │
                    │                                              │
                    │  * Capital Allocation     * Architecture/Infra│
                    │  * Legal & Corporate IP   * Core Platform UX │
                    │  * Brand Governance       * Talent/Staffing  │
                    └──────────────────────┬───────────────────────┘
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         │                                 │                                 │
         ▼                                 ▼                                 ▼
┌──────────────────┐             ┌──────────────────┐             ┌──────────────────┐
│   SOFTWARE & AI  │             │    EDUCATION     │             │ ENGINEERING & HW │
│     VENTURES     │             │     VENTURES     │             │     VENTURES     │
│                  │             │                  │             │                  │
│ * Crab API       │             │ * LearnPath      │             │ * Semiconductor  │
│ * Designer Plat. │             │ * Adaptive Skills│             │ * Robotics / HW  │
└──────────────────┘             └──────────────────┘             └──────────────────┘
```

### 1.1 The Centralization vs. Autonomy Boundary

To avoid both bureaucratic paralysis (over-centralization) and fragmented chaos (excessive autonomy), Crab Inc. establishes a strict boundary between what is shared centrally and what each venture controls independently:

| Functional Domain | Centralized (Crab Inc. Hub) | Autonomous (Individual Venture) | Rationalization & Benchmark |
| :--- | :--- | :--- | :--- |
| **Capital Allocation** | **100% Centralized**: Seed funding, milestone tranches, and external capital decisions. | **Execution Budget**: Discretionary expenditure within approved project budgets. | Alphabet Other Bets model: financial rigor maintained at parent level; operational freedom inside unit. |
| **Legal & IP Governance** | **100% Centralized**: Patent filings, corporate entity formation, contracts, trademark ownership. | **Domain Compliance**: Industry-specific operational guidelines (e.g., educational data privacy). | Eliminates redundant legal overhead; preserves enterprise value in the parent entity. |
| **Core Architecture & UI** | **Central Design System**: Core design tokens, database schemas, and shared API standards. | **Venture-Specific Logic**: Domain feature implementations, specialized user interfaces. | Stripe API Review Board & Microsoft 1ES: guarantees cross-venture architectural consistency. |
| **Product Strategy & Roadmap** | **Portfolio Stage-Gates**: Formal transitions from prototype to commercial launch. | **Day-to-Day Execution**: Feature prioritization, cycle backlogs, tactical delivery schedules. | Amazon Single-Threaded Leadership: operational teams own their roadmaps within approved charters. |
| **Infrastructure & Tooling** | **Shared Operating OS**: Crab Designer Platform, unified cloud hosting contracts, CI/CD templates. | **Domain Tooling**: Specialist CAD, laboratory equipment, or vertical-specific SaaS. | Eliminates tool proliferation; guarantees unified founder visibility. |
| **Hiring & Talent Allocation**| **Central Talent Pool**: Cross-venture staffing, contractor agreements, compensation standards. | **Project Assignment**: Day-to-day team coordination, task allocation, peer technical reviews. | Allows rapid swarming on high-priority projects without venture-level recruiting bloat. |

---

## 2. Phased Organizational Evolution

Crab Inc. will not introduce complex corporate structures before they are needed. Governance evolves through three disciplined phases:

```
[Phase 1: Founder-Led Studio] ──► [Phase 2: Multi-Project Team] ──► [Phase 3: Federated Holdings]
   (Current: 1-5 people)             (Growth: 6-25 people)            (Scale: 25-100+ people)
  * Shared talent pool              * Single-Threaded Owners        * Legally distinct subsidiaries
  * Direct founder oversight        * Formal Stage-Gates            * Independent board governance
  * Single central balance sheet    * Venture-level P&L tracking    * External venture capital syndicates
```

### Phase 1: Founder-Led Studio (Current Reality)
*   **Team Scale**: 1–5 core team members + specialized contractors.
*   **Operating Mechanism**: Projects share a unified codebase and operational database inside Crab Designer Platform. Team members contribute across multiple projects based on immediate weekly priorities.
*   **Decision Velocity**: Fast, informal founder consultations. All major architectural decisions documented in lightweight CDRs (Crab Decision Records).
*   **Legal Structure**: Single legal corporate entity. Ventures are internal product streams, not separate subsidiaries.

### Phase 2: Multi-Project Team (Growth Stage)
*   **Team Scale**: 6–25 dedicated contributors.
*   **Operating Mechanism**: Dedicated Single-Threaded Owners (STOs) assigned to ventures in Stage 4 (Pilot) or Stage 5 (Launch). Shared design, legal, and platform infrastructure support venture leads.
*   **Decision Velocity**: Weekly Business Reviews (WBR) enforce accountability through controllable input metrics. Authority matrix delegates spending up to pre-approved limits.
*   **Legal Structure**: Single parent entity with distinct internal business unit accounting (virtual P&Ls).

### Phase 3: Federated Holdings (Scale Stage)
*   **Team Scale**: 25–100+ employees across independent operations.
*   **Operating Mechanism**: Mature ventures with demonstrated unit economics spun off into operating subsidiaries with independent equity structures (Alphabet / Waymo model). Crab Inc. acts as parent holding company and platform provider.
*   **Decision Velocity**: Quarterly board-level portfolio reviews; independent executive teams operate with autonomous operational P&Ls.
*   **Legal Structure**: Formal parent-subsidiary corporate hierarchy with intercompany licensing agreements.

---

## 3. The 7-Stage Venture Lifecycle

Every initiative at Crab Inc.—whether an educational software product, an internal automation workflow, or a semiconductor hardware design—progresses through an evidence-based lifecycle. Progression is governed by demonstrable exit criteria, not elapsed time.

```
┌───────────┐    ┌───────────────┐    ┌──────────────┐    ┌─────────────┐
│  STAGE 1  │───►│    STAGE 2    │───►│   STAGE 3    │───►│   STAGE 4   │
│   Idea    │    │   Research    │    │  Prototype   │    │    Pilot    │
└───────────┘    └───────────────┘    └──────────────┘    └─────────────┘
                                                                 │
┌───────────┐    ┌───────────────┐    ┌──────────────┐          │
│  STAGE 7  │◄───│    STAGE 6    │◄───│   STAGE 5    │◄─────────┘
│  Retire/  │    │  Scale & Ops  │    │    Launch    │
│   Pause   │    │               │    │              │
└───────────┘    └───────────────┘    └──────────────┘
```

### Stage-Gate Evidence & Decision Criteria

| Lifecycle Stage | Primary Objective | Mandatory Evidence Required to Advance | Review Cadence | Approval Authority | Platform Entity Representation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Stage 1: Idea** | Opportunity capture and initial framing. | 1-paragraph problem statement; identified target customer/beneficiary; preliminary competitive alternative. | On-demand / Monthly | DRI / Anyone | Idea Registry (Unfiltered) |
| **Stage 2: Research & Validation** | Problem-solution validation & feasibility. | Amazon-style 1-2 page PR/FAQ; technical feasibility memo; customer interview logs or market data; initial cost estimate. | Bi-weekly | Venture Lead & Founder | Research Brief & CDR (Proposed) |
| **Stage 3: Prototype & Build** | Functional proof-of-concept. | Working prototype satisfying core hypothesis; test telemetry data; friction log; approved Project Charter with milestone dates. | Weekly | Founder Approval | Active Project Workspace |
| **Stage 4: Pilot & Field Testing** | Real-world validation with pilot cohort. | Verified user adoption metrics; stability telemetry (>99% uptime for software; failure logs for hardware); customer feedback. | Weekly WBR | Founder Approval | Project Work Stream & Metrics |
| **Stage 5: Commercial Launch** | Public release and customer onboarding. | Production SLA monitoring; billing/revenue pipeline; terms of service & compliance signoff; customer support documentation. | Weekly WBR | Founder Approval | Public Venture Status |
| **Stage 6: Scale & Operations** | Unit economic efficiency and growth. | Positive contribution margin or demonstrable internal operational ROI; predictable input metric performance. | Monthly Portfolio | Executive Board | Mature Venture Workspace |
| **Stage 7: Pause, Pivot, or Retire** | Orderly wind-down and asset preservation. | Retrospective / COE document; institutional knowledge archived in Knowledge base; cloud instances decommissioned; IP preserved. | Quarterly Review | Founder Approval | Archived Project Status |

---

## 4. Decision Authority Matrix (RAPID / DACI Framework)

To eradicate bottlenecks without creating rogue commitments, authority is codified according to decision impact:

| Decision Domain | Threshold / Scope | Reversibility | Approver (Final Authority) | Accountable DRI | Consulted Stakeholders |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **New Venture Intake** | Advancing from Stage 1 to Stage 2 | Reversible (Type 2) | Venture Lead | Proposer | Founder |
| **Project Funding & Build** | Advancing to Stage 3; committing capital | Irreversible (Type 1) | **Founder** | Project DRI | Financial Lead, Architecture Lead |
| **Discretionary Spending** | $< \$500$ within approved budget | Reversible (Type 2) | Project DRI | Project DRI | Finance (Informed) |
| **Discretionary Spending** | $\$500 - \$5,000$ | Type 2 / Type 1 | Venture Lead | Project DRI | Founder |
| **Discretionary Spending** | $> \$5,000$ or ongoing recurring SaaS | Irreversible (Type 1) | **Founder** | Venture Lead | Financial Lead |
| **Core Architecture & Schemas** | Modifying shared platform models | Irreversible (Type 1) | Platform Lead | Engineering DRI | Venture Leads |
| **Venture Feature Scope** | Day-to-day task priority within cycle | Reversible (Type 2) | Project DRI | Project DRI | Venture Team |
| **Public Commercial Launch** | Advancing to Stage 5 | Irreversible (Type 1) | **Founder** | Venture Lead | Legal, Engineering, Marketing |
| **Venture Sunset / Deprecation** | Halting funding or archiving project | Irreversible (Type 1) | **Founder** | Venture Lead | Entire Organization |

*Note: All monetary thresholds are illustrative initial baselines and will be calibrated as capital reserves expand.*

---

## 5. Team Operational Cadence & Meeting Architecture

Crab Inc. replaces unstructured synchronous alignment meetings with disciplined asynchronous reporting and high-focus executive reviews:

```
[Daily]     Asynchronous check-in (Crab Designer Platform status strip; no standup calls)
[Weekly]    Weekly Business Review (WBR: 45-min exception review of Blocked/At-Risk items)
[Monthly]   Portfolio Operations Review (90-min milestone and budget variance review)
[Quarterly] Strategic Capital Allocation & Lifecycle Review (Founder & Leads)
```

1.  **Daily Asynchronous Progress (Continuous)**:
    *   No synchronous standup meetings. Team members maintain their active work stream status (Blocked, In Progress, In Review, Done) directly within Crab Designer Platform.
    *   Blockers are flagged immediately via the platform, alerting the DRI and Founder without waiting for a scheduled meeting.
2.  **Weekly Business Review (WBR) — Mondays, 45 Minutes**:
    *   *Inputs*: Asynchronous weekly updates submitted by 09:00 Monday.
    *   *Format*: Silent 10-minute reading of exception notes, followed by 35 minutes focused strictly on **🔴 Blocked** and **🟡 At Risk** items.
    *   *Rule*: On-track projects are not discussed aloud. Time is dedicated exclusively to clearing bottlenecks and reviewing controllable input metrics.
3.  **Monthly Portfolio Review — 90 Minutes**:
    *   *Focus*: Cross-venture resource allocation, talent sharing, progress against approved Project Charters, and metric variances.
    *   *Decisions*: Advancing projects between lifecycle stages; approving budget tranches.
4.  **Quarterly Strategy & Capital Review — Half-Day**:
    *   *Focus*: Macro portfolio performance, new venture exploration, capital runway, and explicit stage-gate "Kill, Continue, or Accelerate" evaluations.

---

## 6. Risk Management & Blocker Escalation

1.  **The Andon Cord Principle**:
    *   Any team member has the authority and obligation to mark a project as **🔴 Blocked** if a critical technical flaw, legal exposure, or vendor stoppage occurs.
    *   Triggering a Blocked state immediately surfaces the item to the Founder Command Center and requires documented root-cause evidence.
2.  **Blameless Incident Postmortems (Correction of Errors)**:
    *   System failures, service outages, and broken releases trigger a mandatory COE review within 48 hours.
    *   The 5 Whys methodology is used to identify procedural, architectural, or tooling root causes. Personal blame is strictly prohibited; systemic flaws are corrected.
3.  **Risk Register Governance**:
    *   Every venture maintains an active Risk Register inside the platform, scoring risks by Probability (1–5) and Impact (1–5).
    *   Risks with a combined score $\ge 15$ require an approved mitigation plan signed off by the Founder.
