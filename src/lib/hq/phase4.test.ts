import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({})); // store modules are server-only in app; test runs in node
import { parseMentions, slugChannel, filterLog, logToCsv, logToJson, categoryOf, unreadCount, canAccessChannel, projectRole } from "./phase4";
import { store4, createTeam, addMember, removeMember, moveMember, createChannel, renameChannel, archiveChannel, postMessage, pinMessage, deleteMessage, markRead } from "./phase4-store";
import { universalLog } from "./universal-log";
import { verifyChain } from "./phase3";
import { store } from "./store";

describe("phase4 pure logic", () => {
  it("slug + mentions", () => {
    expect(slugChannel("#Support Team!")).toBe("support-team");
    expect(parseMentions("@Priya and @ravi hi", store4().people)).toEqual(["priya", "ravi"]);
  });
  it("categories + filter + export", () => {
    expect(categoryOf("break_glass.granted")).toBe("break_glass");
    expect(categoryOf("message.posted")).toBe("channel");
    const rows = filterLog(universalLog(), { category: "team" });
    expect(rows.length).toBeGreaterThan(0);
    expect(logToCsv(rows).split("\n")[0]).toContain("seq,created_at");
    expect(JSON.parse(logToJson(rows))[0].hash).toBeTruthy();
    expect(filterLog(universalLog(), { q: "sub-teams" }).length).toBeGreaterThan(0);
  });
});

describe("phase4 teams/channels enforcement", () => {
  it("manager creates sub-team + channel; member cannot", () => {
    expect(createTeam("ravi", "seniors", "Nope", "").ok).toBe(false);
    const t = createTeam("vamshi", "seniors", "Pilot QA", "verify schools");
    expect(t.ok).toBe(true);
    expect(createChannel("sara", "seniors", "random", "", "project").ok).toBe(false);
    const c = createChannel("vamshi", "seniors", "Pilot QA", "qa", "private", ["priya"]);
    expect(c.ok).toBe(true);
    if (c.ok) {
      expect(canAccessChannel(store4().members, "priya", c.value)).toBe(true);
      expect(canAccessChannel(store4().members, "ravi", c.value)).toBe(false); // private
      expect(renameChannel("vamshi", c.value.id, "pilot-qa-2").ok).toBe(true);
    }
  });
  it("post/pin/delete with roles, mentions, unread, soft delete audited", () => {
    const before = unreadCount(store4().messages, "sen-support", "vamshi", store4().lastRead["vamshi:sen-support"]);
    expect(before).toBeGreaterThan(0);
    markRead("vamshi", "sen-support");
    expect(unreadCount(store4().messages, "sen-support", "vamshi", store4().lastRead["vamshi:sen-support"])).toBe(0);
    expect(postMessage("kabir", "sen-general", "viewer post").ok).toBe(false); // viewer
    const m = postMessage("sara", "sen-support", "@Priya update on SEN-104 please");
    expect(m.ok).toBe(true);
    if (m.ok) {
      expect(m.value.mentions).toEqual(["priya"]);
      expect(pinMessage("ravi", m.value.id).ok).toBe(false); // member cannot pin
      expect(pinMessage("priya", m.value.id).ok).toBe(true); // lead
      expect(deleteMessage("ravi", m.value.id).ok).toBe(false); // not author/manager
      expect(deleteMessage("vamshi", m.value.id).ok).toBe(true); // moderation
      expect(store4().messages.find((x) => x.id === m.value.id)?.deletedAt).toBeTruthy(); // soft, kept
    }
  });
  it("remove revokes project+channel+scoped access immediately, history kept", () => {
    const add = addMember("vamshi", "sen-schools", "ananya", "member");
    expect(add.ok).toBe(true);
    expect(projectRole(store4().members, "ananya", "seniors")).toBe("member");
    expect(store().members.some((x) => x.email === "ananya@crab.inc" && x.projectId === "seniors" && !x.revokedAt)).toBe(true);
    if (add.ok) expect(removeMember("priya", add.value.id).ok).toBe(false); // lead is not manager
    if (add.ok) expect(removeMember("vamshi", add.value.id).ok).toBe(true);
    expect(projectRole(store4().members, "ananya", "seniors")).toBeNull();
    const gen = store4().channels.find((c) => c.id === "sen-general")!;
    expect(canAccessChannel(store4().members, "ananya", gen)).toBe(false);
    expect(store().members.filter((x) => x.email === "ananya@crab.inc" && x.projectId === "seniors").every((x) => x.revokedAt)).toBe(true);
    expect(store4().members.find((x) => x.id === (add.ok ? add.value.id : ""))?.removedAt).toBeTruthy(); // history
    expect(postMessage("ananya", "sen-general", "still here?").ok).toBe(false);
  });
  it("swap/move between projects updates both sides + log", () => {
    const kabir = store4().members.find((m) => m.personId === "kabir" && !m.removedAt)!;
    const moved = moveMember("vamshi", kabir.id, "pra-content", "member");
    expect(moved.ok).toBe(true);
    expect(projectRole(store4().members, "kabir", "seniors")).toBeNull();
    expect(projectRole(store4().members, "kabir", "pratibha")).toBe("member");
    expect(universalLog().some((e) => e.action === "team.member_moved")).toBe(true);
  });
  it("archive locks members out; universal chain verifies + records denials", () => {
    const c = createChannel("vamshi", "pulse", "temp-room", "", "project");
    expect(c.ok).toBe(true);
    if (c.ok) {
      expect(archiveChannel("vamshi", c.value.id).ok).toBe(true);
      expect(canAccessChannel(store4().members, "ravi", c.value)).toBe(false);
      expect(postMessage("ravi", c.value.id, "hello").ok).toBe(false);
    }
    expect(universalLog().some((e) => e.detail.includes("DENIED"))).toBe(true);
    expect(verifyChain(universalLog()).ok).toBe(true);
  });
});
