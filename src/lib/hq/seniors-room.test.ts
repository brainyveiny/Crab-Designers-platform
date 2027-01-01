import { describe, expect, it } from "vitest";
import { CRAB_ROOMS, isLocalDirectEntry, seniorsAttention, seniorsHealth } from "./seniors-room";
import { SEED_TICKETS } from "./phase1";

describe("Seniors room (one room in Crab house)", () => {
  it("Seniors active, other rooms future placeholders", () => {
    expect(CRAB_ROOMS[0]).toMatchObject({ id: "seniors", state: "active", href: "/seniors" });
    expect(CRAB_ROOMS.slice(1).every(r => r.state === "future" && r.href === null)).toBe(true);
  });
  it("attention counts open urgent/complaints only", () => {
    const items = seniorsAttention(SEED_TICKETS.filter(t => t.projectId === "seniors"));
    expect(items.find(i => i.label.includes("Urgent"))?.count).toBe(2);
    expect(items.find(i => i.label.includes("complaints"))?.count).toBe(1);
    expect(items.every(i => i.count > 0)).toBe(true);
  });
  it("health never fakes zero / live", () => {
    expect(seniorsHealth({ ok: false }).label).toBe("Unavailable");
    expect(seniorsHealth({ ok: true, stale: true, fetchedAt: "2027-01-01T10:00:00Z" }).label).toBe("Stale");
  });
  it("direct entry local only, never production", () => {
    expect(isLocalDirectEntry({ NODE_ENV: "development" })).toBe(true);
    expect(isLocalDirectEntry({ NODE_ENV: "production" })).toBe(false);
    expect(isLocalDirectEntry({ NODE_ENV: "production", VERCEL_ENV: "preview", CRAB_DIRECT_ENTRY: "true" })).toBe(true);
    expect(isLocalDirectEntry({ NODE_ENV: "production", VERCEL_ENV: "production", CRAB_DIRECT_ENTRY: "true" })).toBe(false);
    expect(isLocalDirectEntry({ NODE_ENV: "development", CRAB_DIRECT_ENTRY: "false" })).toBe(false);
  });
});
