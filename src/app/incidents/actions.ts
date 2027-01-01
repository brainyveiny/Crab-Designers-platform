"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { store5, persist5, log5, createInvitation, restoreTest, exportBackup } from "@/lib/hq/phase5-store";
import { newIncident, resolveIncident, approveRelease, deployRelease, loginStaff, offboardStaff, type Severity } from "@/lib/hq/phase5";
import { store } from "@/lib/hq/store";

/** Phase 5 actions (local/synthetic). Actor = demo founder until real session→staff mapping. */
const ACTOR = "Vamshi (founder)";
function back(to: string, ok: boolean, reason?: string): never {
  revalidatePath("/incidents"); revalidatePath("/staff"); revalidatePath("/hq"); revalidatePath("/log");
  redirect(`${to}?${ok ? "msg=done" : `error=${encodeURIComponent(reason || "blocked")}`}`);
}
export async function createIncidentAction(fd: FormData) {
  const s = store5(); const n = s.incidents.length + 1;
  const inc = newIncident({ id: crypto.randomUUID(), code: `INC-${n}`, projectId: String(fd.get("projectId") || "seniors"),
    title: String(fd.get("title") || "Untitled incident"), severity: String(fd.get("severity") || "S3") as Severity,
    owner: String(fd.get("owner") || ACTOR), createdAt: new Date().toISOString() });
  s.incidents.unshift(inc); persist5();
  log5("incident.created", `${inc.code} ${inc.severity} ${inc.title} owner ${inc.owner}`, ACTOR, inc.projectId);
  back("/incidents", true);
}
export async function ackIncidentAction(fd: FormData) {
  const i = store5().incidents.find((x) => x.id === fd.get("id")); if (!i) back("/incidents", false, "not found");
  i!.status = "acknowledged"; i!.acknowledgedAt = new Date().toISOString(); persist5();
  log5("incident.acknowledged", `${i!.code} acknowledged`, ACTOR, i!.projectId); back("/incidents", true);
}
export async function resolveIncidentAction(fd: FormData) {
  const i = store5().incidents.find((x) => x.id === fd.get("id")); if (!i) back("/incidents", false, "not found");
  const r = resolveIncident(i!, String(fd.get("resolution") || ""), String(fd.get("followUp") || ""));
  if (r.ok) { persist5(); log5("incident.resolved", `${i!.code}: ${i!.resolution}`, ACTOR, i!.projectId); }
  back("/incidents", r.ok, r.reason);
}
export async function createReleaseAction(fd: FormData) {
  const s = store5();
  const prev = s.releases.filter((r) => r.projectId === "seniors" && r.status === "deployed")[0]?.version ?? null;
  s.releases.unshift({ id: crypto.randomUUID(), projectId: "seniors", version: String(fd.get("version") || "v0.9.2"),
    env: String(fd.get("env") || "staging") as "staging" | "production", requestedBy: String(fd.get("requestedBy") || "Priya Sharma"),
    approvedBy: null, status: "pending_approval", previousVersion: prev, createdAt: new Date().toISOString(), deployedAt: null, note: "Synthetic demo" });
  persist5(); log5("release.requested", `Release ${fd.get("version")} (${fd.get("env")}) pending approval`, ACTOR, "seniors");
  back("/incidents", true);
}
export async function approveReleaseAction(fd: FormData) {
  const s = store5(); const r = s.releases.find((x) => x.id === fd.get("id"));
  const founder = s.staff.find((x) => x.role === "founder")!;
  if (!r) back("/incidents", false, "not found");
  const res = approveRelease(r!, founder);
  if (res.ok) { persist5(); log5("release.approved", `${r!.version} approved by ${ACTOR}`, ACTOR, r!.projectId); }
  back("/incidents", res.ok, res.reason);
}
export async function deployReleaseAction(fd: FormData) {
  const s = store5(); const r = s.releases.find((x) => x.id === fd.get("id"));
  if (!r) back("/incidents", false, "not found");
  const res = deployRelease(r!, { fail: fd.get("fail") === "1" });
  persist5();
  log5(res.ok ? "release.deploy" : "release.rollback", res.ok ? `${r!.version} deployed to ${r!.env}` : r!.note, ACTOR, r!.projectId);
  back("/incidents", res.ok, res.ok ? undefined : `${res.reason} — rolled back to ${res.rolledBackTo}`);
}
export async function inviteAction(fd: FormData) {
  const { code } = createInvitation(String(fd.get("email") || ""), String(fd.get("role") || "member") as never,
    [String(fd.get("projectId") || "seniors")], ACTOR);
  redirect(`/staff?msg=invite&code=${encodeURIComponent(code)}`);
}
export async function loginTestAction(fd: FormData) {
  const s = store5(); const a = s.staff.find((x) => x.email === String(fd.get("email") || ""));
  const r = loginStaff(a, String(fd.get("password") || ""), String(fd.get("totp") || ""));
  log5(r.ok ? "login.success" : "login.denied", `Login test ${fd.get("email")}: ${r.ok ? "ok (password+MFA)" : r.reason}`, ACTOR);
  if (r.ok && a) { a.lastLoginAt = new Date().toISOString(); persist5(); }
  back("/staff", r.ok, r.ok ? undefined : r.reason);
}
export async function offboardAction(fd: FormData) {
  const s = store5(); const a = s.staff.find((x) => x.id === fd.get("id"));
  if (!a || a.role === "founder") back("/staff", false, "cannot offboard founder");
  const moved = offboardStaff(a!, store().tickets, s.incidents, ACTOR); persist5();
  log5("staff.offboard", `${a!.name} left — tickets ${moved.movedTickets.join(",") || "none"}, incidents ${moved.movedIncidents.join(",") || "none"} reassigned to ${ACTOR}`, ACTOR);
  back("/staff", true);
}
export async function backupAction() {
  const b = exportBackup(); const t = restoreTest();
  log5("backup.restore_test", t.detail, ACTOR);
  redirect(`/staff?msg=${t.ok ? "backup-ok" : "backup-fail"}&detail=${encodeURIComponent(`${t.detail} · checksum ${b.checksum.slice(0, 12)}…`)}`);
}
export async function simulateStaleAction(fd: FormData) {
  const s = store5(); const mode = String(fd.get("mode") || "fresh");
  s.connector = mode === "stale" ? { fetchedAt: new Date(Date.now() - 3 * 36e5).toISOString(), error: "timeout (simulated)", partialFields: [] }
    : mode === "partial" ? { fetchedAt: new Date().toISOString(), error: null, partialFields: ["admissions", "activity"] }
    : mode === "down" ? { fetchedAt: null, error: "unavailable (simulated)", partialFields: [] }
    : { fetchedAt: new Date().toISOString(), error: null, partialFields: [] };
  persist5(); back("/incidents", true);
}
