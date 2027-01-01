import "server-only";
import {
  REGISTRY, SEED_SIGNOFFS, chainAppend, validateGrantRequest, grantUsable, recordSpend,
  privacyDueAt, type RegistryProject, type Signoffs, type AccessGrant, type ChainedAudit, type PrivacyRequest,
} from "./phase3";
import { store } from "./store";
import { universalLog, logEvent, inferProject } from "./universal-log";

/** Phase 3 local in-memory demo store (synthetic). Persistence = migration 15, not applied. */
interface Store3 {
  projects: RegistryProject[]; signoffs: Signoffs; grants: AccessGrant[];
  audit: ChainedAudit[]; privacy: PrivacyRequest[]; lastAccessReview: string;
  templateRuns: { id: string; pathId: string; label: string; done: number; total: number; actor: string }[];
}
const g = globalThis as unknown as { __crabHq3?: Store3 };
function seed(): Store3 {
  const audit: ChainedAudit[] = universalLog();
  chainAppend(audit, { action: "hq.control_plane.init", detail: "Control plane seeded: registry, standards, caps, KPI defs (synthetic demo)", actor: "Founder", createdAt: "2027-01-01T08:00:00.000Z" });
  chainAppend(audit, { action: "access_review.completed", detail: "Monthly access review (demo)", actor: "Founder", createdAt: "2026-12-20T08:00:00.000Z" });
  return {
    projects: structuredClone(REGISTRY), signoffs: structuredClone(SEED_SIGNOFFS), grants: [], audit,
    lastAccessReview: "2026-12-20T08:00:00.000Z", templateRuns: [],
    privacy: [
      { id: "pr1", schoolId: "demo-school-1", schoolName: "Demo Public School (synthetic)", type: "correction", status: "open", receivedAt: "2026-12-28T08:00:00.000Z", dueAt: privacyDueAt("2026-12-28T08:00:00.000Z") },
      { id: "pr2", schoolId: "demo-school-2", schoolName: "Demo Vidyalaya (synthetic)", type: "deletion", status: "in_progress", receivedAt: "2026-11-20T08:00:00.000Z", dueAt: privacyDueAt("2026-11-20T08:00:00.000Z") },
    ],
  };
}
export const store3 = (): Store3 => (g.__crabHq3 ??= seed());
const audit = (action: string, detail: string, actor: string) => { store3(); return logEvent({ action, detail, actor, projectId: inferProject(detail) }); };

export function signStandard(projectId: string, key: string, actor: string) {
  (store3().signoffs[projectId] ??= {})[key] = true;
  audit("standards.signed", `${projectId} signed ${key}`, actor);
}
export function spend(projectId: string, amount: number, actor: string) {
  const p = store3().projects.find((x) => x.id === projectId);
  if (!p) return { ok: false, reason: "unknown project" };
  const r = recordSpend(p, amount);
  if (r.ok) { p.spentInr = r.spentInr; audit("budget.spent", `${projectId} +₹${amount} → ₹${r.spentInr} (${r.pctOfCap}% of cap)`, actor); }
  else audit("budget.blocked", `${projectId} ₹${amount}: ${r.reason}`, actor);
  return r;
}
/** Break-glass: ticket must exist + belong to that school. Founder too — no standing roster access. */
export function requestGrant(input: { person: string; schoolId: string; ticketCode: string; reason: string; hours: number }, actor: string) {
  const v = validateGrantRequest(input);
  if (!v.ok) { audit("break_glass.denied", `${input.schoolId}: ${v.reason}`, actor); return { ok: false as const, reason: v.reason! }; }
  const ticket = store().tickets.find((t) => t.code === input.ticketCode.trim().toUpperCase());
  if (!ticket || ticket.schoolId !== input.schoolId) {
    audit("break_glass.denied", `${input.schoolId}: ticket ${input.ticketCode} not found for this school`, actor);
    return { ok: false as const, reason: "ticket not found for this school" };
  }
  const grant: AccessGrant = {
    id: crypto.randomUUID(), person: input.person, schoolId: input.schoolId, ticketCode: ticket.code,
    reason: input.reason.trim(), startsAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + input.hours * 36e5).toISOString(), approvedBy: actor, revokedAt: null, views: 0,
  };
  store3().grants.unshift(grant);
  audit("break_glass.granted", `${input.person} → ${input.schoolId} roster via ${ticket.code}, ${input.hours}h, reason: ${grant.reason}`, actor);
  return { ok: true as const, grant };
}
export function consumeGrant(id: string, schoolId: string, actor: string): boolean {
  const grant = store3().grants.find((x) => x.id === id);
  if (!grant || !grantUsable(grant, schoolId)) { audit("break_glass.view_denied", `${schoolId} grant ${id.slice(0, 8)}… invalid/expired`, actor); return false; }
  grant.views += 1;
  audit("break_glass.roster_viewed", `${actor} viewed ${schoolId} roster via ${grant.ticketCode} (view #${grant.views}, expires ${grant.expiresAt})`, actor);
  return true;
}
export function revokeGrant(id: string, actor: string) {
  const grant = store3().grants.find((x) => x.id === id); if (!grant) return false;
  grant.revokedAt = new Date().toISOString(); audit("break_glass.revoked", `${grant.schoolId} via ${grant.ticketCode}`, actor); return true;
}
export function addPrivacy(schoolId: string, schoolName: string, type: PrivacyRequest["type"], actor: string) {
  const now = new Date().toISOString();
  const r: PrivacyRequest = { id: crypto.randomUUID(), schoolId, schoolName, type, status: "open", receivedAt: now, dueAt: privacyDueAt(now) };
  store3().privacy.unshift(r); audit("privacy.received", `${type} for ${schoolName}, due ${r.dueAt.slice(0, 10)}`, actor); return r;
}
export function closePrivacy(id: string, actor: string) {
  const r = store3().privacy.find((x) => x.id === id); if (!r) return false;
  r.status = "closed"; audit("privacy.closed", `${r.type} for ${r.schoolName}`, actor); return true;
}
export function runTemplate(pathId: string, label: string, total: number, actor: string) {
  const run = { id: crypto.randomUUID(), pathId, label, done: 0, total, actor };
  store3().templateRuns.unshift(run); audit("golden_path.started", `${pathId}: ${label} (${total} steps)`, actor); return run;
}
export function completeAccessReview(actor: string) {
  store3().lastAccessReview = new Date().toISOString();
  audit("access_review.completed", "Monthly access review completed", actor);
}
