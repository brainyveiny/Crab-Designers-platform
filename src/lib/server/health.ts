import type { WorkItem, Entry, ProjectHealth } from "@/types";

/**
 * Dynamic Project Health Engine
 *
 * Requirements & Governance:
 * - Deterministic, explainable, and derived purely from source records.
 * - Zero AI generation or hallucinated completion percentages.
 * - Unapproved speculative thresholds (e.g. arbitrary 30-day inactivity, 14-day metric staleness)
 *   are marked as pending and excluded from core status calculation until formally approved.
 * - Explicitly distinguishes truly healthy projects from initiatives with insufficient data.
 */

export interface HealthEvaluationResult extends ProjectHealth {
  evaluatedAt: string;
  unavailableSignals: string[];
  hasSufficientData: boolean;
}

export interface HealthEvaluationOptions {
  now?: Date;
}

/**
 * Evaluates the deterministic health of a project based on real work items and entries.
 */
export function evaluateProjectHealth(
  projectId: string,
  workItems: WorkItem[],
  entries: Entry[] = [],
  options: HealthEvaluationOptions = {}
): HealthEvaluationResult {
  const now = options.now ? options.now.getTime() : Date.now();
  const evaluatedAt = new Date(now).toISOString();

  const evidence: string[] = [];
  const unavailableSignals: string[] = [
    "automated_integration_status (pending Milestone 5 external integrations)",
  ];

  // 1. Check for Insufficient Data
  if (workItems.length === 0 && entries.length === 0) {
    return {
      projectId,
      overallStatus: "unknown",
      blockedItems: 0,
      overdueItems: 0,
      activeItems: 0,
      completedThisCycle: 0,
      lastActivityAt: null,
      evidence: [
        "Insufficient data: Initiative has zero work items or entries recorded.",
      ],
      evaluatedAt,
      unavailableSignals,
      hasSufficientData: false,
    };
  }

  // 2. Compute item metrics
  let blockedCount = 0;
  let overdueCount = 0;
  let activeCount = 0;
  let doneCount = 0;

  const blockedItemTitles: string[] = [];
  const overdueItemTitles: string[] = [];

  for (const item of workItems) {
    const isCompleted = item.status === "done" || item.status === "cancelled";

    if (item.status === "blocked") {
      blockedCount++;
      blockedItemTitles.push(item.title);
    } else if (!isCompleted) {
      activeCount++;
    } else if (item.status === "done") {
      doneCount++;
    }

    // Check overdue on active or blocked items
    if (!isCompleted && item.dueDate) {
      const dueTimestamp = new Date(item.dueDate).getTime();
      if (!isNaN(dueTimestamp) && dueTimestamp < now) {
        overdueCount++;
        overdueItemTitles.push(item.title);
      }
    }
  }

  // 3. Determine latest activity timestamp
  let latestActivity: number | null = null;
  for (const item of workItems) {
    const ts = new Date(item.updatedAt || item.createdAt).getTime();
    if (!isNaN(ts) && (latestActivity === null || ts > latestActivity)) {
      latestActivity = ts;
    }
  }
  for (const entry of entries) {
    const ts = new Date(entry.updatedAt || entry.createdAt).getTime();
    if (!isNaN(ts) && (latestActivity === null || ts > latestActivity)) {
      latestActivity = ts;
    }
  }

  const lastActivityAt = latestActivity ? new Date(latestActivity).toISOString() : null;

  // 4. Deterministic Status Determination
  // Priority 1: Blocked items represent critical operational halts
  // Priority 2: Overdue items represent scheduling risk
  // Priority 3: Active items on track represent healthy execution
  // Priority 4: All items done with no active work
  let overallStatus: "on-track" | "at-risk" | "blocked" | "unknown" = "on-track";

  if (blockedCount > 0) {
    overallStatus = "blocked";
    evidence.push(
      `${blockedCount} work item(s) are blocked by impediments: ${blockedItemTitles.slice(0, 3).join(", ")}${blockedCount > 3 ? "..." : ""}`
    );
  }

  if (overdueCount > 0) {
    if (overallStatus !== "blocked") {
      overallStatus = "at-risk";
    }
    evidence.push(
      `${overdueCount} active item(s) have passed their due date: ${overdueItemTitles.slice(0, 3).join(", ")}${overdueCount > 3 ? "..." : ""}`
    );
  }

  if (blockedCount === 0 && overdueCount === 0) {
    if (activeCount > 0) {
      overallStatus = "on-track";
      evidence.push(
        `${activeCount} active work item(s) on track with zero blockers or overdue deadlines.`
      );
    } else if (doneCount > 0) {
      overallStatus = "on-track";
      evidence.push(
        `All ${doneCount} work items completed with zero pending work.`
      );
    } else {
      overallStatus = "unknown";
      evidence.push("No active work items present.");
    }
  }

  return {
    projectId,
    overallStatus,
    blockedItems: blockedCount,
    overdueItems: overdueCount,
    activeItems: activeCount,
    completedThisCycle: doneCount,
    lastActivityAt,
    evidence,
    evaluatedAt,
    unavailableSignals,
    hasSufficientData: true,
  };
}
