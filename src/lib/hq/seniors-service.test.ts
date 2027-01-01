import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { getSeniorsSnapshot, clearSeniorsCache } from "./seniors-service";
import type { ScopedMembership } from "./phase1";

const member = (projectId: string): ScopedMembership => ({
  id: "m", projectId, userName: "A", email: "a@crab.inc", role: "verifier",
  source: "access_code", grantedAt: "2027-01-01", expiresAt: null, revokedAt: null,
});

const ENV_KEYS = ["SENIORS_CONNECTOR_MODE", "SENIORS_API_BASE_URL", "SENIORS_API_TOKEN"] as const;
let saved: Record<string, string | undefined> = {};

beforeEach(() => {
  saved = Object.fromEntries(ENV_KEYS.map((k) => [k, process.env[k]]));
  for (const k of ENV_KEYS) delete process.env[k];
  clearSeniorsCache();
});
afterEach(() => {
  for (const k of ENV_KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
  clearSeniorsCache();
});

describe("scoped access gate (fail closed, before any fetch)", () => {
  it("founder and Seniors-scoped member get the demo snapshot by default", async () => {
    const founder = await getSeniorsSnapshot({ orgRole: "founder", memberships: [] });
    expect(founder.ok && founder.snapshot.source).toBe("demo");
    clearSeniorsCache();
    const scoped = await getSeniorsSnapshot({ orgRole: "member", memberships: [member("seniors")] });
    expect(scoped.ok).toBe(true);
  });
  it("member scoped to another project gets NO Seniors data", async () => {
    const r = await getSeniorsSnapshot({ orgRole: "member", memberships: [member("pulse")] });
    expect(r).toMatchObject({ ok: false, reason: "forbidden" });
  });
  it("revoked Seniors membership gets no data", async () => {
    const r = await getSeniorsSnapshot({
      orgRole: "member",
      memberships: [{ ...member("seniors"), revokedAt: "2027-01-01" }],
    });
    expect(r.ok).toBe(false);
  });
});

describe("http mode misconfiguration", () => {
  it("errors explicitly — never silently falls back to demo numbers", async () => {
    process.env.SENIORS_CONNECTOR_MODE = "http"; // no URL/token set
    const r = await getSeniorsSnapshot({ orgRole: "founder", memberships: [] });
    expect(r).toMatchObject({ ok: false, reason: "connector_error", code: "not_configured" });
  });
});
