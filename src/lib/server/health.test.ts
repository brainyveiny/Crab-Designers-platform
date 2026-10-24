import { describe, it, expect } from "vitest";
import { evaluateProjectHealth } from "@/lib/server/health";
import type { WorkItem, Entry } from "@/types";

describe("Dynamic Project Health Engine — Deterministic Acceptance Tests", () => {
  const referenceTime = new Date("2026-10-21T12:00:00.000Z");

  const baseItem: WorkItem = {
    id: "item-1",
    projectId: "proj-1",
    type: "task",
    title: "Implement Core Feature",
    description: "",
    ownerId: "user-1",
    status: "in_progress",
    priority: "medium",
    dueDate: "2026-10-25T12:00:00.000Z", // Future date relative to referenceTime
    cycleId: null,
    dependencyIds: [],
    entryIds: [],
    createdAt: "2026-10-20T10:00:00.000Z",
    updatedAt: "2026-10-20T10:00:00.000Z",
  };

  it("evaluates to 'unknown' with insufficient data when project has zero items or entries", () => {
    const result = evaluateProjectHealth("proj-1", [], [], { now: referenceTime });

    expect(result.overallStatus).toBe("unknown");
    expect(result.hasSufficientData).toBe(false);
    expect(result.blockedItems).toBe(0);
    expect(result.overdueItems).toBe(0);
    expect(result.evidence[0]).toContain("Insufficient data");
    expect(result.unavailableSignals.length).toBeGreaterThan(0);
  });

  it("evaluates to 'on-track' when all active items have valid future due dates and no blockers", () => {
    const items: WorkItem[] = [
      { ...baseItem, id: "item-1", status: "in_progress", dueDate: "2026-10-22T00:00:00Z" },
      { ...baseItem, id: "item-2", status: "todo", dueDate: "2026-10-23T00:00:00Z" },
    ];

    const result = evaluateProjectHealth("proj-1", items, [], { now: referenceTime });

    expect(result.overallStatus).toBe("on-track");
    expect(result.hasSufficientData).toBe(true);
    expect(result.blockedItems).toBe(0);
    expect(result.overdueItems).toBe(0);
    expect(result.activeItems).toBe(2);
    expect(result.evidence[0]).toContain("active work item(s) on track");
  });

  it("evaluates to 'at-risk' when an active item is overdue", () => {
    const items: WorkItem[] = [
      {
        ...baseItem,
        id: "item-overdue",
        title: "API Migration",
        status: "in_progress",
        dueDate: "2026-10-20T12:00:00.000Z", // 24 hours in the past
      },
      {
        ...baseItem,
        id: "item-normal",
        title: "UI Polish",
        status: "todo",
        dueDate: "2026-10-22T00:00:00.000Z",
      },
    ];

    const result = evaluateProjectHealth("proj-1", items, [], { now: referenceTime });

    expect(result.overallStatus).toBe("at-risk");
    expect(result.overdueItems).toBe(1);
    expect(result.blockedItems).toBe(0);
    expect(result.evidence[0]).toContain("API Migration");
    expect(result.evidence[0]).toContain("passed their due date");
  });

  it("evaluates to 'blocked' when an item has status 'blocked'", () => {
    const items: WorkItem[] = [
      {
        ...baseItem,
        id: "item-blocked",
        title: "Database Provisioning",
        status: "blocked",
      },
    ];

    const result = evaluateProjectHealth("proj-1", items, [], { now: referenceTime });

    expect(result.overallStatus).toBe("blocked");
    expect(result.blockedItems).toBe(1);
    expect(result.evidence[0]).toContain("Database Provisioning");
  });

  it("prioritizes 'blocked' over 'at-risk' when items are both blocked and overdue", () => {
    const items: WorkItem[] = [
      {
        ...baseItem,
        id: "item-blocked",
        title: "Security Approval",
        status: "blocked",
      },
      {
        ...baseItem,
        id: "item-overdue",
        title: "Auth Route Tests",
        status: "in_progress",
        dueDate: "2026-10-19T00:00:00.000Z",
      },
    ];

    const result = evaluateProjectHealth("proj-1", items, [], { now: referenceTime });

    expect(result.overallStatus).toBe("blocked");
    expect(result.blockedItems).toBe(1);
    expect(result.overdueItems).toBe(1);
    // Evidence contains explanations for both
    expect(result.evidence.some((e) => e.includes("Security Approval"))).toBe(true);
    expect(result.evidence.some((e) => e.includes("Auth Route Tests"))).toBe(true);
  });

  it("handles date boundaries and ignores overdue on completed/cancelled items", () => {
    const items: WorkItem[] = [
      {
        ...baseItem,
        id: "item-done",
        status: "done",
        dueDate: "2026-10-15T00:00:00.000Z", // Past due date, but completed!
      },
      {
        ...baseItem,
        id: "item-cancelled",
        status: "cancelled",
        dueDate: "2026-10-15T00:00:00.000Z", // Past due date, but cancelled!
      },
    ];

    const result = evaluateProjectHealth("proj-1", items, [], { now: referenceTime });

    expect(result.overallStatus).toBe("on-track");
    expect(result.overdueItems).toBe(0);
    expect(result.completedThisCycle).toBe(1);
  });

  it("computes accurate lastActivityAt from newest work item or entry", () => {
    const items: WorkItem[] = [
      { ...baseItem, updatedAt: "2026-10-21T08:00:00.000Z" },
    ];
    const entries: Entry[] = [
      {
        id: "e-1",
        projectId: "proj-1",
        authorId: "user-1",
        type: "note",
        title: "Design Notes",
        content: "Draft",
        visibility: "project",
        publishedAt: null,
        relatedWorkItemIds: [],
        versionCount: 1,
        createdAt: "2026-10-21T11:30:00.000Z",
        updatedAt: "2026-10-21T11:45:00.000Z", // Newest timestamp
      },
    ];

    const result = evaluateProjectHealth("proj-1", items, entries, { now: referenceTime });

    expect(result.lastActivityAt).toBe("2026-10-21T11:45:00.000Z");
  });
});
