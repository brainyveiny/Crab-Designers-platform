"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getShellContext } from "@/lib/server/shell-context";
import {
  store4, createTeam, addMember, removeMember, moveMember, setMemberRole,
  createChannel, renameChannel, archiveChannel, postMessage, pinMessage, deleteMessage, markRead,
} from "@/lib/hq/phase4-store";
import type { TeamRole } from "@/lib/hq/phase4";
import { logEvent } from "@/lib/hq/universal-log";
import { computeKpis } from "@/lib/hq/phase3";
import { store } from "@/lib/hq/store";

/**
 * Demo persona: local synthetic only. `as` lets Vamshi preview manager vs member
 * views; real deployment must derive personId from the authenticated session.
 */
async function actor(fd: FormData): Promise<string> {
  const { currentUser } = await getShellContext();
  const as = String(fd.get("as") || "");
  if (as && store4().people.some((p) => p.id === as)) return as;
  return currentUser.role === "founder" || currentUser.role === "admin" ? "vamshi" : "kabir";
}
const back = (fd: FormData, ok: boolean, reason?: string): never => {
  const to = String(fd.get("back") || "/channels");
  revalidatePath("/channels"); revalidatePath("/teams"); revalidatePath("/log"); revalidatePath("/hq");
  redirect(`${to}${to.includes("?") ? "&" : "?"}${ok ? "msg=done" : `error=${encodeURIComponent(reason || "blocked")}`}`);
};
export async function postAction(fd: FormData) {
  const r = postMessage(await actor(fd), String(fd.get("channelId")), String(fd.get("body") || ""));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function pinAction(fd: FormData) {
  const r = pinMessage(await actor(fd), String(fd.get("messageId")));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function deleteMessageAction(fd: FormData) {
  const r = deleteMessage(await actor(fd), String(fd.get("messageId")));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function createChannelAction(fd: FormData) {
  const members = String(fd.get("memberIds") || "").split(",").map((x) => x.trim()).filter(Boolean);
  const r = createChannel(await actor(fd), String(fd.get("projectId")), String(fd.get("name") || ""),
    String(fd.get("topic") || ""), String(fd.get("visibility")) === "private" ? "private" : "project", members);
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function renameChannelAction(fd: FormData) {
  const r = renameChannel(await actor(fd), String(fd.get("channelId")), String(fd.get("name") || ""));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function archiveChannelAction(fd: FormData) {
  const r = archiveChannel(await actor(fd), String(fd.get("channelId")));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function markReadAction(fd: FormData) {
  markRead(await actor(fd), String(fd.get("channelId")));
  back(fd, true);
}
export async function createTeamAction(fd: FormData) {
  const r = createTeam(await actor(fd), String(fd.get("projectId")), String(fd.get("name") || ""), String(fd.get("purpose") || ""));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function addMemberAction(fd: FormData) {
  const r = addMember(await actor(fd), String(fd.get("teamId")), String(fd.get("personId")), String(fd.get("role") || "member") as TeamRole);
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function removeMemberAction(fd: FormData) {
  const r = removeMember(await actor(fd), String(fd.get("memberId")));
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function moveMemberAction(fd: FormData) {
  const r = moveMember(await actor(fd), String(fd.get("memberId")), String(fd.get("targetTeamId")), String(fd.get("role") || "") as TeamRole || undefined);
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
export async function setRoleAction(fd: FormData) {
  const r = setMemberRole(await actor(fd), String(fd.get("memberId")), String(fd.get("role") || "member") as TeamRole);
  back(fd, r.ok, r.ok ? undefined : r.reason);
}
/** KPI snapshots are actions too — computed, then recorded in the universal log. */
export async function kpiSnapshotAction(fd: FormData) {
  const actorId = await actor(fd);
  const actorName = store4().people.find((p) => p.id === actorId)?.name ?? actorId;
  const kpis = computeKpis({ tickets: store().tickets.filter((t) => t.projectId === "seniors"), students: 1240, activeSchools: 3, admissionsPending: 12 });
  logEvent({
    action: "kpi.snapshot", projectId: "seniors", actor: actorName,
    detail: `Weekly input KPIs computed: open ${kpis.open_tickets}, SLA breaches ${kpis.sla_breaches}, complaints/100 ${kpis.complaints_per_100}, admissions pending ${kpis.admissions_pending} (demo inputs)`,
  });
  back(fd, true);
}
