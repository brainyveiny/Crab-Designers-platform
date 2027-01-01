import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { mkdtempSync } from "fs"; import { tmpdir } from "os"; import { join } from "path";
import {
  hashPassword, verifyPassword, totpCode, verifyTotp, can, loginStaff, inviteUsable, hashInvite,
  staffCanSeeProject, visibleSchools, schoolWriteAllowed, planHealth, newIncident, incidentEscalation,
  resolveIncident, approveRelease, deployRelease, currentVersion, updateTicketLocked,
  recordSpendIdempotent, offboardStaff, privacyDeletionDecision, freshness, isCriticalEvent,
  type StaffAccount, type Release,
} from "./phase5";
import { seedPhase5, loadState, saveState, exportBackup, importBackup } from "./phase5-store";
import { SEED_TICKETS } from "./phase1";

const staff = (over: Partial<StaffAccount> = {}): StaffAccount => ({
  id: "x", name: "Test", email: "t@crab.inc", role: "member", projectIds: ["seniors"],
  passwordHash: hashPassword("secret-pw", "salt"), totpSecret: "JBSWY3DPEHPK3PXP",
  mfaEnabled: true, status: "active", createdAt: "2027-01-01", lastLoginAt: null, ...over,
});

describe("P0 staff accounts, MFA, RBAC, invitations", () => {
  it("password hashed + verified, wrong rejected", () => {
    const h = hashPassword("demo-founder-2027", "s");
    expect(h).not.toContain("demo-founder"); expect(verifyPassword("demo-founder-2027", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
  });
  it("TOTP RFC6238 known vector + window", () => {
    // secret "12345678901234567890" base32, T=59s → 94287082 (8-digit) → 287082
    expect(totpCode("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", new Date(59000))).toBe("287082");
    const a = staff(); const code = totpCode(a.totpSecret);
    expect(verifyTotp(a.totpSecret, code)).toBe(true); expect(verifyTotp(a.totpSecret, "000000")).toBe(false);
  });
  it("login requires password + MFA; suspended/left blocked", () => {
    const a = staff(); const code = totpCode(a.totpSecret);
    expect(loginStaff(a, "secret-pw", code).ok).toBe(true);
    expect(loginStaff(a, "secret-pw", "000000").ok).toBe(false);
    expect(loginStaff(staff({ status: "left" }), "secret-pw", code).ok).toBe(false);
  });
  it("RBAC: viewer cannot approve/deploy/restore; manager cannot approve", () => {
    expect(can("viewer", "release.approve")).toBe(false);
    expect(can("manager", "release.approve")).toBe(false);
    expect(can("manager", "incident.manage")).toBe(true);
    expect(can("founder", "backup.restore")).toBe(true);
  });
  it("invitation single-use, expiry, email-bound", () => {
    const inv = { id: "i", email: "new@crab.inc", role: "member" as const, projectIds: ["seniors"],
      codeHash: hashInvite("INV-AAAA"), hint: "INV-••••", expiresAt: "2027-01-08", usedAt: null, revokedAt: null, createdBy: "Founder" };
    expect(inviteUsable(inv, "new@crab.inc", new Date("2027-01-02")).ok).toBe(true);
    expect(inviteUsable(inv, "other@crab.inc", new Date("2027-01-02")).ok).toBe(false);
    expect(inviteUsable({ ...inv, usedAt: "2027-01-02" }, "new@crab.inc").ok).toBe(false);
    expect(inviteUsable(inv, "new@crab.inc", new Date("2027-01-09")).ok).toBe(false);
  });
});

describe("P0 persistence + backup/restore + isolation", () => {
  it("state survives restart (save → reload from disk)", () => {
    const file = join(mkdtempSync(join(tmpdir(), "crab5-")), "state.json");
    const s = seedPhase5(); s.incidents[0].title = "Changed before restart"; saveState(s, file);
    const back = loadState(file);
    expect(back.incidents[0].title).toBe("Changed before restart");
    expect(back.staff.length).toBe(4);
  });
  it("backup checksum + import; corrupt backup refused", () => {
    process.env.CRAB_HQ_DATA_FILE = join(mkdtempSync(join(tmpdir(), "crab5b-")), "state.json");
    const b = exportBackup(seedPhase5());
    expect(importBackup(b).ok).toBe(true);
    const bad = structuredClone(b); bad.state.staff = [];
    expect(importBackup(bad).ok).toBe(false);
  });
  it("isolation: member sees only own project schools; suspended retained read-only", () => {
    const s = seedPhase5();
    const pulseOnly = staff({ projectIds: ["pulse"] });
    expect(visibleSchools(pulseOnly, s.schools)).toHaveLength(0);
    expect(staffCanSeeProject(staff({ role: "founder", projectIds: [] }), "seniors")).toBe(true);
    const suspended = s.schools.find((x) => x.status === "suspended")!;
    expect(schoolWriteAllowed(suspended).ok).toBe(false);
    expect(schoolWriteAllowed(s.schools[0]).ok).toBe(true);
  });
});

describe("P1 ownership, incidents, releases", () => {
  it("plan overdue/blocked escalates; dependency tracked", () => {
    const s = seedPhase5();
    const pulse = planHealth(s.plans[2], s.plans, new Date("2027-01-05"));
    expect(pulse.escalate).toBe(true); expect(pulse.escalateTo).toContain("Vamshi");
    expect(planHealth(s.plans[1], s.plans).blockedBy).toContain("seniors");
  });
  it("incident ack/resolve deadlines, out-of-hours S1 escalates to on-call, S2 resolve needs follow-up", () => {
    const i = newIncident({ id: "i", code: "INC-9", projectId: "seniors", title: "x", severity: "S1", owner: "Priya Sharma", createdAt: "2027-01-01T20:00:00.000Z" });
    const esc = incidentEscalation(i, new Date("2027-01-01T21:00:00.000Z")); // 02:30 IST
    expect(esc.ackOverdue).toBe(true); expect(esc.outOfHours).toBe(true); expect(esc.escalateTo).toContain("on-call");
    expect(resolveIncident(i, "fixed", "").ok).toBe(false);
    expect(resolveIncident(i, "fixed", "add alert").ok).toBe(true);
  });
  it("release: no self-approval, deploy only after approval, failure rolls back", () => {
    const r: Release = { id: "r", projectId: "seniors", version: "v1", env: "production", requestedBy: "Priya Sharma",
      approvedBy: null, status: "pending_approval", previousVersion: "v0", createdAt: "2027-01-01", deployedAt: null, note: "" };
    expect(deployRelease(r).ok).toBe(false);
    expect(approveRelease(r, staff({ name: "Priya Sharma", role: "founder" })).ok).toBe(false);
    expect(approveRelease(r, staff({ name: "Vamshi (founder)", role: "founder" })).ok).toBe(true);
    const fail = deployRelease(r, { fail: true });
    expect(fail.rolledBackTo).toBe("v0"); expect(r.status).toBe("rolled_back");
    const r2 = { ...r, id: "r2", version: "v2", status: "approved" as const };
    expect(deployRelease(r2).ok).toBe(true);
    expect(currentVersion([r, r2], "seniors", "production")).toBe("v2");
  });
});

describe("edge cases", () => {
  it("concurrent ticket update → optimistic-lock conflict", () => {
    const t = { ...structuredClone(SEED_TICKETS[0]), version: 3 };
    expect(updateTicketLocked(t, 3, { status: "in_progress" }).ok).toBe(true);
    expect(updateTicketLocked(t, 3, { status: "closed" }).ok).toBe(false);
  });
  it("budget double-count prevented by idempotency key", () => {
    const ledger: Parameters<typeof recordSpendIdempotent>[0] = [];
    const e = { idempotencyKey: "hosting-jan", projectId: "seniors", amountInr: 5000, label: "hosting", at: "2027-01-01" };
    expect(recordSpendIdempotent(ledger, e).totalInr).toBe(5000);
    const dup = recordSpendIdempotent(ledger, e);
    expect(dup.duplicate).toBe(true); expect(dup.totalInr).toBe(5000);
  });
  it("employee leaves: open tickets/incidents reassigned, access revoked", () => {
    const a = staff({ name: "Priya Sharma" });
    const tickets = structuredClone(SEED_TICKETS);
    const inc = [newIncident({ id: "i", code: "INC-2", projectId: "seniors", title: "x", severity: "S2", owner: "Priya Sharma", createdAt: "2027-01-01" })];
    const moved = offboardStaff(a, tickets, inc, "Vamshi (founder)");
    expect(a.status).toBe("left"); expect(moved.movedTickets).toContain("SEN-103");
    expect(moved.movedIncidents).toContain("INC-2");
    expect(tickets.find((t) => t.code === "SEN-103")!.assignee).toContain("Vamshi");
  });
  it("privacy deletion vs retention/legal hold", () => {
    expect(privacyDeletionDecision({ legalHold: true, retentionUntil: null }).action).toBe("hold");
    expect(privacyDeletionDecision({ legalHold: false, retentionUntil: "2028-01-01" }, new Date("2027-01-01")).action).toBe("hold");
    expect(privacyDeletionDecision({ legalHold: false, retentionUntil: "2026-01-01" }, new Date("2027-01-01")).action).toBe("delete");
  });
  it("stale/partial/unavailable never shows misleading zero", () => {
    expect(freshness({ fetchedAt: null }).state).toBe("unavailable");
    expect(freshness({ fetchedAt: "2027-01-01T10:00:00Z", error: "timeout" }, new Date("2027-01-01T12:00:00Z")).label).toContain("last successful");
    expect(freshness({ fetchedAt: "2027-01-01T11:59:00Z", partialFields: ["admissions"] }, new Date("2027-01-01T12:00:00Z")).state).toBe("partial");
  });
  it("audit split: critical chained, ordinary not", () => {
    expect(isCriticalEvent("release.deploy")).toBe(true);
    expect(isCriticalEvent("staff.offboard")).toBe(true);
    expect(isCriticalEvent("channel.message")).toBe(false);
    expect(isCriticalEvent("ticket.updated")).toBe(false);
  });
});
