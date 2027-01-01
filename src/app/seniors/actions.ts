"use server";
import { revalidatePath } from "next/cache";
import { getShellContext } from "@/lib/server/shell-context";
import { createAccessCode, revokeAccessCode, redeemAccessCode, updateTicket, createTicket } from "@/lib/hq/store";
import type { ScopedRole, TicketStatus, TicketType, TicketPriority } from "@/lib/hq/phase1";

export async function createCodeAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  const { code } = createAccessCode("seniors", String(fd.get("label") || "Seniors team"), String(fd.get("role") || "verifier") as ScopedRole, Number(fd.get("days") || 7), Number(fd.get("maxUses") || 5), currentUser.name);
  revalidatePath("/seniors");
  return { code }; // shown once in UI
}
export async function revokeCodeAction(id: string) {
  const { currentUser } = await getShellContext(); revokeAccessCode(id, currentUser.name); revalidatePath("/seniors");
}
export async function redeemCodeAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  const r = redeemAccessCode(String(fd.get("code") || ""), currentUser.name, currentUser.email);
  revalidatePath("/seniors"); revalidatePath("/tickets");
  return r.ok ? { ok: true, message: `Access granted: ${r.member.projectId} only, as ${r.member.role}.` } : { ok: false, message: `Code rejected: ${r.reason}.` };
}
export async function ticketAction(id: string, fd: FormData) {
  const { currentUser } = await getShellContext();
  updateTicket(id, { status: String(fd.get("status") || "") as TicketStatus || undefined, assignee: String(fd.get("assignee") || "") || undefined, comment: String(fd.get("comment") || ""), rootCause: String(fd.get("rootCause") || "") }, currentUser.name);
  revalidatePath("/tickets"); revalidatePath("/seniors");
}
export async function newTicketAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  const projectId = String(fd.get("projectId") || "seniors");
  createTicket({ projectId, projectName: projectId === "seniors" ? "Seniors" : projectId, schoolId: String(fd.get("schoolId") || "") || null, schoolName: ({ "demo-school-1": "Demo Public School (synthetic)", "demo-school-2": "Demo Vidyalaya (synthetic)", "demo-school-3": "Demo International (synthetic)" } as Record<string, string>)[String(fd.get("schoolId") || "")] ?? (String(fd.get("schoolName") || "") || null), type: String(fd.get("type") || "ticket") as TicketType, title: String(fd.get("title") || "Untitled"), detail: String(fd.get("detail") || ""), reporter: currentUser.name, reporterRole: currentUser.role, priority: String(fd.get("priority") || "medium") as TicketPriority, status: "open", assignee: "Unassigned" }, currentUser.name);
  revalidatePath("/tickets");
}
