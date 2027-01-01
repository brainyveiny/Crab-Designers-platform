import { describe, it, expect } from "vitest";
import {
  REGISTRY, SEED_SIGNOFFS, validateRegistry, recordSpend, capStatus, standardsScore,
  slaBreached, canCloseTicket, computeKpis, validateGrantRequest, grantUsable,
  chainAppend, verifyChain, accessReviewDue, allocateHqCost, catalogueHealth,
  privacyOverdue, privacyDueAt, type ChainedAudit, type AccessGrant,
} from "./phase3";
import { SEED_TICKETS } from "./phase1";

describe("1+2 control plane / single owner", () => {
  it("registry valid: one core, every project owned + data plane + cap", () => {
    expect(validateRegistry(REGISTRY)).toEqual([]);
  });
  it("missing owner / two cores flagged", () => {
    const bad = structuredClone(REGISTRY); bad[1].owner = " "; bad[1].stage = "core";
    expect(validateRegistry(bad).length).toBeGreaterThanOrEqual(2);
  });
});
describe("5 capped Other Bets", () => {
  it("over-cap spend blocked, state unchanged", () => {
    const p = REGISTRY[1]; const r = recordSpend(p, 99999);
    expect(r.ok).toBe(false); expect(r.spentInr).toBe(p.spentInr);
  });
  it("within-cap spend ok; pulse seed is over cap", () => {
    expect(recordSpend(REGISTRY[0], 1000).ok).toBe(true);
    expect(capStatus(REGISTRY[2])).toBe("over_cap");
  });
});
describe("4 standards contract", () => {
  it("seniors can go live; pratibha blocked by critical gaps", () => {
    expect(standardsScore("seniors", SEED_SIGNOFFS).canGoLive).toBe(true);
    const pr = standardsScore("pratibha", SEED_SIGNOFFS);
    expect(pr.canGoLive).toBe(false); expect(pr.criticalMissing).toContain("security");
  });
});
describe("3+10 KPI/SLA/root-cause", () => {
  it("urgent ticket breaches after 4h, not before", () => {
    const t = SEED_TICKETS[0];
    expect(slaBreached(t, new Date("2027-01-01T09:00:00Z"))).toBe(false);
    expect(slaBreached(t, new Date("2027-01-02T09:00:00Z"))).toBe(true);
  });
  it("complaint needs root cause; normal ticket does not", () => {
    expect(canCloseTicket(SEED_TICKETS[0]).ok).toBe(false);
    expect(canCloseTicket(SEED_TICKETS[0], "role_mapping").ok).toBe(true);
    expect(canCloseTicket(SEED_TICKETS[1]).ok).toBe(true);
  });
  it("KPIs computed from tickets, not typed", () => {
    const k = computeKpis({ tickets: SEED_TICKETS, students: 1240, activeSchools: 3, admissionsPending: 12 }, new Date("2027-01-03T00:00:00Z"));
    expect(k.open_tickets).toBe(6); expect(k.sla_breaches).toBeGreaterThan(0);
    expect(k.complaints_per_100).toBeCloseTo(0.08); expect(k.source).toContain("computed");
  });
});
describe("6 break-glass", () => {
  it("requires ticket, reason, school, 1-8h", () => {
    expect(validateGrantRequest({ schoolId: "s1", ticketCode: "", reason: "investigate parent view", hours: 2 }).ok).toBe(false);
    expect(validateGrantRequest({ schoolId: "s1", ticketCode: "SEN-104", reason: "short", hours: 2 }).ok).toBe(false);
    expect(validateGrantRequest({ schoolId: "s1", ticketCode: "SEN-104", reason: "investigate parent view", hours: 24 }).ok).toBe(false);
    expect(validateGrantRequest({ schoolId: "s1", ticketCode: "SEN-104", reason: "investigate parent view", hours: 2 }).ok).toBe(true);
  });
  it("grant usable only for its school, before expiry, unrevoked", () => {
    const g: AccessGrant = { id: "g1", person: "A", schoolId: "s1", ticketCode: "SEN-104", reason: "x".repeat(12), startsAt: "2027-01-01T08:00:00Z", expiresAt: "2027-01-01T10:00:00Z", approvedBy: "F", revokedAt: null, views: 0 };
    expect(grantUsable(g, "s1", new Date("2027-01-01T09:00:00Z"))).toBe(true);
    expect(grantUsable(g, "s2", new Date("2027-01-01T09:00:00Z"))).toBe(false);
    expect(grantUsable(g, "s1", new Date("2027-01-01T11:00:00Z"))).toBe(false);
    expect(grantUsable({ ...g, revokedAt: "2027-01-01T08:30:00Z" }, "s1", new Date("2027-01-01T09:00:00Z"))).toBe(false);
  });
});
describe("7 hash-chained audit", () => {
  it("chain verifies; tampering detected", () => {
    const c: ChainedAudit[] = [];
    chainAppend(c, { action: "a", detail: "one", actor: "F", createdAt: "2027-01-01T08:00:00Z" });
    chainAppend(c, { action: "b", detail: "two", actor: "F", createdAt: "2027-01-01T09:00:00Z" });
    expect(verifyChain(c).ok).toBe(true);
    c[0].detail = "edited";
    expect(verifyChain(c)).toEqual({ ok: false, brokenAt: 1 });
  });
  it("access review due after 30 days", () => {
    expect(accessReviewDue("2026-12-20T08:00:00Z", new Date("2027-01-01T08:00:00Z"))).toBe(false);
    expect(accessReviewDue("2026-11-20T08:00:00Z", new Date("2027-01-01T08:00:00Z"))).toBe(true);
  });
});
describe("8 HQ cost allocation", () => {
  it("sums exactly, largest remainder", () => {
    const a = allocateHqCost(30000, [{ projectId: "seniors", weight: 6 }, { projectId: "pratibha", weight: 2 }, { projectId: "pulse", weight: 2 }]);
    expect(a.reduce((x, r) => x + r.amountInr, 0)).toBe(30000);
    expect(a[0].amountInr).toBe(18000);
    const odd = allocateHqCost(100, [{ projectId: "a", weight: 1 }, { projectId: "b", weight: 1 }, { projectId: "c", weight: 1 }]);
    expect(odd.reduce((x, r) => x + r.amountInr, 0)).toBe(100);
  });
});
describe("9 catalogue health + 10 privacy", () => {
  it("seniors healthy, pulse not (over cap)", () => {
    expect(catalogueHealth(REGISTRY[0], SEED_SIGNOFFS, new Date("2027-01-01T00:00:00Z")).score).toBe(100);
    expect(catalogueHealth(REGISTRY[2], SEED_SIGNOFFS, new Date("2027-01-01T00:00:00Z")).checks.withinCap).toBe(false);
  });
  it("privacy due +30d, overdue flagged, closed never overdue", () => {
    const r = { id: "p", schoolId: "s", schoolName: "S", type: "deletion" as const, status: "open" as const, receivedAt: "2026-11-20T08:00:00Z", dueAt: privacyDueAt("2026-11-20T08:00:00Z") };
    expect(r.dueAt.slice(0, 10)).toBe("2026-12-20");
    expect(privacyOverdue(r, new Date("2027-01-01T00:00:00Z"))).toBe(true);
    expect(privacyOverdue({ ...r, status: "closed" }, new Date("2027-01-01T00:00:00Z"))).toBe(false);
  });
});
