import "server-only";
import { logEvent, inferProject } from "./universal-log";
import { SEED_TICKETS, hashAccessCode, generateAccessCode, verifyAccessCode, isCodeUsable, type Ticket, type AccessCode, type ScopedMembership, type AuditEvent, type ScopedRole, type TicketStatus } from "./phase1";

/** Local in-memory demo store (synthetic). Real persistence = migration 20261021000014 + Supabase in Phase 2. */
interface Store { tickets: Ticket[]; codes: AccessCode[]; members: ScopedMembership[]; audit: AuditEvent[] }
const g = globalThis as unknown as { __crabHq?: Store };
function seed(): Store {
  const demoCode = "SEN-DEMO-2027-ONLY";
  return {
    tickets: structuredClone(SEED_TICKETS),
    codes: [{ id: "code1", projectId: "seniors", label: "Seniors verifier team (demo)", role: "verifier", codeHash: hashAccessCode(demoCode), hint: "SEN-••••-2027-ONLY", expiresAt: "2027-01-08T00:00:00.000Z", revokedAt: null, maxUses: 5, uses: 1, createdBy: "Founder", createdAt: "2027-01-01T07:45:00.000Z" }],
    members: [
      { id: "m1", projectId: "seniors", userName: "Priya Sharma", email: "priya@crab.inc", role: "project_admin", source: "assigned", grantedAt: "2027-01-01", expiresAt: null, revokedAt: null },
      { id: "m2", projectId: "seniors", userName: "Ravi Menon", email: "ravi@crab.inc", role: "verifier", source: "access_code", grantedAt: "2027-01-01", expiresAt: "2027-01-08", revokedAt: null },
      { id: "m3", projectId: "seniors", userName: "Sara Okonkwo", email: "sara@crab.inc", role: "support", source: "assigned", grantedAt: "2027-01-01", expiresAt: null, revokedAt: null },
    ],
    audit: [{ id: "a1", action: "access_code.created", detail: "Seniors verifier code created (hashed, 7-day expiry, max 5 uses)", actor: "Founder", createdAt: "2027-01-01T07:45:00.000Z" }],
  };
}
export const store = (): Store => (g.__crabHq ??= seed());
const audit = (action: string, detail: string, actor: string) => {
  store().audit.unshift({ id: crypto.randomUUID(), action, detail, actor, createdAt: new Date().toISOString() });
  logEvent({ action, detail, actor, projectId: inferProject(detail) }); // Phase 4 universal log
};

export function createAccessCode(projectId: string, label: string, role: ScopedRole, days: number, maxUses: number, actor: string) {
  const code = generateAccessCode(projectId === "seniors" ? "SEN" : projectId);
  const rec: AccessCode = { id: crypto.randomUUID(), projectId, label, role, codeHash: hashAccessCode(code), hint: `${code.slice(0, 4)}••••${code.slice(-4)}`, expiresAt: new Date(Date.now() + days * 864e5).toISOString(), revokedAt: null, maxUses, uses: 0, createdBy: actor, createdAt: new Date().toISOString() };
  store().codes.unshift(rec); audit("access_code.created", `${label} for ${projectId} (${role}, ${days}d, max ${maxUses})`, actor);
  return { code, rec }; // plaintext shown once only
}
export function revokeAccessCode(id: string, actor: string) {
  const c = store().codes.find((x) => x.id === id); if (!c) return false;
  c.revokedAt = new Date().toISOString(); audit("access_code.revoked", `${c.label} (${c.projectId})`, actor); return true;
}
export function redeemAccessCode(code: string, userName: string, email: string) {
  const c = store().codes.find((x) => verifyAccessCode(code, x.codeHash));
  if (!c) { audit("access_code.redeem_failed", "Unknown code", email); return { ok: false as const, reason: "invalid code" }; }
  const usable = isCodeUsable(c);
  if (!usable.ok) { audit("access_code.redeem_failed", `${c.label}: ${usable.reason}`, email); return { ok: false as const, reason: usable.reason! }; }
  c.uses += 1;
  const member: ScopedMembership = { id: crypto.randomUUID(), projectId: c.projectId, userName, email, role: c.role, source: "access_code", grantedAt: new Date().toISOString(), expiresAt: c.expiresAt, revokedAt: null };
  store().members.unshift(member); audit("access_code.redeemed", `${userName} joined ${c.projectId} as ${c.role} (only this project)`, email);
  return { ok: true as const, member };
}
export function updateTicket(id: string, patch: { status?: TicketStatus; assignee?: string; comment?: string; rootCause?: string }, actor: string) {
  const t = store().tickets.find((x) => x.id === id); if (!t) return null;
  // Phase 3: complaint cannot resolve/close without root cause.
  if (t.type === "complaint" && (patch.status === "resolved" || patch.status === "closed") && !(patch.rootCause?.trim() || t.rootCause?.trim())) {
    audit("ticket.close_blocked", `${t.code}: complaint close blocked — no root-cause tag`, actor);
    return t;
  }
  if (patch.rootCause?.trim()) t.rootCause = patch.rootCause.trim();
  if (patch.status) t.status = patch.status;
  if (patch.assignee) t.assignee = patch.assignee;
  if (patch.comment?.trim()) t.comments.push({ id: crypto.randomUUID(), author: actor, body: patch.comment.trim(), createdAt: new Date().toISOString() });
  t.updatedAt = new Date().toISOString(); audit("ticket.updated", `${t.code} → ${t.status}, assignee ${t.assignee}`, actor);
  return t;
}
export function createTicket(input: Omit<Ticket, "id" | "code" | "createdAt" | "updatedAt" | "comments">, actor: string) {
  const n = 105 + store().tickets.filter((t) => t.projectId === input.projectId).length;
  const t: Ticket = { ...input, id: crypto.randomUUID(), code: `${input.projectId.slice(0, 3).toUpperCase()}-${n}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), comments: [] };
  store().tickets.unshift(t); audit("ticket.created", `${t.code} ${t.title}`, actor); return t;
}
