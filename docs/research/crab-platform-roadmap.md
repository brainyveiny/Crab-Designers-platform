# Crab Designer Platform: Architecture & Phased Capability Roadmap

**Document Status:** Approved Engineering Blueprint  
**Version:** 1.0.0  
**Scope:** Conceptual data model, AI operations layer, cloud agent office architecture, and prioritized capability implementation roadmap (P0 through P3).

---

## 1. Conceptual Data & Relationship Architecture

Crab Designer Platform’s domain model establishes strict relational integrity between strategic intent, venture governance, day-to-day execution, and permanent institutional memory.

```
┌────────────────────────────────────────────────────────┐
│                        Company                         │
│                      (Crab Inc.)                       │
└───────────────────────────┬────────────────────────────┘
                            │ 1:N
                            ▼
┌────────────────────────────────────────────────────────┐
│                   Venture / Division                   │
│   (e.g., LearnPath, Crab API Platform, Semiconductor)  │
└───────┬───────────────────┬───────────────────┬────────┘
        │ 1:N               │ 1:N               │ 1:N
        ▼                   ▼                   ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│    Project    │   │ Venture Metric│   │ Venture Risk  │
│   Workspace   │   │  (WBR Inputs) │   │   Register    │
└───────┬───────┘   └───────────────┘   └───────────────┘
        │ 1:N
        ├───────────────────────────────────────────────────────┐
        ▼                                                       ▼
┌───────────────┐   ┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│   WorkItem    │   │   Milestone   │   │Decision (CDR) │   │ Research Brief│
│(Task/Bug/Blk) │   │ (Exit Gates)  │   │ (Type 1 / 2)  │   │  (PR/FAQ)     │
└───────┬───────┘   └───────────────┘   └───────┬───────┘   └───────────────┘
        │ 1:N                                   │ 1:N
        ▼                                       ▼
┌───────────────┐                       ┌───────────────┐
│ ActivityEvent │                       │ApprovalRequest│
│(Audit Stream) │                       │ (Founder Gate)│
└───────────────┘                       └───────────────┘
```

### Core Entity Schema Specifications

| Entity | Primary Attributes | Relational Links | Governance Rules |
| :--- | :--- | :--- | :--- |
| **Company** | `id`, `name`, `legalEntity`, `defaultCurrency`, `createdDate` | Has many `Ventures`, `Users`, `Policies` | Parent container; holds company-wide policies and capital allocation. |
| **Venture** | `id`, `name`, `industry`, `status` (Active/Paused/Archived), `leadUserId`, `visibility` | Belongs to `Company`; has many `Projects`, `Metrics`, `Risks` | Holds dedicated virtual P&L, strategic charter, and designated Single-Threaded Owner. |
| **Project** | `id`, `ventureId`, `name`, `stage` (1–7), `healthStatus` (On Track/At Risk/Blocked), `driUserId` | Belongs to `Venture`; has many `WorkItems`, `Milestones`, `CDRs`, `Notes` | Bounded execution unit with approved Project Charter and exit criteria. |
| **WorkItem** | `id`, `projectId`, `title`, `status` (Todo/In Progress/In Review/Done/Blocked), `priority`, `ownerId` | Belongs to `Project`; links to `Milestone`, `PR` | Single DRI assigned; blocked status demands root-cause evidence. |
| **Decision (CDR)** | `id`, `projectId`, `title`, `reversibility` (Type 1/Type 2), `status`, `ownerId`, `reviewDate` | Belongs to `Project` or `Company`; links to `ResearchItems` | Type 1 decisions require formal Founder approval before status becomes Approved. |
| **ResearchItem** | `id`, `projectId`, `type` (PR/FAQ, Friction Log, Feasibility), `content`, `authorId`, `visibility` | Belongs to `Project` or `Company` | Documents hypotheses, experimental data, and customer feedback. |
| **Metric** | `id`, `ventureId`, `name`, `type` (Input/Output), `frequency`, `target`, `currentValue`, `freshness` | Belongs to `Venture` or `Project` | Tracks leading operational inputs; flags data older than reporting period as stale. |
| **Risk** | `id`, `ventureId`, `probability` (1–5), `impact` (1–5), `severityScore`, `mitigationPlan`, `ownerId` | Belongs to `Venture` or `Project` | Severity $\ge 15$ triggers mandatory Founder review. |
| **ApprovalRequest**| `id`, `type` (Budget, Stage-Gate, Type 1 Decision), `status` (Pending/Approved/Rejected), `requesterId` | Links to target entity; assigned to `Approver` | Audit-trailed authorization mechanism; blocks downstream actions until signed. |

---

## 2. Modular AI Operations Layer

The platform integrates artificial intelligence not as an unconstrained autonomous agent, but as specialized, modular assistants with strict authorization boundaries, human-in-the-loop approval gates, and verifiable audit logging.

```
                             ┌──────────────────────────────┐
                             │    Human Decision Maker      │
                             │   (Founder / Venture DRI)    │
                             └──────────────┬───────────────┘
                                            │ Human Approval Gate
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               AI Operations Layer (Sandbox)                            │
│                                                                                        │
│  ┌────────────────────┐   ┌────────────────────┐   ┌────────────────────┐              │
│  │ Research Assistant │   │ Project Coordinator│   │ Decision Assistant │              │
│  │ (Synthesizes Brief)│   │ (Drafts WBR Update)│   │ (Drafts CDR Memos) │              │
│  └─────────┬──────────┘   └─────────┬──────────┘   └─────────┬──────────┘              │
│            │                        │                        │                         │
│  ┌─────────┴──────────┐   ┌─────────┴──────────┐   ┌─────────┴──────────┐              │
│  │ Knowledge Assistant│   │Operations Analyst  │   │ Portfolio Analyst  │              │
│  │(Permissioned RAG)  │   │ (Anomaly Telemetry)│   │ (Resource Scenarios│              │
│  └────────────────────┘   └────────────────────┘   └────────────────────┘              │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ Least-Privilege Read/Write
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                 Crab Designer Platform Database & Authorized APIs                      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### Modular Assistant Profiles

| Assistant Module | Core Operational Input | Generated Output | Permission & Isolation Boundary | Mandatory Human Approval Gate | Failure Handling & Guardrails |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Research Assistant** | Public documentation, technical papers, customer interview transcripts. | Structured Research Briefs, competitive matrices, synthesized PR/FAQ drafts. | Read-only access to authorized research sources; zero access to private financial ledgers. | Draft only. DRI must review, verify citations, and approve publication. | Flags unverified assertions; outputs confidence score and citation links for every claim. |
| **Project Coordinator** | WorkItem completion logs, git PR merges, blocker flags. | Draft Weekly Business Review (WBR) updates, detected deadline slips. | Read access to assigned Project Workspace; write access to Draft Updates table only. | DRI must review and submit weekly update. | Never modifies task status or deadlines autonomously. |
| **Decision Assistant** | Project charter, risk register, option analysis notes. | Structured CDR draft with trade-off analysis and assumption invalidation triggers. | Read access to project context; writes to CDR Draft state. | Founder or DRI must explicitly sign off on decision approval. | Prohibited from approving decisions or binding resources. |
| **Knowledge Assistant** | Semantic index of company handbook, prior CDRs, retrospectives. | Contextual answers to operational questions with clickable source links. | Strictly filtered by user's session role (private notes excluded from shared queries). | Information retrieval only; no approval gate required. | Returns "Information Unavailable" rather than hallucinating when source docs are missing. |
| **Operations Analyst** | Metric trendlines, task resolution velocity, blocker durations. | Anomaly detection alerts, stale metric flags, capacity bottleneck warnings. | Read-only access to portfolio telemetry and metric tables. | Alert notification only. | Mutes noisy repetitive alerts; calculates statistical variance over 4-week baselines. |
| **Portfolio Analyst** | Multi-venture budgets, stage-gate milestones, resource allocations. | Comparative portfolio overview, resource contention scenarios for Founder review. | Read-only access to venture summaries; isolated to Founder session context. | Advisory report only. | Distinguishes hard factual spend from projected forecasts; flags missing data. |

---

## 3. Cloud Agentic Office Architecture

To prevent reliance on the founder's local machine being continuously online, routine operational synthesis and monitoring run as scheduled, sandboxed cloud workers.

```
┌───────────────────────────────────────────────────────────────────────────┐
│                        Cloud Agentic Office Runtime                       │
│                                                                           │
│   ┌─────────────────────┐   ┌─────────────────────┐   ┌────────────────┐  │
│   │   Event Trigger     │   │  Scheduled Cron     │   │ Webhook Ingest │  │
│   │(Blocker Flagged)    │   │(06:00 Daily Brief)  │   │(Git PR Merged) │  │
│   └──────────┬──────────┘   └──────────┬──────────┘   └────────┬───────┘  │
│              │                         │                       │          │
│              └─────────────────────────┼───────────────────────┘          │
│                                        ▼                                  │
│                          ┌───────────────────────────┐                    │
│                          │ BullMQ / Redis Job Queue  │                    │
│                          └─────────────┬─────────────┘                    │
│                                        ▼                                  │
│                          ┌───────────────────────────┐                    │
│                          │ Sandboxed Cloud Worker    │                    │
│                          │ (Ephemeral Node Container)│                    │
│                          │ * Secrets in KMS / Env    │                    │
│                          │ * Rate & Token Budget Cap │                    │
│                          └─────────────┬─────────────┘                    │
│                                        ▼                                  │
│                          ┌───────────────────────────┐                    │
│                          │ Morning Executive Briefing│                    │
│                          │ (Pushed to Command Center)│                    │
│                          └───────────────────────────┘                    │
└───────────────────────────────────────────────────────────────────────────┘
```

### Architectural Principles of the Cloud Office
1.  **Scheduled & Event-Driven, Not Continuously Polling**: Workers trigger on specific webhooks (e.g., git commit, blocker raised) or cron schedules (e.g., 06:00 UTC morning compilation). Eliminates unnecessary idle inference costs.
2.  **Stateless Sandboxed Execution**: Background jobs execute in isolated container environments with scoped, short-lived JWT tokens. Sensitive database credentials and API keys remain in cloud secrets management (AWS Secrets Manager / GCP Secret Manager).
3.  **Strict Token & Cost Budgets**: Each venture has a monthly automated intelligence budget (e.g., $\$50/\text{mo}$). If consumption reaches 80%, non-critical background jobs are suspended until reviewed.
4.  **The Morning Executive Briefing**: Every morning at 07:00, the Cloud Office compiles a concise briefing for the Founder Command Center:
    *   *Critical Exceptions*: Any Sev-1 incidents, new blockers, or overdue Type 1 decisions.
    *   *Deliverables Completed*: Verified milestones and releases shipped across ventures in the last 24 hours.
    *   *Pending Approvals*: Queue of budget, stage-gate, and decision requests awaiting founder sign-off.
    *   *Recommended Focus*: Top 3 strategic priorities for the day based on project health and deadlines.

---

## 4. Prioritized Platform Capability Implementation Roadmap

Implementation is structured across four disciplined tiers, prioritizing operational truth, security, and founder visibility before introducing advanced automation.

```
[Phase P0: Operational Truth & Integrity]  (Weeks 1–3)
   ├── Enforce Single-Threaded Ownership (DRI) on all entities
   ├── Relational Stage-Gate Venture Lifecycle & Exit Criteria
   └── High-Contrast Blocker & Health Telemetry System

[Phase P1: Decision Governance & Visibility] (Weeks 4–7)
   ├── Lightweight Decision Record (CDR) System with Reversibility
   ├── Working Backwards PR/FAQ & Project Charter Workspace
   └── Founder Command Center Morning Exception Briefing

[Phase P2: Metrics & Institutional Memory] (Weeks 8–12)
   ├── Controllable Input Metrics vs Lagging Output WBR Engine
   ├── Handbook-First Knowledge & Architecture Registry
   └── Stripe-Style Friction Log & Risk Register Subsystems

[Phase P3: Cloud Agentic Automation]      (Weeks 13–16)
   ├── Background Cloud Worker Queue & Scheduled Operations
   ├── Modular AI Assistants (Research, Coordinator, Decision)
   └── Automated Multi-Venture Portfolio Scenario Modeling
```

### Detailed Capability Specifications

#### Phase P0: Operational Truth & Integrity (Immediate Foundations)
*   **P0-1: Strict Single-Threaded Ownership (DRI)**:
    *   *Business Problem*: Diffused responsibility and committee-owned tasks lead to stalled delivery.
    *   *Capability*: Enforce mandatory, single `ownerId` across all Ventures, Projects, WorkItems, and Decisions. Multiple assignees disallowed.
    *   *Success Metric*: 100% of active tasks and projects have an identified individual DRI.
*   **P0-2: 7-Stage Venture Lifecycle Gating**:
    *   *Business Problem*: Exploratory ideas consume ongoing development effort without passing validation gates.
    *   *Capability*: Implement Stages 1–7 with explicit exit criteria fields (PR/FAQ, Prototype Test Pass, SLA Signoff) required to advance.
    *   *Success Metric*: Zero projects in "Active/Build" stage without approved Stage 2 validation artifacts.
*   **P0-3: Andon Cord Blocker Telemetry**:
    *   *Business Problem*: Critical blockers are buried in chats and discovered after milestone deadlines have failed.
    *   *Capability*: First-class "Blocked" health state requiring mandatory root-cause notes and surfacing immediately to Command Center header.
    *   *Success Metric*: Mean time from blocker emergence to founder visibility $< 60$ minutes.

#### Phase P1: Decision Governance & Executive Visibility
*   **P1-1: Lightweight Crab Decision Records (CDR)**:
    *   *Business Problem*: Architectural and strategy decisions are re-debated repeatedly due to lost context.
    *   *Capability*: Standardized CDR entity with Type 1 (One-Way Door) vs Type 2 (Two-Way Door) classification, assumptions, and review dates.
    *   *Success Metric*: All major technical and capital commitments backed by an approved CDR.
*   **P1-2: Working Backwards PR/FAQ Engine**:
    *   *Business Problem*: Features are built before customer demand or internal utility is verified.
    *   *Capability*: Dedicated PR/FAQ document template in project Research tab required before Stage 3 build approval.
    *   *Success Metric*: 100% of new venture proposals include a completed PR/FAQ.
*   **P1-3: Founder Command Center Exception Dashboard**:
    *   *Business Problem*: Founder is forced to manually click through multiple project tabs to assess portfolio status.
    *   *Capability*: Priority-ranked Command Center showing Pending Decisions, Active Blockers, and Milestone Variance at a glance.
    *   *Success Metric*: Founder completes daily portfolio review in $< 5$ minutes.

#### Phase P2: Metrics & Institutional Memory
*   **P2-1: Controllable Input Metric WBR Engine**:
    *   *Business Problem*: Reporting focuses on lagging outputs (revenue) rather than actionable operational levers.
    *   *Capability*: Metrics tracking module distinguishing Input vs Output metrics with 4-week trendlines, targets, and variance notes.
    *   *Success Metric*: Every active venture tracks at least 2 verified leading input metrics.
*   **P2-2: Handbook-First Knowledge & Architecture Registry**:
    *   *Business Problem*: Institutional knowledge is scattered across chats, local notes, and ephemeral documents.
    *   *Capability*: Searchable, permission-isolated Knowledge Registry connecting policies, standard operating procedures, and technical specs.
    *   *Success Metric*: Zero repeated architecture design inquiries across teams.
*   **P2-3: Friction Logging & Risk Registers**:
    *   *Business Problem*: User experience flaws and operational risks are discussed informally but never tracked to resolution.
    *   *Capability*: Native Friction Log entity and 5x5 Risk Matrix embedded in venture workspaces.
    *   *Success Metric*: All risks scoring $\ge 15$ possess approved mitigation plans.

#### Phase P3: Cloud Agentic Automation & Advanced Synthesis
*   **P3-1: Cloud Background Job Queue**:
    *   *Business Problem*: Platform automation stops when the user closes their browser or shuts down their local laptop.
    *   *Capability*: Ephemeral cloud background workers (BullMQ / Redis) executing scheduled integrity audits and webhook processing.
    *   *Success Metric*: Automated morning reports delivered reliably 7 days a week.
*   **P3-2: Modular AI Operations Layer**:
    *   *Business Problem*: Writing weekly status summaries and cross-referencing past decisions creates manual administrative toil.
    *   *Capability*: Permission-isolated assistants (Research, Coordinator, Decision) generating draft artifacts for human approval.
    *   *Success Metric*: $> 60\%$ reduction in administrative drafting time for weekly WBR updates.
*   **P3-3: Multi-Venture Portfolio Scenario Modeling**:
    *   *Business Problem*: Difficult to forecast capital burn and talent contention across multiple simultaneous ventures.
    *   *Capability*: Portfolio modeling engine visualizing capital runway under different venture funding and hiring scenarios.
    *   *Success Metric*: Instant founder visibility into portfolio cash runway and engineering allocation trade-offs.
