"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getShellContext } from "@/lib/server/shell-context";
import { signStandard, spend, requestGrant, revokeGrant, addPrivacy, closePrivacy, runTemplate, completeAccessReview } from "@/lib/hq/phase3-store";
import { GOLDEN_PATHS, type PrivacyRequest } from "@/lib/hq/phase3";

const refresh = () => { revalidatePath("/hq"); revalidatePath("/seniors"); revalidatePath("/tickets"); };
export async function signAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  signStandard(String(fd.get("projectId")), String(fd.get("key")), currentUser.name); refresh();
}
export async function spendAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  spend(String(fd.get("projectId")), Number(fd.get("amount") || 0), currentUser.name); refresh();
}
export async function grantAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  const schoolId = String(fd.get("schoolId"));
  const r = requestGrant({ person: currentUser.name, schoolId, ticketCode: String(fd.get("ticketCode") || ""), reason: String(fd.get("reason") || ""), hours: Number(fd.get("hours") || 2) }, currentUser.name);
  refresh();
  if (r.ok) redirect(`/seniors/${schoolId}?grant=${r.grant.id}`);
  redirect(`/seniors/${schoolId}?grantError=${encodeURIComponent(r.reason)}`);
}
export async function revokeGrantAction(id: string) {
  const { currentUser } = await getShellContext(); revokeGrant(id, currentUser.name); refresh();
}
export async function privacyAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  const schools: Record<string, string> = { "demo-school-1": "Demo Public School (synthetic)", "demo-school-2": "Demo Vidyalaya (synthetic)", "demo-school-3": "Demo International (synthetic)" };
  const schoolId = String(fd.get("schoolId") || "demo-school-1");
  addPrivacy(schoolId, schools[schoolId] ?? schoolId, String(fd.get("type") || "access") as PrivacyRequest["type"], currentUser.name); refresh();
}
export async function closePrivacyAction(id: string) {
  const { currentUser } = await getShellContext(); closePrivacy(id, currentUser.name); refresh();
}
export async function templateAction(fd: FormData) {
  const { currentUser } = await getShellContext();
  const path = GOLDEN_PATHS.find((p) => p.id === String(fd.get("pathId"))) ?? GOLDEN_PATHS[0];
  runTemplate(path.id, String(fd.get("label") || path.name), path.steps.length, currentUser.name); refresh();
}
export async function accessReviewAction() {
  const { currentUser } = await getShellContext(); completeAccessReview(currentUser.name); refresh();
}
