# Crab Inc. Operational Templates & Standard Workflows

**Document Status:** Approved Operating Framework  
**Version:** 1.0.0  
**Scope:** Reusable operational templates for venture intake, decision records, weekly business reviews, incident analysis, risk governance, and friction logging.

---

## 1. Lightweight Architecture Decision Record (ADR / CDR)

*Use this template for all reversible (Type 2) and non-reversible (Type 1) architectural, product, and governance decisions. Routine implementation tasks do not require an ADR.*

```markdown
# [CDR-YYYY-XXX] Title of Decision

### 1. Metadata
*   **Status:** [Proposed | Approved | Rejected | Superseded | Deprecated]
*   **Decision Owner (DRI):** [Name & Role]
*   **Approver:** [Founder / Department Lead, if required by Authority Matrix]
*   **Decision Date:** YYYY-MM-DD
*   **Target Review Date:** YYYY-MM-DD (Default: 90 days post-implementation)
*   **Reversibility:** 
    *   [ ] **Type 1 (One-Way Door):** Difficult or expensive to reverse. Requires Founder approval.
    *   [ ] **Type 2 (Two-Way Door):** Reversible with low blast radius. DRI approves autonomously.
*   **Related Entities:** [Link to Project, Venture, or PR/FAQ]

### 2. Problem Statement
*What specific challenge, bottleneck, or opportunity is this decision addressing? State the problem without embedding the solution.*

### 3. Context & Background
*What circumstances, technical constraints, customer feedback, or market forces necessitate making this decision now?*

### 4. Evaluated Options
*Detail at least two viable alternatives in addition to the proposed solution.*

| Option | Core Mechanism | Key Advantages | Primary Disadvantages & Costs | Estimated Effort |
| :--- | :--- | :--- | :--- | :--- |
| **Option A (Recommended)** | | | | |
| **Option B** | | | | |
| **Option C (Status Quo)** | | | | |

### 5. Evidence & Data
*What verified data, benchmarks, prototypes, or customer telemetry support this decision? Attach links to research notes, friction logs, or test data.*

### 6. Key Assumptions & Invalidation Triggers
*What must remain true for this decision to be successful? What concrete evidence would prove this decision was wrong and force a reversal?*
*   **Assumption 1:** [e.g., Monthly active API consumers will remain below 10,000 for 12 months.]
    *   *Invalidation Trigger:* [Traffic exceeds 15,000 req/min for 3 consecutive days.]

### 7. Trade-offs & Accepted Limitations
*Every good decision incurs costs. What capabilities, flexibility, or advantages are we explicitly choosing to sacrifice?*

### 8. Expected Outcome & Success Metrics
*How will we evaluate whether this decision succeeded on the Review Date?*
*   **Metric 1:** [Baseline: X $\rightarrow$ Target: Y]

### 9. Post-Decision Outcome (Completed on Review Date)
*   **Evaluation Date:** YYYY-MM-DD
*   **Actual Outcome:** [Describe realized operational impact vs expected]
*   **Action Taken:** [Maintain | Re-evaluate | Supersede with CDR-YYYY-ZZZ]
```

---

## 2. Venture Intake: Working Backwards PR/FAQ

*Mandatory for moving any new venture or major product from Stage 1 (Idea) to Stage 2 (Research/Validation). Length: 1–2 pages maximum.*

```markdown
# [PR/FAQ] Venture / Product Name

## Part I: Mock Press Release
**FOR IMMEDIATE RELEASE**  
**Headline:** [City, State] — [Company/Venture Name] Launches [Product/Capability], Enabling [Target Audience] to [Primary Breakthrough Value Proposition].

**Summary Paragraph:**  
[Summary of the product, who it is for, and the core problem it solves in plain, jargon-free language.]

**Problem Statement:**  
[Description of the customer's current pain point, inefficiency, or frustration prior to this product existing.]

**The Solution:**  
[How the product solves this problem elegantly, affordably, or with unprecedented speed and reliability.]

**Leader Quote (Alex Chen / Founder / Lead):**  
"[Quote explaining the high-level vision and why Crab Inc. chose to invest resources here.]"

**Customer Voice / Verified Testimonial:**  
"[Realistic quote from an early customer or pilot user explaining how their workflow or life improved.]"

**Call to Action & Availability:**  
[Where and how customers can access the product, pricing tier, and launch timeline.]

---

## Part II: External Customer FAQ
1. **How does this differ from [Leading Existing Competitor / Alternative]?**
   * *Answer:* [Direct comparison focused on speed, cost, precision, or integration.]
2. **What does this cost, and what are the pricing tiers?**
   * *Answer:* [Clear economic model.]
3. **How is my private data secured and protected?**
   * *Answer:* [Concrete explanation of privacy, local encryption, or permission isolation.]

---

## Part III: Internal Operational FAQ
1. **What is the Minimum Viable Prototype (MVP) required to test the core hypothesis?**
   * *Answer:* [Scope of prototype, estimated build time, required engineering budget.]
2. **What are the primary technical and manufacturing risks?**
   * *Answer:* [Hardware component availability, AI model latency, regulatory licenses.]
3. **What is the economic model and unit economics?**
   * *Answer:* [COGS, hosting costs, gross margin expectation, breakeven volume.]
4. **Who is the proposed Single-Threaded Owner (DRI)?**
   * *Answer:* [Individual accountable for delivery.]
```

---

## 3. One-Page Venture / Project Charter

*Establishes boundary, budget, and single-threaded ownership upon moving into Stage 3 (Prototype/Build).*

```markdown
# Project Charter: [Project Name]

*   **Venture:** [e.g., LearnPath / Crab API Platform / Semiconductor Labs]
*   **Project DRI:** [Name]
*   **Executive Sponsor:** [Founder / Division Lead]
*   **Lifecycle Stage:** [Prototype | Pilot | Commercial Launch]
*   **Target Completion Date:** YYYY-MM-DD

### 1. Purpose & Strategic Alignment
*What specific company objective does this project advance? Why is Crab uniquely positioned to build it?*

### 2. In-Scope vs. Out-of-Scope (Strict Boundaries)
*   **In-Scope:**
    *   Deliverable A
    *   Deliverable B
*   **Explicitly Out-of-Scope (Will not be built during this cycle):**
    *   Feature X
    *   Integration Y

### 3. Committed Resources & Budget
*   **Approved Financial Budget:** [$ Amount or "Internal Labor Only"]
*   **Allocated Team Members (FTE Equivalent):** [e.g., 1 Lead Engineer (100%), 1 Designer (25%)]
*   **External Vendors / Software Licenses:** [Specific approved services]

### 4. Key Milestones & Exit Criteria
| Milestone | Target Date | Exit Criterion (Verifiable Evidence Required) | DRI |
| :--- | :--- | :--- | :--- |
| **M1: Core Engine Functional** | YYYY-MM-DD | Test suite passes with >95% coverage; zero critical bugs. | |
| **M2: Alpha Testing** | YYYY-MM-DD | 5 pilot users complete task without engineering intervention. | |
| **M3: Production Release** | YYYY-MM-DD | Performance SLA satisfied; monitoring dashboards active. | |

### 5. Primary Operational Risks & Mitigations
*   **Risk:** [Description] $\rightarrow$ **Mitigation:** [Concrete preventative step]
```

---

## 4. Weekly Business Review (WBR) Asynchronous Update

*Submitted asynchronously every Monday by 09:00 local time by every active Project DRI directly into Crab Designer Platform.*

```markdown
# Weekly Update: [Project Name] — Week [WW]

### 1. Project Health Status
*   **Overall Health:** [🟢 On Track | 🟡 At Risk | 🔴 Blocked]
*   **Active Cycle / Sprint:** Cycle [X], Day [Y/14]

### 2. Key Accomplishments This Week (Verifiable Deliverables Only)
*What was actually completed, tested, or deployed? (No "worked on" or "discussed" entries)*
*   ✅ [Deliverable 1: link to PR, design artifact, or document]
*   ✅ [Deliverable 2: link to benchmark result]

### 3. Immediate Blockers & Risks (Requires Escalation)
*What is preventing progress? Who owns resolving it?*
*   ⛔ **Blocker:** [Describe exact technical, financial, or vendor bottleneck]
    *   *Action Required From:* [Founder / Vendor / Collaborator]
    *   *Impact if not resolved by [Date]:* [Describe delay to Milestone M]

### 4. Controllable Input Metrics Audit
| Input Metric | Target | Actual (This Week) | Prior Week | Trend | Variance Explanation |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Active Blocker Resolution Time** | < 24 hrs | 14 hrs | 36 hrs | 🟢 Improving | Direct vendor escalation. |
| **Automated Test Pass Rate** | 100% | 98.4% | 100% | 🟡 Minor dip | Flaky integration test #42. |
| **Weekly Active Pilot Testers** | 20 | 22 | 18 | 🟢 On Target | Onboarded Cohort 2. |

### 5. Next Week Commitments (Top 3 Priorities)
1. [Target Deliverable 1]
2. [Target Deliverable 2]
3. [Target Deliverable 3]
```

---

## 5. Correction of Errors (COE) / Incident Postmortem

*Triggered whenever a customer-facing outage, major data loss, security event, or significant hardware failure occurs. Governed by Google SRE and Amazon COE principles: blameless, rigorous, and focused on systemic root cause.*

```markdown
# Correction of Errors (COE): [Incident Title]

### 1. Incident Overview
*   **Date & Time:** YYYY-MM-DD HH:MM UTC
*   **Duration:** [X hours, Y minutes]
*   **Severity Level:** [Sev-1 Critical Outage | Sev-2 Degraded | Sev-3 Minor Glitch]
*   **Incident Commander (DRI):** [Name]
*   **Customer / Venture Impact:** [Number of users affected, failed transactions, data impacted]

### 2. Chronological Timeline (UTC)
*   **HH:MM** — Anomaly detected by automated telemetry alert [Alert Name].
*   **HH:MM** — Incident Commander assigned; triage channel opened.
*   **HH:MM** — Mitigation deployed (e.g., traffic rerouted, service restarted).
*   **HH:MM** — Incident declared resolved; metrics return to baseline.

### 3. Root Cause Analysis (The 5 Whys Method)
1.  **Why did the service fail?** The rate limiter blocked legitimate API traffic.
2.  **Why did the rate limiter block traffic?** A configuration change set the threshold to 10 req/min instead of 10,000 req/min.
3.  **Why was the threshold set incorrectly?** An environment variable override was misnamed during manual deployment.
4.  **Why was deployment performed manually?** The automated CI/CD deployment pipeline had failed due to an outdated dependency.
5.  **Why was the automated pipeline failure bypassed?** There was no policy or system gate preventing unverified manual config pushes to production. *(Root Cause)*

### 4. Preventative Action Items (Never Blame People; Fix Systems)
| Action Item | Type | DRI | Target Date | Status |
| :--- | :--- | :--- | :--- | :--- |
| Implement schema validation on all rate-limiter config pushes | Preventative | [Name] | YYYY-MM-DD | Proposed |
| Require automated CI/CD pipeline pass to deploy config changes | Detective | [Name] | YYYY-MM-DD | Proposed |
| Add synthetic health probe alert for 429 response rate spikes | Telemetry | [Name] | YYYY-MM-DD | Proposed |
```

---

## 6. Stripe-Style Friction Log

*Used during onboarding, customer testing, or developer evaluations to capture empirical hurdles.*

```markdown
# Friction Log: [Feature / Product / API Name]

*   **Tester / Evaluator:** [Name & Role]
*   **Date:** YYYY-MM-DD
*   **User Persona Evaluated:** [e.g., First-time external developer / New team member]
*   **Objective:** [What task was the user attempting to accomplish?]

---

### Step-by-Step Experience Log

#### Step 1: [Action Attempted]
*   **Expected Behavior:** [What the user reasonably expected would happen]
*   **Actual Experience:** [What actually happened; exact error messages, visual confusion, or latency]
*   **Friction Rating:** [🟢 Low Friction | 🟡 Moderate Annoyance | 🔴 Severe Blocker]
*   **Time Spent:** [e.g., 15 minutes]
*   **Diagnostic Detail:**  
    > "The documentation stated that API keys could be generated from the Settings tab, but the button was hidden inside an unlabelled nested sub-menu."

#### Step 2: [Next Action]
*   ...

---

### Summary & Prioritized Backlog Recommendations
1.  **High-Leverage Fix 1:** [Move API key generation button to top-level view]
2.  **Documentation Improvement 2:** [Clarify authentication headers in onboarding guide]
```
