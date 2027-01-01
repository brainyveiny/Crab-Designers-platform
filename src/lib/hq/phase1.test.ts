import { describe, it, expect } from "vitest";
import { hashAccessCode, verifyAccessCode, generateAccessCode, isCodeUsable, canAccessProject, filterTickets, SEED_TICKETS, type AccessCode } from "./phase1";

const base: AccessCode = { id: "1", projectId: "seniors", label: "x", role: "verifier", codeHash: hashAccessCode("SEN-ABCD-1234"), hint: "", expiresAt: "2027-02-01T00:00:00Z", revokedAt: null, maxUses: 2, uses: 0, createdBy: "F", createdAt: "" };
describe("scoped access codes", () => {
  it("hashes, never stores plaintext, verifies case-insensitively", () => {
    expect(base.codeHash).not.toContain("SEN"); expect(verifyAccessCode("sen-abcd-1234", base.codeHash)).toBe(true);
    expect(verifyAccessCode("SEN-WRONG", base.codeHash)).toBe(false);
  });
  it("generates prefixed codes", () => expect(generateAccessCode("SEN")).toMatch(/^SEN-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/));
  it("rejects revoked/expired/exhausted", () => {
    expect(isCodeUsable({ ...base, revokedAt: "2027-01-01" }).ok).toBe(false);
    expect(isCodeUsable(base, new Date("2027-03-01")).reason).toBe("expired");
    expect(isCodeUsable({ ...base, uses: 2 }).reason).toBe("exhausted");
    expect(isCodeUsable(base, new Date("2027-01-15")).ok).toBe(true);
  });
  it("scoped member sees only their project; founder sees all", () => {
    const m = [{ id: "m", projectId: "seniors", userName: "A", email: "a@x", role: "verifier" as const, source: "access_code" as const, grantedAt: "", expiresAt: null, revokedAt: null }];
    expect(canAccessProject("member", m, "seniors")).toBe(true);
    expect(canAccessProject("member", m, "pulse")).toBe(false);
    expect(canAccessProject("founder", [], "pulse")).toBe(true);
    expect(canAccessProject("member", [{ ...m[0], revokedAt: "2027-01-01" }], "seniors")).toBe(false);
  });
});
describe("tickets inbox", () => {
  it("filters by project/type/status/search", () => {
    expect(filterTickets(SEED_TICKETS, { projectId: "seniors" }).length).toBe(5);
    expect(filterTickets(SEED_TICKETS, { type: "complaint" })[0].code).toBe("SEN-104");
    expect(filterTickets(SEED_TICKETS, { status: "resolved" }).length).toBe(1);
    expect(filterTickets(SEED_TICKETS, { q: "wi-fi" }).length).toBe(1);
  });
  it("covers all four types", () => {
    expect(new Set(SEED_TICKETS.map((t) => t.type))).toEqual(new Set(["ticket", "question", "complaint", "upgrade"]));
  });
});
